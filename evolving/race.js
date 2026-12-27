import R from '@dimforge/rapier3d-compat'
import {grid} from '../m2/season.js'
import {dice} from '../m4/feeder.js'
import {mill,guide,angle,arms,pivot,rotation} from './mill.js'
import {panels,radius,finishOffset} from './grid.js'
export const dt=1/120
// A physical pace calibration: gravity and launch velocity—not playback—
// make the glass respond more quickly to the same fixed geometry. Keep the
// wall clock and scoring step unchanged. Friction remains dimensionless.
export const pace={gravity:16,launch:2,linearDamping:.54,angularDamping:.36,
  glassRestitution:.28,woodRestitution:.055,buttonRestitution:.52,mechanisms:1.8}
const vec=([x,y,z])=>({x,y,z})
function surface(layout){
  const points=[],indices=[],lookup=new Map()
  for(const block of layout.blocks)for(const {points:quad} of panels(block)){
    const [a,b,c,d]=quad.map(p=>{
      const key=p.map(n=>Math.round(n*1e5)).join()
      if(!lookup.has(key)){lookup.set(key,points.length/3);points.push(...p)}
      return lookup.get(key)
    })
    indices.push(a,b,c,a,c,d)
  }
  return R.ColliderDesc.trimesh(Float32Array.from(points),Uint32Array.from(indices),R.TriMeshFlags.FIX_INTERNAL_EDGES)
}
export class Race{
  constructor(layout,seed=1,number=1,count=1,attempt=0){
    this.layout=layout
    this.seed=seed;this.number=number
    const L=layout.L,r=L*radius,rand=dice(seed^Math.imul(number,65473)^attempt)
    const w=this.world=new R.World({x:0,y:-pace.gravity*L,z:0})
    w.timestep=dt;w.numSolverIterations=2;w.maxCcdSubsteps=3
    layout.surface??=surface(layout)
    w.createCollider(layout.surface.setFriction(.14).setRestitution(pace.woodRestitution))
    this.queue=new R.EventQueue(true)
    this.contacts=new Map()
    for(const block of layout.blocks)for(const {p,r,h} of block.buttons){
      const button=w.createCollider(R.ColliderDesc.cylinder(h/2,r).setTranslation(...p)
        .setFriction(.055).setRestitution(pace.buttonRestitution).setRestitutionCombineRule(R.CoefficientCombineRule.Max))
      this.contacts.set(button.handle,'button')
    }
    this.mills=layout.blocks.filter(b=>b.kind==='mill'||b.kind==='isle').map(block=>{
      const wheel=block.kind==='mill',shape=wheel?mill:guide
      const phase=(seed%31)*.19+number*.49+block.id
      const body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()
        .setTranslation(...pivot(block)).setRotation(rotation(angle(block,phase,0))))
      const add=shape=>{
        const c=w.createCollider(shape.setFriction(.08).setRestitution(.12)
          .setRestitutionCombineRule(R.CoefficientCombineRule.Min),body)
        this.contacts.set(c.handle,'paddle')
      }
      add(R.ColliderDesc.cylinder(.1*L,shape.hub*L))
      for(const a of wheel?arms:[0]){
        const r=shape.reach*.5*L,d=shape.round*L
        add(R.ColliderDesc.roundCuboid(r-d,shape.height*.5*L-d,shape.width*.5*L-d,d)
          .setTranslation(r*Math.cos(a),0,-r*Math.sin(a)).setRotation(rotation(a)))
      }
      return {block,body,phase}
    })
    this.time=this.ticks=this.rescues=0
    this.events=[];this.places=[]
    const ids=grid(seed,number)
    this.balls=Array.from({length:count},(_,slot)=>{
      const col=slot%4,back=slot>>2
      const x=(count===1?.38:.2+col*.2)+.022*(rand()-.5),z=.66-.34*back
      const b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x*L,(5.65-.1*z+radius+.01)*L,z*L)
        .setLinearDamping(pace.linearDamping).setAngularDamping(pace.angularDamping).setCcdEnabled(true))
      const c=w.createCollider(R.ColliderDesc.ball(r).setDensity(2.5).setFriction(.12).setRestitution(pace.glassRestitution)
        .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS),b)
      const mass=b.mass()
      c.setContactForceEventThreshold(.065*mass*L/dt)
      this.contacts.set(c.handle,{id:ids[slot],mass,last:-1})
      b.setLinvel({x:(rand()-.5)*.13*L*pace.launch,y:0,z:(.3+rand()*.15)*L*pace.launch},true)
      return {b,id:ids[slot],slot,p:b.translation(),index:0,last:0,best:0,finish:null,branch:0,routes:{},splits:[],speed:0}
    })
  }
  tick(){
    if(this.done)return
    const {blocks,L}=this.layout
    this.time=++this.ticks*dt
    for(const m of this.mills)m.body.setNextKinematicRotation(rotation(angle(m.block,m.phase,this.time*pace.mechanisms)))
    this.world.step(this.queue)
    this.queue.drainContactForceEvents(e=>{
      const x=this.contacts.get(e.collider1()),y=this.contacts.get(e.collider2())
      const a=typeof x==='object'?x:y
      if(typeof a!=='object'||this.time-a.last<.10)return
      const kind=x==='button'||y==='button'?'bumper':x==='paddle'||y==='paddle'?'paddle':x&&y?'glass':'wall'
      const dv=e.totalForceMagnitude()*dt/(a.mass*L)
      if(dv<(kind==='wall'?.22:.08))return
      this.events.push({kind,id:a.id,t:this.time,dv})
      a.last=this.time
    })
    for(const a of this.balls){
      if(a.finish!==null)continue
      const p=a.p=a.b.translation(),v=a.b.linvel()
      a.speed=Math.hypot(v.x,v.y,v.z)
      const block=blocks[a.index],row=block.rows.at(-1)
      const remaining=(row.x-p.x/L)*row.dx+(row.z-p.z/L)*row.dz
      if(block.kind==='trident'&&a.routes[a.index]===undefined&&remaining<=1.5){
        const mid=block.rows[block.rows.length>>1]
        const side=(p.x/L-mid.x)*mid.dz-(p.z/L-mid.z)*mid.dx
        a.routes[a.index]=Math.abs(side)<mid.inner?0:Math.sign(side)
      }
      if((block.kind==='fork'||block.kind==='isle')&&!a.routes[a.index]&&remaining<(block.kind==='fork'?1:1.5)){
        const mid=block.rows[block.rows.length>>1]
        a.routes[a.index]=((p.x/L-mid.x)*mid.dz-(p.z/L-mid.z)*mid.dx)>0?1:-1
        a.branch ||= a.routes[a.index]
      }
      if(remaining<=(block.kind==='finish'?finishOffset:0)){
        if(block.kind==='splitter'||block.kind==='lanePair'){
          const side=((p.x/L-row.x)*row.dz-(p.z/L-row.z)*row.dx)>0?1:-1
          a.routes[a.index]=side
          if(block.kind==='splitter')a.branch=side
        }
        if(block.kind==='finish'){
          a.finish=this.time;a.speed=0;a.b.setEnabled(false)
          this.places.push({id:a.id,finish:a.finish,slot:a.slot,branch:a.branch})
        }else a.index++
        a.splits.push(this.time)
        this.events.push({id:a.id,t:this.time,kind:block.kind})
        a.last=this.time
      }
      // A long return crosses the halfway tangent well before its exit.
      if(block.kind==='bowl'&&a.best!==block.id){
        const mid=block.rows[block.rows.length>>1]
        if((p.x/L-mid.x)*mid.dx+(p.z/L-mid.z)*mid.dz>0){
          a.best=block.id;a.last=this.time
        }
      }
      const timeout=block.kind==='mill'||block.kind==='isle'?16:8
      if(this.time-a.last>timeout){
        const lane=block.lanes?.find(l=>l.side===a.routes[a.index-1])
        const route=lane?.rows??block.rows
        const near=route.reduce((r,s)=>Math.hypot(s.x-p.x/L,s.z-p.z/L)<Math.hypot(r.x-p.x/L,r.z-p.z/L)?s:r)
        const push=a.b.mass()*L*.34
        a.b.applyImpulse({x:near.dx*push,y:0,z:near.dz*push},true)
        this.events.push({kind:"rescue",index:a.index,x:p.x,z:p.z});this.rescues++;a.last=this.time
      }
      if(!Number.isFinite(p.y)||p.y/L<block.output[1]-.5||this.time>75){
        this.done=this.voided=true;this.failure={kind:block.kind,index:a.index,p,t:this.time};break
      }
    }
    if(this.places.length===this.balls.length)this.done=true
  }
  free(){this.queue.free();this.world.free()}
}
