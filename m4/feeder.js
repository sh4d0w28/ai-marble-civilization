import * as T from 'three'
import {drawFor,RELEASE} from '../m2/motion.js'
export const STEP=.56, ARC=Math.PI/4, DRUM=1.58
export function dice(seed){
  let a=seed>>>0
  return ()=>{
    a=(a+0x6d2b79f5)>>>0
    let x=Math.imul(a^a>>>15,1|a)
    x^=x+Math.imul(x^x>>>7,61|x)
    return ((x^x>>>14)>>>0)/4294967296
  }
}
export function feeder(seed,ids){
  const {ids:draw,drives}=drawFor(seed,ids)
  const random=dice(seed^0x48fe387a)
  const offset=Math.floor(random()*8)
  const slots=draw.map((id,slot)=>{
    const rank=(slot+offset)%8
    const at=RELEASE+rank*STEP
    return {slot,id,rank,at,d:(random()-.5)*1.55,power:1.27+random()*1.04}
  })
  return {ids:draw,drives,offset,slots}
}
export function rotation(time,offset){
  const accel=1.4
  const start=RELEASE-accel
  const end=RELEASE+STEP*7
  if(time<start)return (offset*ARC+accel*.5*ARC/STEP)*T.MathUtils.smoothstep(time,0,start)
  const u=time-RELEASE
  const travel=u<0?Math.pow(u+accel,2)/(2*accel):accel/2+u
  return offset*ARC-(Math.min(travel,accel/2+end-RELEASE)-accel/2)*ARC/STEP
}
export function cup(course,time,slot,offset){
  const angle=rotation(time,offset)+ARC*slot
  const [x,y,z]=course.hub
  return new T.Vector3(x+DRUM*Math.sin(angle),y,z+DRUM*Math.cos(angle))
}
