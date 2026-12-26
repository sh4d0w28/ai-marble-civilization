import {milestone,results} from '../m4/version.mjs'
// Inspect decoded AAC against the raw samples scheduled by the browser.
// Compare each winner's finish cue across a +/- 40 ms lag window.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {RATE} from '../sound.js'
import {RACERS} from '../league.js'
const tour=process.argv.includes('--tour')
const dest=tour?results:'m3/results/'
const base='captures/The-Foundry-'+(tour?milestone:'M3')
const report=JSON.parse(readFileSync(dest+'season.json','utf8'))
const raw=readFileSync(base+'.f32')
const wav=execFileSync('ffmpeg',['-v','error','-i',base+'.mp4','-vn','-ar','48000','-ac','1','-f','f32le','-'],{maxBuffer:raw.length+65536})
const samples=b=>new Float32Array(b.buffer,b.byteOffset,b.length/4)
const a=samples(raw),b=samples(wav)
const tests=[]
let maxFrameDelay=0
const scores=RACERS.map(r=>({id:r.id,name:r.name,points:0,wins:0,best:Infinity}))
for(const r of report.records){
  const events=report.audit.filter(e=>e.round===r.number)
  assert.equal(events.length,8)
  for(const [i,p] of r.places.entries()){
    const e=events.find(e=>e.id===p.id)
    assert.ok(Math.abs(e.t-(r.start+2.7+p.finish))<1e-9)
    const delay=e.frame/30-e.t
    assert.ok(delay>=-1e-9&&delay<1/30+1/120)
    maxFrameDelay=Math.max(delay,maxFrameDelay)
    const score=scores[p.id]
    score.points+=[10,8,6,5,4,3,2,1][i]
    if(!i)score.wins++
    score.best=Math.min(score.best,p.finish)
  }
  const mid=Math.round((r.start+2.7+r.places[0].finish)*RATE)
  let correlation=-1,lag
  for(let offset=-1920;offset<=1920;offset++){
    let xx=0,yy=0,xy=0
    for(let i=mid-120;i<mid+2400;i++){
      const x=a[i],y=b[i+offset]
      xx+=x*x;yy+=y*y;xy+=x*y
    }
    const c=xy/Math.sqrt(xx*yy)
    if(c>correlation){lag=offset;correlation=c}
  }
  assert.ok(Math.abs(lag)<=48&&correlation>.9,'Audio mismatch in heat '+r.number)
  tests.push({heat:r.number,lagSamples:lag,correlation})
}
scores.sort((x,y)=>y.points-x.points||y.wins-x.wins||x.best-y.best||x.id-y.id)
assert.equal(scores[0].id,report.records.at(-1).champion)
assert.equal(scores.reduce((n,s)=>n+s.points,0),468)
const summary={buildHash:report.buildHash,tests,scores,maxFrameDelay,decoded:report.decoded}
writeFileSync(dest+'sync.json',JSON.stringify(summary,null,2)+'\n')
console.log('First and final audio checks',tests[0],tests.at(-1),'maximum event-to-frame delay',maxFrameDelay,'champion',scores[0])
