import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {League} from '../league.js'
import {Season,grid,KEY,RESET} from './season.js'
import {Heat,init,DT,RELEASE,LIMIT} from './motion.js'
await init()

function memory(){
  const map=new Map()
  return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}
}

test('each entrant starts three times in each row and three times across the two highest-win slots',()=>{
  for(let season=0;season<30;season++){
    const draws=Array.from({length:12},(_,i)=>grid(7,12*season+i+1))
    for(let id=0;id<8;id++){
      const slots=draws.map(g=>g.indexOf(id))
      assert.equal(new Set(slots).size,8)
      assert.equal(slots.filter(i=>i===0||i===2).length,3)
      assert.equal(slots.filter(i=>i%2===1).length,6)
      for(let r=0;r<4;r++)assert.equal(slots.filter(i=>(i>>1)===r).length,3)
    }
  }
})

test('legacy scores and bests survive a void, retry, settlement and reload',()=>{
  const storage=memory()
  const old=new League(storage)
  old.record(Array.from({length:8},(_,id)=>({id,finish:id+10})))
  const legacy=storage.getItem('marble-civilization:league:v1')
  let s=new Season({storage,seed:86})
  assert.deepEqual(s.league.standings(),old.standings())
  const failed=s.heat.seed
  s.heat.ticks=Math.round((RELEASE+LIMIT)/DT)-1
  s.advance(DT)
  assert.equal(s.log[0].status,'void')
  assert.equal(s.log[0].crossings.at(-1).reason,'timeout')
  assert.equal(s.log[0].points,39)
  s.advance(RESET+.1)
  const retry=s.heat.seed
  assert.notEqual(failed,retry)
  assert.equal(s.heatNumber,2)
  s.free()
  s=new Season({storage,seed:999})
  assert.equal(s.heat.seed,retry)
  assert.deepEqual(s.league.standings(),old.standings())
  while(!s.result)s.advance(s.age+.25)
  s.settle()
  assert.equal(s.log.length,2)
  assert.equal(s.log[1].points,78)
  assert.equal(s.league.heat,3)
  assert.equal(storage.getItem('marble-civilization:league:v1'),legacy)
  const saved=JSON.parse(storage.getItem(KEY))
  assert.equal(saved.attempt,0)
  assert.equal(saved.league.scores[0].best,10)
  s.free()
  s=new Season({storage})
  assert.equal(s.heatNumber,3)
  assert.equal(s.base,86)
  assert.deepEqual(s.log,saved.log)
  s.free()
})

test('all recorded rescue cases and closest finish reproduce the sweep',()=>{
  const rows=readFileSync(new URL('./results/heats-2000.jsonl',import.meta.url),'utf8').trim().split('\n')
  for(const seed of [637,1407,1440,1539]){
    const sample=JSON.parse(rows[seed-1])
    const h=new Heat(seed)
    while(!h.done&&h.time<=LIMIT+RELEASE)h.tick()
    assert.ok(h.done&&!h.voided)
    assert.deepEqual(h.order().map(b=>b.id),sample.finishers)
    assert.deepEqual(h.events.filter(e=>e.type==='eject'),sample.interventions)
    assert.equal(h.order()[1].finish-h.order()[0].finish,sample.gap)
    assert.ok(h.balls.every(b=>b.checkpoint===7))
    h.free()
  }
})

test('twelve rounds score exactly once, crown one champion and load the next grid',()=>{
  const storage=memory(),records=[]
  const s=new Season({storage,report:r=>records.push(r)})
  for(let i=1;i<=12;i++){
    while(!s.result)s.advance(s.age+.5)
    s.settle()
    assert.equal(records.length,i)
    assert.equal(records[i-1].points,i*39)
    assert.equal(records[i-1].status,'scored')
    for(const type of ['release','paddles','drop','split','merge','bumper','finish']){
      assert.equal(records[i-1].crossings.filter(e=>e.type===type).length,8)
    }
    assert.equal(records[i-1].champion,i===12?s.result.standings[0].id:null)
    const next=s.next
    s.advance(s.age+RESET+(i===12?3:0))
    assert.deepEqual(s.heat.draw.ids,next.ids)
    assert.equal(s.heat.seed,next.seed)
  }
  assert.equal(s.season,2)
  assert.equal(s.round,1)
  assert.ok(s.league.standings().every(b=>b.points===0))
  assert.equal(s.league.champion,records[11].champion)
  s.free()
})
