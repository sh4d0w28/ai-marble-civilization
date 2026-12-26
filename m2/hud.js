import {RACERS} from '../league.js'
import {RELEASE} from './motion.js'
const pad=v=>String(v).padStart(2,'0')
function clock(t){
  const ms=Math.round(t*1000)
  return '00:'+pad(Math.floor(ms/1000))+'.'+String(ms%1000).padStart(3,'0')
}

// Draw the graphics into the final frame so browser capture and video match.
export function overlay(c,state,view){
  const trial=state.heat,heat=state.round
  const order=trial.order()
  const t=trial.time
  const win=order[0].finish
  c.save()
  c.scale(c.canvas.width/540,c.canvas.height/960)
  const shade=c.createLinearGradient(0,0,0,960)
  for(const [k,v] of [[0,'#020810ce'],[.18,'#02081000'],[.78,'#01070b00'],[1,'#01070ba3']])shade.addColorStop(k,v)
  c.fillStyle=shade;c.fillRect(0,0,540,960)
  c.shadowColor='#000b';c.shadowBlur=5;c.shadowOffsetY=2
  c.save()
  c.translate(28,75);c.transform(1,0,-.14,1,0,0)
  c.fillStyle='#ffd070'
  for(let j=0;j<3;j++)for(let i=0;i<4;i++)if((i+j)%2===0)c.fillRect(i*7,-21+j*7,7,7)
  c.font='650 28px "Oswald Variable"';c.fillStyle='#fff'
  c.fillText('THE FOUNDRY',36,0)
  c.restore()
  c.font='500 15px "IBM Plex Mono"'
  c.fillStyle='#ffce74';c.fillText('HEAT '+pad(heat),28,99)
  c.fillStyle='#ece8dd';c.fillText('/ 12',103,99)
  c.textAlign='right'
  c.font='500 21px "IBM Plex Mono"'
  c.fillStyle='#fff'
  c.fillText(clock(win??Math.max(0,t-RELEASE)),512,80)
  c.font='500 14px "IBM Plex Mono"'
  c.fillStyle='#e5c99c'
  c.fillText('SEASON '+pad(state.season),512,103)
  c.textAlign='left'
  c.shadowColor='transparent'
  const starting=t<RELEASE
  const podium=win!==null
  const ids=order.slice(0,3).map(b=>b.id)
  let x=27
  // Move the strip above the finish line once the leader enters the final bend.
  const y=order[0].s>5.5?122:794
  if(view==="transit"){c.restore();return}
  if(state.result){
    const champion=state.result.champion
    const voided=trial.voided
    const winner=champion??order[0].id
    const crown=champion!==null
    const lift=state.liftTime
    const sy=lift<1?168:710
    c.fillStyle='#061417ef'
    c.beginPath();c.roundRect(27,sy,426,142,11);c.fill()
    c.fillStyle='#f9c877'
    c.fillRect(27,sy+12,4,118)
    c.font='500 16px "IBM Plex Mono"'
    c.fillText(voided?'HEAT VOID · RETRY':crown?'SEASON CHAMPION':'HEAT WINNER',50,sy+30)
    c.fillStyle=voided?'#fff':RACERS[winner].color
    c.font='650 39px "Oswald Variable"'
    c.fillText(voided?'NO POINTS':RACERS[winner].name.toUpperCase(),49,sy+80)
    c.font='500 16px "IBM Plex Mono"'
    c.fillStyle='#fae6bd'
    c.fillText(lift>6.4?'LOADING GRID':lift>2.2?'RETURN LIFT':'STANDINGS',50,sy+117)
    for(const [i,row] of state.result.standings.slice(0,3).entries()){
      const py=sy+38+i*36
      c.fillStyle=RACERS[row.id].color
      c.beginPath();c.arc(258,py-6,7,0,2*Math.PI);c.fill()
      c.fillStyle='#fff'
      c.font='500 19px "Oswald Variable"'
      c.fillText(RACERS[row.id].name,274,py)
      c.fillStyle='#ffcf7c'
      c.font='500 18px "IBM Plex Mono"'
      c.textAlign='right'
      c.fillText(row.points+'',426,py)
      c.textAlign='left'
    }
  }else if(starting){
    c.fillStyle='#071318ed';c.fillRect(x,y,173,40)
    c.fillStyle='#ffce74';c.font='500 18px "Oswald Variable"'
    c.fillText('ON GRID',x+17,y+27)
    for(let i=0;i<3;i++){
      c.fillStyle=t>.8*i?'#ff6033':'#68534c'
      c.beginPath();c.arc(x+116+i*18,y+21,5,0,Math.PI*2);c.fill()
    }
  }else{
    for(const [i,id] of ids.entries()){
      const {color,name}=RACERS[id]
      c.font='500 18px "Oswald Variable"'
      const w=66+c.measureText(name.toUpperCase()).width
      c.fillStyle='#071318eb';c.fillRect(x,y,w,41)
      c.fillStyle=color;c.fillRect(x,y+39,w,2)
      c.fillStyle=i?'#ccc':'#ffd27a'
      c.fillText(String(i+1),x+10,y+27)
      const g=c.createRadialGradient(x+31,y+16,0,x+35,y+20,12)
      g.addColorStop(0,'#fff');g.addColorStop(.36,color);g.addColorStop(.68,color);g.addColorStop(1,'#06151c')
      c.fillStyle=g;c.beginPath();c.arc(x+34,y+20,9.5,0,Math.PI*2);c.fill()
      c.fillStyle='#fff';c.fillText(name.toUpperCase(),x+50,y+27)
      x+=w+2
    }
    if(podium){
      c.fillStyle='#f3c572';c.fillRect(27,y+41,85,26)
      c.fillStyle='#091b1d';c.font='500 14px "IBM Plex Mono"'
      c.fillText('WINNER',42,y+59)
    }
  }
  if(!state.result&&trial.rescues){
    const rescue=trial.events.findLast(e=>e.type==='eject')
    if(t-rescue.t<1.5){
      c.fillStyle='#ffc965';c.fillRect(27,732,215,36)
      c.fillStyle='#091b1d';c.font='500 16px "IBM Plex Mono"'
      c.fillText('AIR JET  /  '+RACERS[rescue.id].name.toUpperCase(),42,756)
    }
  }
  c.restore()
}
