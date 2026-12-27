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
 .timing{position:absolute;inset:0;pointer-events:none;color:#fff3dd;font:600 3cqw/1.1 system-ui,sans-serif;font-variant-numeric:tabular-nums;text-shadow:0 .26cqw .7cqw #120900;--gold:#ffb126;--edge:#efc08b99}
 .timing header{position:absolute;inset:0 0 auto;padding:1.6cqw 2.6cqw 1.3cqw;background:linear-gradient(180deg,#130e0bfa,#1e120fd9 82%,transparent)}
 .timing nav,.timing section,.timing strong,.timing aside,.timing article,.timing label{display:flex;align-items:center}
 .timing nav{height:7.8cqw;margin:0 1.7cqw .7cqw;gap:1.5cqw}
 .timing svg{flex:none;color:var(--gold);width:7.8cqw}
 .timing h1{margin:0;color:#fffaf1;letter-spacing:.1cqw;font:900 3.5cqw/1 system-ui,sans-serif}
 .timing h1 span{display:block;color:var(--gold);font:700 1.94cqw/1.5 system-ui,sans-serif;letter-spacing:.43cqw}
 .timing label{margin-left:4.8cqw;flex:1;justify-content:space-evenly;color:#ffd8a3;font-weight:750;font-size:3.15cqw;white-space:nowrap;letter-spacing:.1cqw}
 .timing label:before{content:"";width:.23cqw;height:6.6cqw;background:linear-gradient(#ffe7a1,#de790b);transform:skew(-26deg);margin-right:2cqw}
 .timing label b{color:var(--gold);font-weight:750}
 .timing section{height:8.8cqw;border:1px solid var(--edge);border-radius:2.15cqw;padding:0 2.5cqw 0 3.1cqw;background:linear-gradient(105deg,#311f10db,#261911c9);box-shadow:0 .5cqw 1.1cqw #09030038}
 .timing strong{margin-right:auto;font-size:3.95cqw;gap:2.4cqw;letter-spacing:-.08cqw;white-space:nowrap}
 .timing i,.timing strong:before{content:"";display:block;flex:none;width:2.65cqw;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 29% 23%,#fff8,transparent 47%),var(--ball,var(--leader));box-shadow:inset -.3cqw -.4cqw .6cqw #0004,inset .14cqw .12cqw .25cqw #fff9,0 0 .9cqw #0006}
 .timing strong:before{width:4.05cqw;box-shadow:inset -.4cqw -.4cqw .7cqw #0003,inset .2cqw .18cqw .4cqw #fffa,0 0 1.7cqw color-mix(in srgb,var(--leader) 42%,transparent)}
 .timing section svg{width:4.9cqw;margin:0 2cqw 0 3.8cqw}
 .timing section em{height:4.5cqw;border-left:1px solid var(--edge)}
 .timing time{font:750 4.45cqw/1 system-ui,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:.11cqw;color:#ffe0b2}
 .timing footer{position:absolute;top:22cqw;left:2.6cqw;width:33.8cqw;background:linear-gradient(100deg,#1c100bee,#271911b8);box-shadow:0 .5cqw 1.5cqw #12090030;border:1px solid #f6bd765e;border-radius:1.7cqw;overflow:hidden}
 .timing aside{height:5.2cqw;justify-content:space-between;padding:0 1.3cqw;color:#ffce89;background:#1a0e09b8;font-size:2.05cqw;font-weight:750;letter-spacing:.04cqw;white-space:nowrap}
 .timing article{height:5.25cqw;gap:.95cqw;padding:0 1.25cqw 0 .65cqw;border-top:1px solid #ffe0ad20;white-space:nowrap}
 .timing article b{width:3cqw;text-align:center;font:600 2.65cqw system-ui;color:#dec5a5}
 .timing article span{margin-right:auto;font:650 2.85cqw system-ui}
 .timing article small{font-size:2.45cqw;font-weight:500;color:#ffe4c0}
 .timing article:first-child{background:linear-gradient(90deg,#daa03847,#d290191f);box-shadow:inset .5cqw 0 var(--gold)}
 .timing article:first-child b,.timing article:first-child small{color:#ffcc6d;font-weight:750}
 `
 hud.innerHTML=`
 <header>
   <nav aria-label="Tournament">
     <svg aria-hidden="true" viewBox="0 0 80 62" fill="currentColor">
       <defs><g id="crab-side">
         <path d="M19 1C1 4-3 20 14 24L8 15l11 5 7-8-10-3z"/>
         <path fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round" d="M13 20q0 9 10 10M20 35Q9 36 5 30m14 11Q5 41 4 49m20-3Q9 49 14 56m15-7q-10 5-6 10M29 24l-3-6"/>
         <circle cx="26" cy="17" r="3.3"/>
       </g></defs>
       <use href="#crab-side"/><use href="#crab-side" transform="translate(80 0) scale(-1 1)"/>
       <path d="M17 34Q18 21 40 21T63 34Q62 53 40 53T17 34"/>
     </svg>
     <h1>MINICRAB<span>TOURNAMENT</span></h1>
     <label><span></span>•<b></b></label>
   </nav>
   <section>
     <strong></strong><em></em>
     <svg aria-hidden="true" viewBox="0 0 24 26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
       <circle cx="12" cy="15" r="9.3"/><path d="M10 2h4m-2 0v3m7 3 2-2M12 9v6l2 1.5"/>
     </svg>
     <time></time>
   </section>
 </header>
 <footer><aside><span></span><span></span></aside><div></div></footer>`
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
   find('label span').textContent='SEASON '+Math.ceil(number/12)
   find('label b').textContent='HEAT '+((number-1)%12+1)+'/12'
   find('strong').textContent=label+'   '+RACERS[leader].name
   find('time').textContent=clock(race.places[0]?.finish??race.time)
   find('aside span').textContent=scores?'SEASON STANDINGS':result?'FINISH ORDER':'RACE ORDER'
   find('aside span:last-child').textContent=scores?'':result?'TIME':winner!=null?'TIME / GAP':gate<0?'START':'GAP'
   ids.forEach((id,i)=>{
     const [,dot,name,value]=slots[i]
     dot.style.setProperty('--ball',RACERS[id].color)
     name.textContent=RACERS[id].name
     const finish=race.places.find(p=>p.id===id)
     const split=race.balls.find(b=>b.id===id).splits[gate]
     value.textContent=scores?result.standings[i].points+' pts':
       finish?(Math.round(finish.finish*100)/100).toFixed(2)+'s':
       split==null?'—':split===first?'0.00s':'+'+(split-first).toFixed(2)+'s'
   })
 }
}
