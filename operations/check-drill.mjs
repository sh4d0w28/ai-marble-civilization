// Validate one complete short recovery drill, including checkpoint replay.
// A successful check is not a frame-rate or end-to-end broadcast test.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {League} from '../league.js'
const dir=process.argv[2]
const read=file=>readFileSync(join(dir,file),'utf8')
const events=read('events.jsonl').trim().split('\n').map(line=>JSON.parse(line))
const stop=events.at(-1)
assert.equal(stop.event,'stop')
const start=events.findLastIndex((e,i)=>i<events.length-1&&e.event==='stop')+1
const run=events.slice(start)
const ready=run.find(e=>e.event==='ready')
assert.ok(ready)
const recovered=[],completed=[]
let pending=null,expected=ready.number
const league=expected===1?new League(null):null
for(const e of run){
 if(e.event==='inject'){
   assert.equal(pending,null)
   pending=e.kind
 }else if(e.event==='ready'){
   assert.equal(e.release,stop.id)
   assert.equal(e.number,expected)
 }else if(e.event==='heat'){
   assert.equal(e.result.heat,expected)
   if(!e.result.voided){
     league?.record(e.result.places)
     completed.push(expected++)
   }
   assert.equal(e.next,expected)
 }else if(e.event==='recovered'){
   assert.ok(pending&&e.ms>=0&&e.ms<60000)
   recovered.push({failure:pending,ms:e.ms,heat:e.number})
   pending=null
 }
}
assert.deepEqual(recovered.map(r=>r.failure),['crash','freeze','encoder'])
assert.ok(completed.length>0)
const save=JSON.parse(read('progress.json'))
assert.equal(save.number,expected)
if(league)assert.deepEqual(league.standings(),new League({getItem:()=>JSON.stringify(save.scores)}).standings())
const segments=run.filter(e=>e.event==='media')
assert.ok(segments.length&&segments.every(s=>s.frames>1&&s.channels>=1))
console.log(JSON.stringify({release:stop.id,light:stop.light,elapsed:stop.elapsed,completed,next:expected,
 replayedStandings:!!league,recovered,restarts:stop.restarts,segments},null,2))
