const {chromium}=require('playwright'),{spawn}=require('child_process'),assert=require('node:assert/strict')
const site=process.env.TEST_SITE
const server=!site&&spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'4317',PUBLIC_URL:'http://127.0.0.1:4317'}})
if(server)server.stderr.pipe(process.stderr)
;(async()=>{
 const url=site||await new Promise(r=>server.stdout.once('data',b=>r(b.toString().trim().split(' ').pop())))
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const a=await browser.newPage({viewport:{width:1366,height:768}}),b=await browser.newPage({viewport:{width:390,height:844}})
 for(const p of [a,b]){p.on('pageerror',e=>console.log(e.message));p.setDefaultTimeout(35000);p.on('console',m=>{if(m.type()==='error')console.log(m.text().split('#')[0])})}
 await a.goto(url);if(site)await a.waitForFunction(()=>window.direct?.invite().length>0);await a.click('#invite');const link=await a.inputValue('#url');await a.click('#close')
 await a.screenshot({path:'desktop.png'})
 await b.goto(link);await b.waitForSelector('text=Watching together');await b.screenshot({path:'mobile.png'})
 await b.fill('#message','Hello');await b.press('#message','Enter');await a.waitForSelector('text=Hello')
 console.log('chat passed')
 await a.evaluate(async()=>{
 const canvas=document.createElement('canvas');canvas.width=320;canvas.height=180
 const ctx=canvas.getContext('2d'),stream=canvas.captureStream(20)
 const rec=new MediaRecorder(stream,{mimeType:'video/mp4;codecs=avc1.42001f'}),parts=[]
 rec.ondataavailable=e=>parts.push(e.data)
 const done=new Promise(r=>rec.onstop=r)
 rec.start()
 for(let i=0;i<80;i++){ctx.fillStyle='rgb('+i+',55,50)';ctx.fillRect(0,0,320,180);await new Promise(r=>setTimeout(r,50))}
 rec.stop();await done
 const dt=new DataTransfer();dt.items.add(new File(parts,'test.mp4',{type:'video/mp4'}));file.files=dt.files;file.dispatchEvent(new Event('change'))
 })
 await b.waitForFunction(()=>document.querySelector('video').readyState>=2)
 const film=await b.locator('video').evaluate(v=>v.src)
 if(site){
 const result=await b.evaluate(async url=>{const r=await fetch(url,{headers:{Range:'bytes=4-7'}});return [r.status,await r.text()]},film)
 assert.deepEqual(result,[206,'ftyp'])
 console.log('direct MP4 ranges passed')
 }else{
 const bytes=await fetch(film,{headers:{Range:'bytes=4-7'}})
 assert.equal(bytes.status,206)
 assert.equal(await bytes.text(),'ftyp')
 const header={Authorization:link.split('#')[1],'X-Client':'other'}
 assert.equal((await fetch(link.split('#')[0]+'state',{method:'POST',headers:header})).status,409)
 assert.equal((await fetch(link.split('#')[0]+'state',{method:'POST'})).status,403)
 console.log('range, room limit and private access passed')
 }
 await a.click('#play')
 await b.waitForFunction(()=>!document.querySelector('video').paused||!document.getElementById('resume').hidden)
 if(await b.isVisible('#resume'))await b.click('#resume')
 await b.waitForFunction(()=>document.querySelector('video').currentTime>.5)
 await b.click('#play');await a.waitForFunction(()=>document.querySelector('video').paused)
 await a.locator('#seek').evaluate(e=>{e.value=700;e.dispatchEvent(new Event('change'))})
 await b.waitForFunction(()=>document.querySelector('video').currentTime>2.5)
 console.log('play pause seek passed')
 await a.click('#more');await a.click('text=End room');await a.click('button:has-text("End room")')
 await b.waitForSelector('dialog[open]');if(!site)assert.equal((await fetch(film)).status,403);console.log('end passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server&&server.kill())

