import {progress} from './board.js'

// Observe the physics clock, never the render cadence. A closing pair
// can get the camera before it trades places. A chase needn't end in a pass.
export class Battles{
 constructor(){
   this.ready=4.1
   this.count=0
   this.previous=[]
 }
 sample(race){
   if(race.ticks%12)return
   const {time,balls,layout}=race,{blocks,L}=layout
   if(race.places.length||race.done){this.shot=null;return}
   if(!this.shot&&time<this.ready-.2)return
   const ranked=balls.map(a=>{
     const s=progress(a,layout)
     const old=this.previous[a.id]??s
     this.previous[a.id]=s
     return {a,s,pace:(s-old)*10}
   }).sort((a,b)=>b.s-a.s)
   const distance=(a,b)=>Math.hypot(a.p.x-b.p.x,a.p.y-b.p.y,a.p.z-b.p.z)/L
   const covered=a=>blocks[a.index].kind==='tunnel'
   const shot=this.shot
   if(shot){
     const [front,chaser]=shot.ids.map(id=>ranked.find(v=>v.a.id===id))
     const age=race.ticks-shot.tick
     const split=distance(front.a,chaser.a)>1.42
     if(age>=432||split||covered(front.a)||covered(chaser.a)){
       this.shot=null
       this.ready=time+3.5
     }else if(!shot.passed&&chaser.s-front.s>.035)shot.passed=time
     return
   }
   if(time<this.ready||ranked[0].s>=blocks.length-2.42)return
   let best
   for(let i=0;i<ranked.length-1;i++){
     const {a,s,pace}=ranked[i],{a:b,s:t,pace:q}=ranked[i+1]
     const gap=s-t,closing=q-pace,apart=distance(a,b)
     if(covered(a)||covered(b)||apart>.78||gap>.34||q<.045)continue
     // Don't start on a pair about to disappear under a portal.
     if([a,b].some(v=>blocks[v.index+1]?.kind==='tunnel'))continue
     const catching=closing>.045&&gap>.012&&gap/closing<1.3
     if(!catching&&time-this.ready<1.2)continue
     const score=(catching?3:0)+(i===0?1:0)+Math.min(.8,closing)-i*.14-apart*.55
     if(!best||score>best.score)best={score,a,b}
   }
   if(!best)return
   const {a,b}=best
   const block=blocks[a.index]
   const row=block.rows[Math.round((progress(a,layout)-a.index)*(block.rows.length-1))]
   const center=['x','y','z'].map(k=>(a.p[k]+b.p[k])*.5)
   this.shot={ids:[a.id,b.id],tick:race.ticks,start:time,center,dx:row.dx,dz:row.dz,
     index:a.index,style:(this.count+race.number-1)%3}
   this.count++
 }
}
