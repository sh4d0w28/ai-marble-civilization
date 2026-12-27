import {starter,assemble} from './grid.js'
import R from '@dimforge/rapier3d-compat'
import {Race} from './race.js'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
await R.init()
const N=Number(process.argv[2]||2000),l=assemble(starter)
const times=[],errors=[],wins=Array(8).fill(0),branches=[0,0]
let assisted=0,complete=0
for(let i=0;i<N;i++){
 const r=new Race(l,901+i,1+i%12,8)
 while(!r.done)r.tick()
 if(r.voided||r.rescues)errors.push({i,failure:r.failure,rescues:r.events.filter(e=>e.kind==='rescue')})
 if(r.rescues)assisted++
 if(r.places.length===8){
   complete++
   wins[r.places[0].slot]++
   for(const a of r.places)branches[a.branch>0?1:0]++
 }
 times.push(r.time);r.free()
 if(i%200===199)console.log(i+1,complete,assisted)
}
times.sort((a,b)=>a-b)
const report={N,complete,assisted,wins,branches,median:times[Math.floor(N/2)],maximum:times.at(-1),errors:errors.slice(0,20)}
console.log(JSON.stringify(report))
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n')
assert.ok(complete===N&&assisted<=N*.005&&branches.every(n=>n>0))
