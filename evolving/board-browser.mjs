import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu']})
try{
 const page=await browser.newPage()
 await page.route('http://localhost/**',route=>{
   const path=new URL(route.request().url()).pathname
   return path==='/'?route.fulfill({contentType:'text/html',body:readFileSync('evolving/index.html','utf8').replace('./main.js','./evolving/board.js')}):route.fulfill({path:'.'+path})
 })
 await page.goto('http://localhost/')
 await page.evaluate(async()=>{
   const {scoreboard}=await import('/evolving/board.js')
   const board=scoreboard(document.querySelector('main'))
   const racers=[2,4,5,6,0,1,7,3].map((id,i)=>({id,finish:null,index:0,p:{x:8-i,z:0},splits:[.85+i*.31]}))
   const race={balls:racers,places:[],time:.91,layout:{L:1,blocks:[{rows:[{x:0,z:0},{x:9,z:0}]}]}}
   board(race,11,null,0)
   window.results=reset=>{
     race.done=true
     race.places=racers.map((ball,i)=>({id:ball.id,finish:ball.finish=14.02+i*.33}))
     board(race,1200,{standings:racers.map(({id},i)=>({id,points:120-i})),champion:2},reset)
   }
 })
 for(const reset of [null,1,240]){
   if(reset)await page.evaluate(reset=>window.results(reset),reset)
   for(const width of [320,390,540,1080]){
     await page.setViewportSize({width,height:Math.ceil(width*16/9)})
     const overflows=await page.evaluate(()=>[...document.querySelectorAll('.timing *')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>e.tagName+' '+e.textContent.trim().slice(0,40)))
     assert.deepEqual(overflows,[],width+'px '+JSON.stringify(overflows))
     assert.equal(await page.locator('.timing article').count(),8)
     if(width===540&&process.env.HUD_PREVIEW)await page.screenshot({path:process.env.HUD_PREVIEW+'-'+reset+'.png',clip:{x:0,y:0,width,height:400}})
   }
 }
 console.log('PASS race, finish and season layouts at 320, 390, 540 and 1080px')
}finally{await browser.close()}
