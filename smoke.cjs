const {chromium}=require('playwright'),{spawn}=require('child_process'),assert=require('node:assert/strict')
const site=process.env.TEST_SITE
const server=!site&&spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'4317',PUBLIC_URL:'http://127.0.0.1:4317'}})
if(server)server.stderr.pipe(process.stderr)
;(async()=>{
 const url=site?new URL('watch.html',site).href:await new Promise(r=>server.stdout.once('data',b=>r(b.toString().trim().split(' ').pop())))
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const a=await browser.newPage({viewport:{width:1366,height:768}}),b=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
 for(const p of [a,b]){p.on('pageerror',e=>console.log(e.message));p.setDefaultTimeout(35000);p.on('console',m=>{if(m.type()==='error')console.log(m.text().split('#')[0])})}
 await a.goto(url);if(site)await a.waitForFunction(()=>window.direct?.invite().length>0);await a.click('#invite');const link=await a.inputValue('#url');await a.click('#close')
 await a.screenshot({path:'desktop.png'})
 if(site){
  await b.goto(url)
  await b.tap('#join')
  await b.fill('#joinLink','https://example.invalid/#123')
  await b.tap('#actions button')
  await b.waitForSelector('text=Paste the full Cozyplay invite link')
  await b.fill('#joinLink',link)
  await b.tap('#actions button')
 }else await b.goto(link)
 await b.waitForSelector('text=Watching together');await b.screenshot({path:'mobile.png'})
 await a.click('#themes')
 await a.screenshot({path:'themes.png'})
 assert.equal(await a.locator('.themePicker canvas').count(),6)
 await a.click('[data-id="2"]')
 await b.waitForSelector('body[data-theme="2"]')
 await b.tap('#themes')
 await b.screenshot({path:'themes-mobile.png'})
 await b.tap('[data-id="3"]')
 await a.waitForSelector('body[data-theme="3"]')
 await a.screenshot({path:'honey.png'})
 console.log('theme sync in both directions passed')
 await b.fill('#message','Hello');await b.press('#message','Enter');await a.waitForSelector('text=Hello')
 console.log('chat passed')
 await b.tap('#notes')
 await b.tap('#choices button:first-child')
 await a.waitForSelector('#history .bubble:has-text("I love you")')
 await a.click('#hug')
 await b.waitForSelector('.burst strong')
 await b.tap('#expand')
 assert.equal(await b.locator('#choices button').count(),42)
 await b.tap('#choices button:nth-child(7)')
 await a.waitForSelector('#history .bubble:has-text("🫶")')
 for(const width of [320,360,390,430]){
  await b.setViewportSize({width,height:800})
  assert.ok(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 await b.setViewportSize({width:390,height:844})
 console.log('touch notes, hugs, reactions and phone widths passed')
 let film
 const smooth=site&&!!process.env.SMOOTH
 const webm=process.env.FORMAT==='webm'
 assert.match(await a.getAttribute('#file','accept'),/video\/\*/)
 if(site)await a.evaluate(()=>{
  const read=Blob.prototype.arrayBuffer
  Blob.prototype.arrayBuffer=async function(){
   if(this.size>=131072)await new Promise(r=>setTimeout(r,180))
   return read.call(this)
  }
 })
 const signature=await a.evaluate(async webm=>{
 const canvas=document.createElement('canvas');canvas.width=320;canvas.height=180
 const ctx=canvas.getContext('2d'),stream=canvas.captureStream(20)
 const ac=new AudioContext(),tone=ac.createOscillator(),out=ac.createMediaStreamDestination()
 await ac.resume();tone.connect(out);tone.start();stream.addTrack(out.stream.getAudioTracks()[0])
 const rec=new MediaRecorder(stream,{mimeType:webm?'video/webm;codecs=vp8,opus':'video/mp4;codecs=avc1.42001f,mp4a.40.2'}),parts=[]
 rec.ondataavailable=e=>parts.push(e.data)
 const done=new Promise(r=>rec.onstop=r)
 rec.start()
 const frame=ctx.createImageData(320,180)
 for(let i=0;i<200;i++){
  for(let j=0;j<frame.data.length;j+=4){
   frame.data[j]=Math.random()*255;frame.data[j+1]=i;frame.data[j+2]=90;frame.data[j+3]=255
  }
  ctx.putImageData(frame,0,0);await new Promise(r=>setTimeout(r,50))
 }
 rec.stop();await done;await ac.close()
 const dt=new DataTransfer();dt.items.add(new File(parts,webm?'test.WEBM':'test.mp4',{type:webm?'':'video/mp4'}));file.files=dt.files;file.dispatchEvent(new Event('change'))
 const blob=new Blob(parts)
 if(blob.size<524288)throw Error('Need a multi-block fixture')
 return Array.from(new Uint8Array(await blob.slice(131064,131080).arrayBuffer()))
 },webm)
 if(site){
  await b.waitForFunction(()=>document.querySelector('#smooth').getAttribute('aria-pressed')==='true')
  if(!smooth){
   await b.tap('#signal');await b.tap('#original');await b.tap('#signal')
  }
 }
 if(!smooth){
 await b.waitForFunction(()=>document.querySelector('video').readyState>=2)
 film=await b.locator('video').evaluate(v=>v.src)
 const result=await b.evaluate(async url=>{const r=await fetch(url,{headers:{Range:'bytes=131064-131079'}});return [r.status,r.headers.get('content-type'),Array.from(new Uint8Array(await r.arrayBuffer()))]},film)
 assert.deepEqual(result,[206,webm?'video/webm':'video/mp4',signature])
 console.log(result[1],'ranges passed')
 if(!site){
 const header={Authorization:link.split('#')[1],'X-Client':'other'}
 assert.equal((await fetch(link.split('#')[0]+'state',{method:'POST',headers:header})).status,409)
 assert.equal((await fetch(link.split('#')[0]+'state',{method:'POST'})).status,403)
 console.log('range, room limit and private access passed')
 }
 }else{
  await a.waitForFunction(()=>document.querySelector('video').readyState>=2)
  await a.click('#play')
  await b.waitForFunction(()=>document.querySelector('video').srcObject?.getVideoTracks().length>0,{},{timeout:12500})
  console.log('adaptive stream received')
 }
 await b.evaluate(async()=>{
  const ctx=new AudioContext(),el=document.querySelector('video')
  const src=el.srcObject?ctx.createMediaStreamSource(el.srcObject):ctx.createMediaElementSource(el)
  window.meter=ctx.createAnalyser();src.connect(meter);meter.connect(ctx.destination);await ctx.resume()
 })
 if(!smooth)await a.click('#play')
 await b.waitForFunction(()=>!document.querySelector('video').paused||!document.getElementById('resume').hidden)
 if(await b.isVisible('#resume'))await b.click('#resume')
 await b.waitForFunction(()=>document.querySelector('video').currentTime>.5)
 if(smooth)console.log(await b.evaluate(()=>{const v=document.querySelector('video');return [v.srcObject?.getTracks().map(t=>[t.kind,t.muted,t.readyState]),v.videoWidth,v.paused,v.muted,v.getVideoPlaybackQuality().totalVideoFrames]}))
 await b.waitForFunction(()=>{const v=new Uint8Array(meter.frequencyBinCount);meter.getByteFrequencyData(v);return Math.max(...v)>50},{},{timeout:3500})
 if(smooth){
  await b.waitForFunction(()=>document.querySelector('video').videoWidth>0&&document.querySelector('video').getVideoPlaybackQuality().totalVideoFrames>4)
  await a.waitForFunction(()=>document.querySelector('#netTitle').textContent.includes('Playing'))
  console.log('guest receiving frames, host sees',await a.textContent('#stats'))
 }
 console.log('guest decoded audio')
 await a.evaluate(()=>{window.pauses=0;document.querySelector('video').addEventListener('pause',()=>window.pauses++)})
 const initial=await a.locator('video').evaluate(v=>v.currentTime)
 await b.locator('video').evaluate(v=>{
  Object.defineProperty(v,'readyState',{configurable:true,value:2})
  v.pause();document.getElementById('resume').hidden=false
 })
 await b.waitForSelector('text=Buffering on this device…')
 await a.waitForTimeout(950)
 assert.equal(await a.evaluate(()=>window.pauses),0)
 assert.ok(await a.locator('video').evaluate(v=>v.currentTime)>initial+.6)
 await b.locator('video').evaluate(v=>delete v.readyState)
 await b.tap('#resume')
 await b.waitForFunction(()=>!document.querySelector('video').paused)
 console.log('guest buffering and tap prompt did not pause host')
 assert.ok(await b.isHidden('#play'))
 assert.ok(await b.isDisabled('#seek'))
 await b.setViewportSize({width:844,height:390})
 await b.waitForSelector('body.cinema')
 const bounds=await b.locator('#screen').boundingBox()
 assert.equal(bounds.width,844);assert.equal(bounds.height,390)
 await b.tap('video',{position:{x:350,y:120}})
 await b.tap('#cinemaThemes')
 await b.tap('[data-id="1"]')
 await a.waitForSelector('body[data-theme="1"]')
 assert.equal(await b.locator('video').evaluate(v=>v.paused),false)
 await b.tap('#mute')
 assert.ok(await b.locator('video').evaluate(v=>v.muted))
 assert.equal(await a.locator('video').evaluate(v=>v.muted),false)
 const denied=await b.evaluate(async()=>{
  try{return (await api('control',{id:room.movie.id,running:false,at:0})).play.running}
  catch(e){return ['403','400'].includes(e.message)}
 })
 assert.ok(denied)
 await a.fill('#message','How are you?');await a.press('#message','Enter')
 await b.tap('#floating button')
 await b.fill('#quickText','Love this scene')
 await b.press('#quickText','Enter')
 await a.waitForSelector('#history .bubble:has-text("Love this scene")')
 await a.fill('#message','Still playing');await a.press('#message','Enter')
 await b.waitForSelector('#floating button')
 await b.waitForSelector('#floating button',{state:'detached',timeout:2800})
 assert.equal(await a.evaluate(()=>window.pauses),0)
 assert.equal(await b.locator('video').evaluate(v=>v.paused),false)
 console.log('guest controls blocked, independent sound, landscape, two-second messages and live reply passed')
 await a.locator('video').hover()
 await a.click('#play');await b.waitForFunction(()=>document.querySelector('video').paused)
 await a.locator('#seek').evaluate(e=>{e.value=200;e.dispatchEvent(new Event('change'))})
 if(smooth){
  await b.waitForFunction(()=>Math.abs(document.querySelector('#seek').value-200)<20,{},{timeout:4000})
  await b.waitForTimeout(500)
  assert.ok(await a.locator('video').evaluate(v=>v.paused))
  assert.ok(await b.locator('video').evaluate(v=>v.paused))
  const frames=await b.locator('video').evaluate(v=>v.getVideoPlaybackQuality().totalVideoFrames)
  await a.locator('video').hover();await a.click('#play')
  await b.waitForFunction(n=>document.querySelector('video').getVideoPlaybackQuality().totalVideoFrames>n+3,frames,{timeout:6000})
  console.log('adaptive video resumed after seeking')
 }
 else await b.waitForFunction(()=>{const v=document.querySelector('video');return Math.abs(v.currentTime-v.duration*.2)<.3})
 console.log('play pause seek passed')
 await a.click('#more');await a.click('text=End room');await a.click('button:has-text("End room")')
 await b.waitForSelector('dialog[open]');if(!site)assert.equal((await fetch(film)).status,403);console.log('end passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server&&server.kill())

