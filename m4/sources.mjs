import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
export function physicsHash(course){
  const files=['package-lock.json','m1/track.js','m1/motion.js','m2/motion.js','m2/season.js',
    'm4/feeder.js','m4/foundry.js','m4/courses.js','m4/tour.js','m4/tuning.js','m4/rigid.js']
  if(course==='observatory')files.push('m4/observatory.js')
  if(course==='willow'||course==='maple')files.push('m4/wood.js')
  const hash=createHash('sha256')
  for(const file of files)hash.update(readFileSync(file))
  return hash.digest('hex')
}
