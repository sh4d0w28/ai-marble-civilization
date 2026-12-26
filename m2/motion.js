import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {lane,basis,locate,bed,wall,WIDTH,GATE,DROP,FINISH} from '../m1/track.js'
import {gatePosition as lower,gateSize,gateRotation,init,DT} from '../m1/motion.js'

export {gateSize,gateRotation,init,DT}
export const RADIUS=.456
export const VERSION='foundry-2.0', RELEASE=2.7, LIMIT=60
export const gatePosition=t=>lower(t-RELEASE+1.65)
export const wheelRadius=.262, armRadius=.082, bumperRadius=.161
const axis=new T.Vector3(0,1,0)
const pose=(s,d)=>{
  const {center,right,normal,fwd}=basis(s,d)
  return {pos:center.addScaledVector(normal,.46),rot:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,normal,fwd))}
}
export const wheels=[pose(-8.28,-1.33),pose(-6.62,1.33)]
export const fork=Array.from({length:19},(_,i)=>pose(-1.48+i*.165,0))
export const bumper=swing=>pose(4.72,.211*Math.sin(swing))
export const spinner=(i,angle)=>wheels[i].rot.clone().multiply(new T.Quaternion().setFromAxisAngle(axis,angle))
const checkpoints=[[-9,'release'],[-5.4,'paddles'],[DROP,'drop'],[-.35,'split'],[2.3,'merge'],[5.55,'bumper'],[FINISH,'finish']]
export const drawFor=(seed,grid)=>{
  let state=seed>>>0
  function random(){
    state=(state+0x6d2b79f5)>>>0
    let v=Math.imul(state^state>>>15,state|1)
    v^=v+Math.imul(v^v>>>7,v|61)
    return ((v^v>>>14)>>>0)/4294967296
  }
  const ids=[0,1,2,3,4,5,6,7]
  for(let i=7;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[ids[i],ids[j]]=[ids[j],ids[i]]
  }
  if(grid)ids.splice(0,8,...grid)
  const drives=[-1,1,1].map(sign=>({phase:random()*Math.PI*2,speed:sign*(1.12+random()*1.38)}))
  const slots=ids.map((id,i)=>{
    const s=GATE-1.58-1.56*Math.floor(i/2)-random()*.1,d=(i%2?1:-1)*(.63+random()*.21)
    const {center,normal,right,fwd}=basis(s,d)
    return {id,slot:i,s,d,pos:center.addScaledVector(normal,RADIUS+.01),right,velocity:fwd.multiplyScalar(.43+.44*random())}
  })
  return {drives,slots,ids}
}

