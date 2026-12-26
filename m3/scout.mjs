import {Worker,workerData,parentPort} from 'node:worker_threads'
import {writeFile} from 'node:fs/promises'
import {Heat,init} from '../m2/motion.js'
import {Season} from '../m2/season.js'
if(parentPort){
  await init()
  for(let base=workerData;base<=7000;base+=8){
    const spec=Season.prototype.spec.call({base},1,0)
    const h=new Heat(spec.seed,1,0,spec.ids)
    while(!h.done)h.tick()
    const [a,b]=h.order()
    if(!h.voided&&b.finish-a.finish<.1)parentPort.postMessage({base,seed:h.seed,first:a.id,second:b.id,gap:b.finish-a.finish,end:h.time})
    h.free()
  }
}else{
  const rows=[],workers=Array.from({length:8},(_,i)=>new Worker(new URL(import.meta.url),{workerData:i+1}))
  for(const worker of workers)worker.on('message',row=>{
    rows.push(row)
    console.log(row.base,row.gap)
    if(rows.length===20)for(const w of workers)w.terminate()
  })
  await Promise.all(workers.map(w=>new Promise(resolve=>w.once('exit',resolve))))
  if(rows.length<20)throw Error('Insufficient close finishes')
  await writeFile('m3/results/cases.json',JSON.stringify(rows.sort((a,b)=>a.gap-b.gap).slice(0,20),null,2)+'\n')
}
