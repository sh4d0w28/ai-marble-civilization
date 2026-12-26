import * as T from 'three'
import {box,put,hoop,disk,timber,trough,tower,funnel,selector,shadowMap} from './labyrinth-stage.js'
import {decks,elevator,inlet,outlet,period,liftStart} from './wonder.js'
import {R} from './labyrinth.js'
const tau=2*Math.PI
function wheel(parent,m,x,y,z,r){
  const g=new T.Group()
  parent.add(g)
  g.position.set(x,y,z)
  hoop(g,m.cherry,r*.88,.135)
  hoop(g,m.cream,r*.8,.035,0,.09,0)
  disk(g,m.walnut,r*.27,.29)
  disk(g,m.cream,r*.14,.36)
  for(let i=0;i<4;i++)box(g,m.beech,0,0,0,r*1.65,.14,.15).rotation.y=i*Math.PI/4
  for(let i=0;i<16;i++){
    const a=i*tau/16
    box(g,m.cherry,r*Math.cos(a),0,r*Math.sin(a),.24,.18,.16).rotation.y=-a
  }
  return g
}
function bridge(g,m,line,index){
  const {p}=line[Math.floor(line.length*.56)]
  // Trestles and a row of sleepers span the open space between towers.
  for(const side of [-1,1]){
    box(g,m.walnut,p.x,p.y-.75,p.z+side*.59,3.1,.23,.16)
    box(g,m.cherry,p.x,p.y-.99,p.z+side*.59,2.62,.18,.14).rotation.z=side*.22
  }
  for(let i=-4;i<=4;i++)box(g,m.cherry,p.x+i*.34,p.y-.61,p.z,.21,.18,1.67)
  if(index%2)return
  // Rounded through-cut, aligned with the horizontal channel.
  const wall=new T.Shape()
  wall.moveTo(-.96,-.76);wall.lineTo(.96,-.76);wall.lineTo(.96,.22)
  wall.absarc(0,.22,.96,0,Math.PI);wall.closePath()
  const opening=new T.Path()
  opening.absarc(0,.03,.62,0,tau,true)
  wall.holes.push(opening)
  for(let i=-1;i<=1;i++){
    const arch=new T.ExtrudeGeometry(wall,{depth:.46,curveSegments:18,bevelSize:.039,bevelThickness:.03,bevelSegments:2})
    put(g,arch,i===0?m.cherry:m.beech,p.x+i*.55-.23,p.y,p.z).rotation.y=Math.PI/2
  }
}
function lift(fixed,live,m){
  const [bottom,top]=elevator
  const axis=top.clone().sub(bottom),length=axis.length(),tilt=Math.atan2(axis.y,-axis.z)
  const ramp=new T.Group(),drive=new T.Group()
  fixed.add(ramp);live.add(drive)
  for(const g of [ramp,drive]){g.position.copy(bottom);g.rotation.x=tilt}
  box(ramp,m.walnut,0,-.77,-length/2,1.14,.42,length)
  for(const s of [-1,1]){
    box(ramp,m.cherry,s*.69,-.37,-length/2,.22,.65,length)
    box(ramp,m.maple,s*.69,-.02,-length/2,.24,.11,length)
  }
  for(let i=0;i<=56;i++)box(ramp,m.blocks[i%5],0,-.48,-length*i/56,1.17,.2,.66)
  for(let i=1;i<=6;i++){
    const p=bottom.clone().lerp(top,i/6)
    tower(fixed,m,p.x,p.z,p.y-1.05,1.42,1.4)
  }
  const paddles=Array.from({length:8},()=>box(drive,m.red,0,0,0,1.07,.4,.14))
  const wheels=[wheel(live,m,6.69,18.94,-15.99,1.02),wheel(live,m,6.7,1.25,18.36,1.04)]
  for(const w of wheels)tower(fixed,m,w.position.x,w.position.z,w.position.y-.18,1.12,1.12)
  return t=>{
    const phase=t/(period-liftStart)
    paddles.forEach((o,i)=>{
      const f=(phase+i/8)%1
      o.position.set(0,-.15,-f*length+.39)
      o.scale.y=T.MathUtils.smoothstep(Math.min(f,1-f),0,.012)
    })
    wheels.forEach(w=>w.rotation.y=-phase*length)
  }
}
export function wonderStage(course,fixed,live){
  const m=timber(),map=shadowMap()
  m.contact=new T.MeshBasicMaterial({map,opacity:.75,transparent:true,depthWrite:false})
  for(let i=-11;i<=11;i++)box(fixed,m.desk[(i+12)%4],0,-1.461,i*3.44,44,.42,3.43,.032)
  const gates=[],wheels=[]
  for(const [i,l] of decks.entries()){
    for(const [j,route] of l.routes.entries()){
      const profile=trough(fixed,m,route.line,j?m.beech:m.maple,false,l.bowl,true)
      const span=profile.filter(({p})=>Math.abs(p.z-l.z)<.01)
      bridge(fixed,m,span,i+j)
      let next=span.at(-1).l
      for(const {p,l:distance} of profile){
        if(distance<next||distance>profile.at(-1).l-2.2)continue
        tower(fixed,m,p.x,p.z,p.y-.71)
        next+=4.3
      }
    }
    funnel(fixed,m,l)
    trough(fixed,m,l.link,m.beech,true)
    gates.push(selector(fixed,live,m,l))
    const pos=[[-3.58,1.81],[2.24,1.85],[-3.68,2.12],[2.48,1.84]][i]
    const x=pos[0],z=l.z+pos[1]
    const gear=wheel(live,m,x,l.y-.48,z,.91)
    tower(fixed,m,x,z,l.y-.72,1.06,1.06)
    wheels.push(gear)
  }
  for(const line of [inlet,outlet]){
    const ps=trough(fixed,m,line,m.maple,true)
    for(const i of [.04,.48,.82]){
      const p=ps[Math.floor(i*ps.length)].p
      tower(fixed,m,p.x,p.z,p.y-.73)
    }
  }
  const animate=lift(fixed,live,m)
  const shadows=Array.from({length:8},()=>{
    const o=put(live,new T.PlaneGeometry(1.07,1.07),m.contact)
    o.rotation.x=-Math.PI/2
    return o
  })
  return {
    transfer(a){
      const o=shadows[a.id]
      o.visible=a.speed>0||a.stage===5
      o.position.copy(a.p);o.position.y-=R-.07
      return true
    },
    update({heat}){
      animate(heat.time)
      gates.forEach((g,i)=>g.rotation.y=heat.switches[i]*.94)
      wheels.forEach((g,i)=>g.rotation.y=(i%2?1:-1)*heat.time*tau/(15+i*2))
    }
  }
}
