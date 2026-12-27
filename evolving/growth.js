import {starter,assemble} from './grid.js'
import {dice} from '../m4/feeder.js'

export function propose(kinds,seed,revision){
 const rand=dice(seed^Math.imul(revision+1,2654435761))
 let reason='Size limit'
 for(let i=0;i<32;i++){
   const options=revision<2?['straight','left','long','right']:['straight','left','right','bridge','fork','wide','tunnel','long','bend']
   const additions=Array.from({length:rand()<.42?2:1},()=>options[Math.floor(rand()*options.length)])
   const next=[...kinds.slice(0,-1),...additions,'finish']
   try{
     const {blocks}=assemble(next)
     const xs=blocks.flatMap(b=>[b.origin[0],b.origin[0]+b.size[0]])
     const zs=blocks.flatMap(b=>[b.origin[2],b.origin[2]+b.size[2]])
     if(Math.max(...xs)-Math.min(...xs)>7||Math.max(...zs)-Math.min(...zs)>13||blocks.length>28)continue
     if(blocks.some(b=>b.rows.some(r=>b.kind==='fork'&&r.width-r.split<.3)))continue
     // Keep a running surface reachable from above. A tower must never
     // pass through a lower lane, even when the occupied Y cells differ.
     const columns=new Set()
     for(const b of blocks)for(let x=0;x<b.size[0];x++)for(let z=0;z<b.size[2];z++){
       const key=[x+b.origin[0],z+b.origin[2]].join()
       if(columns.has(key))throw Error('Support conflict')
       columns.add(key)
     }
     return {kinds:next,additions}
   }catch(e){reason=e.message}
 }
 return {kinds,additions:[],reason}
}
