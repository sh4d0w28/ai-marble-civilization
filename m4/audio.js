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
export function hit(kind,id=0,dv,original=false,scale=1){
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
  node.connect(bus)
  node.start()
}

// Rolling friction follows the measured motion. One filtered noise source
// serves all the marbles, and falls silent once they reach the well.
export function rolling(speed){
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
  roll.filter.frequency.setTargetAtTime(210+level*230,ctx.currentTime,.13)
  roll.gain.gain.setTargetAtTime(.052*level,ctx.currentTime,.16)
}
