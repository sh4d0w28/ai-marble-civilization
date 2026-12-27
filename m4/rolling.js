// A short run of asperities as glass loads or unloads the board. Each
// contact dies away on its own. Constant travel never starts a source.
export function contactPattern(id,rate){
 let state=(id+1)*11939
 const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 const wave=new Float32Array(Math.ceil(rate*(.112+.063*random())))
 let pos=0
 while(pos<wave.length-rate*.022){
   const force=(.08+.92*random()**2)*Math.sin(Math.PI*(pos+rate*.009)/wave.length)
   const f=2*Math.PI*(.87+.26*random())
   for(let i=0;i<rate*.022;i++){
     const t=i/rate,p=f*t
     const wood=Math.sin(228*p)*Math.exp(-t*335)+.59*Math.sin(633*p)*Math.exp(-t*460)
     const edge=(.42*Math.sin(1870*p)+.67*(random()-.5))*Math.exp(-t*720)
     wave[pos+i]+=force*(1-Math.exp(-t*4200))*(wood+edge)
   }
   pos+=Math.max(1,Math.round(rate*(.002+.009*random())))
 }
 const peak=wave.reduce((m,s)=>Math.max(m,Math.abs(s)),0)
 return wave.map(x=>x/peak)
}
export function rollingContacts(ctx,bus){
 const buffers=new Map(),previous=new Map()
 let ready=0
 return (speed,balls=[])=>{
   const now=ctx.currentTime
   if(!(speed>0)){previous.clear();return}
   let best=.31,contact
   balls.forEach((a,i)=>{
     const id=a.id??i
     if(a.hidden||a.feeding||a.finish!=null){previous.delete(id);return}
     const v=a.speed==null?a.b?.linvel():null
     const velocity=v?Math.hypot(v.x,v.y,v.z):a.speed
     const last=previous.get(id)
     previous.set(id,{velocity,now})
     if(!last||now-last.now>.15||velocity<.32)return
     const change=Math.abs(last.velocity-velocity)
     if(change>best){best=change;contact={id,x:a.p.x,velocity}}
   })
   if(!contact||now<ready)return
   const {id,x,velocity}=contact
   ready=now+.42
   if(!buffers.has(id)){
     const samples=contactPattern(id,ctx.sampleRate)
     const buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate)
     buffer.copyToChannel(samples,0)
     buffers.set(id,buffer)
   }
   const source=ctx.createBufferSource(),gain=ctx.createGain()
   source.buffer=buffers.get(id)
   source.playbackRate.value=.78+.35*Math.min(1,velocity/3)
   gain.gain.value=.0055*Math.min(1,best)
   source.connect(gain)
   const pan=ctx.createStereoPanner?.()
   if(pan){
     pan.pan.value=Math.max(-.78,Math.min(.78,x/10))
     gain.connect(pan).connect(bus)
   }else gain.connect(bus)
   source.start()
 }
}
