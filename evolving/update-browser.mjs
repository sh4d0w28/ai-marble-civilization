import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const id=readFileSync('captures/evo/'+process.argv[2]+'.id','utf8').trim()
const root='http://127.0.0.1:5179/deployment/'+id+'/site/'
const html=readFileSync('deployment/'+id+'/site/index.html','utf8')
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']})
try{
 const p=await browser.newPage({viewport:{width:405,height:720}})
 const errors=[]
 p.on('requestfailed',r=>console.log('Request failed',r.url()))
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
 p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,200))})
 let version=id,polls=0,loads=0
 await p.route(root+'**',route=>{
   const url=new URL(route.request().url())
   if(route.request().resourceType()==='document'&&!url.searchParams.has('mcBuild'))
     return route.fulfill({contentType:'text/html',body:html})
   if(route.request().resourceType()==='fetch'&&url.pathname.endsWith('index.html')){
     if(++polls===1)return route.abort()
   }else if(url.searchParams.has('mcBuild')){
     if(++loads===1)return route.abort()
   }else return route.continue()
   return route.fulfill({contentType:'text/html',body:html.replaceAll(id,version)})
 })
 // Accelerate only the test clock and deployment poll.
 await p.addInitScript(()=>{
   const raf=requestAnimationFrame.bind(window),interval=setInterval.bind(window)
   window.requestAnimationFrame=fn=>raf(t=>fn(t*6))
   window.setInterval=(fn,ms,...args)=>interval(fn,ms===30000?650:ms,...args)
   if(window===top){
     window.audio=[]
     const Native=AudioContext
     window.AudioContext=class extends Native{
       constructor(){super();audio.push(this)}
     }
   }
 })
 const url=root+'?wood=evolving&quality=mobile&seed=17&hud=0'
 await p.goto(url)
 await p.waitForSelector('body[data-ready=true]',{timeout:12000}).catch(async e=>{
   console.log(await p.evaluate(()=>[location.href,document.body.outerHTML.slice(0,400),!!window.evolving]))
   throw e
 })
 await p.locator('canvas').click()
 await p.waitForFunction(()=>audio[0]?.state==='running')
 const status=()=>p.evaluate(()=>{const s=evolving.status();return [s.release,s.number,s.quality,audio.length,audio[0].state]})
 version='M5.10-20990101T000001Z'
 await p.waitForFunction(()=>evolving.status().number===2,null,{timeout:50000})
 assert.equal(loads,1)
 assert.equal((await status())[0],id)
 console.log('Unreachable update kept current player',await status())
 await p.waitForFunction(v=>evolving.status().release===v,version,{timeout:50000})
 assert.deepEqual(await status(),[version,3,'mobile',1,'running'])
 assert.equal(p.url(),url)
 console.log('Update after retry',await status())
 await p.frameLocator('iframe').locator('canvas').click()
 await p.waitForFunction(()=>audio[0].state==='suspended')
 version='M5.10-20990101T000002Z'
 await p.waitForFunction(v=>evolving.status().release===v,version,{timeout:50000})
 assert.deepEqual(await status(),[version,4,'mobile',1,'suspended'])
 assert.equal(p.frames().length,2)
 assert.equal(p.url(),url)
 assert.equal(await p.frameLocator('iframe').locator('.timing,button:visible,select:visible').count(),0)
 assert.equal(await p.evaluate(()=>localStorage.getItem('marble:evolving:v1')),null)
 console.log('Second update kept mute and the clean seeded feed',await status())
 await p.frameLocator('iframe').locator('canvas').click()
 await p.waitForFunction(()=>audio[0].state==='running')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
