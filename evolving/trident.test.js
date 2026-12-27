import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {Progress} from './progress.js'
import {assemble,panels} from './grid.js'
import {Race} from './race.js'
await R.init()
test('three physical paths rejoin, score once and survive the next heat handoff',()=>{
 const progress=new Progress(null,6)
 progress.complete({done:true,places:Array.from({length:8},(_,id)=>({id,finish:id+1}))})
 const layout=assemble(progress.state.kinds),tri=layout.blocks.find(b=>b.kind==='trident')
 assert.ok(tri)
 assert.equal(panels(tri).filter(p=>p.type==='island').length,64)
 const race=new Race(layout,6,2,8)
 try{
   while(!race.done)race.tick()
   assert.equal(race.rescues,0)
   assert.equal(race.places.length,8)
   assert.deepEqual(new Set(race.balls.map(b=>b.routes[tri.id])),new Set([-1,0,1]))
   progress.complete(race)
   const resumed=new Progress(null,0,JSON.stringify(progress.state))
   assert.equal(resumed.state.number,3)
   assert.equal(resumed.state.kinds[tri.id],'trident')
   assert.equal(resumed.state.kinds.filter(k=>k==='splitter').length,2)
   assert.equal(resumed.league.standings().reduce((sum,row)=>sum+row.points,0),78)
 }finally{race.free()}
})
