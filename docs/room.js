// The URL fragment holds a peer ID and a separate, one-room invitation secret.
// Only send the secret over the connected data channel.
window.direct=(()=>{
 const [target,pass]=location.hash.slice(1).split('.')
 const host=!target, secret=crypto.randomUUID()
 const peer=new Peer(crypto.randomUUID(),{config:{iceServers:[{urls:'stun:stun.cloudflare.com:3478'},{urls:'stun:stun.l.google.com:19302'}]}})
 const invite=()=>host&&peer.open?new URL('./',location.href).href+'#'+peer.id+'.'+secret:''
 let partner,file,url,movie=null,seq=0,closed='',serial=0
 const chat=[],pending=new Map()
 let theme=0
 const clock=roomClock()
 const send=(c,data)=>c.send(JSON.stringify(data))
 const parse=data=>{try{return JSON.parse(data)}catch{return null}}
 // Use the authenticated partner's PeerJS ID only. Capture the player,
 // never a microphone, camera, desktop or browser tab.
 const player=document.querySelector('video')
 const capable=!!(player.captureStream||player.mozCaptureStream)
 let call=null,remote=null,requested='',report=null,lastReport=0
 function closeMedia(){
  const old=call
  call=null;remote=null;requested=''
  if(old){
   const tracks=host?old.localStream?.getTracks():null
   old.close()
   tracks?.forEach(t=>t.stop())
  }
 }
 function watch(c){
  call=c
  function drop(){if(call===c){call=null;remote=null}}
  c.on('error',drop);c.on('close',drop)
 }
 function broadcast(key){
  if(!key){if(call)closeMedia();return}
  if(!partner?.open||!capable||!movie||player.src!==url||player.readyState<2)return
  if(requested===key)return
  closeMedia()
  requested=key
  try{
   const stream=(player.captureStream||player.mozCaptureStream).call(player)
   const track=stream.getVideoTracks()[0]
   if(!track){stream.getTracks().forEach(t=>t.stop());requested='';return}
   const c=peer.call(partner.peer,stream,{metadata:{movie:movie.id,key}})
   watch(c)
   // Bound bandwidth and prefer smooth motion on slower connections.
   const sender=c.peerConnection?.getSenders().find(s=>s.track?.kind==='video')
   if(sender){
    const params=sender.getParameters()
    if(params.encodings?.length){
     const size=track.getSettings()
     Object.assign(params.encodings[0],{maxBitrate:2400000,maxFramerate:30,
      scaleResolutionDownBy:Math.max(1,(size.height||player.videoHeight)/720)})
     params.degradationPreference='balanced'
     sender.setParameters(params).catch(()=>{})
    }
   }
  }catch{closeMedia()}
 }
 peer.on('call',c=>{
  if(host||!connected||c.peer!==target||!requested||c.metadata?.key!==requested||c.metadata?.movie!==movie?.id){c.close();return}
  if(call)call.close()
  watch(c)
  c.on('stream',stream=>{if(call===c)remote=stream})
  c.answer()
 })
 function receiveMode(key){
  if(host||requested===key)return
  closeMedia();requested=key
 }
 function select(f,type){
  if(!host)return
  closeMedia()
  if(url)URL.revokeObjectURL(url)
  file=f;url=URL.createObjectURL(f.slice(0,f.size,type))
  movie={id:crypto.randomUUID(),name:f.name.slice(0,200),size:f.size,type,smooth:capable}
  clock.set(0,false)
 }
 function act(path,data,role){
  if(path==='control'&&role==='host'&&movie&&movie.id===data.id&&Number.isFinite(data.at)&&data.at>=0){
   clock.set(data.at,!!data.running)
  }else if(path==='theme'&&Number.isInteger(data.theme)&&data.theme>=0&&data.theme<6){
   theme=data.theme
  }else if(path==='chat'&&typeof data.text==='string'){
   chat.push({id:++seq,role,text:data.text.slice(0,400),reaction:!!data.reaction})
   if(chat.length>80)chat.shift()
  }else if(path==='end'&&role==='host'){
   if(partner?.open)send(partner,{error:'403'})
   peer.destroy()
  }
  if(role==='guest'&&path==='state'){
   lastReport=performance.now()
   report=data.network
   if(movie?.id===data.film)broadcast(typeof data.smooth==='string'?data.smooth:'')
  }
  const play=clock.state()
  if(movie&&Number.isFinite(player.duration))movie.duration=player.duration
  return {role,movie,play,theme,guest:role==='host'&&partner?.open&&performance.now()-lastReport<5000?report:null,chat:chat.filter(m=>m.id>(data?.lastId||0)),other:!!partner?.open,invite:role==='host'?invite():''}
 }
 // Split each file slice into small reliable WebRTC messages.
 async function serve(c,msg){
  const {id,path,data}=msg
  if(path!=='read'){
   send(c,{id,value:act(path,data,'guest')})
   return
  }
  const {offset,length}=data
  if(!file||movie.id!==data.movie||!Number.isSafeInteger(offset)||offset<0||
     !Number.isSafeInteger(length)||length<1||length>524288||offset+length>file.size)return
  const bytes=new Uint8Array(await file.slice(offset,offset+length).arrayBuffer())
  for(let i=0;i<length&&c.open&&partner===c;i+=32768){
   // Leave room for control messages instead of flooding the ordered channel.
   const channel=c.dataChannel
   if(channel.bufferedAmount>131072){
    await new Promise(resolve=>{
     const done=()=>{
      channel.removeEventListener('bufferedamountlow',done)
      channel.removeEventListener('close',done)
      resolve()
     }
     channel.bufferedAmountLowThreshold=65536
     channel.addEventListener('bufferedamountlow',done)
     channel.addEventListener('close',done)
    })
   }
   if(!c.open||partner!==c||data.movie!==movie?.id)return
   const part=bytes.subarray(i,i+32768)
   const packet=new Uint8Array(part.length+4)
   new DataView(packet.buffer).setUint32(0,id)
   packet.set(part,4);c.send(packet.buffer)
  }
 }
 peer.on('connection',c=>{
  if(!host){c.close();return}
  const leave=()=>{if(partner===c){partner=null;report=null;closeMedia()}}
  c.on('close',leave);c.on('error',leave)
  c.on('data',data=>{
   const msg=parse(data)
   if(!msg)return
   if(partner!==c){
    if(msg.key!==secret||partner?.open){
     send(c,{error:msg.key!==secret?'403':'409'});return
    }
    partner=c;send(c,{ready:true});return
   }
   if(msg.data)serve(c,msg).catch(()=>c.close())
  })
 })
 function disconnect(reason){
  closed=closed||reason
  for(const request of pending.values())request.reject(Error(closed))
  pending.clear()
 }
 peer.on('error',e=>{
  if(!host&&!partner?.open)disconnect(e.type==='peer-unavailable'?'403':'direct')
 })
 peer.on('disconnected',()=>{if(!peer.destroyed&&host)setTimeout(()=>{if(!peer.destroyed&&peer.disconnected)peer.reconnect()},2000)})
 function request(path,data){
  return new Promise((resolve,reject)=>{
   if(closed||!partner?.open)return reject(Error(closed||'direct'))
   const id=++serial
   // A delayed control response must not tear down healthy audio and video.
   const timeout=setTimeout(()=>{
    pending.delete(id)
    reject(Error(path==='state'&&partner?.open?'retry':'direct'))
   },path==='state'?5500:25000)
   pending.set(id,{resolve,reject,timeout,bytes:path==='read'?new Uint8Array(data.length):null,pos:0})
   send(partner,{id,path,data})
  })
 }
 function receive(data){
  const binary=data instanceof ArrayBuffer
  const msg=binary?{id:new DataView(data).getUint32(0)}:parse(data)
  if(msg.error)return disconnect(msg.error)
  if(msg.ready){connected=true;return}
  const req=pending.get(msg.id)
  if(!req)return
  if(binary){
   req.bytes.set(new Uint8Array(data,4),req.pos);req.pos+=data.byteLength-4
   if(req.pos<req.bytes.length)return
  }
  clearTimeout(req.timeout);pending.delete(msg.id);req.resolve(binary?req.bytes.buffer:msg.value)
 }
 let connected=false
 // Cache aligned blocks so browser range probes and short seeks can reuse data.
 const blocks=new Map(),blockSize=131072
 async function readRange({movie:film,offset,length}){
  const output=new Uint8Array(length)
  for(let pos=offset;pos<offset+length;){
   const start=Math.floor(pos/blockSize)*blockSize,key=film+':'+start
   if(film!==movie?.id||pos>=movie.size)throw Error('Movie changed')
   const task=blocks.get(key)||request('read',{movie:film,offset:start,length:Math.min(movie.size-start,blockSize)})
   blocks.delete(key);blocks.set(key,task)
   if(blocks.size>128)blocks.delete(blocks.keys().next().value)
   let buf
   try{buf=await task}catch(e){blocks.delete(key);throw e}
   const count=Math.min(offset+length-pos,buf.byteLength-(pos-start))
   output.set(new Uint8Array(buf,pos-start,count),pos-offset)
   pos+=count
  }
  return output.buffer
 }
 async function join(){
  // A guest receiving a live stream doesn't need a service worker.
  if(navigator.serviceWorker){
  navigator.serviceWorker.addEventListener('message',async e=>{
   if(e.data.movie!==movie?.id)return
   const port=e.ports[0]
   try{
    const bytes=await readRange(e.data)
    port.postMessage(bytes,[bytes])
   }catch{port.postMessage(null)}
  })
  try{await navigator.serviceWorker.register('./stream.js')}catch{/* Smooth can still connect. */}
  }
  if(!peer.open)await new Promise(r=>peer.once('open',r))
  partner=peer.connect(target,{serialization:'raw',reliable:true})
  partner.on('open',()=>send(partner,{key:pass}))
  partner.on('data',receive)
  partner.on('close',()=>disconnect('403'))
  partner.on('error',()=>disconnect('direct'))
 }
 if(!host){
  document.getElementById('hint').textContent='Connecting to your partner…'
  join().catch(()=>disconnect('direct'))
  setTimeout(()=>{if(!connected)disconnect('direct')},25000)
 }
 async function api(path,data){
  if(host)return act(path,data,'host')
  while(!connected&&!closed)await new Promise(r=>setTimeout(r,100))
  if(closed)throw Error(closed)
  const state=await request(path,data)
  if(movie?.id!==state.movie?.id)blocks.clear()
  movie=state.movie
  return state
 }
 window.addEventListener('pagehide',()=>peer.destroy())
 return {api,select,invite,receiveMode,remote:()=>remote,source:m=>host?url:'./media/'+m.id+'/'+m.size+'.'+m.type.slice(6)}
})()
