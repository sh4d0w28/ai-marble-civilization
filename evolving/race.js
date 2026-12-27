import R from '@dimforge/rapier3d-compat'
import {grid} from '../m2/season.js'
import {dice} from '../m4/feeder.js'
import {panels,radius} from './grid.js'
export const dt=1/120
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
    const L=layout.L,r=L*radius,rand=dice(seed^Math.imul(number,65473)^attempt)
    const w=this.world=new R.World({x:0,y:-4*L,z:0})
    w.timestep=dt;w.numSolverIterations=2;w.maxCcdSubsteps=3
    layout.surface??=surface(layout)
    w.createCollider(layout.surface.setFriction(.14).setRestitution(.09))
    this.time=this.ticks=this.rescues=0
    this.events=[];this.places=[]
    const ids=grid(seed,number)
    this.balls=Array.from({length:count},(_,slot)=>{
      const col=slot%4,back=slot>>2
      const x=(count===1?.38:.2+col*.2)+.022*(rand()-.5),z=.66-.34*back
      const b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x*L,(5.65-.1*z+radius+.01)*L,z*L)
        .setLinearDamping(.27).setAngularDamping(.18).setCcdEnabled(true))
      w.createCollider(R.ColliderDesc.ball(r).setDensity(2.5).setFriction(.12).setRestitution(.38),b)
      b.setLinvel({x:(rand()-.5)*.13*L,y:0,z:(.3+rand()*.15)*L},true)
      return {b,id:ids[slot],slot,p:b.translation(),index:0,last:0,best:0,finish:null,branch:0,speed:0}
    })
  }
  tick(){
    if(this.done)return
    const {blocks,L}=this.layout
    this.time=++this.ticks*dt
    this.world.step()
    for(const a of this.balls){
      if(a.finish!==null)continue
      const p=a.p=a.b.translation(),v=a.b.linvel()
      a.speed=Math.hypot(v.x,v.y,v.z)
      const block=blocks[a.index],row=block.rows.at(-1)
      const remaining=(row.x-p.x/L)*row.dx+(row.z-p.z/L)*row.dz
      if(block.kind==='fork'&&!a.branch&&remaining<1){
        const mid=block.rows[block.rows.length>>1]
        a.branch=((p.x/L-mid.x)*mid.dz-(p.z/L-mid.z)*mid.dx)>0?1:-1
      }
      if(remaining<=(block.kind==='finish'?.32:0)){
        if(block.kind==='finish'){
          a.finish=this.time;a.speed=0;a.b.setEnabled(false)
          this.places.push({id:a.id,finish:a.finish,slot:a.slot,branch:a.branch})
        }else a.index++
        this.events.push({id:a.id,t:this.time,kind:block.kind})
        a.last=this.time
      }
      if(this.time-a.last>8){
        const near=block.rows.reduce((r,s)=>Math.hypot(s.x-p.x/L,s.z-p.z/L)<Math.hypot(r.x-p.x/L,r.z-p.z/L)?s:r)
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
  free(){this.world.free()}
}
