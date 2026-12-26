import {overlay} from '../m3/hud.js'
import {RACERS} from '../league.js'
export function graphics(ctx,state,view){
  overlay(ctx,state,view)
  if(!state.result||state.liftTime<6.45)return
  const c=state.next.course
  const accent=c.crystal?'#96f7ff':c.id==='foundry'?'#ffbb61':'#b9c4ff'
  ctx.save()
  ctx.scale(ctx.canvas.width/540,ctx.canvas.height/960)
  const progress=Math.min(1,(state.liftTime-6.45)/.45)
  ctx.globalAlpha=progress
  const g=ctx.createLinearGradient(0,0,0,960)
  g.addColorStop(0,'#030b11aa');g.addColorStop(.46,'#030b11f5');g.addColorStop(1,'#030b11')
  ctx.fillStyle=g;ctx.fillRect(0,0,540,960)
  ctx.translate(0,(1-progress)*32)
  ctx.textAlign='center'
  ctx.fillStyle=accent
  ctx.font='500 18px "IBM Plex Mono"'
  const round=state.round===12?1:state.round+1
  ctx.fillText(state.heat.voided?'RETRY':'UP NEXT   /   HEAT '+String(round).padStart(2,'0'),270,369)
  ctx.font='650 50px "Oswald Variable"'
  ctx.fillStyle='#fff'
  ctx.fillText(c.name,270,442,476)
  ctx.fillStyle=accent;ctx.fillRect(228,470,84,3)
  const times=state.bests[c.version]??[]
  const best=Math.min(...times.filter(Number.isFinite))
  ctx.font='500 17px "IBM Plex Mono"'
  ctx.fillText(Number.isFinite(best)?'BEST   '+RACERS[times.indexOf(best)].name.toUpperCase()+'   '+best.toFixed(3)+' s':'FIRST RUN ON THIS COURSE',270,521)
  ctx.restore()
}
