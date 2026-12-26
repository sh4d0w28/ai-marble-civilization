import {milestone} from '../m4/version.mjs'
// One cycle of the garden at the same 30 fps as the league capture.
import assert from 'node:assert/strict'
import {samplesFor} from './impact.js'
import {RATE} from '../sound.js'
import {dice} from './feeder.js'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import {createWriteStream} from 'node:fs'
import {once} from 'node:events'
import {execFileSync} from 'node:child_process'
const wonder=process.argv.includes('--wonder')
const maze=process.argv.includes('--maze')
const base=wonder?'captures/Wonderland-'+milestone:maze?'captures/The-Long-Way-'+milestone:'captures/Woodland-'+milestone
const seed=17
const build=milestone
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
const stream=createWriteStream(base+'.h264')
try{
  const page=await browser.newPage({viewport:{width:1080,height:1920}})
  page.on('pageerror',console.error)
  page.on('console',msg=>{if(msg.type()==='log'||msg.type()==='error')console.log(msg.text().slice(0,300))})
  await page.exposeFunction('writeData',async data=>{
    if(!stream.write(Buffer.from(data,'base64')))await once(stream,'drain')
  })
  await page.goto(pathToFileURL('captures/Foundry-'+build+'.html').href+(wonder?'?wood=wonder':maze?'?wood=maze':'?wood')+'&manual&seed='+seed)
  await page.waitForSelector('body[data-ready]')
  const perf=await page.evaluate(async ({maze,wonder})=>{
    const speeds=[],paths=[]

    const canvas=document.querySelector('canvas')
    const gpu=document.createElement('canvas').getContext('webgl2')
    const renderer=gpu.getParameter(gpu.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    const {width,height}=canvas
    if(width!==1080||height!==1920)throw Error('Incorrect canvas size')
    const fps=30
    const cfg={codec:'avc1.640028',width,height,framerate:fps,latencyMode:'realtime',bitrate:6200000,hardwareAcceleration:'prefer-hardware',avc:{format:'annexb'}}
    if(!(await VideoEncoder.isConfigSupported(cfg)).supported)throw Error('Hardware AVC unavailable')

    let submitted=0,error=null,seen=new Set(),pending=Promise.resolve(),batch=[],length=0
    function flush(){
      const data=new Uint8Array(length)
      let start=0
      for(const part of batch){data.set(part,start);start+=part.length}
      batch=[];length=0
      pending=pending.then(()=>window.writeData(data.toBase64()))
    }
    const enc=new VideoEncoder({error:e=>{error=e},output:chunk=>{

      seen.add(chunk.timestamp)
      const dst=new Uint8Array(chunk.byteLength)
      chunk.copyTo(dst);batch.push(dst);length+=dst.length
      if(length>=512*1024)flush()
    }})
    enc.configure(cfg)
    const sleep=ms=>new Promise(r=>setTimeout(r,ms))

    async function submit(i){
      while(enc.encodeQueueSize>2&&!error)await sleep(3)
      if(error)throw error
      const f=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps)})
      enc.encode(f,{keyFrame:i%60===0})
      f.close()
      submitted++
      if(i%90===0)await pending
    }

    for(let i=0;i<fps*(wonder?160:maze?85:120);i++){
      trialDemo.draw(i/fps)
      const state=trialDemo.status()
      if(state.round===3)break
      if(state.voided)throw Error('Interrupted roll')
      if(state.course!==paths.at(-1))paths.push(state.course)
      speeds.push(state.speed)
      await submit(i)
    }
    await enc.flush()
    enc.close()
    flush()
    await pending
    if(error)throw error
    return {paths,speeds,submitted,encoded:seen.size,audio:trialDemo.audio,renderer}
  },{maze,wonder})
  stream.end()
  await once(stream,'finish')
  assert.deepEqual(perf.paths,wonder?['wonder']:maze?['maze']:['willow','maple'])
  assert.equal(perf.encoded,perf.submitted)
  // Offline mix uses the same contact waveforms and motion envelope. The
  // rolling bed is seeded for repeatable video exports.
  const wave=new Float32Array(perf.submitted*RATE/30)
  const rand=dice(seed)
  let level=0,filtered=0,cluster=0,last=-1
  for(let i=0;i<wave.length;i++){
    level+=(Math.min(1,perf.speeds[Math.floor(i*30/RATE)]/10)-level)/(.16*RATE)
    const alpha=1-Math.exp(-2*Math.PI*(210+level*230)/RATE)
    filtered+=alpha*(rand()*2-1-filtered)
    wave[i]=filtered*.052*level
  }
  for(const {t,id,kind,dv} of perf.audio){
    const sound=samplesFor(kind,id,dv),offset=Math.round(t*RATE)
    cluster*=Math.exp(-(t-last)/.048)
    const gain=.52/(1+.6*cluster)
    last=t
    cluster++
    for(let j=0;j<sound.length&&offset+j<wave.length;j++)wave[offset+j]+=sound[j]*gain
  }
  let peak=0
  for(let i=0;i<wave.length;i++){
    wave[i]=.14*Math.tanh(wave[i]/.14)
    peak=Math.max(peak,Math.abs(wave[i]))
  }
  assert.ok(peak>.005&&peak<.14)
  await writeFile(base+'.f32',wave)
  execFileSync('ffmpeg',['-v','error','-y','-r','30','-i',base+'.h264','-f','f32le','-ar','48000','-ac','1','-i',base+'.f32','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',base+'.mp4'])
  const frames=Number(execFileSync('ffprobe',['-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=nb_read_frames','-of','default=nw=1:nk=1',base+'.mp4']))
  assert.equal(frames,perf.submitted)
  console.log({frames,duration:frames/30,paths:perf.paths,peak,contacts:perf.audio.length})
}finally{stream.end();await browser.close()}
