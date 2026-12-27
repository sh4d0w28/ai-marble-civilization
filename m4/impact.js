import {impact,RATE} from '../sound.js'

// A brief contact excites several independently damped modes. Short
// reflections return from the rails and the supporting wooden blocks.
const cache=new Map()
function resonance(kind,id){
  const key=kind+id
  if(cache.has(key))return cache.get(key)
  const glass=kind==='glass'
  const samples=new Float32Array(Math.ceil(.105*RATE))
  let seed=1271+id*3181
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const modes=glass?
    [[480,.28,228],[1270,.22,217],[2430,.48,192],[3750,.58,152],[5140,.42,212],[6280,.27,327]]:
    [[198,.44,136],[357,.61,178],[596,.53,227],[870,.39,241],[1370,.4,298],[2150,.32,377],[3720,.25,462]]
  for(const [hz,gain,decay] of modes){
    const frequency=hz*(1+(random()-.5)*(glass?.075:.32))
    const phase=random()*Math.PI
    for(let i=0;i<samples.length;i++){
      const t=i/RATE
      samples[i]+=gain*Math.sin(t*2*Math.PI*frequency+phase)*Math.exp(-decay*.78*t)
    }
  }
  let grain=0
  for(let i=0;i<samples.length;i++){
    const t=i/RATE
    grain+=(random()*2-1-grain)*(glass?.62:.37)
    samples[i]=(samples[i]+grain*1.55*Math.exp(-t*480))*(1-Math.exp(-t*10600))
  }
  const direct=samples.slice()
  for(const delay of [.0031,.0081,.014,.023,.039]){
    const start=Math.round(RATE*delay*(.88+.24*random()))
    const amount=.31*Math.exp(-delay*52)
    let reflected=0
    for(let i=start;i<samples.length;i++){
      reflected+=.41*(direct[i-start]-reflected)
      samples[i]+=amount*reflected
    }
  }
  // A small room scatters the tail over a few tens of milliseconds.
  for(let j=0;j<32;j++){
    const delay=.009+.063*random()
    const start=Math.round(RATE*delay)
    const amount=(random()-.5)*.31*Math.exp(-delay*38)
    for(let i=start;i<samples.length;i++)samples[i]+=amount*direct[i-start]
  }
  const peak=samples.reduce((max,v)=>Math.max(max,Math.abs(v)),0)
  const wave=samples.map(v=>v*(glass?.072:.049)/peak)
  cache.set(key,wave)
  return wave
}
// Air escapes around the rubber lip, then the cup snaps tight. Sweep
// the cavity resonance over a few milliseconds and damp it immediately.
function suction(id){
  const samples=new Float32Array(Math.round(.135*RATE))
  let seed=971+id*1031,low=0,high=0,phase=0
  const size=.93+.021*((id*5)%8)
  for(let i=0;i<samples.length;i++){
    const t=i/RATE
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    high+=.31*(seed/2147483648-1-high)
    low+=.07*(high-low)
    const air=(high-low)*.88*Math.sin(Math.PI*Math.min(1,t/.055))**2
    const u=Math.max(0,t-.034)
    phase+=2*Math.PI*size*(325+675*(1-Math.exp(-u*62))*Math.exp(-u*15)-140*Math.exp(-u*110))/RATE
    const seal=(1-Math.exp(-u*1700))*Math.exp(-u*73)
    const rubber=Math.sin(phase)+.23*Math.sin(phase*1.77)+.25*Math.sin(phase*.54)
    samples[i]=.031*(air+seal*rubber)*Math.min(1,(samples.length-1-i)/240)
  }
  return samples
}
export function samplesFor(kind,id,dv,original=false){
  if(kind==='suction')return suction(id)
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
