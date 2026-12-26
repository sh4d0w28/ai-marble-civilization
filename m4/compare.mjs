import {milestone} from '../m4/version.mjs'
// Render directly from the portrait viewer without any titles or overlays.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']})
const output='captures/'+milestone+'-courses.mp4'
const encoder=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-r','30','-c:v','mjpeg','-i','-','-c:v','libx264','-threads','4','-preset','veryfast','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart',output],{stdio:['pipe','ignore','inherit']})
const finished=once(encoder,'close')
try{
  const page=await browser.newPage({viewport:{width:1080,height:1920}})
  await page.exposeFunction('frame',async src=>{
    if(!encoder.stdin.write(Buffer.from(src.split(',')[1],'base64')))await once(encoder.stdin,'drain')
  })
  for(const course of ['crystal','observatory','foundry']){
    await page.goto(pathToFileURL('captures/Foundry-'+milestone+'.html').href+'?course='+course+'&seed=4&manual&hud=0')
    await page.waitForSelector('body[data-ready]')
    await page.evaluate(async course=>{
      const canvas=document.querySelector('canvas')
      for(let i=0;i<240;i++){
        trialDemo.draw(4.5+i/30)
        if(trialDemo.status().course!==course)throw Error('Course mismatch')
        await window.frame(canvas.toDataURL('image/jpeg',.94))
      }
    },course)
    console.log(course,'240 frames')
  }
  encoder.stdin.end()
  assert.equal((await finished)[0],0)
  assert.equal(Number(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','default=nw=1:nk=1',output])),720)
}finally{encoder.stdin.end();await browser.close()}
