// All checks run in a fresh browser profile. Synthetic taps never count as viewer results.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const base=process.argv[2]??'http://127.0.0.1:5179/captures/course/'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.goto(base+'follow.html')
  const action=page.locator('button')
  await page.waitForSelector('button:enabled')
  for(let test=0;test<5;test++){
    const pos=await page.evaluate(()=>{
      const f=document.querySelector('iframe')
      const bounds=f.getBoundingClientRect(), r=document.querySelector('#ring').getBoundingClientRect()
      const ball=f.contentWindow.trialDemo.positions().find(v=>Math.abs(v.x*bounds.width+bounds.left-r.x-r.width/2)<1 && Math.abs(v.y*bounds.height+bounds.top-r.y-r.height/2)<1)
      return ball.id
    })
    if(test===0)await page.screenshot({path:'captures/m2-follow-ready.jpg'})
    await action.tap()
    await page.waitForSelector('.pick')
    const point=await page.evaluate(({pos,wrong})=>{
      const f=document.querySelector('iframe')
      const r=f.getBoundingClientRect()
      const p=f.contentWindow.trialDemo.positions().find(v=>v.id===(wrong?(pos+1)%8:pos))
      return [p.x*r.width+r.left,p.y*r.height+r.top]
    },{pos,wrong:test===0})
    await page.touchscreen.tap(...point)
    await page.waitForSelector('button:visible')
    assert.match(await page.locator('p').innerText(),new RegExp(test+' of '+(test+1)+' correct'))
    if(test!==4)await action.tap()
  }
  console.log('Synthetic taps checked, including wrong response, hit detection and group total.')
  await page.goto(base)
  await page.waitForSelector('body[data-ready]')
  const image=()=>page.locator('canvas').evaluate(c=>c.toDataURL('image/jpeg',.5))
  const a=await image()
  await page.waitForTimeout(500)
  assert.ok(await image()!==a)
  const box=await page.locator('canvas').boundingBox()
  assert.ok(Math.abs(box.width/box.height-9/16)<.001)
  await page.locator('canvas').tap({position:{x:30,y:60}})
  // Keep the camera fixed. This patch contains the right flywheel and its
  // linkage, clear of the HUD, track and racers. A held timestamp must be stable.
  await page.goto(base+'?manual&hud=0')
  await page.waitForSelector('body[data-ready]')
  const motion=await page.evaluate(()=>{
    const canvas=document.querySelector('canvas')
    const sample=t=>{
      trialDemo.draw(t)
      if(trialDemo.status().angle!=='race')throw Error('Unexpected angle')
      return canvas.getContext('2d').getImageData(.67*canvas.width,.5*canvas.height,.14*canvas.width,.08*canvas.height).data
    }
    const a=sample(9),b=sample(9),c=sample(9.42)
    const changed=v=>v.reduce((n,value,i)=>n+(Math.abs(value-a[i])>15?1:0),0)/a.length
    return [changed(b),changed(c)]
  })
  assert.equal(motion[0],0)
  assert.ok(motion[1]>.05,'Right flywheel is stationary')
  console.log('Flywheel pixel check',motion)
  await page.setViewportSize({width:1080,height:1920})
  await page.goto(base+'?shot=macro&quality=rich&manual')
  await page.waitForSelector('body[data-ready]')
  const results=await page.evaluate(()=>{
    const el=document.querySelector('canvas')
    for(const t of [1,4,6.1,8.35,11,15.9,19,21,23,25,27,29])trialDemo.draw(t)
    const events=trialDemo.records[0].crossings
    return [el.width,el.height,trialDemo.rich,events.filter(e=>e.type==='finish').length,events.filter(e=>e.type==='landing').length]
  })
  assert.deepEqual(results,[1080,1920,true,8,8])
  assert.deepEqual(errors,[])
  console.log('Verified',base,'phone-sized viewport, 1080p macro render, eight finishes and landings.')
}finally{await browser.close()}
