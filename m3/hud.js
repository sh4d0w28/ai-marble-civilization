import {RACERS} from '../league.js'
import {RELEASE} from '../m2/motion.js'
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
  c.fillText(trial.course?.name??'THE FOUNDRY',36,0,290)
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

  let x=27
  const y=view==="finish"?784:748
  if(view==="transit"){c.restore();return}
  if(state.replay){
    const {gap,places,champion}=state.replay
    const win=RACERS[places[0].id]
    const label=gap<.1?'PHOTO FINISH':'FINAL HEAT'
    c.fillStyle='#08161af2';c.fillRect(28,139,396,52)
    c.fillStyle='#ffca6b';c.fillRect(28,139,116,52)
    c.fillStyle='#08161a';c.font='650 23px "Oswald Variable"'
    c.fillText('REPLAY',45,173)
    c.fillStyle='#fff';c.font='500 20px "Oswald Variable"'
    c.fillText(label,164,172)
    c.fillStyle='#ffce74';c.font='500 17px "IBM Plex Mono"'
    c.fillText(state.frozen?'HOLD':'1/6×',353,172)
    if(state.frozen){
      c.fillStyle='#08161a80';c.fillRect(0,478,540,4)
      c.fillStyle='#ffca6b';c.fillRect(0,479,540,2)
      const p=state.marker
      c.strokeStyle='#ffde96';c.lineWidth=3
      c.beginPath();c.arc(p.x,p.y,60,0,Math.PI*2);c.stroke()
      c.fillStyle='#ffca6b';c.beginPath();c.arc(p.x,p.y,6,0,Math.PI*2);c.fill()
      c.fillStyle='#061417';c.fillRect(p.x-43,p.y-100,86,30)
      c.fillStyle='#fff';c.textAlign='center';c.font='500 18px "Oswald Variable"'
      c.fillText(win.name.toUpperCase(),p.x,p.y-78)
      c.textAlign='left'
    }
    const passed=order[0].finish!==null
    c.fillStyle=passed?'#ffd070':'#ffffffbf'
    for(const side of [0,1]){
      c.save();c.translate(side?540:0,480);c.scale(side?-1:1,1)
      c.beginPath();c.moveTo(0,-7);c.lineTo(27,0);c.lineTo(0,7);c.fill();c.restore()
    }
    c.fillStyle='#061417ed';c.fillRect(28,700,408,119)
    c.fillStyle=win.color;c.fillRect(28,700,6,119)
    c.font='500 15px "IBM Plex Mono"';c.fillStyle='#ffce74'
    c.fillText('HEAT WINNER',52,729)
    c.fillText('MARGIN',254,729)
    c.font='650 36px "Oswald Variable"';c.fillStyle=win.color
    c.fillText(win.name.toUpperCase(),51,772)
    c.fillStyle='#fff'
    c.fillText(gap<.1?(gap*1000).toFixed(1)+' ms':gap.toFixed(3)+' s',253,772)
    c.font='500 15px "IBM Plex Mono"'
    c.fillText(champion===null?'2ND   '+RACERS[places[1].id].name.toUpperCase():'SEASON CHAMPION   '+RACERS[champion].name.toUpperCase(),52,802)
  }else if(state.result){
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
  }else{
    const leader=RACERS[order[0].id]
    const done=order.filter(b=>b.finish!==null).length
    const [first,second]=state.table
    const stakes=heat===1?'SEASON OPENER   /   10 PTS TO WIN':
      (heat===12?'FINAL':'TITLE')+'   '+RACERS[first.id].name.toUpperCase()+' '+first.points+'  ·  '+RACERS[second.id].name.toUpperCase()+' '+second.points
    c.fillStyle='#051315ed'
    c.beginPath();c.roundRect(28,y,407,101,9);c.fill()
    c.fillStyle=starting?'#ffca6b':leader.color;c.fillRect(28,y+6,5,52)
    c.fillStyle='#ffcd76';c.font='500 15px "IBM Plex Mono"'
    c.fillText(starting?'GRID':podium?'WINNER':'LEADER',48,y+39)
    if(starting){
      c.font='650 28px "Oswald Variable"';c.fillStyle='#fff'
      c.fillText(heat===12?'FINAL HEAT':'READY',124,y+43)
      for(let i=0;i<3;i++){
        c.fillStyle=t>.8*i?'#ff6033':'#68534c'
        c.beginPath();c.arc(327+i*31,y+33,9,0,2*Math.PI);c.fill()
      }
    }else{
      const g=c.createRadialGradient(131,y+27,0,136,y+33,16)
      g.addColorStop(0,'#fff');g.addColorStop(.36,leader.color);g.addColorStop(.72,leader.color);g.addColorStop(1,'#06151c')
      c.fillStyle=g;c.beginPath();c.arc(136,y+33,15,0,2*Math.PI);c.fill()
      c.fillStyle='#fff';c.font='650 31px "Oswald Variable"'
      c.fillText(leader.name.toUpperCase(),160,y+44)
      for(let i=0;i<8;i++){
        c.fillStyle=i<done?RACERS[order[i].id].color:'#485353'
        c.beginPath();c.roundRect(296+15*i,y+23,10,20,3);c.fill()
      }
    }
    c.fillStyle='#ffffff26';c.fillRect(48,y+62,362,1)
    c.font='500 15px "IBM Plex Mono"';c.fillStyle='#f2dfbc'
    c.fillText(stakes,48,y+87)
  }
  if(!state.result&&trial.rescues){
    const rescue=trial.events.findLast(e=>e.type==='eject')
    if(t-rescue.t<1.5){
      c.fillStyle='#ffc965';c.fillRect(27,683,215,36)
      c.fillStyle='#091b1d';c.font='500 16px "IBM Plex Mono"'
      c.fillText('AIR JET  /  '+RACERS[rescue.id].name.toUpperCase(),42,707)
    }
  }
  c.restore()
}
