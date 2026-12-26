import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {workshop} from '../m1/workshop.js'
import {lane,basis,FINISH} from '../m1/track.js'
import {RADIUS,RELEASE,gateSize,gateRotation,gatePosition,armRadius,wheelRadius,spinner,wheels,bumper,bumperRadius,fork} from './motion.js'

const vec=(...v)=>new T.Vector3(...v)
const smooth=T.MathUtils.smoothstep
const TAU=2*Math.PI
const metal=(color,roughness=.3,metalness=.82)=>new T.MeshStandardMaterial({color,roughness,metalness})
const gold=metal(0xf3b358),copper=metal(0xb96731),iron=metal(0x293338),enamel=metal(0x11545a,.32,.44),steel=metal(0xc4c5bb)
const lamp=color=>new T.MeshBasicMaterial({color})
const amber=lamp(new T.Color(4,1.54,.25)),ice=lamp(new T.Color(.12,2.38,1.8)),off=lamp(0x472e18)
function mount(group,obj,x=0,y=0,z=0){
  group.add(obj)
  obj.position.set(x,y,z)
  return obj
}
const group=(parent,...pos)=>mount(parent,new T.Group(),...pos)
const mesh=(parent,geo,mat,...pos)=>mount(parent,new T.Mesh(geo,mat),...pos)
function bar(parent,mat,w,h,d,x,y,z,b=0){
  return mesh(parent,b?new RoundedBoxGeometry(w,h,d,1,b):new T.BoxGeometry(w,h,d),mat,x,y,z)
}
function post(parent,mat,r,h,x,y,z,n=24){
  return mesh(parent,new T.CylinderGeometry(r,r,h,n),mat,x,y,z)
}
function ring(parent,mat,r,t,x,y,z){
  const m=mesh(parent,new T.TorusGeometry(r,t,6,36),mat,x,y,z)
  m.rotation.x=Math.PI/2
  return m
}
function setPose(obj,{pos,rot}){
  obj.position.copy(pos)
  obj.quaternion.copy(rot)
}
function bedFrame(s,d=0){
  const {center,right,normal,fwd}=basis(s,d)
  return {pos:center,rot:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,normal,fwd))}
}

function transmission(fixed,live){
  const drive=[]
  workshop(fixed,(wheel,r,teeth)=>{
    live.add(wheel)
    const {x,y,z}=wheel.position
    const main=teeth===36
    const direction=Math.sign(x)*(main?1:-1)
    const speed=direction*TAU/6.8*36/teeth
    const crank=group(wheel,0,.31,r*.59)
    post(crank,copper,.139,.155,0,0,0)
    post(crank,gold,.11,.065,0,.1,0)
    post(crank,ice,.058,.02,0,.14,0)
    if(!main){
      drive.push(t=>wheel.rotation.y=t*speed)
      return
    }
    // Crank and sliding wrist pin. Solve the triangle for an invariant rod length.
    const reach=r*.59,length=r*1.48,side=Math.sign(x)
    const rod=group(live,x,y+.4,z)
    bar(rod,steel,length,.076,.14,length*.5,0,0,.033)
    bar(rod,iron,length-.45,.02,.065,length*.5,.044,0,.01)
    for(const end of [0,length]){
      post(rod,gold,.156,.1,end,0,0)
      post(rod,iron,.105,.08,end,.07,0,12)
      post(rod,amber,.054,.025,end,.116,0)
    }
    const slider=group(live)
    bar(slider,gold,.48,.23,.45,0,0,0,.046)
    bar(slider,copper,.21,.265,.48,0,0,0,.02)
    for(const offset of [-.21,.21]){
      bar(fixed,steel,2*reach+.66,.084,.083,x+side*length,y+.29,z+offset)
    }
    drive.push(t=>{
      const a=wheel.rotation.y=t*speed, dz=reach*Math.cos(a)
      const dx=side*Math.sqrt(length*length-dz*dz)
      rod.position.set(x+reach*Math.sin(a),y+.415,z+dz)
      rod.rotation.y=Math.atan2(dz,dx)
      slider.position.set(rod.position.x+dx,y+.248,z)
    })
  })
  // Repeating roller chains visible in the service channels at both edges.
  const chain=new T.InstancedMesh(new T.BoxGeometry(.24,.12,.28),gold,112)
  chain.frustumCulled=false
  live.add(chain)
  const matrix=new T.Matrix4()
  return time=>{
    for(const spin of drive)spin(time)
    for(let i=0;i<112;i++){
      const sign=i<56?1:-1
      chain.setMatrixAt(i,matrix.makeTranslation(sign*4.99,-.58,((i%56*.44+sign*time*1.08)%24.64+24.64)%24.64-12.32))
    }
    chain.instanceMatrix.needsUpdate=true
  }
}

