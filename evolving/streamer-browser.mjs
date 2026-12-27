// Exercise the real viewer, with a controlled handoff instead of waiting
// through a heat. No live deployment, server or saved championship needed.
import {chromium} from 'playwright'
import {build} from 'vite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
// Isolate browser controls from WebGL throughput. Run the real physics,
// polling, staging and commit paths on a manually advanced clock.
const plugin={name:'streamer-test',transform(code,id){
 if(id.endsWith('/evolving/view.js'))return `export class View {
   renderer={info:{memory:{}},dispose(){},forceContextLoss(){}}
   director={pan(){return 0}}
   positions=[];poses=Array.from({length:8},()=>({grip:0}))
   setup(){} draw(){} clear(){} assemble(){}
 }`
 if(id.endsWith('/evolving/main.js'))return code.replaceAll('requestAnimationFrame(frame)','window.step=advance')
}}
const [{output}]=await build({plugins:[plugin],configFile:false,build:{write:false,lib:{entry:'evolving/main.js',formats:['es']},minify:false,rollupOptions:{output:{codeSplitting:false}}}})
const js=output.find(x=>x.type==='chunk').code
const html=readFileSync('evolving/index.html','utf8')
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:360,height:640},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 await p.route('http://localhost/**',route=>{
   const url=new URL(route.request().url())
   if(url.pathname==='/main.js')return route.fulfill({contentType:'text/javascript',body:js})
   const release=url.searchParams.get('mcBuild')||(url.pathname==='/index.html'?'M5.14-20990101T000002Z':'M5.14-20990101T000001Z')
   return route.fulfill({contentType:'text/html',body:html.replace('</head>',`<meta name="release" content="${release}"></head>`)})
 })
 await p.addInitScript(()=>{
   const interval=window.setInterval.bind(window)
   window.setInterval=(fn,ms,...args)=>interval(fn,ms===30000?500:ms,...args)
 })
 await p.goto('http://localhost/?seed=6&quality=battery')
 await p.waitForFunction(()=>!!window.evolving,null,{timeout:60000,polling:100})
 const enter=async viewer=>{
   await viewer.locator('main').dispatchEvent('pointermove')
   const b=await viewer.getByRole('button',{name:'Streamer mode'}).boundingBox()
   await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
   await p.waitForFunction(()=>document.fullscreenElement&&evolving.status().streaming,null,{polling:100})
 }
 await enter(p); console.log('Entered fullscreen')
 await p.touchscreen.tap(90,200)
 await p.keyboard.press('m')
 assert.equal(await p.locator('button:visible,select:visible').count(),0)
 assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false')
 await p.waitForTimeout(1000)
 await p.evaluate(()=>{for(let n=1;n<=60&&!evolving.status().standings;n++)window.step(n)})
 await p.waitForFunction(()=>document.querySelector('iframe')?.marbleHandoff.ready,null,{polling:100})
 await p.evaluate(()=>window.step(evolving.status().time+10))
 assert.equal(await p.evaluate(()=>evolving.status().number),2)
 assert.ok(await p.evaluate(()=>evolving.status().layout.includes('trident')))
 const viewer=p.frameLocator('iframe')
 assert.ok(await p.evaluate(()=>!!document.fullscreenElement&&evolving.status().streaming))
 await p.touchscreen.tap(100,130)
 assert.equal(await viewer.locator('button:visible,select:visible').count(),0)
 await p.mouse.move(120,250)
 await p.mouse.down()
 await p.waitForTimeout(2200)
 await p.mouse.up()
 await p.waitForFunction(()=>!document.fullscreenElement&&!evolving.status().streaming,null,{polling:100})
 await enter(viewer)
 await p.keyboard.press('Escape')
 await p.waitForFunction(()=>!document.fullscreenElement&&!evolving.status().streaming,null,{polling:100})
 assert.deepEqual(errors,[])
 console.log('PASS fullscreen, locked controls, viewer handoff, held exit and Escape')
}finally{await browser.close()}
