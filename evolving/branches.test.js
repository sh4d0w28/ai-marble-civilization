import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {assemble,panels} from './grid.js'
import {initial,propose,validate} from './growth.js'
import {foundation} from './foundation.js'
import {Race} from './race.js'
await R.init()
test('physical split and merge connect identical-length separate modular paths',()=>{
 for(let seed=1;seed<=12;seed++){
  let kinds=initial(seed)
  for(let revision=0;revision<6;revision++){
   validate(kinds)
   const layout=assemble(kinds),stage=layout.blocks.filter(b=>b.lanes)
   assert.ok(stage.length>=2)
   for(const side of [-1,1]){
    const lanes=stage.map(b=>b.lanes.find(l=>l.side===side))
    assert.ok(lanes.every(l=>l.size[0]===1&&l.size[2]===1))
    for(let i=1;i<lanes.length;i++)assert.deepEqual(lanes[i-1].output,lanes[i].input)
    const other=stage.map(b=>b.lanes.find(l=>l.side===-side))
    assert.equal(lanes.length,other.length)
    assert.equal(lanes[0].input[1]-lanes.at(-1).output[1],other[0].input[1]-other.at(-1).output[1])
    for(const lane of lanes){
      assert.ok(panels(lane).length)
      assert.ok(foundation(layout.blocks).cells.some(c=>c.x===lane.origin[0]+.5&&c.z===lane.origin[2]+.5))
    }
   }
   const next=propose(kinds,seed,revision)
   if(!next.additions.length)break
   kinds=next.kinds
  }
 }
 assert.throws(()=>assemble(['start','splitter','lanePair','merger','finish']),/Branch too short/)
 assert.throws(()=>assemble(['start','lanePair','finish']),/Lane without splitter/)
})
test('real glass races split into both equal paths and finish',()=>{
 for(const seed of [1,2,17]){
  const layout=assemble(initial(seed)),race=new Race(layout,seed,1,8)
  try{
   while(!race.done)race.tick()
   assert.equal(race.places.length,8,JSON.stringify(race.failure))
   assert.equal(race.rescues,0)
   assert.ok(race.time<28)
   const splitter=layout.blocks.find(b=>b.kind==='splitter')
   assert.deepEqual(new Set(race.balls.map(b=>b.routes[splitter.id])),new Set([-1,1]))
   for(const ball of race.balls)for(const lane of layout.blocks.filter(b=>b.lanes)){
    assert.equal(ball.routes[lane.id],ball.routes[splitter.id])
   }
  }finally{race.free()}
 }
})
