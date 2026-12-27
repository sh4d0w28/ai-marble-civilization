import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const id=readFileSync('captures/evo/5.12.id','utf8').trim()
const url=process.argv[2]||'http://127.0.0.1:5179/deployment/'+id+'/site/'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:405,height:820},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url+'?wood=evolving&manual&seed=17&persist&quality=mobile&camera=pack')
 await p.waitForSelector('body[data-ready=true]',{timeout:60000})
 assert.equal(await p.getAttribute('[name=version]','content'),'5.12')
 const draw=t=>p.evaluate(t=>{evolving.advance(t);return evolving.status()},t)
 const start=await draw(2.5)
 assert.equal(start.layout.filter(k=>k==='lanePair').length,2)
 assert.equal(start.balls.length,8)
 assert.equal(await p.locator('.timing article').count(),8)
 await p.screenshot({path:'captures/evo/5.12-branches.jpg',quality:92,timeout:60000})
 let heat
 for(let t=4;t<=30;t+=2){
  const s=await draw(t)
  if(s.places.length===8&&s.standings){heat=s;break}
 }
 assert.ok(heat,'first heat did not finish')
 assert.equal(heat.standings.standings.reduce((n,p)=>n+p.points,0),39)
 assert.equal(heat.rescues,0)
 await p.screenshot({path:'captures/evo/5.12-finish.jpg',quality:92,timeout:60000})
 const grown=await draw(heat.time+10)
 assert.equal(grown.number,2)
 assert.equal(grown.revision,1)
 assert.ok(grown.layout.includes('isle'))
 await p.reload()
 await p.waitForSelector('body[data-ready=true]',{timeout:60000})
 assert.equal((await draw(0)).number,2)
 for(const query of ['?wood=evolving&manual&hud=0&seed=17','?wood=wonder','?city=study','']){
  await p.goto(url+query)
  await p.waitForSelector('body[data-ready=true]',{timeout:60000})
 }
 assert.deepEqual(errors,[])
 console.log(JSON.stringify({release:id,finish:heat.places.map(p=>p.finish),rescues:heat.rescues,heat:grown.number,revision:grown.revision,errors}))
}finally{await browser.close()}
