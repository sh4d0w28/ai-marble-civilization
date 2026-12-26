// Capture actual wall-clock frames from the same portable viewer, including the HUD.
// Usage: node m1/measure.mjs 600 lite race
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {writeFile,mkdir} from 'node:fs/promises'
import {createWriteStream} from 'node:fs'
import {once} from 'node:events'
import {execFileSync} from 'node:child_process'
import os from 'node:os'
const seconds=Number(process.argv[2]??16),quality=process.argv[3]??'lite',shot=process.argv[4]??'race'
if(!(seconds>=1&&seconds<=600)||!['lite','rich'].includes(quality)||!['race','macro','overhead'].includes(shot))throw Error('Invalid recording parameters')
const base='captures/test-'+quality+'-'+shot+'-'+seconds
await mkdir('captures',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
const stream=createWriteStream(base+'.h264')
try{
  const page=await browser.newPage({viewport:{width:1080,height:1920}})
  page.on('pageerror',console.error)
  page.on('console',msg=>{if(msg.type()==='log'||msg.type()==='error')console.log(msg.text().slice(0,300))})
  await page.exposeFunction('writeData',async data=>{
    if(!stream.write(Buffer.from(data,'base64')))await once(stream,'drain')
  })
  await page.goto(pathToFileURL('captures/Foundry.html').href+'?manual&quality='+quality+'&shot='+shot)
  await page.waitForSelector('body[data-ready]')
  const perf=await page.evaluate(async seconds=>{
    const canvas=document.querySelector('canvas')
    const gpu=document.createElement('canvas').getContext('webgl2')
    const renderer=gpu.getParameter(gpu.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    const {width,height}=canvas
    if(width!==1080||height!==1920)throw Error('Incorrect canvas size')
    const fps=30,total=seconds*fps,ms=1000/fps
    const cfg={codec:'avc1.640028',width,height,framerate:fps,latencyMode:'realtime',bitrate:seconds>60?3800000:10000000,hardwareAcceleration:'prefer-hardware',avc:{format:'annexb'}}
    if(!(await VideoEncoder.isConfigSupported(cfg)).supported)throw Error('Hardware AVC unavailable')
    let warming=true
    let submitted=0,error=null,seen=new Set(),bytes=0,pending=Promise.resolve(),batch=[],length=0
    function flush(){
      const data=new Uint8Array(length)
      let start=0
      for(const part of batch){data.set(part,start);start+=part.length}
      batch=[];length=0
      pending=pending.then(()=>window.writeData(data.toBase64()))
    }
    const enc=new VideoEncoder({error:e=>{error=e},output:chunk=>{
      if(warming)return
      seen.add(chunk.timestamp)
      const dst=new Uint8Array(chunk.byteLength)
      chunk.copyTo(dst);bytes+=dst.length;batch.push(dst);length+=dst.length
      if(length>=512*1024)flush()
    }})
    enc.configure(cfg)
    const sleep=ms=>new Promise(r=>setTimeout(r,ms))
    for(const t of [0,3.8,6.1,8.2,11,16,0]){trialDemo.draw(t);await sleep(80)}
    // Start the timed session after camera materials and the hardware codec are ready.
    for(let i=0;i<30;i++){
      trialDemo.draw(i/30)
      const warm=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/30)})
      enc.encode(warm,{keyFrame:i===0});warm.close()
      await sleep(34)
    }
    await enc.flush()
    warming=false
    const frames=[],drawTimes=[],delays=[],missing=[]
    const start=performance.now()
    let next=0,lastLog=0,maxQueue=0
    while(next<total){
      const now=performance.now()-start
      if(now<next*ms){await sleep(Math.max(0,next*ms-now-.45));continue}
      const slot=Math.min(total,Math.floor(now/ms))
      while(next<slot)missing.push(next++)
      if(next>=total)break
      if(enc.encodeQueueSize>3){missing.push(next++);continue}
      if(error)throw error
      frames.push(now);delays.push(now-next*ms)
      trialDemo.draw(next/fps)
      const f=new VideoFrame(canvas,{timestamp:Math.round(next*1e6/fps)})
      enc.encode(f,{keyFrame:submitted%60===0})
      f.close()
      maxQueue=Math.max(maxQueue,enc.encodeQueueSize)
      drawTimes.push(performance.now()-start-now)
      next++;submitted++
      if(now-lastLog>=60000){lastLog=now;console.log('Recorded '+Math.round(now/1000)+'s, missed '+missing.length+' slots, encoded '+seen.size)}
    }
    await sleep(Math.max(0,seconds*1000-(performance.now()-start)))
    const wallMs=performance.now()-start
    await enc.flush();enc.close();flush();await pending
    if(error)throw error
    function quantiles(a){
      a.sort((x,y)=>x-y)
      return Object.fromEntries([.5,.95,.99,1].map(q=>[q,Number(a[Math.floor((a.length-1)*q)].toFixed(3))]))
    }
    return {renderer,settings:cfg,rich:trialDemo.rich,wallMs,total,submitted,encoded:seen.size,missedSlots:missing.length,encoderLoss:submitted-seen.size,
      lossPercent:(total-seen.size)/total*100,bytes,maxQueue,frameIntervalMs:quantiles(frames.slice(1).map((t,i)=>t-frames[i])),drawAndSubmitMs:quantiles(drawTimes),latenessMs:quantiles(delays),missing}
  },seconds)
  stream.end()
  await once(stream,'finish')
  const report={host:os.type()+' '+os.release()+' '+os.arch(),browser:browser.version(),quality,shot,seconds,...perf}
  report.decoded=Number(execFileSync('ffprobe',['-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=nb_read_frames','-of','default=nw=1:nk=1',base+'.h264'],{encoding:'utf8'}).trim())
  await writeFile(base+'.json',JSON.stringify(report,null,2)+'\n')
  console.log({...report,missing:report.missing.slice(0,8)})
}finally{stream.end();await browser.close()}
