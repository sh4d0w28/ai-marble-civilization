// Pair the same two elements in opposite orders. One marble takes a
// curved neck first, the other meets a rail button before its neck.
// Cross-sections stay square to the module so neither rim can cross a
// neighbouring cell. The renderer and collider both read these rows.
export function shapeBranch(block){
  for(const lane of block.lanes){
    const {L,side,rows}=lane
    if(side===(block.id%2?1:-1)){
      lane.buttons=[{p:rows[2].point(.365*side,.075),r:.078*L,h:.184*L}]
      continue
    }
    lane.buttons=[]
    // Keep the inner wall fixed. Sweep the outer rail toward the middle
    // and back with zero slope at the two standard-width connectors.
    lane.rows=block.rows.filter((_,i)=>i%4===0).map((row,i,sections)=>{
      const inset=.14*Math.sin(Math.PI*i/(sections.length-1))**2
      const offset=side*(1-inset)
      const r={...row,x:row.x+row.dz*offset,z:row.z-row.dx*offset,width:.39-inset,split:0}
      r.point=(u=0,h=0)=>[(r.x+r.dz*u)*L,(r.y+h)*L,(r.z-r.dx*u)*L]
      return r
    })
  }
}
