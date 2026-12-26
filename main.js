import './foundry.css'
import { play, toggleSound } from './sound.js'
import { Race } from './physics.js'
import { League, RACERS } from './league.js'
import { machine } from './machine.js'

const $=id=>document.getElementById(id)
const params=new URLSearchParams(location.search)
const league=new League()
const pad=n=>String(n).padStart(2,'0')
function clock(time,precision=2){
  const unit=10**precision
  const ticks=Math.round(time*unit)
  const seconds=Math.floor(ticks/unit)
  return pad(Math.floor(seconds/60))+':'+pad(seconds%60)+'.'+String(ticks%unit).padStart(precision,'0')
}
const name=id=>`<span class="name"><i class="orb" style="--c:${RACERS[id].color}"></i>${RACERS[id].name}</span>`
const finishOrder=(a,b)=>a.finish-b.finish || a.id-b.id
const speeds=[1,1.5,2,.5]
let race,render,phase,remaining,speed=1,paused=false,lead,lights,elapsed
let last=0
document.body.classList.toggle('broadcast',params.get('broadcast')==='1')

function scoreboard(standings){
  $('rows').innerHTML=standings.map(({id,wins,points},i)=>
    `<div class="row"><span>${i+1}</span>${name(id)}<span>${wins}</span><span>${points}</span></div>`
  ).join('')
  const record=standings.filter(s=>s.best!==null).sort((a,b)=>a.best-b.best)[0]
  $('record').innerHTML=record?`${name(record.id)}<time>${clock(record.best,3)}</time>`:''
}

function state(label,seconds=0){
  phase=label
  remaining=seconds
  $('phase').textContent=label
  $('stage').style.setProperty('--status',phase==='Racing'?'#64f8c0':'#edc27d')
}

function setup(){
  race=new Race(crypto.getRandomValues(new Uint32Array(1))[0])
  for(const b of race.balls) b.onImpact=play
  $('splits').hidden=true
  $('round').textContent=pad(league.round)
  $('season').textContent='Season '+pad(league.season)
  $('timer').textContent=clock(0)
  $('podium').hidden=true
  $('lamps').innerHTML='<i></i>'.repeat(8)
  $('leader').innerHTML='<span class="caption">Marble Civilization</span>'
  lead=null
  lights=0
  elapsed=0
  scoreboard(league.standings())
  state('Ready',3)
  $('count').textContent='3'
}

function showResults(order){
  $('splits').hidden=true
  const {standings,champion}=league.record(order)
  scoreboard(standings)
  state(champion===null?'Results':'Final',champion===null?4.5:7)
  const top=champion===null?order.slice(0,3):standings.slice(0,3)
  const rows=top.map(({id,finish,points},i)=>
    `<div class="place">${i+1} ${name(id)} <time>${champion===null?clock(finish,3):points+' pts'}</time></div>`
  ).join('')
  const gap=order[1].finish-order[0].finish
  const heatTitle=gap<.1?'Won by '+(gap*1000).toFixed(1)+' ms':'Heat winner'
  const title=champion===null?heatTitle:$('season').textContent+' champion'
  $('podium').innerHTML=`<div class="caption">${title}</div><div class="victor">${name(top[0].id)}</div>${rows}`
  $('podium').hidden=false
}

function update(dt){
  remaining-=dt
  if(phase==='Ready'){
    if(remaining>0 && Number($('count').textContent)!==Math.ceil(remaining))play('clock')
    $('count').textContent=String(Math.ceil(remaining))
    if(remaining<=0){
      $('count').textContent=''
      play('gate')
      state('Racing')
    }
  }else if(phase==='Racing'){
    race.step(dt)
    if(race.time>60 && !race.done){
      // A stalled race never receives points.
      setup()
      return
    }
    const order=race.balls.filter(b=>b.finish!==null).sort(finishOrder)
    if(order.length>lights){
      play('finish',order[lights].id)
      $('splits').innerHTML=order.slice(0,3).map(({id,finish},i)=>
        `<div><span class="caption">${['1st','2nd','3rd'][i]}</span>${name(id)}<time>${i?'+'+(finish-order[0].finish).toFixed(3):clock(finish,3)}</time></div>`
      ).join('')
    }
    $('splits').hidden=!order.length || race.balls.some(b=>b.y<3.25)
    for(;lights<order.length;lights++){
      const {color,name}=RACERS[order[lights].id]
      const lamp=$('lamps').children[lights]
      lamp.style.setProperty('--lamp',color)
      lamp.title=(lights+1)+'. '+name
    }
    const first=order[0]??race.balls.reduce((a,b)=>a.y>b.y?a:b)
    const leader=first.id+(order.length?8:0)
    elapsed+=dt
    if(leader!==lead && (elapsed>.22 || order.length || lead===null)){
      lead=leader
      elapsed=0
      $('leader').innerHTML=`<span class="caption">${order.length?'Winner':'Leader'}</span>${name(first.id)}`
    }
    $('timer').textContent=order.length ? clock(first.finish,3) : clock(race.time)
    if(race.done)showResults(order)
  }else{
    race.step(dt)
    if(remaining<=0)setup()
  }
}

function togglePause(){
  paused=!paused
  $('paused').hidden=!paused
  $('pauseBtn').setAttribute('aria-label',paused?'Resume':'Pause')
  $('pauseBtn').querySelector('use').setAttribute('href',paused?'#play':'#pause')
}
function changeSpeed(){
  speed=speeds[(speeds.indexOf(speed)+1)%speeds.length]
  $('speedBtn').textContent=speed+'×'
}
async function audio(){
  const on=await toggleSound()
  $('audioBtn').querySelector('use').setAttribute('href',on?'#sound':'#mute')
  $('audioBtn').setAttribute('aria-label',on?'Mute sound':'Enable sound')
}
$('audioBtn').onclick=audio
function toggleView(){document.body.classList.toggle('broadcast')}
$('pauseBtn').onclick=togglePause
$('speedBtn').onclick=changeSpeed
$('viewBtn').onclick=toggleView
$('stage').ondblclick=toggleView
window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.repeat)return
  if(e.code==='Space'){e.preventDefault();togglePause()}
  if(e.code==='KeyB')toggleView()
  if(e.code==='KeyM')audio()
  if(e.code==='KeyS')changeSpeed()
  if(e.code==='Escape')document.body.classList.remove('broadcast')
})
function frame(now){
  const dt=last?Math.min(.25,(now-last)/1000):0
  last=now
  if(!paused)update(dt*speed)
  render(race)
  requestAnimationFrame(frame)
}
try{
  setup()
  render=machine($('field'),race)
  render(race)
  $('loading').hidden=true
  requestAnimationFrame(frame)
}catch(err){
  $('loading').textContent='Unable to start. Check WebGL 2 support.'
  console.error(err)
}
