import * as T from 'three'
import {box,put} from '../m4/labyrinth-stage.js'
import {foundation,bed} from './foundation.js'
import {vault} from './grid.js'

// Each beam is milled from one piece. The profile runs left to right
// along the underside. Texture coordinates stay in units of one cell.
function arch(group,mat,L,profile,top,depth,x,y,z,rotation){
 const s=new T.Shape()
 const left=profile[0][0],right=profile.at(-1)[0]
 s.moveTo(left,top)
 for(const [u,v] of profile)s.lineTo(u,v)
 s.lineTo(right,top)
 s.closePath()
 const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false})
 g.translate(0,0,-depth/2)
 g.scale(L,L,L)
 const o=put(group,g,mat,x*L,y*L,z*L)
 o.rotation.y=rotation
}

export function portal(group,b,L,m){
 const mid=b.rows[2],bottom=b.output[1]-bed-mid.y
 const profile=[[-.499,bottom],[-.394,bottom],...vault(),[.394,bottom],[.499,bottom]]
 const angle=Math.atan2(-mid.dx,mid.dz)
 arch(group,m.maple,L,profile,.58,1,mid.x,mid.y,mid.z,angle)
 // The crown has a thin contrasting leaf of walnut at each end.
 for(const d of [-.46,.46]){
   const p=mid.point(0,.582)
   const band=box(group,m.dark,p[0]+mid.dx*d*L,p[1],p[2]+mid.dz*d*L,L*.99,L*.006,L*.018)
   band.rotation.y=angle
 }
}

export function buildTimber(scene,layout,m,patch){
 const {L}=layout
 const {piers,beams}=foundation(layout.blocks)
 const shadow=new T.MeshBasicMaterial({map:patch,transparent:true,depthWrite:false,opacity:.85})
 const foot=new T.PlaneGeometry(2.18*L,2.18*L)
 const block=(material,x,y,z,w,h,d)=>{
   const o=box(scene,material,x*L,y*L,z*L,w*L,h*L,d*L,Math.min(.025,h*.16)*L)
   const uv=o.geometry.attributes.uv
   // Vary which part of the board is visible, keeping the grain horizontal.
   for(let i=0;i<uv.count;i++){
     uv.setXY(i,uv.getX(i)*Math.max(w,d)+y*.327+z*.171,uv.getY(i)*h+x*.291+z*.644)
   }
 }
 const timber=(x,y,z)=>m.stock[Math.abs(7*x+3*z+5*y)%m.stock.length]
 const used=new Set()
 for(const p of piers){
   const {x,z,levels,cap}=p
   put(scene,foot,shadow,x*L,.002*L,z*L).rotation.x=-Math.PI/2
   for(let y=0;y<levels;y++){
     if(used.has([x,y,z].join()))continue
     // Bond adjacent piers every other course with a double-length block.
     const mate=y%2&&piers.find(q=>q.levels>y&&Math.abs(q.x-x)+Math.abs(q.z-z)===1&&!used.has([q.x,y,q.z].join()))
     const {x:u,z:v}=mate||p
     used.add([x,y,z].join());used.add([u,y,v].join())
     block(timber(x,y,z),(x+u)/2,y+.5,(z+v)/2,1+Math.abs(u-x),1,1+Math.abs(v-z))
   }
   if(cap>.0001)block(m.beech,x,levels+cap/2,z,.996,cap,.996)
 }
 for(const {from,to,gap,dx,dz,top,rise} of beams){
   const arc=Array.from({length:33},(_,i)=>{
     const a=i*Math.PI/32
     return [-gap.length*.5*Math.cos(a),-.17-rise*(1-Math.sin(a))]
   })
   arch(scene,m.maple,L,arc,0,.86,(from.x+to.x)/2,top,(from.z+to.z)/2,Math.atan2(-dz,dx))
   for(const c of gap){
     const height=c.top-top
     if(height>.0001)block(m.beech,c.x,top+height/2,c.z,.86+.14*Math.abs(dx),height,.86+.14*Math.abs(dz))
   }
 }
}
