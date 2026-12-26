import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']})
try{
 const page=await browser.newPage({viewport:{width:540,height:960}})
 page.on('pageerror',e=>console.log(e.message.slice(0,200)))
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,250))})
 await page.goto(pathToFileURL('captures/Foundry-M2.html').href+'?manual')
 await page.waitForSelector('body[data-ready]',{timeout:10000})
 for (const t of [0,3,5,7.5,9,12.5,15,17,19,21,23,24,25,26,27,28,29,30,31,32,33,34,35]){
   const [img,st,pos]=await page.evaluate(t=>{
      trialDemo.draw(t)
      return [document.querySelector('canvas').toDataURL('image/jpeg',.91),trialDemo.status(),trialDemo.positions()]
   },t)
   console.log(t,st.angle,st.reset.toFixed(1),...[7.5,12.5].includes(t)?pos.map(p=>[p.x.toFixed(2),p.y.toFixed(2)]):[])
   await writeFile('captures/m2-view-'+t+'.jpg',Buffer.from(img.split(',')[1],'base64'))
 }
}finally{await browser.close()}
