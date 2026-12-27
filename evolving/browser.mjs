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
   await p.selectOption('select',name)
   assert.deepEqual((await draw(3)).balls,before.balls)
   assert.equal(await p.locator('canvas').evaluate(c=>c.width),width)
 }
 await shot('start')
 let landed
 for(const t of [8,16,24,24.8,31,32.1,33,35,36.7,38,39.4,39.8,39.875,41,65,68,76,110,154,190]){
   const s=await draw(t)
   console.log(t,s.number,s.layout.length,s.rescues,s.places.length)
   if(t===24.8||t===32.1)assert.equal(s.phase,'finish')
   if(t===33||t===35)assert.equal(s.phase,'return')
   if(t===36.7)assert.equal(s.phase,'build')
   if(t===38||t===39.4)assert.equal(s.phase,'reload')
   if(t===39.8)landed=s.display
   if(t===39.875){
     assert.equal(s.number,2)
     assert.equal(s.phase,'race')
     assert.deepEqual(s.display,landed)
   }
   if(t===31)assert.equal(s.standings.standings.reduce((a,b)=>a+b.points,0),39)
   if(t===31){
     assert.equal(await p.textContent('.timing aside span'),'FINISH ORDER')
     assert.equal(await p.textContent('.timing article:first-child small'),(Math.round(s.places[0].finish*100)/100).toFixed(2)+'s')
   }
   if(t===33)assert.equal(await p.textContent('.timing aside span'),'SEASON STANDINGS')
   if(t===41)assert.ok(s.layout.includes('isle'))
   if([16,24.8,31,32.1,33,35,39.4,65,68,110,190].includes(t))await shot(t)
 }
 const after=await draw(295)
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
 for(const [t,phase] of [[25,'finish'],[34,'return'],[39,'reload']])assert.equal((await draw(t)).phase,phase)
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
