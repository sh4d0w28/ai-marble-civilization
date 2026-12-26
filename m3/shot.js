import '@fontsource-variable/oswald'
import '@fontsource/ibm-plex-mono/latin-500.css'
import * as T from 'three'
import {init,RADIUS} from '../m2/motion.js'
import {overlay} from './hud.js'
import {play,toggleSound} from '../sound.js'
import {Broadcast,Replay,LENGTH,highlights} from './broadcast.js'
import {point} from './director.js'
import {RACERS} from '../league.js'
import {studio,finishPass} from '../m1/studio.js'
import {machine} from '../m2/machine.js'
import {marbles} from '../m1/marbles.js'

const params=new URLSearchParams(location.search)
const canvas=document.querySelector('canvas')
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(60,9/16,.25,80)
const manual=params.has('manual')
const rich=params.get('quality')==='rich'
const demo=params.has('demo')
const archive=params.has('highlights')
const seed=demo?33:manual?Number(params.get('seed')||1):crypto.getRandomValues(new Uint32Array(1))[0]
let storage=null
if(!manual&&!demo)try{storage=localStorage}catch{}
const clips=archive?highlights(storage).map(c=>new Replay(c)):[]
async function render(){
  if(archive&&!clips.length){
    document.querySelector('#message').textContent='No saved finishes on this device yet. Watch a season to collect highlights.'
    document.body.dataset.ready='empty'
    return
  }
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
  const records=[],audio=[],cuts=[]
  let show,angle='',state,now=0
  function restart(base){
    show?.free()
    records.length=audio.length=cuts.length=0
    now=0
    show=new Broadcast({seed:base,storage:archive?null:storage,mode:params.get('shot'),
      report:r=>{if(manual)records.push(r)},
      sound:e=>{
        if(manual)audio.push(e)
        else if(e.t>=now-.12)play(e.kind,e.id,.74)
      }
    })
    angle=''
  }
  function draw(seconds){
    if(!show||seconds<now-1e-6)restart(seed)
    now=seconds
    if(archive)state=clips[Math.floor(now/LENGTH)%clips.length].sample(now%LENGTH)
    else{
      show.advance(seconds)
      state=show.frame
    }
    const current=archive?'photo':show.angle
    if(angle!==current){
      angle=current
      if(manual)cuts.push({t:seconds,angle})
      point(camera,angle)
      renderer.setRenderTarget(post.bg)
      renderer.render(scene,camera)
    }
    mech.update(state)
    roll(state.heat)
    renderer.setRenderTarget(post.frame)
    renderer.render(live,camera)
    post.show()
    out.drawImage(renderer.domElement,0,0)
    if(state.frozen){
      const p=state.heat.balls[0].p.clone().project(camera)
      state.marker={x:(p.x+1)*270,y:(1-p.y)*480}
    }
    if(params.get('hud')!=='0')overlay(out,state,angle)
  }
  await Promise.all([document.fonts.load('650 28px "Oswald Variable"'),document.fonts.load('500 21px "IBM Plex Mono"')])
  draw(0)
  if(manual)window.trialDemo={
    draw,rich,records,audio,cuts,restart,
    status:()=>({angle,reset:state.reset,round:state.round,heat:show.state.heat.id,
      replay:state.replay?.places.slice(0,2).map(p=>p.id),gap:state.replay?.gap,
      answer:state.result?.champion??state.heat.order()[0].id,
      names:RACERS.map(r=>r.name),points:show.state.log.at(-1)?.points}),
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
