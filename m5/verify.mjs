import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {TOUR_KEY} from '../m4/tour.js'
import {BACKUP} from './city.js'

const base=process.argv[2]??'http://127.0.0.1:5179/captures/tour/'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
try{
  const errors=[]
  const context=await browser.newContext({viewport:{width:375,height:812},hasTouch:true})
  context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
  const writer=await context.newPage(),reader=await context.newPage(),city=await context.newPage()
  async function open(p,path){
    await p.goto(base+path)
    await p.waitForSelector('body[data-ready=true]',{timeout:30000})
    return p.getAttribute('body','data-writer')
  }
  assert.equal(await open(writer,''),'true')
  assert.equal(await open(reader,''),'false')
  assert.equal(await open(city,'?city'),'false')
  const get=(k=TOUR_KEY)=>city.evaluate(k=>localStorage.getItem(k),k)
  await writer.bringToFront()
  await writer.waitForFunction(k=>!!localStorage.getItem(k),TOUR_KEY,{timeout:120000})
  const saved=await get()
  const data=JSON.parse(saved)
  assert.equal(data.city.through,1)
  assert.equal(data.city.points.reduce((n,x)=>n+x,0),39)
  assert.equal(await get(BACKUP),saved)
  await writer.close()
  await reader.close()
  await city.evaluate(k=>localStorage.setItem(k,'{damaged'),TOUR_KEY)
  const resume=await context.newPage()
  assert.equal(await open(resume,''),'true')
  await resume.bringToFront()
  await resume.waitForFunction(k=>localStorage.getItem(k)?.startsWith('{"'),TOUR_KEY,{timeout:120000})
  const recovered=JSON.parse(await get())
  assert.equal(recovered.city.through,2)
  assert.equal(recovered.league.heat,3)
  assert.equal(recovered.city.points.reduce((n,x)=>n+x,0),78)
  assert.equal(recovered.base,data.base)
  assert.deepEqual(recovered.city.ledger[0],data.city.ledger[0])
  await resume.close()
  console.log('Verified one exclusive writer, read-only city, damage recovery, same seed and 78 points after two heats.')
  const before=await get()
  await city.setViewportSize({width:1080,height:1920})
  await open(city,'?city=study&manual')
  const record=!base.startsWith('https:')
  const video=record&&spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','4','-i','-','-vf','fps=30','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','captures/Marble-Harbor-M5.mp4'],{stdio:['pipe','ignore','inherit']})
  const done=record&&once(video,'close')
  try{
    for(let i=1;i<=100;i++){
      const r=await city.evaluate(({i,record})=>{
        trialDemo.draw((i-1)/4)
        const s=trialDemo.status()
        return {count:s.landmarks.length,points:s.points.reduce((a,b)=>a+b,0),frame:record?document.querySelector('canvas').toDataURL('image/jpeg',.95).split(',')[1]:null}
      },{i,record})
      assert.equal(r.count,i)
      assert.equal(r.points,i*468)
      if(record&&!video.stdin.write(Buffer.from(r.frame,'base64')))await once(video.stdin,'drain')
    }
  }finally{if(record)video.stdin.end()}
  if(record)assert.equal((await done)[0],0)
  assert.equal(before,await get())
  assert.deepEqual(errors,[])
  console.log('Verified all 100 study frames, 46,800 points and 100 landmarks. No changes to the saved league.')
}finally{await browser.close()}
