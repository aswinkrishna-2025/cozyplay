// Answer only synthetic media URLs within this Pages project's scope.
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const root=self.registration.scope+'media/'
 if(!event.request.url.startsWith(root))return
 const match=/^([a-f0-9-]{36})\/(\d+)\.([a-z0-9.+-]+)$/.exec(event.request.url.slice(root.length))
 if(match)event.respondWith(media(event,match[1],Number(match[2]),match[3]))
})
async function media(event,movie,size,subtype){
 const range=event.request.headers.get('range')
 const m=/^bytes=(\d*)-(\d*)$/.exec(range)
 let start=0,end=size-1
 if(m){
  if(!m[1])start=Math.max(0,size-Number(m[2]))
  else{start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]))}
 }
 if(start>end||(!m&&range))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
 const headers={'Content-Type':'video/'+subtype,'X-Content-Type-Options':'nosniff','Content-Length':String(end-start+1),'Accept-Ranges':'bytes','Cache-Control':'no-store'}
 if(m)headers['Content-Range']='bytes '+start+'-'+end+'/'+size
 const options={headers,status:m?206:200}
 if(event.request.method==='HEAD')return new Response(null,options)
 const client=event.clientId&&await clients.get(event.clientId)
 const tabs=client?[client]:await clients.matchAll({type:'window'})
 function read(offset,length){
  return new Promise(resolve=>{
   const timer=setTimeout(()=>resolve(null),30000)
   for(const tab of tabs){
    const {port1,port2}=new MessageChannel()
    port1.onmessage=e=>{clearTimeout(timer);port1.close();resolve(e.data)}
    tab.postMessage({movie,offset,length},[port2])
   }
  })
 }
 const queue=[]
 let cancelled=false
 const body=new ReadableStream({
  async pull(controller){
   // Keep a bounded read-ahead window even for multi-gigabyte videos.
   while(!cancelled&&start<=end&&queue.length<5){
    const length=Math.min(131072-(start%131072),end-start+1)
    queue.push(read(start,length));start+=length
   }
   const bytes=await queue.shift()
   if(cancelled)return
   if(!bytes)return controller.error(Error('Host stopped sending data'))
   controller.enqueue(new Uint8Array(bytes))
   if(!queue.length&&start>end)controller.close()
  },
  cancel(){cancelled=true}
 })
 return new Response(body,options)
}
