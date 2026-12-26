import {RACERS} from '../league.js'
import {RELEASE} from './motion.js'
const pad=v=>String(v).padStart(2,'0')
function clock(t){
  const ms=Math.round(t*1000)
  return '00:'+pad(Math.floor(ms/1000))+'.'+String(ms%1000).padStart(3,'0')
}

// Draw the graphics into the final frame so browser capture and video match.
export function overlay(c,trial,heat){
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
  c.fillText(clock(Math.max(0,(win??t)-RELEASE)),512,80)
  c.textAlign='left'
  c.shadowColor='transparent'
  const starting=t<RELEASE
  const podium=win!==null
  const ids=order.slice(0,3).map(b=>b.id)
  let x=27
  // Move the strip above the finish line once the leader enters the final bend.
  const y=order[0].s>5.5?122:794
  if(starting){
    c.fillStyle='#071318ed';c.fillRect(x,y,173,40)
    c.fillStyle='#ffce74';c.font='500 18px "Oswald Variable"'
    c.fillText('ON GRID',x+17,y+27)
    for(let i=0;i<3;i++){
      c.fillStyle=t>.44*i?'#ff6033':'#68534c'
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
  c.restore()
}
