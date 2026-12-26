import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']})
try{
 const page=await browser.newPage({viewport:{width:540,height:960}})
 page.on('pageerror',e=>console.log(e.message.slice(0,200)))
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,250))})
 await page.goto(pathToFileURL('captures/Foundry-M3.html').href+'?manual&seed=33')
 await page.waitForSelector('body[data-ready]',{timeout:10000})
 for (const t of [0,4,7,8,9,10,11,12,13,14,15,16,17,18,20,22,23,24,26,26.5,27,28,29,31,33,35]){
   const [img,st,pos]=await page.evaluate(t=>{
      trialDemo.draw(t)
      return [document.querySelector('canvas').toDataURL('image/jpeg',.91),trialDemo.status(),trialDemo.positions()]
   },t)
   console.log(t,st.angle,st.reset.toFixed(1),...[7.5,12.5].includes(t)?pos.map(p=>[p.x.toFixed(2),p.y.toFixed(2)]):[])
   await writeFile('captures/m3-view-'+t+'.jpg',Buffer.from(img.split(',')[1],'base64'))
 }
}finally{await browser.close()}
