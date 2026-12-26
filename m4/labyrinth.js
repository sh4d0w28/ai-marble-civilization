import * as T from 'three'

// Dimensions are common to the lathed bowls, the milled channels and the
// motion model. Each point describes the center of a ball resting in a groove.
const V=(x,y,z)=>new T.Vector3(x,y,z)
export const R=.344, mouth=1.63, throat=.46
export const maze={id:'maze',name:'The Long Way',version:'maze-4.3'}
const TAU=Math.PI*2
function rounded(points){
  const line=[points[0]]
  for(let i=1;i<points.length-1;i++){
    const a=points[i-1],b=points[i],c=points[i+1]
    const incoming=a.clone().sub(b),out=c.clone().sub(b)
    const r=Math.min(1.12,incoming.length()*.46,out.length()*.46)
    const p=b.clone().add(incoming.setLength(r)),q=b.clone().add(out.setLength(r))
    const curve=new T.QuadraticBezierCurve3(p,b,q)
    line.push(...curve.getPoints(20))
  }
  return [...line,points.at(-1)]
}
export function rail(pts,y0,y1){
  const nodes=rounded(pts.map(([x,z])=>V(x,0,z)))
  const lengths=[0]
  for(let i=1;i<nodes.length;i++)lengths.push(lengths[i-1]+nodes[i].distanceTo(nodes[i-1]))
  const length=lengths.at(-1)
  nodes.forEach((p,i)=>p.y=T.MathUtils.lerp(y0,y1,lengths[i]/length))
  const line=[]
  for(let i=1;i<nodes.length;i++){
    const count=Math.ceil((lengths[i]-lengths[i-1])/.085)
    for(let j=0;j<count;j++)line.push(nodes[i-1].clone().lerp(nodes[i],j/count))
  }
  return [...line,nodes.at(-1)]
}
// Ledges are staggered so each return run passes underneath the rim above.
export const levels=[
  {x:0,z:-12.1,tx:-.45,paths:[
    [[-5.95,0],[-5.95,6.54],[-3.55,6.54],[-3.55,3.42]],
    [[5.85,0],[5.85,2.17],[3.05,2.17],[3.05,6.68]]
  ]},
  {x:-.45,z:-3.55,tx:.72,paths:[
    [[-5.95,0],[-3.55,3.35],[-5.95,6.68]],
    [[5.96,0],[5.96,6.68],[3.59,6.68],[3.59,3.42]]
  ]},
  {x:.72,z:5,tx:0,paths:[
    [[-3.25,0],[-5.94,2.34],[-5.94,6.68]],
    [[5.96,0],[5.96,2.15],[4.18,2.15],[4.18,5.54],[5.96,5.54],[5.96,7.52],[2.52,7.52],[2.52,3.42]]
  ]}
]
export const heightAt=r=>-.07-.71*(1-(r/mouth)**.72)
for(const [i,l] of levels.entries()){
  l.y=12.9-i*4.4
  l.bowl=V(l.tx,l.y-2.12,l.z+5.05)
  l.routes=l.paths.map((points,j)=>{
    const end=points.at(-1)[1]
    const sign=end<5?-1:1
    const coordinates=[[l.x,l.z],...points.map(([x,z])=>[x,l.z+z]),[l.tx,l.z+end]]
    return {sign,line:rail(coordinates,l.y,l.bowl.y+heightAt(mouth))}
  })
  const a=l.y-3.93
  l.drop=V(l.tx,a,l.bowl.z)
  const finish=i===2?l.bowl.z+2.35:l.z+8.55
  l.link=rail([[l.tx,l.bowl.z],[l.tx,finish]],a,l.y-4.4)
}

