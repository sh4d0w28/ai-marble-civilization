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
test('twelve distinct, reloadable tracks per season even after running out of room',()=>{
 for(let seed=1;seed<=40;seed++){
   let p=new Progress(null,seed)
   const tracks=new Set()
   for(let i=0;i<12;i++){
     const {kinds,revision}=p.state
     validate(kinds)
     assert.equal(revision,i)
     tracks.add(kinds.join(','))
     const result=p.complete(heat())
     const resumed=new Progress(null,123,JSON.stringify(p.state))
     assert.deepEqual(resumed.state,JSON.parse(JSON.stringify(p.state)))
     p=resumed
     if(i<11){
       assert.equal(result.champion,null)
       assert.equal(p.state.capped,false)
       assert.equal(p.league.standings().reduce((sum,s)=>sum+s.points,0),39*(i+1))
     }else{
       assert.equal(result.champion,0)
       assert.notEqual(p.state.seed,seed)
       assert.deepEqual(p.state.kinds,initial(p.state.seed))
       assert.equal(p.state.revision,0)
       assert.deepEqual(p.state.seen,[])
     }
   }
   assert.equal(tracks.size,12,'seed '+seed)
 }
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

test('resume an already capped M5.15 save without discarding points or the championship',()=>{
 const p=new Progress(null,6)
 for(let i=0;i<5;i++)p.complete(heat())
 const s=p.state
 const before=[...initial(6).slice(0,-1),'trident','splitter','lanePair','lanePair','merger','left','finish']
 Object.assign(s,{kinds:before,revision:3,capped:true,reason:'Overlap 19 -5,2,0'})
 delete s.seen
 delete s.rebuilt
 const game=new Progress(null,0,JSON.stringify(s))
 assert.equal(game.state.number,6)
 game.complete(heat())
 assert.notDeepEqual(game.state.kinds,before)
 assert.equal(game.state.capped,false)
 assert.equal(game.state.reason,null)
 assert.equal(game.league.standings()[0].points,60)
 assert.equal(new Progress(null,0,JSON.stringify(game.state)).state.number,7)
})
