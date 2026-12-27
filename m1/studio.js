import * as T from 'three'

// Studio windows and warm practical lights reflected by all the polished parts.
export function studio(){
  const w=1024,h=w/2,px=new Uint16Array(w*h*4)
  function box(x,y,w,h){
    return Math.max(0,Math.min(1,(1-Math.max(Math.abs(x/w),Math.abs(y/h)))*20))
  }
  for(let j=0;j<h;j++) for(let i=0;i<w;i++){
    const u=i/w,v=j/h
    const sky=Math.max(0,v-.43)*.34
    const win=box(u-.18,v-.75,.086,.089)*5+box(u-.879,v-.61,.016,.12)*8+box(u-.65,v-.79,.11,.032)*5
    const fill=box(u-.37,v-.63,.035,.098)*2.5+box(u-.61,v-.53,.15,.012)*2
    const warm=box(u-.806,v-.73,.032,.19)*5+box(u-.08,v-.56,.036,.04)*3+box(u-.5,v-.36,.44,.04)*.23
    const stripe=1-.7*box((u*31)%1-.5,0,.025,1)
    const k=(j*w+i)*4
    const white=win*stripe+.018
    px[k]=T.DataUtils.toHalfFloat(sky+white+fill*.4+warm)
    px[k+1]=T.DataUtils.toHalfFloat(sky*1.18+white+fill*.76+warm*.54)
    px[k+2]=T.DataUtils.toHalfFloat(sky*1.4+white*.96+fill+warm*.18)
    px[k+3]=T.DataUtils.toHalfFloat(1)
  }
  const tex=new T.DataTexture(px,w,h,T.RGBAFormat,T.HalfFloatType)
  tex.mapping=T.EquirectangularReflectionMapping
  tex.minFilter=tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}

export function canvasMap(width,height,paint,colors=true){
  const c=document.createElement('canvas')
  c.width=width;c.height=height
  paint(c.getContext('2d'),width,height)
  const tex=new T.CanvasTexture(c)
  if(colors)tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=4
  return tex
}

export function grain(){
  return canvasMap(512,512,(ctx,w,h)=>{
    const data=ctx.createImageData(w,h)
    let state=23
    const roll=()=>((state=(1664525*state+1013904223)>>>0)/4294967296)
    for(let j=0;j<h;j++){
      const stripe=roll()*45
      for(let i=0;i<w;i++){
        const k=(j*w+i)*4
        const q=stripe+roll()*47+158
        data.data.set([q,q,q,255],k)
      }
    }
    ctx.putImageData(data,0,0)
  },false)
}

export function finishPass(renderer,width,height,rich){
  const hdr=renderer.extensions.has('EXT_color_buffer_float')
  const makeTarget=(antialias)=>new T.WebGLRenderTarget(width,height,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,
    samples:rich && antialias && renderer.capabilities.maxSamples>=4?4:0,
  })
  const bg=makeTarget(false),frame=makeTarget(true)
  // Retain both the studio lighting and the depth of the static workshop.
  bg.depthTexture=new T.DepthTexture(width,height,T.UnsignedIntType)
  const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{colorMap:{value:bg.texture},depthMap:{value:bg.depthTexture}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 v;uniform sampler2D colorMap,depthMap;
      void main(){gl_FragColor=texture2D(colorMap,v);gl_FragDepth=texture2D(depthMap,v).r;}`
  }))
  backdrop.frustumCulled=false
  backdrop.renderOrder=-100
  const scene=new T.Scene()
  const lens=new T.OrthographicCamera(-1,1,1,-1,0,2)
  const shader=new T.ShaderMaterial({
    uniforms:{daylight:{value:0},image:{value:frame.texture},aspect:{value:width/height}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 v;
      uniform sampler2D image;
      uniform float aspect,daylight;
      void main(){
        vec2 p=v-.5;
        // Tilt the plane of focus over the racers and let the distant mechanism soften.
        float blur=pow(smoothstep(.23,.54,abs(v.y-.495)),2.);
        vec2 radius=vec2(1.,aspect)*(.00015+blur*.011);
        vec3 col=texture2D(image,v).rgb;
        vec3 glow=vec3(0.);
        const int samples=${rich?12:4};
        if(blur>.001){
        for(int i=0;i<samples;i++){
          float a=float(i)*2.39996;
          vec2 d=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/float(samples));
          col+=texture2D(image,v+radius*d).rgb;
          glow+=max(vec3(0.),texture2D(image,v+d*vec2(.021,.012)).rgb-1.8);
        }
        col=col/float(samples+1)+glow*.12/float(samples);
        }
        // Window daylight shifts gradually between cool shade and honey.
        col*=vec3(1.)+daylight*vec3(.165,.032,-.18);
        col*=.86-.91*dot(p,p);
        col=max(vec3(0.),col-.008);
        col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);
        col=pow(clamp(col,0.,1.),vec3(.51));
        col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.019;
        gl_FragColor=vec4(col,1.);
      }
    `
  })
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
  return {bg,frame,backdrop,dispose(){shader.dispose();scene.children[0].geometry.dispose()},show(time=null){
    shader.uniforms.daylight.value=time===null?0:Math.sin(time*Math.PI/180)
    renderer.setRenderTarget(null)
    renderer.render(scene,lens)
  }}
}
