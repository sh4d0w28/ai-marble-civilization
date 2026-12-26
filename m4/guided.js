import * as T from 'three'
import {Heat,DT,RELEASE,RADIUS,LIMIT} from '../m2/motion.js'
import {START,JOIN,deflector} from './courses.js'
import {cup,feeder} from './feeder.js'

// Arc-length tables keep integration in world units. Contacts are solved in
// the tangent plane of the channel, which constrains the vertical coordinate.
const tables=new Map(),N=800
function makeTable(course,side){
  const points=[],total=course.finish-START
  for(let i=0;i<=N;i++){
    const s=START+total*i/N
    const part=course.section(s,side)
    const prev=points.at(-1)
    const distance=prev?prev.center.distanceTo(part.center):0
    const across=course.crystal&&prev?.s<JOIN&&s>=JOIN
    points.push({...part,s,metric:across?1.6:distance*N/total})
  }
  points[0].metric=points[1].metric
  return points
}
function trackFor(c,side){
  const key=c.version+side
  if(!tables.has(key))tables.set(key,makeTable(c,side))
  return tables.get(key)
}
const q=new T.Quaternion()
export class Guided{
  constructor(course,seed,number=1,attempt=0,ids){
    this.course=course
    this.seed=seed
    this.id=[course.version,number,attempt,seed].join('/')
    this.number=number
    this.attempt=attempt
    this.draw=feeder(seed,ids)
    this.ticks=this.rescues=0
    this.voided=this.done=false
    this.events=[]
    this.angles=[]
    this.balls=this.draw.slots.map(({id,slot,rank,at,d,power})=>{
      const side=course.crystal?(rank%2?1:-1):d>0?1:-1
      const rot=new T.Quaternion()
      const entry=course.section(START,side,d*.39)
      return {id,slot,side,at,rot,b:{rotation:()=>rot},s:START-rank*.001,d:d*.39,
        feeding:true,finish:null,checkpoint:0,route:side<0?'left':'right',
        p:cup(course,0,slot,this.draw.offset),out:entry.center.addScaledVector(entry.normal,RADIUS),
        table:trackFor(course,side),v:course.speed*power*.62,w:d*.4,
        pace:course.speed*(.76+.46*(power-1.27)+.045*(rank-3.5)),last:at,best:START}
    })
  }
  get time(){return this.ticks*DT}
  order(){return Heat.prototype.order.call(this)}
  fail(reason){Heat.prototype.fail.call(this,reason)}
  free(){}
  tick(){
    if(this.done)return
    const t=++this.ticks*DT,c=this.course
    this.angles=this.draw.drives.map(d=>d.phase+t*d.speed)
    const active=[]
    for(const ball of this.balls){
      if(ball.finish!==null)continue
      const u=t-ball.at
      if(u<.46){
        ball.p.copy(cup(c,Math.min(t,ball.at),ball.slot,this.draw.offset)).lerp(ball.out,T.MathUtils.smoothstep(u,0,.46))
        continue
      }
      if(ball.feeding){
        ball.feeding=false
        this.events.push({type:'gate',t,id:ball.id})
        ball.s=START
      }
      const piece=ball.table[Math.max(0,Math.min(N,Math.round((ball.s-START)*N/(c.finish-START))))]
      ball.metric=piece.metric
      ball.prev=ball.s
      const gravity=-piece.fwd.y*1.44
      const drive=(ball.pace-ball.v)*1.1
      ball.v+=DT*(gravity+drive-.29*ball.v)
      const wave=c.crystal?1.5:2.9
      ball.w+=DT*(wave*Math.sin(this.angles[1]+ball.s*1.2)-ball.w*2.7-ball.d*.55)
      ball.s+=ball.v*DT/ball.metric
      ball.d+=ball.w*DT
      if(c.crystal&&ball.prev<JOIN&&ball.s>=JOIN)ball.d+=.86*ball.side
      active.push(ball)
    }
    for(let pass=0;pass<3;pass++){
      for(let i=0;i<active.length;i++){
        const a=active[i]
        for(let j=i+1;j<active.length;j++){
          const b=active[j]
          if(c.crystal&&a.side!==b.side&&a.s<JOIN&&b.s<JOIN)continue
          const ds=(a.s-b.s)*(a.metric+b.metric)*.5
          if(Math.abs(ds)>=2*RADIUS)continue
          const dd=a.d-b.d+(c.crystal?.86*((a.s<JOIN?a.side:0)-(b.s<JOIN?b.side:0)):0)
          const dist=Math.hypot(ds,dd)
          if(dist>=2*RADIUS)continue
          const nx=dist?ds/dist:1,ny=dist?dd/dist:0
          const approach=(a.v-b.v)*nx+(a.w-b.w)*ny
          const push=(2*RADIUS-dist)*.5
          a.s+=nx*push/a.metric;b.s-=nx*push/b.metric
          a.d+=ny*push;b.d-=ny*push
          if(approach<0){
            const kick=-.78*approach
            a.v+=kick*nx;b.v-=kick*nx;a.w+=kick*ny;b.w-=kick*ny
            if(approach<-.22)this.events.push({type:'glass',t,id:a.id})
          }
        }
        const edge=c.size(a.s)-RADIUS
        if(Math.abs(a.d)>edge){
          if(Math.abs(a.w)>.28)this.events.push({type:c.crystal?'glass':'wall',id:a.id,t})
          a.d=Math.sign(a.d)*edge
          a.w*=-.41
        }
      }
    }
    for(const a of active){
      const {id,prev}=a
      if(c.crystal&&a.s<JOIN&&prev>=JOIN){a.s=JOIN;a.v=Math.abs(a.v)}
      a.s=Math.max(START,a.s)
      const dd=a.d-deflector(c,t,this.draw.drives[2].phase),ds=(a.s-4.7)*a.metric
      const gap=Math.hypot(ds,dd)
      if(gap<.62){
        const dir=dd>=0?1:-1
        a.d=dir*Math.min(c.size(a.s)-RADIUS, Math.max(-c.size(a.s)+RADIUS,dir*a.d+.62-gap))
        a.w=dir*.95
        a.v*=.86
        if(t-(a.hit??0)>.2)this.events.push({type:'post',t,id})
        a.hit=t
      }
      const pose=c.section(a.s,a.side,a.d)
      a.p.copy(pose.center).addScaledVector(pose.normal,RADIUS)
      a.rot.premultiply(q.setFromAxisAngle(pose.right,a.v*DT/RADIUS))
      a.rot.premultiply(q.setFromAxisAngle(pose.fwd,-a.w*DT/RADIUS)).normalize()
      if(!Number.isFinite(a.s+a.d+a.p.y)||Math.abs(a.d)>c.size(a.s))return this.fail('containment')
      const [line,type]=c.checkpoints[a.checkpoint]
      if(a.s>=line){
        const time=t-DT*(a.s-line)/(a.s-prev)
        a.checkpoint++
        this.events.push({type,t:time,id,d:a.d})
        if(type==='split'&&!c.crystal)a.route=a.d<0?'left':'right'
        if(type==='finish')a.finish=time-RELEASE
      }
      if(a.s>a.best+.12){a.best=a.s;a.last=t}
      if(t-a.last>7.5){
        a.v+=1.2;a.last=t;this.rescues++
        this.events.push({type:'eject',t,id,s:a.s,d:a.d})
      }
    }
    if(this.balls.every(a=>a.finish!==null))this.done=true
    else if(this.ticks>=Math.round((LIMIT+RELEASE)/DT))this.fail('timeout')
  }
}
