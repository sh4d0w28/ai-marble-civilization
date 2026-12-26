import {init,Trial} from './motion.js'
await init()
const r=new Trial()
for(let i=0;i<120*18;i++){
  r.tick()
  if(i%120===119)console.log(r.time,r.balls.map(b=>b.s.toFixed(2)).join(' '),Math.max(...r.balls.map(b=>Math.abs(b.d))).toFixed(2))
}
console.log(r.events.filter(e=>['finish','gate','landing'].includes(e.type)),r.events.length)
r.free()
