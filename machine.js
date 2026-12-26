import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { enamel } from './enamel.js'
import { RADIUS } from './physics.js'
import { RACERS } from './league.js'

const vertexShader = `
varying vec3 N, local, world;
void main(){
  N=normalize(normalMatrix*normal);
  local=position;
  vec4 wp=modelMatrix*vec4(position,1.);
  world=wp.xyz;
  gl_Position=projectionMatrix*viewMatrix*wp;
}`

// A dark studio with strip lights, a tall softbox and a warm bounce from below.
const studio = `
varying vec3 N, local, world;
float box(vec2 p,vec2 size,float blur){
  vec2 d=abs(p)-size;
  return 1.-smoothstep(-blur,blur,max(d.x,d.y));
}
vec3 reflection(vec3 n){
  vec3 r=reflect(vec3(0.,0.,-1.),n);
  vec2 q=mat2(.92,-.392,.392,.92)*r.xy;
  float front=smoothstep(-.32,.16,r.z);
  float window=box(q-vec2(-.28,.59),vec2(.35,.115),.028);
  window+=box(q-vec2(-.28,.8),vec2(.35,.039),.014);
  window*=.45+.55*smoothstep(.0,.025,abs(q.x+.22));
  float strip=box(q-vec2(.82,.04),vec2(.045,.51),.025);
  vec3 c=vec3(1.,.984,.92)*window+vec3(.72,.92,1.)*strip*.8;
  c+=vec3(1.,.8,.52)*box(q+vec2(.05,.89),vec2(.65,.024),.024)*.62;
  return c*front+vec3(.6,.92,1.)*.46*pow(max(0.,dot(r,normalize(vec3(.3,.9,-.8)))),28.);
}
`
const marbleShader=studio+`
uniform vec3 pigment;
uniform float style;
void main(){
  vec3 n=normalize(N);
  vec3 p=normalize(local);
  // Each core has a different twist and ribbon spacing inside the clear shell.
  float wave=sin(p.x*(3.+mod(style,3.))+p.z*2.3+style*2.5);
  float vein=p.y+.31*wave+.12*sin(p.z*6.+p.y*2.+style);
  float thickness=.06+.034*cos(style*3.);
  float line=1.-smoothstep(thickness,thickness+.025,abs(vein));
  line+=.7*(1.-smoothstep(.021,.042,abs(vein-.16)));
  vec3 cream=style==5.?vec3(.65,.31,.06):vec3(1.,.98,.84);
  vec3 color=mix(pigment,cream,line*.93);
  float lambert=dot(n,normalize(vec3(-.48,.69,.57)));
  float edge=1.-n.z;
  vec3 col=color*(.47+.69*max(lambert,0.)+.25*wave*.45);
  float caustic=exp(-32.*pow(abs(length(n.xy+vec2(-.11,.27))-.96),2.));
  col+=color*.63*caustic*max(0.,-n.y);
  col+=vec3(.9,.99,1.)*.44*pow(edge,3.)+.09*pow(max(lambert,0.),6.);
  col+=1.35*reflection(n);
  col+=vec3(1.)*pow(max(0.,dot(n,normalize(vec3(-.35,.31,.89)))),210.);
  gl_FragColor=vec4(col,1.);
}`
function material(color,base=1){
  return new T.ShaderMaterial({
    uniforms:{pigment:{value:new T.Color(color).convertLinearToSRGB()},base:{value:base}},
    vertexShader,
    fragmentShader:studio+`
    uniform vec3 pigment;
    uniform float base;
    void main(){
      vec3 n=normalize(N);
      vec3 r=reflect(vec3(0.,0.,-1.),n);
      float k=world.x*.8+world.y*.49+r.x*5.+r.y*6.;
      float band=sin(k)*.2+sin(k*2.67)*.12+cos(k*.41)*.09;
      float light=.66+.33*dot(n,vec3(-.4,.61,.68))+band;
      vec3 col=pigment*light*base+reflection(n)*.75;
      col+=vec3(.98,.84,.56)*pow(max(dot(n,normalize(vec3(-.45,.65,.62))),0.),14.)*.7;
      col+=.16*vec3(1.,.96,.85)*pow(max(0.,sin(k*1.5)),8.);
      gl_FragColor=vec4(col,1.);
    }`
  })
}
function lathe(r,h,bevel){
  const b=Math.min(r*.8,bevel)
  return new T.LatheGeometry([[0,0],[r,0],[r,h-b],[r-b*.3,h-b*.28],[r-b,h],[0,h]]
    .map(([x,y])=>new T.Vector2(x,y)),48).rotateX(Math.PI/2)
}
function arm(length,r,h){
  const outline=new T.Shape()
  const b=r*.27
  outline.absarc(0,0,r-b,Math.PI/2,Math.PI*1.5,false)
  outline.absarc(length,0,r-b,-Math.PI/2,Math.PI/2,false)
  outline.closePath()
  return new T.ExtrudeGeometry(outline,{depth:h-b,bevelThickness:b,bevelSize:b,bevelSegments:4,curveSegments:12})
}
// Combine the fixed parts of each mechanism by material to limit draw calls.
function assembly(scene,x,y){
  const group=new T.Group()
  group.position.set(x,-y,0)
  scene.add(group)
  const batches=new Map()
  function add(geo,mat,x,y,z,angle=0){
    if(!batches.has(mat))batches.set(mat,[])
    const g=geo.index?geo.toNonIndexed():geo
    batches.get(mat).push(g.rotateZ(angle).translate(x,y,z))
  }
  return {
    pin:(x,y,z,r,h,mat,b=.045)=>add(lathe(r,h,b),mat,x,y,z),
    bar:(x,y,z,l,r,h,a,mat)=>add(arm(l,r,h),mat,x,y,z,a),
    finish(){
      for(const [mat,parts] of batches)group.add(new T.Mesh(mergeGeometries(parts),mat))
      return group
    }
  }
}
function contactMap(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d')
  const g=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [p,c] of [[0,'#000f'],[.52,'#000e'],[.72,'#0006'],[1,'#0000']])g.addColorStop(p,c)
  ctx.fillStyle=g
  ctx.fillRect(0,0,128,128)
  return new T.CanvasTexture(canvas)
}

