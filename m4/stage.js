import * as T from 'three'
import {machine,lift} from '../m2/machine.js'
import {pinPosition} from './rigid.js'
import {crystalPin} from './tuning.js'
import {foundry,guardVertices,guardIndices} from './foundry.js'
import {START,JOIN,TAU,deflector} from './courses.js'
import {DRUM,ARC,rotation,dice,cup} from './feeder.js'
import {canvasMap} from '../m1/studio.js'
import {lane,WIDTH} from '../m1/track.js'

const vec=(...v)=>new T.Vector3(...v)
const metal=(color,m=.78,r=.26,opts={})=>new T.MeshStandardMaterial({color,metalness:m,roughness:r,side:T.DoubleSide,...opts})
const lamp=(color,power=1)=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power),side:T.DoubleSide})
const brass=metal(0xf3b15b),steel=metal(0xc6ebff),dark=metal(0x102139,.48),ice=lamp(0x8afcff,2),warm=lamp(0xffb653,3)
const pane=metal(0x91edff,.42,.14,{opacity:.29,transparent:true,depthWrite:false})
function put(parent,obj,x=0,y=0,z=0){
  obj.position.set(x,y,z)
  parent.add(obj)
  return obj
}
const group=(parent,...p)=>put(parent,new T.Group(),...p)
function mesh(parent,geo,mat,...pos){
  const m=put(parent,new T.Mesh(geo,mat),...pos)
  m.receiveShadow=!mat.transparent
  m.castShadow=!mat.transparent&&!mat.isMeshBasicMaterial
  return m
}
function ring(o,m,r,w,...p){
  const b=mesh(o,new T.TorusGeometry(r,w,8,96),m,...p)
  b.rotation.x=Math.PI/2
  return b
}
const disk=(o,m,r,h,...p)=>mesh(o,new T.CylinderGeometry(r,r,h,64),m,...p)
function repeated(o,geo,material,n,set){
  const b=new T.InstancedMesh(geo,material,n)
  const obj=new T.Object3D()
  for(let i=0;i<n;i++){
    set(obj,i)
    obj.updateMatrix()
    b.setMatrixAt(i,obj.matrix)
  }
  b.frustumCulled=false
  o.add(b)
  return b
}
function ticks(o,r,y,n,mat){
  return repeated(o,new T.BoxGeometry(.027,.036,.12),mat,n,(obj,i)=>{
    const a=i*TAU/n
    obj.position.set(r*Math.sin(a),y,r*Math.cos(a))
    obj.rotation.y=a
    obj.scale.setScalar(i%6?1:1.9)
  })
}
function drum(c,live){
  const base=group(live,...c.hub),rotor=group(base)
  const trim=c.crystal?steel:brass,led=c.crystal?ice:warm
  disk(rotor,dark,1.11,.26,0,-.52,0)
  disk(rotor,trim,.86,.1,0,-.35,0)
  ring(rotor,led,.7,.026,0,-.28,0)
  disk(rotor,dark,.62,.1,0,-.29,0)
  ticks(rotor,.49,-.221,36,trim)
  mesh(rotor,new T.OctahedronGeometry(.28),trim,0,-.06,0)
  ring(rotor,trim,2.15,.064,0,-.42,0)
  ring(rotor,led,2.15,.025,0,-.33,0)
  for(let i=0;i<8;i++){
    const arm=group(rotor)
    arm.rotation.y=i*ARC
    mesh(arm,new T.BoxGeometry(.175,.1,1.32),trim,0,-.54,1.25)
    ring(arm,trim,.461,.063,0,-.255,DRUM)
    ring(arm,led,.39,.022,0,-.235,DRUM)
    disk(arm,dark,.49,.14,0,-.45,DRUM)
  }
  for(const x of [-.62,.62])disk(base,led,.074,.24,x,-.2,DRUM)
  return state=>{
    const t=state.heat.time
    base.visible=t<7.3||state.liftTime>5.65
    rotor.rotation.y=state.liftTime>5.65?0:rotation(t,state.heat.draw.offset??0)
    base.position.y=c.hub[1]+4*(T.MathUtils.smoothstep(t,7.09,7.3)-T.MathUtils.smoothstep(state.liftTime,5.65,6.45))
  }
}

