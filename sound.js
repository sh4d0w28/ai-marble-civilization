// Short, non-musical impacts. The same samples are used for live play and offline captures.
export const RATE=48000
export function impact(kind,id,force){
  const sample=new Float32Array(Math.floor(RATE*.27))
  const [freq,decay,gain]={
    wood:[238,.032,.33],metal:[1110,.064,.19],peg:[1320,.023,.17],glass:[1960,.017,.14],gate:[430,.04,.24],
    finish:[1740,.062,.16],clock:[750,.014,.13]
  }[kind]
  let seed=419+id
  for(let i=0;i<sample.length;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    const noise=seed/2147483648-1
    const t=i/RATE
    const p=t*freq*(1+id*.021)*Math.PI*2
    const tap=noise*.65*Math.exp(-t*530)
    const ring=(Math.sin(p)*.48+Math.sin(p*2.36)*.28+Math.sin(p*3.91)*.15)*Math.exp(-t/decay)
    const body=Math.sin(p*.23)*.53*Math.exp(-t*140)
    const material=kind==='wood'?noise*.23*Math.exp(-t*92)+ring*.6+body*1.5:
      kind==='metal'?ring+.21*Math.sin(p*1.69)*Math.exp(-t*22):ring+body
    sample[i]=(tap+material)*gain*Math.min(1.45,force)*Math.min(1,t*2000)
  }
  return sample
}

let context,enabled=false
export async function toggleSound(){
  context??=new AudioContext()
  if(!enabled)await context.resume()
  enabled=!enabled
  if(enabled)play('gate')
  return enabled
}
export function play(kind,id=0,force=1){
  if(!enabled)return
  const wave=impact(kind,id,force)
  const buffer=context.createBuffer(1,wave.length,RATE)
  buffer.copyToChannel(wave,0)
  const source=context.createBufferSource()
  source.buffer=buffer
  source.connect(context.destination)
  source.start()
}
