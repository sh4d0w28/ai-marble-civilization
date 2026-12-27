import {finishOffset} from './grid.js'
// Orthographic rays from the whole width of the finish run parallel to
// one another. Work in cells with the stripe at zero, looking downstream.
// The last cell is reserved from table to sky. Treat all upstream blocks
// as solid down to the table, including the piers and the moving paddles.
export function finishCamera(layout){
 const finish=layout.blocks.at(-1)
 const end=finish.rows.at(-1)
 const x=end.x-end.dx*finishOffset,z=end.z-end.dz*finishOffset
 const floor=end.y+.1*finishOffset
 let slope=.92,obstacle=null
 for(const b of layout.blocks){
   if(b===finish)continue
   const [ox,,oz]=b.origin,[w,,d]=b.size
   const dx=x-ox-w/2,dz=z-oz-d/2
   const side=Math.abs(dx*end.dz-dz*end.dx)-(w*Math.abs(end.dz)+d*Math.abs(end.dx))/2
   // View straight up the lane. Neighbouring columns are outside its width.
   if(side>.39)continue
   const distance=dx*end.dx+dz*end.dz-(w*Math.abs(end.dx)+d*Math.abs(end.dz))/2
   if(distance<=0)continue
   const height=b.input[1]+(b.kind==='tunnel'?.60:.26)-floor
   // Keep the final approach clear, including both rows of checkers.
   const limit=(distance-.26)/height
   if(limit<slope){slope=limit;obstacle=b.id}
 }
 // The closest loaded marble also has to project beyond the stripe when
 // a tall wall requires a steeper view. Raise the pickup within its column.
 const lift=Math.max(.72,.42/slope)
 return {slope,lift,obstacle}
}
