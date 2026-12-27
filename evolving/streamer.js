// Fullscreen belongs to the persistent tab. Each active viewer owns only
// its own controls and input shield, including after a between-heat swap.
export function streamer({host,tools,stats,sound,controls}){
 const root=host.document.documentElement
 const button=document.createElement('button')
 button.type='button'
 button.textContent='Streamer mode'
 button.title='Fullscreen and lock controls. Hold for 2 seconds or press Esc to exit.'
 button.style.cssText='position:absolute;bottom:calc(100% + 34cqw);left:0;white-space:nowrap;min-height:36px;padding:6px 10px;border-radius:6px;border:1px solid #ffdb9a66;background:#281b12ef;color:#fff1da;font:clamp(12px,3.1cqw,18px) monospace;cursor:pointer'
 tools.append(button)
 const shield=document.createElement('div')
 shield.style.cssText='position:fixed;inset:0;z-index:2147483647;touch-action:none;user-select:none;-webkit-touch-callout:none;cursor:none'
 shield.tabIndex=-1
 shield.setAttribute('aria-label','Streamer mode. Hold for two seconds or press Escape to exit.')
 shield.hidden=true
 document.body.append(shield)
 const debug=!stats.hidden
 let timer,pointer,notice
 const locked=()=>root.dataset.marbleStream==='on'
 function cancel(){
   clearTimeout(timer)
   pointer=null
 }
 function sync(){
   const active=locked()
   shield.hidden=!active
   sound.hidden=active
   stats.hidden=active||!debug
   if(active){
     tools.style.display='none'
     shield.focus({preventScroll:true})
   }else{
     cancel()
     controls()
   }
 }
 function exit(){
   if(!locked())return
   delete root.dataset.marbleStream
   sync()
   if(host.document.fullscreenElement===root)host.document.exitFullscreen().catch(()=>{})
 }
 function changed(){
   if(!host.document.fullscreenElement)exit()
 }
 function escape(e){
   if(e.key==='Escape')exit()
 }
 button.onclick=async()=>{
   if(locked())return
   clearTimeout(notice)
   shield.textContent=''
   shield.style.background='none'
   root.dataset.marbleStream='on'
   sync()
   try{
     if(!host.document.fullscreenElement)await root.requestFullscreen()
   }catch{
     // Some mobile browsers allow fullscreen only for video.
     if(locked()){
       shield.textContent='Fullscreen unavailable · Touch locked · Hold 2s to exit'
       shield.style.cssText+=';color:white;background:linear-gradient(#000b,transparent 18%);text-align:center;padding-top:4vh;font:14px system-ui'
       notice=setTimeout(()=>{shield.textContent='';shield.style.background='none'},3500)
     }
   }
 }
 shield.oncontextmenu=e=>e.preventDefault()
 shield.onpointerdown=e=>{
   e.preventDefault()
   if(!e.isPrimary||e.button!==0){cancel();return}
   pointer=e
   shield.setPointerCapture(e.pointerId)
   timer=setTimeout(exit,2000)
 }
 shield.onpointermove=e=>{
   if(pointer&&Math.hypot(e.clientX-pointer.clientX,e.clientY-pointer.clientY)>16)cancel()
 }
 shield.onpointerup=shield.onpointercancel=shield.onlostpointercapture=cancel
 host.document.addEventListener('fullscreenchange',changed)
 host.addEventListener('keydown',escape)
 if(host!==window)window.addEventListener('keydown',escape)
 if(locked())sync()
 return ()=>{
   cancel()
   clearTimeout(notice)
   host.document.removeEventListener('fullscreenchange',changed)
   host.removeEventListener('keydown',escape)
   window.removeEventListener('keydown',escape)
   shield.remove()
 }
}