// Integrate the rolling-sphere equation along each narrow cut. In a groove
// gravity's component down the tangent accelerates a solid sphere by 5/7 g.
// A fixed arc-length table decouples motion and spin from display refresh.
function build(mask){
  const keys=[],cues=[],switches=[],start=levels[0]
  let t=0,distance=0,speed=1.01
  const q=new T.Quaternion(),axis=new T.Vector3(),rot=new T.Quaternion()
  function push(p,dt,rolling=true,stage=0){
    const last=keys.at(-1)
    if(last){
      const delta=p.clone().sub(last.p)
      if(delta.length()<1e-7&&dt===0)return
      distance+=delta.length()
      if(rolling&&delta.lengthSq()>1e-12){
        axis.set(delta.z,0,-delta.x).normalize()
        q.premultiply(rot.setFromAxisAngle(axis,delta.length()/R)).normalize()
      }
    }
    t+=dt
    keys.push({p,q:q.clone(),t,speed:rolling?speed:0,stage})
  }
  function slide(line,stage){
    for(const p of line){
      const prev=keys.at(-1).p
      const ds=p.distanceTo(prev)
      if(ds<1e-7)continue
      const v=Math.sqrt(Math.max(.01,speed*speed+2*((5/7)*3.5*(prev.y-p.y)-(.024+.084*speed*speed)*ds)))
      const dt=2*ds/(speed+v)
      speed=v
      push(p,dt,true,stage)
    }
  }
  function fall(p,stage){
    const a=keys.at(-1).p,span=Math.sqrt(2*(a.y-p.y)/3.5)
    for(let i=1;i<=32;i++)push(a.clone().lerp(p,(i/32)**2),span/32,false,stage)
    cues.push({t,dv:span*1.3})
  }
  push(V(start.x,start.y+1.22,start.z),0,false)
  fall(V(start.x,start.y,start.z),0)
  for(const [i,l] of levels.entries()){
    const branch=(mask>>i)&1,route=l.routes[branch]
    switches.push({t,branch})
    speed=1.03
    slide(route.line,i)
    const v0=speed
    const turns=1.9+i*.18
    for(let k=1;k<=360;k++){
      const f=k/360,angle=(branch?1:-1)*route.sign*TAU*turns*f+route.sign*Math.PI/2
      const r=mouth*(1-f**1.42)
      const p=l.bowl.clone().add(V(Math.cos(angle)*r,heightAt(r),Math.sin(angle)*r))
      speed=Math.sqrt(v0*v0+.94*(mouth-r))
      push(p,p.distanceTo(keys.at(-1).p)/speed,true,i)
    }
    fall(l.drop,i)
    speed=.86
    slide(l.link,i)
  }
  fall(keys.at(-1).p.clone().add(V(0,-1.12,0)),3)
  return {keys,cues,switches,length:distance,duration:t}
}
export const journeys=Array.from({length:8},(_,i)=>build(i))
export function sample(j,time,a){
  let lo=0,hi=j.keys.length-1
  while(hi-lo>1){
    const mid=(lo+hi)>>1
    if(j.keys[mid].t<=time)lo=mid
    else hi=mid
  }
  const u=j.keys[lo],v=j.keys[hi],f=T.MathUtils.clamp((time-u.t)/(v.t-u.t),0,1)
  a.p.lerpVectors(u.p,v.p,f)
  a.q.slerpQuaternions(u.q,v.q,f)
  a.speed=u.speed
  a.stage=u.stage
}
// One index every 10.6 seconds. A 15-position cam and eight cups allow
// each color to take all eight routes, without two balls sharing a throat.
export const cam=[0,1,3,2,4,5,7,6,7,5,4,2,3,1,0]
export const interval=10.6
export class Labyrinth{
  constructor(seed,sound){
    this.sound=sound
    this.phase=seed%cam.length
    this.time=-1
    this.round=1
    this.fade=0
    const balls=Array.from({length:8},(_,id)=>{
      const q=new T.Quaternion()
      return {id,slot:id,p:V(0,0,0),q,b:{rotation:()=>q},s:0,finish:null}
    })
    this.heat={course:maze,balls,voided:false,switches:[0,0,0]}
    this.advance(0)
  }
  get frame(){return this}
  get angle(){return 'grooves'}
  get speed(){return this.heat.balls.reduce((n,a)=>n+(a.hidden?0:a.speed),0)}
  advance(time){
    const now=time+interval*7
    const prior=this.time
    this.time=time
    this.heat.time=time
    const next=[Infinity,Infinity,Infinity]
    for(const a of this.heat.balls){
      const elapsed=now-a.id*interval,cycle=Math.floor((elapsed+1e-9)/(8*interval))
      const age=Math.max(0,elapsed-cycle*8*interval)
      a.mask=cam[(this.phase+a.id+8*cycle)%cam.length]
      const j=journeys[a.mask]
      a.age=age
      a.hidden=age>=j.duration
      sample(j,age,a)
      if(prior>=0)for(const e of j.cues){
        const t=(a.id+cycle*8-7)*interval+e.t
        if(t>prior&&t<=time)this.sound({kind:'wood',id:a.id,dv:e.dv,t})
      }
      for(const [i,gate] of j.switches.entries()){
        const until=gate.t-age
        if(until< -1.8||until>=next[i])continue
        next[i]=until
        const sign=gate.branch?1:-1
        this.heat.switches[i]=sign*T.MathUtils.smoothstep(until,-1.8,-.9)*(1-T.MathUtils.smoothstep(until,.95,2.25))
      }
    }
    next.forEach((v,i)=>{if(!Number.isFinite(v))this.heat.switches[i]=0})
  }
  free(){}
}
