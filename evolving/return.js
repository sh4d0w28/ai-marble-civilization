import * as T from 'three'
import {grid} from '../m2/season.js'
import {box,disk,put} from '../m4/labyrinth-stage.js'
import {finishCamera} from './finish-camera.js'
import {newSeasonSeed} from './progress.js'
import {radius,finishOffset} from './grid.js'

export const rebuildAt=660,releaseAt=1080
const smooth=T.MathUtils.smoothstep
const vec=(...p)=>new T.Vector3(...p)
const up=vec(0,1,0)
const headroom=.235
export const beamClearance=headroom+.184
const slotPosition=i=>vec((i%4-1.5)*.209,0,i<4?.124:-.124)

// The finish occupies its own clear column. Keep the carrier within that
// footprint until it clears the tallest rail, including on a tight bend.
export function station(layout){
 const {L,blocks}=layout
 const row=blocks.at(-1).rows.at(-1)
 const forward=vec(row.dx,0,row.dz)
 const stripe=vec(...row.point(0,.1*finishOffset)).addScaledVector(forward,-finishOffset*L)
 const shot=layout.finishShot??=finishCamera(layout)
 const dock=stripe.clone().addScaledVector(up,shot.lift*L).addScaledVector(forward,-.01*L)
 const yaw=Math.atan2(row.dx,row.dz)
 return {stripe,forward,dock,yaw,shot}
}

export function journey(race,seconds,waiting){
 const {L,blocks}=race.layout
 const {stripe,forward,dock,yaw,shot}=station(race.layout)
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
   const gather=smooth(elapsed,.28,.92)
   if(!race.voided){
     const coast=.155*L*smooth(elapsed,0,.28)
     p.addScaledVector(forward,coast).y-=.1*coast
   }
   // Lift clear of the rim before traversing the channel. All loaded
   // marbles hang below the solid crossbars throughout the transfer.
   const low=p.y
   p.lerp(seat,gather)
   p.y=T.MathUtils.lerp(low,seat.y,smooth(elapsed,.08,.96))
   if(feed>0)p.lerp(targets[index].p,feed)
   const grip=smooth(elapsed,0,.08)*(1-smooth(seconds,8.55,8.89))
   return {id:a.id,p,seat,grip,spin:lift+feed}
 })
 // On steep shots leave enough projected space under the front beam
 // to see the rear row. Retract the extra extension during the ascent.
 const extension=Math.max(0,.465/shot.slope-.455)*(1-raise)
 return {position,angle,balls,phase,forward,focus,shot,extension,visible:near||race.done||!!seconds}
}

export function carriage(live,L,m){
 const rack=new T.Group()
 live.add(rack)
 rack.scale.setScalar(L)
 // Two maple crossbars carry eight telescoping pickups. Each terminates
 // at the top of the glass. There is no deck in the transfer path.
 for(const side of [-1,1]){
   box(rack,m.honey,0,.254,side*.124,.91,.068,.146,.016)
   box(rack,m.dark,0,.264,side*.198,.897,.015,.007,.003)
   box(rack,m.red,side*.436,.251,0,.052,.08,.425,.014)
   for(const z of [-.15,.15]){
     disk(rack,m.maple,.024,.032,side*.436,.299,z)
     disk(rack,m.dark,.006,14,side*.436,7.31,z)
   }
 }
 const pickups=Array.from({length:8},(_,i)=>{
   const {x,z}=slotPosition(i)
   disk(rack,m.dark,.052,.038,x,.203,z)
   disk(rack,m.maple,.047,.012,x,.291,z)
   disk(rack,m.red,.024,.012,x,.301,z)
   const grip=put(live,new T.CylinderGeometry(.032*L,.057*L,.034*L,24),m.red)
   const rod=disk(live,m.dark,L*.015,1,0,0,0)
   return {grip,rod}
 })
 return state=>{
   rack.visible=state.visible
   rack.position.copy(state.position).y+=(headroom+state.extension)*L
   rack.rotation.y=state.angle
   for(const {id,p,seat,grip:engaged} of state.balls){
     const {grip,rod}=pickups[id]
     grip.visible=rod.visible=!!engaged
     if(!engaged)continue
     const base=seat.clone().addScaledVector(up,(beamClearance+state.extension)*L)
     const tip=p.clone().addScaledVector(up,(radius+.009)*L)
     grip.position.lerpVectors(base,tip,engaged)
     const delta=grip.position.clone().sub(base)
     rod.position.lerpVectors(grip.position,base,.5)
     rod.scale.y=delta.length()
     rod.quaternion.setFromUnitVectors(up,delta.normalize())
   }
 }
}
