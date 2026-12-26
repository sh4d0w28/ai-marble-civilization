import {League} from '../league.js'
import {TOUR_KEY} from '../m4/tour.js'
import {KEY} from '../m2/season.js'
import {VERSION} from '../m2/motion.js'
import {dice} from '../m4/feeder.js'

export const BACKUP=TOUR_KEY+':backup'
const awards=[10,8,6,5,4,3,2,1]
const counts=()=>Array(8).fill(0)
export function settlement(base,through=0){
  return {base,through,points:counts(),crowns:counts(),landmarks:[],ledger:[]}
}
// Heat number is monotone within one league, including after a void/retry.
// Retain a century of detailed records. Totals survive the rolling window.
export function develop(city,record){
  if(record.status!=='scored'||record.number<=city.through)return false
  const {number,places,champion}=record
  const ids=places.map(p=>p.id)
  if(number!==city.through+1||ids.length!==8||ids.slice().sort().join('')!=='01234567'||
    (number%12===0?!ids.includes(champion):champion!==null))throw Error('Invalid city result')
  const id=city.base+'/'+number
  ids.forEach((id,i)=>city.points[id]+=awards[i])
  city.through=number
  city.ledger.push({id,order:ids.join('')})
  if(city.ledger.length>1200)city.ledger.shift()
  if(champion!==null){
    city.crowns[champion]++
    city.landmarks.push({id,season:number/12,champion})
    if(city.landmarks.length>100)city.landmarks.shift()
  }
  return true
}
function migrate(save){
  const through=save.league.heat-1
  const rows=[]
  for(const r of [...save.log].reverse()){
    if(r.status!=='scored')continue
    if(r.number!==through-rows.length)break
    rows.unshift(r)
  }
  const city=settlement(save.base,through-rows.length)
  for(const row of rows)develop(city,row)
  return city
}
function read(raw){
  try{
    const save=JSON.parse(raw)
    if(!save||save.version!==VERSION||!Number.isInteger(save.base)||!Array.isArray(save.log))return
    const league=new League({getItem:()=>JSON.stringify(save.league)})
    if(league.heat!==save.league.heat||!Array.isArray(save.league.scores)||save.league.scores.length!==8)return
    const c=save.city??migrate(save)
    if(c.ledger?.length){
      const sum=a=>a.reduce((n,v)=>n+v,0)
      if(sum(c.points)!==39*c.ledger.length&&c.ledger.length<1200)return
      if(c.ledger.some((r,i)=>r.id!==c.base+'/'+(c.through-c.ledger.length+1+i)))return
      if(sum(c.crowns)<100&&sum(c.crowns)!==c.landmarks.length)return
    }
    if(c.base!==save.base||c.through!==league.heat-1||![c.points,c.crowns].every(a=>a.length===8&&a.every(v=>Number.isSafeInteger(v)&&v>=0))||
       !Array.isArray(c.ledger)||!Array.isArray(c.landmarks)||c.ledger.length>1200||c.landmarks.length>100||
       c.landmarks.some(l=>!Number.isInteger(l.champion)||l.champion<0||l.champion>7)||
       (c.ledger.length&&c.ledger.at(-1).id!==c.base+'/'+c.through))return
    return {raw,city:c}
  }catch{return}
}
function get(storage,key){try{return storage?.getItem(key)}catch{return null}}
export function savedCity(storage){
  return read(get(storage,TOUR_KEY))??read(get(storage,BACKUP))??read(get(storage,KEY))
}

// Season already emits the entire settled league in one setItem call. Extend
// that same transaction, keeping physics, replay sampling and scoring separate.
export class CityStore{
  constructor(storage,seed,writable=true){
    this.storage=storage
    this.writable=writable
    this.primary=get(storage,TOUR_KEY)
    const save=read(this.primary)??read(get(storage,BACKUP))
    this.city=save?.city??read(get(storage,KEY))?.city??settlement(seed)
    this.raw=save?.raw
  }
  getItem(key){
    if(key===TOUR_KEY)return this.raw
    return get(this.storage,key)
  }
  setItem(key,value){
    if(key===TOUR_KEY){
      const next=JSON.parse(value)
      const last=next.log.at(-1)
      // A pre-v2 league may only have scores, without any race records.
      if(!this.raw&&!this.city.through&&last.number>1)this.city.through=last.number-1
      if(next.base!==this.city.base||next.league.heat<this.city.through+1)return
      if(last.status==='scored'&&!develop(this.city,last))return
      value=this.raw=JSON.stringify({...next,city:this.city})
    }
    if(!this.storage||!this.writable)return
    if(get(this.storage,TOUR_KEY)!==this.primary){
      this.writable=false
      return
    }
    this.storage.setItem(key,value)
    if(key===TOUR_KEY){
      this.primary=value
      this.storage.setItem(BACKUP,value)
    }
  }
}

// A second tab can watch its own simulation without writing results or clips.
// The browser releases the lock when the writer exits.
export async function claimLeague(){
  if(!navigator.locks)return false
  return new Promise(resolve=>{
    navigator.locks.request(TOUR_KEY,{ifAvailable:true},lock=>{
      resolve(!!lock)
      if(lock)return new Promise(release=>{
        window.addEventListener('pagehide',release,{once:true})
        window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
      })
    }).catch(()=>resolve(false))
  })
}

// Deterministic, read-only time-lapse uses the same standings and settlement
// logic as races with accelerated, synthetic finish orders.
export function study(){
  const rand=dice(153),league=new League(null),city=settlement(153),frames=[]
  for(let number=1;number<=1200;number++){
    const places=Array.from({length:8},(_,id)=>({id,finish:15+rand()*5})).sort((a,b)=>a.finish-b.finish)
    const {champion}=league.record(places)
    develop(city,{status:'scored',number,places,champion})
    if(champion!==null)frames.push({...city,points:[...city.points],crowns:[...city.crowns],landmarks:[...city.landmarks],ledger:[]})
  }
  return frames
}
