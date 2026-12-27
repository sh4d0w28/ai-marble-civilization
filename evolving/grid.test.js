import test from 'node:test'
import assert from 'node:assert/strict'
import {catalogue,starter,assemble} from './grid.js'
import {Race} from './race.js'
import {Quality} from './quality.js'
import R from '@dimforge/rapier3d-compat'
await R.init()
test('grid dimensions, endpoints and overlaps',()=>{
 const l=assemble(starter)
 for(const [i,b] of l.blocks.entries()){
   assert.ok([...b.size,...b.origin].every(Number.isInteger))
   if(i)assert.deepEqual(l.blocks[i-1].output,b.input)
 }
 assert.throws(()=>assemble(['start','left','left','left','finish']),/Overlap/)
 assert.throws(()=>assemble(['start','unknown','finish']))
})
for(const kind of Object.keys(catalogue).filter(k=>!['start','finish','support','splitter','lanePair','merger'].includes(k))){
 test('single rigid marble crosses '+kind,()=>{
   const race=new Race(assemble(['start',kind,'finish']),1)
   try{
    while(!race.done)race.tick()
    assert.equal(race.places.length,1,JSON.stringify(race.failure))
    assert.equal(race.rescues,0)
   }finally{race.free()}
 })
}
test('quality steps down after overload then returns only to selected ceiling',()=>{
 const q=new Quality(new URLSearchParams('quality=high'),()=>{})
 for(let i=0;i<200;i++)q.sample(50)
 assert.equal(q.name,'mobile')
 for(let i=0;i<3800;i++)q.sample(1000/30)
 assert.equal(q.name,'high')
})
test('all colors share the two leading slots equally over a season',async()=>{
 const {grid}=await import('../m2/season.js')
 for(let seed=1;seed<100;seed++){
   const starts=Array(8).fill(0)
   for(let i=1;i<=12;i++)for(const id of grid(seed,i).slice(0,2))starts[id]++
   assert.deepEqual(starts,Array(8).fill(3))
 }
})

test('the narrow piece meets the adjoining rails without an open edge',()=>{
 const {blocks}=assemble(['start','narrow','finish'])
 const {rows}=blocks[1]
 assert.equal(rows[0].width,blocks[0].rows.at(-1).width)
 assert.equal(rows.at(-1).width,blocks[2].rows[0].width)
 assert.ok(rows[rows.length>>1].width<.21)
})
