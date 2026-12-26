import {milestone} from '../m4/version.mjs'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=metal']})
try{
 const page=await browser.newPage({viewport:{width:540,height:960}})
 page.on('pageerror',e=>console.log(e.message.slice(0,200)))
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,250))})
 for(const course of ['crystal','observatory','foundry']){
 await page.goto(pathToFileURL('captures/Foundry-'+milestone+'.html').href+'?manual&seed=33&course='+course)
 await page.waitForSelector('body[data-ready]',{timeout:10000})
 for (const t of [0,3,5,6.75,8,11,14,17,20,23,26,29,32,35,37,39,41]){
   const [img,st,pos]=await page.evaluate(t=>{
      trialDemo.draw(t)
      return [document.querySelector('canvas').toDataURL('image/jpeg',.91),trialDemo.status(),trialDemo.positions()]
   },t)
   console.log(t,st.angle,st.reset.toFixed(1),...[7.5,12.5].includes(t)?pos.map(p=>[p.x.toFixed(2),p.y.toFixed(2)]):[])
   await writeFile('captures/m4-'+course+'-'+t+'.jpg',Buffer.from(img.split(',')[1],'base64'))
 }
 }
}finally{await browser.close()}
