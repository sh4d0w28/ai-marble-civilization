import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Wonderland,period,step,circuits,decks,elevator,liftStart,routeDeck} from './wonder.js'
import {R} from './labyrinth.js'

test('All sixteen circuits return to the identical lift station with four selected turns',()=>{
  for(const {keys,mask,duration} of circuits()){
    assert.equal(duration,period)
    assert.ok(keys[0].p.equals(keys.at(-1).p))
    for(const [i,l] of decks.entries())assert.ok(keys.some(k=>k.p.equals(l.routes[mask>>i&1].line.at(-1))))
    keys.slice(1).forEach((k,i)=>{
      assert.ok(k.t>keys[i].t&&Number.isFinite(k.speed)&&k.speed<5)
      assert.ok(Math.abs(k.q.length()-1)<.00001)
      if(k.t<=liftStart)assert.ok(k.p.y<=keys[i].p.y+.00001)
    })
  }
})
test('Every color visits all routes, clears its neighbors and meets a moving paddle',()=>{
  const cues=[],w=new Wonderland(1,e=>cues.push(e))
  const seen=w.heat.balls.map(()=>new Set())
  let closest=Infinity
  for(let i=0;i<=16*period*12;i++){
    w.advance(i/12)
    for(const a of w.heat.balls){
      seen[a.id].add(a.mask)
      if(a.age>=liftStart){
        const f=(a.age-liftStart)/(period-liftStart)
        assert.ok(elevator[0].clone().lerp(elevator[1],f).distanceTo(a.p)<1e-6)
        const pitches=8*(w.time/(period-liftStart)-f)
        assert.ok(Math.abs(pitches-Math.round(pitches))<1e-6)
      }
      for(const b of w.heat.balls)if(a.id<b.id)closest=Math.min(closest,a.p.distanceTo(b.p))
    }
  }
  assert.ok(closest>2*R+.4)
  assert.ok(seen.every(s=>s.size===16))
  assert.equal(cues.length,16*period/step*9)
})
test('Shuffled laps remain reproducible, cover each route and never repeat at a deck boundary',()=>{
  for(let id=0;id<8;id++)for(let block=0;block<32;block++){
    const a=routeDeck(27,id,block),b=routeDeck(27,id,block+1)
    assert.equal(new Set(a).size,16)
    assert.notEqual(a.at(-1),b[0])
    assert.notDeepEqual(a,b)
    assert.deepEqual(a,routeDeck(27,id,block))
  }
})