function ribbon(o,mat,n,point){
  const data=[],idx=[],uv=[]
  for(let i=0;i<=n;i++){
    for(let j=0;j<2;j++){
      data.push(...point(i/n,j).toArray())
      uv.push(j,i/n)
    }
    if(i<n){const k=i*2;idx.push(k,k+1,k+2,k+2,k+1,k+3)}
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(data,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return mesh(o,geo,mat)
}
function rail(o,mat,w,n,fn){
  const path=new T.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>fn(i/n)))
  return mesh(o,new T.TubeGeometry(path,n,w,7,false),mat)
}
function surface(c,side,s,d,h){
  const p=c.section(s,side,d)
  return p.center.addScaledVector(p.normal,h)
}
function track(c,fixed,live){
  const trim=c.crystal?steel:brass
  const edge=c.crystal?ice:lamp(0x94b8ff,2.7)
  const deck=c.crystal?metal(0x8bd9f5,.33,.14,{transparent:true,opacity:.34,depthWrite:false}):metal(0x30355c,.4,.34)
  const runs=c.crystal?[[-1,START,JOIN-.0001],[1,START,JOIN-.0001],[0,JOIN,c.finish+1.8]]:[[0,START,c.finish+1.8]]
  for(const [side,a,b] of runs){
    const loc=(u,d,h)=>surface(c,side,a+(b-a)*u,d*c.size(a+(b-a)*u),h)
    const n=Math.ceil((b-a)*22)
    ribbon(fixed,deck,n,(u,j)=>loc(u,j?1:-1,0))
    for(const sign of [-1,1]){
      ribbon(fixed,c.crystal?pane:dark,n,(u,j)=>loc(u,sign,j?.59:-.23))
      rail(fixed,trim,.052,n,u=>loc(u,sign,.59))
      rail(fixed,trim,.06,n,u=>loc(u,sign,-.17))
      rail(fixed,edge,.026,n,u=>loc(u,sign,.016))
      rail(fixed,c.crystal?steel:brass,.016,n,u=>loc(u,sign*.83,.008))
      repeated(fixed,new T.CylinderGeometry(.035,.042,.82,8),trim,Math.ceil(n/14),(o,i)=>{
        o.position.copy(loc(i/Math.ceil(n/14),sign,.18))
      })
    }
    const marks=Math.ceil(n/3)
    repeated(fixed,new T.BoxGeometry(.014,.02,.092),edge,marks*2,(o,i)=>{
      const u=Math.floor(i/2)/marks
      o.position.copy(loc(u,i%2?.91:-.91,.012))
      o.quaternion.setFromUnitVectors(vec(0,0,1),c.section(a+u*(b-a),side).fwd)
      o.scale.z=i%10<2?1.55:.72
    })
  }
  // Direction inlays set flush with the final runout.
  for(const s of [2.1,3.3,5.87,7.05]){
    for(const sign of [-1,1])for(const offset of [0,.119]){
      ribbon(fixed,trim,8,(u,j)=>surface(c,0,s+.21*(1-u)+j*.05+offset,sign*u*.39,.013))
    }
  }
  const markers=repeated(live,new T.SphereGeometry(.049,6,5),c.crystal?ice:warm,40,()=>{})
  const stamp=new T.Matrix4()
  const flag=canvasMap(512,128,(ctx,w,h)=>{
    for(let i=0;i<16;i++)for(let j=0;j<4;j++){
      ctx.fillStyle=(i+j)%2?'#fffbed':'#101328'
      ctx.fillRect(i*w/16,j*h/4,w/16,h/4)
    }
  })
  ribbon(fixed,new T.MeshBasicMaterial({map:flag,side:T.DoubleSide}),16,(u,j)=>surface(c,0,c.finish+(u-.5)*.52,j?1.64:-1.64,.022))
  const pins=c.crystal?[-1,1].map(side=>{
    const head=group(live)
    const {radius,halfHeight,s}=crystalPin
    disk(head,brass,radius,halfHeight*2)
    disk(head,warm,radius*.83,.016,0,halfHeight,0)
    ring(head,steel,radius,.012,0,halfHeight-.08,0)
    head.quaternion.setFromUnitVectors(vec(0,1,0),c.section(s,side).normal)
    return {head,side}
  }):[]
  const bump=group(live)
  disk(bump,trim,.164,.98)
  ring(bump,edge,.166,.031,0,.33,0)
  ring(bump,edge,.166,.031,0,-.22,0)
  disk(bump,warm,.122,.02,0,.5,0)
  const lights=Array.from({length:8},(_,i)=>{
    const at=surface(c,0,c.finish-.7+.2*i,-1.72,.7)
    return disk(live,dark,.075,.09,...at.toArray())
  })
  return state=>{
    const h=state.heat
    for(const {head,side} of pins){
      head.visible=h.pins?.length>0
      if(head.visible)head.position.copy(pinPosition(c,crystalPin,side,h.time))
    }
    const d=deflector(c,h.time,h.draw.drives[2].phase)
    const {center,normal}=c.section(4.7,0,d)
    bump.position.copy(center).addScaledVector(normal,.47)
    bump.quaternion.setFromUnitVectors(vec(0,1,0),normal)
    for(let i=0;i<40;i++){
      const s=START+((Math.floor(i/2)+state.age*1.17)%20)/20*(c.finish-START)
      const sign=i%2?1:-1
      const p=surface(c,sign,s,sign*c.size(s),.65)
      markers.setMatrixAt(i,stamp.makeTranslation(...p.toArray()))
    }
    markers.instanceMatrix.needsUpdate=true
    const count=h.balls.filter(b=>b.finish!==null).length
    lights.forEach((m,i)=>m.material=i<count?edge:dark)
  }
}

