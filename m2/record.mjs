// Export a deterministic, offline 30 fps season from the same WebGL viewer.
import assert from 'node:assert/strict'
import {impact,RATE} from '../sound.js'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createWriteStream} from 'node:fs'
import {once} from 'node:events'
import {execFileSync} from 'node:child_process'
const base='captures/The-Foundry-M2'
const seed=1
const buildHash=createHash('sha256').update(await readFile('captures/Foundry-M2.html')).digest('hex')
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
  await page.goto(pathToFileURL('captures/Foundry-M2.html').href+'?manual&seed='+seed)
  await page.waitForSelector('body[data-ready]')
  const perf=await page.evaluate(async ()=>{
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
    const start=performance.now()
    let completed=0
    for(let i=0;i<fps*12*80;i++){
      while(enc.encodeQueueSize>2&&!error)await sleep(3)
      if(error)throw error
      trialDemo.draw(i/fps)
      const f=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps)})
      enc.encode(f,{keyFrame:i%60===0})
      f.close()
      submitted++
      if(i%90===0)await pending
      if(completed!==trialDemo.records.length){
        completed=trialDemo.records.length
        console.log('Heat',completed,'at frame',i)
      }
      if(completed>=12&&trialDemo.status().reset>=11.65)break
    }
    await enc.flush();enc.close();flush();await pending
    if(error)throw error
    return {renderer,settings:cfg,submitted,encoded:seen.size,wallMs:performance.now()-start,records:trialDemo.records,audio:trialDemo.audio}
  })
  stream.end()
  await once(stream,'finish')
  const {audio,...report}=perf
  report.buildHash=buildHash
  report.seed=seed
  report.browser=browser.version()
  report.duration=report.submitted/30
  assert.equal(report.submitted,report.encoded)
  assert.equal(report.records.length,12)
  assert.equal(new Set(report.records.map(r=>r.id)).size,12)
  for(const [index,r] of report.records.entries()){
    assert.equal(r.number,index+1)
    assert.equal(r.status,'scored')
    assert.equal(new Set(r.places.map(p=>p.id)).size,8)
    assert.equal(r.crossings.filter(e=>e.type==='bumper').length,8)
    assert.equal(r.points,39*(index+1))
    assert.equal(r.champion!==null,index===11)
  }
  const wave=new Float32Array(Math.ceil(RATE*report.duration))
  const taps=new Map()
  for(const {kind,id,t} of audio){
    const key=kind+id
    if(!taps.has(key))taps.set(key,impact(kind,id,.74))
    const sound=taps.get(key),offset=Math.round(t*RATE)
    for(let i=0;i<sound.length&&offset+i<wave.length;i++)wave[offset+i]+=sound[i]
  }
  await writeFile(base+'.f32',wave)
  execFileSync('ffmpeg',['-v','error','-y','-r','30','-i',base+'.h264','-f','f32le','-ar','48000','-ac','1','-i',base+'.f32','-c:v','copy','-c:a','aac','-movflags','+faststart',base+'.mp4'])
  report.decoded=Number(execFileSync('ffprobe',['-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=nb_read_frames','-of','default=nw=1:nk=1',base+'.mp4'],{encoding:'utf8'}).trim())
  assert.equal(report.decoded,report.submitted)
  await writeFile('m2/results/season.json',JSON.stringify(report,null,2)+'\n')
  console.log('Frames',report.decoded,'duration',report.duration,'champion',report.records.at(-1).champion)
}finally{stream.end();await browser.close()}
