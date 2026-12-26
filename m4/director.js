import {Director,shots} from '../m3/director.js'
import {foundry} from './foundry.js'
import {courses} from './courses.js'
export function point(camera,course,key){
  const [eye,aim,fov,up=[0,1,0]]=course.shots[key]??shots[key]
  camera.position.fromArray(eye)
  camera.up.fromArray(up)
  camera.lookAt(...aim)
  camera.fov=fov
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
for(const c of courses){
  const [x,y,z]=c.hub
  const s=c.shots={
    start:[[x+1.1,y+8.1,z+6.4],[x,y-1.45,z+.98],61],
    reload:[[x+1.5,y+10,z+8],[x+1,y-.6,z+1.24],64]
  }
  if(c===foundry)continue
  const {center,normal,fwd}=c.basis(c.finish,0)
  const aim=center.addScaledVector(normal,.456)
  s.photo=[aim.clone().addScaledVector(normal,7.7).toArray(),aim.toArray(),55,fwd.negate().toArray()]
  s.race=c.crystal?[[0,21.9,1.7],[0,4.05,-2.22],62]:[[0,23.9,3.6],[0,4,-1.1],63]
  s.approach=c.crystal?[[0,14.1,10.3],[0,5.25,-2.35],67]:[[-6.8,17,11.5],[-3.28,4.4,-.4],63]
  s.overhead=[[0,25,4],[0,2,0],64]
  s.chase=c.crystal?[[.5,10,9],[0,2,.25],54]:[[.2,4.25,9.62],[-1.02,1.7,.18],53]
  s.finish=[[1.3,8.45,14.3],[0,.02,6.2],59]
  s.lift=[[4.2,11.8,16.2],[4.65,2.6,8.5],60]
}
export function director(course,mode){
  const standard=new Director(mode)
  return {
    tick(h){
      if(course===foundry)standard.tick(h)
      else{
        const s=h.order()[0].s
        if(standard.angle==='finish'||s>=3.35)standard.angle='finish'
        else if(h.time<4.25)standard.angle='start'
        else if(h.time<7.25&&mode!=='wide')standard.angle='approach'
        else if(s>=-.34&&mode!=='wide')standard.angle='chase'
        else standard.angle='race'
      }
    },
    view(state){
      if(!state.result&&state.heat.time<4.25)return 'start'
      if(course===foundry&&standard.angle==='start')return 'race'
      return standard.view(state)
    }
  }
}
