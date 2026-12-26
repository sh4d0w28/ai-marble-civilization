// Render a repeatable portrait heat frame by frame, independent of GPU speed.
// Run with the local web server up. Chrome and FFmpeg are required.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir,writeFile } from 'node:fs/promises'
import { impact, RATE } from './sound.js'
import {Race} from './physics.js'
const fps=30
const seed=Number(process.argv[2]??175)
const race=new Race(seed)
const hits=[[1,'clock'],[2,'clock'],[3,'gate']]
for(const b of race.balls)b.onImpact=(...args)=>hits.push([3+race.time,...args])
while(!race.done && race.time<60)race.step(1/120)
if(!race.done)throw Error('Unfinished heat')
for(const b of race.balls)hits.push([3+b.finish,'finish',b.id])
const frames=Math.floor((3+race.time+4.4)*fps)
const audio=new Float32Array(Math.ceil(frames*RATE/fps))
for(const [sec,kind,id=0,force=1] of hits){
  const sample=impact(kind,id,force)
  const start=Math.round(sec*RATE)
  for(let j=0;j<sample.length;j++)audio[start+j]+=sample[j]
}
await mkdir('captures',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1})
  page.on('pageerror',console.error)
  await page.addInitScript(seed=>{
    // Only the isolated capture context uses fixed time and lane draw.
    const original=crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues=array=>array instanceof Uint32Array && array.length===1?array.fill(seed):original(array)
    const raf=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=cb=>{
      if(cb.name==='frame'){window.draw=cb;return 1}
      return raf(cb)
    }
  },seed)
  await page.goto('http://127.0.0.1:5179/?broadcast=1')
  await page.waitForFunction(()=>window.draw!==undefined,null,{timeout:12000})
  await page.evaluate(()=>document.fonts.ready)
  const cdp=await page.context().newCDPSession(page)
  const encoder=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0','-f','f32le','-ar',String(RATE),'-ac','1','-i','pipe:3','-c:v','libx264','-crf','17','-preset','veryfast','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart','captures/foundry.mp4'],{stdio:['pipe','ignore','inherit','pipe']})
  const exit=once(encoder,'exit')
  encoder.stdio[3].end(Buffer.from(audio.buffer))
  for(let i=0;i<frames;i++){
    await page.evaluate(t=>window.draw(t),1000+i*1000/fps)
    if(i===Math.ceil((race.time+3.5)*fps)){
      console.log('Podium',await page.locator('#podium').innerText())
    }
    if(i===Math.floor((race.time+2)*fps)){
      console.log('Live splits',await page.locator('#splits').evaluate(el=>{
        const bounds=el.getBoundingClientRect()
        return [el.innerText,bounds.height,el.contains(document.elementFromPoint(innerWidth/2,bounds.y+18))]
      }))
    }
    const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:96,optimizeForSpeed:true})
    const image=Buffer.from(data,'base64')
    if(i===225)await writeFile('captures/portrait.jpg',image)
    if(!encoder.stdin.write(image))await once(encoder.stdin,'drain')
    if(i%120===0)console.log(i,'of',frames)
  }
  encoder.stdin.end()
  const [status]=await exit
  if(status!==0)throw Error('FFmpeg failed with status '+status)
  console.log('Saved',frames,'frames')
}finally{await browser.close()}
