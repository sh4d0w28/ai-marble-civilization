import {Worker,workerData,parentPort} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {mkdir,writeFile} from 'node:fs/promises'
import {init,RELEASE} from '../m2/motion.js'
import {tour} from './tour.js'
const course=process.argv[3]??workerData?.course??'foundry'
import {physicsHash} from './sources.mjs'
import {paths,garden,tempo} from './wood.js'
import {courses,byId} from './courses.js'

const wood=paths.findIndex(p=>p.id===course)
const rate=wood<0?1:tempo
if(parentPort){
  await init()
  const model=wood>=0?garden(wood):tour(courses.indexOf(byId(course)))
  for(let seed=workerData.i;seed<=workerData.count;seed+=workerData.workers){
    const h=model.heat(model.spec(seed,1,0,seed))
    while(!h.done)h.tick()
    const order=h.order()
    parentPort.postMessage({seed,id:h.id,draw:h.draw.ids,void:h.voided?h.events.at(-1).reason:null,rescues:h.rescues,
      interventions:h.events.filter(e=>e.type==='eject'||e.type==='void'),
      rank:h.draw.slots[order[0].slot].rank,winner:order[0].id,lane:order[0].slot,first:order[0].finish==null?null:order[0].finish/rate,last:order.at(-1).finish==null?null:order.at(-1).finish/rate,gap:(order[1].finish-order[0].finish)/rate,
      finishers:order.map(b=>b.id),left:order.filter(b=>b.route==='left').length,
      checkpoints:order.map(b=>b.checkpoint),landings:h.events.filter(e=>e.type==='landing').length})
    h.free()
  }
}else{
  const initialHash=physicsHash(course)
  const count=Number(process.argv[2]||2000)
  const workers=Math.min(count,Number(process.env.WORKERS||8),Math.max(1,availableParallelism()-2))
  const rows=[]
  await Promise.all(Array.from({length:workers},(_,index)=>new Promise((resolve,reject)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:{i:index+1,count,workers,course}})
    worker.on('message',r=>{
      rows.push(r)
      if(rows.length%200===0)console.log(rows.length,'run',rows.filter(v=>v.void||v.rescues).length,'with issues')
    })
    worker.on('error',reject)
    worker.on('exit',code=>code===0?resolve():reject(Error('worker error')))
  })))
  rows.sort((a,b)=>a.seed-b.seed)
  const valid=rows.filter(v=>!v.void)
  const bad=rows.filter(v=>v.void||v.rescues)
  const sorted=k=>valid.slice().sort((a,b)=>a[k]-b[k])
  const timing=k=>Object.fromEntries([.5,.95,1].map(q=>[q,sorted(k)[Math.ceil(q*valid.length)-1]?.[k]]))
  const wins=k=>Array.from({length:8},(_,i)=>valid.filter(r=>r[k]===i).length)
  const hash=physicsHash(course)
  if(initialHash!==hash)throw Error("Physics changed during the sweep")
  const summary={course,rankWins:wins("rank"),hash,count,rate,release:RELEASE/rate,valid:valid.length,unassisted:count-bad.length,voided:count-valid.length,
    assisted:rows.filter(v=>v.rescues).length,incomplete:valid.filter(v=>v.checkpoints.some(c=>c!==7)||new Set(v.finishers).size!==8).length,
    first:timing('first'),last:timing('last'),laneWins:wins('lane'),racerWins:wins('winner'),
    bothRoutes:valid.filter(r=>r.left>0&&r.left<8).length,
    cases:{slow:sorted('last').at(-1)?.seed,close:sorted('gap')[0]?.seed,issues:bad.map(v=>v.seed)}}
  console.log(summary)
  const dir=process.env.SWEEP_DIR||(wood<0?'m4/results/4.1':'m4/results/4.2')
  await mkdir(dir,{recursive:true})
  await writeFile(dir+'/sweep-'+course+'-'+count+'.json',JSON.stringify(summary,null,2)+'\n')
  await writeFile(dir+'/heats-'+course+'-'+count+'.jsonl',rows.map(r=>JSON.stringify(r)).join('\n')+'\n')
  if(rows.length!==count||summary.unassisted<count*.995||summary.incomplete||summary.last[.5]<18||summary.last[.5]>35)process.exitCode=1
}
