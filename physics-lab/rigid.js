import {race} from '../m4/rigid.js'
import {crystalPin} from '../m4/tuning.js'
import {tour as season} from '../m4/tour.js'
import {Foundry,foundry} from '../m4/foundry.js'
import {Guided} from '../m4/guided.js'
export {pinPosition} from '../m4/rigid.js'
export function tour(offset){
  return {...season(offset),heat:({course,seed,number,attempt,ids})=>course===foundry
    ?new Foundry(seed,number,attempt,ids):new Guided(course,seed,number,attempt,ids)}
}
export function trial(offset,radius=.33,pin=null){
  return {...season(offset),heat:spec=>race(spec,radius,pin&&{...crystalPin,...pin})}
}
