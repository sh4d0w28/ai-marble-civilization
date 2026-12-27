import test from 'node:test'
import assert from 'node:assert/strict'
import {assemble,panels,radius,starter} from './grid.js'
import {Race} from './race.js'
import R from '@dimforge/rapier3d-compat'
await R.init()

const junction=['splitter','lanePair','lanePair','merger']
const course=['start','straight',...junction,'finish']
test('new lanes alternate necks and bumpers with matched distance and flush ports',()=>{
  for(const lead of [['straight'],['straight','straight'],['right','straight'],['left','straight']]){
    const layout=assemble(['start',...lead,...junction,'finish'])
    const stages=layout.blocks.filter(b=>b.lanes)
    const lengths=[0,0]
    for(const block of stages){
      assert.equal(block.buttons.length,1)
      for(const [i,lane] of block.lanes.entries()){
        const {rows,L}=lane
        assert.equal(rows[0].width,.39)
        assert.equal(rows.at(-1).width,.39)
        assert.equal(Math.min(...rows.map(r=>r.width)),lane.buttons.length?.39:.25)
        assert.ok(rows.every(r=>r.width>2*radius))
        for(const panel of panels(lane))for(const [x,,z] of panel.points){
          assert.ok(Math.abs(x/L-lane.origin[0]-.5)<=.5+1e-8)
          assert.ok(Math.abs(z/L-lane.origin[2]-.5)<=.5+1e-8)
        }
        for(let j=1;j<rows.length;j++){
          const a=rows[j-1],b=rows[j]
          lengths[i]+=Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y)
        }
      }
    }
    assert.ok(Math.abs(lengths[0]-lengths[1])<1e-8)
    for(const i of [0,1]){
      const first=stages[0].lanes[i],last=stages[1].lanes[i]
      assert.equal(first.buttons.length+last.buttons.length,1)
      for(const u of [-.39,.39]){
        const end=first.rows.at(-1).point(u),start=last.rows[0].point(u)
        assert.ok(end.every((v,j)=>Math.abs(v-start[j])<1e-9))
      }
    }
  }
  for(const lane of assemble(starter).blocks.flatMap(b=>b.lanes??[])){
    assert.ok(lane.rows.every(r=>r.width===.39))
  }
})

test('both asymmetric paths pass physical traffic without rescue',()=>{
  const layout=assemble(course),times=[[],[]]
  for(let heat=1;heat<=4;heat++){
    const race=new Race(layout,17,heat,8)
    try{
      while(!race.done)race.tick()
      assert.equal(race.rescues,0)
      assert.equal(race.places.length,8)
      for(const ball of race.balls){
        assert.equal(ball.routes[2],ball.routes[3])
        assert.equal(ball.routes[3],ball.routes[4])
        times[ball.routes[2]===1?1:0].push(ball.splits[5]-ball.splits[2])
      }
    }finally{race.free()}
  }
  const [a,b]=times.map(t=>t.reduce((sum,v)=>sum+v,0)/t.length)
  assert.ok(times.every(t=>t.length>=6))
  assert.ok(Math.abs(a-b)<.2*Math.min(a,b),JSON.stringify({a,b}))
})
