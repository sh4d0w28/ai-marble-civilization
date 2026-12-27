import * as T from 'three'
import {Director} from './camera.js'
import {box,put,disk,hoop,shadowMap} from '../m4/labyrinth-stage.js'
import {quarterSawn,bakeContact} from '../m4/finish.js'
import {studio,finishPass} from '../m1/studio.js'
import {marbles} from '../m1/marbles.js'
import {panels,radius} from './grid.js'
import {RACERS} from '../league.js'
const V=(...v)=>new T.Vector3(...v)
function geometry(faces){
 const positions=[],uv=[],ix=[]
 for(const [i,vs] of faces.entries()){
   positions.push(...vs.flat())
   const j=i*4
   ix.push(j,j+1,j+2,j,j+2,j+3)
   const len=V(...vs[0]).distanceTo(V(...vs[1]))/8
   uv.push(0,0,len,0,len,1,0,1)
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geom.setIndex(ix);geom.computeVertexNormals()
 return geom
}
function carve(group,block,L,m){
 const {rows,kind}=block
 const surfaces=panels(block)
 for(const type of ['floor','rim','island']){
   const faces=surfaces.filter(f=>f.type===type).map(f=>f.points)
   if(faces.length)put(group,geometry(faces),type==='floor'?m.beech:m.honey)
 }
 const edges=[],skirts=[],inlays=[],cap=[]
 for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i]
   for(const s of [-1,1]){
     const pt=(row,extra,height)=>row.point(s*(row.width+extra),height)
     const strip=(e,h,f,k)=>[pt(a,e,h),pt(b,e,h),pt(b,f,k),pt(a,f,k)]
     edges.push(strip(0,.235,.072,.235))
     skirts.push(strip(.072,.235,.072,-.085))
     inlays.push(strip(.046,.236,.056,.236),strip(.073,-.013,.073,.01))
   }
   if(a.split||b.split)cap.push([a.point(-a.split,.21),b.point(-b.split,.21),b.point(b.split,.21),a.point(a.split,.21)])
 }
 for(const [faces,mat] of [[edges,m.maple],[skirts,m.honey],[inlays,m.dark],[cap,m.red]])if(faces.length)put(group,geometry(faces),mat)
 for(const row of [rows[0],rows.at(-1)]){
   const p=row.point(0,-.045)
   const lip=box(group,m.dark,...p,(row.width+.072)*2*L,.09*L,.022*L)
   lip.rotation.y=Math.atan2(-row.dx,row.dz)
 }
 if(kind==='tunnel'){
   for(const i of [1,2,3]){
     const row=rows[i],p=row.point(0,.25)
     const bar=box(group,i===2?m.dark:m.honey,...p,L*.935,L*.05,L*.46,.14)
     bar.rotation.y=Math.atan2(-row.dx,row.dz)
   }
 }
 if(kind==='finish'||kind==='start'){
   const row=rows[kind==='finish'?3:0]
   for(let k=0;k<8;k++)for(let j=0;j<2;j++){
     const p=row.point((k-3.5)*.095,.003)
     const tile=box(group,(k+j)%2?m.dark:m.maple,p[0]+j*.07*L*row.dx,p[1]-.006*L*j,p[2]+j*.07*L*row.dz,.095*L,.009*L,.071*L)
     tile.rotation.y=Math.atan2(-row.dx,row.dz)
   }
 }
}
function dispose(object){
 const resources=new Set()
 object.traverse(o=>{
   if(o.geometry)resources.add(o.geometry)
   if(o.material)resources.add(o.material)
   if(o.material?.map)resources.add(o.material.map)
 })
 for(const r of resources)r.dispose()
}
export class View{
 constructor(canvas){
   this.canvas=canvas
   this.renderer=new T.WebGLRenderer({canvas,alpha:false})
   this.env=studio()
 }
 setup(layout,quality){
   this.clear()
   const {renderer:r,env}=this,{L,blocks}=layout
   const {width,aa,grain}=quality,height=width*16/9
   r.setSize(width,height,false)
   r.shadowMap.enabled=grain>512
   r.shadowMap.type=T.PCFShadowMap
   const post=this.post=finishPass(r,width,height,aa>0)
   // Supersample the static table once for magnified shots.
   const scale=grain<=512?1:aa?1.75:1.5
   post.bg.setSize(Math.round(width*scale),Math.round(height*scale))
   post.frame.samples=Math.min(aa,r.capabilities.maxSamples)
   const scene=this.scene=new T.Scene(),live=this.live=new T.Scene()
   const sun=this.sun=new T.DirectionalLight(0xffedd7,2.16)
   const bounds=new T.Box3()
   for(const block of blocks)for(const row of block.rows)for(const s of [-1,1])bounds.expandByPoint(V(...row.point((row.width+.09)*s,.16)))
   const target=this.target=bounds.getCenter(V()),span=bounds.getSize(V()).length()
   const eye=this.eye=V(.22,1,.54).normalize()
   const camera=this.camera=new T.OrthographicCamera(-1,1,1,-1,.1,1000)
   camera.position.copy(target).addScaledVector(eye,400);camera.lookAt(target);camera.updateMatrixWorld()
   const projected=bounds.clone().applyMatrix4(camera.matrixWorldInverse).getSize(V())
   this.half=Math.max(projected.x*.55,projected.y*.334)
   camera.left=-this.half;camera.right=this.half;camera.top=this.half*16/9;camera.bottom=-camera.top;camera.updateProjectionMatrix()
   scene.background=new T.Color(0x23191a)
   scene.environment=live.environment=env;scene.environmentIntensity=.47
   const fill=new T.HemisphereLight(0xfff7ed,0xbf8160,.79)
   sun.target.position.copy(target);sun.position.copy(target).add(V(-44,120,52))
   sun.castShadow=true;sun.shadow.mapSize.setScalar(aa?2048:1024)
   Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,far:350})
   sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00018;sun.shadow.normalBias=.043;sun.shadow.radius=5
   scene.add(sun,sun.target,fill)
   const sunlight=sun.clone();sunlight.castShadow=false
   live.add(post.backdrop,sunlight,fill.clone())
   const wood=document.createElement('canvas');wood.width=grain;wood.height=grain/2
   wood.getContext('2d').drawImage(quarterSawn().image,0,0,grain,grain/2)
   const map=this.map=new T.CanvasTexture(wood)
   map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
   const plank=color=>new T.MeshStandardMaterial({map,color,side:T.DoubleSide,roughness:.58,bumpMap:map,bumpScale:.035})
   const m={maple:plank(0xffebc8),beech:plank(0xffd49a),honey:plank(0xe6ad75),red:plank(0xa54625),dark:plank(0x643224)}
   const boards=[0x51352b,0x583c30,0x48312b,0x54352b].map(plank)
   const floor=bounds.min.y-L*1.55
   for(let j=-18;j<=18;j++)box(scene,boards[(j+20)%4],target.x,floor-.51,target.z+j*L,36*L,1,L-.03)
   this.groups=[]
   for(const b of blocks){
     const g=new T.Group();scene.add(g);this.groups.push(g)
     carve(g,b,L,m)
     const row=b.rows[b.rows.length>>1]
     const [x,y,z]=row.point()
     const levels=Math.max(1,Math.round((y-floor)/L)),h=(y-floor-L*.084)/levels
     for(let i=0;i<levels;i++){
       const cy=floor+h*(i+.5)
       box(g,[m.maple,m.honey,m.beech][(i+b.id)%3],x,cy,z,.79*L,h-.045,.77*L,.16)
       if(i%2===0){
         const stud=disk(g,m.dark,.13*L,.025*L,x,cy,z+.386*L);stud.rotation.x=Math.PI/2
         const rim=hoop(g,m.honey,.142*L,.019*L,x,cy,z+.4*L);rim.rotation.x=0
       }
     }
   }
   const patch=this.patch=shadowMap()
   const contacts=RACERS.map(()=>{
     const o=put(live,new T.PlaneGeometry(L*.29,L*.29),new T.MeshBasicMaterial({map:patch,transparent:true,depthWrite:false}))
     o.rotation.x=-Math.PI/2
     return o
   })
   this.roll=marbles(live,env,post.bg.texture,new T.Vector2(width,height),aa>0,radius*L,(a,ball)=>{
     const shadow=contacts[a.id]
     ball.visible=shadow.visible=a.finish===null
     shadow.position.copy(a.p);shadow.position.y-=L*.068
     return true
   },{},grain>512)
   live.traverse(o=>{if(o.material?.uniforms?.pigment)o.visible=false})
   this.director=new Director(camera,live,L)
   this.shade=grain>512?bakeContact(r,post,camera):null
   this.bake()
 }
 bake(){
   this.renderer.setRenderTarget(this.post.bg)
   this.renderer.render(this.scene,this.camera)
   if(this.shade){
     this.shade()
   }
 }
 assemble(count,t){
   const frame=Math.min(24,Math.floor(t*24))
   if(this.frame===frame)return
   this.frame=frame
   const pieces=this.groups.slice(-count)
   pieces.forEach((g,i)=>{
     const u=T.MathUtils.clamp(frame/16-i/Math.max(1,count-1)*.5,0,1)
     g.position.y=17*(1-u*u*(3-2*u))
   })
   this.bake()
 }
 draw(race,time,reset){
   const {renderer,post}=this
   this.roll(race)
   renderer.setRenderTarget(post.frame)
   renderer.render(this.live,this.director.follow(race,time,reset));post.show(time)
 }
 clear(){
   if(!this.post)return
   this.frame=null
   this.sun.shadow.dispose()
   for(const o of [this.live,this.scene])dispose(o)
   this.post.bg.dispose();this.post.frame.dispose();this.map.dispose();this.patch.dispose()
   this.post.dispose?.();this.shade?.dispose?.()
 }
}
