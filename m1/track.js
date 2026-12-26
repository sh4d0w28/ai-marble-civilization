import * as T from 'three'
import {canvasMap} from './studio.js'

const V=(...v)=>new T.Vector3(...v)
const R=3.18, halfSpan=2.63, maxAngle=1.02
const bend=R*maxAngle
const straight=(halfSpan-R*(1-Math.cos(maxAngle)))/Math.sin(maxAngle)
const half=bend+straight
const length=half*2
const pitch=R*Math.sin(maxAngle)+straight*Math.cos(maxAngle)
export const WIDTH=1.72, RADIUS=.5525, DROP=-4.55, GATE=-10.3, FINISH=7.767
const from=-25,to=15,steps=800
export function lane(s,d=0,h=0){
  const n=Math.floor((s+half)/length), u=s-n*length, sign=n%2===0?1:-1
  const a=T.MathUtils.clamp(u/R,-maxAngle,maxAngle)
  const lead=u-a*R
  const x=sign*(-halfSpan+R*(1-Math.cos(a))+lead*Math.sin(a))
  const z=1+n*2*pitch+R*Math.sin(a)+lead*Math.cos(a)
  const bank=-sign*.22*(1-T.MathUtils.smoothstep(Math.abs(u),bend-.85,half))
  return V(x+Math.cos(a)*d, -s*.133+.61*(1-T.MathUtils.smoothstep(s,DROP-.05,DROP+.05))+bank*d+.032*d*d+h,z-sign*Math.sin(a)*d)
}
export function basis(s,d){
  const center=lane(s,d)
  const fwd=lane(s+.01,d).sub(lane(s-.01,d)).normalize()
  const cross=lane(s,d+.01).sub(lane(s,d-.01)).normalize()
  const normal=fwd.clone().cross(cross).normalize()
  const right=normal.clone().cross(fwd)
  return {center,fwd,normal,right}
}

