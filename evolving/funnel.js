// Replace the original 0.65-cell drop with a lathed inlet over a sloping
// through-channel. Both rendering and collision use these same quadrilaterals.
export function funnel(block){
 const a=block.rows[0],L=block.L
 const point=(x,t,y)=>[(a.x+x*a.dz+t*a.dx)*L,(a.y+y)*L,(a.z-x*a.dx+t*a.dz)*L]
 const faces=[]
 const quad=(type,...points)=>faces.push({type,points})
 const count=32
 const rings=[[.36,-.049,'floor'],[.325,-.068,'floor'],[.312,-.079,'band'],
   [.266,-.128,'floor'],[.224,-.196,'floor'],[.219,-.222,'band']]
 const outer=[],circle=[]
 for(let i=0;i<count;i++){
   const angle=i*2*Math.PI/count
   const x=Math.cos(angle),z=Math.sin(angle),s=Math.max(Math.abs(x),Math.abs(z))
   outer.push(point(.39*x/s,.5+.5*z/s,0))
   circle.push([x,z])
 }
 let last=outer
 for(const [r,y,type] of rings){
   const next=circle.map(([x,z])=>point(x*r,.5+z*r,y))
   for(let i=0;i<count;i++){
     const j=(i+1)%count
     quad(type,last[i],next[i],next[j],last[j])
   }
   last=next
 }
 const across=(type,t,lo,hi)=>quad(type,point(-.39,t,lo),point(.39,t,lo),point(.39,t,hi),point(-.39,t,hi))
 across('rim',1,.235,-.11)
 across('rim',0,-.5,0)
 for(const x of [-.39,.39]){
   const lo=x<0?1:0,hi=1-lo
   for(const [bottom,top] of [[t=>-.5-.15*t,0],[()=>0,.235]]){
     quad('rim',point(x,lo,bottom(lo)),point(x,hi,bottom(hi)),point(x,hi,top),point(x,lo,top))
   }
 }
 quad('outlet',point(-.39,0,-.5),point(-.39,1,-.65),point(.39,1,-.65),point(.39,0,-.5))
 return faces
}
