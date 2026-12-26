import test from 'node:test'
import assert from 'node:assert/strict'
import {Broadcast,highlights,LENGTH,Replay} from './broadcast.js'
import {init,DT,RELEASE} from '../m2/motion.js'
import {KEY} from '../m2/season.js'
import {impact} from '../sound.js'
import {FINISH} from '../m1/track.js'
await init()

function memory(){
  const data=new Map()
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
}

test('a close margin produces one silent replay with the recorded winner and a bounded pose buffer',()=>{
  const storage=memory(),records=[],sounds=[]
  const b=new Broadcast({seed:33,storage,report:r=>records.push(r),sound:e=>sounds.push(e)})
  b.advance(23)
  const [r]=records,initial=storage.getItem(KEY),audio=sounds.length
  assert.equal(r.points,39)
  assert.ok(r.gap>0&&r.gap<.1)
  assert.equal(highlights(storage).length,1)
  const clip=highlights(storage)[0]
  assert.ok(clip.frames.length<=96)
  const replay=new Replay(clip)
  const frozen=replay.sample(3.05)
  assert.ok(frozen.frozen)
  assert.equal(frozen.heat.time,r.places[0].finish+RELEASE)
  assert.ok(Math.abs(frozen.heat.balls[0].s-FINISH)<.00001)
  for(let i=0;i<162;i++){
    b.advance(r.replayStart+(i+.5)/30)
    const f=b.frame
    assert.equal(b.angle,'photo')
    assert.equal(f.heat.balls[0].id,r.places[0].id)
    assert.equal(f.heat.balls[1].id,r.places[1].id)
    for(const v of f.heat.balls)assert.ok(Math.abs(v.q.length()-1)<1e-5)
  }
  assert.equal(storage.getItem(KEY),initial)
  assert.equal(sounds.length,audio)
  assert.equal(records.length,1)
  b.advance(r.replayStart+LENGTH+.1)
  assert.equal(b.angle,'finish')
  b.advance(38)
  assert.equal(b.state.round,2)
  b.free()
})

test('identical cuts, sound events and order at different output rates, with no replay for a clear win',()=>{
  function run(step){
    const sounds=[],records=[],cuts=[]
    const b=new Broadcast({seed:1,report:r=>records.push(r),sound:e=>sounds.push(e)})
    for(let n=0;n<=30;n++){
      const end=n*1
      for(let t=b.time+step;t<end;t+=step)b.advance(t)
      b.advance(end)
      cuts.push(b.angle)
    }
    assert.equal(records[0].replayStart,null)
    assert.equal(sounds.filter(e=>e.kind==='finish').length,8)
    assert.equal(b.state.league.heat,2)
    b.free()
    return {records,sounds,cuts}
  }
  assert.deepEqual(run(1/30),run(.187))
})

test('champion highlight survives reload and replay playback cannot advance the league',()=>{
  const storage=memory(),records=[]
  const b=new Broadcast({seed:33,storage,report:r=>records.push(r)})
  while(records.length<12)b.advance(b.time+1)
  const [final]=highlights(storage)
  assert.equal(final.champion,records[11].champion)
  assert.equal(final.round,12)
  const before=storage.getItem(KEY)
  const replay=new Replay(final)
  replay.sample(.25)
  replay.sample(4.9)
  assert.equal(storage.getItem(KEY),before)
  const next=new Broadcast({seed:77,storage})
  assert.equal(next.state.season,2)
  assert.equal(next.state.league.champion,final.champion)
  next.free()
  b.free()
})
test('glass, wood and metal have distinct repeatable impact samples',()=>{
  const waves=['glass','wood','metal'].map(k=>impact(k,1,.74))
  assert.deepEqual(waves[0],impact('glass',1,.74))
  assert.notDeepEqual(waves[0],waves[1])
  assert.notDeepEqual(waves[1],waves[2])
  assert.notDeepEqual(waves[2],waves[0])
})
