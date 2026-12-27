import {League} from '../league.js'
import {propose,initial,m512Initial,legacyInitial,validate} from './growth.js'

export const key='marble:evolving:v1'
export const newSeasonSeed=seed=>(seed+0x9e3779b9)>>>0
function fresh(seed){
 return {seed,kinds:initial(seed),revision:0,attempt:0,capped:false,reason:null,seen:[],rebuilt:false}
}
function restore(store){
 for(const name of [key,key+'.backup']){
   try{
     const s=JSON.parse(store.getItem(name))
     if(!s||s.seed!==(s.seed>>>0)||!Array.isArray(s.kinds)||s.kinds.length>28||
       !Number.isInteger(s.revision)||s.revision<0||s.revision>11||
       !Number.isInteger(s.attempt)||s.attempt<0||s.attempt>2||
       !Number.isSafeInteger(s.number)||s.number<1||typeof s.capped!=='boolean')continue
     const league=new League({getItem:()=>JSON.stringify(s.scores)})
     if(league.heat!==s.number||s.revision>league.round-1)continue
     validate(s.kinds)
     const base=s.kinds[1]==='splitter'?m512Initial(s.seed)
       :s.kinds.includes('splitter')?initial(s.seed):legacyInitial(s.seed)
     // Finish an older course using its original footprint. The next
     // championship builds the new starter with the paddle wheel.
     if(!s.kinds.includes('splitter')&&s.kinds[8]==='straight')base[8]='straight'
     // A complete splitter, two lane pairs and a merger are installed
     // together in one revision. Count the group as one addition.
     const extension=s.kinds.slice(base.length-1,-1)
     const extra=extension.length-3*extension.filter(k=>k==='splitter').length
     if(s.seen!==undefined&&(!Array.isArray(s.seen)||s.seen.length>s.revision||
        s.seen.some(v=>typeof v!=='string'||v.length>320)))continue
     const remodel=s.rebuilt===true&&s.seen?.length&&extension.filter(k=>k==='merger').length===1
     if((!remodel&&extra<s.revision)||extra>s.revision*2||
        base.slice(0,-1).some((kind,i)=>kind!==s.kinds[i]))continue
     return s
   }catch{}
 }
}
export class Progress{
 constructor(store,seed,resume){
   this.store=store
   const s=this.state=restore(resume?{getItem:()=>resume}:store)??{...fresh(seed),number:1}
   if(resume&&s.number!==JSON.parse(resume).number)throw Error('Incompatible stream save')
   this.league=new League({
     getItem:()=>JSON.stringify(s.scores),
     setItem:(_,raw)=>{s.scores=JSON.parse(raw)}
   })
 }
 complete(race){
   const s=this.state
   if(!race.done||race.recorded)throw Error('Heat is unfinished or already recorded')
   let result=null
   if(race.voided){
     if(++s.attempt>2)Object.assign(s,fresh(s.seed),{capped:true,reason:'Reverted after three voids'})
   }else{
     result=this.league.record(race.places)
     s.number=this.league.heat;s.attempt=0
     if(result.champion!==null)Object.assign(s,fresh(newSeasonSeed(s.seed)))
     else if(!s.capped||s.reason!=='Reverted after three voids'){
       const seen=s.seen??=[]
       const p=propose(s.kinds,s.seed,s.revision,seen)
       if(p.additions.length){
         seen.push(s.kinds.join(','))
         if(p.rebuilt)s.rebuilt=true
         s.kinds=p.kinds;s.revision++;s.capped=false;s.reason=null
       }
       else{s.reason=p.reason;s.capped=true}
     }
   }
   race.recorded=true
   s.last={heat:s.number-(result?1:0),voided:!!race.voided,rescues:race.rescues,failure:race.failure,places:race.places}
   if(this.store){
     const json=JSON.stringify(s)
     try{
       this.store.setItem(key,json);this.store.setItem(key+'.backup',json)
       this.saved=true
     }catch{this.saved=false}
   }
   return result
 }
}
