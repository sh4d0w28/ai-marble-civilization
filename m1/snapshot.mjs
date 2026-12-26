import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']})
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:390,height:844}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,800));errors.push(m.text().slice(0,120))}})
  const ready=async url=>{
    await page.goto(url)
    await page.waitForSelector('body[data-ready]',{timeout:12000})
    const size=await page.locator('canvas').evaluate(el=>[el.width,el.height])
    console.log(url,size)
    assert.equal(size[0]/size[1],9/16)
    assert.deepEqual(errors,[])
  }
  const file=pathToFileURL('captures/Foundry.html').href
  await page.context().setOffline(true)
  for(const [shot,frames] of Object.entries({race:[1.2,4,7.8,10.4,13.6],macro:[6.1,8.35],overhead:[7.8]})){
    await ready(file+'?manual&shot='+shot)
    for(const t of frames){
      await page.evaluate(t=>trialDemo.draw(t),t)
      await page.locator('main').screenshot({path:'captures/motion-'+shot+'-'+t+'.jpg',quality:96})
    }
  }
  await page.context().setOffline(false)
  await ready('http://127.0.0.1:5179/captures/viewer/')
  const sample=()=>page.locator('canvas').evaluate(c=>c.toDataURL('image/jpeg',.4).slice(-8000))
  const a=await sample()
  await page.waitForTimeout(500)
  assert.notEqual(await sample(),a)
}finally{await browser.close()}
