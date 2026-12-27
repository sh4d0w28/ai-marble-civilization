import test from 'node:test'
import assert from 'node:assert/strict'
import {Progress} from '../evolving/progress.js'
import {verifyResume,ResumeError,acceptResult} from './resume.mjs'

const release='M5.12-20261227T072722Z'
function snapshot(progress) {
  const {seed,number,revision,attempt,kinds}=progress.state
  return {seed,number,revision,attempt,layout:kinds,scores:progress.state.scores,release}
}

test('host accepts a resumed evolving season across heat, void and championship boundaries',()=>{
  let game=new Progress(null,17)
  const places=Array.from({length:8},(_,id)=>({id,finish:id+1}))
  for(let i=0;i<13;i++){
    game.complete({done:true,voided:i===1,places:i===1?[]:places,rescues:0})
    const saved=structuredClone(game.state)
    game=new Progress({getItem:()=>JSON.stringify(saved)},17)
    verifyResume(snapshot(game),saved,release)
  }
  assert.equal(game.state.number,13)
  assert.notEqual(game.state.seed,17)
})

test('reject silent reset, changed course, wrong attempt or mismatched release',()=>{
  const game=new Progress(null,17)
  const live=snapshot(game)
  verifyResume(live,null,release)
  verifyResume({...live,release:undefined},game.state,release)
  for(const change of [{seed:18},{number:2},{revision:1},{attempt:1},{scores:{invalid:true}},{layout:[]},{release:'other'}])
    assert.throws(()=>verifyResume({...live,...change},game.state,release),ResumeError)
})

test('only a contiguous heat ledger advances, including three voids and a season rollover',()=>{
 const game=new Progress(null,6)
 const places=Array.from({length:8},(_,id)=>({id,finish:id+1}))
 let last
 for(let i=0;i<17;i++){
   const voided=i>1&&i<5
   game.complete({done:true,voided,places:voided?[]:places,rescues:0})
   const entry=structuredClone(game.state)
   assert.equal(acceptResult(last,entry),true)
   assert.equal(acceptResult(entry,structuredClone(entry)),false)
   assert.throws(()=>acceptResult(last,{...entry,number:entry.number+1}),ResumeError)
   assert.throws(()=>acceptResult(last,{...entry,attempt:entry.attempt+1}),ResumeError)
   if(voided)assert.throws(()=>acceptResult(last,{...entry,scores:{}}),ResumeError)
   else assert.throws(()=>acceptResult(last,{...entry,last:{...entry.last,places:places.slice(1)}}),ResumeError)
   last=entry
 }
 assert.equal(last.number,15)
})
