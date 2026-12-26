// Each branch is driven by a 29-second escapement. A color passes the
// same cup on the inclined elevator every eighth release.
import * as T from 'three'
import {dice} from './feeder.js'
import {rail,R,mouth,heightAt,sample} from './labyrinth.js'
const V=(x,y,z)=>new T.Vector3(x,y,z)
export const period=160, liftStart=128, step=period/8
export const wonder={id:'wonder',name:'Wooden Wonderland',version:'wonder-4.4'}
const paths=[
  [[[-8.35,0],[-8.35,6.68],[-5.15,6.68],[-5.15,3.42]],[[5.35,0],[5.35,2.25],[2.75,2.25],[2.75,6.68]]],
  [[[-8.35,0],[-5.15,3.42],[-8.35,6.68]],[[5.45,0],[5.45,6.68],[2.92,6.68],[2.92,3.42]]],
  [[[-8.35,0],[-8.35,2.22],[-5.7,2.22],[-5.7,6.68]],[[3.65,0],[5.46,2.35],[5.46,5.12],[3.2,5.12],[3.2,3.42]]],
  [[[-5.6,0],[-8.3,2.6],[-8.3,6.68],[-5.2,6.68],[-5.2,3.42]],[[5.46,0],[3.05,3.28],[5.46,6.68]]]
]
const centers=[-2,-1.35,-.45,-2.1,-1.53]
export const decks=paths.map((pair,i)=>{
  const x=centers[i],z=-15+8.5*i,y=17.9-i*4.4,tx=centers[i+1]
  const bowl=V(tx,y-2.12,z+5.05)
  const routes=pair.map(points=>{
    const end=points.at(-1)[1]
    return {sign:end<5?-1:1,line:rail([[x,z],...points.map(([u,v])=>[u,v+z]),[tx,z+end]],y,bowl.y+heightAt(mouth))}
  })
  const link=rail([[tx,bowl.z],[tx,z+8.5]],y-3.93,y-4.4)
  return {x,y,z,bowl,routes,link}
})
export const inlet=rail([[8.1,-17.9],[-2,-17.9],[-2,-15]],18.53,17.9)
export const outlet=rail([[-1.53,19],[-1.53,20.1],[8.1,20.1]],.3,-.17)
export const elevator=[outlet.at(-1),inlet[0]]
function trace(mask){
  const keys=[],cues=[],q=new T.Quaternion(),spin=q.clone()
  let t=0
  function run(line,duration,stage,mode='roll'){
    const dist=[0]
    for(let i=1;i<line.length;i++)dist.push(dist.at(-1)+line[i].distanceTo(line[i-1]))
    for(let i=keys.length?1:0;i<line.length;i++){
      const p=line[i],f=dist[i]/dist.at(-1)
      const time=t+duration*(mode==='drop'?Math.sqrt(f):mode==='roll'?f+.15*f*(1-f):f)
      const prev=keys.at(-1)
      if(i&&mode==='roll'){
        const d=p.clone().sub(line[i-1]),axis=V(d.z,0,-d.x).normalize()
        q.premultiply(spin.setFromAxisAngle(axis,d.length()/R)).normalize()
      }
      const speed=mode==='roll'?(prev?p.distanceTo(prev.p)/(time-prev.t):1):0
      keys.push({p,t:time,q:q.clone(),speed,stage})
    }
    t+=duration
  }
  run(inlet,6,-1)
  for(const [i,l] of decks.entries()){
    const branch=mask>>i&1,{line,sign}=l.routes[branch]
    cues.push({t,dv:.14})
    run(line,12.3,i)
    const spiral=[line.at(-1)]
    for(let k=1;k<=420;k++){
      const f=k/420,r=mouth*(1-f**1.6)
      const a=sign*(Math.PI/2+(branch?1:-1)*Math.PI*2*(2.55+i*.17)*f)
      spiral.push(l.bowl.clone().add(V(Math.cos(a)*r,heightAt(r),Math.sin(a)*r)))
    }
    run(spiral,13,i)
    run(Array.from({length:25},(_,k)=>spiral.at(-1).clone().lerp(l.link[0],(k/24)**2)),.8,i,'drop')
    cues.push({t,dv:.62})
    run(l.link,2.9,i)
  }
  run(outlet,6,4)
  cues.push({t,dv:.27})
  run([elevator[0],elevator[0].clone().lerp(elevator[1],.001),elevator[1]],period-liftStart,5,'lift')
  return {keys,cues,mask,duration:t}
}
let routes
export function circuits(){return routes??=Array.from({length:16},(_,i)=>trace(i))}
// Seeded decks vary independently by marble and by 16-lap block.
// Consecutive blocks also avoid a repeat at their shared boundary.
export function routeDeck(seed,id,block){
  const rand=dice((seed^Math.imul(id+1,0x7f4a7c15)^Math.imul(block+1,0x41c64e6d))>>>0)
  const order=Array.from({length:16},(_,i)=>i)
  for(let i=15;i>0;i--){
    const j=Math.floor(rand()*(i+1))
    ;[order[i],order[j]]=[order[j],order[i]]
  }
  // Disjoint parity for first and last, with each color alternating roles.
  const even=(id+seed)&1
  const first=order.findIndex(v=>(v&1)===even)
  ;[order[0],order[first]]=[order[first],order[0]]
  const last=order.findIndex(v=>(v&1)!==even)
  ;[order[15],order[last]]=[order[last],order[15]]
  return order
}
export class Wonderland{
  constructor(seed,sound){
    this.sound=sound
    this.seed=seed
    this.time=-1
    this.fade=0
    this.round=1
    this.heat={course:wonder,voided:false,switches:[0,0,0,0],balls:Array.from({length:8},(_,id)=>{
      const q=new T.Quaternion()
      return {id,slot:id,p:new T.Vector3(),q,b:{rotation:()=>q},s:0,finish:null}
    })}
    this.advance(0)
  }
  get frame(){return this}
  get angle(){return 'mill'}
  get speed(){return this.heat.balls.reduce((n,a)=>n+a.speed,0)}
  advance(time){
    this.heat.time=time
    this.heat.switches.fill(0)
    for(const a of this.heat.balls){
      const lap=Math.floor((time+a.id*step)/period),start=lap*period-a.id*step
      a.age=time-start
      const block=Math.floor(lap/16)
      if(a.block!==block){
        a.block=block
        a.order=routeDeck(this.seed,a.id,block)
      }
      a.mask=a.order[lap%16]
      const route=circuits()[a.mask]
      sample(route,a.age,a)
      for(let i=0;i<4;i++){
        const d=Math.abs(a.age-(6+29*i))
        if(d<2)this.heat.switches[i]=(a.mask>>i&1?1:-1)*(1-T.MathUtils.smoothstep(d,.7,2))
      }
      if(this.time>=0)for(const e of route.cues){
        const t=start+e.t
        if(t>this.time&&t<=time)this.sound({t,id:a.id,kind:'wood',dv:e.dv,x:a.p.x})
      }
    }
    this.time=time
  }
  free(){}
}
