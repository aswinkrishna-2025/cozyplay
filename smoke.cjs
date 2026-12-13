const {chromium}=require('playwright'),{spawn}=require('child_process'),assert=require('node:assert/strict')
const site=process.env.TEST_SITE
const server=!site&&spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'4317',PUBLIC_URL:'http://127.0.0.1:4317'}})
if(server)server.stderr.pipe(process.stderr)
;(async()=>{
 const url=site||await new Promise(r=>server.stdout.once('data',b=>r(b.toString().trim().split(' ').pop())))
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const a=await browser.newPage({viewport:{width:1366,height:768}}),b=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
 for(const p of [a,b]){p.on('pageerror',e=>console.log(e.message));p.setDefaultTimeout(35000);p.on('console',m=>{if(m.type()==='error')console.log(m.text().split('#')[0])})}
 await a.goto(url);if(site)await a.waitForFunction(()=>window.direct?.invite().length>0);await a.click('#invite');const link=await a.inputValue('#url');await a.click('#close')
 await a.screenshot({path:'desktop.png'})
 await b.goto(link);await b.waitForSelector('text=Watching together');await b.screenshot({path:'mobile.png'})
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
 const webm=process.env.FORMAT==='webm'
 assert.match(await a.getAttribute('#file','accept'),/video\/\*/)
 const signature=await a.evaluate(async webm=>{
 const canvas=document.createElement('canvas');canvas.width=320;canvas.height=180
 const ctx=canvas.getContext('2d'),stream=canvas.captureStream(20)
 const ac=new AudioContext(),tone=ac.createOscillator(),out=ac.createMediaStreamDestination()
 await ac.resume();tone.connect(out);tone.start();stream.addTrack(out.stream.getAudioTracks()[0])
 const rec=new MediaRecorder(stream,{mimeType:webm?'video/webm;codecs=vp8,opus':'video/mp4;codecs=avc1.42001f,mp4a.40.2'}),parts=[]
 rec.ondataavailable=e=>parts.push(e.data)
 const done=new Promise(r=>rec.onstop=r)
 rec.start()
 for(let i=0;i<80;i++){ctx.fillStyle='rgb('+i+',55,50)';ctx.fillRect(0,0,320,180);await new Promise(r=>setTimeout(r,50))}
 rec.stop();await done;await ac.close()
 const dt=new DataTransfer();dt.items.add(new File(parts,webm?'test.WEBM':'test.mp4',{type:webm?'':'video/mp4'}));file.files=dt.files;file.dispatchEvent(new Event('change'))
 return Array.from(new Uint8Array(await new Blob(parts).slice(4,8).arrayBuffer()))
 },webm)
 await b.waitForFunction(()=>document.querySelector('video').readyState>=2)
 const film=await b.locator('video').evaluate(v=>v.src)
 const result=await b.evaluate(async url=>{const r=await fetch(url,{headers:{Range:'bytes=4-7'}});return [r.status,r.headers.get('content-type'),Array.from(new Uint8Array(await r.arrayBuffer()))]},film)
 assert.deepEqual(result,[206,webm?'video/webm':'video/mp4',signature])
 console.log(result[1],'ranges passed')
 if(!site){
 const header={Authorization:link.split('#')[1],'X-Client':'other'}
 assert.equal((await fetch(link.split('#')[0]+'state',{method:'POST',headers:header})).status,409)
 assert.equal((await fetch(link.split('#')[0]+'state',{method:'POST'})).status,403)
 console.log('range, room limit and private access passed')
 }
 await b.evaluate(async()=>{
  const ctx=new AudioContext(),src=ctx.createMediaElementSource(document.querySelector('video'))
  window.meter=ctx.createAnalyser();src.connect(meter);meter.connect(ctx.destination);await ctx.resume()
 })
 await a.click('#play')
 await b.waitForFunction(()=>!document.querySelector('video').paused||!document.getElementById('resume').hidden)
 if(await b.isVisible('#resume'))await b.click('#resume')
 await b.waitForFunction(()=>document.querySelector('video').currentTime>.5)
 await b.waitForFunction(()=>{const v=new Uint8Array(meter.frequencyBinCount);meter.getByteFrequencyData(v);return Math.max(...v)>50},{},{timeout:3500})
 console.log('guest decoded audio',await b.evaluate(()=>document.querySelector('video').duration))
 await b.locator('video').evaluate(v=>Object.defineProperty(v,'readyState',{configurable:true,value:2})&&true)
 await a.waitForFunction(()=>document.querySelector('video').paused&&document.querySelector('#sync').textContent.includes('Waiting for both'))
 await b.locator('video').evaluate(v=>delete v.readyState)
 await a.waitForFunction(()=>!document.querySelector('video').paused)
 await b.waitForFunction(()=>!document.querySelector('video').paused)
 console.log('buffer hold and resume passed')
 await b.click('#play');await a.waitForFunction(()=>document.querySelector('video').paused)
 await a.locator('#seek').evaluate(e=>{e.value=700;e.dispatchEvent(new Event('change'))})
 await b.waitForFunction(()=>document.querySelector('video').currentTime>2.5)
 console.log('play pause seek passed')
 await a.click('#more');await a.click('text=End room');await a.click('button:has-text("End room")')
 await b.waitForSelector('dialog[open]');if(!site)assert.equal((await fetch(film)).status,403);console.log('end passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server&&server.kill())

