// A rolling marble excites short, uneven taps in the board. Generate a
// repeatable contact pattern per ball once. No continuous noise or ambience.
export function contactPattern(id,rate){
 let state=(id+1)*11939
 const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 const wave=new Float32Array(Math.ceil(rate*(1.37+.079*id)))
 const tau=2*Math.PI
 let position=0
 while(position<wave.length){
   const rough=random()**3,level=(.15+rough)*(.7+.3*Math.cos(tau*position/wave.length*5))
   const pitch=(.89+.23*random())*(1+.012*id)
   for(let i=0;i<rate*.021;i++){
     const t=i/rate,p=tau*pitch*t
     const body=Math.sin(268*p)*Math.exp(-t*290)+.56*Math.sin(552*p)*Math.exp(-t*395)
     const glass=.28*Math.sin(1510*p)*Math.exp(-t*610)
     wave[(position+i)%wave.length]+=level*(1-Math.exp(-t*3300))*(body+glass)
   }
   position+=Math.max(1,Math.round(rate*(.0019+.0063*random())))
 }
 const peak=wave.reduce((m,s)=>Math.max(m,Math.abs(s)),0)
 return wave.map(x=>x/peak)
}
export function rollingContacts(ctx,bus){
 const voices=new Map()
 function voice(id){
   const pattern=contactPattern(id,ctx.sampleRate)
   const buffer=ctx.createBuffer(1,pattern.length,ctx.sampleRate)
   buffer.copyToChannel(pattern,0)
   const source=ctx.createBufferSource(),gain=ctx.createGain()
   source.buffer=buffer;source.loop=true;gain.gain.value=0
   source.connect(gain)
   const pan=ctx.createStereoPanner?.()
   if(pan)gain.connect(pan).connect(bus)
   else gain.connect(bus)
   source.start()
   const v={source,gain,pan}
   voices.set(id,v)
   return v
 }
 return (speed,balls=[])=>{
   const now=ctx.currentTime
   for(const v of voices.values())v.level=0
   if(speed>0)balls.forEach((a,i)=>{
     if(a.hidden||a.feeding||a.finish!=null)return
     let velocity=a.speed
     if(velocity==null&&a.b){
       const v=a.b.linvel()
       velocity=Math.hypot(v.x,v.y,v.z)
     }
     if(!(velocity>.035))return
     const id=a.id??i
     const v=voices.get(id)??voice(id)
     const load=Math.min(1,velocity/2.8)
     v.level=.017*load**.76
     v.source.playbackRate.setTargetAtTime(.56+.63*load,now,.065)
     v.pan?.pan.setTargetAtTime(Math.max(-.78,Math.min(.78,a.p.x/10)),now,.06)
   })
   for(const v of voices.values())v.gain.gain.setTargetAtTime(v.level,now,.024)
 }
}
