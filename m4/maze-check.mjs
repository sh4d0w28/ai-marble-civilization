import {results} from './version.mjs'
import {journeys,Labyrinth,cam,levels,interval,R} from './labyrinth.js'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
const model=new Labyrinth(0,()=>{})
const stats=journeys.map(({duration,length,keys},mask)=>{
 let step=0
 for(let i=1;i<keys.length;i++){
   const a=keys[i-1],b=keys[i]
   assert.ok(b.t>a.t&&b.p.y<=a.p.y+.00001)
   step=Math.max(step,b.p.distanceTo(a.p))
 }
 return {mask,duration,length,step}
})
const seen=Array.from({length:8},()=>new Set())
let closest=Infinity,caseAt=[]
const duration=cam.length*8*interval
for(let i=0;i<duration*120;i++){
  model.advance(i/120)
  const balls=model.heat.balls
  for(const a of balls){
    assert.ok(a.age>=0&&a.age<8*interval+.001)
    if(a.hidden)continue
    seen[a.id].add(a.mask)
    for(const b of balls){
      if(b.id<=a.id||b.hidden)continue
      const d=b.p.distanceTo(a.p)
      if(d<closest){closest=d;caseAt=[model.time,a.id,b.id,a.mask,b.mask,a.stage,b.stage]}
    }
  }
}
console.table(stats)
console.log({closest,caseAt})
assert.ok(closest>2*R)
assert.ok(stats.every(s=>s.duration>60&&s.duration<8*interval&&s.step<.15))
assert.ok(seen.every(s=>s.size===8))
const hash=createHash('sha256').update(readFileSync('m4/labyrinth.js')).digest('hex')
await writeFile(results+'cycle.json',JSON.stringify({hash,closest,duration,stats,colors:seen.map(s=>s.size)},null,2))
