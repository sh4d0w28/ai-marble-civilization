import * as T from 'three'
import {Director,battleCamera} from './camera.js'
import {bed} from './foundation.js'
import {buildTimber,portal} from './timber.js'
import {mill,guide,arms,pivot} from './mill.js'
import {box,disk,put,shadowMap} from '../m4/labyrinth-stage.js'
import {quarterSawn,bakeContact} from '../m4/finish.js'
import {studio,finishPass} from '../m1/studio.js'
import {marbles} from '../m1/marbles.js'
import {carriage,journey} from './return.js'
import {panels,radius,finishOffset} from './grid.js'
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
 if(block.lanes){for(const lane of block.lanes)carve(group,lane,L,m);return}
 const {rows,kind}=block
 const surfaces=panels(block)
 for(const [type,material] of [['floor',m.route??m.beech],['rim',m.honey],['island',m.honey],['band',m.red],['outlet',m.dark]]){
   const faces=surfaces.filter(f=>f.type===type).map(f=>f.points)
   if(faces.length)put(group,geometry(faces),material)
 }
 for(const {p:[x,y,z],h,r} of block.buttons){
   disk(group,m.dark,r,h,x,y,z)
   disk(group,m.red,r*1.01,h*.54,x,y,z)
   disk(group,m.maple,r*.91,.018*L,x,y+h*.5,z)
   disk(group,m.red,r*.61,.012*L,x,y+h*.5+.011*L,z)
   disk(group,m.dark,r*.26,.014*L,x,y+h*.5+.014*L,z)
 }
 if(kind==='drop'){
   const a=rows[0],b=rows.at(-1),mid=rows[rows.length>>1]
   const beam=(row,y,h,mat)=>{
     const strip=box(group,mat,...row.point(0,y),.924*L,h*L,.065*L,.045)
     strip.rotation.y=Math.atan2(row.dx,row.dz)
   }
   // Square block with an open outlet below the circular lip.
   for(const sign of [-1,1]){
     const wall=box(group,m.honey,...mid.point(sign*.426,.075),.072*L,.97*L,L)
     wall.rotation.y=Math.atan2(a.dx,a.dz)
     for(const [h,w,mat] of [[.235,.072,m.maple],[.236,.01,m.dark]]){
       const ledge=box(group,mat,...mid.point(sign*.426,h+.325),w*L,.012*L,L)
       ledge.rotation.y=wall.rotation.y
     }
   }
   beam(a,-.365,.73,m.honey)
   beam(b,.7125,.345,m.honey)
   beam(b,.885,.014,m.maple)
   beam(b,-.043,.085,m.honey)
   return
 }
 const edges=[],skirts=[],inlays=[],cap=[],underside=[],core=[],outline=[]
 const base=(row,sign)=>row.point(sign*(row.width+.072),block.output[1]-row.y-bed)
 for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i]
   underside.push([base(a,-1),base(b,-1),base(b,1),base(a,1)])
   for(const s of [-1,1]){
     const pt=(row,extra,height)=>row.point(s*(row.width+extra),height)
     const strip=(e,h,f,k)=>[pt(a,e,h),pt(b,e,h),pt(b,f,k),pt(a,f,k)]
     edges.push(strip(0,.235,.072,.235))
     skirts.push([pt(a,.072,.235),pt(b,.072,.235),base(b,s),base(a,s)])
     inlays.push(strip(.046,.236,.056,.236),strip(.073,-.013,.073,.01))
   }
   if(a.inner!==undefined&&b.inner!==undefined){
     for(const sign of [-1,1]){
       const stripe=(row,t)=>row.point(sign*(row.inner+t*(row.outer-row.inner)),.21)
       for(const [from,to,faces] of [[0,.12,edges],[.12,.88,cap],[.88,1,edges]]){
         faces.push([stripe(a,from),stripe(b,from),stripe(b,to),stripe(a,to)])
       }
     }
   }
   if(a.split||b.split){
     const ribbon=(lo,hi,h)=>[a.point(lo*a.split,h),b.point(lo*b.split,h),b.point(hi*b.split,h),a.point(hi*a.split,h)]
     if(kind==='isle'){
       // Nested maple and walnut inlays distinguish the two channel rims.
       for(const sign of [-1,1]){
         edges.push(ribbon(sign*.91,sign,.21))
         outline.push(ribbon(sign*.87,sign*.91,.21),ribbon(sign*.46,sign*.51,.21))
         core.push(ribbon(sign*.51,sign*.87,.21))
       }
       cap.push(ribbon(-.46,.46,.21))
     }else cap.push(ribbon(-1,1,.21))
   }
 }
 for(const [faces,mat] of [[edges,m.maple],[underside,m.beech],[skirts,m.honey],[inlays,m.keyline??m.dark],[core,m.honey],[outline,m.dark],[cap,m.red]])if(faces.length)put(group,geometry(faces),mat)
 for(const row of [rows[0],rows.at(-1)]){
   const p=row.point(0,-.045)
   const lip=box(group,m.dark,...p,(row.width+.072)*2*L,.09*L,.022*L)
   lip.rotation.y=Math.atan2(-row.dx,row.dz)
 }
 // Close both ends of the solid wooden channel down to the bearing.
 for(const row of [rows[0],rows.at(-1)]){
   const face=[base(row,-1),base(row,1),row.point(row.width+.072,-.055),row.point(-row.width-.072,-.055)]
   put(group,geometry([face]),m.beech)
 }
 if(kind==='tunnel')portal(group,block,L,m)
 if(kind==='finish'||kind==='start'){
   const end=kind==='finish',row=end?rows.at(-1):rows[0]
   for(let k=0;k<8;k++)for(let j=0;j<2;j++){
     const d=end?(j-.5)*.07-finishOffset:j*.07
     const p=row.point((k-3.5)*.095,.002-.1*d)
     const tile=box(group,(k+j)%2?m.dark:m.maple,p[0]+d*L*row.dx,p[1],p[2]+d*L*row.dz,.095*L,.006*L,.072*L)
     tile.rotation.set(Math.atan(.1),Math.atan2(row.dx,row.dz),0,'YXZ')
   }
 }
}
function mechanism(scene,block,L,m){
 const wheel=block.kind==='mill',shape=wheel?mill:guide
 const rotor=new T.Group()
 scene.add(rotor)
 const center=V(...pivot(block))
 for(const a of wheel?arms:[0]){
   const spoke=new T.Group()
   spoke.rotation.y=a
   rotor.add(spoke)
   const w=shape.width*L,h=shape.height*L,r=shape.reach*L
   box(spoke,m.red,r*.5,0,0,r,h,w,shape.round*L)
   box(spoke,m.maple,r*.56,h*.5,0,r*.63,.012*L,.022*L)
   box(spoke,m.dark,r*.86,0,0,.024*L,h+.008*L,w+.01*L,.045)
 }
 disk(rotor,m.dark,shape.hub*L,.2*L,0,0,0)
 disk(rotor,m.maple,shape.hub*L*.86,.028*L,0,.11*L,0)
 disk(rotor,m.beech,shape.hub*L*.56,.015*L,0,.13*L,0)
 box(rotor,m.dark,0,.14*L,0,shape.hub*L*.78,.006*L,.012*L)
 return {rotor,center,id:block.id}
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
 constructor(canvas,palette){
   this.palette=palette
   this.canvas=canvas
   this.renderer=new T.WebGLRenderer({canvas,alpha:false})
   this.env=studio()
 }
 setup(layout,quality){
   this.clear()
   const {renderer:r,env}=this,{L,blocks}=layout
   this.lift=L*1.35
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
   bounds.min.y=0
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
   // Japanese Color Atlas, Ukiyo-e. Retain the grain and maple supports.
   if(this.palette!=='maple'){
     m.route=plank(0x264653)
     m.keyline=plank(0xd8a431)
     m.red.color.setHex(0xb33a3a)
     m.maple.color.setHex(0xf4efe3)
   }
   const boards=[0x51352b,0x583c30,0x48312b,0x54352b].map(plank)
   // Anchor the boards and their seams in world space across every heat.
   for(let j=-22;j<=22;j++)box(scene,boards[(j+24)%4],0,-.05*L,j*L,46*L,.1*L,L-.03)
   const patch=this.patch=shadowMap()
   m.stock=[0xffdfad,0xffe3b5,0xfbd8a3,0xfde0b2].map(plank)
   buildTimber(scene,layout,m,patch)
   this.groups=[];this.spinners=[]
   for(const b of blocks){
     const g=new T.Group();scene.add(g);this.groups.push(g)
     carve(g,b,L,m)
     if(b.kind==='mill'||b.kind==='isle')this.spinners.push(mechanism(live,b,L,m))
   }
   const contacts=RACERS.map(()=>{
     const o=put(live,new T.PlaneGeometry(L*.29,L*.29),new T.MeshBasicMaterial({map:patch,transparent:true,depthWrite:false}))
     o.rotation.x=-Math.PI/2
     return o
   })
   this.carriage=carriage(live,L,m)
   this.positions=RACERS.map(()=>V())
   this.roll=marbles(live,env,post.bg.texture,new T.Vector2(width,height),aa>0,radius*L,(a,ball)=>{
     const shadow=contacts[a.id]
     const pose=this.poses[a.id]
     ball.visible=true
     ball.position.copy(pose.p)
     this.positions[a.id].copy(pose.p)
     if(pose.spin)ball.rotateX(2*Math.PI*pose.spin)
     shadow.visible=!pose.seat||pose.spin>=2
     shadow.position.copy(pose.p);shadow.position.y-=L*.068
     return true
   },{},grain>512)
   live.traverse(o=>{if(o.material?.uniforms?.pigment)o.visible=false})
   this.overview=camera.clone()
   this.phase=null;this.battle=null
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
     g.position.y=this.lift*(1-u*u*(3-2*u))
   })
   this.bake()
 }
 draw(race,time,seconds,waiting,selection){
   const {renderer,post,director,camera}=this
   const state=journey(race,seconds,waiting)
   const {phase,focus,forward}=state
   const close=p=>p==='finish'||p==='reload'
   const battle=phase==='race'&&selection||null
   if(this.battle!==battle||this.phase!==phase&&(close(phase)||close(this.phase))){
     camera.copy(this.overview)
     if(battle)battleCamera(camera,race.layout,battle)
     else if(close(phase)){
       const L=race.layout.L
       const eye=phase==='finish'?V(0,1,0).addScaledVector(forward,-state.shot.slope):V(.28,1,.65)
       camera.position.copy(focus).addScaledVector(eye.normalize(),400)
       camera.lookAt(focus)
       // Roll the portrait composition without moving the eye behind a rail.
       if(phase==='finish')camera.rotateZ(.16)
       camera.left=-L*.94;camera.right=-camera.left
       camera.top=camera.right*16/9;camera.bottom=-camera.top
       camera.updateProjectionMatrix()
       camera.updateMatrixWorld()
     }
     director.shot.copy(camera)
     director.window.set(0,0,1)
     this.bake()
   }
   this.phase=phase;this.battle=battle
   this.carriage(state)
   this.poses=[]
   for(const pose of state.balls)this.poses[pose.id]=pose
   for(const {rotor,center,id} of this.spinners){
     const pose=race.mills.find(m=>m.block.id===id)
     if(pose)rotor.quaternion.copy(pose.body.rotation())
     rotor.position.copy(center).add(this.groups[id].position)
   }
   this.roll(race)
   renderer.setRenderTarget(post.frame)
   renderer.render(this.live,close(phase)?camera:director.follow(race,time,state,battle));post.show(time)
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
