// Compare matching starts in two local checkouts using the same Rapier build.
import R from '@dimforge/rapier3d-compat'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {RACERS} from '../league.js'
await R.init()
const svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1152 810" width="1152" height="810" font-family="system-ui,sans-serif" fill="#fff7e9">',
 '<rect width="1152" height="810" fill="#1e1715"/>',
 '<text x="32" y="42" font-size="26" font-weight="600">Marble paths · Heat 1</text>',
 '<text x="1120" y="40" font-size="16" text-anchor="end" fill="#e5c498">Seed 17   /   overhead view   /   sampled at 30 Hz</text>']
for(const [i,path] of [process.argv[2],'evolving'].entries()){
 const root=pathToFileURL(resolve(path)+'/')
 const {Race}=await import(new URL('race.js',root))
 const {initial}=await import(new URL('growth.js',root))
 const {assemble}=await import(new URL('grid.js',root))
 const layout=assemble(initial(17)),race=new Race(layout,17,1,8)
 const paths=RACERS.map(()=>[])
 while(!race.done){
   if(!(race.ticks%4))for(const a of race.balls)if(a.finish===null)
     paths[a.id].push([a.p.x,a.p.y,a.p.z])
   race.tick()
 }
 race.free()
 const u=n=>(n/layout.L*84).toFixed(1)
 const line=p=>p.map(([x,,z])=>u(x)+','+u(z)).join(' ')
 svg.push('<g transform="translate('+(36+570*i)+' 120)">',
   '<text y="-31" font-size="20" fill="#efd2a9">'+(i?'M5.9 · Bumpers, banks and funnel':'M5.8 · Original track')+'</text>')
 for(const b of layout.blocks){
   const side=s=>b.rows.map(r=>r.point(r.width*s))
   svg.push('<polygon points="'+line(side(1).concat(side(-1).reverse()) )+'" fill="#563e32" stroke="#97745a" stroke-width="1.5"/>')
   if(b.kind==='fork'){
     const edge=s=>b.rows.map(r=>r.point(r.split*s))
     svg.push('<polygon points="'+line([...edge(1),...edge(-1).reverse()])+'" fill="#211918"/>')
   }
   for(const {p:[x,,z],r} of b.buttons??[])svg.push('<circle cx="'+u(x)+'" cy="'+u(z)+'" r="'+u(r)+'" fill="#c36b48" stroke="#ffe3b3"/>')
   if(i&&b.kind==='drop')svg.push('<circle cx="210" cy="294" r="18.4" fill="#241916" stroke="#dc936c"/>')
 }
 for(const {id,color} of RACERS)
   svg.push('<polyline points="'+line(paths[id])+'" fill="none" stroke="'+color+'" stroke-width="1.8" opacity=".85" stroke-linejoin="round"/>')
 svg.push('<text x="91" y="16" font-size="14" fill="#e5c498">START</text><text x="244" y="550" font-size="14" text-anchor="end" fill="#e5c498">FINISH</text></g>')
}
for(const {id,name,color} of RACERS)svg.push('<circle cx="'+(46+140*id)+'" cy="763" r="6" fill="'+color+'"/><text x="'+(61+140*id)+'" y="769" font-size="16">'+name+'</text>')
svg.push('</svg>')
console.log(svg.join('\n'))
