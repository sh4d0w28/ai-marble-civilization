import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Labyrinth,cam,journeys,levels,interval,R} from './labyrinth.js'

test('Each combination passes three switches and three bowls in a continuous descent',()=>{
  assert.equal(new Set(cam).size,8)
  journeys.forEach(({keys,cues,switches,duration,length},mask)=>{
    assert.equal(switches.length,3)
    assert.equal(cues.length,5)
    assert.ok(duration>60&&duration<8*interval)
    assert.ok(length>100)
    for(const [i,s] of switches.entries()){
      assert.equal(s.branch,mask>>i&1)
      assert.ok(keys.some(k=>k.p.equals(levels[i].drop)))
      assert.ok(keys.some(k=>k.p.equals(levels[i].routes[s.branch].line.at(-1))))
    }
    keys.slice(1).forEach((k,i)=>{
      const prev=keys[i]
      assert.ok(prev.t<k.t&&prev.p.y>=k.p.y-1e-6)
      assert.ok(prev.p.distanceTo(k.p)<R/2)
      assert.ok(Math.abs(k.q.length()-1)<1e-6)
    })
  })
})

test('The wheel repeats every 120 releases without losing a color, doubling a cue or overlapping marbles',()=>{
  const sounds=[],sim=new Labyrinth(3,e=>sounds.push(e))
  const first=sim.heat.balls.map(a=>a.p.clone())
  const seen=first.map(()=>new Set())
  const period=cam.length*8*interval
  for(let i=0;i<=period*10;i++){
    sim.advance(i/10)
    const visible=sim.heat.balls.filter(a=>!a.hidden)
    assert.ok(visible.length>=5)
    for(const a of visible){
      seen[a.id].add(a.mask)
      for(const b of visible)if(a.id<b.id)assert.ok(a.p.distanceTo(b.p)>2*R)
    }
  }
  for(const a of sim.heat.balls){
    assert.equal(seen[a.id].size,8)
    assert.ok(a.p.distanceTo(first[a.id])<1e-8)
  }
  assert.equal(sounds.length,cam.length*8*5)
  assert.equal(new Set(sounds.map(e=>e.id+'-'+e.t)).size,sounds.length)
  assert.ok(sounds.every(e=>e.kind==='wood'&&e.dv>0))
})

test('Each diverter faces its chosen side while a marble rolls across it',()=>{
  const sim=new Labyrinth(0,()=>{})
  for(let n=0;n<cam.length;n++){
    const mask=cam[(7+n)%cam.length]
    journeys[mask].switches.forEach(({t,branch},i)=>{
      sim.advance(n*interval+t)
      assert.equal(sim.heat.switches[i],branch?1:-1)
    })
  }
})
