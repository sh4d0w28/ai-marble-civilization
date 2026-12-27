import test from 'node:test'
import assert from 'node:assert/strict'
import {bed,foundation} from './foundation.js'
import {assemble,catalogue,panels,radius,starter,vault} from './grid.js'
import {initial,propose} from './growth.js'

function verify(blocks){
 const {piers,beams,cells}=foundation(blocks)
 const carried=[...piers,...beams.flatMap(b=>b.gap)]
 assert.equal(carried.length,cells.length)
 assert.equal(new Set(carried.map(p=>p.x+','+p.z)).size,cells.length)
 assert.equal(new Set(cells.map(c=>c.owner)).size,blocks.length)
 for(const c of cells){
   assert.ok(Number.isInteger(c.x-.5)&&Number.isInteger(c.z-.5))
   assert.equal(c.top,blocks[c.owner].output[1]-bed)
 }
 for(const p of piers){
   assert.ok(Number.isInteger(p.levels)&&p.levels>=0&&p.cap>=0&&p.cap<1)
   assert.equal(p.levels+p.cap,p.top)
 }
 for(const {from,to,gap,top,rise,dx,dz} of beams){
   assert.ok(gap.length>=1&&gap.length<=2)
   assert.ok(top-.17-rise>0)
   assert.ok([from,to].every(p=>piers.some(q=>q.x===p.x&&q.z===p.z)&&p.top>=top))
   assert.equal(from.x+dx*(gap.length+1),to.x)
   assert.equal(from.z+dz*(gap.length+1),to.z)
 }
 return piers
}

test('all running modules have an in-grid supporting path, independent of cell size',()=>{
 for(const kind of Object.keys(catalogue).filter(k=>!['start','finish','support','splitter','lanePair','merger'].includes(k))){
   const kinds=['start',kind,'finish']
   assert.deepEqual(verify(assemble(kinds,10).blocks),verify(assemble(kinds,20).blocks))
 }
})
test('100 evolving seeds keep the starter wall fixed and bridge the open bays',()=>{
 for(let seed=1;seed<=100;seed++){
   const seen=[];let kinds=initial(seed)
   const start=verify(assemble(kinds).blocks).filter(p=>p.owner<=9)
   for(let i=0;i<11;i++){
     const p=propose(kinds,seed,i,seen)
     seen.push(kinds.join(','))
     if(!p.additions.length)break
     kinds=p.kinds
     const piers=verify(assemble(kinds).blocks)
     assert.deepEqual(piers.filter(p=>p.owner<=9),start)
     assert.ok(piers.length<=assemble(kinds).cells.size)
   }
 }
})
test('the hollow portal follows the same roof as the physics mesh',()=>{
 const {blocks,L}=assemble(starter)
 const tunnel=blocks.find(b=>b.kind==='tunnel')
 const ceiling=panels(tunnel).filter(f=>f.type==='ceiling')
 assert.equal(ceiling.length,vault().length-1)
 for(const {points} of ceiling)for(const [,y] of points){
   assert.ok(y/L-tunnel.rows[1].y>2*radius+.1)
   assert.ok(y/L<tunnel.origin[1]+tunnel.size[1])
 }
})
