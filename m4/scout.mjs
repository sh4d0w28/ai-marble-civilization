import {init} from '../m2/motion.js'
import {Season} from '../m2/season.js'
import {tour} from './tour.js'
await init()
for(const offset of [1,2,0]){
  let cases=0
  for(let seed=1;seed<=100&&cases<2;seed++){
    const s=new Season({seed,tour:tour(offset)})
    const h=s.heat
    while(!h.done)h.tick()
    const [first,second]=h.order()
    const gap=second.finish-first.finish
    if(h.voided||h.rescues)console.log('issue',offset,seed,h.events.filter(e=>e.type==='void'||e.type==='eject'))
    if(gap<.1&&!h.voided){cases++;console.log('photo',offset,seed,gap,h.time)}
    if(seed===1)console.log(h.course.id,h.time,h.events.filter(e=>e.type==='landing').length)
    s.free()
  }
}
