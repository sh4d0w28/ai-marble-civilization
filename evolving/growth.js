import {foundation} from './foundation.js'
import {starter,legacyStarter,assemble} from './grid.js'
import {dice} from '../m4/feeder.js'

export function legacyInitial(seed){
 const kinds=legacyStarter.slice()
 if(seed%3===1)kinds.splice(10,2,'long','straight')
 if(seed%3===0)kinds.splice(10,2,'bridge')
 return kinds
}
export function m512Initial(seed){
 const kinds=starter.slice()
 if(seed%3===1)kinds.splice(11,2,'long','straight')
 if(seed%3===0)kinds.splice(11,2,'bridge')
 return kinds
}
// Keep six clear cells on each side of the turn for a complete junction.
// Both sides of the turn include the same drop and rotating paddle wheel.
const junction=['splitter','lanePair','lanePair','merger']
const approaches=[['straight','narrow','straight'],['tunnel'],['straight'],['weave'],['straight','tunnel']]
export function initial(seed){
 const approach=approaches[seed%approaches.length]
 const turn=seed%2?['left','drop','mill','left']:['right','mill','drop','right']
 return ['start',...approach,...junction,'straight',...turn,'straight','finish']
}
const costs={splitter:2,merger:2,bowl:5,bend:2.4,mill:4,trident:4,isle:4,fork:2.5,tunnel:2,weave:2.4}
function checkProposal(next){
 const added=next.slice(next.findIndex(k=>k==='isle'||k==='trident'),-1)
 if(added.reduce((sum,k)=>sum+(costs[k]??1),0)>19.5)throw Error('Course duration limit')
 validate(next)
}

export function propose(kinds,seed,revision,seen=[]){
 const rand=dice(seed^Math.imul(revision+1,2654435761))
 // Try each shape once. Start with the guided split while there is room
 // for its 3x3 footprint, then alternate bends and wider features.
 const tail=kinds.slice(0,-1),recent=tail.slice(-3)
 const turn=k=>['left','right','bend','bowl'].includes(k)
 const deck=[
   ['left',turn(tail.at(-1))?2:6],['right',turn(tail.at(-1))?2:6],
   ['bend',3],['weave',4],['fork',5],['bowl',3],['tunnel',.9],
   ['mill',1.2],['straight',1.3]
 ]
 const choices=deck.filter(([k])=>turn(k)?!tail.slice(-2).every(turn):
    k==='straight' ? !['straight','bridge','long','tunnel'].includes(tail.at(-1)):!recent.includes(k))
   .map(([k,weight])=>({kind:k,rank:-Math.log(1-rand())/weight}))
   .sort((a,b)=>a.rank-b.rank).map(o=>o.kind)
 const candidates=[]
 const diverter=tail.find(k=>k==='isle'||k==='trident')
 const modern=tail[1]!=='splitter'&&tail.includes('splitter')
 if(!diverter&&tail.at(-1)==='straight')candidates.push([modern&&seed%2===0?'trident':'isle'])
 // A second complete two-lane section fits on the return leg. On some
 // left-handed courses make room for a short approach before building it.
 // Older championships retain their original growth rules.
 if(diverter&&modern&&tail.filter(k=>k==='splitter').length===1){
   if(tail.at(-1)===diverter&&seed%4===3)candidates.push(['straight'])
   candidates.push(junction)
 }
 for(const k of choices){
   if(rand()<.42&&!turn(tail.at(-1))&&k!=='bowl')candidates.push([k,rand()<.5?'left':'right'])
   candidates.push([k])
 }
 // A tight corner can be the only way to leave a crowded assembly.
 for(const k of ['left','right'])if(!choices.includes(k))candidates.push([k])
 let reason='Size limit'
 for(const additions of candidates){
   const next=[...kinds.slice(0,-1),...additions,'finish']
   try{
     // Budget downhill travel, including the longer arc of a return.
     // Apply this to new proposals only so existing saves still load.
     if(seen.includes(next.join(',')))continue
     checkProposal(next)
     return {kinds:next,additions:additions.slice()}
   }catch(e){reason=e.message}
 }
 // A boxed-in finish is not a season limit. Keep the two complete
 // junctions and reroute the run-out after the last merger. Switch the
 // middle diverter as well when its alternative fits the same footprint.
 if(modern&&diverter&&tail.filter(k=>k==='merger').length===2){
   const cut=tail.lastIndexOf('merger')+1
   const turnOut=seed%2?'left':'right',turnIn=turnOut==='left'?'right':'left'
   const routes=[]
   for(const middle of ['straight','tunnel']){
     for(const end of [[],[turnOut],[turnOut,'straight'],[turnOut,turnIn],[turnOut,turnOut]]){
       routes.push([turnOut,middle,...end])
     }
   }
   routes.push([turnOut],[turnIn],['straight'],[turnOut,'fork'],[turnOut,'weave'])
   const offset=Math.floor(rand()*routes.length)
   const ordered=routes.slice(offset).concat(routes.slice(0,offset))
   for(const change of [true,false]){
     const prefix=tail.slice(0,cut)
     if(change)prefix[prefix.indexOf(diverter)]=diverter==='isle'?'trident':'isle'
     for(const route of ordered){
       const next=[...prefix,...route,'finish']
       if(next.join(',')===kinds.join(',')||seen.includes(next.join(',')))continue
       try{checkProposal(next)}catch{continue}
       return {kinds:next,additions:route,rebuilt:true}
     }
   }
 }
 return {kinds,additions:[],reason}
}

export function validate(kinds){
  const {blocks}=assemble(kinds)
  const xs=blocks.flatMap(b=>[b.origin[0],b.origin[0]+b.size[0]])
  const zs=blocks.flatMap(b=>[b.origin[2],b.origin[2]+b.size[2]])
  if(Math.max(...xs)-Math.min(...xs)>7||Math.max(...zs)-Math.min(...zs)>13||blocks.reduce((n,b)=>n+(b.lanes?.length||1),0)>28)throw Error('Size limit')
  if(blocks.some(b=>b.rows.some(r=>(['fork','isle','splitter','lanePair','merger'].includes(b.kind))&&r.width-r.split<.3)))throw Error('Lane clearance')
  // Keep a running surface reachable from above. A tower must never
  // pass through a lower lane, even when the occupied Y cells differ.
  const columns=new Set()
  for(const b of blocks)for(let x=0;x<b.size[0];x++)for(let z=0;z<b.size[2];z++){
    const key=[x+b.origin[0],z+b.origin[2]].join()
    if(columns.has(key))throw Error('Support conflict')
    columns.add(key)
  }
  for(const b of blocks)if(b.kind==='trident'){
    for(const r of b.rows)if(r.inner!==undefined&&(r.inner*2<.3||r.width-r.outer<.3))throw Error('Three-way clearance')
  }
  foundation(blocks)
}
