import * as T from 'three'
import {canvasMap} from '../m1/studio.js'
import {dice,DRUM,rotation} from './feeder.js'
import {START,JOIN,TAU} from './courses.js'
import {RELEASE} from '../m2/motion.js'

const V=(x,y,z)=>new T.Vector3(x,y,z)
const up=V(0,1,0)
const mat=(color,props)=>new T.MeshStandardMaterial({color,roughness:.69,side:T.DoubleSide,...props})
function put(parent,g,m,x=0,y=0,z=0){
  const ob=new T.Mesh(g,m)
  ob.position.set(x,y,z)
  ob.castShadow=ob.receiveShadow=true
  parent.add(ob)
  return ob
}
const disk=(p,m,r,h,...a)=>put(p,new T.CylinderGeometry(r,r,h,80),m,...a)
function circle(p,m,r,w,...a){
  const o=put(p,new T.TorusGeometry(r,w,10,100),m,...a)
  o.rotation.x=Math.PI/2
  return o
}
const block=(p,m,x,y,z,w,h,d)=>put(p,new T.BoxGeometry(w,h,d),m,x,y,z)
function ellipsoid(p,m,x,y,z,w,h,d){
  const o=put(p,new T.SphereGeometry(1,24,16),m,x,y,z)
  o.scale.set(w,h,d)
  return o
}
function texture(w,h,paint){
  return canvasMap(w,h,(ctx)=>{
    const pixels=ctx.createImageData(w,h),data=pixels.data
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const v=paint(i/w,j/h),k=(j*w+i)*4
      data[k]=data[k+1]=data[k+2]=v
      data[k+3]=255
    }
    ctx.putImageData(pixels,0,0)
  })
}
function surfaceMaterials(c,rand){
  // The longitudinal UV coordinate follows each laminated strip around the turn.
  const fibers=texture(1024,512,(u,v)=>{
    const x=u*TAU
    const a=v*TAU+.038*Math.sin(x+v*11)+.014*Math.sin(2*x-v*15)+.009*Math.sin(4*x+v*18)
    const band=25*a+3.8*Math.sin(a*2)+1.4*Math.sin(5*a-x)
    const pore=(.5+.5*Math.sin(4.9*band+3*Math.sin(3*a)))**7
    return 214+12*Math.sin(band)+7*Math.cos(6*a)+6*Math.sin(202*a)-26*pore+(rand()-.5)*16
  })
  const timber=(color,roughness=.49)=>mat(color,{map:fibers,bumpMap:fibers,bumpScale:.016,roughness})
  return {deck:timber(c.crystal?0xffda99:0xfbc785),trim:timber(0xffdc9f),rim:timber(c.crystal?0xbb623b:0x9d4d2c),
    dark:timber(0x502719),mid:timber(0x85432a),ink:mat(0x271811),water:mat(0x266a63,{roughness:.23})}
}
function carve(c,fixed,m){
  const runs=c.crystal?[[-1,START,JOIN-.0001],[1,START,JOIN-.0001],[0,JOIN,c.finish+.15]]:[[0,START,c.finish+.15]]
  for(const [side,a,b] of runs){
    const n=Math.ceil(22*(b-a))
    const sections=Array.from({length:n+1},(_,i)=>{
      const s=a+(b-a)*i/n
      return {...c.section(s,side),s,r:c.size(s)}
    })
    function strip(material,profile){
      const verts=[],uv=[],index=[],colors=[]
      const stride=profile.length
      sections.forEach(({s,center,normal,right,r},i)=>{
        profile.forEach(([sign,delta,y,v,shade=1],j)=>{
          verts.push(...center.clone().addScaledVector(right,sign*r+delta).addScaledVector(normal,y).toArray())
          uv.push((s-START)/8,v)
          colors.push(shade,shade,shade)
          const k=i*stride+j
          if(i<n&&j<stride-1)index.push(k,k+stride,k+1,k+1,k+stride,k+stride+1)
        })
      })
      const geom=new T.BufferGeometry()
      for(const [key,arr,dim] of [['position',verts,3],['uv',uv,2],['color',colors,3]])geom.setAttribute(key,new T.Float32BufferAttribute(arr,dim))
      geom.setIndex(index)
      geom.computeVertexNormals()
      const finish=material.clone()
      finish.vertexColors=true
      put(fixed,geom,finish)
    }
    strip(m.deck,[[-1,0,0,0,.33],[-1,.085,0,.03,.71],[-1,.32,0,.12],[1,-.32,0,.88],[1,-.085,0,.97,.71],[1,0,0,1,.33]])
    for(const k of [-1,1]){
      const section=(pts)=>pts.map(([x,y,v,l])=>[k,k*x,y,v,l])
      strip(m.mid,section([[0,-.28,0,.32],[0,.54,.28,.82],[.034,.58,.3],[.19,.58,.38],[.224,.54,.41],[.224,-.22,.75,.73],[.18,-.3,.78,.48]]))
      strip(m.rim,section([[0,.53,.01],[.03,.595,.03],[.19,.595,.11],[.225,.53,.13]]))
      strip(m.trim,section([[.044,.598,0],[.069,.598,.009]]))
      strip(m.dark,section([[-.22,.006,0],[-.196,.006,.01]]))
      strip(m.trim,section([[-.175,.006,0],[-.152,.006,.01]]))
    }
    for(let i=6;i<n;i+=52){
      const v=sections[i]
      const foot=block(fixed,m.dark,v.center.x,v.center.y-.31,v.center.z,2*v.r+.66,.28,.29)
      foot.quaternion.setFromUnitVectors(V(1,0,0),v.right)
      for(const k of [-1,1]){
        const pt=v.center.clone().addScaledVector(v.right,(v.r+.05)*k)
        disk(fixed,m.mid,.132,(pt.y+1.85),pt.x,(pt.y-2.55)*.5,pt.z)
        disk(fixed,m.dark,.225,.14,pt.x,-2.09,pt.z)
      }
    }
  }
}
function gardenFloor(c,fixed,m,rand){
  const sand=texture(1024,2048,(u,v)=>{
    const x=20*(u-.5),z=36*(v-.5)-2
    const w=c.crystal?Math.hypot(x*.98,z+5):Math.hypot(x-4,z-1)
    const line=TAU*(3.75*w+.15*Math.sin(.85*x+.41*z))
    const ridge=Math.cos(line)-.21*Math.sin(line*2)
    const light=1-.22*Math.max(0,Math.sin(z*.6+x*.78)*Math.cos(x*.54-z*.66))
    return light*(196+18*ridge+32*(rand()-.5))
  })
  const bed=put(fixed,new T.PlaneGeometry(20,36),mat(c.crystal?0xc9a477:0xc6b490,{map:sand,bumpMap:sand,bumpScale:.034}),0,-2.2,-2)
  bed.rotation.x=-Math.PI/2
  const stones=[0x7c7366,0x49585a,0xb6a991,0x6e7a74].map(col=>mat(col,{map:sand,bumpMap:sand,bumpScale:.04}))
  const greens=[0x458045,0x93b844,0x73972f,0x28614c,0x8eb95b].map(col=>mat(col,{map:sand,bumpMap:sand,bumpScale:.038}))
  const petal=mat(0xfff7da),heart=mat(0xe8ab41)
  function flower(x,y,z,r){
    for(let j=0;j<5;j++){
      const a=j*TAU/5
      const p=ellipsoid(fixed,petal,x+Math.sin(a)*r*.47,y,z+Math.cos(a)*r*.47,.37*r,.15*r,.54*r)
      p.rotation.y=a
    }
    ellipsoid(fixed,heart,x,y+.076,z,.23*r,.14*r,.23*r)
  }
  const autumn=[0xc73711,0xe7651e,0xb1260c,0xffac36].map(col=>mat(col))
  const maple=new T.Shape()
  maple.moveTo(0,-.5)
  for(const k of [-1,1]){
    const pts=[[.04,-.5],[.03,-.14],[.67,-.26],[.51,-.06],[1,.28],[.68,.25],[.79,.56],[.33,.37],[.48,.97],[.18,.72],[0,1.3]]
    for(const [x,y] of k===1?pts.reverse():pts)maple.lineTo(x*k,y)
  }
  const leaf=new T.ShapeGeometry(maple)
  function scatter(x,y,z,r){
    const o=put(fixed,leaf,autumn[Math.floor(rand()*4)],x,y,z)
    o.scale.setScalar(r)
    o.rotation.set(-Math.PI/2,.14*rand(),TAU*rand())
  }
  function island(x,z,r,variant=0){
    const y=-2.16
    for(let i=0;i<16;i++){
      const a=i*2.39,dist=Math.sqrt(i/16)*r,rr=r*(.19+.21*rand())
      ellipsoid(fixed,greens[i%4],x+dist*Math.cos(a),y,z+dist*Math.sin(a),rr*1.4,rr*.64,rr)
    }
    for(let i=0;i<(variant===1?2:5);i++){
      const a=i*2.39+variant,dist=r*i*.16,rr=r*(.5-.05*i)
      const o=ellipsoid(fixed,stones[i%4],x+dist*Math.sin(a),y+.24,z+dist*Math.cos(a),rr,rr*(.7+rand()),rr*.91)
      o.rotation.set(rand()*.6,rand()*5,rand()*.5)
    }
    for(let i=0;i<(variant===2?11:34);i++){
      const a=i*2.4,l=r*(.27+rand()*.48),d=r*(.41+.67*rand())
      const o=ellipsoid(fixed,greens[i%5],x+Math.sin(a)*d,y+.33+rand()*.31,z+Math.cos(a)*d,l*(variant===1?.115:.24),.046,l*(variant===1?1.04:.63))
      o.rotation.order='YXZ'
      o.rotation.set(-.22-rand()*.72,a,rand()*.82)
    }
    if(c.crystal){
      for(let j=0;j<32;j++){
        const d=r*Math.sqrt(rand()),a=rand()*TAU
        scatter(x+Math.sin(a)*d,y+.86+rand()*.38,z+Math.cos(a)*d,.14+rand()*.28)
      }
    }else if(variant!==2){
      for(let i=0;i<5;i++){
        const a=i*1.35+x
        flower(x+r*(x<0?.54:-.54)+.37*Math.cos(a),y+.96,z+.43*Math.sin(a),.15+rand()*.15)
      }
    }
  }
  for(const args of [[-6.1,-13.4,2.25,1],[6.1,-10,1.63,2],[-7.1,4.9,2.18,1],[6.8,8.3,2.1,0],[-5,12,1.6,2]])island(...args)
  if(c.crystal)for(let i=0;i<35;i++)scatter((rand()-.5)*14,-2.1,rand()*26-16,.10+rand()*.28)
  if(c.crystal)island(0,-6.7,1.22)
  else{island(-3.85,-8.2,1.83);island(4.22,.23,1.86,1)}
  for(let i=0;i<47;i++){
    const r=.058+rand()**2*.33
    ellipsoid(fixed,stones[i%4],(rand()-.5)*16,-2.2,(rand()-.5)*29-3,r,.43*r,.72*r)
  }
}
function feed(c,fixed,live,m){
  const [x,y,z]=c.hub
  const wheel=new T.Group()
  live.add(wheel)
  wheel.position.set(x,y,z)
  disk(fixed,m.mid,.61,y+1.9,x,(y-2.5)/2,z)
  disk(fixed,m.dark,2.22,.31,x,y-.64,z)
  disk(wheel,m.rim,2.18,.21,0,-.38,0)
  circle(wheel,m.trim,2.07,.035,0,-.257,0)
  disk(wheel,m.mid,1,.22,0,-.19,0)
  disk(wheel,m.trim,.89,.04,0,-.06,0)
  circle(wheel,m.dark,.80,.015,0,-.035,0)
  for(let i=0;i<8;i++){
    const a=i*TAU/8,dx=Math.sin(a),dz=Math.cos(a)
    disk(wheel,m.ink,.426,.025,DRUM*dx,-.258,DRUM*dz)
    circle(wheel,m.trim,.437,.048,DRUM*dx,-.223,DRUM*dz)
    const inlay=ellipsoid(wheel,m.mid,.46*dx,-.04,.46*dz,.105,.01,.226)
    inlay.rotation.y=a+.23
  }
  disk(wheel,m.dark,.182,.11,0,-.02,0)
  return h=>{wheel.rotation.y=rotation(h.time,h.draw.offset)}
}
function well(c,fixed,live,m){
  const z=c.finish+1.29
  disk(fixed,m.dark,2.45,1.62,0,-1.42,z)
  disk(fixed,m.rim,2.48,.27,0,-.63,z)
  circle(fixed,m.trim,2.32,.055,0,-.487,z)
  circle(fixed,m.dark,2.19,.095,0,-.45,z)
  disk(fixed,m.water,2.11,.034,0,-.48,z)
  for(let i=0;i<5;i++){
    const radius=1.57+.103*i
    const g=new T.TorusGeometry(radius,.016,7,84,1.24+i*.09)
    const arc=put(fixed,g,mat(0x70aaa0),0,-.451,z)
    arc.rotation.set(-Math.PI/2,0,3.28+i*.23)
  }
  const rings=Array.from({length:8},()=>{
    const mat=new T.MeshBasicMaterial({color:0xa1e0c6,transparent:true,depthWrite:false})
    const ring=circle(live,mat,1,.031,0,-.44,z)
    ring.visible=false
    return ring
  })
  let time=0
  function update(h,rest){
    time=h.time-RELEASE+rest
    for(const a of h.balls){
      const ring=rings[a.slot],dt=time-a.finish-.46
      ring.visible=a.finish!==null&&dt>=0&&dt<1.15
      if(!ring.visible)continue
      ring.position.x=a.p.x*.84
      ring.position.z=c.finish+.76
      ring.scale.setScalar(.1+.59*dt)
      ring.material.opacity=.58*(1-dt/1.15)
    }
  }
  function transfer(a,ball){
    if(a.finish===null)return false
    const u=Math.min(1,(time-a.finish)/.55)
    ball.position.x*=1-.16*u
    ball.position.z+=.91*u
    ball.position.y-=1.45*u*u
    ball.visible=u<1
    return true
  }
  return {update,transfer}
}
export function gardenStage(c,fixed,live){
  const rand=dice(c.crystal?492:212)
  const m=surfaceMaterials(c,rand)
  gardenFloor(c,fixed,m,rand)
  carve(c,fixed,m)
  const spin=feed(c,fixed,live,m)
  const pool=well(c,fixed,live,m)
  return {transfer:pool.transfer,update:({heat,rest})=>{spin(heat);pool.update(heat,rest)}}
}
