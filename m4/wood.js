import * as T from 'three'
import {START,JOIN,TAU} from './courses.js'
import {DRUM} from './feeder.js'
import {race} from './rigid.js'
import {tour} from './tour.js'
import {FINISH} from '../m1/track.js'

// Both the rails and the Rapier deck sample this centerline. Leave real
// space between the parallel runs up to the point where they meet.
function grove(id,name,fork){
  const top=3.1
  const hub=[0,top+1.45,START-DRUM]
  function x(s,side){
    if(!fork){
      const u=(s-START)/(FINISH-START)
      return 2.72*Math.sin(TAU*u)*Math.sin(Math.PI*u)
    }
    if(s>=JOIN)return 0
    const u=(s-START)/(JOIN-START)
    return side*(1.07+2.18*Math.sin(Math.PI*u)**2)
  }
  function section(s,side=0,d=0){
    const slope=fork&&Math.abs(s-JOIN)<.0002?0:(x(s+.0001,side)-x(s-.0001,side))/.0002
    const fwd=new T.Vector3(slope,-.148,1).normalize()
    const right=new T.Vector3(1,0,-slope).normalize()
    const normal=fwd.clone().cross(right).normalize()
    const center=new T.Vector3(x(s,side),top-.148*(s-START),s).addScaledVector(right,d)
    return {center,fwd,right,normal}
  }
  return {id,name,version:id+'-4.2',crystal:fork,hub,section,finish:FINISH,
    size:s=>fork?(s<JOIN?1.07:2.14-.5*T.MathUtils.smoothstep(s,JOIN,4.3)):1.49,
    basis:(s,d,route)=>section(s,route==='left'?-1:1,d),
    amplitude:.59,frequency:.96,
    checkpoints:[[-10.8,'release'],[-8,'paddles'],[-6,'drop'],[-3,'split'],[JOIN,'merge'],[5.55,'bumper'],[FINISH,'finish']]}
}
export const paths=[grove('willow','Willow Bend',false),grove('maple','Maple Springs',true)]
export const tempo=.81
export function garden(offset=0){
  const draws=tour()
  return {
    spec(seed,number,attempt,base){
      const spec=draws.spec(seed,number,attempt,base)
      spec.course=paths[(number-1+offset)%paths.length]
      for(const slot of spec.slots)slot.power*=.64
      return spec
    },
    heat(spec){
      const h=race(spec,.33,null)
      // The garden has uninterrupted channels and no league obstacle.
      h.post.setEnabled(false)
      h.world.gravity={x:0,y:-1.8,z:0}
      return h
    }
  }
}
