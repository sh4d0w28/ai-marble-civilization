import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {clock,order} from './board.js'
import {assemble,legacyStarter} from './grid.js'
import {initial,propose} from './growth.js'
import {Progress,key} from './progress.js'
import {journey,station} from './return.js'
import {samplesFor} from '../m4/impact.js'
import {RATE} from '../sound.js'
import {raceSounds} from './sound.js'
import {newSeasonSeed} from './progress.js'
import {Race} from './race.js'
import {contactPattern,rollingContacts} from '../m4/rolling.js'
await R.init()

test('a slow physical mill and guided island pass eight marbles and log real contacts',()=>{
 const recipe=propose(initial(17),17,0)
 const layout=assemble(recipe.kinds)
 const race=new Race(layout,17,2,8)
 try{
   assert.equal(race.mills.length,2)
   const [wheel,guide]=race.mills
   const angle=wheel.body.rotation().w
   for(let i=0;i<120;i++)race.tick()
   assert.notEqual(wheel.body.rotation().w,angle)
   assert.equal(new Set(order(race)).size,8)
   while(!race.done)race.tick()
   assert.equal(race.places.length,8)
   assert.deepEqual(order(race),race.places.map(p=>p.id))
   assert.ok(race.events.some(e=>e.kind==='paddle'&&e.dv>0))
   assert.ok(race.events.some(e=>e.kind==='glass'&&e.dv>0))
   assert.equal(new Set(race.balls.map(b=>b.routes[guide.block.id])).size,2)
   assert.ok(race.balls.every(b=>b.splits.length===layout.blocks.length))
 }finally{race.free()}
 assert.equal(clock(59.999),'01:00.00')
})

test('growth guarantees an early diverter and avoids chains of extension straights',()=>{
 let plain=0,count=0
 for(let seed=1;seed<=100;seed++){
   const seen=[];let kinds=initial(seed)
   for(let i=0;i<11;i++){
     const p=propose(kinds,seed,i,seen)
     seen.push(kinds.join(','))
     if(!i)assert.equal(p.additions[0],seed%2===0?'trident':'isle')
     if(!p.additions.length)break
     assert.ok(!p.kinds.join(',').includes('straight,straight'))
     assert.ok(!p.additions.some(k=>['bridge','long','run'].includes(k)))
     plain+=p.additions.filter(k=>k==='straight').length
     count+=p.additions.length
     kinds=p.kinds
   }
 }
 assert.ok(plain/count<.18)
})

test('prior-season courses keep their footprint, standings and next draw',()=>{
 const storage={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
 const p=new Progress(storage,17)
 p.state.kinds=legacyStarter.slice()
 p.state.kinds[8]='straight'
 p.complete({done:true,places:Array.from({length:8},(_,id)=>({id,finish:15+id}))})
 const old=JSON.parse(storage[key])
 old.kinds=[...old.kinds.slice(0,14),'left','finish']
 storage[key]=JSON.stringify(old)
 const loaded=new Progress(storage,42)
 assert.equal(loaded.league.heat,2)
 assert.deepEqual(loaded.state.kinds,old.kinds)
 assert.equal(loaded.league.standings()[0].points,10)
})

test('steady rolling and idle produce no audio, speed changes give one short panned contact',()=>{
 const a=contactPattern(0,24000),b=contactPattern(1,24000)
 assert.notEqual(a.length,b.length)
 assert.ok(a.length<.18*24000&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<=1))
 const sources=[],pans=[]
 const ctx={
   sampleRate:24000,currentTime:1,createBuffer:()=>({copyToChannel(){}}),
   createBufferSource:()=>({connect(){},start(){sources.push(this)},playbackRate:{}}),
   createGain:()=>({connect(node){return node},gain:{}}),
   createStereoPanner(){const pan={};pans.push(pan);return {connect(){},pan}}
 }
 const roll=rollingContacts(ctx,{})
 const balls=Array.from({length:8},(_,id)=>({id,p:{x:id?7:-6},speed:2}))
 const tick=()=>{ctx.currentTime+=1/30;roll(3,balls)}
 for(let i=0;i<300;i++)tick()
 assert.equal(sources.length,0)
 balls[0].speed=1
 tick()
 balls[1].speed=1
 tick()
 assert.equal(sources.length,1)
 for(let i=0;i<30;i++)tick()
 balls[0].hidden=true
 balls[0].speed=6
 balls[1].speed=2
 tick()
 assert.ok(pans[0].value<0&&pans[1].value>0)
 roll(0)
 for(let i=0;i<300;i++)tick()
 assert.equal(sources.length,2)
 assert.ok(sources.every(s=>!s.loop))
})

test('gate events, light touches and a cluster of hits do not make a train of clicks',()=>{
 const play=raceSounds()
 assert.equal(play({kind:'straight',t:1}),undefined)
 assert.equal(play({kind:'glass',t:1,dv:.08}),undefined)
 assert.equal(play({kind:'paddle',t:1,dv:.3}).kind,'wood')
 assert.equal(play({kind:'wall',t:1.04,dv:.8}),undefined)
 assert.equal(play({kind:'glass',t:1.3,dv:.28}).kind,'glass')
})

test('finish camera holds, carrier takes the next draw and lands at the exact release coordinates',()=>{
 for(const number of [1,12]){
   const layout=assemble(initial(17))
   const race=new Race(layout,17,number,8)
   const next=new Race(layout,number===12?newSeasonSeed(17):17,number+1,8)
   try{
     const {stripe,forward}=station(layout)
     assert.equal(journey(race,0).phase,'race')
     while(!race.places.length&&!race.done)race.tick()
     assert.equal(journey(race,0).phase,'finish')
     const winner=race.places[0].id
     const pose=(t,waiting)=>journey(race,t,waiting).balls.find(a=>a.id===winner)
     const crossed=pose(0).p.clone().sub(stripe).dot(forward)
     assert.ok(crossed>=0&&crossed<.04*layout.L)
     while(!race.done)race.tick()
     assert.equal(race.places.length,8)
     assert.ok(pose(0).p.distanceTo(pose(0,next).p)<1e-6)
     assert.equal(journey(race,1.22,next).phase,'finish')
     const transit=journey(race,4,next)
     assert.equal(transit.phase,'return')
     assert.ok(transit.balls.every(a=>a.p.distanceTo(a.seat)<1e-6&&a.p.y>6*layout.L))
     assert.equal(new Set(transit.balls.map(a=>a.p.toArray().join())).size,8)
     const loaded=journey(race,8.8,next)
     assert.equal(loaded.phase,'reload')
     for(const a of loaded.balls)assert.ok(a.p.distanceTo(next.balls.find(b=>a.id===b.id).p)<1e-6)
   }finally{race.free();next.free()}
 }
})

test('each suction cup gives one short, quiet pop with silent endpoints',()=>{
 const variants=new Set()
 for(let id=0;id<8;id++){
   const wave=samplesFor('suction',id)
   assert.ok(wave.length<=RATE*.15)
   assert.ok(wave[0]===0&&wave.at(-1)===0)
   assert.deepEqual(wave,samplesFor('suction',id))
   const peak=wave.reduce((m,x)=>Math.max(m,Math.abs(x)),0)
   assert.ok(peak>.012&&peak<.065)
   variants.add(peak)
 }
 assert.equal(variants.size,8)
})
