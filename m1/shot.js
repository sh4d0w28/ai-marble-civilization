import '@fontsource-variable/oswald'
import '@fontsource/ibm-plex-mono/latin-500.css'
import * as T from 'three'
import {init,Trial,gateSize,gateRotation,gatePosition,DT} from './motion.js'
import {overlay} from './hud.js'
import {play,toggleSound} from '../sound.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {studio,finishPass} from './studio.js'
import {workshop} from './workshop.js'
import {marbles} from './marbles.js'

const params=new URLSearchParams(location.search)
const canvas=document.querySelector('canvas')
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(60,9/16,.25,80)
const shots={
  start:[[1.6,10.6,-2.3],[1.0,2.2,-8.21],64],
  race:[[0,13.5,11.2],[0,.25,.27],60],
  macro:[[1.3,5.14,8.8],[-1.65,.13,2.35],62],
  drop:[[-3.55,5.65,1.9],[.28,1,-2.45],63],
  finish:[[1.1,8.6,12],[.06,-.43,5.33],64],
  overhead:[[0,17.8,2.6],[0,.1,-.48],60],
}
function view(t){
  if(params.get('shot')==='overhead')return 'overhead'
  if(t<2.6)return 'start'
  if(params.get('shot')==='macro'){
    if(t>=4.1&&t<5.48)return 'drop'
    if(t>=6.04&&t<7.16)return 'macro'
  }
  return t<7.25?'race':'finish'
}
function barrier(){
  const gate=new T.Group()
  gate.quaternion.copy(gateRotation)
  const panel=(size,color,x,y,z,angle=0)=>{
    const m=new T.Mesh(new RoundedBoxGeometry(...size,2,.018),new T.MeshStandardMaterial({color,metalness:.66,roughness:.34}))
    m.position.set(x,y,z)
    m.rotation.z=angle
    gate.add(m)
  }
  panel(gateSize,0x19262a,0,0,0)
  for(const y of [-.41,.41])panel([gateSize[0],.09,.22],0xe7a44a,0,y,0)
  for(let i=-4;i<=4;i++)panel([.16,.675,.025],0xffbd43,i*.354,0,.105,-.38)
  return gate
}
const manual=params.has('manual')
const rich=params.get('quality')==='rich'
const duration=16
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
  workshop(scene)
  const post=finishPass(renderer,width,height,rich)
  const live=new T.Scene()
  live.environment=env
  live.environmentIntensity=.74
  const gate=barrier()
  const movingSun=sun.clone()
  movingSun.castShadow=false
  live.add(post.backdrop,gate,movingSun,fill.clone())
  const roll=marbles(live,env,post.bg.texture,new T.Vector2(width,height),rich)
  let trial,heat=-1,angle='',cursor=0
  function draw(seconds){
    const round=Math.floor(seconds/duration)
    const ticks=Math.floor((seconds-round*duration)*.8/DT+1e-7)
    if(round!==heat||ticks<trial.ticks){
      trial?.free()
      heat=round
      const ids=Array.from({length:8},(_,i)=>i)
      let seed=round
      if(seed)for(let i=7;i>0;i--){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0
        const j=seed%(i+1)
        ;[ids[i],ids[j]]=[ids[j],ids[i]]
      }
      trial=new Trial(ids)
      cursor=0
    }
    while(trial.ticks<ticks)trial.tick()
    const current=view(trial.time)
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
    roll(trial)
    gate.position.copy(gatePosition(trial.time))
    gate.visible=trial.time<2
    renderer.setRenderTarget(post.frame)
    renderer.render(live,camera)
    post.show()
    out.drawImage(renderer.domElement,0,0)
    if(params.get('hud')!=='0')overlay(out,trial,1+round%12)
    while(cursor<trial.events.length){
      const e=trial.events[cursor++]
      if(!manual&&e.t>trial.time-.1)play(({landing:'gate',wall:'peg'})[e.type]??e.type,e.id,.62)
    }
  }
  await Promise.all([document.fonts.load('650 28px "Oswald Variable"'),document.fonts.load('500 21px "IBM Plex Mono"')])
  draw(0)
  if(manual)window.trialDemo={
    draw,rich,duration,events:()=>trial.events,
    positions:()=>trial.balls.map(b=>{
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
