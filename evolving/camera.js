import * as T from 'three'
const clamp=T.MathUtils.clamp

// One moving orthographic window into the static color and depth maps.
// Draw the marbles at output resolution so close views retain their detail.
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
 follow(race,time,state){
   const dt=Math.max(0,time-(this.last??0));this.last=time
   const bounds=new T.Box2(),p=new T.Vector3()
   for(const a of race.balls)if(a.finish===null){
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
   const span=returning?this.minSpan:wide?1:Math.min(1,Math.max(this.minSpan,size.x*1.5+.12,size.y*1.55+.1))
   const speed=returning?9:wide?3.2:2.7
   const f=1-Math.exp(-speed*dt)
   w.z+=(span-w.z)*f
   for(const k of ['x','y']){
     const target=clamp(center[k]-.5*w.z,0,1-w.z)
     w[k]=clamp(w[k]+(target-w[k])*f,0,1-w.z)
   }
   this.shot.setViewOffset(1,1,w.x,1-w.z-w.y,w.z,w.z)
   return this.shot
 }
 pan(p){
   const uv=.5+.5*new T.Vector3().copy(p).project(this.camera).x
   return ((uv-this.window.x)/this.window.z-.5)*15
 }
}
