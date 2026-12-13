const themes=['Rose Sunset','Moonlit Kiss','Aurora Lake','Honey Glow','First Snow','Cherry Bloom']
let selected=0
function preview(direction){
 selected=(selected+direction+themes.length)%themes.length
 const canvas=document.getElementById('scene')
 canvas.getContext('2d').drawImage(roomScenes[selected],0,0)
 canvas.setAttribute('aria-label','Two cats by a mountain lake · '+themes[selected])
 document.getElementById('theme').textContent=themes[selected]
 document.body.dataset.theme=selected
}
document.getElementById('prev').onclick=()=>preview(-1)
document.getElementById('next').onclick=()=>preview(1)
if('serviceWorker' in navigator)navigator.serviceWorker.register('./stream.js').catch(()=>{})
