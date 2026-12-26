import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap,grain } from './studio.js'
import { buildTrack } from './track.js'

export function workshop(scene,drive){
  const brushed=grain()
  const metal=(color,roughness=.26,metalness=.92)=>new T.MeshStandardMaterial({
    color,roughness,metalness,roughnessMap:brushed,side:T.DoubleSide
  })
  const mat={
    gold:metal(0xe7aa53,.36),rail:metal(0xffd785,.235),
    copper:metal(0xab5c2c,.36),iron:metal(0x494843,.46),
    dark:metal(0x172229,.46,.72),wall:metal(0x12262d,.36,.53),
    steel:metal(0xb5b5a4,.29),base:metal(0x0b171d,.65,.35),
    light:new T.MeshBasicMaterial({color:new T.Color(5.5,2.38,.44)}),
    ice:new T.MeshBasicMaterial({color:new T.Color(.27,2.38,2.06)})
  }
  let batches=new Map()
  function part(geo,m,x=0,y=0,z=0,a=0){
    const g=geo.index?geo.toNonIndexed():geo
    g.rotateY(a).translate(x,y,z)
    if(!batches.has(m))batches.set(m,[])
    batches.get(m).push(g)
  }
  function box(x,y,z,w,h,d,m,b=0,a=0){
    part(b?new RoundedBoxGeometry(w,h,d,1,b):new T.BoxGeometry(w,h,d),m,x,y,z,a)
  }
  function cyl(x,y,z,r,h,m,sides=32){
    part(new T.CylinderGeometry(r,r,h,sides),m,x,y,z)
  }
  function rim(x,y,z,r,b,m){
    part(new T.TorusGeometry(r,b,8,72).rotateX(-Math.PI/2),m,x,y,z)
  }
  function bolt(x,y,z,r){
    cyl(x,y,z,r,.046,mat.steel,6)
    cyl(x,y+.025,z,r*.48,.006,mat.dark,6)
  }
  const halo=canvasMap(128,128,(ctx)=>{
    const gradient=ctx.createRadialGradient(64,64,0,64,64,64)
    for(const [k,c] of [[0,'#ffff'],[.14,'#fff6'],[.45,'#fff2'],[1,'#fff0']])gradient.addColorStop(k,c)
    ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
  })
  function glow(x,y,z,r,color,opacity){
    const sprite=new T.Sprite(new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,color,opacity,transparent:true,depthWrite:false}))
    sprite.position.set(x,y,z)
    sprite.scale.setScalar(r)
    scene.add(sprite)
  }

  function ring(x,y,z,r,w,h,m){
    const q=new T.Shape()
    q.absarc(0,0,r,0,2*Math.PI,false)
    const hole=new T.Path()
    hole.absarc(0,0,r-w,0,Math.PI*2,true)
    q.holes.push(hole)
    const b=Math.min(.022,w/5,h/5)
    const g=new T.ExtrudeGeometry(q,{depth:h,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:40})
    part(g.rotateX(-Math.PI/2),m,x,y,z)
  }

  function gear(x,y,z,r,n,phase,finish=mat.gold){
    const stationary=batches
    if(drive)batches=new Map()
    const t=Math.min(r*.17,.22)
    const root=r*.904
    ring(x,y,z,root,.165*r,t,finish)
    rim(x,y+t+.008,z,r*.78,.016,mat.rail)
    rim(x,y+t+.012,z,r*.879,.009,mat.iron)
    rim(x,y+t+.012,z,r*.753,.009,mat.copper)
    for(let i=0;i<n;i++){
      const a=2*Math.PI*i/n+phase
      const d=r*.94
      box(x+Math.sin(a)*d,y+t*.5,z+Math.cos(a)*d,Math.PI*r/n*.98,t,r*.145,finish,.023,a)
    }
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3+phase
      const dx=Math.sin(a)*r,dz=Math.cos(a)*r
      box(x+dx*.48,y+t*.44,z+dz*.48,r*.148,t*.88,r*.66,finish,.03,a)
      box(x+dx*.509,y+t*.9,z+dz*.509,r*.065,.018,r*.33,mat.iron,.008,a)
      bolt(x+dx*.815,y+t+.012,z+dz*.815,r*.032)
    }
    cyl(x,y-.15,z,r*.265,.64,mat.iron)
    cyl(x,y+t*.5,z,r*.31,t+.04,finish)
    cyl(x,y+t+.053,z,r*.235,.1,mat.dark)
    rim(x,y+t+.1,z,r*.213,.02,mat.rail)
    cyl(x,y+t+.12,z,r*.148,.12,mat.copper)
    bolt(x,y+t+.204,z,r*.092)
    if(drive){
      // Bake each cog in local coordinates, leaving its fixed housing in the backdrop.
      const wheel=new T.Group()
      wheel.position.set(x,y,z)
      for(const [m,parts] of batches){
        const geo=mergeGeometries(parts).translate(-x,-y,-z)
        wheel.add(new T.Mesh(geo,m))
        for(const part of parts)part.dispose()
      }
      batches=stationary
      drive(wheel,r,n)
    }
  }
  function escapement(x,y,z,r){
    cyl(x,y-.83,z,r*1.06,1.03,mat.base,80)
    rim(x,y-.27,z,r*1.04,.091,mat.copper)
    rim(x,y-.22,z,r*1.11,.03,mat.rail)
    ring(x,y-.23,z,r*1.035,.22,.074,mat.dark)
    for(let i=0;i<72;i++){
      const a=i*Math.PI/36,major=i%6===0
      const d=r*(major?.98:1)
      box(x+d*Math.sin(a),y-.147,z+d*Math.cos(a),major?.038:.021,.022,major?.16:.066,major?mat.light:mat.gold,0,a)
    }
    cyl(x,y-.28,z,r*.65,.14,mat.iron,64)
    rim(x,y-.17,z,r*.60,.033,mat.copper)
    rim(x,y-.155,z,r*.52,.024,mat.gold)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6+.22
      cyl(x+Math.sin(a)*r*.42,y-.208,z+Math.cos(a)*r*.42,.117,.027,mat.dark,16)
    }
    gear(x,y,z,r*.912,36,.185)
  }

  // A recessed mechanism below the bridge. The main gears sit in turned housings.
  box(0,-3.12,0,34,.6,46,mat.base)
  for(let i=-10;i<=10;i++){
    box(i,-2.73,0,.93,.34,38,mat.dark,.052)
    if(i%3===0)box(i+.36,-2.54,0,.04,.04,38,mat.copper)
  }
  for(let i=-8;i<9;i++){
    const z=i*2.23
    box(0,-2.35,z,24,.44,.54,mat.iron,.069)
    box(0,-2.104,z,24,.04,.36,mat.dark)
    for(let j=-4;j<=4;j++)bolt(j*2,-2.06,z,.108)
  }
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const x=side*(5.16+i*.4)
      const y=-1.05+i*.22
      const pipe=new T.CylinderGeometry(.135,.135,37,18).rotateX(Math.PI/2)
      part(pipe,i===2?mat.gold:mat.copper,x,y,0)
      for(let j=-7;j<=6;j++){
        part(new T.CylinderGeometry(.177,.177,.18,18).rotateX(Math.PI/2),mat.iron,x,y,j*2.7)
      }
    }
    for(let j=-6;j<6;j++){
      const x=side*6.93,z=j*3.5
      box(x,.12,z,.98,.71,3.38,mat.wall,.1)
      box(x,.5,z,.29,.025,3,mat.copper)
      box(x,.52,z,.105,.025,2.6,mat.light)
      glow(x,.7,z,2,0xff7f21,.75)
    }
  }
  // Exposed secondary pinions at the edges of the shot.
  for(const p of [[-4.8,-.82,-2.2,1.15],[4.85,-1.14,-1.1,1.13],[-4.2,-1.46,4.98,1.66],[4.25,-1.73,6.04,1.62],[1.2,.16,-10.9,2.08],[-5,.016,-9.35,1.32]]){
    gear(...p,22,.23,mat.copper)
  }
  escapement(-2.56,.24,-5.85,2.22)
  escapement(2.57,-.24,1.03,2)
  escapement(-2.28,-1.03,7.86,1.93)
  // Matching bearings join the elevated side rails to the machine bed.
  for(const [x,z,y] of [[-4.72,-3.65,.53],[4.76,3.4,-.65],[-.3,-8.6,1.06],[-.1,5.9,-1.28],[4.65,-8.06,1.06]]){
    cyl(x,y-1.1,z,.43,2,mat.copper)
    cyl(x,y,z,.49,.17,mat.dark)
    rim(x,y+.1,z,.36,.047,mat.gold)
    bolt(x,y+.11,z,.23)
  }
  buildTrack({part,mat,box,cyl,bolt,glow})
  for(const [m,geos] of batches){
    const geometry=mergeGeometries(geos)
    const mesh=new T.Mesh(geometry,m)
    mesh.castShadow=mesh.receiveShadow=!m.isMeshBasicMaterial
    scene.add(mesh)
    for(const g of geos)g.dispose()
  }
}
