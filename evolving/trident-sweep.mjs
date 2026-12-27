import R from '@dimforge/rapier3d-compat'
import {initial,propose} from './growth.js'
import {assemble} from './grid.js'
import {Race} from './race.js'
import assert from 'node:assert/strict'
await R.init()
const results=[]
for(let seed=2;seed<=20;seed+=2){
 const kinds=propose(initial(seed),seed,0).kinds
 const race=new Race(assemble(kinds),seed,2,8)
 try{
   while(!race.done)race.tick()
   const routes=race.balls.map(a=>a.routes[kinds.indexOf('trident')])
   const counts=[-1,0,1].map(side=>routes.filter(r=>r===side).length)
   results.push({seed,counts,finished:race.places.length,rescues:race.rescues})
   console.error(seed,counts,race.places.length,race.rescues)
   assert.equal(race.places.length,8)
   assert.equal(race.rescues,0)
   assert.equal(counts.reduce((a,b)=>a+b),8)
 }finally{race.free()}
}
console.log(JSON.stringify(results,null,2))
