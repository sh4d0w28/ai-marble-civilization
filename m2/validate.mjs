// Independent scoring and coverage audit of the rendered season.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {RACERS} from '../league.js'
const data=JSON.parse(await readFile('m2/results/season.json','utf8'))
assert.equal(data.decoded,data.encoded)
assert.equal(data.submitted,data.decoded)
assert.equal(data.records.length,12)
const table=RACERS.map(({id,name})=>({id,name,wins:0,points:0,best:Infinity,starts:[]}))
for(const [i,row] of data.records.entries()){
  assert.equal(row.number,i+1)
  assert.equal(row.status,'scored')
  assert.equal(row.places.length,8)
  assert.equal(new Set(row.places.map(r=>r.id)).size,8)
  row.places.forEach(({id,slot,finish},j)=>{
    const racer=table[id]
    racer.points+=[10,8,6,5,4,3,2,1][j]
    racer.wins+=Number(j===0)
    racer.best=Math.min(racer.best,finish)
    racer.starts.push(slot)
    assert.equal(row.draw[slot],id)
    assert.ok(finish>0&&finish<=60)
    if(j>0)assert.ok(row.places[j-1].finish<=finish)
    const marks=row.crossings.filter(e=>e.id===id&&e.type!=='landing'&&e.type!=='eject')
    assert.deepEqual(marks.map(e=>e.type),['release','paddles','drop','split','merge','bumper','finish'])
    assert.equal(marks.at(-1).t-2.7,finish)
  })
  assert.equal(row.points,table.reduce((n,r)=>n+r.points,0))
  if(i<11)assert.equal(row.champion,null)
}
for(const r of table){
  assert.equal(r.starts.filter(s=>s===0||s===2).length,3)
  assert.equal(new Set(r.starts).size,8)
}
table.sort((a,b)=>b.points-a.points||b.wins-a.wins||a.best-b.best||a.id-b.id)
assert.equal(data.records.at(-1).champion,table[0].id)
console.log('96 finishes, 468 points, one champion. Final ranking',table.map(r=>r.name+' '+r.points))