export function machine(canvas,race){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
  const camera=new T.OrthographicCamera(-5.4,5.4,9.6,-9.6,.1,60)
  camera.position.set(0,-7.6,24)
  const scene=new T.Scene()
  const print=new T.CanvasTexture(enamel(race))
  print.colorSpace=T.SRGBColorSpace
  const board=new T.Mesh(new T.PlaneGeometry(10.8,19.2),new T.MeshBasicMaterial({map:print}))
  board.position.y=-7.6
  scene.add(board)
  const gold=material('#e7ae53'),lightGold=material('#ffdb87'),black=material('#243136'),bronze=material('#a05823')
  const mint=new T.MeshBasicMaterial({color:0x99ffe4})
  const dark=new T.MeshBasicMaterial({color:0x091619})
  const shadowMat=new T.MeshBasicMaterial({map:contactMap(),transparent:true,depthWrite:false})
  const shadowGeo=new T.PlaneGeometry(1.43,1.43)
  const fixed=assembly(scene,0,0)
  for(const {x,y,r} of race.pegs){
    fixed.pin(x,-y,.01,r+.055,.08,black)
    fixed.pin(x,-y,.09,r,.24,gold,.048)
    fixed.pin(x,-y,.34,r*.55,.045,bronze,.015)
    fixed.pin(x,-y,.39,r*.38,.02,lightGold,.015)
  }
  for(const {x1,y1,x2,y2,r} of race.rails){
    const a=Math.atan2(y1-y2,x2-x1)
    const l=Math.hypot(x2-x1,y2-y1)
    fixed.bar(x1,-y1-.035,.04,l,r+.045,.09,a,black)
    fixed.bar(x1,-y1,.15,l,r,.26,a,gold)
    fixed.bar(x1,-y1,.42,l,.047,.029,a,bronze)
    fixed.bar(x1,-y1,.45,l,.022,.014,a,lightGold)
    fixed.pin(x2,-y2,.48,.065,.034,lightGold,.02)
  }
  fixed.finish()
  const wheels=race.rotors.map(({x,y,length,r,arms})=>{
    const wheel=assembly(scene,x,y)
    wheel.pin(0,0,.06,.48,.09,black)
    wheel.pin(0,0,.15,.40,.07,bronze)
    for(let i=0;i<arms;i++){
      const a=i*Math.PI*2/arms
      const c=Math.cos(a),s=Math.sin(a)
      wheel.bar(0,0,.14,length,r+.06,.1,a,black)
      wheel.bar(0,0,.24,length,r,.14,a,bronze)
      wheel.bar(0,0,.38,length,r,.11,a,lightGold)
      wheel.bar(.43*c,.43*s,.49,length-.66,.058,.025,a,black)
      wheel.bar(.45*c,.45*s,.52,length-.7,.017,.012,a,mint)
      wheel.pin(length*c,length*s,.49,r*.67,.057,gold,.033)
      wheel.pin(length*c,length*s,.55,r*.34,.032,black,.016)
    }
    wheel.pin(0,0,.5,.35,.072,gold)
    wheel.pin(0,0,.58,.264,.09,black,.024)
    wheel.pin(0,0,.67,.204,.025,lightGold,.022)
    wheel.pin(0,0,.70,.139,.055,bronze)
    wheel.pin(0,0,.76,.082,.012,mint)
    return wheel.finish()
  })
  const sphere=new T.SphereGeometry(RADIUS,52,32)
  const racers=RACERS.map(({id,color})=>{
    const material=new T.ShaderMaterial({vertexShader,fragmentShader:marbleShader,uniforms:{
      pigment:{value:new T.Color(color).convertLinearToSRGB()},style:{value:id},
    }})
    const ball=new T.Mesh(sphere,material)
    const shadow=new T.Mesh(shadowGeo,shadowMat)
    scene.add(ball,shadow)
    return {ball,shadow}
  })
  function resize(){
    const width=Math.min(1440,Math.round(canvas.clientWidth*Math.max(1.5,devicePixelRatio)))
    renderer.setSize(width,Math.round(width*16/9),false)
  }
  resize()
  new ResizeObserver(resize).observe(canvas)
  return function render(race){
    race.rotors.forEach((rot,i)=>wheels[i].rotation.z=-rot.angle)
    for(const {id,x,y,angle} of race.balls){
      const {ball,shadow}=racers[id]
      const scale=Math.min(1,Math.max(0,(15.83-y)/.46))
      shadow.visible=ball.visible=scale>0
      ball.scale.setScalar(scale)
      shadow.scale.setScalar(scale)
      shadow.position.set(x+.057,-y-.099,.025)
      ball.position.set(x,-y,.48)
      ball.rotation.set(y*.87,x*.68,-angle,'ZXY')
    }
    renderer.render(scene,camera)
  }
}
