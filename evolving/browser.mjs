import R from '@dimforge/rapier3d-compat'
import {Race,dt} from './race.js'
import {assemble} from './grid.js'
import {initial} from './growth.js'
import {releaseAt} from './return.js'
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const v=process.argv[2]
const id=readFileSync('captures/evo/'+v+'.id','utf8').trim()
const url=process.argv[3]||'http://127.0.0.1:5179/deployment/'+id+'/site/'
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']})
try{
 const p=await b.newPage({viewport:{width:405,height:820},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,200))})
 p.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.log(e.text().slice(0,240))}})
 await p.goto(url+'?wood=evolving&manual&seed=17&persist')
 const ready=()=>p.waitForSelector('body[data-ready=true]',{timeout:18000})
 await ready()
 assert.equal(await p.getAttribute('[name=version]','content'),v)
 const draw=t=>p.evaluate(t=>{evolving.advance(t);return evolving.status()},t)
 const shot=key=>p.locator('canvas').screenshot({path:'captures/evo/'+v+'-'+key+'.jpg',quality:92})
 const before=await draw(3)
 assert.equal(await p.locator('.timing article').count(),8)
 assert.equal(await p.textContent('.timing time'),'00:03.00')
 assert.equal(new Set(await p.locator('.timing article span').allTextContents()).size,8)
 assert.ok(before.layout.includes('mill'))
 assert.equal(before.balls.length,8)
 for(const [name,width] of Object.entries({battery:540,high:900,ultra:1080,mobile:720})){
   await p.selectOption('[aria-label="Rendering quality"]',name)
   assert.deepEqual((await draw(3)).balls,before.balls)
   assert.equal(await p.locator('canvas').evaluate(c=>c.width),width)
 }
 await shot('start')
 // Compute the expected cut points independently of the browser clock.
 await R.init()
 const heat=new Race(assemble(initial(17)),17,1,8)
 while(!heat.done)heat.tick()
 const first=heat.places[0].finish,end=heat.time,start=(heat.ticks+releaseAt+.01)*dt
 heat.free()
 const camera=p.locator('[aria-label="Camera"]')
 assert.equal(await camera.inputValue(),'broadcast')
 const angles=new Set()
 for(const t of [4.2,5.3,8,13.2,14.6,18,18.5,19,21.3,24,26.9]){
   const s=await draw(t)
   assert.equal(s.phase,'race')
   if(s.shot)angles.add(s.shot.style)
   if(t===5.3){
     assert.equal(s.shot.ids.length,2)
     await camera.selectOption('pack')
     const wide=await draw(t)
     assert.equal(wide.shot,null)
     assert.deepEqual(wide.balls,s.balls)
     assert.equal(new URL(p.url()).searchParams.get('camera'),'pack')
     await camera.selectOption('broadcast')
     assert.deepEqual((await draw(t)).shot,s.shot)
   }
   if(t===18.5)assert.equal(s.shot.passed,undefined)
   if(t===19)assert.ok(s.shot.passed>18.5&&s.shot.passed<=t)
   await shot(t)
 }
 assert.equal(angles.size,3)
 console.log('Verified pack switch, three battle views and a live pass')
 const frame=async(t,phase,key)=>{
   const s=await draw(t)
   console.log(key,s.time,s.number,s.phase,s.places.length)
   assert.equal(s.phase,phase)
   assert.equal(s.shot,null)
   await shot(key)
   return s
 }
 await frame(first-.2,'finish','finish')
 await frame(first+.46,'finish','pickup')
 const results=await frame(end+1.2,'finish','loaded')
 assert.equal(results.standings.standings.reduce((a,b)=>a+b.points,0),39)
 assert.equal(await p.textContent('.timing aside span'),'FINISH ORDER')
 assert.equal(await p.textContent('.timing article:first-child small'),(Math.round(first*100)/100).toFixed(2)+'s')
 await frame(end+3.6,'return','return')
 assert.equal(await p.textContent('.timing aside span'),'SEASON STANDINGS')
 await frame(end+6,'build','build')
 await frame(end+8.3,'reload','reload')
 const landed=await draw(start-.1),released=await draw(start)
 assert.equal(released.number,2)
 assert.equal(released.phase,'race')
 assert.deepEqual(released.display,landed.display)
 assert.ok(released.layout.includes('isle'))
 for(const t of [65,76,110,154,190]){
   const s=await draw(t)
   console.log(t,s.number,s.layout.length,s.rescues,s.places.length)
 }
 const after=await draw(331)
 assert.ok(after.revision>=5 && after.saved)
 console.log('expanded',after.revision,after.layout)
 await p.reload()
 await ready()
 const resumed=await draw(0)
 assert.equal(resumed.number,after.number+Number(!!after.standings))
 assert.ok(resumed.revision>=after.revision)
 assert.deepEqual(resumed.layout.slice(0,after.layout.length-1),after.layout.slice(0,-1))
 console.log('resumed',resumed.number,resumed.revision)
 const samples=[]
 for(const time of [0,620,1250,1900]){
   const s=await draw(time)
   samples.push([s.number,s.seed,s.revision,s.layout.length,s.resources.textures,s.resources.geometries])
 }
 console.log('resource samples',JSON.stringify(samples))
 assert.ok(new Set(samples.map(s=>s[1])).size>=3)
 assert.ok(samples.every(s=>s[4]<32 && s[5]<1200))
 await p.goto(url+'?wood=evolving&hud=0&manual&seed=17')
 await ready()
 assert.equal(await p.locator('.timing,button:visible,select:visible').count(),0)
 for(const [t,phase] of [[first,'finish'],[end+3,'return'],[end+8,'reload']])assert.equal((await draw(t)).phase,phase)
 await p.goto(url+'?wood=evolving&manual&camera=pack&palette=maple&seed=17')
 await ready()
 assert.equal(await camera.inputValue(),'pack')
 assert.equal((await draw(5.3)).shot,null)
 await shot('classic')
 await p.goto(url+'?wood=evolving&debug=1')
 await ready()
 await p.tap('#sound')
 await p.waitForSelector('#sound[aria-pressed=true]')
 await p.waitForTimeout(3800)
 console.log(await p.textContent('pre'))
 await p.tap('canvas')
 await p.waitForSelector('#sound[aria-pressed=false]')
 for(const path of ['','?wood=wonder','?city=study']){
   await p.goto(url+path)
   await ready()
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
