// Mux synchronized motion effects and an A/B pair from verified full-length captures.
import {execFileSync} from 'node:child_process'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {RATE,impact} from '../sound.js'
import {init,Trial} from './motion.js'
const base=quality=>'captures/test-'+quality+'-macro-16'
const ffmpeg=(...args)=>execFileSync('ffmpeg',['-loglevel','error','-y',...args],{stdio:'inherit'})
const audio=new Float32Array(RATE*16)
await init()
const r=new Trial()
for(let i=0;i<1536;i++)r.tick()
for(const {t,type,id} of r.events){
  const kind=({wall:'peg',landing:'gate'})[type]??type
  const wave=impact(kind,id,.62)
  const start=Math.round(t*RATE/.8)
  for(let j=0;j<wave.length&&j+start<audio.length;j++)audio[start+j]+=wave[j]
}
r.free()
await writeFile('captures/motion.f32',Buffer.from(audio.buffer))
for(const q of ['lite','rich']){
  const report=JSON.parse(await readFile(base(q)+'.json','utf8'))
  assert.equal(report.decoded,480,'Comparison requires 480 complete video frames for '+q)
  assert.equal(report.encoded,480)
  ffmpeg('-r','30','-i',base(q)+'.h264','-f','f32le','-ar','48000','-ac','1','-i','captures/motion.f32',
    '-c:v','copy','-c:a','aac','-b:a','144k','-movflags','+faststart','captures/M1-'+q+'.mp4')
}
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:2160,height:136}})
  await page.setContent(`<style>
    body{background:#0a171b;color:#f3e8d4;display:flex;margin:0;font:600 43px system-ui}
    div{width:50%;box-sizing:border-box;padding:23px 54px;border-left:2px solid #304446}
    small{display:block;font:500 25px system-ui;color:#c9a96e;letter-spacing:1px}
    </style><div>Studio glass<small>STANDARD · ENVIRONMENT REFLECTIONS</small></div><div>Reflective glass<small>RICH · MARBLE REFLECTIONS + 4× MSAA</small></div>`)
  await page.screenshot({path:'captures/motion-title.png'})
}finally{await browser.close()}
ffmpeg('-i','captures/M1-lite.mp4','-i','captures/M1-rich.mp4','-loop','1','-framerate','30','-i','captures/motion-title.png',
  '-filter_complex','[0:v][1:v]hstack=inputs=2[ab];[2:v][ab]vstack=inputs=2:shortest=1[v]',
  '-map','[v]','-map','0:a','-frames:v','480','-t','16','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-c:a','copy',
  '-movflags','+faststart','captures/M1-comparison.mp4')
