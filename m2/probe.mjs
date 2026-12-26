// Reconstruct a complete incident or a recorded heat without the renderer.
// node m2/probe.mjs 637        (a sweep seed)
// node m2/probe.mjs season 12  (a heat from the recorded season)
import {readFile} from 'node:fs/promises'
import {Heat,init,VERSION} from './motion.js'
import {resultOf} from './season.js'
import assert from 'node:assert/strict'
const source=process.argv[2]
const recorded=source==='season'
const r=recorded?JSON.parse(await readFile('m2/results/season.json','utf8')).records[Number(process.argv[3])-1]:null
if(recorded)assert.equal(r?.version,VERSION)
const seed=recorded?r.seed:Number(source)
assert.ok(Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff)
await init()
const heat=new Heat(seed,r?.number,r?.attempt,r?.draw)
try{
  while(!heat.done)heat.tick()
  const result=resultOf(heat)
  if(recorded){
    // Cross-runtime interpolation can differ below a picosecond. Require
    // exact IDs, ordering, routes and events, and check floats separately.
    for(const key of ['places','crossings']){
      assert.equal(result[key].length,r[key].length)
      result[key].forEach((item,i)=>{
        const expected=r[key][i], copy={...item}
        for(const field of ['finish','t','d','s']){
          if(typeof item[field]!=='number')continue
          assert.ok(Math.abs(item[field]-expected[field])<1e-10)
          copy[field]=expected[field]
        }
        assert.deepEqual(copy,expected)
      })
    }
  }
  console.log(JSON.stringify(result,null,2))
}finally{heat.free()}
