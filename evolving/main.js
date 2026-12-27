import R from '@dimforge/rapier3d-compat'
import {assemble} from './grid.js'
import {Progress} from './progress.js'
import {scoreboard} from './board.js'
import {Race,dt} from './race.js'
import {raceSounds} from './sound.js'
import {rebuildAt,releaseAt} from './return.js'
import {Battles} from './battles.js'
import {View} from './view.js'
import {Quality,profiles} from './quality.js'
import {streamer} from './streamer.js'
import {release,updates,handoff} from './updates.js'
import {hit,rolling,toggle,audioSession,restoreAudio} from '../m4/audio.js'

const params=new URLSearchParams(location.search),manual=params.has('manual'),clean=params.get('hud')==='0'
const canvas=document.querySelector('canvas'),main=canvas.parentElement
const make=(tag,css)=>{
 const e=document.createElement(tag);e.style.cssText='position:absolute;'+css;main.append(e);return e
}
const board=clean?null:scoreboard(main)
const stats=make('pre','top:14%;left:5%;padding:8px;background:#21160cdd;font:3cqw monospace')
const tools=make('div','bottom:2%;left:4%;display:flex;gap:1.5cqw')
function selector(label){
 const select=document.createElement('select')
 select.style.cssText='padding:6px 3px;color:#fff1da;background:#281b12da;border:1px solid #ffdb9a66;border-radius:6px;font:3.1cqw monospace'
 select.setAttribute('aria-label',label)
 tools.append(select)
 return select
}
const menu=selector('Rendering quality'),camera=selector('Camera')
camera.add(new Option('Broadcast','broadcast'))
camera.add(new Option('Pack','pack'))
camera.value=params.get('camera')==='pack'?'pack':'broadcast'
camera.onchange=()=>{
 const host=handoff?parent:window
 const url=new URL(host.location.href)
 url.searchParams.set('camera',camera.value)
 host.history.replaceState(host.history.state,'',url)
}
for(const name of ['auto',...Object.keys(profiles)])menu.add(new Option(name[0].toUpperCase()+name.slice(1),name))
stats.hidden=!params.has('debug')
tools.style.display=clean?'none':'flex'
document.body.classList.add('wood')
document.title='Evolving Wood • Marble Civilization'
canvas.setAttribute('aria-label','Growing wooden marble race')
const host=handoff?parent:window
const streaming=()=>host.document.documentElement.dataset.marbleStream==='on'
let hideControls,disposeStream
function controls(){
 if(clean||manual||streaming())return
 tools.style.display='flex'
 clearTimeout(hideControls)
 hideControls=setTimeout(()=>{if(!tools.contains(document.activeElement))tools.style.display='none'},4500)
}
main.addEventListener('pointerdown',controls)
main.addEventListener('pointermove',controls)
camera.onblur=menu.onblur=controls
controls()
const sound=document.querySelector('#sound')
sound.hidden=manual||clean
canvas.onclick=()=>{if(!streaming())toggle()}
const keydown=e=>{if(!streaming()&&!e.repeat&&e.code==='KeyM')toggle()}
window.addEventListener('keydown',keydown)
async function start(){
 await R.init()
 let store=null
 if(params.has('persist')||(!manual&&!params.has('seed')))try{store=localStorage}catch{}
 const progress=new Progress(store,Number(params.get('seed')||17)>>>0,handoff?.state)
 if(handoff)params.set('quality',handoff.quality)
 let updater,retired=false
 const next=progress.state
 let {seed,number,revision,attempt}=next,layout=assemble(next.kinds)
 const view=new View(canvas,params.get('palette'))
 const quality=new Quality(params,p=>view.setup(layout,p))
 menu.value=quality.choice
 menu.onchange=()=>quality.select(menu.value,true)
 let standings=null,waiting=null,audible
 let race,battles,building=0,ticks=0,reset=0,cursor=0,frames=0,elapsed=0,fps=0
 let taps=0,missed=0,framesTotal=0,p95=0,periods=[]
 function begin(){
   taps=0
   battles=new Battles()
   if(building)view.assemble(building,1)
   building=0
   race?.free()
   ;({number,seed,revision,attempt}=next)
   race=waiting??new Race(layout,seed,number,8,attempt)
   waiting=null;reset=cursor=0;standings=null;audible=raceSounds()
 }
 begin()
 function advance(time){
   while(ticks<Math.floor(time/dt)){
     ticks++
     if(!race.done){
       race.tick()
       battles.sample(race)
       if(race.done){
         standings=progress.complete(race)
         updater?.prepare(next,quality.choice)
         const course=layout.kinds===next.kinds?layout:assemble(next.kinds)
         waiting=new Race(course,next.seed,next.number,8,next.attempt)
         if(race.voided||next.reason||race.rescues)console.warn('Evolving Wood',next.reason,next.last)
         window.dispatchEvent(new CustomEvent('wood-heat',{detail:next}))
       }
     }else{
       reset++
       if(reset===rebuildAt&&layout.kinds!==next.kinds){
         // A replacement can be shorter or the same length. Animate
         // from the first changed socket, including the new finish.
         const first=next.revision?next.kinds.findIndex((kind,i)=>kind!==layout.kinds[i]):0
         building=first<0?0:next.kinds.length-first
         layout=waiting.layout
         view.setup(layout,quality.profile)
       }
       if(reset>=releaseAt){
         if(updater?.commit(audioSession(),quality.choice)){
           retired=true
           disposeStream?.()
           window.removeEventListener('keydown',keydown)
           clearTimeout(hideControls)
           race.free();waiting.free()
           view.clear();view.renderer.dispose();view.renderer.forceContextLoss()
           return
         }
         begin()
       }
     }
   }
   if(building)view.assemble(building,(reset-rebuildAt)/204)
   view.draw(race,ticks*dt,reset*dt,waiting,camera.value==='broadcast'?battles.shot:null)
   if(!manual){
     const audioBalls=race.balls.map(a=>({id:a.id,speed:race.done?0:a.speed*.34,p:{x:view.director.pan(a.p)},hidden:a.finish!==null}))
     rolling(audioBalls.reduce((sum,a)=>sum+a.speed,0)/4,audioBalls)
     if(building&&taps<2&&reset>=rebuildAt+52+84*taps)hit('wood',taps++,.26,false,.32,0)
     while(cursor<race.events.length){
       const e=race.events[cursor++]
       const sound=audible(e)
       if(sound){
         const a=race.balls.find(a=>a.id===e.id)
         const pan=view.director.pan(a.p)
         if(Math.abs(pan)<10)hit(sound.kind,e.id,e.dv,false,sound.scale,pan)
       }
     }
     for(const a of race.balls){
       if(a.finish!==null&&!a.pickedUp&&view.poses[a.id].grip===1){
         a.pickedUp=true
         hit('suction',a.id,undefined,false,.55,view.director.pan(view.positions[a.id]))
       }
     }
   }
   board?.(race,number,standings,reset)
   if(!stats.hidden)stats.textContent=quality.name+' · '+fps+' fps · '+canvas.width+'×'+canvas.height+'\n'+layout.blocks.length+' blocks · '+race.rescues+' rescues'
   if(!stats.hidden)stats.textContent+='\np95 '+p95+' ms · '+missed+' missed · rev '+revision
 }
 const status=()=>({release,streaming:streaming(),scores:next.scores,camera:camera.value,shot:view.battle??null,phase:view.phase,display:view.positions.map(p=>p.toArray()),targetFps:quality.profile.fps,p95,missed,framesTotal,resources:{...view.renderer.info.memory},time:ticks*dt,seed,number,attempt,revision,building,saved:progress.saved,standings,layout:layout.kinds,reset,quality:quality.name,fps,places:race.places,balls:race.balls.map(a=>[a.p.x,a.p.y,a.p.z]),rescues:race.rescues})
 advance(0)
 window.evolving=manual?{advance,status}:{status}
 if(!manual){
   let last=0,next=0,time=0
   function frame(now){
     if(now>=next-1){
       const ms=last?now-last:0;last=now
       const step=1000/quality.profile.fps
       // Count deadlines skipped entirely, allowing vsync jitter within a slot.
       const skipped=next?Math.max(0,Math.floor((now-next+1)/step)):0
       next=next?next+(1+skipped)*step:now+step
       time+=Math.min(.18,ms/1000)
       if(ms>0){
         framesTotal++
         missed+=skipped
         periods.push(ms)
         if(elapsed+ms>=1000){
           periods.sort((a,b)=>a-b)
           p95=Math.round(periods[Math.floor(.95*periods.length)]*10)/10
           periods=[]
         }
       }
       frames++;elapsed+=ms
       if(elapsed>=1000){fps=Math.round(1000*frames/elapsed);elapsed=frames=0}
       quality.sample(ms)
       advance(time)
     }
     if(!retired)requestAnimationFrame(frame)
   }
   const play=session=>{
     restoreAudio(session)
     if(!clean)disposeStream=streamer({host,tools,stats,sound,controls})
     if(release&&params.get('updates')!=='0')updater=updates()
     requestAnimationFrame(frame)
   }
   if(handoff){
     handoff.activate=play
     handoff.ready=release
   }else play()
 }
 document.body.dataset.ready='true'
}
start().catch(e=>{document.querySelector('#message').textContent=e.message;console.error(e)})
