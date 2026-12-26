import '@fontsource-variable/oswald'
import '@fontsource/ibm-plex-mono/latin-500.css'
import * as T from 'three'
import {init,RADIUS} from '../m2/motion.js'
import {graphics} from '../m4/title.js'
import {hit,toggle} from './audio.js'
import {trial} from './rigid.js'
import {Broadcast} from '../m3/broadcast.js'
import {director,point} from '../m4/director.js'
import {studio,finishPass} from '../m1/studio.js'
import {stage} from '../m4/stage.js'
import {tour} from './rigid.js'
import {byId,courses} from '../m4/courses.js'
import {marbles} from '../m1/marbles.js'

const params=new URLSearchParams(location.search)
const canvas=document.querySelector('canvas')
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(60,9/16,.25,80)
const rich=false
const select=document.querySelector('#course'),model=document.querySelector('#model')
if(params.has('course'))select.value=byId(params.get('course')).id
const pin={s:-7,d:-.39}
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
  const stages=new Map()
  const movingSun=sun.clone()
  movingSun.castShadow=false
  live.add(post.backdrop,movingSun,fill.clone())
  function getStage(c){
    if(stages.has(c))return stages.get(c)
    const fixed=new T.Group(),moving=new T.Group()
    scene.add(fixed);live.add(moving)
    const mech=stage(c,fixed,moving)
    const entry={fixed,moving,mech,sets:new Map()}
    stages.set(c,entry)
    return entry
  }
  let active,course,show,angle,elapsed,last,paused=false,roll,bumper
  function restart(){
    show?.free()
    if(active)active.fixed.visible=active.moving.visible=false
    elapsed=last=0
    paused=false
    angle=''
    course=byId(select.value)
    const offset=courses.indexOf(course)
    active=getStage(course)
    active.fixed.visible=active.moving.visible=true
    const original=model.value==='live'
    bumper=course.crystal&&model.value==='bumper'
    const radius=original?RADIUS:bumper?.33:Number(model.value)
    if(!active.sets.has(radius)){
      const group=new T.Group()
      active.moving.add(group)
      const update=marbles(group,env,post.bg.texture,new T.Vector2(width,height),rich,radius,active.mech.transfer,course)
      active.sets.set(radius,{group,update})
    }
    for(const [r,item] of active.sets)item.group.visible=r===radius
    roll=active.sets.get(radius).update
    const config=original?tour(offset):trial(offset,radius,bumper?pin:null)
    show=new Broadcast({seed:[33,4,6][offset],storage:null,tour:config,makeDirector:director,
      sound:event=>{
        if(event.t<elapsed-.12)return
        const raw=show.state.heat.events[show.cursor-1]
        const dv=raw&&Math.abs(raw.t+show.start-event.t)<.001?raw.dv:undefined
        hit(event.kind,event.id,dv,original)
      }})
    draw()
  }
  function draw(){
    show.advance(elapsed)
    if(show.state.heat.number!==1||show.state.heat.attempt>0)return restart()
    const state=show.frame
    if(state.replay)state.heat.course=course
    if(angle!==show.angle){
      angle=show.angle
      point(camera,course,angle)
      renderer.setRenderTarget(post.bg)
      renderer.render(scene,camera)
    }
    active.mech.update(state)
    roll(state.heat)
    renderer.setRenderTarget(post.frame)
    renderer.render(live,camera)
    post.show()
    out.drawImage(renderer.domElement,0,0)
    if(state.frozen){
      const p=state.heat.balls[0].p.clone().project(camera)
      state.marker={x:(p.x+1)*270,y:(1-p.y)*480}
    }
    graphics(out,state,angle)
  }
  await Promise.all([document.fonts.load('650 28px "Oswald Variable"'),document.fonts.load('500 21px "IBM Plex Mono"')])
  function chooseCourse(){
    const option=model.querySelector('[value=bumper]')
    option.disabled=select.value!=='crystal'
    if(option.disabled&&model.value==='bumper')model.value='0.33'
    restart()
  }
  chooseCourse()
  select.onchange=chooseCourse
  model.onchange=restart
  document.querySelector('#restart').onclick=restart
  canvas.onclick=toggle
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.target.closest('select,button'))return
    if(e.code==='KeyM')toggle()
    if(e.code==='Space'){e.preventDefault();paused=!paused}
  })
  function frame(now){
    if(!paused&&last)elapsed+=Math.min(.12,(now-last)/1000)
    last=now
    if(!paused)draw()
    requestAnimationFrame(frame)
  }
  if(params.has('test'))window.preview={
    draw(t){paused=true;elapsed=t;draw();return {angle,course:course.id,glass:show.state.heat.events.filter(e=>e.type==='glass').length,done:show.state.heat.done}}
  }
  document.querySelector('#message').textContent=''
  document.body.dataset.ready='true'
  requestAnimationFrame(frame)
}
render().catch(err=>{
  document.querySelector('#message').textContent='Unable to render the WebGL 2 preview.'
  console.error(err)
})
