import * as T from 'three'
import {Season} from '../m2/season.js'
import {DT,RELEASE,drawFor} from '../m2/motion.js'
import {Director} from './director.js'

const KEY='marble-civilization:highlights:v1'
export const LENGTH=5.4, INSERT=.65
const before=.48, after=.22
const kinds={deck:'wood',glass:'glass',landing:'wood',wall:'wood',post:'metal',gate:'gate',rotor:'metal',divider:'metal',finish:'finish',eject:'gate'}
export function highlights(storage){
  try{
    const list=JSON.parse(storage?.getItem(KEY)??'[]')
    return Array.isArray(list)?list.filter(x=>x?.frames?.length&&x?.places?.length===8):[]
  }catch{return []}
}
function save(storage,clip){
  if(!storage)return
  const list=[clip,...highlights(storage).filter(c=>c.id!==clip.id)].slice(0,5)
  while(list.length){
    try{storage.setItem(KEY,JSON.stringify(list));return}catch{list.pop()}
  }
}
class Buffer{
  constructor(){this.frames=[]}
  capture(h){
    const head=h.order()[0]
    if(head.s<4||head.finish!==null&&h.time>RELEASE+head.finish+after+DT)return
    const row=[h.time]
    for(const {p,b,s,d} of h.balls){
      const q=b.rotation()
      row.push(p.x,p.y,p.z,q.x,q.y,q.z,q.w,s,d)
    }
    this.frames.push(row)
    if(this.frames.length>96)this.frames.shift()
  }
  clip(s,r){
    const {id,places,champion}=r
    return {id,places,champion,radius:s.heat.radius,course:s.heat.course?.id,round:s.round,season:s.season,frames:this.frames,drives:s.heat.draw.drives,
      gap:places[1].finish-places[0].finish,age:s.age-s.heat.time,nextSeed:s.next.seed,nextIds:s.next.ids}
  }
}

// A replay owns no Rapier bodies, event queue, storage or scoring functions.
export class Replay{
  constructor(clip){
    this.clip=clip
    this.next=drawFor(clip.nextSeed,clip.nextIds)
    this.balls=clip.places.map(({id,slot,route})=>{
      const q=new T.Quaternion()
      return {id,slot,route,p:new T.Vector3(),q,b:{rotation:()=>q}}
    })
  }
  sample(elapsed){
    const clip=this.clip, frames=clip.frames
    const at=before*6
    const frozen=elapsed>=at&&elapsed<at+1.2
    const offset=frozen?0:(elapsed-at-(elapsed>=at?1.2:0))/6
    const time=T.MathUtils.clamp(RELEASE+clip.places[0].finish+offset,frames[0][0],frames.at(-1)[0])
    const index=Math.min(frames.length-2,Math.max(0,Math.floor((time-frames[0][0])/DT)))
    const a=frames[index],b=frames[index+1],f=T.MathUtils.clamp((time-a[0])/DT,0,1)
    for(const [i,ball] of this.balls.entries()){
      const j=1+ball.slot*9
      ball.p.fromArray(a,j).lerp(new T.Vector3().fromArray(b,j),f)
      ball.q.fromArray(a,j+3).slerp(new T.Quaternion().fromArray(b,j+3),f)
      ball.s=a[j+7]+f*(b[j+7]-a[j+7])
      ball.d=a[j+8]+f*(b[j+8]-a[j+8])
      const finish=clip.places[i].finish
      ball.finish=time>=RELEASE+finish?finish:null
    }
    const heat={time,balls:this.balls,order:()=>this.balls,events:[],draw:{drives:clip.drives},
      angles:clip.drives.map(d=>d.phase+time*d.speed)}
    return {heat,age:clip.age+time,round:clip.round,season:clip.season,reset:0,liftTime:0,next:this.next,replay:clip,elapsed,frozen}
  }
}


export class Broadcast{
  constructor({seed,storage,mode,tour,makeDirector,report=()=>{},sound=()=>{}}){
    this.state=new Season({seed,storage,tour})
    this.makeDirector=makeDirector
    this.storage=storage
    this.mode=mode
    this.report=report
    this.sound=sound
    this.ticks=0
    this.begin()
  }
  begin(){
    this.buffer=new Buffer()
    this.replay=null
    this.elapsed=0
    this.cursor=0
    this.director=this.makeDirector?.(this.state.heat.course,this.mode)??new Director(this.mode)
    this.league=this.state.league.standings()
    this.start=this.time
    this.lastSound=new Map()
  }
  get time(){return this.ticks*DT}
  get showing(){return this.elapsed>0&&this.elapsed<Math.round(LENGTH/DT)}
  get frame(){
    if(this.showing)return this.replay.sample(this.elapsed*DT)
    this.state.table=this.league
    return this.state
  }
  get angle(){return this.showing?'photo':this.director.view(this.state)}
  advance(t){
    const s=this.state
    const target=Math.floor(t/DT+1e-6)
    while(this.ticks<target){
      this.ticks++
      if(this.replay&&s.reset>=INSERT&&this.elapsed<Math.round(LENGTH/DT)){
        this.elapsed++
        continue
      }
      const old=s.heat,done=old.done,previous=s.liftTime
      s.advance(s.age+DT)
      if(old!==s.heat){this.begin();continue}
      if(done){
        for(const at of [2.2,4.2,6.56,8.7])if(previous<at&&s.liftTime>=at)this.sound({t:this.time,kind:'gate',id:0})
        continue
      }
      this.director.tick(old)
      this.buffer.capture(old)
      while(this.cursor<old.events.length){
        const e=old.events[this.cursor++],kind=kinds[e.type]
        if(!kind)continue
        const key=e.other==null?kind+e.id:kind+Math.min(e.id,e.other)+'/'+Math.max(e.id,e.other)
        if(kind!=='finish'&&e.t-(this.lastSound.get(key)??-1)<.085)continue
        this.lastSound.set(key,e.t)
        this.sound({t:this.start+e.t,id:e.id,kind,dv:e.dv})
      }
      if(!old.done)continue
      const record=s.log.at(-1)
      const meta={...record,start:this.start,end:this.time,replayStart:null}
      if(!old.voided){
        const clip=this.buffer.clip(s,record)
        meta.gap=clip.gap
        if(clip.gap<.1){
          this.replay=new Replay(clip)
          meta.replayStart=this.time+INSERT
        }
        if(this.replay||record.champion!==null)save(this.storage,clip)
      }
      this.report(meta)
    }
  }
  free(){this.state.free()}
}