export function surface(left,right,z1,z2,div=2){
  const pos=[],uv=[],idx=[]
  for(let i=0;i<=steps;i++){
    const t=i/steps,s=from+t*(to-from)
    for(let j=0;j<=div;j++){
      const k=j/div,p=lane(s,left+(right-left)*k,z1+(z2-z1)*k)
      pos.push(p.x,p.y,p.z)
      uv.push(k,1-t)
      if(i<steps&&j<div){
        const a=i*(div+1)+j,b=a+div+1
        idx.push(a,b,a+1,b,b+1,a+1)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
export const bed=()=>surface(-WIDTH,WIDTH,0,0,16)
// The airborne balls need a higher barrier across the landing zone.
const guard=s=>.92*T.MathUtils.smoothstep(s,DROP-.8,DROP)*(1-T.MathUtils.smoothstep(s,DROP+1.65,DROP+3))
export const wall=d=>{
  const mesh=surface(d,d,0,.82,1)
  const positions=mesh.attributes.position
  for(let i=0;i<=steps;i++){
    const j=i*2+1
    positions.setY(j,positions.getY(j)+guard(from+(to-from)*i/steps))
  }
  return mesh
}

// Measure station in the horizontal plane so an airborne marble keeps its place.
export function locate(p,s){
  for(let i=0;i<4;i++){
    const o=lane(s)
    const tangent=lane(s+.002).sub(o).setY(0).normalize()
    const step=(p.x-o.x)*tangent.x+(p.z-o.z)*tangent.z
    s+=Math.max(-.6,Math.min(.6,step))
    if(Math.abs(step)<.00001)break
  }
  const o=lane(s),t=lane(s+.002).sub(o).setY(0).normalize()
  return {s,d:(p.x-o.x)*t.z-(p.z-o.z)*t.x}
}
function rail(d,h,r){
  const curve=new T.CatmullRomCurve3(Array.from({length:801},(_,i)=>lane(from+i*(to-from)/800,d,typeof h==="function"?h(from+i*(to-from)/800):h)))
  return new T.TubeGeometry(curve,480,r,12,false)
}
function lacquer(){
  return canvasMap(512,4096,(c,w,h)=>{
    const base=c.createLinearGradient(0,0,w,0)
    for(const [k,v] of [[0,'#061b1f'],[.08,'#10525a'],[.27,'#115f67'],[.62,'#165759'],[.94,'#14474a'],[1,'#061819']])base.addColorStop(k,v)
    c.fillStyle=base;c.fillRect(0,0,w,h)
    const y=s=>(s-from)/(to-from)*h
    for(const side of [0,1]){
      c.save()
      if(side){c.translate(w,0);c.scale(-1,1)}
      c.fillStyle='#dbbe7c'
      c.fillRect(24,0,3,h)
      c.fillStyle='#e9e4bc90'
      c.fillRect(34,0,1.5,h)
      for(let i=0;i<h;i+=17){
        c.fillRect(42,i,i%85===0?22:8,2)
      }
      c.restore()
    }
    for(const s of [-17,-11,-5.38,1.2,5.74,10]){
      for(let i=0;i<3;i++){
        const width=72,dy=y(s)+i*31
        c.fillStyle='rgba(255,239,186,'+(.3+i*.22)+')'
        c.beginPath()
        for(const [x,v] of [[-width,0],[0,22],[width,0],[width,11],[0,34],[-width,11]])c.lineTo(w/2+x,dy+v)
        c.fill()
      }
    }
    c.fillStyle='#d89a48'
    c.fillRect(0,y(DROP)-11,w,9)
    c.fillRect(0,y(DROP)+9,w,4)
    const mark=y(FINISH)-32.5
    c.fillStyle='#121c1e';c.fillRect(36,mark,440,65)
    c.fillStyle='#fcf0ce'
    for(let r=0;r<3;r++)for(let j=0;j<16;j++)if((r+j)%2===0)c.fillRect(36+j*27.5,mark+r*21.66,27.5,21.66)
    let seed=98
    const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
    for(let i=0;i<14000;i++){
      c.fillStyle=i%2?'#04131611':'#cef4e908'
      c.fillRect(w*random(),h*random(),.2+random(),random()*220)
    }
    const pixels=c.getImageData(0,0,w,h)
    for(let i=0;i<pixels.data.length;i+=4){
      const v=(random()-.5)*13
      for(let j=0;j<3;j++)pixels.data[i+j]+=v
    }
    c.putImageData(pixels,0,0)
  })
}

export function buildTrack({part,mat,box,cyl,bolt,glow}){
  const floor=new T.MeshStandardMaterial({map:lacquer(),roughness:.49,metalness:.16,side:T.DoubleSide})
  part(bed(),floor)
  for(const side of [-1,1]){
    const d=side*WIDTH
    part(surface(d,d,-.55,.24),mat.wall)
    part(surface(d,d+side*.18,.24,.24),mat.gold)
    part(surface(d+side*.18,d+side*.18,.24,-.56),mat.wall)
    part(rail(d,-.53,.058),mat.copper)
    part(rail(d,.035,.045),mat.dark)
    part(rail(d+.085*side,.215,.087),mat.gold)
    part(rail(d+.07*side,.487,.063),mat.rail)
    part(rail(d+.07*side,s=>.756+guard(s),.064),mat.rail)
    for(let s=DROP-.7;s<DROP+3;s+=.41){
      const p=lane(s,d+.075*side,.756+.5*guard(s))
      cyl(p.x,p.y,p.z,.052,guard(s)+.03,mat.copper)
      bolt(p.x,p.y+.5*guard(s)+.04,p.z,.057)
    }
    part(rail(d+.19*side,-.27,.055),mat.rail)
    let i=0
    for(let s=-20;s<13;s+=.91,i++){
      const p=lane(s,d+side*.119,.01)
      const {fwd}=basis(s,d)
      const angle=Math.atan2(fwd.x,fwd.z)
      box(p.x,p.y+.135,p.z,.215,1.39,.142,mat.copper,.025,angle)
      box(p.x,p.y+.73,p.z,.245,.21,.19,mat.gold,.035,angle)
      bolt(p.x,p.y+.845,p.z,.055)
      if(i%3===0){
        const a=lane(s,d+side*.123,.288)
        cyl(a.x,a.y,a.z,.16,.1,mat.dark)
        cyl(a.x,a.y+.06,a.z,.117,.08,mat.gold)
        cyl(a.x,a.y+.114,a.z,.082,.033,mat.light)
        glow(a.x,a.y+.27,a.z,1.17,0xff932e,.84)
      }
    }
  }
}
