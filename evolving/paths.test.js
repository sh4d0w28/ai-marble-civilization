import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {Race,dt} from './race.js'
import {assemble,panels,radius} from './grid.js'
import {initial,propose} from './growth.js'
import {journey,station,beamClearance,releaseAt} from './return.js'
await R.init()

test('eight real trajectories rebound at buttons and descend through the throat',()=>{
 const layout=assemble(initial(17)),{L}=layout
 const race=new Race(layout,17,1,8)
 const inlet=layout.blocks.find(b=>b.kind==='drop')
 const mid=inlet.rows[inlet.rows.length>>1]
 const passed=new Set(),previous=new Map()
 try{
   while(!race.done){
     race.tick()
     for(const a of race.balls){
       if(a.index!==inlet.id)continue
       const depth=inlet.input[1]-a.p.y/L
       // A fast marble can cross the entire throat between 120 Hz ticks.
       // Interpolate its center at the final ring of the funnel mesh.
       const before=previous.get(a.id)
       previous.set(a.id,{depth,x:a.p.x,z:a.p.z})
       if(!before||before.depth>=.222||depth<.222)continue
       const t=(.222-before.depth)/(depth-before.depth)
       const x=before.x+(a.p.x-before.x)*t,z=before.z+(a.p.z-before.z)*t
       assert.ok(Math.hypot(x/L-mid.x,z/L-mid.z)<.219-radius+.01)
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

test('finish camera clears the rail edges, blocks and lift on 100 growing layouts',()=>{
 const angles=new Set()
 for(let seed=1;seed<=100;seed++){
   const seen=[];let kinds=initial(seed)
   for(let i=0;i<12;i++){
     const layout=assemble(kinds)
     const {stripe,forward,dock,shot}=station(layout)
     const {L,blocks}=layout
     angles.add(shot.slope.toFixed(3))
     assert.ok(shot.slope>0&&shot.slope<=.92)
     assert.ok((dock.y-stripe.y)*shot.slope/L-.134-radius*Math.hypot(1,shot.slope)>.07)
     // Trace parallel rays through the near corners of the checkerboard.
     for(const side of [-.38,.38]){
       const p=stripe.clone().multiplyScalar(1/L).addScaledVector(forward,-.07)
       p.x+=side*forward.z;p.z-=side*forward.x
       for(const b of blocks.slice(0,-1)){
         const top=b.input[1]+(b.kind==='tunnel'?.585:.24)
         const q=p.clone().addScaledVector(forward,-shot.slope*(top-p.y))
         const [x,,z]=b.origin,[w,,d]=b.size
         assert.ok(Math.min(p.x,q.x)>x+w||Math.max(p.x,q.x)<x||
           Math.min(p.z,q.z)>z+d||Math.max(p.z,q.z)<z)
       }
     }
     const next=propose(kinds,seed,i,seen)
     seen.push(kinds.join(','))
     if(!next.additions.length)break
     kinds=next.kinds
   }
 }
 assert.ok(angles.size>3)
})