function mechanisms(fixed,live){
  const gate=group(live)
  gate.quaternion.copy(gateRotation)
  bar(gate,iron,...gateSize,0,0,0,.024)
  for(const y of [-.41,.41])bar(gate,gold,gateSize[0],.09,.22,0,y,0,.02)
  for(let i=-4;i<=4;i++)bar(gate,gold,.16,.675,.025,i*.354,0,.105).rotation.z=-.38
  const paddles=wheels.map(({pos})=>{
    const wheel=group(live,...pos.toArray())
    post(wheel,copper,.158,.84,0,0,0)
    post(wheel,gold,.163,.06,0,.42,0)
    post(wheel,ice,.09,.035,0,.47,0)
    for(let j=0;j<3;j++){
      const arm=group(wheel)
      arm.rotation.y=j*TAU/3
      bar(arm,gold,wheelRadius+armRadius*2,.46,.188,wheelRadius/2,0,0,armRadius)
      bar(arm,amber,.184,.026,.058,.212,.229,0,.01)
      post(arm,iron,.074,.33,wheelRadius,.233,0)
      post(arm,gold,.081,.04,wheelRadius,.395,0)
    }
    return wheel
  })
  const railLamps=[]
  for(const [i,pose] of fork.entries()){
    const stanchion=group(fixed)
    setPose(stanchion,pose)
    post(stanchion,i%2?copper:gold,.119,1.02,0,0,0)
    if(i%2===0){
      const led=post(live,ice,.087,.03,0,0,0)
      setPose(led,pose)
      led.translateY(.524)
      railLamps.push(led)
    }
  }
  const last=group(live)
  post(last,gold,bumperRadius,1.02,0,0,0)
  for(const level of [-.25,.025,.31])post(last,iron,bumperRadius+.011,.14,0,level,0)
  post(last,amber,.132,.035,0,.53,0)
  const slot=group(fixed)
  setPose(slot,bedFrame(4.72))
  bar(slot,iron,.77,.032,.32,0,.024,0,.015)
  // Powered feed lines on the deck mark the freewheeling conveyors.
  const cleats=new T.InstancedMesh(new T.BoxGeometry(.15,.01,.039),ice,72)
  cleats.frustumCulled=false
  live.add(cleats)
  const mat=new T.Matrix4(),unit=vec(1,1,1)
  const launchers=Array.from({length:8},()=>ring(live,amber,.36,.043,0,0,0))
  const lamps=[]
  for(const side of [-1,1]){
    for(let i=0;i<8;i++){
      const led=post(live,off,.084,.065,0,0,0)
      setPose(led,bedFrame(FINISH-.7+i*.20,side*1.56))
      led.translateY(.055)
      lamps.push(led)
    }
  }
  return state=>{
    const h=state.heat,t=h.time,reset=state.liftTime
    const home=smooth(reset,3,6)
    gate.visible=t<RELEASE+.36||home>0
    gate.position.copy(gatePosition(t)).lerp(gatePosition(0),home)
    paddles.forEach((wheel,i)=>{
      const angle=h.angles[i]??h.draw.drives[i].phase
      const delta=state.next.drives[i].phase-angle
      wheel.quaternion.copy(spinner(i,angle+Math.atan2(Math.sin(delta),Math.cos(delta))*home))
    })
    const a=h.angles[2]??h.draw.drives[2].phase
    const turn=state.next.drives[2].phase-a
    setPose(last,bumper(a+Math.atan2(Math.sin(turn),Math.cos(turn))*home))
    const count=h.balls.filter(b=>b.finish!==null).length
    lamps.forEach((led,i)=>led.material=i%8<count&&!home?amber:off)
    railLamps.forEach((led,i)=>led.material=(i+9-Math.floor(state.age*6)%9)%9<3?ice:off)
    for(let i=0;i<72;i++){
      const s=-10.3+(i%36*.5+state.age*.86)%18
      const p=bedFrame(s,i<36?-1.426:1.426)
      p.pos.y+=.016
      cleats.setMatrixAt(i,mat.compose(p.pos,p.rot,unit))
    }
    cleats.instanceMatrix.needsUpdate=true
    for(const l of launchers)l.visible=false
    for(let i=h.events.length-1;i>=0;i--){
      const e=h.events[i]
      if(t-e.t>1)break
      if(e.type!=='eject')continue
      const jet=launchers[e.id]
      jet.visible=true
      setPose(jet,bedFrame(e.s,e.d))
      jet.translateY(.04+.16*(t-e.t))
      jet.scale.setScalar(.35+(t-e.t)*1.15)
    }
  }
}

