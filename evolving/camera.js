import * as T from 'three'
const clamp=T.MathUtils.clamp

// Keep the same eye for an entire battle. Change its azimuth with the
// course direction and try a steeper view near high neighbouring timber.
export function battleCamera(camera,layout,shot){
 const {blocks,L}=layout
 const {dx,dz,index,style}=shot
 const forward=new T.Vector3(dx,0,dz),side=new T.Vector3(dz,0,-dx)
 const center=new T.Vector3(...shot.center)
 const ahead=center.clone().addScaledVector(forward,.77*L)
 const [across,along]=[[.86,-.53],[-.22,.28],[-.66,-.83]][style]
 const eye=side.multiplyScalar(across).addScaledVector(forward,along)
 eye.y=1
 const ray=new T.Ray(),box=new T.Box3(),hit=new T.Vector3()
 // Check the sight line at the cut and again in the direction of travel.
 for(const b of blocks){
   if(b.id===index)continue
   const [x,,z]=b.origin,[w,,d]=b.size
   box.min.set(x*L,0,z*L)
   box.max.set((x+w)*L,(b.input[1]+(b.kind==='tunnel'?.6:.24))*L,(z+d)*L)
   if([center,ahead].some(p=>!box.containsPoint(p)&&ray.set(p,eye).intersectBox(box,hit))){
     eye.x*=.45;eye.z*=.45
   }
 }
 camera.position.copy(ahead).addScaledVector(eye.normalize(),400)
 camera.lookAt(ahead)
 camera.left=-2.43*L;camera.right=-camera.left
 camera.top=camera.right*16/9;camera.bottom=-camera.top
 camera.updateProjectionMatrix()
 camera.updateMatrixWorld()
}

// Crop the static color and depth maps, keeping the live glass at full resolution.
export class Director{
 constructor(camera,live,L){
   this.camera=camera
   this.shot=camera.clone()
   this.minSpan=clamp(3.55*L/(camera.right-camera.left),.33,.76)
   this.window=new T.Vector3(0,0,1)
   live.traverse(o=>{
     const m=o.material
     if(!m?.uniforms)return
     if(m.uniforms.colorMap){
       m.vertexShader='uniform vec3 crop;'+m.vertexShader.replace('v=uv;','v=crop.xy+uv*crop.z;')
     }else if(m.uniforms.pigment){
       m.fragmentShader='uniform vec3 crop;'+m.fragmentShader.replace('gl_FragCoord.xy/viewport;', 'crop.xy+gl_FragCoord.xy/viewport*crop.z;')
     }else return
     m.uniforms.crop={value:this.window}
   })
 }
 follow(race,time,state,battle){
   const dt=Math.max(0,time-(this.last??0));this.last=time
   const bounds=new T.Box2(),p=new T.Vector3()
   for(const a of race.balls)if(a.finish===null&&(!battle||battle.ids.includes(a.id))){
     p.copy(a.p).project(this.camera)
     bounds.expandByPoint(new T.Vector2(.5+.5*p.x,.5+.5*p.y))
   }
   const center=bounds.getCenter(new T.Vector2()),size=bounds.getSize(new T.Vector2())
   const w=this.window
   const returning=state.phase==='return'
   if(returning){
     p.copy(state.position).project(this.camera)
     center.set(.5+.5*p.x,.5+.5*p.y)
   }
   const wide=race.done&&!returning
   const span=battle?Math.min(1,Math.max(.35,size.x*1.55+.10,size.y*1.8+.08)):
     returning?this.minSpan:wide?1:Math.min(1,Math.max(this.minSpan,size.x*1.5+.12,size.y*1.55+.1))
   const speed=battle?7:returning?9:wide?3.2:2.7
   // At a cut, start with the subjects already framed.
   const f=battle!==this.battle?1:1-Math.exp(-speed*dt)
   this.battle=battle
   w.z+=(span-w.z)*f
   for(const k of ['x','y']){
     const target=clamp(center[k]-.5*w.z,0,1-w.z)
     w[k]=clamp(w[k]+(target-w[k])*f,0,1-w.z)
     if(battle){
       // Speed up the pan when a fast exit would clip either racer.
       const pad=(k==='x'?.10:.26)*w.z
       const lo=bounds.max[k]+pad-w.z,hi=bounds.min[k]-pad
       if(lo<=hi)w[k]=clamp(clamp(w[k],lo,hi),0,1-w.z)
     }
   }
   this.shot.setViewOffset(1,1,w.x,1-w.z-w.y,w.z,w.z)
   return this.shot
 }
 pan(p){
   const uv=.5+.5*new T.Vector3().copy(p).project(this.camera).x
   return ((uv-this.window.x)/this.window.z-.5)*15
 }
}
