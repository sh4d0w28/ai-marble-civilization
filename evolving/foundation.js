import {directions} from './grid.js'

// The tabletop is always y=0. All dimensions here are in grid cells.
// Route loads follow the center line between ports, including the elbow
// inside a two-cell turn. Keep supports inside each module's reserved columns.
export const bed=.085
export function foundation(blocks){
 const cells=[],occupied=new Set(),sideCells=[]
 for(const b of blocks){
   if(b.lanes){
     for(const lane of b.lanes){
       const [x,,z]=lane.origin
       // Separate columns are mandatory under each physical lane.
       sideCells.push({x:x+.5,z:z+.5,top:lane.output[1]-bed,owner:b.id})
     }
     continue
   }
   const [x,,z,d]=b.input,[endX,y,endZ,exit]=b.output
   const [dx,dz]=directions[d],[ex,ez]=directions[exit]
   const lastX=endX-ex*.5,lastZ=endZ-ez*.5
   let cx=x+dx*.5,cz=z+dz*.5
   for(;;){
     const key=cx+','+cz
     if(occupied.has(key)||cx<b.origin[0]||cz<b.origin[2]||
        cx>=b.origin[0]+b.size[0]||cz>=b.origin[2]+b.size[2]||y<=bed)
       throw Error('Invalid bearing at '+key)
     occupied.add(key)
     cells.push({x:cx,z:cz,top:y-bed,owner:b.id})
     if(b.kind==='splitter'||b.kind==='merger'||b.kind==='trident'){
       for(const sign of [-1,1])sideCells.push({x:cx+sign*dz,z:cz-sign*dx,top:y-bed,owner:b.id})
     }
     if(cx===lastX&&cz===lastZ)break
     if(b.kind==='bowl'){
       // The U-turn travels one cell in, across the bowl and back out.
       const across=(lastX-cx)*dz-(lastZ-cz)*dx
       if(!across){cx+=ex;cz+=ez}
       else if((cx-x)*dx+(cz-z)*dz<1){cx+=dx;cz+=dz}
       else{cx+=dz;cz-=dx}
     }else if((lastX-cx)*dx+(lastZ-cz)*dz>0){cx+=dx;cz+=dz}
     else {cx+=ex;cz+=ez}
   }
 }
 const piers=[],beams=[]
 let previous=0
 for(let i=0;i<cells.length;i++){
   const a=cells[i-1],c=cells[i],b=cells[i+1]
   const corner=a&&b&&a.x!==b.x&&a.z!==b.z
   const contiguous=(u,v)=>u&&v&&Math.abs(u.x-v.x)+Math.abs(u.z-v.z)===1
   if(contiguous(a,c)&&contiguous(c,b)&&!corner&&i-previous<3&&c.top>=.6&&b.top>=.6)continue
   const levels=Math.floor(c.top)
   piers.push({...c,levels,cap:c.top-levels})
   if(i-previous>1&&contiguous(a,c)){
     const from=cells[previous],dx=c.x-a.x,dz=c.z-a.z
     const gap=cells.slice(previous+1,i)
     const top=Math.min(from.top,c.top,...gap.map(g=>g.top))
     if(top<.6)throw Error('Insufficient arch clearance')
     beams.push({from,to:c,dx,dz,gap,top,rise:Math.min(top-.3,gap.length*.44)})
   }
   previous=i
 }
 for(const c of sideCells){
   const key=c.x+','+c.z
   if(occupied.has(key)||c.top<=0)throw Error('Invalid branch support '+key)
   occupied.add(key);cells.push(c)
   const levels=Math.floor(c.top)
   piers.push({...c,levels,cap:c.top-levels})
 }
 return {piers,beams,cells}
}
