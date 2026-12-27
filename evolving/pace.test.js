import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {Race,dt,pace} from './race.js'
import {assemble} from './grid.js'
import {legacyInitial} from './growth.js'
await R.init()

test('heavier glass clears the starter at about twice the M5.11 physical pace',()=>{
 const layout=assemble(legacyInitial(1))
 const race=new Race(layout,1,1,8)
 try{
   assert.equal(race.world.timestep, Math.fround(dt))
   assert.equal(race.world.gravity.y,-pace.gravity*layout.L)
   assert.equal(race.ticks,0)
   while(!race.done)race.tick()
   assert.equal(race.places.length,8,JSON.stringify(race.failure))
   assert.equal(race.rescues,0)
   assert.equal(race.time,race.ticks*dt)
   // At 120Hz the former similar course took around 30–40 seconds.
   // Allow reasonable variation in the physical draw and route.
   assert.ok(race.time>8&&race.time<24,`starter took ${race.time}s`)
 }finally{race.free()}
})
