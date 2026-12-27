// Reproduce camera cuts and projected marble centers at the 24 fps preset.
// This checks framing. Inspect real WebGL screenshots separately for occlusion.
import assert from 'node:assert/strict'
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {initial,propose} from './growth.js'
import {assemble} from './grid.js'
import {Race} from './race.js'
import {Battles} from './battles.js'
import {Director,battleCamera} from './camera.js'
import {journey} from './return.js'

await R.init()
const report={heats:0,shots:0,changes:0,shorterThan1_6s:0,seconds:0,centers:0,outside:0,examples:[]}
for(let seed=1;seed<=24;seed++)for(const number of [1,8]){
 let kinds=initial(seed)
 for(let i=1;i<number;i++){
   const next=propose(kinds,seed,i-1)
   if(!next.additions.length)break
   kinds=next.kinds
 }
 const layout=assemble(kinds),race=new Race(layout,seed,number,8)
 const battles=new Battles(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,1000)
 const director=new Director(camera,new T.Scene(),layout.L)
 report.heats++
 let last
 try{
   while(!race.done){
     race.tick()
     battles.sample(race)
     if(race.ticks%5)continue
     const state=journey(race,0)
     const shot=state.phase==='race'?battles.shot:null
     if(last&&!shot){
       report.shots++
       if(last.passed)report.changes++
       const duration=race.time-last.start
       if(duration<1.6)report.shorterThan1_6s++
       report.seconds+=duration
       if(seed===17&&number===1){
         const {start,ids,style,passed}=last
         report.examples.push({start,end:race.time,ids,style,passed})
       }
     }
     if(state.phase!=='race')break
     if(shot&&!last){
       battleCamera(camera,layout,shot)
       director.shot.copy(camera)
       director.shot.updateMatrixWorld()
     }
     last=shot
     if(!shot)continue
     const view=director.follow(race,race.time,state,shot)
     for(const id of shot.ids){
       const p=new T.Vector3().copy(race.balls.find(a=>a.id===id).p).project(view)
       report.centers++
       if(Math.abs(p.x)>.87||Math.abs(p.y)>.4)report.outside++
     }
   }
 }finally{race.free()}
}
console.log(JSON.stringify(report,null,2))
assert.equal(report.outside,0)
assert.ok(report.changes>=report.heats)
assert.ok(report.seconds/report.shots>=3)
