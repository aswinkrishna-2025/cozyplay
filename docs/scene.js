(()=>{
const get=id=>document.getElementById(id)
let c=get('scene').getContext('2d'),seed=193
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
function fade(y,h,...colors){
 const g=c.createLinearGradient(0,y,0,y+h)
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));box(0,y,512,h,g)
}
function star(x,y,s,col){box(x-s,y,s*2+1,1,col);box(x,y-s,1,s*2+1,col);box(x,y,1,1,'#fff5ca')}
fade(0,181,'#201c4b','#4e377c','#a8518a','#f58187','#ffbe8e')
for(let i=0;i<215;i++){
 let x=rand()*512,y=rand()*126
 if(i%17===0)star(x,y,i%3+1,'#ffdaef')
 else box(x,y,1,1,rand()>.6?'#fff7f4':'#e5b2fa91')
}
const glow=c.createRadialGradient(359,122,12,359,122,119)
glow.addColorStop(0,'#ffcc8cbd');glow.addColorStop(1,'#ff808000');box(237,0,260,180,glow)
for(let y=-34;y<=34;y++){
 let d=Math.round(Math.sqrt(34**2-y*y))
 box(359-d,119+y,2*d+1,1,y>23?'#ffcf93':y>10?'#ffdd9e':'#fff1c0')
}
function cloud(x,y,w,h,color,edge){
 for(let i=0;i<w;i+=2){
 let v=Math.sin(i/w*Math.PI),a=Math.floor(v*h*(.65+.18*Math.sin(i/7)+.17*Math.sin(i/3.2)+rand()*.08))
 box(x+i,y-a,2,a,color);if(a>1)box(x+i,y-1,2,1,edge)
 }
 for(let i=0;i<14;i++)box(x+rand()*w,y+rand()*5,rand()*22,1,edge)
}
cloud(390,70,170,27,'#744480','#b65a91')
cloud(211,90,104,13,'#b65a91','#ec819e')
cloud(373,108,143,20,'#d7698c','#ffa090')
cloud(292,133,54,5,'#f7928a','#ffb094')
cloud(349,143,112,5,'#ff9484','#ffbc94')
cloud(-30,72,191,24,'#694178','#a75688')
function mountains(y,h,col,off){
 let noise=0
 for(let x=0;x<512;x++){
 noise=noise*.94+rand()*2-1
 let a=Math.abs(x-356)/170*h+h*(Math.sin(x/20+off)*.28+Math.sin(x/8+off)*.12)+noise
 box(x,y-a,1,182-y+a,col)
 }}
mountains(167,29,'#af577e',1)
mountains(177,38,'#704071',3)
mountains(182,29,'#483164',7)
fade(181,107,'#eb8198','#96518a','#473676','#15142d')
for(let i=0;i<1350;i++){
 let x=rand()*512,y=rand()*91
 box(x,y+181,rand()*13,1,Math.abs(x-357)<rand()*(16+y/2)?'#ffcb92aa':rand()>.5?'#35266342':'#ff99ae55')
}
for(let i=0;i<130;i++){
 let x=rand()*512
 if(x>311&&x<391)continue
 let h=rand()*10+2
 box(x,182-h,7,h,'#372754')
 for(let j=0;j<4;j++)if(rand()>.5)box(x+rand()*6,183-rand()*h,1,1,'#ffb282')
}
function pine(x,y,h,col){
 box(x-1,y-h,3,h,col)
 for(let i=1;i<h*.92;i++){
 let w=(i*.16+1)*(.54+(i%(h/8))/(h/8)*.6)+rand()*2
 box(x-w,y-h+i,w*2,1,col)
 }}
