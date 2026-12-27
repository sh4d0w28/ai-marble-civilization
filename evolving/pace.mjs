import R from '@dimforge/rapier3d-compat'
import {Race} from './race.js'
import {initial,legacyInitial,propose} from './growth.js'
import {assemble} from './grid.js'
await R.init()
const count=Number(process.argv[2]||24), samples=[];
for (let i=0;i<count;i++) {
 const seed=1+Math.floor(i/2),number=1+(i%2),start=(process.argv[3]==='legacy'?legacyInitial:initial)(seed),l=assemble(number===1?start:propose(start,seed,0).kinds)
 const r=new Race(l,seed,number,8);let sum=0, n=0, peak=0, bounce=0;
 while (!r.done){r.tick(); if (r.ticks % 12===0) for(const a of r.balls){if(a.finish!==null)continue; sum+=a.speed/l.L;n++;peak=Math.max(peak,a.speed/l.L); if(a.b.linvel().y>l.L*.4)bounce++;}}
 const out={seed,number,secs:r.time,complete:r.places.length,voided:!!r.voided,rescues:r.rescues,fail:r.failure,meanSpeed:sum/n,peak,bounce:bounce/n};samples.push(out);r.free();
 if(out.voided||out.rescues)console.error(JSON.stringify(out));
}
const mean=k=>samples.reduce((s,a)=>s+a[k],0)/samples.length
const sorted=samples.map(a=>a.secs).sort((a,b)=>a-b)
console.log(JSON.stringify({count,completed:samples.filter(a=>a.complete===8).length,voids:samples.filter(a=>a.voided).length,rescues:samples.reduce((s,a)=>s+a.rescues,0),mean:mean('secs'),median:sorted[Math.floor(count/2)],meanSpeed:mean('meanSpeed'),peak:Math.max(...samples.map(a=>a.peak)),bounce:mean('bounce'),samples},null,2))
