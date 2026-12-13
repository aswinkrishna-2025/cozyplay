// Shared by the browser host and optional Node server.
globalThis.roomClock = function () {
 let at=0,since=0,running=false,rev=0
 const waiting=new Set()
 const position=now=>at+(running&&!waiting.size?(now-since)/1000:0)
 function set(time,play){
  at=time;running=play;since=performance.now();rev++
  waiting.clear()
 }
 function state(role,report,other){
  const now=performance.now(),time=position(now),held=waiting.size>0
  if(!other)waiting.delete(role==='host'?'guest':'host')
  if(running&&report?.rev===rev){
   if(report.waiting)waiting.add(role)
   else waiting.delete(role)
  }
  if(held!==!!waiting.size){
   // Freeze at the stall point, then restart both clocks together.
   at=waiting.size&&Number.isFinite(report?.time)?Math.max(time-2,Math.min(time,report.time),0):time
   since=now
  }
  return {at:position(now),running,held:!!waiting.size,rev}
 }
 return {set,state}
}
