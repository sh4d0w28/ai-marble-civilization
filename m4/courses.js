import * as T from 'three'
import {FINISH} from '../m1/track.js'
import {foundry} from './foundry.js'
import {observatoryAmplitude} from './observatory.js'
import {DRUM} from './feeder.js'

export const START=-11.52, JOIN=1.1, TAU=2*Math.PI
const Z=8.3
const V=(x,y,z)=>new T.Vector3(x,y,z)
export const signFor=route=>route==='left'?-1:1
export function deflector(course,t,phase){
  return course.amplitude*Math.sin(t*course.frequency+phase)
}
// The same swept section defines the visible deck, rolling constraint and contact patch.
function chute(id,name,crystal){
  const width=1.72,top=crystal?6.7:7.1
  const splitWidth=crystal?.94:1.32
  const branches=crystal?[-1,1]:[0]
  function path(s,side=0){
    const u=(s-START)/(JOIN-START)
    if(s<0){
      const f=(s-START)/-START,a=TAU*f
      if(crystal){
        return V(side*(2.94-1.78*Math.cos(a)),top-(top-2.6)*f,-3+1.78*Math.sin(a))
      }
      const r=4.86-2.76*f
      return V(-r*Math.cos(a),top-(top-2.4)*f,-2+r*Math.sin(a))
    }
    const q=s/JOIN
    if(s<JOIN){
      const ease=T.MathUtils.smoothstep(q,0,1)
      if(crystal)return V(side*(1.16-.30*ease),2.6-.9*q,-3+3*q)
      return V(-2.1+.26*q+.54*q*q,2.4-.7*q,-2+2*q)
    }
    const progress=(s-JOIN)/(FINISH-JOIN)
    return V(crystal?0:-1.3*(1-T.MathUtils.smoothstep(progress,0,.62)),1.7-2.55*progress,Z*progress)
  }
  function size(s){
    if(crystal)return s<JOIN?.94-.08*T.MathUtils.smoothstep(s,0,JOIN):width
    return splitWidth+(width-splitWidth)*T.MathUtils.smoothstep(s,0,JOIN)
  }
  function section(s,side=0,d=0){
    const center=path(s,side)
    const forward=path(s+.0001,side).sub(path(s-.0001,side))
    if(crystal&&Math.abs(s-JOIN)<.0002)forward.set(0,-.31,1)
    forward.normalize()
    const right=V(forward.z,0,-forward.x).normalize()
    const normal=forward.clone().cross(right).normalize()
    center.addScaledVector(right,d)
    return {center,fwd:forward,right,normal}
  }
  const hub=crystal?[0,top+1.8,-3-DRUM]:[-4.86,top+1.8,-2-DRUM]
  return {id,name,version:id+'-4.1',crystal,branches,hub,finish:FINISH,size,section,
    speed:crystal?1.05:1.59,amplitude:crystal?.74:observatoryAmplitude,frequency:crystal?1.68:2.2,
    checkpoints:[[-10.8,'release'],[-8,'paddles'],[-6,'drop'],[-3,'split'],[JOIN,'merge'],[5.55,'bumper'],[FINISH,'finish']],
    basis:(s,d,route)=>section(s,signFor(route),d),
    palette:crystal?[0x042742,0xa7faff,0x78e9ff,0xe5cfff]:[0x090b26,0xefac4c,0x526afa,0xffc16b]}
}
export const crystal=chute('crystal','CRYSTAL PALACE',true)
export const observatory=chute('observatory','THE OBSERVATORY',false)
export const courses=[foundry,crystal,observatory]
export const byId=id=>courses.find(c=>c.id===id)??foundry
export const schedule=(n,offset=0)=>courses[(n-1+offset)%3]
