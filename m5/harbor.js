import {RACERS} from '../league.js'
import {dice} from '../m4/feeder.js'

const gold='#ffd891',cream='#fff2cf',teal='#76ccc6'
const plots=[[0,0],[1,0],[0,1],[2,0],[1,1],[0,2],[2,1],[1,2],[2,2]]
let fadeLayer
const turn=Math.PI*2
function harbor(c,city,t,focus,growth){
  const rand=dice(701)
  function poly(fill,...points){
    c.beginPath()
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.closePath();c.fillStyle=fill;c.fill()
  }
  function dot(x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,turn);c.fillStyle=color;c.fill()
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color+'b0');g.addColorStop(1,color+'00')
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  function stroke(color,w,...pts){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath()
    for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
    c.stroke()
  }
  function slab(x,y,w,h,top,left,right){
    const a=w*.5
    poly(left,x-w,y,x,y+a,x,y+a+h,x-w,y+h)
    poly(right,x+w,y,x,y+a,x,y+a+h,x+w,y+h)
    poly(top,x-w,y,x,y-a,x+w,y,x,y+a)
  }
  // The quay is independent of racing geometry. Its districts grow
  // logarithmically so the skyline stays inside the portrait frame.
  function tower(x,y,w,h,id,index){
    const color=RACERS[id].color
    const roof=(id+index)%3
    slab(x,y-h,w,h,'#e2b97b','#976148','#392e34')
    for(const s of [-1,1]){
      for(let u=2;u<w-1;u+=4.25){
        const px=x+s*u,py=y-u/2
        stroke(s<0?'#d8aa77':'#725041',1.1,px,py,px,py-h)
        for(let z=4;z<h-2;z+=6){
          stroke((z+u+id*9)%7<4?cream:'#241e27',1.85,px+s*1.6,py-z,px+s*1.6,py-z-3.25)
        }
      }
    }
    slab(x,y-h,w+1,3,'#ffe1a4','#cb8d53','#774e3f')
    slab(x,y-h-1,w,.96,color,color,'#703c37')
    if(roof===0){
      poly(color,x-w,y-h,x,y-h-1.6*w,x+w,y-h,x,y-h+w/2)
      poly('#08172788',x,y-h-1.6*w,x+w,y-h,x,y-h+w/2)
      stroke(gold,.85,x,y-h+w/2,x,y-h-w*1.7)
      dot(x,y-h-w*1.7,1.4,gold)
    }else if(roof===1){
      slab(x,y-h-6,w*.68,7,color,'#295060','#152739')
      slab(x,y-h-9,w*.41,4,cream,'#bc884e','#80594a')
    }else{
      c.beginPath();c.arc(x,y-h,w*.78,Math.PI,turn);c.fillStyle=color;c.fill()
      dot(x-2,y-h-w*.48,1,cream)
      stroke(gold,1,x,y-h-w*.75,x,y-h-w*1.25)
    }
  }
  for(const [i,j] of plots){
    const x=270+(i-j)*79,y=449+(i+j-2)*40,k=3*j+i
    const id=k>4?k-1:k
    const main=k===4
    const hue=main?RACERS[city.landmarks.at(-1)?.champion]?.color??gold:RACERS[id].color
    const value=main?0:Math.max(0,city.points[id]-(id===focus?10*(1-growth):0))
    const height=Math.min(84,Math.log2(1+value/5)*8.2)
    glow(x,y+14,55,'#37ccc3')
    slab(x,y,72,19,'#467278','#204353','#122633')
    slab(x,y-2,73,4,'#f1c47a','#905b3f','#6f4c3b')
    slab(x,y-4,68,3,'#1d484d','#624634','#46362e')
    for(const s of [-1,1])for(let q=1;q<=8;q++){
      const u=q*8,px=x+s*u,py=y+39-u/2
      stroke('#1a2230',4,px,py,px,py+10)
      stroke(q%3===0?hue:gold,1,px,py,px,py+4)
    }
    if(i<2)poly('#a58055',x+26,y+15,x+36,y+10,x+52,y+18,x+42,y+23)
    if(j<2)poly('#d4ab70',x-26,y+15,x-36,y+10,x-52,y+18,x-42,y+23)
    for(const s of [-1,1])for(let a=0;a<3;a++){
      const px=x+s*(43+a*6),py=y+5-a*2,h=10+rand()*10
      poly('#092835',px-5,py,px,py-h,px+5,py)
      poly('#299282',px-5,py,px,py-h,px,py+2)
    }
    if(main){
      const n=city.crowns.reduce((a,b)=>a+b,0)
      slab(x,y-17,32,13,gold,'#b67d50','#4e3a35')
      const h=55+Math.min(65,Math.log2(1+n)*11)
      for(let z=0;z<h;z+=11)slab(x,y-26-z,22-8*z/h,10,z%22?gold:'#76cac1','#9a6545','#462f35')
      const top=y-h-39
      slab(x,top,22,12,gold,'#b7884c','#79573a')
      glow(x,top-18,52,hue)
      c.beginPath();c.ellipse(x,top-19,26,8,-.34+t*.02,0,turn);c.strokeStyle=gold;c.lineWidth=1.3;c.stroke()
      const g=c.createRadialGradient(x-5,top-25,0,x,top-19,15)
      g.addColorStop(0,'#ffffff');g.addColorStop(.32,hue);g.addColorStop(.8,hue);g.addColorStop(1,'#071c36')
      dot(x,top-19,15,g)
    }else{
      tower(x-21,y-4,13,7+height*.52,id,1)
      tower(x+21,y-5,12,10+height*.68,id,2)
      tower(x-(id===0?18:0),y-11,17,17+height,id,0)
      slab(x,y+9,14,6,hue,'#81502f','#43292a')
      // One lit spire per recent championship in this district.
      for(let n=0;n<Math.min(city.crowns[id],6);n++){
        const dx=(n%2?1:-1)*(12+Math.floor(n/2)*8)
        const py=y+26-Math.abs(dx)*.48
        stroke(cream,2,x+dx,py,x+dx,py-10)
        dot(x+dx,py-12,3,hue)
      }
      if(focus===id)glow(x,y-23-height,33,hue)
    }
  }
  for(let i=0;i<90;i++){
    const x=270+(rand()-.5)*330,y=597+rand()*54-Math.abs(x-270)*.36
    stroke(i%3===0?'#ffcc764d':'#6de7ec54',1.15,x,y,x+3+Math.sin(t*1.3+i)*3,y)
  }
}
function sky(c,t){
  const g=c.createLinearGradient(0,0,0,850)
  for(const [p,color] of [[0,'#071329'],[.3,'#144251'],[.4,'#ba7e64'],[.46,'#0d424c'],[.77,'#082c37'],[1,'#060f1e']])g.addColorStop(p,color)
  c.fillStyle=g;c.fillRect(0,0,540,960)
  const r=dice(938)
  for(let i=0;i<125;i++){
    c.fillStyle=i%3?'#ffe5aa80':'#ffffff44'
    c.fillRect(r()*540,r()*296,.9+r(),1.5)
  }
  for(let i=0;i<3;i++){
    c.fillStyle=['#18354970','#122d44a0','#10293d'][i]
    c.beginPath();c.moveTo(0,394)
    for(let j=0;j<=54;j++){
      const y=300+i*27+Math.sin(j*.24+i)*13+r()*24
      c.lineTo(j*10,y)
    }
    c.lineTo(540,394);c.fill()
  }
  for(let i=0;i<300;i++){
    const x=r()*540,y=395+r()*310
    c.fillStyle=i%4?'#64cccc22':'#f5d47e22'
    c.fillRect(x+Math.sin(i+t*.55)*4,y,r()*16,1)
  }
}
const total=arr=>arr.reduce((a,b)=>a+b,0)
export function panorama(c,city,t,{focus,study=false,alpha=1,compact=false,age=10}={}){
  c.save()
  c.scale(c.canvas.width/540,c.canvas.height/960)
  if(alpha<1){
    // Composite the whole illustration once so the background also fades.
    const layer=fadeLayer??=document.createElement('canvas')
    if(layer.width!==c.canvas.width||layer.height!==c.canvas.height){layer.width=c.canvas.width;layer.height=c.canvas.height}
    const ctx=layer.getContext('2d');ctx.clearRect(0,0,layer.width,layer.height)
    panorama(ctx,city,t,{focus,study,compact,age})
    c.globalAlpha=alpha;c.drawImage(layer,0,0,540,960);c.restore();return
  }
  if(compact){
    c.beginPath();c.roundRect(28,192,484,471,20);c.clip()
  }
  sky(c,t)
  const color=RACERS[focus]?.color??gold
  const name=RACERS[focus]?.name
  const growth=Math.min(1,Math.max(0,age/1.4))
  c.save()
  if(compact){c.translate(27,84);c.scale(.9,.9)}
  harbor(c,city,t,focus,growth)
  c.restore()
  function line(text,y,font,size,ink=cream,x=270,max=460){
    c.textAlign='center';c.fillStyle=ink
    c.font=(font==='Oswald Variable'?'650 ':'500 ')+size+'px "'+font+'"'
    c.fillText(text,x,y,max)
  }
  const label=(s,y,size=15,ink=gold,x,max)=>line(s,y,'IBM Plex Mono',size,ink,x,max)
  const title=(s,y,size,ink,x,max)=>line(s,y,'Oswald Variable',size,ink,x,max)
  const season=Math.max(1,Math.ceil(city.through/12))
  if(compact){
    label('MARBLE HARBOR   /   HEAT '+city.through,227,14)
    title(name+' district   +10',266,29,color)
  }else{
    label(study?'TIME-LAPSE   /   SEASON '+season+' OF 100':'MARBLE CIVILIZATION    /    SEASON '+season,82)
    title('Marble Harbor',150,53)
    label(name?name.toUpperCase()+'   ·   NEW LANDMARK':city.through?'DISTRICT PROGRESS':'AWAITING THE FIRST HEAT',191,17,color)
    // A colored beacon for each championship in the last century.
    const lamps=city.landmarks
    for(const [i,l] of lamps.entries()){
      const x=270+(i-(lamps.length-1)/2)*4.35
      c.fillStyle=RACERS[l.champion].color
      c.fillRect(x-1.55,620,3.1,i===lamps.length-1?14:8)
    }
    const n=total(city.crowns)
    title(n+'   '+(n===1?'landmark':'landmarks'),684,31)
    label(total(city.points).toLocaleString('en-US')+' BUILD POINTS',717,15,teal)
    for(const {id,name,color} of RACERS){
      const x=46+232*(id%2),y=766+Math.floor(id/2)*36
      c.fillStyle=color;c.beginPath();c.arc(x,y-6,5,0,turn);c.fill()
      c.textAlign='left';c.font='500 18px "Oswald Variable"';c.fillStyle=cream
      c.fillText(name,x+14,y)
      c.textAlign='right';c.fillStyle=gold;c.font='500 16px "IBM Plex Mono"'
      c.fillText(city.points[id].toLocaleString('en-US'),x+188,y)
    }
  }
  c.restore()
}
