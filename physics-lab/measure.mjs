import {init,RADIUS,DT} from '../m2/motion.js'
import {JOIN} from '../m4/courses.js'
import {tour} from './rigid.js'
import {writeFile} from 'node:fs/promises'
const radius=Number(process.argv[4]||RADIUS)
const experiment=process.argv.includes('--trial')
const pin=process.argv[5]?{s:Number(process.argv[5]),d:Number(process.argv[6])}:null
const model=experiment?(await import('./rigid.js')).trial:tour
await init()
const start=Number(process.env.FIRST_SEED||1)
const n=Number(process.argv[2]??24)
const results=[]
const median=v=>{v.sort((a,b)=>a-b);return (v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2}
for(const i of (pin||process.env.CRYSTAL?[1]:[1,2,0])){
 const t=model(i,radius,pin),rows=[]
 for(let seed=start;seed<start+n;seed++){
   const h=t.heat(t.spec(seed,1,0,seed))
   const span=Array(64).fill(0),ahead=Array(64).fill(0)
   let passes=0,chutePasses=0
   let max=0,near=0,ticks=0,intersect=0,deepest=0,collisions=0
   while(!h.done&&h.time<64){
     h.tick()
     let closest=Infinity,active=0
     for(const a of h.balls){
       if(a.feeding||a.finish!==null)continue
       active++
       for(const b of h.balls){
         if(b.slot<=a.slot||b.feeding||b.finish!==null)continue
         const ratio=a.p.distanceTo(b.p)/(2*radius)
         closest=Math.min(closest,ratio)
         const k=a.slot*8+b.slot
         // Only compare lanes which physically share a deck. Hysteresis
         // requires a .35-station lead in each direction to count a pass.
         if(!(h.course.crystal&&a.side!==b.side&&Math.min(a.s,b.s)<JOIN)&&Math.abs(a.s-b.s)>.35){
           const lead=Math.sign(a.s-b.s)
           if(ahead[k]&&lead!==ahead[k]){
             passes++
             if(h.course.crystal&&Math.max(a.s,b.s)<JOIN)chutePasses++
           }
           ahead[k]=lead
         }
         if(ratio<1.02){
           if(!span[k])collisions++
           max=Math.max(max,++span[k])
         }else span[k]=0
       }
     }
     if(active>=2){
       ticks++
       if(closest<1.02)near++
       if(closest<.95)intersect++
       deepest=Math.max(deepest,1-closest)
     }
   }
   rows.push({seed,passes,chutePasses,void:h.voided,reason:h.events.at(-1)?.reason,rescues:h.rescues,completed:h.balls.filter(b=>b.finish!==null).length,
     longest:max*DT,near:near/ticks,overlap:intersect/ticks,deepest,collisions,glass:h.events.filter(e=>e.type==='glass').length,first:h.order()[0].finish,last:h.order().at(-1).finish})
   h.free()
 }
 const summary={radius,chutePasses:rows.reduce((s,r)=>s+r.chutePasses,0),passes:rows.reduce((s,r)=>s+r.passes,0),course:['foundry','crystal','observatory'][i],n,valid:rows.filter(r=>r.completed===8).length,rescued:rows.filter(r=>r.rescues).length}
 for(const key of ['longest','near','overlap','deepest','collisions','glass','first','last'])summary[key]=Number(median(rows.map(r=>r[key])).toFixed(4))
 console.log(summary)
 results.push({summary,rows})
}
await writeFile(process.env.REPORT||'captures/physics-check/'+(experiment?'trial-'+radius:'baseline')+(pin?'-pin'+pin.s+'_'+pin.d:'')+'-'+n+(start===1?'':'-from'+start)+'.json',JSON.stringify(results,null,2))
