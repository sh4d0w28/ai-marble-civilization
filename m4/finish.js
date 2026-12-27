import * as T from 'three'
import {canvasMap} from '../m1/studio.js'
import {dice} from './feeder.js'

// A sawn plank crosses growth rings at a shallow angle. Periodic warping
// carries the fibers around bends without a seam where the texture repeats.
let maple
export function quarterSawn(){
  if(maple)return maple
  const random=dice(5317),tau=2*Math.PI
  maple=canvasMap(1024,512,(ctx,w,h)=>{
    const image=ctx.createImageData(w,h)
    const pores=Array.from({length:h},()=>random()-.5)
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const u=i*tau/w,v=j*tau/h
      const grain=v+.04*Math.sin(2*u+Math.sin(v*3))+.013*Math.sin(4*u+v*2)+.007*Math.cos(7*u-v*4)
      const ring=16*grain+1.3*Math.sin(grain*4+Math.sin(u))+.34*Math.sin(12*grain-u)
      const latewood=(.5+.5*Math.sin(ring))**8
      const ray=Math.cos(grain*97+Math.sin(3*ring)+.7*Math.sin(5*u))
      const fleck=pores[Math.round((grain/tau+1)*h)%h]*(.5+.5*Math.sin(6*u+ring))
      const glow=230+9*Math.sin(3*grain)+6*Math.sin(ring-2)-20*latewood+5*ray+19*fleck+12*(random()-.5)
      const k=(j*w+i)*4
      image.data.set([glow+4,glow,glow-4-6*latewood,255],k)
    }
    ctx.putImageData(image,0,0)
  })
  return maple
}

// The camera is orthographic. Nearby steps in the captured depth field
// darken the corners of cuts, without shading distant tiers against each
// other. Store that result once per fixed set, outside the animation loop.
export function bakeContact(renderer,post,camera){
  const {bg}=post
  const target=bg.clone()
  target.depthTexture=null
  target.depthBuffer=false
  const mat=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{lit:{value:bg.texture},depth:{value:bg.depthTexture},span:{value:camera.far-camera.near},
      scale:{value:new T.Vector2(1/(camera.right-camera.left),1/(camera.top-camera.bottom))}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 v;
      uniform sampler2D lit,depth;
      uniform float span;
      uniform vec2 scale;
      void main(){
        float center=texture2D(depth,v).r;
        float sum=0.;
        for(int i=0;i<12;i++){
          float a=float(i)*2.399963;
          float r=.08+.36*float(i)/11.;
          vec2 d=r*scale*vec2(sin(a),cos(a));
          float nearZ=(center-texture2D(depth,v+d).r)*span;
          float farZ=(center-texture2D(depth,v-d).r)*span;
          float stepZ=max(nearZ,farZ);
          sum+=smoothstep(.035,.35,nearZ+farZ)*(1.-smoothstep(.58,2.4,stepZ));
        }
        vec3 col=texture2D(lit,v).rgb;
        // A broad window with soft mullion shadows across the tabletop.
        vec2 w=(v-.5)/scale;
        float u=w.x+.48*w.y+center*8.;
        float beam=smoothstep(-13.,-3.,u)*(1.-smoothstep(7.,17.,u));
        float frame=1.-smoothstep(.1,1.8,abs(u-4.));
        float crossbar=1.-smoothstep(.3,2.,abs(w.y-.38*w.x+6.));
        float shade=beam*(1.-.38*max(frame,crossbar));
        col*=mix(vec3(.62,.71,.86),vec3(1.21,1.13,1.02),shade);
        gl_FragColor=vec4(col*(1.-vec3(.047,.051,.056)*sum),1.);
      }`
  })
  const plane=new T.Mesh(post.backdrop.geometry,mat)
  plane.frustumCulled=false
  post.backdrop.material.uniforms.colorMap.value=target.texture
  function bake(){
    renderer.setRenderTarget(target)
    renderer.render(plane,camera)
  }
  bake.dispose=()=>{target.dispose();mat.dispose()}
  return bake
}
