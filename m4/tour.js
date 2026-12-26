import {race} from './rigid.js'
import {schedule} from './courses.js'
import {feeder,cup} from './feeder.js'
import {grid} from '../m2/season.js'
export const TOUR_KEY='marble-civilization:tour:v4'
export function tour(offset=1){
  return {
    key:TOUR_KEY,
    spec(seed,number,attempt,base){
      const course=schedule(number,offset)
      // Rotate draw assignments back by the index angle. Every racer starts
      // in the first pair three times, regardless of the random drum phase.
      const sequence=grid(base,number)
      const {offset:shift}=feeder(seed)
      const ids=sequence.map((_,i)=>sequence[(i+shift)%8])
      const draw=feeder(seed,ids)
      for(const slot of draw.slots)slot.pos=cup(course,0,slot.slot,0)
      return {course,number,attempt,seed,...draw}
    },
    heat:race
  }
}
