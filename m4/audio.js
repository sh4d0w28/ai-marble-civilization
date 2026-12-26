import {samplesFor} from './impact.js'
import {RATE} from '../sound.js'
let ctx,bus,roll,last=-1,cluster=0
const button=document.querySelector('#sound')
export async function toggle(){
  if(!ctx){
    ctx=new AudioContext()
    bus=ctx.createDynamicsCompressor()
    bus.threshold.value=-23
    bus.knee.value=6
    bus.ratio.value=5
    bus.attack.value=.003
    bus.release.value=.15
    const ceiling=ctx.createWaveShaper()
    ceiling.curve=Float32Array.from({length:4097},(_,i)=>.14*Math.tanh((i-2048)/287))
    bus.connect(ceiling).connect(ctx.destination)
    ctx.onstatechange=()=>{
      const enabled=ctx.state==='running'
      button.textContent=enabled?'Sound on · Mute':'Enable sound'
      button.setAttribute('aria-pressed',String(enabled))
    }
  }else if(ctx.state==='running'){
    await ctx.suspend()
    return
  }
  await ctx.resume()
}
button.onclick=toggle
export function hit(kind,id=0,dv,original=false,scale=1,x){
  if(ctx?.state!=='running')return
  const now=ctx.currentTime
  cluster*=Math.exp(-(now-last)/.048)
  last=now
  const gain=scale/(1+.6*cluster)
  cluster++
  const samples=samplesFor(kind,id,dv,original)
  for(let i=0;i<samples.length;i++)samples[i]*=gain
  const buffer=ctx.createBuffer(1,samples.length,RATE)
  buffer.copyToChannel(samples,0)
  const node=ctx.createBufferSource()
  node.buffer=buffer
  if(Number.isFinite(x)&&ctx.createStereoPanner){
    const pan=ctx.createStereoPanner()
    pan.pan.value=Math.max(-.81,Math.min(.81,x/10))
    node.connect(pan).connect(bus)
  }else node.connect(bus)
  node.start()
}

// Rolling friction follows the measured motion. One filtered noise source
// serves all the marbles, and falls silent once they reach the well.
export function rolling(speed,balls,time=0){
  if(ctx?.state!=='running')return
  if(!roll){
    const noise=ctx.createBuffer(1,3*RATE,RATE)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    const source=ctx.createBufferSource()
    source.buffer=noise
    source.loop=true
    const filter=ctx.createBiquadFilter()
    filter.type='lowpass'
    filter.frequency.value=390
    const gain=ctx.createGain()
    gain.gain.value=0
    source.connect(filter).connect(gain).connect(bus)
    source.start()
    roll={filter,gain}
  }
  const level=Math.min(1,speed/10)
  if((balls||roll.banks)&&ctx.createStereoPanner){
    if(!roll.banks){
      // Separate filtered rolling bands plus two diffuse, slow air layers.
      // Each channel has its own loop length, avoiding a centered mono hiss.
      roll.banks=[-1,1].map(side=>{
        const pan=ctx.createStereoPanner()
        pan.pan.value=side*.68
        pan.connect(bus)
        function layer(seconds,frequency){
          const noise=ctx.createBuffer(1,Math.floor(seconds*ctx.sampleRate),ctx.sampleRate)
          const data=noise.getChannelData(0)
          for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
          const src=ctx.createBufferSource(),eq=ctx.createBiquadFilter(),gain=ctx.createGain()
          src.buffer=noise;src.loop=true
          eq.type='lowpass';eq.frequency.value=frequency
          gain.gain.value=0
          src.connect(eq).connect(gain).connect(pan)
          src.start()
          return {eq,gain:gain.gain}
        }
        return {side,rush:layer(4.2+side*.28,390),air:layer(7.1+side*.73,180)}
      })
    }
    for(const {side,rush,air} of roll.banks){
      let energy=0
      for(const a of balls??[])if(!a.hidden)energy+=a.speed*(.5+side*Math.max(-.48,Math.min(.48,a.p.x/16)))
      const weight=Math.min(1,energy/7)
      rush.eq.frequency.setTargetAtTime(210+weight*260,ctx.currentTime,.2)
      rush.gain.setTargetAtTime(.032*weight,ctx.currentTime,.17)
      const breeze=.5+.28*Math.sin(time*.19+side)+.2*Math.sin(time*.071)
      air.eq.frequency.setTargetAtTime(115+175*breeze,ctx.currentTime,.5)
      air.gain.setTargetAtTime(speed>0 ? .013*breeze : 0,ctx.currentTime,.5)
    }
  }
  roll.filter.frequency.setTargetAtTime(210+level*230,ctx.currentTime,.13)
  roll.gain.gain.setTargetAtTime((roll.banks ? .012 : .052)*level,ctx.currentTime,.16)
}
