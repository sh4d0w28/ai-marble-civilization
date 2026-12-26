import test from 'node:test'
import assert from 'node:assert/strict'
import {init,Trial,DT,RELEASE,gatePosition} from './motion.js'
import {basis,lane,locate,WIDTH,RADIUS,DROP,GATE,FINISH} from './track.js'

await init()

test('track coordinates and banks agree with the race positions on both sides of the drop',()=>{
  for(let s=-18;s<=13;s+=.17){
    for(const d of [-1,0,1]){
      const measured=locate(lane(s,d),s-.05)
      assert.ok(Math.abs(measured.s-s)<.003)
      assert.ok(Math.abs(measured.d-d)<.003)
    }
  }
  assert.ok(lane(DROP-.05).y-lane(DROP+.05).y>.6)
  assert.ok(lane(0,-1).y>lane(0,1).y)
  assert.ok(lane(-9,-1).y<lane(-9,1).y)
  assert.ok(gatePosition(0).y>lane(GATE).y && gatePosition(RELEASE+.4).y<lane(GATE).y)
})

function run(ids){
  const trial=new Trial(ids)
  try{
    const flights=trial.balls.map(()=>0)
    for(let tick=0;tick<1536;tick++){
      trial.tick()
      for(const [i,ball] of trial.balls.entries()){
        const {s,d,p}=ball
        assert.ok(Number.isFinite(p.x+p.y+p.z+d+s))
        assert.ok(Math.abs(d)<WIDTH-RADIUS+.08,'rail escape at '+s)
        if(trial.time<RELEASE)assert.ok(s<GATE,'early gate crossing')
        if(s>DROP+.08&&s<DROP+1.5){
          const {normal,center}=basis(s,d)
          flights[i]=Math.max(flights[i],p.clone().sub(center).dot(normal)-RADIUS)
        }
        if(s>FINISH)assert.ok(ball.finish>RELEASE&&ball.finish<=trial.time)
      }
    }
    assert.ok(trial.events.some(e=>e.type==='gate'&&e.t<RELEASE))
    assert.ok(trial.events.some(e=>e.type==='glass'))
    assert.equal(trial.events.filter(e=>e.type==='landing').length,8)
    assert.equal(trial.events.filter(e=>e.type==='finish').length,8)
    assert.ok(flights.every(h=>h>.15),JSON.stringify(flights))
    assert.ok(trial.balls.every(b=>b.finish&&b.s>FINISH))
    return trial.order().map(b=>({id:b.id,finish:b.finish}))
  }finally{trial.free()}
}
test('gate hold, sphere contacts, airborne descent, containment and eight unique finishes',()=>{
  const result=run()
  assert.equal(new Set(result.map(x=>x.id)).size,8)
  assert.ok(result.at(-1).finish<16*.8)
})
test('replay uses the same physical crossing times across different color orders',()=>{
  const a=run(),b=run([7,6,5,4,3,2,1,0])
  assert.deepEqual(a.map(x=>x.finish),b.map(x=>x.finish))
  assert.deepEqual(a.map(x=>x.id),b.map(x=>7-x.id))
  assert.equal(120*DT,1)
})