// Lift the entire rack, carry it over the deck, then lower the eight magnetic
// cups onto the actual centers of the next draw. The handoff is kinematic.
export function rackPosition(t){
  return vec(5.95, .82+4.24*smooth(t,2.2,4.2),7.96-17.5*smooth(t,4.35,6.56))
}
export function lift(fixed,live){
  const rack=group(live)
  bar(rack,iron,2.57,.29,5.25,0,-.64,0,.08)
  bar(rack,enamel,2.47,.1,5.16,0,-.45,0,.04)
  const forks=[]
  for(const side of [-1,1]){
    bar(rack,gold,.115,.23,5.27,side*1.215,-.49,0,.029)
    for(const z of [-2.53,2.53]){
      post(rack,steel,.104,.64,side*1.21,-.34,z)
      post(rack,amber,.085,.08,side*1.21,0,z)
    }
    bar(fixed,iron,.22,.24,17.6,5.95+side*1.12,4.04,-3.7,.045)
    bar(fixed,gold,.084,.09,17.6,5.95+side*1.12,4.18,-3.7)
    forks.push(bar(live,gold,.166,.12,5.58,5.95+side*1.12,4.19,2.24))
    for(const z of [-12.2,-7,-1,4.92]){
      post(fixed,iron,.14,5.77,5.95+side*1.12,1.1,z)
      post(fixed,copper,.19,.32,5.95+side*1.12,3.8,z)
    }
  }
  for(const z of [5.18,10.73]){
    post(fixed,iron,.234,8.48,7.37,1.45,z)
    post(fixed,gold,.137,8.56,7.15,1.46,z)
    for(let i=0;i<15;i++)post(fixed,copper,.27,.088,7.37,-1.94+.5*i,z)
  }
  const pistons=[-1.75,1.75].map(z=>post(live,steel,.23,1,5.96,0,7.96+z))
  const cups=Array.from({length:8},(_,i)=>{
    const cup=group(rack,i%2?.589:-.589,0,1.87-1.246*Math.floor(i/2))
    post(cup,iron,.56,.118,0,-.337,0)
    ring(cup,gold,.473,.055,0,-.257,0)
    ring(cup,ice,.387,.025,0,-.237,0)
    return cup
  })
  const clamps=cups.map(()=>ring(live,gold,.37,.055,0,0,0))
  const guide=cups.map(()=>post(live,steel,.053,1,0,0,0,10))
  let season
  function update(state){
    season=state
    const time=state.liftTime
    // Reverse the empty carriage after the new grid has taken its load.
    const returning=state.heatNumber>1||state.attempt>0
    const travel=returning&&state.heat.time<6.56&&!state.reset?6.56-state.heat.time:time
    rack.position.copy(rackPosition(travel))
    const extension=smooth(travel,4.11,4.33)-smooth(travel,5.3,5.68)
    for(const f of forks)f.position.z=2.24+extension*5.58
    const h=1.92+4.24*smooth(travel,2.2,4.2)-4.24*smooth(travel,4.9,6.53)
    for(const p of pistons){p.position.y=-1.9+.5*h;p.scale.y=h}
    for(const part of [...clamps,...guide])part.visible=false
  }
  function transfer(b,mesh){
    const state=season,h=state.heat
    if(b.finish===null&&!h.voided)return false
    const t=state.liftTime
    const elapsed=b.finish===null?state.reset:h.time+state.reset-RELEASE-b.finish
    const slot=state.next.ids.indexOf(b.id)
    const cup=cups[slot].position.clone().add(rack.position)
    const target=state.next.slots[slot].pos
    const from=b.p.clone()
    const clamped=smooth(elapsed,0,1.92)
    const onboard=smooth(t,6.53,8.72)
    const pick=clamps[b.id],rod=guide[b.id]
    mesh.position.copy(from).lerp(cup,clamped).lerp(target,onboard)
    mesh.position.y+=Math.sin(Math.PI*clamped)*(2.28+.09*slot)+Math.sin(Math.PI*onboard)*1.1
    mesh.rotateX(clamped*TAU)
    if(clamped<1 || (onboard>0&&onboard<.996)){
      pick.visible=rod.visible=true
      pick.position.copy(mesh.position).y-=.295
      const anchor=cup.clone();anchor.y-=.28
      pick.position.lerp(anchor,smooth(t,8.27,8.69))
      const diff=pick.position.clone().sub(anchor)
      rod.position.lerpVectors(anchor,pick.position,.5)
      rod.scale.y=diff.length()
      rod.quaternion.setFromUnitVectors(vec(0,1,0),diff.normalize())
    }
    return true
  }
  return {update,transfer}
}

