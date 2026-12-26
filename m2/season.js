import { League } from '../league.js'
import { Heat, DT, VERSION, drawFor, RELEASE } from './motion.js'

export const RESET=8.8, KEY='marble-civilization:foundry:v2'
const relevant=new Set(['release','paddles','drop','landing','split','merge','bumper','finish','void','eject'])
export const resultOf=h=>({
  id:h.id,number:h.number,seed:h.seed,attempt:h.attempt,version:h.course?.version??VERSION,draw:h.draw.ids,
  status:h.voided?'void':'scored',rescues:h.rescues,
  crossings:h.events.filter(e=>relevant.has(e.type)),
  places:h.order().map(({id,slot,finish,route})=>({id,slot,finish,route}))
})
function mix(seed,tag){
  let n=seed^Math.imul(tag,0x9e3779b9)
  n=Math.imul(n^(n>>>16),0x85ebca6b)
  n=Math.imul(n^(n>>>13),0xc2b2ae35)
  return (n^(n>>>16))>>>0
}
// Each racer visits all eight slots once, plus one extra in each row,
// evenly divided by side and between front and back halves.
export function grid(base,number){
  const series=Math.floor((number-1)/12)
  const round=(number-1)%12
  const racers=drawFor(mix(base,series*3+1)).ids
  const shifts=drawFor(mix(base,series*3+2)).ids
  const extra=drawFor(mix(base,series*3+3)).ids.filter(i=>[0,3,4,7].includes(i))
  const flip=round<8?shifts[round]:extra[round-8]
  return racers.map((_,slot)=>racers[slot^flip])
}

export class Season{
  constructor({tour=null,storage=null,seed=1,report=()=>{}}={}){
    this.tour=tour
    this.key=tour?.key??KEY
    this.storage=storage
    this.report=report
    this.time=0
    let data=null
    let legacy=false
    try{
      let raw=storage?.getItem(this.key)
      if(tour&&raw==null){
        raw=storage?.getItem(KEY)
        legacy=true
      }
      data=JSON.parse(raw??'null')
    }catch{}
    const saved=data?.version===VERSION && Number.isInteger(data?.base)
    this.base=saved?data.base:seed>>>0
    this.log=saved&&Array.isArray(data.log)?data.log.slice(-24):[]
    this.attempt=saved?data.attempt||0:0
    this.league=new League({
      getItem:key=>{
        const value=saved?JSON.stringify(data.league):storage?.getItem(key)
        this.scores=JSON.parse(value??'null')
        return value
      },
      setItem:(_,value)=>{this.scores=JSON.parse(value)}
    })
    this.bests=saved&&data.bests?data.bests:{}
    if(legacy&&Array.isArray(this.scores?.scores)&&this.scores.scores.length===8){
      this.bests[saved?VERSION:'prototype-1.0']=this.scores.scores.map(r=>r?.best??null)
      if(saved)for(const item of this.scores.history??[])item.course??=VERSION
    }
    this.begin()
  }
  spec(number,attempt){
    const seed=mix(this.base,number+Math.imul(attempt,0x100000))
    if(this.tour)return this.tour.spec(seed,number,attempt,this.base)
    const ids=grid(this.base,number)
    return {number,attempt,seed,...drawFor(seed,ids)}
  }
  begin(){
    this.heat?.free()
    this.heatNumber=this.league.heat
    this.round=this.league.round
    this.season=this.league.season
    const spec=this.spec(this.heatNumber,this.attempt)
    this.heat=this.tour?this.tour.heat(spec):new Heat(spec.seed,spec.number,spec.attempt,spec.ids)
    this.reset=0
    this.result=null
    this.next=this.spec(spec.number+1,0)
  }
  settle(){
    const h=this.heat
    if(!h.done||this.result)return
    const record=resultOf(h)
    if(h.voided){
      this.next=this.spec(h.number,++this.attempt)
      this.result={champion:null,standings:this.league.standings()}
    }else{
      if(h.number!==this.league.heat)throw Error('Unexpected heat number')
      this.result=this.league.record(record.places)
      if(this.tour){
        const best=this.bests[record.version]??=Array(8).fill(null)
        for(const p of record.places)best[p.id]=Math.min(best[p.id]??Infinity,p.finish)
        this.scores.history[0].course=record.version
        record.releaseOrder=h.draw.slots.slice().sort((a,b)=>a.rank-b.rank).map(v=>v.id)
      }
      this.attempt=0
    }
    record.champion=this.result.champion
    record.points=this.result.standings.reduce((sum,b)=>sum+b.points,0)
    this.log.push(record)
    if(this.log.length>24)this.log.shift()
    // Keep the draw, crossings and awarded points in one browser storage write.
    try{
      this.storage?.setItem(this.key,JSON.stringify({bests:this.tour?this.bests:undefined,version:VERSION,base:this.base,attempt:this.attempt,league:this.scores,log:this.log}))
    }catch{this.persistenceFailed=true}
    this.report(record)
  }
  advance(seconds){
    const target=Math.floor(seconds/DT+1e-6)
    while(this.time<target){
      this.time++
      if(!this.heat.done){
        this.heat.tick()
        if(this.heat.done)this.settle()
      }else{
        this.reset+=DT
        if(this.reset>=RESET+(this.result.champion===null?0:3))this.begin()
      }
    }
  }
  get liftTime(){return Math.max(0,this.reset-(this.result?.champion!=null?3:0))}
  get age(){return this.time*DT}
  get raceTime(){return Math.max(0,this.heat.time-RELEASE)}
  free(){this.heat.free()}
}