function palace(fixed,live){
  const rand=dice(439)
  const gems=[metal(0x7af6ff,.47,.18,{flatShading:true}),metal(0x7e9ef7,.49,.14,{flatShading:true}),metal(0xc494fa,.48,.23,{flatShading:true})]
  const floor=metal(0x0c2844,.53,.37)
  disk(fixed,floor,37,.7,0,-3.2,0)
  for(let i=0;i<12;i++){
    ring(fixed,i%4?steel:ice,1+i*1.14,.024,0,-2.82,-3)
  }
  for(let j=0;j<16;j++){
    const a=TAU*j/16
    if(Math.cos(a)>.5)continue
    const wall=group(fixed,11.8*Math.sin(a),0,-3+11.8*Math.cos(a))
    wall.rotation.y=a
    mesh(wall,new T.BoxGeometry(4.6,5.4,.26),metal(0x154463,.39),0,0,0)
    for(const s of [-1,1]){
      mesh(wall,new T.BoxGeometry(.05,6,.16),ice,1.94*s,0,0)
      mesh(wall,new T.OctahedronGeometry(.93),gems[j%3],.88*s,1,0).scale.set(.75,3,1)
    }
  }
  const moving=[]
  for(const side of [-1,1]){
    const x=side*2.94
    const column=group(fixed,x,0,-3)
    disk(column,steel,.74,.4,0,-2.55,0)
    disk(column,gems[0],.31,7.86,0,1.34,0)
    for(let i=0;i<9;i++)ring(column,i%3?steel:ice,.37,.036,0,-2.21+i*.83,0)
    const dial=group(live,x,-2.38,-3)
    ring(dial,steel,2.66,.083)
    ring(dial,ice,2.43,.038)
    ticks(dial,2.56,.091,72,steel)
    for(let i=0;i<8;i++){
      const a=i*TAU/8
      mesh(dial,new T.OctahedronGeometry(.145),gems[i%3],2.43*Math.cos(a),.13,2.43*Math.sin(a))
    }
    moving.push(t=>dial.rotation.y=side*t*.41)
    const jewel=group(live,x,5.8,-3)
    const gem=mesh(jewel,new T.OctahedronGeometry(.59,0),gems[side>0?0:2])
    gem.scale.y=2.69
    for(const a of [-.7,.7])ring(jewel,steel,.72,.027).rotation.x+=a
    moving.push(t=>{jewel.rotation.y=side*t*.76;jewel.position.y=5.8+.16*Math.sin(t*1.5)})
    for(let i=0;i<12;i++){
      if(side===1&&i>=8)continue
      const z=-11+1.87*i
      const tower=group(fixed,side*(6.3+rand()*.94),-2.7,z)
      const height=3.3+rand()*5
      mesh(tower,new T.CylinderGeometry(.33,.54,height,6),gems[i%3],0,height/2,0)
      mesh(tower,new T.ConeGeometry(.33,1.55,6),gems[(i+1)%3],0,height+.77,0)
      ring(tower,ice,.35,.034,0,height,0)
      ring(tower,steel,.41,.05,0,height-.16,0)
    }
    for(let k=0;k<4;k++){
      if(side===1&&k>=1)continue
      const arch=group(fixed,side*(3.7+k*.65),0,4+k*1.3)
      disk(arch,steel,.16,5.4,0,-.29,0)
      mesh(arch,new T.OctahedronGeometry(.45),gems[k%3],0,2.6,0).scale.y=2.3
      ring(arch,ice,.52,.037,0,2.6,0)
    }
  }
  const snow=repeated(live,new T.OctahedronGeometry(.024),ice,480,(o,i)=>{
    o.position.set(rand()*20-10,rand()*9-2,rand()*22-11)
    o.scale.setScalar(.42+rand()*.9)
  })
  return t=>{snow.rotation.y=.035*t;snow.position.y=Math.sin(t*.48)*.36;for(const f of moving)f(t)}
}

