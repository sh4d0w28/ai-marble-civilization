import {verifyResume,ResumeError,acceptResult} from './resume.mjs'
import {measure} from './media.mjs'
import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFileSync,writeFileSync,appendFileSync,existsSync,mkdirSync,statSync,statfsSync,renameSync,readdirSync,unlinkSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {setTimeout as sleep} from 'node:timers/promises'
import {attach,startRecorder,stopRecorder,heartbeat} from './recorder.js'

const id=process.argv[2],seconds=Number(process.argv[3]||120),drill=process.argv.includes('--drill')
if(!/^M\d+(?:\.\d+)?-\d{8}T\d{6}Z$/.test(id)||!(seconds>0&&seconds<=86400))throw Error('Expected release ID and duration in seconds up to 86400')
const root='deployment/'+id,port=5196,origin='http://127.0.0.1:'+port
const light=process.argv.includes('--light-drill')
if(light&&!drill)throw Error('Lightweight view is only for --drill')
const dir='captures/host-'+(light?'light-'+Date.now():drill?'drill':'local')+'/'
mkdirSync(dir,{recursive:true})
execFileSync('shasum',['-a','256','-c','../site.sha256'],{cwd:root+'/site'})
const assets=new Set(readFileSync(root+'/site.sha256','utf8').trim().split('\n').map(s=>s.split('  ')[1]))
const fixture=light?await (await import('./drill-view.mjs')).drillViewer():null
const state={id,light,standby:true,restarts:0,recoveries:[],clips:0}
const server=createServer((req,res)=>{
 const url=new URL(req.url,origin)
 const name=url.pathname.slice(1)||'index.html'
 res.setHeader('Cache-Control','no-store')
 if(req.headers.host!=='127.0.0.1:'+port||req.method!=='GET'){res.writeHead(403).end();return}
 if(name==='status'){
   res.setHeader('Content-Type','application/json');res.end(JSON.stringify(state));return
 }
 if(name==='monitor'||name==='standby'){
   res.setHeader('Content-Type','text/html')
   res.end(readFileSync('operations/'+name+'.html'));return
 }
 if(!assets.has(name)){res.writeHead(404).end();return}
 res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html')
 res.end(light&&name.startsWith('assets/evolving-')?fixture:readFileSync(root+'/site/'+name))
})
await new Promise((done,fail)=>server.once('error',fail).listen(port,'127.0.0.1',done))
console.log(origin+'/monitor')
const log=(event,detail={})=>{
 const file=dir+'events.jsonl'
 if(existsSync(file)&&statSync(file).size>32e6)renameSync(file,file+'.previous')
 appendFileSync(file,JSON.stringify({date:new Date(),event,...detail})+'\n')
}
function trim(){
 const fs=statfsSync(dir)
 state.freeGB=fs.bavail*fs.bsize/1e9
 const clips=readdirSync(dir).filter(name=>/^game-\d+\.webm$/.test(name)).sort()
 let total=clips.reduce((s,name)=>s+statSync(dir+name).size,0)
 // Only remove recordings owned by this ring. Reserve space for the next minute.
 while(total>1.9e9&&clips.length){
   const path=dir+clips.shift()
   total-=statSync(path).size;unlinkSync(path)
 }
 state.storedMB=Math.round(total/1e6)
 if(state.freeGB<1)throw Error('Less than one gigabyte free')
}
let stop=false,browser,page,clip,lastWrite,segment,down,lastTime,stalled,session=0
const save=dir+'progress.json'
let checkpoint,fatal
function commitHeat(s){
 if(!acceptResult(checkpoint,s))return
 const data=JSON.stringify(s)
 writeFileSync(save+'.tmp',data,{flush:true});renameSync(save+'.tmp',save)
 checkpoint=s
 state.last=s.last
 log('heat',{seed:s.seed,next:s.number,result:s.last})
}
async function rotate(){
 trim()
 clip=dir+'game-'+Date.now()+'.webm'
 segment=lastWrite=Date.now()
 await page.evaluate(startRecorder)
}
async function launch(){
 const generation=++session
 let verified=false
 const executablePath=process.env.CHROME|| (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
 browser=await chromium.launch({...(executablePath?{executablePath}:{channel:'chrome'}),timeout:15000,
   args:[...(light?['--disable-gpu']:['--enable-gpu']),...(process.platform==='darwin'?['--use-angle=metal']:[]),'--autoplay-policy=no-user-gesture-required']})
 page=await browser.newPage({viewport:{width:405,height:720}})
 page.setDefaultTimeout(12000)
 await page.exposeFunction('commitHeat',s=>{if(verified&&session===generation&&!fatal){
   try{commitHeat(s)}catch(e){fatal=e}
 }})
 await page.exposeFunction('writeChunk',s=>{
   if(session!==generation)return
   appendFileSync(clip,Buffer.from(s,'base64'));lastWrite=Date.now()
 })
 const data=existsSync(save)?readFileSync(save,'utf8'):null
 let saved
 if(data!==null){
   try{saved=JSON.parse(data)}catch{throw new ResumeError('Unreadable checkpoint')}
   if(!Array.isArray(saved?.kinds))throw new ResumeError('Invalid checkpoint')
   state.last=saved.last
 }
 checkpoint=saved
 page.on('pageerror',e=>log('browser-error',{reason:e.message.slice(0,160)}))
 await page.addInitScript(attach,data)
 await page.goto(origin+'/?wood=evolving&quality=mobile&hud=0&updates=0'+(light?'&seed=6&persist':''))
 await page.waitForSelector('body[data-ready=true]')
 const resumed=await timeout(page.evaluate(()=>window.evolving.status()))
 verifyResume(resumed,saved,id)
 verified=true
 log('ready',{release:id,seed:resumed.seed,number:resumed.number,revision:resumed.revision,attempt:resumed.attempt})
 await page.evaluate(()=>document.querySelector('canvas').click())
 await page.waitForFunction(()=>window.feedAudio)
 await rotate()
 lastTime=-1;stalled=0
}
async function timeout(promise){
 let timer
 try{return await Promise.race([promise,new Promise((_,fail)=>{timer=setTimeout(()=>fail(Error('Heartbeat timeout')),4000)})])}
 finally{clearTimeout(timer)}
}
async function closeRecorder(){
 try{await timeout(page.evaluate(stopRecorder))}catch{}
 if(clip&&existsSync(clip)){
   try{
     state.output=measure(clip)
     state.clips++
     log('media',state.output)
   }catch{log('incomplete',{file:clip})}
 }
 clip=null
}
const start=Date.now(),end=start+seconds*1000
const schedule=drill?['crash','freeze','encoder'].map((kind,i)=>({kind,at:start+seconds*1000*[.23,.48,.73][i]})):[]
process.once('SIGINT',()=>{stop=true})
process.once('SIGTERM',()=>{stop=true})
try{
 while(!stop&&Date.now()<end){
   try{
     if(!browser)await launch()
     await sleep(1000)
     if(fatal)throw fatal
     if(!down&&schedule.length&&Date.now()>=schedule[0].at){
       const {kind}=schedule.shift()
       down=Date.now();state.standby=true;log('inject',{kind})
       if(kind==='crash')await browser.close()
       if(kind==='freeze')await page.evaluate(()=>{window.requestAnimationFrame=()=>0})
       if(kind==='encoder')await page.evaluate(()=>rec.stop())
     }
     const h=await timeout(page.evaluate(heartbeat))
     if(h.time===lastTime)stalled++;else stalled=0
     lastTime=h.time
     if(h.encoder==='inactive'&&h.audio==='running'&&!stalled){
       down??=Date.now();state.standby=true;state.restarts++
       log('restart',{reason:'Recorder stopped',scope:'encoder'})
       await closeRecorder();await rotate()
       continue
     }
     if(stalled>=3)throw Error('Simulation stalled')
     if(h.audio!=='running')throw Error('Audio context '+h.audio)
     if(h.encoder!=='recording')throw Error('Encoder '+h.encoder)
     if(Date.now()-lastWrite>5000)throw Error('No media chunks for five seconds')
     Object.assign(state,h)
     if(!stalled&&existsSync(clip)&&h.rms>0&&(!down||segment>=down)){
       if(down){
         const ms=Date.now()-down
         state.recoveries.push(ms);log('recovered',{ms,number:h.number})
         down=null
       }
       state.standby=false
     }
     log('sample',h)
     if(Date.now()-segment>=60000){await closeRecorder();await rotate()}
   }catch(e){
     down??=Date.now();state.standby=true;state.restarts++
     log('restart',{reason:e.message.slice(0,160)})
     await closeRecorder()
     await browser?.close().catch(()=>{});browser=null
     if(fatal)throw fatal
     if(e instanceof ResumeError||state.restarts>20||String(e.message).includes('gigabyte'))throw e
     await sleep(500)
   }
 }
}finally{
 await closeRecorder()
 await browser?.close().catch(()=>{});server.close()
 state.elapsed=(Date.now()-start)/1000
 log('stop',state)
 console.log(JSON.stringify(state))
 if(drill&&(state.recoveries.length!==3||state.recoveries.some(t=>t>=60000)))process.exitCode=1
}
