// Matched frictionless two-ball impact check. Supply a path to cannon-es 0.20.0.
import {createRequire} from 'node:module'
import R from '@dimforge/rapier3d-compat'
import {init,DT} from '../m2/motion.js'
const C=createRequire(import.meta.url)(process.argv[2]||'cannon-es')
await init()
const r=.33,e=.78
function cannon(x,v){
 const w=new C.World()
 w.solver.iterations=6
 Object.assign(w.defaultContactMaterial,{restitution:e,friction:0})
 const bodies=[x,0].map(p=>new C.Body({mass:1,position:new C.Vec3(p,0,0),linearDamping:0,angularDamping:0,shape:new C.Sphere(r)}))
 bodies[0].velocity.x=v
 bodies.forEach(b=>w.addBody(b))
 for(let i=0;i<40;i++)w.step(DT)
 return bodies.map(b=>b.velocity.x)
}
function rapier(x,v){
 const w=new R.World({x:0,y:0,z:0})
 w.timestep=DT
 w.numSolverIterations=6
 const bodies=[x,0].map(p=>{
   const b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p,0,0).setCcdEnabled(true))
   w.createCollider(R.ColliderDesc.ball(r).setMass(1).setFriction(0).setRestitution(e),b)
   return b
 })
 bodies[0].setLinvel({x:v,y:0,z:0},true)
 for(let i=0;i<40;i++)w.step()
 const result=bodies.map(b=>b.linvel().x)
 w.free()
 return result
}
for(const sim of [cannon,rapier]){
 const rows=[]
 for(const v of [1,2,4])for(const phase of [.125,.375,.625,.875]){
   const [a,b]=sim(-2*r-v*DT*(14+phase),v)
   rows.push({v,phase,rebound:(b-a)/v,momentumError:Math.abs(a+b-v)/v})
 }
 const values=rows.map(x=>x.rebound)
 console.log(sim.name,{n:values.length,target:e,min:Math.min(...values),max:Math.max(...values),worstMomentumError:Math.max(...rows.map(x=>x.momentumError))})
}
