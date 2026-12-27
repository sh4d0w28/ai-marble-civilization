import * as T from 'three'
import {grid} from '../m2/season.js'
import {box,disk,put} from '../m4/labyrinth-stage.js'
import {newSeasonSeed} from './progress.js'
import {radius,finishOffset} from './grid.js'

export const rebuildAt=660,releaseAt=1080
const smooth=T.MathUtils.smoothstep
const vec=(...p)=>new T.Vector3(...p)
const up=vec(0,1,0)
const slotPosition=i=>vec((i%4-1.5)*.209,0,i<4?.124:-.124)

// The finish occupies its own clear column. Keep the carrier within that
// footprint until it clears the tallest rail, including on a tight bend.
export function station(layout){
 const {L,blocks}=layout
 const row=blocks.at(-1).rows.at(-1)
 const forward=vec(row.dx,0,row.dz)
 const stripe=vec(...row.point(0,.1*finishOffset)).addScaledVector(forward,-finishOffset*L)
 const dock=stripe.clone().addScaledVector(up,.72*L).addScaledVector(forward,-.01*L)
 const yaw=Math.atan2(row.dx,row.dz)
 return {stripe,forward,dock,yaw}
}

export function journey(race,seconds,waiting){
 const {L,blocks}=race.layout
 const {stripe,forward,dock,yaw}=station(race.layout)
 const raise=smooth(seconds,1.35,3.05),travel=smooth(seconds,2.95,5.4)
 const feed=smooth(seconds,7.25,8.55),withdraw=smooth(seconds,8.55,9)
 const position=dock.clone()
 position.y+=(6.77*L-dock.y)*raise
 position.lerp(vec(.5,6.77,.49).multiplyScalar(L),travel)
 position.y+=withdraw*3*L
 const angle=yaw*(1-travel)
 const near=race.places.length>0||race.balls.some(a=>a.index===blocks.length-1||
   a.index===blocks.length-2&&stripe.distanceTo(a.p)<1.38*L)
 const phase=seconds>=7?'reload':seconds>=5.5?'build':seconds>=1.35?'return':near?'finish':'race'
 const focus=phase==='reload'?vec(.5,6.1,.55).multiplyScalar(L):stripe
 const targets=waiting?.balls
 const draw=targets?targets.map(a=>a.id):race.places.length?
   grid(race.number%12===0?newSeasonSeed(race.seed):race.seed,race.number+1):null
 const balls=race.balls.map(a=>{
   const p=vec().copy(a.p)
   if(a.finish===null&&!race.voided)return {id:a.id,p}
   const index=draw.indexOf(a.id)
   const seat=slotPosition(index).multiplyScalar(L).applyAxisAngle(up,angle).add(position)
   const elapsed=race.time-(a.finish??race.time)+seconds
   const lift=smooth(elapsed,.13,1.12)
   if(!race.voided){
     const coast=.155*L*smooth(elapsed,0,.28)
     p.addScaledVector(forward,coast).y-=.1*coast
   }
   p.lerp(seat,lift)
   p.y+=Math.sin(lift*Math.PI)*.18*L
   if(feed>0)p.lerp(targets[index].p,feed)
   return {id:a.id,p,seat,grip:feed<1,spin:lift+feed}
 })
 return {position,angle,balls,phase,forward,focus,visible:near||race.done||!!seconds}
}

export function carriage(live,L,m){
 const rack=new T.Group()
 live.add(rack)
 rack.scale.setScalar(L)
 // Open maple cradle with walnut runners, individual seats and cable stays.
 for(const side of [-1,1]){
   // Bore real openings through the deck for the sliding cups.
   const plank=new T.Shape()
   plank.moveTo(-.46,-.108)
   plank.lineTo(.46,-.108);plank.lineTo(.46,.108);plank.lineTo(-.46,.108);plank.closePath()
   for(let i=0;i<4;i++){
     const hole=new T.Path()
     hole.absarc(slotPosition(i).x,0,.089,0,2*Math.PI,true)
     plank.holes.push(hole)
   }
   const deck=new T.ExtrudeGeometry(plank,{depth:.064,bevelSize:.003,bevelThickness:.004,bevelSegments:2})
   put(rack,deck,m.honey,0,-.113,side*.124).rotation.x=-Math.PI/2
   box(rack,m.dark,0,-.077,side*.232,.93,.052,.021,.009)
   box(rack,m.red,side*.44,-.041,0,.052,.091,.5,.018)
   for(const z of [-.19,.19]){
     disk(rack,m.maple,.027,.031,side*.44,.016,z)
     disk(rack,m.dark,.005,14,side*.44,7,z)
   }
 }
 const pickups=Array.from({length:8},(_,i)=>{
   const s=slotPosition(i)
   const lip=put(rack,new T.TorusGeometry(.091,.007,6,24),m.maple,s.x,-.034,s.z)
   lip.rotation.x=Math.PI/2
   const grip=disk(live,m.red,L*.073,L*.024,0,0,0)
   const rod=disk(live,m.dark,L*.009,1,0,0,0)
   return {grip,rod}
 })
 return state=>{
   rack.visible=state.visible
   rack.position.copy(state.position)
   rack.rotation.y=state.angle
   for(const {id,p,seat,grip:engaged} of state.balls){
     const {grip,rod}=pickups[id]
     grip.visible=!!engaged
     rod.visible=!!engaged&&seat.distanceToSquared(p)>.001
     if(!engaged)continue
     grip.position.copy(p).y-=radius*L*.88
     const offset=vec(0,0,-.089*L).applyAxisAngle(up,state.angle)
     const base=seat.clone().add(offset).addScaledVector(up,-.08*L)
     const foot=grip.position.clone().addScaledVector(offset,.8)
     const delta=foot.clone().sub(base)
     rod.position.lerpVectors(foot,base,.5)
     rod.scale.y=delta.length()
     rod.quaternion.setFromUnitVectors(up,delta.normalize())
   }
 }
}
