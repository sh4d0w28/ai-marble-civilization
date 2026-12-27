import {rollingContacts} from './rolling.js'
import {samplesFor} from './impact.js'
import {RATE} from '../sound.js'
let ctx,bus,roll,last=-1,cluster=0
const button=document.querySelector('#sound')
export const audioSession=()=>({ctx,bus})
export function restoreAudio(session){
  if(!session?.ctx)return
  ;({ctx,bus}=session)
  ctx.onstatechange=()=>{
    const enabled=ctx.state==='running'
    button.textContent=enabled?'Sound on · Mute':'Enable sound'
    button.setAttribute('aria-pressed',String(enabled))
  }
  ctx.onstatechange()
}
export async function toggle(){
  if(!ctx){
    // Keep the stream's audio graph in the persistent tab across deployments.
    const Context=window.frameElement?.dataset.marbleViewer?parent.AudioContext:AudioContext
    ctx=new Context()
    bus=ctx.createDynamicsCompressor()
    bus.threshold.value=-23
    bus.knee.value=6
    bus.ratio.value=5
    bus.attack.value=.003
    bus.release.value=.15
    const ceiling=ctx.createWaveShaper()
    ceiling.curve=Float32Array.from({length:4097},(_,i)=>.14*Math.tanh((i-2048)/287))
    bus.connect(ceiling).connect(ctx.destination)
    restoreAudio({ctx,bus})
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

export function rolling(speed,balls){
  if(ctx?.state!=='running')return
  roll??=rollingContacts(ctx,bus)
  roll(speed,balls)
}
