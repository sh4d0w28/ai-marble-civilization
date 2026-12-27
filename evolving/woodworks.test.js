import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {clock,order} from './board.js'
import {assemble,starter} from './grid.js'
import {initial,propose} from './growth.js'
import {Progress,key} from './progress.js'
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
   let kinds=initial(seed)
   for(let i=0;i<11;i++){
     const p=propose(kinds,seed,i)
     if(!i)assert.equal(p.additions[0],'isle')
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
 p.state.kinds=starter.slice()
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

test('wood contact voices pan with movement and fade to zero when idle',()=>{
 const a=contactPattern(0,24000),b=contactPattern(1,24000)
 assert.notEqual(a.length,b.length)
 assert.ok(a.every(v=>Number.isFinite(v)&&Math.abs(v)<=1))
 const gains=[],pans=[]
 const param=()=>({setTargetAtTime(v){this.value=v}})
 const ctx={
   sampleRate:24000,currentTime:1,createBuffer:()=>({copyToChannel(){}}),
   createBufferSource:()=>({connect(){},start(){},playbackRate:param()}),
   createGain(){const gain=param();gains.push(gain);return {connect(node){return node},gain}},
   createStereoPanner(){const pan=param();pans.push(pan);return {connect(){},pan}}
 }
 const roll=rollingContacts(ctx,{})
 const balls=[{p:{x:-6},speed:2},{p:{x:7},speed:1}]
 roll(3,balls)
 assert.ok(gains[0].value>gains[1].value&&gains[1].value>0)
 assert.ok(pans[0].value<0&&pans[1].value>0)
 balls[0].hidden=true
 roll(1,balls)
 assert.equal(gains[0].value,0)
 roll(0)
 assert.ok(gains.every(g=>g.value===0))
})
