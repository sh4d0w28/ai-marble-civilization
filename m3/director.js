import * as T from 'three'
import {basis,FINISH} from '../m1/track.js'

const line=basis(FINISH,0)
const aim=line.center.clone().addScaledVector(line.normal,.46)
export const shots={
  start:[[1.4,11.8,-2.3],[.51,2.2,-8.21],65],
  race:[[0,13.5,11.2],[0,.25,.27],60],
  drop:[[-3.55,6.9,2.3],[.61,1,-2.76],63],
  chase:[[.8,6.55,8.6],[-1.74,.32,1.48],61],
  finish:[[1.4,9.15,12.35],[.42,-.43,5.33],64],
  overhead:[[0,18.5,2.6],[0,.1,-1],61],
  lift:[[4,10.9,15.5],[5.22,1.9,7.9],55],
  transit:[[6,21,8],[4.52,3,-.7],67],
  reload:[[2,20.5,-5.5],[2.08,3.6,-9.68],65],
  photo:[aim.clone().addScaledVector(line.normal,7.8).toArray(),aim.toArray(),55,line.fwd.clone().negate().toArray()]
}
export function point(camera,key){
  const [pos,target,fov,up=[0,1,0]]=shots[key]
  camera.position.fromArray(pos)
  camera.up.fromArray(up)
  camera.lookAt(...target)
  camera.fov=fov
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  return camera
}
const cameras=Object.fromEntries(Object.keys(shots).map(k=>[k,point(new T.PerspectiveCamera(60,9/16,.25,80),k)]))
const v=new T.Vector3()
function visible(ball,key){
  v.copy(ball.p).project(cameras[key])
  return Math.abs(v.x)<.78&&v.y>-.51&&v.y<.66&&v.z<1
}
// Decisions happen at physics ticks, independent of the screen refresh rate.
// Once a close shot loses a contender, stay wide for the rest of that sector.
export class Director{
  constructor(mode){
    this.mode=mode
    this.angle='start'
    this.spent=new Set()
  }
  tick(h){
    const group=h.order()
    const lead=group[0].s
    if(this.angle==='finish'||lead>=3.2){this.angle='finish';return}
    if(lead< -8.5){this.angle='start';return}
    const key=lead>=-6.5&&lead< -2.9?'drop':lead>=-1.35&&lead<3.2?'chase':null
    if(!key||this.mode==='wide'||this.spent.has(key)){this.angle='race';return}
    const contenders=group.filter(b=>lead-b.s<=2.2)
    if(!contenders.every(b=>visible(b,key))){
      if(this.angle===key)this.spent.add(key)
      this.angle='race'
      return
    }
    const separated=lead-group[3].s>1.2
    const runway=key==='drop'?-2.9-lead:3.2-lead
    if(this.angle===key||runway>1.7&&(this.mode==='macro'||separated))this.angle=key
    else this.angle='race'
  }
  view(state){
    const t=state.liftTime
    if(t>6.05)return 'reload'
    if(t>4.84)return 'transit'
    if(t>1)return 'lift'
    if(this.mode==='overhead')return 'overhead'
    if(state.heat.rescues&&state.heat.events.some(e=>e.type==='eject'&&e.s<2&&state.heat.time-e.t<1.5))return 'race'
    return this.angle
  }
}
