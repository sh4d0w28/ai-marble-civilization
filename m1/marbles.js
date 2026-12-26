import * as T from 'three'
import {basis, RADIUS, DROP} from './track.js'
import {canvasMap} from './studio.js'
import {RACERS} from '../league.js'

const vs=`
varying vec3 local,positionW,normalW;
void main(){
  vec4 world=modelMatrix*vec4(position,1.);
  positionW=world.xyz;
  local=position;
  normalW=mat3(modelMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*world;
}`
const fs=`
varying vec3 local,positionW,normalW;
uniform vec3 pigment;
uniform vec3 accent;
uniform sampler2D backdrop;
uniform sampler2D studio;
uniform float style;
uniform vec2 viewport;
#ifdef NEIGHBORS
uniform vec3 centers[8];
uniform vec3 colors[8];
uniform float radius;
#endif
const float PI=3.14159265;
vec3 env(vec3 v){
  vec2 coord=vec2(atan(v.z,v.x)/(2.*PI)+.5,asin(clamp(v.y,-1.,1.))/PI+.5);
  return texture2D(studio,coord).rgb;
}
void main(){
  vec3 eye=normalize(cameraPosition-positionW);
  #ifdef POLISHED
  eye=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
  #endif
  vec3 n=normalize(normalW);
  vec3 r=reflect(-eye,n);
  vec3 q=normalize(local);
  vec3 vn=mat3(viewMatrix)*n;
  float v=clamp(dot(eye,n),0.,1.);
  float fres=.05+.95*pow(1.-v,4.5);
  vec2 uv=gl_FragCoord.xy/viewport;
  vec3 floorColor=texture2D(backdrop,uv-vn.xy*vec2(.066,.037)*(1.4-v)).rgb;
  // Thin outer rim and twisting pigment ribbons within the glass.
  float angle=atan(q.z,q.x)+style;
  float swirl=q.y+.33*sin(3.*angle+2.*q.y)*length(q.xz)+.13*sin(4.*q.x+5.*q.z);
  float bright=smoothstep(-.045,.05,swirl+.02)-smoothstep(.14,.21,swirl);
  float stripe=1.-smoothstep(.012,.038,abs(swirl+.094));
  float fine=1.-smoothstep(.003,.019,abs(swirl-.27));
  vec3 body=mix(pigment,accent,bright*.75+stripe*.72+fine*.56);
  vec3 sun=normalize(vec3(-.6,.82,-.45));
  float nl=dot(n,sun);
  float band=.57+.4*sin(8.*swirl+2.);
  float brightness=.17+.98*max(nl,0.)+.36*band;
  brightness*=.58+.47*smoothstep(.18,.86,v);
  float caustic=pow(max(0.,dot(n,normalize(eye*.47-sun*.8))),7.);
  vec3 col=body*brightness+pigment*caustic*2.1;
  col+=vec3(.94,.99,1.)*.22*caustic*caustic;
  col=mix(floorColor*.65+pigment*.17,col,smoothstep(.18,.53,v));
  col*=.42+.58*smoothstep(.27,.52,v);
  col+=pigment*.38*exp(-abs(v-.26)*34.);
  vec3 studioLight=env(r);
  #ifdef NEIGHBORS
  // Trace one reflection ray against the other rolling spheres.
  float nearest=8.;
  for(int i=0;i<8;i++){
    vec3 ray=centers[i]-positionW;
    float b=dot(ray,r);
    float disc=b*b-dot(ray,ray)+radius*radius;
    if(disc>0.){
      float hit=b-sqrt(disc);
      if(hit>.004 && hit<nearest){
        nearest=hit;
        vec3 otherNormal=(hit*r-ray)/radius;
        studioLight=colors[i]*(.38+.91*max(0.,dot(sun,otherNormal)))+env(reflect(r,otherNormal))*.16;
      }
    }
  }
  #endif
  col=col*(1.-fres)+studioLight*(.116+fres*.88);
  col+=vec3(1.,.9,.72)*pow(max(0.,dot(r,sun)),170.)*4.;
  col+=vec3(.65,.84,1.)*pow(max(0.,dot(r,normalize(vec3(.33,.75,-.68)))),50.)*.55;
  col+=vec3(.62,.78,.82)*pow(1.-v,4.)*.34;
  #ifdef POLISHED
  // Trace through both interfaces of a unit glass sphere (n = 1.51).
  vec3 ray=refract(-eye,n,1./1.51);
  vec3 exitPoint=n-2.*dot(n,ray)*ray;
  vec3 transmitted=refract(ray,-exitPoint,1.51);
  vec2 shift=(mat3(viewMatrix)*(exitPoint+.82*transmitted)).xy;
  vec3 through=texture2D(backdrop,uv+shift*vec2(.027,.0152)).rgb;
  float edge=smoothstep(.1,.45,v)*(1.-smoothstep(.48,.89,v));
  col=mix(col,through*(pigment*.8+.31),.53*edge);
  float glint=pow(max(0.,dot(r,normalize(vec3(-.4,.82,.36)))),95.);
  col+=glint*vec3(2.6,2.4,2.1)+pow(1.-v,3.)*vec3(.27,.23,.17);
  #endif
  gl_FragColor=vec4(col,1.);
}`
export function marbles(scene,studio,backdrop,viewport,rich,radius=RADIUS,transfer,course,polished=false){
  const diameter=2*radius
  const footprint=course?radius/.456:1
  const sphere=new T.SphereGeometry(diameter/2,80,48)
  const oval=canvasMap(128,128,(c)=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    for(const [k,v] of [[0,1],[.19,.99],[.48,.79],[.68,.28],[1,0]])g.addColorStop(k,'rgba(0,0,0,'+v+')')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const fade=canvasMap(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    for(const [k,v] of [[0,1],[.32,.65],[.55,.25],[1,0]])g.addColorStop(k,'rgba(255,255,255,'+v+')')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const objects=[]
  const centers=RACERS.map(()=>new T.Vector3())
  const colors=RACERS.map(r=>new T.Color(r.color))
  for(const {id} of RACERS){
    const pigment=new T.Color(RACERS[id].color)
    const glass=new T.ShaderMaterial({defines:{...(rich?{NEIGHBORS:1}:{}),...(polished?{POLISHED:1}:{})},vertexShader:vs,fragmentShader:fs,uniforms:{
      centers:{value:centers},colors:{value:colors},radius:{value:radius},
      studio:{value:studio},backdrop:{value:backdrop},viewport:{value:viewport},style:{value:id*1.7},
      pigment:{value:pigment},accent:{value:new T.Color(id===5?0xb67b28:0xfff5dc)}
    }})
    const ball=new T.Mesh(sphere,glass)
    scene.add(ball)
    const contact=new T.Mesh(new T.PlaneGeometry(1.91,1.91),
      new T.MeshBasicMaterial({map:oval,depthWrite:false,transparent:true}))
    scene.add(contact)
    const light=new T.Mesh(new T.PlaneGeometry(1.12,.63),new T.MeshBasicMaterial({
      color:pigment,map:fade,depthWrite:false,transparent:true,opacity:.48,blending:T.AdditiveBlending
    }))
    scene.add(light)
    objects.push({ball,contact,light})
  }
  const axes=new T.Matrix4()
  return trial=>{
    for(const entry of trial.balls){
      const {id,b,s,d,p}=entry
      const {ball,contact,light}=objects[id]
      centers[id].copy(p)
      ball.visible=contact.visible=light.visible=s<13
      ball.position.copy(p)
      ball.quaternion.copy(b.rotation())
      if(transfer && transfer(entry,ball)){
        centers[id].copy(ball.position)
        contact.visible=light.visible=false
        continue
      }
      // Project the contact patch onto the bank, letting it soften during free fall.
      if(entry.feeding){contact.visible=light.visible=false;continue}
      const station=!course?.section&&Math.abs(s-DROP)<.07?DROP+(s<DROP?-.071:.071):s
      const {center,right,fwd,normal}=(course?.basis??basis)(station,d,entry.route)
      const lift=Math.max(0,p.y-center.y-radius)
      contact.quaternion.setFromRotationMatrix(axes.makeBasis(right,fwd.negate(),normal))
      contact.position.copy(center).addScaledVector(normal,.028)
      contact.material.opacity=.91/(1+3*lift)
      contact.scale.setScalar(footprint*(1+lift*.42))
      light.scale.setScalar(footprint)
      light.material.opacity=.43/(1+5*lift)
      light.position.copy(contact.position).addScaledVector(normal,.016).addScaledVector(right,.31*footprint).addScaledVector(fwd,-.38*footprint)
      light.quaternion.copy(contact.quaternion)
    }
  }
}
