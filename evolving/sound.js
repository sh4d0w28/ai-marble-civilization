// Ignore gate telemetry, glancing contacts and the quieter part of a
// cluster. Event times come from the fixed simulation, even on slow phones.
export function raceSounds(){
 let next=0
 return e=>{
   if(e.t<next)return
   const glass=e.kind==='glass'
   const threshold=glass?.115:e.kind==='paddle'?.14:.29
   if(!(e.dv>=threshold))return
   next=e.t+.09
   const strength=Math.min(1,e.dv/(threshold*2.5))
   return {kind:glass?'glass':'wood',scale:(glass?.28:.41)*strength}
 }
}
