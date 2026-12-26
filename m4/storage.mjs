import {chromium} from 'playwright'
import {KEY} from '../m2/season.js'
import {TOUR_KEY} from './tour.js'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const base=process.argv[2]??'http://127.0.0.1:5179/captures/tour/'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const old=JSON.parse(await readFile('m3/results/season.json','utf8'))
  const league={heat:13,champion:old.records[11].champion,
    history:old.records.slice(-10).reverse().map(r=>({heat:r.number,round:r.number,season:1,winner:r.places[0].id,time:r.places[0].finish})),
    scores:Array.from({length:8},(_,id)=>({id,wins:0,points:0,best:Math.min(...old.records.map(r=>r.places.find(p=>p.id===id).finish))}))}
  const saved=JSON.stringify({base:1,version:'foundry-2.0',league,bests:{},log:old.records})
  await page.goto(base+'?highlights')
  await page.waitForSelector('body[data-ready="empty"]')
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[KEY,saved])
  await page.addInitScript(()=>{
    const connect=AudioNode.prototype.connect
    window.meter={count:0,peak:0}
    AudioNode.prototype.connect=function(dest,...args){
      if(this instanceof AudioBufferSourceNode)meter.count++
      if(dest===this.context.destination){
        const analyzer=this.context.createAnalyser()
        connect.call(this,analyzer)
        const data=new Float32Array(analyzer.fftSize)
        setInterval(()=>{
          analyzer.getFloatTimeDomainData(data)
          for(const v of data)meter.peak=Math.max(meter.peak,Math.abs(v))
        },24)
      }
      return connect.call(this,dest,...args)
    }
  })
  await page.goto(base)
  const sound=page.locator('#sound')
  await sound.waitFor({state:'visible'})
  assert.equal(await page.evaluate(()=>meter.count),0)
  await sound.tap()
  await page.waitForSelector('#sound[aria-pressed="true"]')
  await page.waitForFunction(()=>meter.count>8&&meter.peak>0)
  await page.locator('canvas').tap()
  await page.waitForSelector('#sound[aria-pressed="false"]')
  const level=await page.evaluate(()=>meter)
  assert.ok(level.peak<1&&level.peak>.01)
  await page.waitForTimeout(1100)
  assert.equal(await page.evaluate(()=>meter.count),level.count)
  console.log('Tap enabled sound, canvas muted it. Signal before mute',level)
  await page.screenshot({path:'captures/m41-phone.jpg'})
  await page.waitForFunction(k=>localStorage.getItem(k)!==null,TOUR_KEY,{timeout:80000})
  const get=k=>page.evaluate(k=>localStorage.getItem(k),k)
  const current=await get(TOUR_KEY)
  const data=JSON.parse(current)
  assert.equal(data.league.heat,14)
  assert.equal(data.log.at(-1).version,'crystal-4.1')
  assert.equal(data.log.at(-1).points,39)
  assert.deepEqual(data.bests['foundry-2.0'],league.scores.map(r=>r.best))
  assert.equal(await get(KEY),saved)
  await page.goto(base+'?highlights')
  await page.waitForSelector('body[data-ready="true"]')
  const image=()=>page.locator('canvas').evaluate(c=>c.toDataURL('image/jpeg',.5))
  const first=await image()
  await page.waitForTimeout(1200)
  assert.notEqual(await image(),first)
  assert.equal(await get(TOUR_KEY),current)
  assert.deepEqual(errors,[])
  console.log('Verified a migrated season, legacy bests, separate Crystal result and read-only highlight playback.')
}finally{await browser.close()}
