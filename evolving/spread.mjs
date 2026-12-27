// Run from this checkout or against the evolving directory of a prior build.
import R from '@dimforge/rapier3d-compat'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const root=pathToFileURL(resolve(process.argv[2]||'evolving')+'/')
const {assemble,radius}=await import(new URL('grid.js',root))
const {initial,propose}=await import(new URL('growth.js',root))
const {Race}=await import(new URL('race.js',root))
await R.init()
const heats=Number(process.argv[3]||24)
const report={heats,near:0,samples:0,passes:0,leadChanges:0,seconds:0,voids:0,rescues:0,slots:Array(8).fill(0),sections:{}}
function rails(b,L){
 const segments=[]
 for(const s of [-1,1]){
   let last
   for(const row of b.rows){
     const [x,,z]=row.point(s*row.width)
     if(last){
       const dx=x-last.x,dz=z-last.z
       segments.push({...last,dx,dz,d2:dx*dx+dz*dz})
     }
     last={x,z}
   }
 }
 return p=>segments.some(({x,z,dx,dz,d2})=>{
   const t=Math.min(1,Math.max(0,((p.x-x)*dx+(p.z-z)*dz)/d2))
   return (p.x-x-t*dx)**2+(p.z-z-t*dz)**2<(1.5*radius*L)**2
 })
}
for(let i=0;i<heats;i++){
 const seed=Math.floor(i/2)+1,number=i%2+1
 const start=initial(seed),layout=assemble(number===1?start:propose(start,seed,0).kinds)
 const near=layout.blocks.map(b=>rails(b,layout.L))
 const race=new Race(layout,seed,number,8)
 try{
   while(!race.done){
     race.tick()
     if(race.ticks%12)continue
     for(const a of race.balls){
       if(!a.index||a.index>=layout.blocks.length-1)continue
       report.samples++
       const b=layout.blocks[a.index]
       const s=report.sections[b.kind]??={near:0,samples:0}
       s.samples++
       if(near[a.index](a.p)){report.near++;s.near++}
     }
   }
   report.rescues+=race.rescues
   if(race.voided){report.voids++;continue}
   report.seconds+=race.time
   report.slots[race.places[0].slot]++
   // A pass must survive to the next gate. Ignore intra-gate jitter.
   let prev
   for(let k=0;k<layout.blocks.length;k++){
     const ids=race.balls.slice().sort((a,b)=>a.splits[k]-b.splits[k]).map(a=>a.id)
     if(prev){
       if(prev[0]!==ids[0])report.leadChanges++
       for(let a=0;a<8;a++)for(let b=a+1;b<8;b++)
         if(prev.indexOf(ids[a])>prev.indexOf(ids[b]))report.passes++
     }
     prev=ids
   }
 }finally{race.free()}
}
for(const s of Object.values(report.sections))s.percent=+(100*s.near/s.samples).toFixed(1)
console.log(JSON.stringify({...report,wallPercent:+(100*report.near/report.samples).toFixed(2)}))
