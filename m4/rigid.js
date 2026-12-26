import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import {DT,RELEASE,RADIUS,Heat,LIMIT} from '../m2/motion.js'
import {START,JOIN,deflector} from './courses.js'
import {Foundry,foundry} from './foundry.js'
import {cup} from './feeder.js'
import {crystalPin,radiusFor} from './tuning.js'
import {DROP} from '../m1/track.js'

// Recreate the deck and rail triangles at the same stations as stage.js.
const surfaces=new Map()
function geometry(c){
  if(surfaces.has(c))return surfaces.get(c)
  const mesh=[]
  for(const [side,a,b] of c.crystal?[[-1,START,JOIN-.0001],[1,START,JOIN-.0001],[0,JOIN,c.finish+1.8]]:[[0,START,c.finish+1.8]]){
    const n=Math.ceil((b-a)*22)
    for(const sign of [0,-1,1]){
      const xyz=[],index=[]
      for(let i=0;i<=n;i++){
        const s=a+(b-a)*i/n
        for(const j of [0,1]){
          const {center,normal}=c.section(s,side,(sign||2*j-1)*c.size(s))
          if(sign)center.addScaledVector(normal,j ? .59 : -.23)
          xyz.push(...center.toArray())
        }
        const k=2*i
        if(i<n)index.push(k,k+1,k+2,k+2,k+1,k+3)
      }
      mesh.push({xyz:new Float32Array(xyz),index:new Uint32Array(index),sign})
    }
  }
  surfaces.set(c,mesh)
  return mesh
}
function listen(collider){
  collider.setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS)
  collider.setContactForceEventThreshold(.01)
}
function impacts(h){
  h.queue.drainContactForceEvents(e=>{
    let i=h.types.get(e.collider1()),j=h.types.get(e.collider2())
    if(typeof i!=='number')[i,j]=[j,i]
    if(typeof i!=='number')return
    const a=h.balls[i],pair=typeof j==='number'
    const dv=e.totalForceMagnitude()*DT/a.mass
    // Ignore rolling contact on deck seams and sustained rail pressure.
    const threshold=pair ? .065 : j==='floor' ? .78 : j==='wall' ? .56 : .18
    if(dv<threshold)return
    const key=pair?Math.min(i,j)+'/'+Math.max(i,j):i+'/'+j
    if(h.time-(h.recent.get(key)??-1)<.072)return
    h.recent.set(key,h.time)
    let type=pair?'glass':j
    if(j==='floor'){
      type='deck'
      if(h.course===foundry&&a.s>=DROP+.1&&!a.landed){a.landed=true;type='landing'}
    }
    h.events.push({type,t:h.time,id:a.id,other:pair?h.balls[j].id:undefined,dv})
  })
}
class Workshop extends Foundry{
  constructor(spec,radius){
    super(spec.seed,spec.number,spec.attempt,spec.ids)
    this.radius=radius
    this.id=[this.course.version,spec.number,spec.attempt,spec.seed].join('/')
    this.recent=new Map()
    for(const a of this.balls){
      const c=a.b.collider(0)
      c.setShape(new R.Ball(radius))
      c.setRestitution(.76)
      c.setFriction(.125)
      a.b.recomputeMassPropertiesFromColliders()
      a.mass=a.b.mass()
      listen(c)
      a.out.y-=RADIUS-radius
      a.spin.multiplyScalar(RADIUS/radius)
    }
  }
  tick(){
    if(this.done)return
    super.tick()
    impacts(this)
  }
}

