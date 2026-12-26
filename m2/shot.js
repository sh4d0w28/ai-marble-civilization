import '@fontsource-variable/oswald'
import '@fontsource/ibm-plex-mono/latin-500.css'
import * as T from 'three'
import {init,RADIUS} from './motion.js'
import {overlay} from './hud.js'
import {play,toggleSound} from '../sound.js'
import {Season} from './season.js'
import {studio,finishPass} from '../m1/studio.js'
import {machine} from './machine.js'
import {marbles} from '../m1/marbles.js'

const params=new URLSearchParams(location.search)
const canvas=document.querySelector('canvas')
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(60,9/16,.25,80)
const shots={
  start:[[1.4,11.1,-2.3],[.51,2.2,-8.21],65],
  race:[[0,13.5,11.2],[0,.25,.27],60],
  macro:[[1.3,5.14,8.8],[-1.65,.13,2.35],62],
  drop:[[-3.55,5.65,1.9],[.28,1,-2.45],63],
  finish:[[1.1,8.6,12],[.06,-.43,5.33],64],
  overhead:[[0,17.8,2.6],[0,.1,-.48],60],
  lift:[[4,10.9,15.5],[5.22,1.9,7.9],55],
  transit:[[6,21,8],[4.52,3,-.7],67],
  reload:[[2,20.5,-5.5],[2.08,3.6,-9.68],65],
}
function view(state){
  const t=state.liftTime
  if(t>6.05)return 'reload'
  if(t>4.84)return 'transit'
  if(t>1)return 'lift'
  if(params.get('shot')==='overhead')return 'overhead'
  if(state.heat.rescues&&state.heat.events.some(e=>e.type==='eject'&&e.s<2&&state.heat.time-e.t<1.5))return 'race'
  const leader=state.heat.order()[0].s
  if(leader< -8.9)return 'start'
  if(params.get('shot')==='macro'){
    if(leader>=-6.8&&leader< -3.35)return 'drop'
    if(leader>=.4&&leader<3)return 'macro'
  }
  return leader<4.5?'race':'finish'
}
const manual=params.has('manual')
const rich=params.get('quality')==='rich'
const seed=manual?Number(params.get('seed')||1):crypto.getRandomValues(new Uint32Array(1))[0]
let storage=null
if(!manual)try{storage=localStorage}catch{}
const sounds={glass:'glass',rotor:'peg',post:'peg',divider:'peg',landing:'gate',wall:'peg',gate:'gate',finish:'finish',eject:'gate'}
async function render(){
  await init()
  const out=canvas.getContext('2d',{alpha:false})
  const renderer=new T.WebGLRenderer({antialias:false,alpha:false})
  const width=Math.min(canvas.clientWidth<500?720:1080,Math.max(540,Math.ceil(canvas.clientWidth*devicePixelRatio/9)*9))
  const height=width*16/9
  canvas.width=width;canvas.height=height
  renderer.setSize(width,height,false)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  scene.background=new T.Color(0x051011)
  scene.fog=new T.FogExp2(0x09151c,.009)
  const env=studio()
  scene.environment=env
  scene.environmentIntensity=.62
  const sun=new T.DirectionalLight(0xffe4bb,2.24)
  sun.position.set(-7,10,-4)
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.1,far:36})
  sun.shadow.normalBias=.016
  sun.shadow.bias=-.00018
  sun.shadow.radius=2.5
  scene.add(sun)
  const fill=new T.HemisphereLight(0xb6e4ff,0x7f4126,.24)
  scene.add(fill)
  for(const [x,y,z,color,power] of [[-4,3,4,0xffaa47,14],[3.3,3,-4,0x86e7ff,19],[3.5,2,3.5,0xff922f,15],[-4,3,-6,0xff932d,22]]){
    const lamp=new T.PointLight(color,power,8,2)
    lamp.position.set(x,y,z)
    scene.add(lamp)
  }
  const post=finishPass(renderer,width,height,rich)
  const live=new T.Scene()
  live.environment=env
  live.environmentIntensity=.74
  const mech=machine(scene,live)
  const movingSun=sun.clone()
  movingSun.castShadow=false
  live.add(post.backdrop,movingSun,fill.clone())
  const roll=marbles(live,env,post.bg.texture,new T.Vector2(width,height),rich,RADIUS,mech.transfer)
  const records=[],audio=[]
  let state,angle='',cursor=0,previous
  function draw(seconds){
    if(!state||seconds<state.age-1e-6){
      state?.free()
      records.length=audio.length=0
      state=new Season({storage,seed,report:r=>{if(manual)records.push(r)}})
    }
    state.advance(seconds)
    const trial=state.heat
    if(previous!==trial){cursor=0;previous=trial}
    const current=view(state)
    if(angle!==current){
      angle=current
      const [pos,aim,fov]=shots[angle]
      camera.position.fromArray(pos)
      camera.lookAt(...aim)
      camera.fov=fov
      camera.updateProjectionMatrix()
      renderer.setRenderTarget(post.bg)
      renderer.render(scene,camera)
    }
    mech.update(state)
    roll(trial)
    renderer.setRenderTarget(post.frame)
    renderer.render(live,camera)
    post.show()
    out.drawImage(renderer.domElement,0,0)
    if(params.get('hud')!=='0')overlay(out,state)
    while(cursor<trial.events.length){
      const e=trial.events[cursor++]
      const kind=sounds[e.type]
      if(!kind)continue
      if(manual)audio.push({t:state.age-state.reset-trial.time+e.t,id:e.id,kind})
      else if(e.t>trial.time-.1)play(kind,e.id,.62)
    }
  }
  await Promise.all([document.fonts.load('650 28px "Oswald Variable"'),document.fonts.load('500 21px "IBM Plex Mono"')])
  draw(0)
  if(manual)window.trialDemo={
    draw,rich,records,audio,status:()=>({angle,reset:state.reset,round:state.round}),
    positions:()=>state.heat.balls.map(b=>{
      const v=b.p.clone().project(camera)
      return {id:b.id,x:(v.x+1)/2,y:(1-v.y)/2}
    })
  }
  else{
    let elapsed=0,last=0,paused=false
    function frame(now){
      if(!paused && last)elapsed+=Math.min(.12,(now-last)/1000)
      last=now
      if(!paused)draw(elapsed)
      requestAnimationFrame(frame)
    }
    canvas.addEventListener('click',toggleSound)
    window.addEventListener('keydown',e=>{
      if(e.repeat)return
      if(e.code==='KeyM')toggleSound()
      if(e.code==='Space'){e.preventDefault();paused=!paused}
    })
    requestAnimationFrame(frame)
  }
  document.body.dataset.ready='true'
}
render().catch(err=>{
  document.querySelector('#message').textContent='Unable to render the WebGL 2 preview.'
  console.error(err)
})
