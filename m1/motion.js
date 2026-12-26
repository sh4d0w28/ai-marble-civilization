import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {lane,basis,locate,bed,wall,WIDTH,RADIUS,GATE,DROP,FINISH} from './track.js'

export const DT=1/120, RELEASE=1.65
export const init=()=>R.init()
const up=new T.Vector3(0,1,0)
const bar=basis(GATE,0)
const across=lane(GATE,1).sub(bar.center).normalize()
const along=across.clone().cross(up).normalize()
const vertical=along.clone().cross(across)
export const gateRotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(across,vertical,along))
export const gateSize=[2*WIDTH+.08,.92,.19]
export function gatePosition(t){
  return bar.center.clone().addScaledVector(vertical,.41-1.064*T.MathUtils.smoothstep(t,RELEASE,RELEASE+.32))
}

export class Trial{
  constructor(draw=[0,1,2,3,4,5,6,7]){
    const world=this.world=new R.World({x:0,y:-9.81,z:0})
    world.timestep=DT
    world.maxCcdSubsteps=3
    this.ticks=0
    this.events=[]
    this.queue=new R.EventQueue(true)
    this.types=new Map()
    for(const [surface,kind] of [[bed(),'floor'],[wall(-WIDTH),'wall'],[wall(WIDTH),'wall']]){
      const collider=world.createCollider(R.ColliderDesc.trimesh(
        surface.attributes.position.array,new Uint32Array(surface.index.array),R.TriMeshFlags.FIX_INTERNAL_EDGES_TWO_SIDED
      ).setRestitution(.17).setFriction(.32))
      this.types.set(collider.handle,kind)
      surface.dispose()
    }
    this.gate=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(...gatePosition(0).toArray()).setRotation(gateRotation))
    this.types.set(world.createCollider(R.ColliderDesc.cuboid(...gateSize.map(v=>v/2))
      .setFriction(.12).setRestitution(.15),this.gate).handle,'gate')
    this.balls=draw.map((id,i)=>{
      const s=GATE-1.88-1.51*Math.floor(i/2)-(i%2)*.09,d=i%2?.68:-.68
      const {center,normal,fwd,right}=basis(s,d)
      const p=center.addScaledVector(normal,RADIUS+.012)
      const v=fwd.multiplyScalar(1.46+.045*i)
      const b=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...p.toArray())
        .setLinvel(...v.toArray()).setAngvel(right.multiplyScalar(v.length()/RADIUS))
        .setCcdEnabled(true).setLinearDamping(.032).setAngularDamping(.018))
      const marble=world.createCollider(R.ColliderDesc.ball(RADIUS)
        .setDensity(2.5).setFriction(.36).setRestitution(.35).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),b)
      this.types.set(marble.handle,id)
      return {id,b,s,d,p,finish:null,landed:false}
    })
  }
  get time(){return this.ticks*DT}
  tick(){
    const t=++this.ticks*DT
    this.gate.setNextKinematicTranslation(gatePosition(t))
    this.world.step(this.queue)
    this.queue.drainCollisionEvents((a,b,start)=>{
      if(!start)return
      let id=this.types.get(a),type=this.types.get(b)
      if(typeof id!=='number')[id,type]=[type,id]
      if(typeof type==='number')type='glass'
      const ball=this.balls.find(v=>v.id===id)
      if(type==='floor'){
        if(ball.s<DROP+.1||ball.landed)return
        ball.landed=true
        type='landing'
      }
      this.events.push({t,id,type})
    })
    for(const ball of this.balls){
      if(ball.s>13)continue
      const {b,s}=ball
      ball.p.copy(b.translation())
      const q=locate(ball.p,s)
      if(ball.finish===null&&q.s>=FINISH){
        ball.finish=t-DT*(q.s-FINISH)/(q.s-s)
        this.events.push({t:ball.finish,id:ball.id,type:'finish'})
      }
      Object.assign(ball,q)
      if(ball.s>13)b.setEnabled(false)
    }
  }
  order(){
    return [...this.balls].sort((a,b)=>a.finish===null&&b.finish===null?b.s-a.s:(a.finish??Infinity)-(b.finish??Infinity))
  }
  free(){this.queue.free();this.world.free()}
}
