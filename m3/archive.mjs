// Exercise the unmodified live clock using an isolated browser profile.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {KEY} from '../m2/season.js'
import {VERSION} from '../m2/motion.js'
const base=process.argv[2]??'http://127.0.0.1:5179/captures/broadcast/'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(base+'?highlights')
  await page.waitForSelector('body[data-ready="empty"]')
  await page.evaluate(([key,version])=>localStorage.setItem(key,JSON.stringify({base:33,version})),[KEY,VERSION])
  await page.goto(base)
  await page.waitForSelector('body[data-ready="true"]')
  await page.locator('canvas').tap({position:{x:50,y:70}})
  await page.waitForFunction(()=>localStorage.getItem('marble-civilization:highlights:v1')!==null,null,{timeout:65000})
  const saved=()=>page.evaluate(key=>localStorage.getItem(key),KEY)
  const before=await saved()
  assert.equal(JSON.parse(before).log[0].points,39)
  await page.goto(base+'?highlights')
  await page.waitForSelector('body[data-ready="true"]')
  const image=()=>page.locator('canvas').evaluate(c=>c.toDataURL('image/jpeg',.5))
  const first=await image()
  await page.waitForTimeout(1100)
  assert.notEqual(first,await image())
  assert.equal(await saved(),before)
  assert.deepEqual(errors,[])
  console.log('Real-time heat captured and replayed from local storage, points unchanged.')
}finally{await browser.close()}
