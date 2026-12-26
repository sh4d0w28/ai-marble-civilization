import {DT} from '../m2/motion.js'
import {garden,tempo} from './wood.js'

// No score writes, replay cuts or podium. Hold the ripples, then dissolve
// from the empty channel into the next fully loaded wheel.
export class Garden{
  constructor(seed,offset,sound){
    this.seed=seed
    this.model=garden(offset)
    this.sound=sound
    this.ticks=this.round=0
    this.begin()
  }
  begin(){
    this.heat?.free()
    this.round++
    const seed=(this.seed+Math.imul(this.round-1,0x9e3779b9))>>>0
    this.heat=this.model.heat(this.model.spec(seed,this.round,0,this.seed))
    this.rest=this.cursor=0
  }
  get time(){return this.ticks*DT/tempo}
  get frame(){return this}
  get angle(){return 'garden'}
  get fade(){return this.round===1?0:1-Math.min(1,this.heat.time/1.22)}
  get speed(){
    let sum=0
    for(const a of this.heat.balls)if(!a.feeding&&a.finish===null){
      const v=a.b.linvel()
      sum+=Math.hypot(v.x,v.y,v.z)
    }
    return sum
  }
  advance(seconds){
    const end=Math.floor(seconds*tempo/DT+1e-6)
    while(this.ticks<end){
      this.ticks++
      const h=this.heat
      if(h.done){
        this.rest+=DT
        if(this.rest>=2.36)this.begin()
        continue
      }
      h.tick()
      while(this.cursor<h.events.length){
        const {id,dv,type}=h.events[this.cursor++]
        if(type==='glass'||type==='wall'||type==='deck'){
          this.sound({kind:type==='glass'?'glass':'wood',id,dv,t:this.time})
        }
      }
    }
  }
  free(){this.heat.free()}
}
