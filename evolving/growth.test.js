import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,m512Initial,propose,validate} from './growth.js'
import {Progress,key} from './progress.js'
import {assemble} from './grid.js'
const store=()=>({setItem(k,v){this[k]=v},getItem(k){return this[k]}})
const heat=()=>({done:true,places:Array.from({length:8},(_,id)=>({id,finish:10+id}))})
test('grow five times, reload each heat, keep points and recover the backup',()=>{
 const storage=store()
 let p=new Progress(storage,17)
 for(let i=1;i<=5;i++){
   const before=p.state.kinds.length,race=heat()
   p.complete(race)
   assert.throws(()=>p.complete(race))
   p=new Progress(storage,543)
   const s=p.state
   assert.equal(s.seed,17);assert.equal(s.number,i+1);assert.equal(s.revision,i)
   if(i===2)assert.deepEqual(s.kinds.slice(-5,-1),['splitter','lanePair','lanePair','merger'])
   else assert.ok([1,2].includes(s.kinds.length-before))
   assemble(s.kinds)
   assert.equal(p.league.standings().reduce((a,b)=>a+b.points,0),39*i)
 }
 assert.deepEqual(Object.keys(storage).filter(k=>typeof storage[k]==='string'),[key,key+'.backup'])
 storage[key]='?'
 assert.equal(new Progress(storage,5).state.number,6)
})
test('voided heats award nothing and repeated failures return to the starter',()=>{
 const p=new Progress(null,17)
 p.complete(heat())
 for(let i=0;i<3;i++)p.complete({...heat(),voided:true})
 assert.deepEqual(p.state.kinds,initial(17))
 assert.equal(p.state.number,2)
 assert.equal(p.league.standings()[0].points,10)
})
test('seeded construction holds at the cap and rebuilds once after heat twelve',()=>{
 assert.equal(new Set([1,2,3].map(seed=>initial(seed).join())).size,3)
 let capped=0
 for(let seed=1;seed<=12;seed++){
   const p=new Progress(null,seed)
   for(let i=0;i<12;i++){
     const {kinds,revision,capped:hold}=p.state
     validate(kinds)
     const plan=propose(kinds,seed,revision)
     const result=p.complete(heat())
     if(i<11){
       assert.deepEqual(p.state.kinds,hold?kinds:plan.kinds)
       if(hold){capped++;assert.ok(p.state.reason)}
       assert.equal(result.champion,null)
     }else{
       assert.equal(result.champion,0)
       assert.notEqual(p.state.seed,seed)
       assert.deepEqual(p.state.kinds,initial(p.state.seed))
       assert.equal(p.state.revision,0)
     }
   }
 }
 assert.ok(capped)
 assert.throws(()=>validate(['start',...Array(6).fill('long'),'finish']),/Size limit/)
})

test('M5.12 championships keep the saved course until the next season',()=>{
 for(const seed of [1,2,3]){
   const storage=store()
   let p=new Progress(storage,seed)
   p.state.kinds=m512Initial(seed)
   for(let heatNumber=1;heatNumber<=12;heatNumber++){
     p.complete(heat())
     const expected=p.state.kinds
     p=new Progress(storage,9876)
     assert.equal(p.state.number,heatNumber+1)
     assert.deepEqual(p.state.kinds,expected)
     if(heatNumber<12)assert.equal(p.state.kinds[1],'splitter')
     else assert.deepEqual(p.state.kinds,initial(p.state.seed))
   }
 }
})
test('seeded starts and return junctions vary without broken branches',()=>{
 const positions=new Set(),directions=new Set()
 for(let seed=1;seed<=20;seed++){
   let kinds=initial(seed)
   for(let i=0;i<3;i++)kinds=propose(kinds,seed,i).kinds
   validate(kinds)
   const junctions=assemble(kinds).blocks.filter(b=>b.kind==='splitter')
   assert.equal(junctions.length,2)
   positions.add(junctions.map(b=>b.id).join())
   directions.add(Math.sign(junctions[1].origin[0]))
 }
 assert.ok(positions.size>=5)
 assert.equal(directions.size,2)
})
