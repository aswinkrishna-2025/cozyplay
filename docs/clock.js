// A seek, slow download or autoplay restriction belongs to one player.
// Only a room command changes the timeline shared by both players.
globalThis.roomClock = function () {
 let at=0,since=0,running=false,rev=0
 function set(time,play){
  at=time;running=play;since=performance.now();rev++
 }
 function state(){
  return {at:at+(running?(performance.now()-since)/1000:0),running,rev}
 }
 return {set,state}
}
