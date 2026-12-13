const $=id=>document.getElementById(id), video=document.querySelector('video'),dialog=document.querySelector('dialog')
const icons={
 palette:'M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3.5S13 14 15 14h3c6 0 3-11-6-11ZM7 12h.2M9 8h.2M13 7h.2M17 10h.2',
 heart:'M12 21 3 12C-3 4 7 0 12 7 17 0 27 4 21 12Z',
 letter:'M2 5H22V19H2ZM2 5L12 13 22 5',
 plus:'M12 5V19M5 12H19',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 0-1 2M12 17h.01',
 link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2 M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 15v2',
 folder:'M2 18V5h7l3 3h9v3M2 19l3-8h18l-3 8z',
 play:'M6 4l13 8-13 8z',pause:'M6 4h3v16H6zM15 4h3v16h-3z',
 volume:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
 muted:'M3 9h4l5-5v16l-5-5H3zM16 10l5 5M21 10l-5 5',
 full:'M3 9V4h6M15 4h6v5M21 15v5h-6M9 20H3v-5',
 chat:'M3 6q0-3 3-3h12q3 0 3 3v9q0 3-3 3H9l-6 4zM8 10h.1M12 10h.1M16 10h.1',
 users:'M15 21v-2a6 5 0 0 0-13 0v2M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4q6 3 0 7M17 14q5 1 5 7',
 more:'M4 12h.2M12 12h.2M20 12h.2',send:'M2 10l20-8-8 20-3-9zM11 13L22 2',close:'M5 5l14 14M5 19L19 5'
}
const icon=i=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(['play','pause'].includes(i)?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(i==='more'?4:1.8)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[i]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.i)))
let token=location.hash.slice(1),client=localStorage.client||=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
let room,rev=-1,pending=0,drag=false,uploading=false,lastId=0,first=true,fatal=false,timer,hide,failed=false
function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3000)}
function modal(title,text,buttons=[],url=''){
 $('joinLink').hidden=true
 dialog.classList.remove('themePicker')
 document.querySelector('h3').textContent=title;$('detail').textContent=text
 $('url').hidden=!url;$('url').value=url;$('actions').replaceChildren()
 buttons.forEach(([name,cb],i)=>{let b=document.createElement('button');b.textContent=name;if(!i)b.className='primary';b.onclick=cb;$('actions').append(b)})
 dialog.showModal()
}
$('close').onclick=()=>dialog.close()
if(window.direct){
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./stream.js').catch(()=>{})
 $('join').hidden=!!location.hash
 $('join').onclick=()=>{
  function enter(){
   try{
    const link=new URL($('joinLink').value.trim())
    const uuid='[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}'
    const roots=[new URL('./',location.href).href,'https://aswinkrishna-2025.github.io/cozyplay/','https://cozyplay-seven.vercel.app/']
    const validRoom=roots.some(root=>[root,root+'watch.html'].includes(link.origin+link.pathname))
    if(!validRoom||
       !new RegExp('^#'+uuid+'[.]'+uuid+'$','i').test(link.hash))throw Error()
    history.replaceState(null,"",location.pathname+link.hash)
    location.reload()
   }catch{$('detail').textContent='Paste the full Cozyplay invite link, including everything after #.'}
  }
  modal('Join your partner','Paste the private link your partner sent you. Joining leaves this room.',[['Join room',enter]])
  $('joinLink').hidden=false;$('joinLink').value=''
  $('joinLink').onkeydown=e=>{if(e.key==='Enter')enter()}
  $('joinLink').focus()
 }
}
const themeNames=['Rose Sunset','Moonlit Kiss','Aurora Lake','Honey Glow','First Snow','Cherry Bloom']
let currentTheme=0,savingTheme=false
function applyTheme(id){
 if(!Number.isInteger(id)||!themeNames[id])return
 if(currentTheme!==id){
  currentTheme=id
  document.body.dataset.theme=id
  $('scene').getContext('2d').drawImage(roomScenes[id],0,0)
 }
 $('themes').title='Room theme · '+themeNames[id]
 if(dialog.open&&dialog.classList.contains('themePicker')){
  for(const card of $('actions').children)card.setAttribute('aria-pressed',String(+card.dataset.id===id))
 }
}
function pickTheme(){
 modal('Our theme','Pick a look for both of you. Either of you can switch anytime.')
 dialog.classList.add('themePicker')
 themeNames.forEach((name,id)=>{
  const card=document.createElement('button')
  const label=document.createElement('span')
  card.dataset.id=id;label.textContent=name
  card.append(roomScenes[id],label)
  card.onclick=async()=>{
   if(savingTheme)return
   if(id===currentTheme){dialog.close();return}
   savingTheme=true
   try{
    const state=await api('theme',{theme:id})
    if(state.theme!==id)throw Error()
    applyTheme(id);dialog.close()
   }catch{$('detail').textContent='Could not change the theme. Check your connection and try again.'}
   finally{savingTheme=false}
  }
  $('actions').append(card)
 })
 applyTheme(currentTheme)
}
$('themes').onclick=$('cinemaThemes').onclick=pickTheme
$('about').onclick=()=>modal('Watching together','Choose a video. Its original sound is shared with your partner. Smooth adapts to the connection. Tap the signal bars to check playback or change guest quality. Keep the host tab open and your PC awake.\n\nInvite your partner using the room link. Only the host controls playback. Volume and mute are personal. Tap a floating message to reply, or use the chat icon in the player.\n\nThe host can end the room from the ••• menu to clear chat, stop sharing and change the link.')
$('invite').onclick=()=>{
 const url=window.direct?direct.invite():room.invite
 if(window.direct&&!url)return modal('Connecting to the room service','Give it a few seconds and try again. If the connection fails, check your network and reload the page.')
 if(!url)return modal('No invite address yet','For local viewing, connect to Wi-Fi. For online viewing, check the tunnel window and try again once the link is ready.')
 const local=url.startsWith('http://')
 modal('Invite your partner',(local?'This link works on the same network only. For different networks, use Start Online.':'Share this link privately. Anyone with it can access the movie and chat.')+' Send only to your partner.',[['Copy link',async()=>{
 $('url').select()
 try{if(navigator.clipboard)await navigator.clipboard.writeText(url);else if(!document.execCommand('copy'))throw Error();dialog.close();toast('Invite link copied')}catch{ $('detail').textContent='Copy the selected link manually.' }
 }]],url)
}
async function api(path,data={}){
 if(window.direct)return direct.api(path,data)
 const res=await fetch('/'+path,{method:'POST',headers:{Authorization:token,'X-Client':client},body:JSON.stringify(data)})
 if(!res.ok)throw Error(String(res.status))
 return res.json()
}
function choose(){dialog.close();$('file').click()}
$('choose').onclick=choose
$('more').onclick=()=>modal('Room options',room.movie?.name||'No movie selected',[[room.movie?'Change movie':'Choose video',choose],['End room',()=>modal('End this room?','This disconnects your partner, clears chat, stops sharing and expires the invite.',[['End room',async()=>{try{await api('end');location.reload()}catch{toast('Could not end room')}}],['Cancel',()=>dialog.close()]])]])
$('file').onchange=()=>{
 const f=$('file').files[0];$('file').value=''
 if(!f||uploading)return
 if(!f.size)return toast('This file is empty')
 const ext=f.name.split('.').pop().toLowerCase()
 const formats={mp4:'mp4',m4v:'mp4',webm:'webm',mkv:'x-matroska',mov:'quicktime',qt:'quicktime',avi:'x-msvideo',wmv:'x-ms-wmv',flv:'x-flv',mpg:'mpeg',mpeg:'mpeg',ogv:'ogg',ogg:'ogg','3gp':'3gpp','3g2':'3gpp2',ts:'mp2t',mts:'mp2t',m2ts:'mp2t',vob:'mpeg',asf:'x-ms-asf',f4v:'mp4'}
 const type=Object.hasOwn(formats,ext)?'video/'+formats[ext]:/^video\/[a-z0-9.+-]+$/i.test(f.type)?f.type:'video/unknown'
 if(window.direct)return direct.select(f,type)
 const req=new XMLHttpRequest()
 req.open('POST','/upload');req.setRequestHeader('Authorization',token);req.setRequestHeader('X-Client',client);req.setRequestHeader('X-Name',encodeURIComponent(f.name))
 uploading=true;$('more').disabled=$('choose').disabled=true
 req.upload.onprogress=e=>$('sync').textContent='Preparing local copy · '+Math.floor(e.loaded/f.size*100)+'%'
 req.onloadend=()=>{uploading=false;$('more').disabled=$('choose').disabled=false;if(req.status!==200)modal('Could not prepare movie','Check that the video is under 50 GiB and there is enough free disk space.')}
 req.send(f.slice(0,f.size,type))
}
function clock(t){
 const n=Math.floor(t||0),pad=x=>String(x).padStart(2,'0')
 return (n>=3600?Math.floor(n/3600)+':'+pad(Math.floor(n/60)%60):Math.floor(n/60))+':'+pad(n%60)
}
const fill=el=>el.style.setProperty('--p',100*el.value/el.max+'%')
function timeline(){
 const duration=live?room.movie?.duration||0:video.duration||0
 const current=live?room.play.at:video.currentTime
 if(!drag)$('seek').value=duration?1000*current/duration:0
 fill($('seek'));$('time').textContent=clock(drag?duration*$('seek').value/1000:current)+'  /  '+clock(duration)
}
video.ontimeupdate=timeline
$('seek').oninput=()=>{drag=true;timeline()}
$('seek').onchange=()=>{drag=false;control(video.duration*$('seek').value/1000,!video.paused)}
let starting=false,command=0,lastJump=0
function start(){
 if(starting)return
 starting=true
 video.play().then(()=>$('resume').hidden=true).catch(e=>{
  if(e.name==='NotAllowedError')$('resume').hidden=false
 }).finally(()=>starting=false)
}
function bufferedAt(t){
 for(let i=0;i<video.buffered.length;i++){
  if(video.buffered.start(i)<=t&&video.buffered.end(i)>=t)return true
 }
 return false
}
$('resume').onclick=()=>{if(room?.play.running)start()}
async function control(at,running){
 if(room?.role!=='host'||!room.movie||!Number.isFinite(at)||!video.readyState)return
 command++;pending++
 if(Math.abs(video.currentTime-at)>.1)video.currentTime=at
 if(running)start();else video.pause()
 try{await api('control',{id:room.movie.id,at,running})}catch{toast('Playback update failed')}finally{pending--}
}
$('play').onclick=()=>control(video.ended?0:video.currentTime,video.paused)
video.onclick=()=>{
 if(!$('reply').hidden){closeReply();return}
 if(!touch.matches&&room?.role==='host'&&!$('screen').classList.contains('quiet'))$('play').click()
 else wake()
}
video.onended=()=>{if(room?.play.running)control(video.duration,false)}
video.onerror=()=>{if(live){streamMode(false);return}failed=true;$('sync').textContent='This browser could not play the stream. Check the connection or try MP4 (H.264 + AAC) or WebM (VP9 + Opus).'}
video.onvolumechange=()=>{$('mute').innerHTML=icon(video.muted||!video.volume?'muted':'volume');$('volume').value=video.muted?0:video.volume;fill($('volume'))}
$('volume').oninput=()=>{video.muted=false;video.volume=Number($('volume').value)}
$('mute').onclick=()=>{video.muted=!video.muted}
const touch=matchMedia('(pointer:coarse)')
const landscape=matchMedia('(orientation:landscape)')
let cinemaStarted=false,optOut=false,expanded=false
function fitScreen(){
 const auto=touch.matches&&landscape.matches&&cinemaStarted&&!optOut
 const wide=!!document.fullscreenElement||expanded||auto
 document.body.classList.toggle('cinema',wide)
 const nativeOption=auto&&!expanded&&!document.fullscreenElement&&document.fullscreenEnabled
 $('exitWide').hidden=!nativeOption
 $('full').ariaLabel=$('full').title=wide&&!nativeOption?'Exit fullscreen':'Fullscreen'
}
landscape.addEventListener('change',()=>{optOut=false;fitScreen()})
document.addEventListener('fullscreenchange',()=>{
 if(!document.fullscreenElement){expanded=false;optOut=true}
 fitScreen()
})
function leaveScreen(){
 expanded=false;optOut=true
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 fitScreen()
}
$('exitWide').onclick=leaveScreen
$('full').onclick=async()=>{
 if(document.body.classList.contains('cinema')&&$('exitWide').hidden){leaveScreen();return}
 expanded=true;fitScreen()
 try{await $('screen').requestFullscreen?.({navigationUI:'hide'})}catch{/* Keep inline viewport mode on iPhone. */}
}
function replyPosition(){
 const viewport=window.visualViewport
 if(!viewport||$('reply').hidden)return
 const bounds=$('screen').getBoundingClientRect()
 const inset=Math.max(0,bounds.bottom-viewport.height-viewport.offsetTop)
 $('reply').style.bottom=Math.min(inset+10,Math.max(0,bounds.height-60))+'px'
}
window.visualViewport?.addEventListener('resize',replyPosition)
window.visualViewport?.addEventListener('scroll',replyPosition)
function openReply(text=''){
 $('reply').hidden=false
 $('quickText').placeholder=text?'Reply to “'+text.slice(0,38)+'”':'Message your partner…'
 $('quickText').focus({preventScroll:true})
 replyPosition()
}
function closeReply(){
 $('reply').hidden=true
 $('quickText').blur()
 wake()
}
$('compose').onclick=()=>openReply()
$('cancelReply').onclick=closeReply
$('reply').onsubmit=async e=>{
 e.preventDefault()
 const text=$('quickText').value.trim()
 if(!text)return
 $('quickText').value=''
 closeReply()
 try{await api('chat',{text})}catch{$('quickText').value=text;floatMessage('Could not send. Tap to retry.')}
}
function floatMessage(text){
 const item=document.createElement('button')
 item.textContent=text
 item.title='Tap to reply'
 item.onclick=()=>{item.remove();openReply(text)}
 const stack=$('floating')
 stack.append(item)
 if(stack.children.length>3)stack.firstElementChild.remove()
 setTimeout(()=>item.remove(),2000)
}
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||dialog.open)return
 if(!$('reply').hidden)closeReply()
 else if(document.body.classList.contains('cinema'))leaveScreen()
})
function wake(){clearTimeout(hide);$('screen').classList.remove('quiet');hide=setTimeout(()=>{if(!video.paused&&!drag)$('screen').classList.add('quiet')},2800)}
$('screen').onpointermove=$('screen').onpointerup=wake
video.onplay=video.onpause=()=>{wake();$('play').innerHTML=icon(video.paused?'play':'pause');$('play').ariaLabel=video.paused?'Play':'Pause'}
document.onkeydown=e=>{if(dialog.open||e.target.matches('input,button'))return;if(e.code==='Space'){e.preventDefault();$('play').click()}}
function chat(messages){
 for(const msg of messages){
 if(msg.id<=lastId)continue
 lastId=msg.id
 $('empty').hidden=true
 if(!first&&msg.role!==room.role&&!msg.reaction&&room.movie)floatMessage(msg.text)
 const el=document.createElement('div');el.className='bubble'+(msg.role===room.role?' mine':'');el.textContent=msg.text
 const h=$('history');h.append(el);if(h.children.length>81)h.children[1].remove();h.scrollTop=h.scrollHeight
 if(msg.reaction&&!first&&msg.text===hugText){
  el.classList.add('hugBubble')
  hugBurst(msg.role===room.role)
 }else if(msg.reaction&&!first&&!reduced.matches){
 const f=document.createElement('span');f.textContent=msg.text;f.style.cssText='position:absolute;font-size:36px;bottom:13%;left:'+(15+Math.random()*70)+'%'
 $('fx').append(f);f.animate([{transform:'translateY(0)'},{transform:'translateY(-180px)',opacity:0}],2200).onfinish=()=>f.remove()
 }
 }
 first=false
}
$('chatForm').onsubmit=async e=>{
 e.preventDefault();const text=$('message').value.trim();if(!text)return
 $('message').value=''
 try{await api('chat',{text})}catch{$('message').value=text;toast('Message not sent')}
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const hugText='Sending you a big hug 🫂'
function hugBurst(mine){
 const burst=document.createElement('div')
 burst.className='burst'
 const label=document.createElement('strong')
 label.textContent=mine?'Hug sent 💗':'A hug for you 🫂'
 burst.append(label)
 $('fx').querySelector('.burst')?.remove()
 $('fx').append(burst)
 if(!reduced.matches){
  for(let i=0;i<13;i++){
   const h=document.createElement('i')
   h.style.left=(7+i*7)+'%'
   h.style.color=['#ff85ae','#ffc8e0','#d6afff'][i%3]
   burst.append(h)
   h.animate([{transform:'translateY(0) scale(.4)',opacity:0},{opacity:1,offset:.2},{transform:'translate('+((i%3-1)*24)+'px,-'+(68+Math.random()*100)+'px) scale(1.15)',opacity:0}],{delay:i%4*125,duration:1650,fill:'both'})
  }
 }
 setTimeout(()=>burst.remove(),2300)
}
const reactions=['❤️','🥰','😘','😂','🍿','😭','🫶','💋','💞','🥹','😍','🤗','😚','🫂','💌','💘','🌹','💕','🤣','🙈','😳','🤭','😏','😇','🫠','🤩','😮','😱','😢','🥺','😴','🤫','😎','🔥','👏','✨','🌙','🐱','🧸','🍕','🍫','🥤']
const notes=['I love you 💗','Wish I could hold your hand 🫶','This is so us 😂','One kiss, please 😘','I miss you 🥺','You’re my favorite part of tonight','Hide under the blanket with me? 🙈','Snack break, love? 🍿','One more episode? 👀','Goodnight, my love 🌙']
let picker=null
function closeTray(){
 if(!picker)return
 picker.setAttribute('aria-expanded','false')
 $('tray').hidden=true;picker=null
}
function sendQuick(text,reaction=true){
 closeTray()
 api('chat',{text,reaction}).catch(()=>toast('Could not send. Try again.'))
}
function option(text,reaction){
 const button=document.createElement('button')
 button.textContent=text
 button.onclick=()=>sendQuick(text,reaction)
 return button
}
function toggleTray(trigger){
 const repeat=picker===trigger
 closeTray()
 if(repeat)return
 picker=trigger
 const emoji=trigger===$('expand')
 trigger.setAttribute('aria-expanded','true')
 $('trayTitle').textContent=emoji?'Reactions':'Tap a love note to send'
 $('choices').className=emoji?'emojis':'notes'
 $('choices').replaceChildren(...(emoji?reactions:notes).map(text=>option(text,emoji)))
 $('tray').hidden=false
 $('choices').scrollTop=0
}
$('expand').onclick=()=>toggleTray($('expand'))
$('notes').onclick=()=>toggleTray($('notes'))
$('hug').onclick=()=>sendQuick(hugText)
$('heart').onclick=()=>sendQuick('❤️')
$('dismiss').onclick=closeTray
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&picker){picker.focus();closeTray()}})
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#tray,#expand,#notes'))closeTray()})
for(const text of reactions.slice(0,6))$('expand').before(option(text,true))
// Signal measures guest-to-host application round trips, not radio strength.
let live=false,preferred=true,modeKey='',ping=null,lastResponse=0,modeTime=0,stuck=0,repairs=0,previousFrames=-1
function streamMode(enable){
 live=enable
 modeKey=live?crypto.randomUUID():''
 window.direct?.receiveMode(modeKey)
 modeTime=performance.now();stuck=0;previousFrames=-1
 failed=false;rev=-1;starting=false
 video.srcObject=null
 video.removeAttribute('src')
 video.playbackRate=1
 if(!live&&room.movie){
  if(window.direct&&room.role==='guest'&&!navigator.serviceWorker?.controller){
   const id=room.movie.id
   let attempts=0
   const wait=setInterval(()=>{
    if(live||room.movie?.id!==id||fatal)return clearInterval(wait)
    if(navigator.serviceWorker?.controller){
     video.src=direct.source(room.movie)
     clearInterval(wait)
    }else if(++attempts>50){
     clearInterval(wait);failed=true
     $('sync').textContent='Original needs a regular browser window. Try Smooth or reopen the invite in Chrome.'
    }
   },100)
  }else video.src=window.direct?direct.source(room.movie):'/film/'+room.movie.id
 }
 else video.load()
}
function selectMode(smooth){
 preferred=smooth;repairs=0
 if(room?.role==='guest'&&room.movie?.smooth&&live!==smooth)streamMode(smooth)
}
$('smooth').onclick=()=>selectMode(true)
$('original').onclick=()=>selectMode(false)
function showPanel(show){
 $('netPanel').hidden=!show
 $('signal').setAttribute('aria-expanded',String(show))
}
$('signal').onclick=()=>showPanel($('netPanel').hidden)
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#network'))showPanel(false)})
function localNetwork(){
 let ahead=0
 if(!live)for(let i=0;i<video.buffered.length;i++){
  if(video.buffered.start(i)<=video.currentTime&&video.buffered.end(i)>=video.currentTime)ahead=Math.floor(video.buffered.end(i)-video.currentTime)
 }
 const status=!navigator.onLine?'Offline':!room?.movie?'Connected':failed?'Video error':
  !room.play.running?'Ready':!$('resume').hidden?'Tap to start':
  live&&!video.srcObject?'Connecting':video.readyState<3||stuck&&performance.now()-stuck>1400?'Buffering':video.paused?'Paused':'Playing'
 return {ping,status,ahead,mode:live?'Smooth':'Original',height:video.videoHeight}
}
function signal(){
 if(!room)return
 const host=room.role==='host',directMode=!!window.direct
 const guest=host&&directMode
 const net=guest?room.guest:localNetwork()
 $('network').hidden=!room.other&&!room.movie
 $('modes').hidden=host||!directMode||!room.movie?.smooth
 $('smooth').setAttribute('aria-pressed',String(live))
 $('original').setAttribute('aria-pressed',String(!live))
 const ms=net?.ping
 const status=!navigator.onLine||fatal?'Offline':performance.now()-lastResponse>5500?'Reconnecting':
  guest&&!room.other?'Waiting':net?.status||'Connecting'
 const valid=Number.isFinite(ms)
 const n=['Offline','Waiting','Reconnecting','Connecting'].includes(status)||!valid?0:
  status==='Buffering'||status==='Video error'?1:ms<100?4:ms<200?3:ms<400?2:1
 $('bars').dataset.level=n
 $('quality').textContent=['Playing','Ready','Connected'].includes(status)&&valid?Math.round(ms)+' ms':status
 $('netTitle').textContent=(guest?'Partner · ':'')+status
 $('stats').textContent=[valid?Math.round(ms)+' ms round trip':'Measuring connection',room.movie&&net?.mode,net?.height?net.height+'p':'',room.movie&&net?.mode==='Original'?net.ahead+'s buffered':''].filter(Boolean).join(' · ')
 $('netHint').textContent=guest?'These bars show your partner’s connection to you.':room.movie?.smooth?'Smooth adjusts picture quality to the connection. Original sends the full file quality.':'Bars show connection delay and buffering.'
}
setInterval(signal,1000)
function receiveLive(p){
 const remote=direct.remote()
 if(remote&&video.srcObject!==remote){
  video.srcObject=remote;modeTime=performance.now();stuck=0
 }
 timeline()
 if(!p.running){
  if(!video.paused)video.pause()
  $('resume').hidden=true
  stuck=0;modeTime=performance.now()
  return
 }
 if(!remote&&performance.now()-modeTime<10000)return
 if(remote&&video.paused&&$('resume').hidden)start()
 if(!$('resume').hidden||document.hidden){stuck=0;return}
 const frames=video.getVideoPlaybackQuality?.().totalVideoFrames
 if(!remote||video.readyState<2||remote.getVideoTracks()[0]?.muted||(frames>0&&frames===previousFrames)){
  if(!stuck)stuck=performance.now()
 }else stuck=0
 previousFrames=frames
 if(!remote||stuck&&performance.now()-stuck>7000){
  streamMode(++repairs<2||!navigator.serviceWorker?.controller)
 }
}
async function poll(){
 const then=performance.now(),before=command
 try{
 const next=await api('state',{lastId,film:room?.movie?.id,smooth:modeKey,network:localNetwork()})
 lastResponse=performance.now()
 const elapsed=lastResponse-then
 if(next.role==='guest'||!window.direct)ping=ping===null?elapsed:ping*.7+elapsed*.3
 const changed=next.movie?.id!==room?.movie?.id
 room=next
 if(!savingTheme&&next.theme!==currentTheme)applyTheme(next.theme)
 const host=room.role==='host',m=room.movie,p=room.play
 $('invite').hidden=$('more').hidden=!host
 $('choose').hidden=!host
 if(!host)$('hint').textContent='Your date is picking the movie…'
 $('count').innerHTML=icon('users')+(room.other?'2/2':'1/2')
 partnerIcon(room.other)
 $('presence').textContent=room.other?'Watching together':'Waiting for partner'
 if(!uploading&&(!failed||changed))$('sync').textContent=m&&p.running&&video.readyState<3?'Buffering on this device…':m?m.name:(room.other?'Your date is here 💕':'Playback syncs automatically')
 $('play').hidden=!host
 $('play').disabled=$('seek').disabled=!m||!host
 $('seek').title=host?'Seek':'Only the host can seek'
 if(changed){cinemaStarted=false;optOut=false}
 if(m&&p.running)cinemaStarted=true
 fitScreen()
 if(changed){
 failed=false;rev=-1;drag=false;video.hidden=!m;$('resume').hidden=true
 $('intro').hidden=$('scene').hidden=!!m
 repairs=0
 streamMode(!!(!host&&m?.smooth&&preferred))
 }
 chat(room.chat)
 signal()
 if(live)receiveLive(p)
 else if(m&&before===command&&video.readyState>=1&&!pending&&!drag&&!failed){
 const now=performance.now()
 const target=Math.min(video.duration,p.at+(p.running?Math.min(.4,(now-then)/2000):0))
 const drift=target-video.currentTime
 const fresh=rev!==p.rev
 // Never discard the current buffer just to chase a moving clock.
 const catchUp=p.running&&video.readyState>=3&&!video.seeking&&Math.abs(drift)>1.5&&
  now-lastJump>6000&&bufferedAt(target+0.5)
 if((fresh&&Math.abs(drift)>.18)||catchUp){
  video.currentTime=target
  lastJump=now
 }
 const rate=p.running&&!video.seeking&&Math.abs(drift)>.3&&
  (drift<0||bufferedAt(video.currentTime+2))?1+Math.sign(drift)*.04:1
 if(video.playbackRate!==rate)video.playbackRate=rate
 if(!p.running){if(!video.paused)video.pause();$('resume').hidden=true}
 else if(video.paused&&!video.ended&&$('resume').hidden)start()
 rev=p.rev
 }
 }catch(e){
 if(e.message==='direct'){
 fatal=true;video.pause();$('sync').textContent='Connection unavailable'
 modal('Could not connect','Keep the host tab open and use the latest invite. Try Chrome or Edge outside private mode. Some networks block direct connections. Switch networks and retry.',[['Retry',()=>location.reload()]])
 }else if(e.message==='403'||e.message==='409'){
 fatal=true;video.pause();video.removeAttribute('src');video.load();$('history').replaceChildren();$('sync').textContent='Room unavailable'
 modal(e.message==='409'?'Room is full':'Private room',e.message==='409'?'The partner seat is taken. Close the other tab and retry in a few seconds.':'Open your full invite link, or ask for a fresh one.',[['Retry',()=>location.reload()]])
 }else $('sync').textContent='Reconnecting…'
 }
 if(!fatal)setTimeout(poll,room?.play.running?275:500)
}
poll()

