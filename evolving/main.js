import R from '@dimforge/rapier3d-compat'
import {assemble} from './grid.js'
import {Progress} from './progress.js'
import {RACERS} from '../league.js'
import {Race,dt} from './race.js'
import {View} from './view.js'
import {Quality,profiles} from './quality.js'
import {hit,rolling,toggle} from '../m4/audio.js'

const params=new URLSearchParams(location.search),manual=params.has('manual'),clean=params.get('hud')==='0'
const canvas=document.querySelector('canvas'),main=canvas.parentElement
const make=(tag,css)=>{
 const e=document.createElement(tag);e.style.cssText='position:absolute;'+css;main.append(e);return e
}
const label=make('div','top:5%;left:5%;color:#ffe2a9;font:500 3.1cqw "IBM Plex Mono",monospace;text-shadow:0 2px 5px #000')
const stats=make('pre','bottom:11%;left:5%;padding:8px;background:#21160cdd;font:3cqw monospace')
const menu=make('select','bottom:2%;left:5%;padding:7px;color:#fff1da;background:#281b12da;border:1px solid #ffdb9a66;border-radius:6px;font:3.3cqw monospace')
menu.setAttribute('aria-label','Rendering quality')
for(const name of ['auto',...Object.keys(profiles)])menu.add(new Option(name[0].toUpperCase()+name.slice(1),name))
stats.hidden=!params.has('debug')
label.hidden=menu.hidden=clean
document.body.classList.add('wood')
document.title='Evolving Wood • Marble Civilization'
canvas.setAttribute('aria-label','Growing wooden marble race')
const sound=document.querySelector('#sound')
sound.hidden=manual||clean
canvas.onclick=toggle
window.addEventListener('keydown',e=>{if(!e.repeat&&e.code==='KeyM')toggle()})
async function start(){
 await R.init()
 let store=null
 if(params.has('persist')||(!manual&&!params.has('seed')))try{store=localStorage}catch{}
 const progress=new Progress(store,Number(params.get('seed')||17)>>>0)
 const next=progress.state
 let {seed,number,revision,attempt}=next,layout=assemble(next.kinds)
 const view=new View(canvas)
 const quality=new Quality(params,p=>view.setup(layout,p))
 menu.value=quality.choice
 menu.onchange=()=>quality.select(menu.value,true)
 const results=make('div','bottom:12%;left:6%;padding:3% 4%;border-left:3px solid #f4c585;border-radius:5px;background:#1d100be6;white-space:pre;font:500 3.65cqw "IBM Plex Mono",monospace')
 let standings=null
 let race,building=0,ticks=0,reset=0,cursor=0,frames=0,elapsed=0,fps=0
 function begin(){
   if(building)view.assemble(building,1)
   building=0
   race?.free()
   ;({number,seed,revision,attempt}=next)
   race=new Race(layout,seed,number,8,attempt);reset=cursor=0;standings=null
 }
 begin()
 function advance(time){
   while(ticks<Math.floor(time/dt)){
     ticks++
     if(!race.done){
       race.tick()
       if(race.done){
         standings=progress.complete(race)
         if(race.voided||next.reason||race.rescues)console.warn('Evolving Wood',next.reason,next.last)
         window.dispatchEvent(new CustomEvent('wood-heat',{detail:next}))
       }
     }else{
       reset++
       if(reset===240&&layout.kinds!==next.kinds){
         building=next.revision?next.kinds.length-layout.kinds.length+1:next.kinds.length
         layout=assemble(next.kinds)
         view.setup(layout,quality.profile)
       }
       if(reset>=480)begin()
     }
   }
   if(!manual){
     rolling(race.balls.reduce((sum,a)=>sum+a.speed,0)/4)
     while(cursor<race.events.length){
       const e=race.events[cursor++]
       if(e.kind!=='rescue')hit('wood',e.id,.15,false,.32)
     }
   }
   label.textContent='WOODWORKS  /  '+(1+Math.floor((number-1)/12))+'    HEAT '+((number-1)%12+1)+'/12    '+layout.blocks.length+' BLOCKS'
   results.hidden=clean||!race.done
   if(!results.hidden){
     if(!standings)results.textContent='RETRY  /  NO POINTS'
     else{
       const champ=standings.champion,winner=RACERS[champ??race.places[0].id]
       results.style.borderColor=winner.color
       results.textContent=(champ===null?'WINNER   ':'CHAMPION   ')+winner.name+'\n'+standings.standings.slice(0,3).map(s=>RACERS[s.id].name.padEnd(9)+s.points+' pts').join('\n')
     }
   }
   if(!stats.hidden)stats.textContent=quality.name+' · '+fps+' fps · '+canvas.width+'×'+canvas.height+'\n'+layout.blocks.length+' blocks · '+race.rescues+' rescues'
   if(building)view.assemble(building,(reset-240)/216)
   view.draw(race)
 }
 const status=()=>({time:ticks*dt,seed,number,attempt,revision,building,saved:progress.saved,standings,layout:layout.kinds,reset,quality:quality.name,fps,places:race.places,balls:race.balls.map(a=>[a.p.x,a.p.y,a.p.z]),rescues:race.rescues})
 advance(0)
 if(manual)window.evolving={advance,status}
 else{
   let last=0,next=0,time=0
   function frame(now){
     if(now>=next-1){
       const ms=last?now-last:0;last=now
       const step=1000/quality.profile.fps
       next=next+step>now?next+step:now+step
       time+=Math.min(.18,ms/1000)
       frames++;elapsed+=ms
       if(elapsed>1000){fps=Math.round(1000*frames/elapsed);elapsed=frames=0}
       quality.sample(ms)
       advance(time)
     }
     requestAnimationFrame(frame)
   }
   requestAnimationFrame(frame)
 }
 document.body.dataset.ready='true'
}
start().catch(e=>{document.querySelector('#message').textContent=e.message;console.error(e)})