// Track coordinates are read back for cameras and scoring only. The solver
// owns position, angular velocity, momentum transfer and contact separation.
function locate(c,a){
  const p=a.p
  let s=Math.max(START,a.s),pose
  for(let k=0;k<4;k++){
    pose=c.section(s,a.side)
    const delta=p.clone().sub(pose.center).dot(pose.fwd)
    if(Math.abs(delta)<.00001)break
    const rate=s<0?(c.crystal?1:1.9):s<JOIN?(c.crystal?2.85:2):1.3
    s+=T.MathUtils.clamp(delta/rate,-.12,.12)
  }
  pose=c.section(s,a.side)
  const rel=p.clone().sub(pose.center)
  return {s,d:rel.dot(pose.right),height:rel.dot(pose.normal)}
}
export function pinPosition(c,pin,side,t){
  const {center,normal}=c.section(pin.s,side,side*(pin.d-.34+.34*Math.cos(3.8*t)))
  return center.addScaledVector(normal,.4)
}
class Spiral {
  constructor(spec,radius,pin){
    const {course:c,seed,number,attempt}=spec
    Object.assign(this,{course:c,seed,number,attempt,draw:spec,radius,id:[c.version,number,attempt,seed].join('/'),
      ticks:0,events:[],rescues:0,done:false,voided:false,types:new Map(),angles:[],recent:new Map()})
    const w=this.world=new R.World({x:0,y:-3.6,z:0})
    w.timestep=DT;w.maxCcdSubsteps=3;w.numSolverIterations=6
    this.queue=new R.EventQueue(true)
    const add=(desc,name,parent)=>{
      const o=w.createCollider(desc,parent)
      this.types.set(o.handle,name)
      return o
    }
    for(const {xyz,index,sign} of geometry(c)){
      add(R.ColliderDesc.trimesh(xyz,index,R.TriMeshFlags.FIX_INTERNAL_EDGES_TWO_SIDED)
        .setFriction(sign ? .04 : .35).setRestitution(sign ? .28 : .08),sign?'wall':'floor')
    }
    this.pins=[]
    if(c.crystal&&pin){
      for(const side of [-1,1]){
        const {center,normal}=c.section(pin.s,side,side*pin.d)
        const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),normal)
        const body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...center.addScaledVector(normal,.4).toArray()).setRotation(q))
        this.pins.push({body,pin,side})
        add(R.ColliderDesc.cylinder(pin.halfHeight,pin.radius).setRestitution(.26)
          .setRestitutionCombineRule(R.CoefficientCombineRule.Min),'post',body)
      }
    }
    this.post=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
    const pose=c.section(4.7,0)
    this.post.setRotation(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),pose.normal),true)
    this.post.setTranslation(pose.center,true)
    // The moving posts have energy-absorbing collars. A hard rebound here
    // can repeatedly launch a marble back uphill into the next stroke.
    add(R.ColliderDesc.cylinder(.49,.164).setRestitution(.18)
      .setRestitutionCombineRule(R.CoefficientCombineRule.Min),'post',this.post)
    this.balls=spec.slots.map(({slot,id,rank,at,d,power})=>{
      const side=c.crystal?(rank%2?1:-1):d>0?1:-1
      const basis=c.section(START,side,d*.44)
      const p=cup(c,0,slot,spec.offset)
      const out=basis.center.addScaledVector(basis.normal,radius+.035)
      const b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...p.toArray()).setCcdEnabled(true)
        .setLinearDamping(.055).setAngularDamping(.02))
      const ball=add(R.ColliderDesc.ball(radius).setDensity(2.5).setFriction(.11).setRestitution(.78),slot,b)
      listen(ball)
      const mass=b.mass()
      b.setEnabled(false)
      return {id,slot,rank,at,p,out,side,b,mass,s:START-rank*.001,d:d*.44,feeding:true,finish:null,
        velocity:basis.fwd.multiplyScalar(power),spin:basis.right.multiplyScalar(power/radius),
        checkpoint:0,route:side<0?'left':'right',best:START,last:at}
    })
  }
  get time(){return this.ticks*DT}
  free(){this.queue.free();this.world.free()}
  order(){return Heat.prototype.order.call(this)}
  fail(reason){Heat.prototype.fail.call(this,reason)}
  tick(){
    if(this.done)return
    const t=++this.ticks*DT,c=this.course
    this.angles=this.draw.drives.map(v=>v.phase+t*v.speed)
    for(const {body,pin,side} of this.pins){
      body.setNextKinematicTranslation(pinPosition(c,pin,side,t))
    }
    const post=c.section(4.7,0,deflector(c,t,this.draw.drives[2].phase))
    this.post.setNextKinematicTranslation(post.center.addScaledVector(post.normal,.47))
    for(const a of this.balls){
      if(!a.feeding)continue
      const u=t-a.at
      if(u<.46){
        a.p.copy(cup(c,Math.min(t,a.at),a.slot,this.draw.offset)).lerp(a.out,T.MathUtils.smoothstep(u,0,.46))
        continue
      }
      a.feeding=false
      a.b.setTranslation(a.out,true)
      a.b.setLinvel(a.velocity,true)
      a.b.setAngvel(a.spin,true)
      a.b.setEnabled(true)
      this.events.push({type:'gate',id:a.id,t})
    }
    this.world.step(this.queue)
    impacts(this)
    for(const a of this.balls){
      if(a.feeding||a.finish!==null)continue
      a.p.copy(a.b.translation())
      let position=locate(c,a)
      // A post-merge collision can send a marble back into either chute.
      // Project onto the occupied branch without moving the rigid body.
      if(c.crystal&&a.s>=JOIN&&position.s<JOIN&&a.side*a.p.x<0){
        a.side=-a.side
        a.route=a.side<0?'left':'right'
        position=locate(c,a)
      }
      const {s,d,height}=position
      if(!Number.isFinite(s+d+height)||Math.abs(d)>c.size(s)+.12||height<-.04||s<START-.45)return this.fail('off track')
      const [mark,type]=c.checkpoints[a.checkpoint]
      if(s>=mark){
        const at=t-DT*(s-mark)/(s-a.s)
        this.events.push({type,t:at,id:a.id,d})
        a.checkpoint++
        if(type==='finish'){a.finish=at-RELEASE;a.b.setEnabled(false)}
      }
      a.d=d;a.s=s
      if(s>a.best+.12){a.best=s;a.last=t}
      if(t-a.last>7.5){
        a.b.applyImpulse(c.section(s,a.side).fwd.multiplyScalar(a.mass),true)
        a.last=t;this.rescues++;this.events.push({type:'eject',t,id:a.id,s,d})
      }
    }
    if(this.balls.every(a=>a.finish!==null))this.done=true
    else if(t-RELEASE>=LIMIT)this.fail('timeout')
  }
}

export function race(spec,radius=radiusFor(spec.course),pin=crystalPin){
  return spec.course===foundry?new Workshop(spec,radius):new Spiral(spec,radius,pin)
}