function orrery(fixed,live){
  const rand=dice(149)
  disk(fixed,metal(0x090b23,.4,.56),35,.5,0,-3,0)
  repeated(fixed,new T.SphereGeometry(.024,5,4),lamp(0xffefce,3),1250,(o,i)=>{
    o.position.set(rand()*32-16,-2.7+rand()*1.22,rand()*31-16)
    o.scale.setScalar(rand()*1.6+.24)
  })
  const sky=canvasMap(1024,1024,(ctx,w,h)=>{
    ctx.fillStyle='#03071b';ctx.fillRect(0,0,w,h)
    for(let i=0;i<370;i++){
      const x=rand()*w,y=rand()*h,r=rand()*95+16
      const cloud=ctx.createRadialGradient(x,y,0,x,y,r)
      cloud.addColorStop(0,i%2?'#722aa432':'#2371be30');cloud.addColorStop(1,'#13255700')
      ctx.fillStyle=cloud;ctx.fillRect(x-r,y-r,r*2,r*2)
    }
    for(let i=0;i<5600;i++){ctx.fillStyle=i%3?'#f0dabb':'#8baaf0';ctx.fillRect(rand()*w,rand()*h,rand()*1.9,rand()*1.9)}
  })
  const space=mesh(fixed,new T.PlaneGeometry(41,41),new T.MeshBasicMaterial({map:sky}),0,-2.71,-1.6)
  space.rotation.x=-Math.PI/2
  const core=group(live,0,4.69,-2)
  const sun=canvasMap(512,256,(ctx,w,h)=>{
    ctx.fillStyle='#ff8133';ctx.fillRect(0,0,w,h)
    for(let i=0;i<13000;i++){
      ctx.fillStyle=i%3?'#ffdc6a44':'#ba35085a'
      ctx.beginPath();ctx.ellipse(rand()*w,rand()*h,rand()*13,rand()*5,rand(),0,TAU);ctx.fill()
    }
  })
  mesh(core,new T.SphereGeometry(1.16,64,40),new T.MeshBasicMaterial({map:sun,color:new T.Color(2.35,1.85,1)}))
  disk(fixed,brass,.25,7,0,.45,-2)
  const lampSun=new T.PointLight(0xff802e,55,13)
  lampSun.position.set(0,5,-2)
  fixed.add(lampSun)
  const parts=[]
  for(let i=0;i<3;i++){
    const obj=group(core)
    obj.rotation.z=.52+i*1.08
    const orbit=group(obj)
    const r=1.34+.14*i
    ring(orbit,i===1?warm:brass,r,.035)
    mesh(orbit,new T.SphereGeometry(.12,16,10),i?steel:warm,r,0,0)
    parts.push(t=>orbit.rotation.y=t*(.54+i*.29))
  }
  for(const [i,r] of [3.5,6.72,7.46,8.81,10.2].entries()){
    const wheel=group(live,0,-1.85-i*.11,-2)
    ring(wheel,brass,r,.072)
    ring(wheel,i%2?warm:steel,r+.29,.024)
    ticks(wheel,r+.14,.062,180,brass)
    const planet=group(wheel,r,0,0)
    mesh(planet,new T.SphereGeometry(.46+i*.05,32,24),metal([0xb27439,0x4886da,0xcc7e4f,0x5b92a2,0x8a64ba][i],.22,.38))
    ring(planet,brass,.82,.032).rotation.z=.35
    parts.push(t=>wheel.rotation.y=i*1.27+t*(i%2?-1:1)*(.36-.045*i))
  }
  for(let i=1;i<=13;i++)ring(fixed,i%2?dark:brass,i,.023,0,-2.7,-2)
  return t=>{core.rotation.y=t*.18;for(const fn of parts)fn(t)}
}

export function stage(c,fixed,live){
  const spin=drum(c,live)
  let run
  if(c===foundry){
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(guardVertices,3))
    geom.setIndex(guardIndices);geom.computeVertexNormals()
    mesh(fixed,geom,pane)
    rail(fixed,brass,.043,96,u=>lane(-9.9+u*4.8,WIDTH,1.63))
    run=machine(fixed,live)
  }else{
    const move=track(c,fixed,live)
    const animate=c.crystal?palace(fixed,live):orrery(fixed,live)
    const elevator=lift(fixed,live)
    run={transfer:elevator.transfer,update(state){move(state);animate(state.age);elevator.update(state)}}
  }
  const targets=Array.from({length:8},(_,i)=>({pos:cup(c,0,i,0)}))
  return {transfer:run.transfer,update(state){
    spin(state)
    run.update({...state,age:state.age,liftTime:state.liftTime,next:{...state.next,slots:targets}})
  }}
}
