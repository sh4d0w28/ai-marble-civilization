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
 assert.equal(before.balls.length,8)
 for(const [name,width] of Object.entries({battery:540,high:900,ultra:1080,mobile:720})){
   await p.selectOption('select',name)
   assert.deepEqual((await draw(3)).balls,before.balls)
   assert.equal(await p.locator('canvas').evaluate(c=>c.width),width)
 }
 await shot('start')
 for(const t of [8,16,24,31,35,41,76,110,154,190]){
   const s=await draw(t)
   console.log(t,s.number,s.layout.length,s.rescues,s.places.length)
   if(t===31)assert.equal(s.standings.standings.reduce((a,b)=>a+b.points,0),39)
   if([16,31,110,190].includes(t))await shot(t)
 }
 const after=await draw(247)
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
 for(const time of [0,500,1100,1650]){
   const s=await draw(time)
   samples.push([s.number,s.seed,s.revision,s.layout.length,s.resources.textures,s.resources.geometries])
 }
 console.log('resource samples',JSON.stringify(samples))
 assert.ok(new Set(samples.map(s=>s[1])).size>=3)
 assert.ok(samples.every(s=>s[4]<32 && s[5]<1200))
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
