import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {canvasMap} from '../m1/studio.js'
import {dice} from './feeder.js'
import {levels,R,mouth,throat,heightAt} from './labyrinth.js'

const V=(x,y,z)=>new T.Vector3(x,y,z)
const tau=Math.PI*2
const rand=dice(4213)
const mat=(color,props)=>new T.MeshStandardMaterial({color,roughness:.57,side:T.DoubleSide,...props})
function put(group,geom,material,x=0,y=0,z=0){
  const ob=new T.Mesh(geom,material)
  ob.position.set(x,y,z)
  ob.castShadow=ob.receiveShadow=true
  group.add(ob)
  return ob
}
const disk=(g,m,r,h,...p)=>put(g,new T.CylinderGeometry(r,r,h,48),m,...p)
function hoop(g,m,r,w,...p){
  const o=put(g,new T.TorusGeometry(r,w,10,80),m,...p)
  o.rotation.x=Math.PI/2
  return o
}
function box(g,m,x,y,z,w,h,d,b=.04){
  return put(g,new RoundedBoxGeometry(w,h,d,2,b),m,x,y,z)
}
function timber(){
  const grain=canvasMap(1024,512,(ctx,w,h)=>{
    const im=ctx.createImageData(w,h)
    for(let j=0;j<h;j++){
      const fiber=rand()
      for(let i=0;i<w;i++){
        const x=tau*i/w,y=tau*j/h
        const a=y+.048*Math.sin(x+.5*y)+.009*Math.sin(2*x+4*y)+.018*Math.sin(3*x+2*y)
        const b=18*a+2.8*Math.sin(3*a)+.67*Math.sin(a-x)+.54*Math.sin(6*a)
        const pore=Math.pow(.5+.5*Math.sin(5*b+.72*Math.sin(19*a)),12)
        const v=223+12*Math.sin(b)+7*Math.cos(5*a)+6*Math.sin(198*a)-22*pore+6*fiber+16*(rand()-.5)
        const k=(j*w+i)*4
        im.data.set([v,v,v,255],k)
      }
    }
    ctx.putImageData(im,0,0)
  })
  const wood=(color,roughness=.51)=>mat(color,{map:grain,bumpMap:grain,bumpScale:.021,roughness})
  return {beech:wood(0xffdbaf),maple:wood(0xffe7c6),cherry:wood(0xb96a40),walnut:wood(0x60331e),
    blocks:[0xe2b687,0xeecb9e,0xf2cc9b,0xffdeb5,0xeab986].map(c=>wood(c)),
    dark:wood(0x2e1812),cream:wood(0xffebc2),red:wood(0xb64523),
    desk:[0x654031,0x5c382c,0x55362b,0x654332].map(col=>wood(col,.67))}
}
// Rounded, laminated maple track with a concave section. The vertex shade
// darkens the bottom of the cut and the underside of the overhang.
function trough(group,m,line,base,link=false,bowl=null,junction=false){
  // Ease the rim down at each junction and cut away the overhang
  // where the rail runs tangent to the turning dish.
  function surface(pt,h){
    let y=pt.y+h
    const end=line.at(-1)
    if(junction&&pt.z<line[0].z&&Math.abs(pt.x-line[0].x)<.71){
      const t=T.MathUtils.smoothstep(Math.abs(pt.x-line[0].x),.28,.61)
      y=Math.min(y,pt.y-R+.41*t)
    }
    if(bowl){
      const r=Math.hypot(pt.x-bowl.x,pt.z-bowl.z)
      if(r>2.15)return y
      const seat=bowl.y+heightAt(Math.min(r,mouth))-R
      y=T.MathUtils.lerp(Math.min(y,seat-.035),y,T.MathUtils.smoothstep(r,1.69,2.15))
    }else{
      const d=Math.hypot(end.x-pt.x,end.z-pt.z)
      if(d>1.24)return y
      y=Math.min(y,end.y-R-.02+.54*T.MathUtils.smoothstep(d,.83,1.24))
    }
    return y
  }
  const cross=[[-.68,-.74,.47],[-.68,-.025,.89],[-.659,.038,.95],[-.61,.06,1],[-.49,.06,1],[-.44,.034,.92]]
  for(let k=0;k<=22;k++){
    const a=(k/22-.5)*Math.PI
    cross.push([.427*Math.sin(a),.083-.427*Math.cos(a),.87-.26*Math.cos(a)])
  }
  cross.push([.44,.034,.92],[.49,.06,1],[.61,.06,1],[.659,.038,.95],[.68,-.025,.89],[.68,-.74,.47],[-.68,-.74,.4])
  const geom=new T.BufferGeometry(),vs=[],uv=[],colors=[],ix=[],n=cross.length
  let l=0
  const profile=[]
  for(let i=0;i<line.length;i++){
    const p=line[i],v=line[Math.min(i+1,line.length-1)].clone().sub(line[Math.max(i-1,0)])
    const right=V(v.z,0,-v.x).normalize()
    if(i)l+=p.distanceTo(line[i-1])
    profile.push({p,right,l})
    const offset=.011*Math.sin(2*l)
    cross.forEach(([d,h,shade],j)=>{
      const pt=p.clone().addScaledVector(right,d)
      vs.push(pt.x,surface(pt,h),pt.z)
      uv.push(l/5.7,(d+1-h*.65)/2.5+offset)
      colors.push(shade,shade,shade)
      if(i===0||!j)return
      const k=i*n+j
      ix.push(k-n-1,k-1,k,k-n-1,k,k-n)
    })
  }
  for(const [name,data,dim] of [['position',vs,3],['color',colors,3],['uv',uv,2]])geom.setAttribute(name,new T.Float32BufferAttribute(data,dim))
  geom.setIndex(ix)
  geom.computeVertexNormals()
  const finish=base.clone()
  finish.vertexColors=true
  put(group,geom,finish)
  // Fine spline inlays and cross-grain joints where sections slot together.
  for(const side of [-1,1]){
    const edge=profile.filter(({p,l})=>(!junction||l>.7)&&p.distanceTo(line.at(-1))>(link?1.1:1.61)).map(({p,right})=>{
      const pt=p.clone().addScaledVector(right,.57*side)
      pt.y=surface(pt,.06)
      return pt
    })
    if(edge.length>1)put(group,new T.TubeGeometry(new T.CatmullRomCurve3(edge),edge.length,.018,5,false),link?m.cream:m.cherry)
  }
  let next=1.46
  for(const {p,right,l} of profile){
    if(l<next||l>profile.at(-1).l-.72)continue
    next+=1.68
    for(const sign of [-1,1]){
      const pt=p.clone().addScaledVector(right,.556*sign)
      if(surface(pt,.06)<pt.y+.05)continue
      const seam=box(group,m.walnut,pt.x,p.y+.062,pt.z,.175,.009,.02,.002)
      seam.rotation.y=Math.atan2(-right.z,right.x)
    }
  }
  return profile
}
const floor=-1.25
function tower(group,m,x,z,top,w=1.42,d=1.42){
  const foot=put(group,new T.PlaneGeometry(2.6*w,2.6*d),m.contact,x,floor+.006,z)
  foot.rotation.x=-Math.PI/2
  const count=Math.max(1,Math.round((top-floor)/1.16)),h=(top-floor)/count
  for(let i=0;i<count;i++){
    const col=m.blocks[Math.floor(rand()*m.blocks.length)]
    const y=floor+i*h+h/2
    if(w>1.4&&i>0&&(count-i)%4===2){
      // A through-bore in occasional support bricks, like a toy tunnel.
      const face=new T.Shape(),a=w/2-.055,b=h/2-.053
      face.moveTo(-a,-b);face.lineTo(a,-b);face.lineTo(a,b);face.lineTo(-a,b);face.closePath()
      const tunnel=new T.Path()
      tunnel.absarc(0,0,.319,0,tau,true)
      face.holes.push(tunnel)
      const block=new T.ExtrudeGeometry(face,{depth:d-.11,bevelThickness:.041,bevelSize:.038,bevelSegments:2,curveSegments:18})
      put(group,block,col,x,y,z-(d-.11)/2)
      const inside=put(group,new T.CylinderGeometry(.318,.318,d-.119,48,1,true),m.walnut,x,y,z)
      inside.rotation.x=Math.PI/2
    }else box(group,col,x,y,z,w-.018,h-.014,d-.018,.043)
    if((count-i)%3===1&&h>.7){
      const peg=disk(group,m.cherry,.093,.027,x,y,z+d/2)
      peg.rotation.x=Math.PI/2
      const cap=disk(group,m.cream,.065,.03,x,y,z+d/2+.007)
      cap.rotation.x=Math.PI/2
    }
  }
}
function supports(g,m,profile){
  let next=1.89
  for(const {p,l} of profile){
    if(l<next||l>profile.at(-1).l-2.15)continue
    tower(g,m,p.x,p.z,p.y-.72)
    next+=3.76
  }
}
function funnel(g,m,l){
  const {x,y,z}=l.bowl
  const shape=[]
  for(let i=0;i<=36;i++){
    const r=T.MathUtils.lerp(throat,mouth,i/36)
    shape.push(new T.Vector2(r,heightAt(r)-R))
  }
  // Both entrances cut through the rim at their actual tangencies.
  shape.push(new T.Vector2(1.82,-.35),new T.Vector2(1.99,-.26),new T.Vector2(2.08,-.28),
    new T.Vector2(2.08,-.84),new T.Vector2(2.02,-.93),new T.Vector2(.46,-1.18),new T.Vector2(.46,shape[0].y))
  const bowl=put(g,new T.LatheGeometry(shape,128),m.beech,x,y,z)
  bowl.material=bowl.material.clone()
  hoop(g,m.cherry,2.08,.042,x,y-.73,z)
  hoop(g,m.walnut,.456,.034,x,y+heightAt(throat)-R,z)
  for(const r of [1.02,1.065,1.57])hoop(g,m.cherry,r,.012,x,y+heightAt(r)-R+.004,z)
  const stops=l.routes.map((r,j)=>Math.atan2((j?1:-1)*1.21,r.sign*mouth)).sort((a,b)=>a-b)
  // Rounded turned lips with two open entries.
  const lip=[[1.91,-.29],[1.93,-.02],[1.96,.03],[2.04,.03],[2.08,-.01],[2.08,-.30]].map(([r,h])=>new T.Vector2(r,h))
  for(let i=0;i<2;i++){
    const from=stops[i]+.48,to=i?stops[0]+tau-.48:stops[1]-.48
    put(g,new T.LatheGeometry(lip,70,from,to-from),m.maple,x,y,z)
  }
  for(const sign of [-1,1])tower(g,m,x+sign*1.175,z,y-1.036,.94,1.27)
}
function selector(fixed,live,m,l){
  const {x,y,z}=l
  disk(fixed,m.cherry,1.03,.56,x,y-.65,z)
  disk(fixed,m.beech,1.01,.12,x,y-.41,z)
  tower(fixed,m,x,z,y-.9,1.72,1.62)
  const fork=new T.Group()
  live.add(fork)
  fork.position.set(x,y,z+.66)
  disk(fork,m.walnut,.174,.45,0,-.04,0)
  disk(fork,m.cream,.104,.034,0,.196,0)
  box(fork,m.cherry,0,-.027,-.19,.18,.28,.42,.08)
  return fork
}
export {put,box,hoop,disk,timber,trough,tower,funnel,selector,shadowMap}
export function labyrinthStage(c,fixed,live){
  const m=timber(),map=shadowMap()
  m.contact=new T.MeshBasicMaterial({map,opacity:.8,transparent:true,depthWrite:false})
  for(let i=-7;i<=7;i++)box(fixed,m.desk[(i+8)%4],0,floor-.211,i*3.44,34,.42,3.43,.032)
  const gates=[]
  for(const [i,l] of levels.entries()){
    for(const [j,route] of l.routes.entries()){
      const profile=trough(fixed,m,route.line,j===0?m.maple:m.beech,false,l.bowl,i>0)
      supports(fixed,m,profile)
    }
    funnel(fixed,m,l)
    trough(fixed,m,l.link,m.beech,true)
    gates.push(selector(fixed,live,m,l))
  }
  const start=levels[0]
  for(const dx of [-.48,.48])box(fixed,m.beech,start.x+dx,start.y+.26,start.z-.56,.28,1.37,.33)
  box(fixed,m.cherry,start.x,start.y+.76,start.z-.59,1.29,.15,.32)
  hoop(fixed,m.walnut,.52,.114,start.x,start.y+.86,start.z)
  hoop(fixed,m.beech,.54,.12,start.x,start.y+1.02,start.z)
  const outlet=levels.at(-1).link.at(-1)
  disk(fixed,m.cherry,.94,.3,outlet.x,outlet.y-.67,outlet.z)
  disk(fixed,m.dark,.54,.06,outlet.x,outlet.y-.43,outlet.z)
  tower(fixed,m,outlet.x,outlet.z,outlet.y-.76)
  hoop(fixed,m.maple,.61,.08,outlet.x,outlet.y-.46,outlet.z)
  const shadows=Array.from({length:8},()=>{
    const o=put(live,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
    o.rotation.x=-Math.PI/2
    return o
  })
  return {
    transfer(a,ball){
      ball.visible=!a.hidden
      const o=shadows[a.id]
      o.visible=!a.hidden&&a.speed>0
      o.position.copy(a.p)
      o.position.y-=R-.055
      return true
    },
    update({heat}){gates.forEach((g,i)=>g.rotation.y=heat.switches[i]*.94)}
  }
}
function shadowMap(){
  return canvasMap(96,96,ctx=>{
    const g=ctx.createRadialGradient(48,48,2,48,48,48)
    g.addColorStop(0,'#150700f0');g.addColorStop(.46,'#35160888');g.addColorStop(1,'#17080100')
    ctx.fillStyle=g;ctx.fillRect(0,0,96,96)
  })
}
