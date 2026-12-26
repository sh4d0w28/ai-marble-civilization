import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {init} from '../m2/motion.js'
import {Broadcast} from '../m3/broadcast.js'
import {director} from '../m4/director.js'
import {TOUR_KEY,tour} from '../m4/tour.js'
import {CityStore,BACKUP,savedCity,study,develop,settlement} from './city.js'

const baseline=JSON.parse(readFileSync(new URL('../m4/results/4.6/season.json',import.meta.url)))
function memory(){
  const map=new Map()
  return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}
}
const total=xs=>xs.reduce((a,b)=>a+b,0)

test('100-season accelerated study builds exactly one landmark per champion and keeps eight readable districts',()=>{
  const frames=study()
  assert.equal(frames.length,100)
  frames.forEach((c,i)=>{
    assert.equal(c.through,(i+1)*12)
    assert.equal(total(c.points),c.through*39)
    assert.equal(total(c.crowns),i+1)
    assert.equal(c.landmarks.length,i+1)
    assert.equal(c.landmarks[i].season,i+1)
    assert.equal(c.landmarks[i].id,'153/'+c.through)
    if(i)assert.ok(c.points.every((v,j)=>v>frames[i-1].points[j]))
  })
  assert.deepEqual(study().at(-1),frames.at(-1))
})
test('Heat IDs suppress duplicate awards, retries and replay payouts and bound historical detail',()=>{
  const city=settlement(50)
  for(let i=1;i<=1224;i++){
    const r={...baseline.records[(i-1)%12],number:i}
    assert.equal(develop(city,{...r,status:'void'}),false)
    assert.equal(develop(city,r),true)
    assert.equal(develop(city,r),false)
  }
  assert.equal(city.landmarks.length,100)
  assert.equal(city.ledger.length,1200)
  assert.equal(total(city.crowns),102)
  assert.equal(total(city.points),1224*39)
})
await init()
function show(storage,seed=30,writable=true){
  const data=new CityStore(storage,seed,writable)
  const b=new Broadcast({tour:tour(),makeDirector:director,storage:data,seed})
  return {b,data}
}
test('Before finish, during replay, backup recovery and reload all preserve the same outcome',()=>{
  const storage=memory()
  const first=baseline.records[0]
  const start=show(storage)
  start.b.advance(first.end-.1)
  assert.equal(storage.getItem(TOUR_KEY),null)
  start.b.free()
  const {b,data}=show(storage)
  b.advance(first.replayStart+1.2)
  assert.ok(b.showing)
  assert.deepEqual(b.state.log.at(-1).places,first.places)
  assert.equal(total(data.city.points),39)
  const saved=storage.getItem(TOUR_KEY)
  assert.equal(storage.getItem(BACKUP),saved)
  b.advance(first.replayStart+4.8)
  assert.equal(storage.getItem(TOUR_KEY),saved)
  b.free()
  storage.setItem(TOUR_KEY,'{broken')
  const recovered=show(storage,489)
  assert.equal(recovered.b.state.heatNumber,2)
  assert.equal(recovered.data.city.through,1)
  recovered.b.advance(35)
  assert.equal(total(recovered.data.city.points),78)
  assert.deepEqual(recovered.b.state.log.at(-1).places,baseline.records[1].places)
  recovered.b.free()
  const reader=show(storage,30,false)
  const before=storage.getItem(TOUR_KEY)
  reader.b.advance(45)
  assert.equal(storage.getItem(TOUR_KEY),before)
  reader.b.free()
  // An existing v4 save contains the results but no city object.
  const old=JSON.parse(before)
  delete old.city
  storage.setItem(TOUR_KEY,JSON.stringify(old))
  assert.equal(total(savedCity(storage).city.points),78)
})
test('A full real season agrees with M4.6 and rollover pays one champion after reload',()=>{
  const storage=memory(),{b,data}=show(storage)
  b.advance(baseline.duration-.2)
  assert.equal(data.city.ledger.length,12)
  assert.equal(total(data.city.points),468)
  assert.equal(data.city.landmarks.length,1)
  assert.equal(data.city.landmarks[0].champion,baseline.records[11].champion)
  // Compare identical engines bit for bit. Native transcendental functions
  // can differ in the last few bits across browser and Node runtimes.
  const control=new Broadcast({tour:tour(),makeDirector:director,storage:memory(),seed:30})
  control.advance(baseline.duration-.2)
  assert.deepEqual(b.state.log,control.state.log)
  control.free()
  for(const [i,r] of b.state.log.entries()){
    const previous=baseline.records[i]
    assert.equal(r.champion,previous.champion)
    assert.equal(r.points,previous.points)
    assert.deepEqual(r.places.map(p=>p.id),previous.places.map(p=>p.id))
    for(const [j,p] of r.places.entries())assert.ok(Math.abs(p.finish-previous.places[j].finish)<1e-8)
  }
  b.free()
  const next=show(storage)
  assert.equal(next.b.state.heatNumber,13)
  assert.equal(next.b.state.season,2)
  assert.equal(next.data.city.landmarks.length,1)
  assert.equal(total(next.data.city.points),468)
  next.b.free()
})