for(let i=0;i<52;i++){
 let x=410+rand()*102
 pine(x,190+(x-410)*.22,rand()*(x-407)*.85+8,'#30204d')
}
for(let x=0;x<512;x++)box(x,239+Math.sin(x/54)*9-Math.max(0,x-404)*.28+rand()*4,1,95,'#17142e')
for(let i=0;i<120;i++){
 let x=rand()*512
 if(x>257&&x<414)continue
 pine(x,251,rand()*Math.abs(x-338)*.58+15,'#191631')
}
pine(489,246,218,'#14132b');pine(460,246,155,'#17132d')
for(let i=0;i<1200;i++){
 let x=rand()*512,y=236+rand()*46-Math.max(0,x-404)*.27
 box(x,y,rand()*5,2,rand()>.5?'#32204a':'#24183b')
 if(rand()>.9)box(x,y-1,2,2,rand()>.5?'#ff9e9d':'#aa5399')
}
for(let i=0;i<55;i++)box(275+rand()*172,245+rand()*8,12,1,'#100f28')
function cat(x,y,s,fur,light,shadow,dir){
 const r=(a,b,w,h,col=fur)=>box(x+a*s,y+b*s,w*s,h*s,col)
 for(let j=0;j<43;j++)r(dir*j,-3+Math.sin(j/8)*3,4,5,shadow)
 for(let j=0;j<34;j++){
 let w=Math.round(10+Math.sin(j/42*Math.PI)*6)
 r(-w,j-34,w*2,1,shadow);r(-w+1,j-34,w*2-4,1,fur);r(-w,j-34,2,1,light)
 }
 for(let j=0;j<15;j++){
 r(-13,-61+j,j*.9+1,1,light);r(-12,-60+j,j*.85+1,1)
 r(13-j*.9,-61+j,j*.9+1,1,light);r(13-j*.9,-59+j,j*.9,1)
 }
 for(let j=-11;j<=11;j++){
 let w=Math.round(Math.sqrt(144-j*j)*1.28)
 r(-w,-42+j,2*w,1,j<-9?light:shadow)
 if(j>-10)r(-w,-42+j,2*w-2,1,fur)
 r(-w,-42+j,1,1,light)
 }
}
cat(344,244,1.06,'#201938','#ef9194','#100f27',-1)
cat(373,245,.88,'#efac94','#ffe1b1','#bb7288',1)
function heart(x,y,s){
 ;['01100110','11111111','11111111','01111110','00111100','00011000'].forEach((row,j)=>[...row].forEach((p,i)=>{if(+p)box(x+i*s,y+j*s,s,s,'#ff628f')}))
 box(x+s,y+s,s,s,'#ffe5dc')
}
heart(354,163,1.5)
let shade=c.createLinearGradient(0,0,355,0)
shade.addColorStop(0,'#100f29ba');shade.addColorStop(.55,'#23173994');shade.addColorStop(1,'#24143400')
box(0,0,512,288,shade)
for(let [x,y] of [[54,34],[152,64],[243,48],[290,120],[389,24],[269,201],[418,88],[90,190]])star(x,y,2,'#ffdced')
// Keep the movie separate. Each room gets its own pixel-art backdrop.
const original=get('scene')
const ramps=[
 null,
 ['#08091c','#171637','#29295b','#444788','#7c76c0','#d8c0ff','#fff8fb'],
 ['#04131c','#0c2233','#124551','#19706f','#43b69e','#a0f5ce','#fffbd7'],
 ['#1b0e18','#352033','#6e3540','#b85c3e','#ec944a','#ffd38a','#fff8da'],
 ['#071125','#14263c','#254967','#4776a2','#86bde3','#ceedff','#fffefe'],
 ['#1b0b24','#391932','#712853','#ad4472','#e97c9c','#ffbeca','#fff4ed']
]
window.roomScenes=ramps.map((ramp,id)=>{
 const art=document.createElement('canvas')
 art.width=512;art.height=288
 c=art.getContext('2d');c.drawImage(original,0,0)
 if(!ramp)return art
 const pixels=c.getImageData(0,0,512,288),data=pixels.data
 const colors=ramp.map(v=>v.slice(1).match(/../g).map(x=>parseInt(x,16)))
 const table=Array.from({length:256},(_,v)=>{
  const t=v*6/255,k=Math.min(5,Math.floor(t))
  return colors[k].map((n,j)=>Math.round(n+(colors[k+1][j]-n)*(t-k)))
 })
 for(let k=0;k<data.length;k+=4){
  const rgb=table[(data[k]*3+data[k+1]*4+data[k+2])>>3]
  data[k]=rgb[0];data[k+1]=rgb[1];data[k+2]=rgb[2]
 }
 c.putImageData(pixels,0,0)
 function light(x,y,r,tint){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,tint);g.addColorStop(1,tint.slice(0,7)+'00')
  box(x-r,y-r,r*2,r*2,g)
 }
 if(id===1){
  for(let y=-33;y<=33;y++)for(let x=-34;x<=34;x++){
   if(x*x+y*y<1170&&(x-13)**2+(y+10)**2<1120)box(359+x,119+y,1,1,'#59569a')
  }
  for(const [x,y] of [[250,60],[419,40],[148,36],[312,86]]){
   for(let i=0;i<41;i++)box(x+i,y-Math.floor(i/2),2,1,'rgba(210,200,255,'+(1-i/41)+')')
   star(x,y,2,'#fff8f0')
  }
 }
 if(id===2){
  for(let band=0;band<2;band++)for(let x=0;x<512;x+=2){
   const y=53+band*18+Math.sin(x/44+band)*20+Math.sin(x/19)*6
   const g=c.createLinearGradient(0,y-65,0,y+9)
   g.addColorStop(0,'#4fffff00');g.addColorStop(.86,band?'#6effab':'#5fefff');g.addColorStop(1,'#60ffd400')
   c.globalAlpha=(.2+rand()*.23)*Math.min(1,x/232)
   box(x,y-65,2,75,g)
  }
  c.globalAlpha=1
 }
 if(id===3){
  for(let x=0;x<512;x++){
   const y=9+27*Math.abs(Math.sin(x/87))
   box(x,y,1,2,'#2b1725')
   if(x%26===11){
    box(x-1,y,3,6,'#3d1a20');light(x,y+9,16,'#ffb244b0')
    box(x-2,y+6,5,6,'#ffbe56');box(x-1,y+7,3,4,'#fff5c6')
   }
  }
  for(let i=0;i<40;i++)star(214+rand()*282,147+rand()*92,1,'#ffdb7b')
 }
 if(id===4){
  for(let i=0;i<490;i++){
   const x=rand()*512,y=rand()*270
   if(x<240&&y>60&&y<206)continue
   const size=i%11?1:2
   box(x,y,size,size,i%3?'#f2fdff99':'#eefaff')
  }
  for(let x=0;x<512;x++)if(x<303||x>401)box(x,240+Math.sin(x/54)*9-Math.max(0,x-404)*.28,1,4+rand()*5,'#bad9f5')
 }
 if(id===5){
  const petals=['#ffb5cc','#d76392','#f38cb1','#ffe2e8']
  for(const side of [0,512])for(let i=0;i<90;i++){
   const d=rand()*153,x=side?512-d:d,y=rand()*(71-d*.38)-8
   for(let j=0;j<16;j++)box(x+rand()*22-11,y+rand()*14-7,4+rand()*4,3+rand()*4,petals[Math.floor(rand()*3)])
  }
  for(let i=0;i<64;i++){
   const x=rand()*512,y=rand()*250
   if(x<242&&y>63&&y<205)continue
   box(x,y,3,2,'#ffb6ce');box(x+2,y-1,2,2,'#ffe4e9')
  }
 }
 heart(354,163,1.5)
 return art
})
if(!get('partner'))return
function avatar(el,fur){
 c=el.getContext('2d');c.clearRect(0,0,16,16)
 for(let i=0;i<3;i++){box(2,3+i,i+1,1,fur);box(13-i,3+i,i+1,1,fur)}
 box(2,6,12,7,fur);box(1,8,14,4,fur);box(4,12,8,2,fur)
 box(4,8,1,2,'#302039');box(11,8,1,2,'#302039');box(7,10,2,1,'#713955')
 box(3,10,2,1,'#ff888d');box(11,10,2,1,'#ff888d')
}
document.querySelectorAll('.avatar').forEach(el=>avatar(el,'#fff0cf'))
window.partnerIcon=on=>{
 const el=get('partner');el.classList.toggle('away',!on)
 if(on)avatar(el,'#c3bbeb')
 else{c=el.getContext('2d');c.clearRect(0,0,16,16);box(5,8,7,1,'#b4acc5');box(8,5,1,7,'#b4acc5')}
}
partnerIcon(false)
c=get('letter').getContext('2d')
star(3,6,2,'#ffcf8a');star(28,3,1,'#ff93ca');star(29,23,2,'#ffcf8a')
box(5,10,22,14,'#d37aa7');box(6,11,20,12,'#ffc3d2')
for(let i=0;i<10;i++){box(6+i,11+i*.75,1,2,'#d37aa7');box(25-i,11+i*.75,1,2,'#d37aa7');box(6+i,10,1,1+i*.75,'#ffe2e4');box(25-i,10,1,1+i*.75,'#ffe2e4')}
heart(12,14,1);heart(14,1,1)
})()
