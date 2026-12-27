import R from '@dimforge/rapier3d-compat'
import assert from 'node:assert/strict'
import {Race} from './race.js'
import {assemble} from './grid.js'
import {Progress} from './progress.js'
await R.init()
const count=Number(process.argv[2]||2),results=[]
for(let season=0;season<count;season++){
 const seed=season===0?17:season
 const progress=new Progress(null,seed)
 for(let attempt=0;progress.state.number<=12;attempt++){
  assert.ok(attempt<18)
  const s=progress.state,layout=assemble(s.kinds),race=new Race(layout,s.seed,s.number,8,s.attempt)
  while(!race.done)race.tick()
  const split=layout.blocks.find(b=>b.kind==='splitter'),l=race.balls.filter(a=>a.routes[split.id]===-1),r=race.balls.filter(a=>a.routes[split.id]===1)
  const transit=balls=>balls.map(a=>a.splits[split.id+3]-a.splits[split.id]).filter(Number.isFinite)
  if(!race.voided){
   assert.equal(l.length+r.length,8)
   for(const a of race.balls)for(const b of layout.blocks.filter(b=>b.lanes))assert.equal(a.routes[b.id],a.routes[split.id])
  }
  const v={seed,heat:s.number,attempt:s.attempt,finished:race.places.length,seconds:race.time,rescues:race.rescues,voided:!!race.voided,left:l.length,right:r.length,leftTimes:transit(l),rightTimes:transit(r),failure:race.failure}
  const result=progress.complete(race);race.free()
  if(result)assert.equal(result.standings.reduce((a,b)=>a+b.points,0),39*v.heat)
  results.push(v)
  console.error(JSON.stringify(v))
 }
}
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length
const scored=results.filter(r=>!r.voided),left=scored.flatMap(r=>r.leftTimes),right=scored.flatMap(r=>r.rightTimes)
console.log(JSON.stringify({scored:scored.length,attempts:results.length,voids:results.length-scored.length,rescues:results.reduce((a,b)=>a+b.rescues,0),both:scored.filter(r=>r.left&&r.right).length,mean:avg(scored.map(r=>r.seconds)),left:avg(left),right:avg(right),results},null,2))
assert.equal(scored.length,12*count)
