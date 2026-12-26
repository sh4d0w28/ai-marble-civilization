import assert from 'node:assert/strict'
import test from 'node:test'
import {init,RELEASE} from '../m2/motion.js'
import {KEY,Season} from '../m2/season.js'
import {Broadcast,Replay,highlights} from '../m3/broadcast.js'
import {feeder,rotation,ARC} from './feeder.js'
import {director} from './director.js'
import {tour,TOUR_KEY} from './tour.js'
import {courses,byId} from './courses.js'
import {radiusFor,crystalPin} from './tuning.js'
import {pinPosition} from './rigid.js'
import {samplesFor} from './impact.js'

await init()
function memory(){
  const data=new Map()
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
}
test('all eight physical cups meet the port at their indexed release time',()=>{
  for(let seed=1;seed<=128;seed++){
    const wheel=feeder(seed)
    assert.equal(new Set(wheel.slots.map(s=>s.at)).size,8)
    for(const s of wheel.slots){
      assert.ok(s.at>=RELEASE)
      assert.ok(Math.abs(Math.cos(rotation(s.at,wheel.offset)+ARC*s.slot)-1)<1e-9)
    }
  }
})
test('three seasons rotate, save the correct bests, and spread the release advantage',()=>{
  const storage=memory(),records=[]
  const show=new Broadcast({storage,tour:tour(),seed:4,makeDirector:director,report:r=>records.push(r)})
  const bests={}
  for(let n=0;n<36;n++){
    const state=show.state
    const h=state.heat
    const course=courses[(n+1)%3]
    assert.equal(h.course,course)
    assert.equal(state.heatNumber,n+1)
    assert.equal(state.round,n%12+1)
    assert.equal(state.season,1+Math.floor(n/12))
    assert.notEqual(state.next.course,course)
    while(!state.result)show.advance(show.time+.25)
    const row=records[n]
    assert.equal(row.version,course.version)
    assert.equal(row.status,'scored')
    assert.equal(row.points,39*(n%12+1))
    assert.equal(row.champion!==null,n%12===11)
    assert.equal(row.crossings.filter(e=>e.type==='finish').length,8)
    const best=bests[row.version]??=Array(8).fill(Infinity)
    for(const p of row.places)best[p.id]=Math.min(best[p.id],p.finish)
    assert.deepEqual(JSON.parse(storage.getItem(TOUR_KEY)).bests,bests)
    while(state.heat===h)show.advance(show.time+.25)
    if(n%12===11){
      const season=records.slice(-12)
      for(const c of courses)assert.equal(season.filter(r=>r.version===c.version).length,4)
      for(let id=0;id<8;id++)assert.equal(season.filter(r=>r.releaseOrder.slice(0,2).includes(id)).length,3)
    }
  }
  assert.equal(new Set(records.map(r=>r.id)).size,36)
  const resumed=new Season({storage,tour:tour()})
  assert.equal(resumed.heatNumber,37)
  assert.deepEqual(resumed.bests,bests)
  resumed.free();show.free()
})
test('v2 storage stays intact with history, points and old bests separate from new tracks',()=>{
  const storage=memory()
  const legacy=new Season({storage,seed:9})
  while(!legacy.result)legacy.advance(legacy.age+.5)
  const original=storage.getItem(KEY)
  assert.ok(!('bests' in JSON.parse(original)))
  const pristine=new Season({tour:tour(),storage})
  assert.deepEqual(pristine.bests['foundry-2.0'],JSON.parse(original).league.scores.map(r=>r.best))
  pristine.free()
  storage.setItem(KEY,JSON.stringify({...JSON.parse(original),bests:{}}))
  const old=storage.getItem(KEY)
  const current=new Season({tour:tour(),storage})
  assert.equal(current.heatNumber,2)
  assert.deepEqual(current.league.standings(),legacy.league.standings())
  assert.deepEqual(current.bests['foundry-2.0'],JSON.parse(old).league.scores.map(r=>r.best))
  while(!current.result)current.advance(current.age+.5)
  assert.equal(storage.getItem(KEY),old)
  assert.deepEqual(Object.keys(current.bests).sort(),['foundry-2.0','observatory-4.1'])
  const next=new Season({tour:tour(),storage})
  assert.equal(next.heat.course.id,'foundry')
  assert.equal(next.league.history[0].course,'observatory-4.1')
  assert.equal(next.log[0].version,'foundry-2.0')
  legacy.free();current.free();next.free()
})
test('close finishes replay both chutes on the original surface and preserve the save',()=>{
  for(const [offset,seed] of [[1,30],[2,14]]){
    const storage=memory()
    const b=new Broadcast({tour:tour(offset),makeDirector:director,storage,seed})
    while(!b.state.result)b.advance(b.time+.25)
    const saved=storage.getItem(TOUR_KEY),clip=highlights(storage)[0]
    assert.equal(clip.course,courses[offset].id)
    const frame=new Replay(clip).sample(3)
    const w=frame.heat.balls[0]
    const c=byId(clip.course),pose=c.basis(w.s,w.d,w.route)
    assert.ok(Math.abs(w.s-c.finish)<.035)
    assert.ok(w.p.distanceTo(pose.center.addScaledVector(pose.normal,clip.radius))<.025)
    b.advance(b.time+4)
    assert.equal(b.angle,'photo')
    assert.equal(storage.getItem(TOUR_KEY),saved)
    b.free()
  }
})
test('raised rotor guard contains all seven former escapes',()=>{
  for(const seed of [402,796,812,1349,1488,1613,1663]){
    const model=tour(0)
    const h=model.heat(model.spec(seed,1,0,seed))
    while(!h.done)h.tick()
    assert.equal(h.voided,false)
    assert.equal(h.balls.filter(b=>b.finish!==null).length,8)
    h.free()
  }
})
test('course sizing, moving bumper positions, glass impulse audio and stalled starts',()=>{
  for(const [offset,seeds] of [[0,[1]],[1,[148,200,1519,1947]],[2,[64,162,163,209]]]){
    const model=tour(offset),course=courses[offset]
    for(const seed of seeds){
      const h=model.heat(model.spec(seed,1,0,seed))
      try{
        const radius=radiusFor(course)
        assert.equal(radius,offset===0?.38:.33)
        for(const ball of h.balls){
          assert.ok(Math.abs(ball.b.collider(0).radius()-radius)<1e-6)
          assert.ok(ball.b.isCcdEnabled())
        }
        while(!h.done){
          h.tick()
          if(course.crystal&&h.ticks%120===0){
            assert.equal(h.pins.length,2)
            for(const {side,body} of h.pins){
              assert.ok(pinPosition(course,crystalPin,side,h.time).distanceTo(body.translation())<1e-5)
            }
          }
        }
        assert.equal(h.voided,false,course.id+'/'+seed)
        assert.equal(h.rescues,0,course.id+'/'+seed)
        for(const e of h.events.filter(e=>e.type==='glass')){
          assert.notEqual(e.id,e.other)
          assert.ok(e.dv>0)
        }
      }finally{h.free()}
    }
  }
  const peak=dv=>Math.max(...samplesFor('glass',1,dv))
  assert.ok(peak(1.2)>peak(.08)*1.5)
})
test('M4 standings resume and the old course times survive a new result',()=>{
  const storage=memory()
  const old=new Season({storage,seed:30,tour:tour()})
  while(!old.result)old.advance(old.age+.25)
  const saved=JSON.parse(storage.getItem(TOUR_KEY))
  saved.bests={'crystal-1.0':saved.bests['crystal-4.1']}
  saved.league.history[0].course=saved.log[0].version='crystal-1.0'
  storage.setItem(TOUR_KEY,JSON.stringify(saved))
  const next=new Season({storage,tour:tour()})
  assert.equal(next.heatNumber,2)
  assert.deepEqual(next.league.standings(),old.league.standings())
  while(!next.result)next.advance(next.age+.25)
  const data=JSON.parse(storage.getItem(TOUR_KEY))
  assert.deepEqual(data.bests['crystal-1.0'],saved.bests['crystal-1.0'])
  assert.equal(data.bests['observatory-4.1'].length,8)
  old.free();next.free()
})
test('Crystal marble returning through the other chute stays in the race',()=>{
  const model=tour(1)
  const h=model.heat(model.spec(1426,1,0,1426))
  const originalSide=h.balls[2].side
  try{
    while(!h.done)h.tick()
    assert.equal(h.voided,false)
    assert.equal(h.balls[2].side,-originalSide)
    assert.equal(h.events.filter(e=>e.type==='finish').length,8)
    assert.ok(h.balls.every(a=>a.finish!==null&&a.checkpoint===7))
  }finally{h.free()}
})
