// All checks run in a fresh browser profile. Synthetic taps never count as viewer results.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const tour=process.argv.includes('--tour')
const base=process.argv.find(a=>a.startsWith('https://')||a.startsWith('http://'))??'http://127.0.0.1:5179/captures/'+(tour?'tour':'broadcast')+'/'
const course=tour?'&course=foundry':''
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.goto(base+'follow.html')
  const action=page.locator('section > button')
  await page.waitForSelector('button:enabled')
  for(let test=0;test<5;test++){
    const pos=await page.evaluate(()=>{
      const f=document.querySelector('iframe')
      const bounds=f.getBoundingClientRect(), r=document.querySelector('#ring').getBoundingClientRect()
      const ball=f.contentWindow.trialDemo.positions().find(v=>Math.abs(v.x*bounds.width+bounds.left-r.x-r.width/2)<1 && Math.abs(v.y*bounds.height+bounds.top-r.y-r.height/2)<1)
      return ball.id
    })
    if(test===0)await page.screenshot({path:'captures/m3-follow-ready.jpg'})
    await action.tap()
    await page.waitForSelector('.pick')
    const point=await page.evaluate(({pos,wrong})=>{
      const f=document.querySelector('iframe')
      const r=f.getBoundingClientRect()
      const p=f.contentWindow.trialDemo.positions().find(v=>v.id===(wrong?(pos+1)%8:pos))
      return [p.x*r.width+r.left,p.y*r.height+r.top]
    },{pos,wrong:test===0})
    await page.touchscreen.tap(...point)
    await page.waitForSelector('section > button:visible')
    assert.match(await page.locator('p').innerText(),new RegExp(test+' of '+(test+1)+' correct'))
    if(test!==4)await action.tap()
  }
  console.log('Synthetic taps checked, including wrong response, hit detection and group total.')
  await page.goto(base+'follow.html?leader')
  await page.waitForSelector('button:enabled')
  for(let i=0;i<5;i++){
    await action.tap()
    await page.waitForSelector('#answers button:visible')
    const expected=await page.evaluate(()=>document.querySelector('iframe').contentWindow.trialDemo.status().answer)
    await page.locator('#answers button').nth(i===0?(expected+1)%8:expected).tap()
    assert.match(await page.locator('p').innerText(),new RegExp(i+' of '+(i+1)+' correct'))
    if(i<4)await action.tap()
  }
  console.log('Muted five-second test checked with synthetic choices only')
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
  await page.goto(base+'?manual&hud=0&shot=wide'+course)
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
  await page.goto(base+'?shot=macro&quality=rich&manual'+course)
  await page.waitForSelector('body[data-ready]')
  const results=await page.evaluate(()=>{
    const el=document.querySelector('canvas')
    for(const t of [1,4,6.1,8.35,11,15.9,19,21,23,25,27,29,31,32])trialDemo.draw(t)
    const events=trialDemo.records[0].crossings
    return [el.width,el.height,trialDemo.rich,events.filter(e=>e.type==='finish').length,events.filter(e=>e.type==='landing').length]
  })
  assert.deepEqual(results,[1080,1920,true,8,8])
  await page.goto(base+'?demo')
  await page.waitForSelector('body[data-ready]')
  await page.locator('canvas').tap({position:{x:50,y:70}})
  assert.equal(await page.evaluate(()=>localStorage.getItem('marble-civilization:foundry:v2')),null)
  if(tour){
    await page.goto(base+'?manual&seed=30')
    await page.waitForSelector('body[data-ready]')
    const tests=await page.evaluate(()=>{
      const seen=[],replays=[]
      for(let time=0;time<1900&&trialDemo.records.length<36;time+=2){
        trialDemo.draw(time)
        const st=trialDemo.status()
        if(st.visible!==1||st.stages>3)throw Error('Wrong active scene count')
        if(st.heat!==seen.at(-1)?.heat)seen.push({heat:st.heat,course:st.course,version:st.version})
        if(st.angle==='photo')replays.push(st.course)
      }
      return {seen,replays,records:trialDemo.records.map(r=>[r.id,r.version,r.status])}
    })
    assert.equal(tests.seen.length,36)
    for(const [i,s] of tests.seen.entries()){
      assert.equal(s.course,['crystal','observatory','foundry'][i%3])
      assert.deepEqual(tests.records[i],[s.heat,s.version,'scored'])
    }
    assert.ok(tests.replays.includes('crystal'))
    console.log('36 browser heats in sequence, exactly one active stage per sample.')
    for(const [name,seed] of [['crystal',30],['observatory',14]]){
      await page.goto(base+'?manual&course='+name+'&seed='+seed)
      await page.waitForSelector('body[data-ready]')
      const info=await page.evaluate(()=>{
        for(let t=0;t<60&&!trialDemo.records.length;t++)trialDemo.draw(t)
        const r=trialDemo.records[0],n=trialDemo.audio.length
        trialDemo.draw(r.replayStart+3.2)
        const st=trialDemo.status()
        return [st.course,st.angle,st.replay[0]===r.places[0].id,st.points,trialDemo.audio.length-n,trialDemo.records.length]
      })
      assert.deepEqual(info,[name,'photo',true,39,0,1])
      await page.screenshot({path:'captures/m4-photo-'+name+'.jpg'})
    }
    assert.deepEqual(errors,[])
    console.log('Verified both new replay views and the Foundry flywheel at',base)
  }else{
  await page.goto(base+'?manual&seed=33')
  await page.waitForSelector('body[data-ready]')
  const replay=await page.evaluate(()=>{
    trialDemo.draw(24)
    const before=trialDemo.status()
    const count=trialDemo.audio.length
    trialDemo.draw(27)
    const after=trialDemo.status()
    return [before.angle,before.replay,after.replay,before.points,after.points,trialDemo.records.length,trialDemo.audio.length-count]
  })
  assert.deepEqual(replay,['photo',[1,7],[1,7],39,39,1,0])
  await page.screenshot({path:'captures/m3-photo.jpg'})
  assert.deepEqual(errors,[])
  console.log('Verified',base,'phone-sized viewport, 1080p macro render, eight finishes and landings.')
  }
}finally{await browser.close()}
