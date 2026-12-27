import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {Race,dt} from './race.js'
import {assemble,panels,radius} from './grid.js'
import {initial} from './growth.js'
import {journey,beamClearance,releaseAt} from './return.js'
await R.init()

test('eight real trajectories rebound at buttons and descend through the throat',()=>{
 const layout=assemble(initial(17)),{L}=layout
 const race=new Race(layout,17,1,8)
 const inlet=layout.blocks.find(b=>b.kind==='drop')
 const mid=inlet.rows[inlet.rows.length>>1]
 const passed=new Set()
 try{
   while(!race.done){
     race.tick()
     for(const a of race.balls){
       if(a.index!==inlet.id)continue
       const depth=inlet.input[1]-a.p.y/L
       if(depth<.217||depth>.235)continue
       assert.ok(Math.hypot(a.p.x/L-mid.x,a.p.z/L-mid.z)<.219-radius+.01)
       passed.add(a.id)
     }
   }
   assert.ok(race.events.some(e=>e.kind==='bumper'&&e.dv>.15))
   assert.equal(passed.size,8)
   assert.equal(race.places.length,8)
   assert.equal(race.rescues,0)
 }finally{race.free()}
})

test('raised shoulders preserve flat sockets and leave the rail higher than the glass',()=>{
 const {blocks,L}=assemble(['start','left','tunnel','right','finish'])
 for(const block of blocks.slice(1,-1)){
   let peak=0
   const faces=panels(block).filter(f=>f.type==='floor')
   for(const [i,row] of block.rows.entries()){
     const points=faces.slice(i*3,i*3+3).flatMap(f=>[f.points[0],f.points[3]])
     if(i===block.rows.length-1)points.push(...faces.at(-1).points.slice(1,3))
     for(const p of points){
       const h=p[1]/L-row.y
       if(i===0||i===block.rows.length-1)assert.ok(Math.abs(h)<1e-6)
       assert.ok(.235-h>2*radius)
       peak=Math.max(peak,h)
     }
   }
   assert.ok(peak>.04)
 }
})

test('the lift keeps all eight spheres below the lowest part of the wooden carrier',()=>{
 const layout=assemble(initial(17)),{L}=layout
 const race=new Race(layout,17,1,8),waiting=new Race(layout,17,2,8)
 const check=state=>{
   for(const a of state.balls)if(a.seat){
     const gap=state.position.y+beamClearance*L-a.p.y-radius*L
     assert.ok(gap>.2*L)
   }
 }
 try{
   while(!race.done){
     race.tick()
     if(race.places.length)check(journey(race,0))
   }
   for(let tick=0;tick<=releaseAt;tick++)check(journey(race,tick*dt,waiting))
 }finally{race.free();waiting.free()}
})
