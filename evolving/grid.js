import {shapeBranch} from './asymmetry.js'
import {funnel} from './funnel.js'
// Coordinates in cells. Y is up. Sockets lie on half-cell centers.
// Input height is quantized to 1/20 cell. Surface samples are shared by
// Rapier and the renderer, including the island inside the fork.
export const finishOffset=.32
export const catalogue={
  start:[1,1],straight:[1,1],left:[1,1],right:[1,1],narrow:[1,1],
  long:[1,2],run:[1,3],tunnel:[1,2],bridge:[1,3],wide:[2,2],
  fork:[2,2],isle:[3,3],trident:[3,3],splitter:[3,2],lanePair:[3,1],merger:[3,2],mill:[2,2],weave:[2,2],bend:[2,2],drop:[1,1],shaft:[1,1],bowl:[3,3],finish:[1,1],support:[1,1]
}
export const legacyStarter=['start','fork','straight','left','straight','left','drop','right','mill','right','tunnel','straight','right','straight','finish']
export const starter=['start','splitter','lanePair','lanePair','merger','straight','left','drop','right','mill','right','tunnel','straight','right','straight','finish']
export const directions=[[0,1],[1,0],[0,-1],[-1,0]]
export const radius=.079
const pi=Math.PI
function local(kind,t,w,d){
  const h=kind==='narrow'?.39-.185*Math.sin(pi*t)**2:.39
  if(kind==='left'||kind==='right'||kind==='bend'){
    const sign=kind==='right'?-1:1,r=w-.5,a=pi*t/2
    return [.5+sign*r*(1-Math.cos(a)),r*Math.sin(a),sign*Math.sin(a),Math.cos(a),h,0]
  }
  if(kind==='bowl'){
    // A banked circular return, entering and leaving on opposite lanes.
    const a=pi*t
    return [1.5-Math.cos(a),Math.sin(a)+1.35*Math.sin(a/2)*Math.cos(a/2),Math.sin(a),1.675*Math.cos(a),h,0]
  }
  // The two half-cell-centred outlets lead to real, separate 1x1 blocks.
  // Equal forward distance and height at every cross-section.
  if(['splitter','lanePair','merger'].includes(kind)){
    const q=kind==='lanePair'?1:kind==='splitter'?t:1-t
    const a=q*q*(3-2*q)
    return [.5,t*d,0,1,h+a,Math.max(0,a-.39)]
  }
  const f=Math.sin(pi*t)**2
  if(kind==='trident')return [.5,t*d,0,1,h+.93*f,0]
  if(kind==='isle'){
    // Symmetric channels diverge around a tapered island before rejoining.
    const split=.65*Math.sin(pi*Math.max(0,Math.min(1,(t-.27)/.62)))**1.4
    return [.5,t*d,0,1,h+.86*Math.sin(pi*t)**1.65,split<1e-6?0:split]
  }
  if(kind==='mill')return [.5+.36*f,t*d,0,1,h+.36*f,0]
  if(kind==='weave')return [.5+.56*f,t*d,0,1,h+.045*f,0]
  const spread=w===2?.57*f:0
  return [.5+spread*.5,t*d,0,1,h+spread*.5,kind==='fork'?.124*Math.max(0,Math.min(1,(.39-Math.abs(t-.5))*6)):0]
}
export function assemble(kinds,L=10){
  if(!(Number.isFinite(L)&&L>0)||kinds[0]!=='start'||kinds.at(-1)!=='finish')throw Error('Missing endpoint')
  const blocks=[],cells=new Set()
  let x=.5,z=0,y=5.65,dir=0
  for(const [id,kind] of kinds.entries()){
    if(!Object.hasOwn(catalogue,kind)||kind==='support'||(id&&kind==='start')||(id<kinds.length-1&&kind==='finish'))throw Error('Unknown module')
    const [w,d]=catalogue[kind], [fx,fz]=directions[dir]
    const turn=kind==='right'?3:kind==='bowl'?2:['left','bend'].includes(kind)?1:0
    const rotation=dir,fall=kind==='drop'?.65:kind==='shaft'?1.2:kind==='bowl'?.45:kind==='bend'?.25:.1*d
    const end=Math.round((y-fall)*20)/20
    const origin=[Math.round(x-.5*fz+Math.min(0,fz*w)+Math.min(0,fx*d)),Math.floor(end-.1+1e-7),Math.round(z+.5*fx+Math.min(0,-fx*w)+Math.min(0,fz*d))]
    if(['isle','trident','splitter','lanePair','merger'].includes(kind)){origin[0]-=fz;origin[2]+=fx}
    const size=[fx?d:w,Math.ceil(y+(kind==='tunnel'?.5:.275))-origin[1],fx?w:d]
    const [ox,oy,oz]=origin
    if(oy<0)throw Error('Below table')
    for(let i=0;i<size[0];i++)for(let j=0;j<size[1];j++)for(let k=0;k<size[2];k++){
      const key=[ox+i,oy+j,oz+k].join()
      if(cells.has(key))throw Error('Overlap '+id+' '+key)
      cells.add(key)
    }
    const input=[x,y,z,dir]
    const n=turn?kind==='bowl'?48:20:w===3?48:w===2?32:kind==='narrow'?16:fall>.4?16:4
    const rows=Array.from({length:n+1},(_,i)=>{
      const t=i/n,[u,v,a,b,width,split]=local(kind,t,w,d)
      const norm=Math.hypot(a,b)
      const drop=fall>.5?t*t*(3-2*t):t
      const row={x:x+(u-.5)*fz+v*fx,z:z-(u-.5)*fx+v*fz,y:y-drop*fall,
        dx:(a*fz+b*fx)/norm,dz:(-a*fx+b*fz)/norm,width,split}
      row.point=(side=0,h=0)=>[(row.x+row.dz*side)*L,(row.y+h)*L,(row.z-row.dx*side)*L]
      return row
    })
    // Two tapered wooden islands share one continuous downhill floor.
    // Keep the ends clear so the outer channels can rejoin before the exit.
    if(kind==='trident')for(let i=8;i<=40;i++){
      const f=Math.sin(pi*(i-8)/32)**2
      rows[i].inner=.155+.126*f
      rows[i].outer=.155+.433*f
    }
    const last=rows.at(-1)
    x=Math.round(last.x*2)/2;z=Math.round(last.z*2)/2;y=end;dir=(dir+turn)%4
    // A port can only leave on the outward face of its reserved cells.
    const [nx,nz]=directions[dir]
    if((nx?x!==ox+(nx>0?size[0]:0):z!==oz+(nz>0?size[2]:0))||
      Math.abs(last.x-x)+Math.abs(last.z-z)>1e-7)throw Error('Port '+kind)
    // Stagger the resilient buttons. The outside part is mortised into
    // the rail so a marble cannot wedge between a button and the wall.
    const buttons=[]
    if(kind==='straight'&&id<12){
      for(const index of [1,3]){
        const row=rows[index],sign=(id%2?1:-1)*(index===1?1:-1)
        buttons.push({p:row.point(.365*sign,.075),r:.078*L,h:.184*L})
      }
    }
    const block={L,id,kind,origin,size,rotation,input,output:[x,y,z,dir],rows,buttons}
    if(kind==='lanePair'){
      // Each side is a distinct grid-aligned modular block, not a rail
      // painted inside a single wide channel. Both share a gate index.
      block.lanes=[-1,1].map(sign=>{
        const offset=[sign*fz,0,-sign*fx]
        const shift=p=>p.map((v,i)=>i<3?v+offset[i]:v)
        const laneRows=rows.filter((_,i)=>i%12===0).map(row=>{
          const lane={...row,x:row.x+offset[0],z:row.z+offset[2],width:.39,split:0}
          lane.point=(side=0,h=0)=>[(lane.x+lane.dz*side)*L,(lane.y+h)*L,(lane.z-lane.dx*side)*L]
          return lane
        })
        return {...block,kind:'straight',origin:[origin[0]+Math.abs(fz)+offset[0],origin[1],origin[2]+Math.abs(fx)+offset[2]],
          size:[1,size[1],1],input:shift(input),output:shift(block.output),rows:laneRows,
          buttons:id%2?[{p:laneRows[2].point(.365*sign,.075),r:.078*L,h:.184*L}]:[],
          side:sign,lanes:undefined}
      })
      // M5.12 starts with a split immediately after the start. Keep its saved physics.
      if(kinds[1]!=='splitter'&&kinds.slice(2,5).includes('splitter'))shapeBranch(block)
      block.buttons=block.lanes.flatMap(l=>l.buttons)
    }
    blocks.push(block)
  }
  // Reject dangling socket groups and unequal route lengths. A split,
  // two or more independent cell pairs, then a merge are indivisible.
  let pending=0
  for(const kind of kinds){
    if(kind==='splitter'){if(pending)throw Error('Nested split');pending=1}
    else if(kind==='lanePair'){if(!pending)throw Error('Lane without splitter');pending++}
    else if(kind==='merger'){if(pending<3)throw Error('Branch too short');pending=0}
    else if(pending)throw Error('Unconnected branch')
  }
  if(pending)throw Error('Missing merger')
  return {blocks,kinds,L,cells}
}
// Both Rapier and the carved wooden portal use this exact soffit profile.
// The tunnel covers the central cell of a two-cell downhill channel.
export function vault(){
  return Array.from({length:25},(_,i)=>{
    const a=pi*i/24
    return [-.394*Math.cos(a),.32+.165*Math.sin(a)]
  })
}
export function panels(block){
  if(block.kind==='drop')return funnel(block)
  if(block.lanes)return block.lanes.flatMap(panels)
  const faces=[]
  const add=(a,b,c,d,type)=>faces.push({points:[a,b,c,d],type})
  const rows=block.rows
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i]
    // Low raised shoulders lift the outside edge on a bend. The crown
    // fades out at both sockets so adjacent pieces meet at the same height.
    const turn=['left','right','bend','bowl'].includes(block.kind)
    if(turn||['tunnel','bridge','long'].includes(block.kind)){
      const profile=(row,j,u)=>{
        const t=j/(rows.length-1)
        const bank=turn?((block.kind==='right'?1:-1)*u>0?.072:.018):.052
        const height=j===0||j===rows.length-1?0:bank*Math.sin(pi*t)**2*Math.max(0,(Math.abs(u)-.4)/.6)
        return row.point(row.width*u,height)
      }
      const offsets=[-1,-.4,.4,1]
      for(let j=1;j<offsets.length;j++){
        const u=offsets[j-1],v=offsets[j]
        add(profile(a,i-1,u),profile(b,i,u),profile(b,i,v),profile(a,i-1,v),'floor')
      }
    }else add(a.point(-a.width),b.point(-b.width),b.point(b.width),a.point(a.width),'floor')
    for(const sign of [-1,1]){
      function wall(field,h,type){
        const u=sign*a[field],v=sign*b[field]
        if((sign===1)===(type==='rim'))add(a.point(u),b.point(v),b.point(v,h),a.point(u,h),type)
        else add(b.point(v),a.point(u),a.point(u,h),b.point(v,h),type)
      }
      wall('width',.235,'rim')
      if(a.inner!==undefined&&b.inner!==undefined){
        wall('outer',.21,'island')
        wall('inner',.21,'rim')
      }
      if(a.split||b.split)wall('split',.21,'island')
    }
  }
  if(block.kind==='tunnel'){
    const arch=vault()
    const point=(row,i)=>row.point(arch[i][0],arch[i][1]+rows[2].y-row.y)
    for(let i=1;i<arch.length;i++){
      add(point(rows[1],i-1),point(rows[1],i),point(rows[3],i),point(rows[3],i-1),'ceiling')
    }
  }
  return faces
}