export function machine(fixed,live){
  const animate=transmission(fixed,live)
  bar(fixed,iron,60,.6,70,0,-3.66,0)
  for(let i=-6;i<=6;i++){
    bar(fixed,enamel,2.91,3.8,.74,i*3,-.72,-18.9,.11)
    bar(fixed,copper,2.81,.24,.81,i*3,1.09,-18.9,.08)
    bar(fixed,amber,1.88,.062,.84,i*3,.73,-18.9)
    if(i>=0)bar(fixed,iron,1.61,.094,38,8.9+i*1.78,-2.34,0,.035)
  }
  for(let i=0;i<6;i++){
    const pipe=post(fixed,i%2?copper:steel,.164,36,7.94+i*.47,-1.23,0)
    pipe.rotation.x=Math.PI/2
  }
  const terminal=group(fixed)
  setPose(terminal,bedFrame(-24.79))
  bar(terminal,iron,4.04,1.65,.64,0,.23,0,.095)
  for(const h of [.12,.95])bar(terminal,gold,4.12,.1,.71,0,h,0,.024)
  for(let j=-6;j<=6;j++){
    bar(terminal,copper,.133,.69,.11,j*.26,.53,.31,.024)
    post(terminal,j%2?ice:amber,.058,.071,j*.26,1.06,0)
  }
  const run=mechanisms(fixed,live)
  const elevator=lift(fixed,live)
  return {
    update(state){animate(state.age);run(state);elevator.update(state)},
    transfer:elevator.transfer
  }
}
