import '@fontsource-variable/oswald'
import '@fontsource/ibm-plex-mono/latin-500.css'
import * as T from 'three'
import {init,RADIUS} from '../m2/motion.js'
import {graphics} from './title.js'
import {Labyrinth,R as mazeRadius} from './labyrinth.js'
import {labyrinthStage} from './labyrinth-stage.js'
import {Wonderland} from './wonder.js'
import {wonderStage} from './wonder-stage.js'
import {bakeContact} from './finish.js'
import {settlement,study,savedCity,CityStore,claimLeague} from '../m5/city.js'
import {panorama} from '../m5/harbor.js'
import {Garden} from './garden.js'
import {gardenStage} from './garden-stage.js'
import {rolling,hit,toggle as toggleSound} from './audio.js'
import {radiusFor} from './tuning.js'
import {Broadcast,Replay,LENGTH,highlights} from '../m3/broadcast.js'
import {director,point} from './director.js'
import {RACERS} from '../league.js'
import {studio,finishPass} from '../m1/studio.js'
import {stage} from './stage.js'
import {tour} from './tour.js'
import {byId,courses} from './courses.js'
import {marbles} from '../m1/marbles.js'

const params=new URLSearchParams(location.search)
const canvas=document.querySelector('canvas')
const scene=new T.Scene()
const wood=params.has('wood')
const maze=wood&&params.get('wood')==='maze'
const wonder=wood&&params.get('wood')==='wonder'
const camera=wonder?new T.OrthographicCamera(-13.28,13.28,23.609, -23.609,.1,135):maze?new T.OrthographicCamera(-9.22,9.22,16.3911,-16.3911,.1,100):wood?new T.OrthographicCamera(-7.9875,7.9875,14.2,-14.2,.1,85):new T.PerspectiveCamera(60,9/16,.25,80)
if(wood){
  document.title='Woodland • Marble Civilization'
  canvas.setAttribute('aria-label','Marbles rolling through a wooden garden')
  document.body.classList.add('wood')
  camera.position.set(0,34,11)
  camera.lookAt(0,1.9,-2.02)
  if(maze){
    camera.position.set(2.6,42,20)
    camera.lookAt(0,6.1,.12)
    document.title='The Long Way • Marble Civilization'
    canvas.setAttribute('aria-label','Marbles winding through a three-level maple maze')
  }
  if(wonder){
    camera.position.set(3.7,63,27)
    camera.lookAt(0,9,1.52)
    document.title='Wooden Wonderland • Marble Civilization'
    canvas.setAttribute('aria-label','Four maple switchbacks and an endless bucket lift')
  }
  camera.updateMatrixWorld()
}
const manual=params.has('manual')
const rich=params.get('quality')==='rich'
const demo=params.has('demo')||params.has('course')
const offset=params.has('course')?courses.indexOf(byId(params.get('course'))):1
const cityView=!wood&&params.has('city')
const archive=!cityView&&!wood&&params.has('highlights')
const seed=manual?Number(params.get("seed")||1):demo?[33,30,14][offset]:crypto.getRandomValues(new Uint32Array(1))[0]
let storage=null
if(!manual&&!demo&&!wood)try{storage=localStorage}catch{}
const clips=archive?highlights(storage).map(c=>new Replay(c)):[]
async function render(){
  if(archive&&!clips.length){
    document.querySelector('#message').textContent='No saved finishes on this device yet. Watch a season to collect highlights.'
    document.body.dataset.ready='empty'
    return
  }
  const writer=!!(storage&&!archive&&!cityView&&await claimLeague())
  if(!wood)document.body.dataset.writer=String(writer)
  if(!cityView)await init()
  const out=canvas.getContext('2d',{alpha:false})
  const width=Math.min(canvas.clientWidth<500?720:1080,Math.max(540,Math.ceil(canvas.clientWidth*devicePixelRatio/9)*9))
  const height=width*16/9
  canvas.width=width;canvas.height=height
  if(cityView){
    document.title='Marble Harbor • Marble Civilization'
    canvas.setAttribute('aria-label','Marble Harbor district construction and landmarks')
    await Promise.all([document.fonts.load('650 28px "Oswald Variable"'),document.fonts.load('500 21px "IBM Plex Mono"')])
    const examples=params.get('city')==='study'?study():null
    let current=examples?.[0]??savedCity(storage)?.city??settlement(seed)
    if(!examples)window.addEventListener('storage',()=>{current=savedCity(storage)?.city??settlement(seed)})
    function renderCity(t){
      if(examples)current=examples[Math.floor(t*4)%examples.length]
      panorama(out,current,t,{study:!!examples,focus:examples?current.landmarks.at(-1)?.champion:null})
    }
    renderCity(0)
    if(manual)window.trialDemo={draw:renderCity,status:()=>current}
    else{
      const start=performance.now()
      const tick=t=>{renderCity(Math.max(0,t-start)/1000);requestAnimationFrame(tick)}
      requestAnimationFrame(tick)
    }
    document.body.dataset.ready='true'
    return
  }
  const renderer=new T.WebGLRenderer({antialias:false,alpha:false})
  const previous=wood?document.createElement('canvas'):null
  if(previous){previous.width=width;previous.height=height}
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
  if(wood){
    sun.position.set(-8,13,6)
    sun.intensity=2.14
    sun.color.set(0xffedcf)
    Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:.1,far:44})
    if(maze){
      sun.position.set(-10,28,8)
      sun.color.set(0xfff7eb)
      sun.shadow.camera.far=64
    }
    if(wonder){
      sun.position.set(-14,40,16)
      sun.color.set(0xfff6e3)
      Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,far:88})
    }
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.radius=6
    scene.fog=null
    scene.environmentIntensity=.41
    fill.color.set(0xfff3e3)
    fill.intensity=.62
    scene.children.filter(o=>o.isPointLight).forEach(o=>{o.intensity=0})
  }
  const post=finishPass(renderer,width,height,rich)
  const shade=wood?bakeContact(renderer,post,camera):null
  const live=new T.Scene()
  live.environment=env
  live.environmentIntensity=.74
  const stages=new Map()
  const movingSun=sun.clone()
  movingSun.castShadow=false
  live.add(post.backdrop,movingSun,fill.clone())
  let active,course
  function activate(next,radius){
    if(maze||wonder)radius=mazeRadius
    const key=next.id+'/'+radius
    if(active&&active===stages.get(key))return
    if(active)active.fixed.visible=active.moving.visible=false
    course=next
    if(!stages.has(key)){
      const fixed=new T.Group(),moving=new T.Group()
      scene.add(fixed);live.add(moving)
      const mech=(wonder?wonderStage:maze?labyrinthStage:wood?gardenStage:stage)(course,fixed,moving)
      const roll=marbles(moving,env,post.bg.texture,new T.Vector2(width,height),rich,radius,mech.transfer,course,wood)
      stages.set(key,{fixed,moving,mech,roll})
    }
    active=stages.get(key)
    active.fixed.visible=active.moving.visible=true
    angle=''
  }
  const records=[],audio=[],cuts=[]
  let cityStore,show,angle='',state,now=0
  function restart(base){
    show?.free()
    records.length=audio.length=cuts.length=0
    now=0
    if(wood){
      const sound=e=>{
        if(manual)audio.push(e)
        else if(e.t>=now-.1)hit(e.kind,e.id,e.dv,false,.52,e.x??show?.heat.balls.find(a=>a.id===e.id)?.p.x)
      }
      show=wonder?new Wonderland(base,sound):maze?new Labyrinth(base,sound):new Garden(base,params.get('wood')==='maple'?1:0,sound)
      angle=''
      return
    }
    cityStore=new CityStore(archive?null:storage,base,writer)
    show=new Broadcast({seed:base,tour:tour(offset),makeDirector:director,storage:archive?null:cityStore,mode:params.get('shot'),
      report:r=>{if(manual)records.push(r)},
      sound:e=>{
        if(manual)audio.push(e)
        else if(e.t>=now-.12)hit(e.kind,e.id,e.dv)
      }
    })
    angle=''
  }
  function draw(seconds){
    if(!show||seconds<now-1e-6)restart(seed)
    now=seconds
    if(archive)state=clips[Math.floor(now/LENGTH)%clips.length].sample(now%LENGTH)
    else{
      const lastRound=show.round
      show.advance(seconds)
      if(wood&&show.round!==lastRound)previous.getContext('2d').drawImage(canvas,0,0)
      state=show.frame
      if(wood&&!manual)rolling(show.speed,state.heat.balls,seconds)
    }
    if(state.replay)state.heat.course=byId(state.replay.course)
    activate(state.heat.course,state.replay?(state.replay.radius??RADIUS):radiusFor(state.heat.course))
    const current=archive?'photo':show.angle
    if(angle!==current){
      angle=current
      if(manual)cuts.push({t:seconds,course:course.id,angle})
      if(!wood)point(camera,course,angle)
      renderer.setRenderTarget(post.bg)
      renderer.render(scene,camera)
      shade?.()
    }
    active.mech.update(state)
    active.roll(state.heat)
    renderer.setRenderTarget(post.frame)
    renderer.render(live,camera)
    post.show(wood?seconds:null)
    out.drawImage(renderer.domElement,0,0)
    if(state.frozen){
      const p=state.heat.balls[0].p.clone().project(camera)
      state.marker={x:(p.x+1)*270,y:(1-p.y)*480}
    }
    if(wood&&show.fade>0){
      out.globalAlpha=T.MathUtils.smoothstep(show.fade,0,1)
      out.drawImage(previous,0,0)
      out.globalAlpha=1
    }
    if(!wood&&params.get('hud')!=='0'){
      graphics(out,state,angle)
      if(state.result&&!state.heat.voided&&state.liftTime>1&&state.liftTime<6.45){
        const age=state.liftTime-1,champion=state.result.champion
        const focus=champion??state.heat.order()[0].id
        const alpha=Math.min(1,age/.36,(6.45-state.liftTime)/.36)
        panorama(out,cityStore.city,seconds,{compact:champion===null,alpha,focus,age})
      }
    }
  }
  await Promise.all([document.fonts.load('650 28px "Oswald Variable"'),document.fonts.load('500 21px "IBM Plex Mono"')])
  draw(0)
  if(manual)window.trialDemo={
    draw,rich,records,audio,cuts,restart,city:()=>cityStore?.city,
    status:()=>wood?{angle,course:course.id,round:show.round,stages:stages.size,finishers:show.heat.balls.filter(b=>b.finish!==null).length,
      masks:wonder?show.heat.balls.map(a=>a.mask):undefined,visible:show.heat.balls.filter(a=>!a.hidden).length,voided:show.heat.voided,speed:show.speed,fade:show.fade}:({angle,course:course.id,version:course.version,stages:stages.size,visible:[...stages.values()].filter(a=>a.fixed.visible&&a.moving.visible).length,bests:show.state.bests,reset:state.reset,round:state.round,heat:show.state.heat.id,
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
    if(!archive){
      document.querySelector('#sound').hidden=params.get('hud')==='0'
      canvas.addEventListener('click',toggleSound)
    }
    window.addEventListener('keydown',e=>{
      if(e.repeat)return
      if(!archive&&e.code==='KeyM')toggleSound()
      if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();paused=!paused;if(wood&&paused)rolling(0)}
    })
    requestAnimationFrame(frame)
  }
  document.body.dataset.ready='true'
}
render().catch(err=>{
  document.querySelector('#message').textContent='Unable to render the WebGL 2 preview.'
  console.error(err)
})
