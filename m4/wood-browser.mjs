import {milestone} from '../m4/version.mjs'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const base=process.argv[2]||pathToFileURL('captures/Foundry-'+milestone+'.html').href
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']})
try{
 const page=await browser.newPage({viewport:{width:405,height:820},hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,260))}})
 for(const course of ['willow','maple']){
   await page.goto(base+'?wood='+course+'&manual&seed=17')
   await page.waitForSelector('body[data-ready=true]',{timeout:30000})
   for(const t of [0,13,21,27]){
     const status=await page.evaluate(t=>{trialDemo.draw(t);return trialDemo.status()},t)
     assert.equal(status.course,course)
     await page.locator('canvas').screenshot({path:'captures/43/'+course+'-'+t+'.png'})
   }
   const rows=await page.evaluate(()=>{
     const rows=[]
     for(let t=28;t<145;t+=.75){
       trialDemo.draw(t)
       const r=trialDemo.status()
       if(r.voided||r.stages>2)throw Error('Unexpected garden state')
       if(r.round!==rows.at(-1)?.round)rows.push(r)
     }
     return {rows,audio:trialDemo.audio.length,records:trialDemo.records.length}
   })
   assert.ok(rows.rows.length>=4&&rows.audio>0&&!rows.records)
   rows.rows.forEach((r,i)=>assert.equal(r.course===course,i%2===0))
   console.log(course,rows.rows.length,'runs',rows.audio,'quiet events')
 }
 await page.goto(base+'?wood=maze&manual&seed=17')
 await page.waitForSelector('body[data-ready=true]',{timeout:30000})
 const maze=await page.evaluate(()=>{
   const visibility=new Set()
   for(let t=0;t<171;t+=.75){
     trialDemo.draw(t)
     const s=trialDemo.status()
     if(s.course!=='maze'||s.stages!==1||s.round!==1||s.fade!==0||s.voided||s.visible<5||s.speed<=0)throw Error(JSON.stringify(s))
     if(trialDemo.positions().some(p=>!(p.x>.02&&p.x<.98&&p.y>.01&&p.y<.99)))throw Error('cropped maze')
     visibility.add(s.visible)
   }
   return {visible:[...visibility],sounds:trialDemo.audio.length,records:trialDemo.records.length}
 })
 assert.ok(maze.sounds>65&&!maze.records)
 console.log('171 seconds of continuous maze',maze)
 await page.goto(base+'?wood=wonder&manual&seed=17')
 await page.waitForSelector('body[data-ready=true]',{timeout:30000})
 const wonder=await page.evaluate(()=>{
   const routes=new Set()
   for(let t=0;t<=322;t+=1.25){
     trialDemo.draw(t)
     const s=trialDemo.status()
     if(s.course!=='wonder'||s.visible!==8||s.stages!==1||s.voided||s.speed<=0)throw Error(JSON.stringify(s))
     s.masks.forEach(m=>routes.add(m))
     if(trialDemo.positions().some(p=>!(p.x>.01&&p.x<.99&&p.y>.01&&p.y<.99)))throw Error('clipped elevator')
   }
   return {routes:routes.size,sounds:trialDemo.audio.length,records:trialDemo.records.length}
 })
 assert.ok(wonder.routes>=8&&wonder.sounds>=130&&!wonder.records)
 console.log('Two full Wonderland circuits',wonder)
 const balance=await page.evaluate(()=>{
   const c=document.querySelector('canvas')
   return [90,270,450].map(t=>{
     trialDemo.draw(t)
     const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
     let red=0,blue=0
     for(let i=0;i<data.length;i+=64){red+=data[i];blue+=data[i+2]}
     return red/blue
   })
 })
 assert.ok(balance[0]>balance[1]*1.08&&Math.abs(balance[0]-balance[2])<.06,JSON.stringify(balance))
 console.log('Light cycle red to blue ratios',balance)
 await page.locator('canvas').screenshot({path:'captures/wonder-'+milestone+'.png'})
 // Exercise the same audio graph as a spectator, without changing device volume.
 await page.addInitScript(()=>{
   const connect=AudioNode.prototype.connect
   window.stats={peak:0,active:0,sources:0,separation:0}
   AudioNode.prototype.connect=function(dest,...args){
     if(this instanceof AudioBufferSourceNode)stats.sources++
     if(dest===this.context.destination){
       const split=this.context.createChannelSplitter(2)
       const left=this.context.createAnalyser(),right=this.context.createAnalyser()
       connect.call(this,split)
       split.connect(left,0);split.connect(right,1)
       const l=new Float32Array(left.fftSize),r=new Float32Array(right.fftSize)
       const meter=this.context.createAnalyser()
       connect.call(this,meter)
       const data=new Float32Array(meter.fftSize)
       setInterval(()=>{
         meter.getFloatTimeDomainData(data)
         left.getFloatTimeDomainData(l);right.getFloatTimeDomainData(r)
         for(let i=0;i<l.length;i+=8)stats.separation=Math.max(stats.separation,Math.abs(l[i]-r[i]))
         let peak=0
         for(const x of data)peak=Math.max(peak,Math.abs(x))
         stats.peak=Math.max(stats.peak,peak)
         if(peak>.0001)stats.active++
       },25)
     }
     return connect.call(this,dest,...args)
   }
 })
 await page.goto(base+'?wood=wonder')
 const button=page.locator('#sound')
 await button.waitFor({state:'visible'})
 assert.equal(await page.evaluate(()=>stats.sources),0)
 const before=await page.evaluate(()=>JSON.stringify(localStorage))
 await button.tap()
 await page.waitForSelector('#sound[aria-pressed="true"]')
 await page.waitForTimeout(16500)
 const sound=await page.evaluate(()=>stats)
 assert.ok(sound.peak>.001&&sound.peak<.145&&sound.active>10&&sound.sources>4&&sound.separation>.0001,JSON.stringify(sound))
 assert.equal(await button.evaluate(b=>getComputedStyle(b).opacity),'0')
 await page.locator('canvas').tap()
 await page.waitForSelector('#sound[aria-pressed="false"]')
 const frozen=await page.evaluate(()=>stats.sources)
 await page.waitForTimeout(1200)
 assert.equal(await page.evaluate(()=>stats.sources),frozen)
 assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),before)
 console.log('Wood audio and mute verified. League storage untouched.',sound)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
