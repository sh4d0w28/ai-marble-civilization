import R from '@dimforge/rapier3d-compat'
import assert from 'node:assert/strict'
import {Race} from './race.js'
import {assemble} from './grid.js'
import {Progress} from './progress.js'
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
const data=()=>({completed:0,assisted:0,voids:0,splitHeats:0,both:0,left:0,right:0,caps:0,changes:0,champions:0,maxSeconds:0,maxBlocks:0,events:[]})
if(isMainThread){
 const results=await Promise.all([1,2,3,4].map(workerData=>new Promise((resolve,reject)=>{
   new Worker(new URL(import.meta.url),{workerData}).once('message',resolve).once('error',reject)
 })))
 const report=data()
 for(const r of results)for(const k in r){
   if(k==='events')report.events.push(...r.events)
   else if(k.startsWith('max'))report[k]=Math.max(report[k],r[k])
   else report[k]+=r[k]
 }
 console.log(JSON.stringify(report,null,2))
 assert.equal(report.completed,1200)
 assert.equal(report.champions,100)
 assert.equal(report.splitHeats,1100)
 assert.ok(report.both>.85*report.splitHeats)
 assert.ok(report.assisted+report.voids<=6)
}else{
 await R.init()
 const r=data()
 for(let seed=workerData;seed<=100;seed+=4){
   const progress=new Progress(null,seed)
   const s=progress.state
   for(let count=0;s.number<=12;count++){
     assert.ok(count<20)
     const {kinds,number,attempt,revision,capped}=s
     r.maxBlocks=Math.max(r.maxBlocks,kinds.length)
     assert.ok(kinds.length<=28)
     const race=new Race(assemble(kinds),seed,number,8,attempt)
     while(!race.done)race.tick()
     const result=progress.complete(race)
     if(race.voided||race.rescues)r.events.push({seed,number,attempt,fail:race.failure,rescues:race.rescues})
     if(race.rescues)r.assisted++
     r.maxSeconds=Math.max(r.maxSeconds,race.time)
     const isle=kinds.indexOf('isle')
     if(isle>=0&&result){
       r.splitHeats++
       const left=race.balls.filter(b=>b.routes[isle]===-1).length
       const right=race.balls.filter(b=>b.routes[isle]===1).length
       assert.equal(left+right,8)
       r.left+=left;r.right+=right
       if(left&&right)r.both++
     }
     race.free()
     if(!result){r.voids++;assert.equal(s.number,number);continue}
     r.completed++
     assert.equal(result.standings.reduce((sum,a)=>sum+a.points,0),39*number)
     if(result.champion!==null){
       r.champions++
       assert.notEqual(s.seed,seed);assert.equal(s.revision,0)
     }else if(capped)assert.deepEqual(s.kinds,kinds)
     else if(s.capped)r.caps++
     else {assert.equal(s.revision,revision+1);r.changes++}
   }
 }
 parentPort.postMessage(r)
}
