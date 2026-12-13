import http from 'node:http'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,rmSync,createReadStream,createWriteStream,readFileSync} from 'node:fs'
import {tmpdir,networkInterfaces} from 'node:os'
import {join} from 'node:path'
import {pipeline} from 'node:stream/promises'
import {Transform} from 'node:stream'
import {spawn} from 'node:child_process'
const key=()=>randomBytes(24).toString('hex')
const host=key(),port=Number(process.env.PORT||4173)
const online=process.argv.includes('--online')
const ip=Object.values(networkInterfaces()).flat().find(i=>i.family==='IPv4'&&!i.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address))?.address
let base=process.env.PUBLIC_URL||(online?'':ip?'http://'+ip+':'+port:'')
let guest=key(),seat='',last={host:0,guest:0},movie=null,chat=[],seq=0,busy=false
let play={at:0,running:false,since:0,rev:0}
const position=()=>play.at+(play.running?(Date.now()-play.since)/1000:0)
const dir=mkdtempSync(join(tmpdir(),'cozy-'))
const streams=new Map()
function erase(id){
 if(!id)return
 for(const [response,film] of streams)if(film===id)response.destroy()
 rmSync(join(dir,id),{force:true})
}
const stop=()=>{play={at:0,running:false,since:Date.now(),rev:play.rev+1}}
const files={'/':'index.html','/style.css':'style.css','/scene.js':'scene.js','/app.js':'app.js'}
const server=http.createServer(async(req,res)=>{
 const path=req.url.split('?')[0]
 res.setHeader('Cache-Control','private, no-store, no-transform')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; style-src 'self' 'unsafe-inline'")
 const send=(code,data={})=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
 try{
 if(Object.hasOwn(files,path)){
 res.setHeader('Content-Type',path==='/'?'text/html; charset=utf-8':path.endsWith('.css')?'text/css':'text/javascript')
 const source=readFileSync(new URL('./docs/'+files[path],import.meta.url),'utf8')
 return res.end(path==='/'?source.replace(/<!-- peer -->.*?<!-- end peer -->/,''):source)
 }
 if(movie&&path==='/film/'+movie.id){
 const {size,id}=movie
 let start=0,end=size-1
 const range=req.headers.range
 const h={'Content-Type':'video/mp4','Accept-Ranges':'bytes'}
 if(range){
 const m=/^bytes=(\d*)-(\d*)$/.exec(range)
 if(!m||(!m[1]&&!m[2]))return send(416)
 if(!m[1])start=Math.max(0,size-Number(m[2]))
 else {start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]))}
 if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}
 h['Content-Range']='bytes '+start+'-'+end+'/'+size
 }
 res.writeHead(range?206:200,{...h,'Content-Length':end-start+1})
 if(req.method==='HEAD')return res.end()
 streams.set(res,id);try{return await pipeline(createReadStream(join(dir,id),{start,end}),res)}finally{streams.delete(res)}
 }
 const token=req.headers.authorization
 const role=token===host?'host':token===guest?'guest':''
 if(!role||req.method!=='POST')return send(403)
 const client=req.headers['x-client']
 if(!client)return send(400)
 if(role==='guest'){
 if(seat&&seat!==client&&Date.now()-last.guest<12000)return send(409)
 seat=client
 }
 last[role]=Date.now()
 if(path==='/upload'&&role==='host'){
 if(busy)return send(409)
 const size=Number(req.headers['content-length']),id=key()
 if(!size||size>50*1024**3)return send(413)
 const name=decodeURIComponent(req.headers['x-name']||'Movie').slice(0,200)
 busy=true
 try{
 let prefix=Buffer.alloc(0)
 await pipeline(req,new Transform({transform(chunk,enc,done){
 if(prefix.length<12){prefix=Buffer.concat([prefix,chunk.subarray(0,12)])
 if(prefix.length>=12&&prefix.toString('ascii',4,8)!=='ftyp')return done(Error('MP4 expected'))}
 done(null,chunk)
 }}),createWriteStream(join(dir,id)))
 if(prefix.length<12)throw Error()
 erase(movie?.id);movie={id,size,name};stop();return send(200)
 }catch{erase(id);return send(422)}finally{busy=false}
 }
 req.setEncoding('utf8');let raw=''
 for await(const chunk of req){raw+=chunk;if(raw.length>4096)return send(413)}
 const d=JSON.parse(raw||'{}')
 if(role==='guest'&&(guest!==token||client!==seat))return send(403)
 if(path==='/control'&&movie&&d.id===movie.id&&Number.isFinite(d.at)&&d.at>=0){
 play={at:d.at,running:!!d.running,since:Date.now(),rev:play.rev+1}
 }else if(path==='/chat'&&typeof d.text==='string'&&d.text.trim()){
 chat.push({id:++seq,role,text:d.text.trim().slice(0,400),reaction:!!d.reaction});chat=chat.slice(-80)
 }else if(path==='/end'&&role==='host'&&!busy){
 erase(movie?.id);movie=null;stop();chat=[];guest=key();last.guest=0;seat=''
 }else if(path!=='/state')return send(400)
 send(200,{role,movie,chat,play:{...play,at:position()},other:Date.now()-last[role==='host'?'guest':'host']<12000,invite:role==='host'&&base?base+'/#'+guest:''})
 }catch{if(!res.headersSent&&!res.destroyed)send(400)}
})
let tunnel
process.on('exit',()=>{tunnel?.kill();rmSync(dir,{recursive:true,force:true})})
for(const s of ['SIGINT','SIGTERM','SIGBREAK'])process.on(s,()=>process.exit())
server.requestTimeout=0
server.listen(port,online||process.env.PUBLIC_URL?'127.0.0.1':'0.0.0.0',()=>{
 const local='http://127.0.0.1:'+port
 console.log('Private host link (keep to yourself) '+local+'/#'+host)
 if(process.argv.includes('--open'))spawn('explorer.exe',[local+'/#'+host])
 if(online){
 tunnel=spawn('tailscale',['funnel',String(port)])
 tunnel.on('error',()=>{console.error('Install Tailscale and sign in first');process.exit(1)})
 let log=''
 function read(chunk){
  process.stdout.write(chunk)
  log=(log+chunk).slice(-4096)
  const url=log.match(/https:\/\/[a-zA-Z0-9.-]+\.ts\.net(?=[\/\s])/)
  if(url&&!base){base=url[0];console.log('Online invite ready. Use Invite partner in the browser.')}
 }
 tunnel.stdout.on('data',read)
 tunnel.stderr.on('data',read)
 tunnel.on('exit',()=>{console.error('Funnel stopped. Complete any setup shown above and relaunch.');process.exit(1)})
 }
})