let track
function surfaces(){
  if(!track)track=[bed(),wall(-WIDTH),wall(WIDTH)].map(m=>[m.attributes.position.array,new Uint32Array(m.index.array)])
  return track
}
export class Heat{
  constructor(seed,number=1,attempt=0,ids){
    this.seed=seed>>>0
    this.id=[VERSION,number,attempt,this.seed].join('/')
    this.number=number
    this.attempt=attempt
    this.draw=drawFor(this.seed,ids)
    this.events=[]
    this.rescues=0
    this.voided=false
    this.done=false
    this.ticks=0
    this.angles=[]
    const world=this.world=new R.World({x:0,y:-1.93,z:0})
    world.timestep=DT
    world.maxCcdSubsteps=3
    this.queue=new R.EventQueue(true)
    this.types=new Map()
    const rigid=(pos,rot)=>world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...pos.toArray()).setRotation(rot))
    const add=(desc,type,parent)=>{
      const collider=world.createCollider(desc.setFriction(type==="floor"?.38:.035).setFrictionCombineRule(R.CoefficientCombineRule.Max).setRestitution(.21),parent)
      this.types.set(collider.handle,type)
    }
    surfaces().forEach(([v,i],k)=>add(R.ColliderDesc.trimesh(v,i,R.TriMeshFlags.FIX_INTERNAL_EDGES_TWO_SIDED),k?'wall':'floor'))
    this.gate=rigid(gatePosition(0),gateRotation)
    add(R.ColliderDesc.cuboid(...gateSize.map(v=>v/2)),'gate',this.gate)
    this.rotors=wheels.map(({pos},i)=>{
      const b=rigid(pos,spinner(i,this.draw.drives[i].phase))
      add(R.ColliderDesc.cylinder(.42,.158),'rotor',b)
      for(let j=0;j<3;j++){
        const a=j*2*Math.PI/3
        add(R.ColliderDesc.roundCuboid(wheelRadius/2,.154,.012,armRadius)
          .setTranslation(Math.cos(a)*wheelRadius/2,0,-Math.sin(a)*wheelRadius/2)
          .setRotation(new T.Quaternion().setFromAxisAngle(axis,a)),'rotor',b)
      }
      return b
    })
    for(const {pos,rot} of fork)add(R.ColliderDesc.cylinder(.51,.119).setTranslation(...pos.toArray()).setRotation(rot),'divider')
    const block=bumper(this.draw.drives[2].phase)
    this.block=rigid(block.pos,block.rot)
    add(R.ColliderDesc.cylinder(.51,bumperRadius),'post',this.block)
    this.balls=this.draw.slots.map(({id,slot,s,d,pos,velocity,right})=>{
      const b=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...pos.toArray()).setLinvel(...velocity.toArray())
        .setAngvel(right.clone().multiplyScalar(velocity.length()/RADIUS)).setCcdEnabled(true).setLinearDamping(.016).setAngularDamping(.009))
      const collider=world.createCollider(R.ColliderDesc.ball(RADIUS).setDensity(2.5).setFriction(.045).setRestitution(.35).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),b)
      this.types.set(collider.handle,slot)
      return {b,id,slot,s,d,p:pos.clone(),finish:null,landed:false,checkpoint:0,best:s,last:RELEASE,route:null}
    })
  }
  get time(){return this.ticks*DT}
  fail(reason){
    this.voided=true
    this.done=true
    this.events.push({type:'void',t:this.time,reason})
  }
  tick(){
    if(this.done)return
    const t=++this.ticks*DT
    this.gate.setNextKinematicTranslation(gatePosition(t))
    for(let i=0;i<3;i++){
      const {phase,speed}=this.draw.drives[i]
      this.angles[i]=phase+speed*t
      if(i<2)this.rotors[i].setNextKinematicRotation(spinner(i,this.angles[i]))
    }
    const next=bumper(this.angles[2])
    this.block.setNextKinematicTranslation(next.pos)
    this.block.setNextKinematicRotation(next.rot)
    // Powered conveyor rollers are always active in the approach and merge.
    // The tread accelerates a rolling sphere up to its belt speed, then freewheels.
    for(const ball of this.balls){
      if(ball.feeding||ball.finish!==null)continue
      const {b,s,d}=ball
      const {fwd,right,center}=basis(s,d)
      if(ball.p.y-center.y>RADIUS+.07)continue
      const drive=Math.max(0,Math.min(.56,(.86-fwd.dot(b.linvel()))*1.9))
      if(s>-3.5&&s<-1.57){
        const incline=T.MathUtils.smoothstep(s,-3.5,-2.58)
        const bias=(d+.11*Math.sin(this.angles[2]))>0?1:-1
        fwd.multiplyScalar(drive).addScaledVector(right,Math.max(0,1-Math.abs(d)/.84)*bias*1.41*incline)
      }else fwd.multiplyScalar(drive)
      b.applyImpulse(fwd.multiplyScalar(b.mass()*DT),true)
    }
    this.world.step(this.queue)
    this.queue.drainCollisionEvents((a,b,start)=>{
      if(!start)return
      let slot=this.types.get(a),type=this.types.get(b)
      if(typeof slot!=='number')[slot,type]=[type,slot]
      if(typeof slot!=='number')return
      if(typeof type==='number')type='glass'
      const ball=this.balls[slot]
      if(type==='floor'){
        if(ball.s<DROP+.1||ball.landed)return
        ball.landed=true
        type='landing'
      }
      this.events.push({t,id:ball.id,type})
    })
    for(const ball of this.balls){
      if(ball.feeding||ball.finish!==null)continue
      const {b,s,id}=ball
      ball.p.copy(b.translation())
      const q=locate(ball.p,s)
      if(!Number.isFinite(q.s+q.d+ball.p.y)||Math.abs(q.d)>WIDTH-.23||ball.p.y<lane(q.s,q.d).y-.1)return this.fail('containment')
      const [line,name]=checkpoints[ball.checkpoint]
      if(q.s>=line){
        const time=t-DT*(q.s-line)/(q.s-s)
        ball.checkpoint++
        if(name==='split')ball.route=q.d<0?'left':'right'
        this.events.push({t:time,id,type:name,d:q.d})
        if(name==='finish'){
          ball.finish=time-RELEASE
          b.setEnabled(false)
        }
      }
      Object.assign(ball,q)
      if(q.s>ball.best+.14){ball.best=q.s;ball.last=Math.max(RELEASE,t)}
      if(!ball.finish&&t-ball.last>7.5){
        // Recessed pneumatic ejector points forward, with a sideways push off the divider.
        const {fwd,right,normal}=basis(q.s,q.d)
        const impulse=fwd.multiplyScalar(.85).addScaledVector(normal,.29).addScaledVector(right,q.d>0?-.47:.47)
        b.applyImpulse(impulse,true)
        this.events.push({t,id,s:q.s,d:q.d,type:'eject'})
        this.rescues++
        ball.last=t
      }
    }
    if(this.balls.every(b=>b.finish!==null))this.done=true
    else if(this.ticks>=Math.round((RELEASE+LIMIT)/DT))this.fail('timeout')
  }
  order(){
    return [...this.balls].sort((a,b)=>a.finish===null&&b.finish===null?b.s-a.s:(a.finish??Infinity)-(b.finish??Infinity)||a.slot-b.slot)
  }
  free(){this.queue.free();this.world.free()}
}
