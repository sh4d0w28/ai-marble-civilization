import { FINISH } from './physics.js'

// The printed playfield is generated once in the same coordinates as the solver.
export function enamel(race) {
  const sheet = document.createElement('canvas')
  sheet.width = 1350
  sheet.height = 2400
  const c = sheet.getContext('2d')
  c.scale(125,125)
  c.translate(5.4,2)
  function rect(x,y,w,h,fill){
    c.fillStyle = fill
    c.fillRect(x,y,w,h)
  }
  function line(path,color,w=.013){
    c.beginPath()
    path.forEach(([x,y]) => c.lineTo(x,y))
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke()
  }
  function ring(x,y,r,color,w=.014,start=0,end=2*Math.PI){
    c.beginPath()
    c.arc(x,y,r,start,end)
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke()
  }
  function halo(x,y,r,...colors){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    rect(x-r,y-r,r*2,r*2,g)
  }
  function gradient(x,y,x2,y2,...colors){
    const g=c.createLinearGradient(x,y,x2,y2)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    return g
  }
  function ticks(x,y,r,n,major,minor,color){
    c.save()
    c.translate(x,y)
    for(let i=0;i<n;i++){
      line([[r,0],[r+(i%5===0?major:minor),0]],color,i%5===0?.029:.017)
      c.rotate(2*Math.PI/n)
    }
    c.restore()
  }
  const brass=gradient(-5,-1,4,16,'#875932','#fbe39e','#805023','#eab769','#95723f','#ffe5a5','#92582f')
  rect(-5.4,-2,10.8,19.2,gradient(-5.4,0,5.4,0,'#050a0b','#1b292e','#101b21','#1b292e','#050a0b'))
  rect(-5,0,10,15.86,gradient(0,0,0,16,'#0a2324','#1e5754','#123c3c','#1b4b48','#102f33','#082527'))
  c.save()
  c.beginPath()
  c.rect(-5,0,10,15.86)
  c.clip()
  halo(-2.1,3,7,'#52e4bf27','#83f5f310','#3bcada00')
  halo(2,12,6,'#27a99a24','#13777800')
  for(let i=-40;i<=60;i++){
    for(const sign of [1,-1]){
      line([[-5*sign,i*.6],[5*sign,i*.6+10]],'#c1fff112',.009)
    }
  }
  for(const s of [-1,1]){
    c.save()
    c.scale(s,1)
    for(let i=0;i<3;i++){
      const d=i*.085
      line([[4.68-d,.18],[4.68-d,2.34],[4.48-d,2.83],[4.1-d,3.28],[3.55-d,3.6]],'#b5ddc650',.015)
      line([[4.68-d,4.05],[4.68-d,8.2],[4.47-d,8.9],[4.12-d,9.4],[2.85-d,10.23]],'#b5ddc650',.015)
      line([[4.68-d,10.0],[4.68-d,12.17],[4.47-d,12.84],[3.95-d,13.37],[3-d,13.74]],'#b5ddc650',.015)
    }
    for(const y of [1.8,7.15,11.4]){
      for(let i=0;i<3;i++){
        const h=y-i*.22
        line([[4.04,h-.12],[4.18,h],[4.32,h-.12]],'#a6e9cc73',.055)
      }
    }
    // Recesses behind the brass bumpers.
    for(let i=0;i<race.rails.length;i+=3){
      const group=race.rails.slice(i,i+3)
      if(group[0].x1<0)continue
      const end=group.at(-1)
      c.beginPath()
      c.moveTo(5,group[0].y1)
      for(const p of group)c.lineTo(p.x2,p.y2)
      c.lineTo(5,end.y2+.06)
      c.fillStyle='#07191c'
      c.fill()
      for(let j=0;j<3;j++)
        line([[4.45+j*.16,end.y2-.1],[4.45+j*.16,end.y2-.24-j*.13]],'#9f834e',.05)
    }
    c.restore()
  }
  // Two clockwork wells and a large final escapement.
  for(const {x,y,length} of race.rotors){
    const r=length+.24
    halo(x,y,r+.36,'#071617','#081d20','#0a2628','#06141700')
    ring(x,y,r+.19,'#8fb1a874')
    ring(x,y,r+.13,'#c4a66b',.027)
    ring(x,y,r+.062,'#020d0f',.112)
    ring(x,y,r+.024,'#d7b07488',.014)
    ring(x,y,r-.21,'#699f9780')
    ring(x,y,r-.29,'#beded72f')
    ring(x,y,r*.58,'#7fab9d47')
    ticks(x,y,r-.055,80,-.15,-.072,'#ddb777a6')
    ticks(x,y,r*.58,40,.21,.035,'#81c8b63f')
    for(let i=0;i<8;i++){
      ring(x,y,r-.32,'#72ceb949',.058,i*Math.PI/4+.08,(i+1)*Math.PI/4-.08)
    }
    halo(x,y,.7,'#050b0e','#0a111200')
  }
  for(const {x,y,r} of race.pegs){
    ring(x,y,r+.125,'#91e3c565',.016)
    ring(x,y,r+.072,'#072426',.07)
    halo(x+.03,y+.046,.34,'#001015','#031314c9','#02111500')
  }
  for(const x of [-2.65,2.65]){
    for(let i=0;i<3;i++){
      const y=12.6+i*.28
      line([[x-.24,y-.16],[x,y],[x+.24,y-.16]],'#cfb57485',.065)
    }
  }
  for(let i=0;i<8;i++){
    const x=(i-3.5)*1.15
    ring(x,.9,.462,'#80e4c87a',.018,Math.PI,2*Math.PI)
    line([[x-.2,.67],[x,.8],[x+.2,.67]],'#8cd4b754',.05)
  }
  // Finish tape.
  rect(-5,FINISH-.27,10,.54,'#021516')
  for(let i=0;i<46;i++){
    rect((i-23)*10/46,FINISH-.217+(i%2)*.217,10/46,.217,'#e3d9b6')
  }
  rect(-5,FINISH-.28,10,.033,brass)
  rect(-5,FINISH+.25,10,.033,brass)
  rect(-5,0,10,15.86,gradient(-5,0,5,0,'#000a','#0000','#0000','#0000','#0000','#0000','#000a'))
  rect(-5,15.5,10,.36,gradient(0,15.5,0,15.86,'#0000','#000c'))
  c.restore()
  for(const y of [-.15,15.81]){
    rect(-5.4,y,10.8,.125,'#0f0c09')
    rect(-5.4,y+.03,10.8,.055,brass)
    rect(-5.4,y+.03,10.8,.011,'#ffffffb0')
  }
  for(const s of [-1,1]){
    c.save()
    c.scale(s,1)
    rect(5,0,.4,15.81,gradient(5,0,5.4,0,'#271a13','#c39650','#fae0a3','#826341','#2b2119','#182123','#384146','#161a1b'))
    rect(5.32,0,.022,15.81,brass)
    for(const y of [.34,3.85,7.88,11.91,15.42]){
      halo(5.22,y,.112,'#d79d5d','#6a4927','#161618')
      line([[5.18,y+.036],[5.26,y-.036]],'#372219',.026)
    }
    for(const y of [2.12,6.25,9.93,13.02]){
      rect(5.15,y-.43,.124,.86,'#151a19')
      rect(5.18,y-.38,.057,.76,'#ffcf75')
      halo(5.21,y,.49,'#ffb34944','#f9994500')
    }
    c.restore()
  }
  // Fixed fine grain, without any per-frame texture uploads.
  const data=c.getImageData(0,0,sheet.width,sheet.height)
  let seed=72
  for(let i=0;i<data.data.length;i+=4){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    const d=(seed/4294967296-.5)*13
    for(let j=0;j<3;j++)data.data[i+j]+=d
  }
  c.putImageData(data,0,0)
  return sheet
}
