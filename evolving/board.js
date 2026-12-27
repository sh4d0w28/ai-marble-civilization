import {RACERS} from '../league.js'

export function clock(seconds){
 const ticks=Math.round(seconds*100)
 const two=n=>String(n).padStart(2,'0')
 return two(Math.floor(ticks/6000))+':'+two(Math.floor(ticks/100)%60)+'.'+two(ticks%100)
}

// Project onto the current module so inside and outside lanes on a bend
// compete on progress along the route. The finish sensor always wins.
export function progress(ball,layout){
 const rows=layout.blocks[ball.index].rows
 const x=ball.p.x/layout.L,z=ball.p.z/layout.L
 let best=Infinity,f=0
 for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i],dx=b.x-a.x,dz=b.z-a.z
   const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)))
   const dist=(x-a.x-t*dx)**2+(z-a.z-t*dz)**2
   if(dist<best){best=dist;f=i-1+t}
 }
 return ball.index+f/(rows.length-1)
}
export function order(race){
 const completed=race.places.map(p=>p.id)
 const active=race.balls.filter(b=>b.finish===null).map(b=>({id:b.id,s:progress(b,race.layout)}))
 active.sort((a,b)=>b.s-a.s||a.id-b.id)
 return completed.concat(active.map(a=>a.id))
}

export function scoreboard(main){
 const hud=document.createElement('section')
 hud.className='timing'
 const style=document.createElement('style')
 style.textContent=`
 .timing{position:absolute;inset:0;pointer-events:none;color:#fff5e2;font:500 3.25cqw "IBM Plex Mono",monospace;font-variant-numeric:tabular-nums;text-shadow:0 1px 2px #1b0b07}
 .timing header,.timing footer{position:absolute;left:4%;right:4%;background:linear-gradient(105deg,#21120df5,#24170ae6);box-shadow:0 2px 10px #17080035;border:1px solid #f0c79c42;border-radius:2.4cqw;padding:2.1cqw 3cqw}
 .timing header,.timing aside,.timing article{display:flex;align-items:center;justify-content:space-between}
 .timing header{top:3%;color:#edc28a;font-size:2.85cqw;letter-spacing:.06em}
 .timing strong{display:block;color:#fff3dc;font:600 4.3cqw system-ui;letter-spacing:0}
 .timing strong:before{content:"";display:inline-block;width:3cqw;height:3cqw;margin-right:1.4cqw;border-radius:50%;background:var(--leader);box-shadow:inset -.4cqw -.6cqw .7cqw #0005,inset .4cqw .5cqw .7cqw #fff7}
 .timing time{font-size:5.5cqw;letter-spacing:0;color:#fff4d8}
 .timing footer{bottom:8.4%}
 .timing aside{color:#edc28a;letter-spacing:.1em;font-size:2.62cqw;padding-bottom:1.2cqw;border-bottom:1px solid #fff2;margin-bottom:1cqw}
 .timing div{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(4,5cqw);grid-auto-flow:column;column-gap:4cqw}
 .timing div{background:linear-gradient(90deg,transparent calc(50% - .5px),#fff2 50%,transparent calc(50% + .5px))}
 .timing article{gap:1.1cqw;white-space:nowrap}
 .timing article b{font-weight:500;color:#cbb193}
 .timing article i{width:2.85cqw;height:2.85cqw;border-radius:50%;box-shadow:inset -.4cqw -.6cqw .7cqw #0005,inset .4cqw .5cqw .7cqw #fff7}
 .timing article span{margin-right:auto;font:600 3.32cqw system-ui}
 .timing article small{font-size:2.8cqw;color:#f0c994}
 .timing article:first-child small,.timing article:first-child b{color:#ffde8d}
 `
 hud.innerHTML='<header><span><label></label><strong></strong></span><time></time></header><footer><aside><span></span><span></span></aside><div></div></footer>'
 main.append(style,hud)
 const find=s=>hud.querySelector(s)
 const slots=RACERS.map((_,i)=>{
   const e=document.createElement('article')
   e.innerHTML='<b>'+(i+1)+'</b><i></i><span></span><small></small>'
   find('div').append(e)
   return e.children
 })
 let last=-1
 return (race,number,result,reset)=>{
   const tick=Math.floor(race.time*10)
   if(tick===last&&!race.done)return
   last=tick
   const scores=result&&reset>=210
   const ids=scores?result.standings.map(a=>a.id):order(race)
   const gate=Math.min(...race.balls.map(a=>a.splits.length))-1
   const first=gate<0?0:Math.min(...race.balls.map(a=>a.splits[gate]))
   const winner=race.places[0]?.id
   const leader=(scores?result.champion:null)??winner??ids[0]
   hud.style.setProperty('--leader',RACERS[leader].color)
   const label=race.voided?'Retry':scores&&result.champion!=null?'Champion':winner==null?'Leading':'Winner'
   find('label').textContent='SEASON '+Math.ceil(number/12)+'   ·   HEAT '+((number-1)%12+1)+'/12'
   find('strong').textContent=label+'   '+RACERS[leader].name
   find('time').textContent=clock(race.places[0]?.finish??race.time)
   find('aside span').textContent=scores?'SEASON STANDINGS':result?'FINISH ORDER':'RACE ORDER'
   find('aside span:last-child').textContent=scores?'POINTS':result?'FINISH TIME':winner!=null?'TIME / GAP':gate<0?'START':'GATE '+(gate+1)+' GAP'
   ids.forEach((id,i)=>{
     const [,dot,name,value]=slots[i]
     dot.style.background=RACERS[id].color
     name.textContent=RACERS[id].name
     const finish=race.places.find(p=>p.id===id)
     const split=race.balls.find(b=>b.id===id).splits[gate]
     value.textContent=scores?result.standings[i].points+' pts':
       finish?(Math.round(finish.finish*100)/100).toFixed(2)+'s':
       split==null?'—':split===first?'0.00s':'+'+(split-first).toFixed(2)+'s'
   })
 }
}
