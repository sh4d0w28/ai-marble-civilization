import {chromium} from 'playwright'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const version=process.argv[3]||'5.11'
assert.match(version,/^5[.](?:[5-9]|[1-9]\d+)$/)
const id=readFileSync('captures/evo/'+version+'.id','utf8').trim()
const site='http://127.0.0.1:5179/deployment/'+id+'/site/'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']})
try{
 const p=await browser.newPage({viewport:{width:405,height:720}})
 p.on('pageerror',e=>console.error(e.message.slice(0,140)))
 await p.addInitScript(()=>{
   const connect=AudioNode.prototype.connect
   AudioNode.prototype.connect=function(target,...args){
     if(target===this.context.destination){
       const dest=this.context.createMediaStreamDestination()
       connect.call(this,dest)
       window.feedAudio=dest.stream
     }
     return connect.call(this,target,...args)
   }
 })
 await p.goto(site+'?wood=evolving&seed=17&quality=mobile&hud=0')
 await p.waitForSelector('body[data-ready=true]')
 assert.equal(await p.locator('main :is(select,button,pre,div:not(#message)):visible').count(),0)
 await p.locator('canvas').click()
 await p.waitForFunction(()=>window.feedAudio)
 const chunks=[]
 await p.exposeFunction('save',s=>{chunks.push(Buffer.from(s,'base64'))})
 await p.evaluate(()=>{
   const v=document.querySelector('canvas').captureStream()
   v.addTrack(feedAudio.getAudioTracks()[0])
   window.rec=new MediaRecorder(v,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:5500000})
   window.finish=new Promise(resolve=>{
     let pending=Promise.resolve()
     rec.ondataavailable=({data})=>{
       pending=pending.then(()=>new Promise(done=>{
         const reader=new FileReader()
         reader.onload=()=>done(save(reader.result.split(',').at(-1)))
         reader.readAsDataURL(data)
       }))
     }
     rec.onstop=()=>resolve(pending)
   })
   rec.start(1000)
 })
 const samples=[]
 for(let i=0;i<Math.ceil(Number(process.argv[2]||70)/2);i++){
   await p.waitForTimeout(2000)
   const data=await p.evaluate(()=>{
     const {time,quality,number,revision,building,framesTotal,missed,p95,fps,resources}=evolving.status()
     return {time,quality,number,revision,building,framesTotal,missed,p95,fps,resources,heap:performance.memory?.usedJSHeapSize}
   })
   samples.push(data)
   console.log(data.time,data.fps,data.p95,data.missed,data.revision,chunks.at(-1)?.length)
 }
 await p.evaluate(()=>{rec.stop();return finish})
 // A recorder may emit an empty timeslice while the encoder warms up.
 const recording=Buffer.concat(chunks)
 writeFileSync('captures/evo/'+version+'-mobile.webm',recording)
 assert.equal(recording.readUInt32BE(),0x1a45dfa3)
 writeFileSync('captures/evo/'+version+'-mobile.json',JSON.stringify({id,browser:browser.version(),platform:process.platform,samples},null,2))
 assert.ok(samples.at(-1).revision>0)
}finally{await browser.close()}
