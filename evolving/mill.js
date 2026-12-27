// World vertical axis, three low wooden arms and a rounded outer tip.
// This is the shared shape definition for the kinematic body and its mesh.
export const mill={reach:.30,width:.085,height:.138,round:.024,hub:.096,offset:.16,rate:.46}
export const arms=[0,2*Math.PI/3,4*Math.PI/3]
export const rotation=a=>({x:0,y:Math.sin(a/2),z:0,w:Math.cos(a/2)})
export const guide={...mill,reach:.55,anchor:.455,swing:.38,hub:.052,width:.067,height:.125}
export const pivot=b=>b.kind==='isle'?b.rows[1].point(guide.anchor,.098):b.rows[b.rows.length>>1].point(mill.offset,.102)
export function angle(block,phase,time){
 if(block.kind==='mill')return phase+mill.rate*time
 const {dx,dz}=block.rows[0]
 return Math.atan2(-dz,dx)-guide.swing+.58*Math.sin(phase+time*1.36)
}
