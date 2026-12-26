import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import {Heat,DT,RELEASE,RADIUS} from '../m2/motion.js'
import {basis,lane,FINISH,WIDTH} from '../m1/track.js'
import {feeder,cup,DRUM} from './feeder.js'

// Taller outside wall through the rotors, shared with the glass guard mesh.
export const guardVertices=[],guardIndices=[]
for(let i=0;i<=96;i++){
  for(const height of [.76,1.63])guardVertices.push(...lane(-9.9+i*.05,WIDTH,height).toArray())
  const j=i*2
  if(i)guardIndices.push(j-2,j-1,j,j,j-1,j+1)
}
const port=-11.52
const p=lane(port)
export const foundry={id:'foundry',version:'foundry-4.1',name:'THE FOUNDRY',hub:[p.x,p.y+2.27,p.z-DRUM],basis,finish:FINISH}
export class Foundry extends Heat{
  constructor(seed,number=1,attempt=0,ids){
    super(seed,number,attempt,ids)
    const guard=this.world.createCollider(R.ColliderDesc.trimesh(new Float32Array(guardVertices),new Uint32Array(guardIndices)).setFriction(.035).setRestitution(.21))
    this.types.set(guard.handle,'wall')
    this.course=foundry
    this.id=[foundry.version,number,attempt,seed].join('/')
    this.draw=feeder(seed,ids)
    for(const ball of this.balls){
      const spec=this.draw.slots[ball.slot]
      ball.b.setEnabled(false)
      const {center,normal,right,fwd}=basis(port,spec.d)
      ball.s=ball.best=port-spec.rank*.001
      ball.d=spec.d
      ball.last=spec.at
      ball.p.copy(cup(foundry,0,ball.slot,this.draw.offset))
      ball.feeding=true
      ball.out=center.addScaledVector(normal,RADIUS+.05)
      ball.push=fwd.multiplyScalar(spec.power)
      ball.spin=right.multiplyScalar(spec.power/RADIUS)
    }
  }
  tick(){
    if(this.done)return
    const t=this.time+DT
    for(const ball of this.balls){
      if(!ball.feeding)continue
      const {slot,b}=ball,spec=this.draw.slots[slot]
      const u=t-spec.at
      if(u>=.46){
        b.setTranslation(ball.out,true)
        b.setLinvel(ball.push,true)
        b.setAngvel(ball.spin,true)
        b.setEnabled(true)
        ball.p.copy(ball.out)
        ball.feeding=false
        this.events.push({type:'gate',t,id:ball.id})
      }else{
        ball.p.copy(cup(foundry,Math.min(t,spec.at),slot,this.draw.offset)).lerp(ball.out,T.MathUtils.smoothstep(u,0,.46))
      }
    }
    super.tick()
  }
}
