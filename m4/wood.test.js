import assert from 'node:assert/strict'
import test from 'node:test'
import {init} from '../m2/motion.js'
import {Garden} from './garden.js'
import {samplesFor} from './impact.js'
import {garden,paths} from './wood.js'
import {START,JOIN} from './courses.js'
await init()

test('quiet glass remains responsive, with a soft onset and bounded peaks',()=>{
  let highest=0
  for(let id=0;id<8;id++){
    const soft=samplesFor('glass',id,.08)
    const hard=samplesFor('glass',id,12)
    assert.equal(hard[0],0)
    assert.ok(Math.max(...hard)>Math.max(...soft)*1.5)
    highest=Math.max(highest,...hard.map(Math.abs))
  }
  assert.ok(highest<.08)
  assert.ok(Math.max(...samplesFor('wood',4,9))<.05)
})

test('wood uses open channels without moving posts and both branches meet at the merge',()=>{
  for(const [i,c] of paths.entries()){
    const model=garden(i)
    const h=model.heat(model.spec(17,1,0,17))
    try{
      assert.equal(h.course,c)
      assert.equal(h.post.isEnabled(),false)
      assert.equal(h.pins.length,0)
      for(const side of [-1,1]){
        const start=c.section(START,side)
        assert.ok(start.normal.y>.9)
        assert.ok(c.section(JOIN-.0001,side,side*c.size(JOIN-.0001)).center.distanceTo(
          c.section(JOIN,side,side*c.size(JOIN)).center)<.001)
      }
    }finally{h.free()}
  }
})

test('garden repeats, falls quiet after the well and never emits a competitive cue',()=>{
  const audio=[]
  const view=new Garden(17,0,e=>audio.push(e))
  try{
    const names=[]
    for(let t=0;t<=155;t+=.5){
      view.advance(t)
      assert.ok(!view.heat.voided)
      assert.ok(view.fade>=0&&view.fade<=1)
      if(view.round>names.length)names.push(view.heat.course.id)
      if(view.heat.done){
        assert.equal(view.speed,0)
        assert.equal(view.heat.balls.filter(a=>a.finish!==null).length,8)
      }
    }
    assert.deepEqual(names.slice(0,4),['willow','maple','willow','maple'])
    assert.ok(audio.length>0&&audio.every(e=>['wood','glass'].includes(e.kind)&&e.dv>0))
  }finally{view.free()}
})
