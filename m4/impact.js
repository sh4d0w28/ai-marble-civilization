import {impact,RATE} from '../sound.js'

// Soft onset and a short, damped resonance. Keep some variation between
// racers without adding an artificial high-frequency tick to every hit.
const cache=new Map()
function resonance(kind,id){
  const key=kind+id
  if(cache.has(key))return cache.get(key)
  const glass=kind==='glass'
  const samples=new Float32Array(Math.ceil(.19*RATE))
  const frequency=(glass?1080:295)*(1+.018*id)
  for(let i=0;i<samples.length;i++){
    const t=i/RATE,p=t*frequency*2*Math.PI
    const attack=1-Math.exp(-t*570)
    const ring=(Math.sin(p)+.29*Math.sin(p*1.64)+.13*Math.sin(p*2.43))*Math.exp(-t*(glass?64:52))
    const body=Math.sin(p*(glass ? .38 : .68))*Math.exp(-t*92)
    samples[i]=attack*(ring+.45*body)*(glass ? .064 : .049)
  }
  cache.set(key,samples)
  return samples
}
export function samplesFor(kind,id,dv,original=false){
  if(original)return impact(kind,id,.74)
  const force=dv==null ? .52 : Math.min(1,.15+.67*Math.sqrt(Math.max(0,dv)))
  if(kind==='glass'||kind==='wood'){
    const wave=resonance(kind,id)
    return wave.map(v=>v*force)
  }
  const sample=impact(kind,id,force)
  let low=0
  for(let i=0;i<sample.length;i++){
    low+=.21*(sample[i]-low)
    sample[i]=low*(kind==='finish' ? .62 : .38)
  }
  return sample
}
