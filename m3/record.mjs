import {milestone,results} from '../m4/version.mjs'
// Export a deterministic, offline 30 fps season from the same WebGL viewer.
import assert from 'node:assert/strict'
import {samplesFor} from '../m4/impact.js'
import {impact,RATE} from '../sound.js'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createWriteStream} from 'node:fs'
import {once} from 'node:events'
import {execFileSync} from 'node:child_process'
const tour=process.argv.includes('--tour')
const build=tour?milestone:'M3'
const cases=process.argv.includes('--replays')?JSON.parse(await readFile('m3/results/cases.json','utf8')):null
const base=cases?'captures/M3-replays':'captures/The-Foundry-'+build
const seed=tour?30:33
const buildHash=createHash('sha256').update(await readFile('captures/Foundry-'+build+'.html')).digest('hex')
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
  await page.goto(pathToFileURL('captures/Foundry-'+build+'.html').href+'?manual&seed='+seed)
  await page.waitForSelector('body[data-ready]')
  const perf=await page.evaluate(async cases=>{
    const audit=[]
    let lastFinish=0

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
    async function submit(i){
      while(enc.encodeQueueSize>2&&!error)await sleep(3)
      if(error)throw error
      const f=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps)})
      enc.encode(f,{keyFrame:i%60===0})
      f.close()
      submitted++
      if(i%90===0)await pending
    }
    if(cases){
      for(const row of cases){
        trialDemo.restart(row.base)
        trialDemo.draw(row.end+.3)
        const r=trialDemo.records[0],events=trialDemo.audio.length
        const crossed=r.crossings.filter(e=>e.type==='finish').sort((a,b)=>a.t-b.t)
        if(crossed.length!==8||!r.replayStart||r.gap>=.1)throw Error('Invalid close heat')
        const scored=r.places.slice(0,2).map(p=>p.id)
        if(scored[0]!==row.first||scored[1]!==row.second||Math.abs(r.gap-row.gap)>1e-9)throw Error('Seed mismatch')
        if(crossed.some((e,i)=>e.id!==r.places[i].id))throw Error('Sensor mismatch')
        const start=submitted
        for(let i=0;i<162;i++){
          trialDemo.draw(r.replayStart+(i+.5)/fps)
          const state=trialDemo.status()
          if(state.angle!=='photo'||state.replay[0]!==scored[0]||state.replay[1]!==scored[1]||
             state.gap!==r.gap||state.points!==39||trialDemo.records.length!==1||trialDemo.audio.length!==events)
             throw Error('Replay mismatch '+row.base+' frame '+i)
          await submit(submitted)
        }
        trialDemo.draw(r.replayStart+5.45)
        if(trialDemo.status().angle==='photo'||trialDemo.records.length!==1||trialDemo.status().points!==39)throw Error('Bad replay exit')
        audit.push({base:row.base,id:r.id,scored,gap:r.gap,start,frames:submitted-start,points:39})
        console.log('Verified replay',audit.length,'of',cases.length)
      }
    }else{
      let completed=0
      for(let i=0;i<fps*12*80;i++){
        trialDemo.draw(i/fps)
        while(lastFinish<trialDemo.audio.length){
          const e=trialDemo.audio[lastFinish++]
          if(e.kind!=='finish')continue
          const p=trialDemo.positions().find(p=>p.id===e.id)
          const {angle,round}=trialDemo.status()
          if(angle!=='finish'||p.x<.06||p.x>.94||p.y<.16||p.y>.756)throw Error('Obscured finish '+JSON.stringify({i,p,round,angle}))
          audit.push({frame:i,round,id:e.id,x:p.x,y:p.y,t:e.t})
        }
        await submit(i)
        if(completed!==trialDemo.records.length){
          completed=trialDemo.records.length
          console.log('Heat',completed,'at frame',i)
        }
        if(completed>=12&&trialDemo.status().reset>=11.65)break
      }
    }
    await enc.flush();enc.close();flush();await pending
    if(error)throw error
    return {audit,cuts:trialDemo.cuts,renderer,settings:cfg,submitted,encoded:seen.size,wallMs:performance.now()-start,records:trialDemo.records,audio:trialDemo.audio}
  },cases)
  stream.end()
  await once(stream,'finish')
  const {audio,...report}=perf
  report.buildHash=buildHash
  report.seed=seed
  report.browser=browser.version()
  report.duration=report.submitted/30
  assert.equal(report.submitted,report.encoded)
  if(cases){
    assert.equal(report.audit.length,20)
    assert.equal(new Set(report.audit.map(r=>r.id)).size,20)
    assert.equal(report.encoded,3240)
    delete report.seed
    delete report.records
    delete report.cuts
    execFileSync('ffmpeg',['-v','error','-y','-r','30','-i',base+'.h264','-c:v','copy','-movflags','+faststart',base+'.mp4'])
  }else{
    assert.equal(report.audit.length,96)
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
    for(const {kind,id,t,dv} of audio){
      const key=kind+id
      if(!taps.has(key))taps.set(key,tour?samplesFor(kind,id):impact(kind,id,.74))
      const sound=tour&&dv!=null?samplesFor(kind,id,dv):taps.get(key),offset=Math.round(t*RATE)
      for(let i=0;i<sound.length&&offset+i<wave.length;i++)wave[offset+i]+=sound[i]
    }
    if(tour)for(let i=0;i<wave.length;i++)wave[i]=.88*Math.tanh(wave[i]*2048/1800)
    await writeFile(base+'.f32',wave)
    execFileSync('ffmpeg',['-v','error','-y','-r','30','-i',base+'.h264','-f','f32le','-ar','48000','-ac','1','-i',base+'.f32','-c:v','copy','-c:a','aac','-movflags','+faststart',base+'.mp4'])
    const clips=[]
    for(const r of report.records){
      if(r.replayStart===null&&r.champion===null)continue
      const path='captures/'+build+'-'+(r.champion===null?'photo':'champion')+'-'+r.number+'.mp4'
      const start=Math.max(r.start,r.start+2.7+r.places[0].finish-2.5)
      const end=r.end+(r.replayStart===null?0:5.4)+(r.champion===null?1.5:5)
      execFileSync('ffmpeg',['-v','error','-y','-ss',String(start),'-i',base+'.mp4','-t',String(end-start),'-c:v','libx264','-preset','veryfast','-crf','18','-c:a','aac','-movflags','+faststart',path])
      clips.push({path,start,end,heat:r.number})
    }
    report.clips=clips
  }
  report.decoded=Number(execFileSync('ffprobe',['-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=nb_read_frames','-of','default=nw=1:nk=1',base+'.mp4'],{encoding:'utf8'}).trim())
  assert.equal(report.decoded,report.submitted)
  await writeFile(cases?'m3/results/replays.json':tour?results+'season.json':'m3/results/season.json',JSON.stringify(report,null,2)+'\n')
  console.log('Frames',report.decoded,'duration',report.duration,cases?'replay reel':'champion '+report.records.at(-1).champion)
}finally{stream.end();await browser.close()}
