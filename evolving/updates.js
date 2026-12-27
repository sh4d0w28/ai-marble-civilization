// The outer tab stays on screen and owns the audio context. Prepare the
// next document during the return, then swap only after its first draw.
// Replacements are siblings in that tab, never a chain of nested viewers.
export const release=document.querySelector('meta[name=release]')?.content
const owner=window.frameElement?.dataset.marbleViewer?window.frameElement:null
export const handoff=owner?.marbleHandoff
export function updates(){
 const host=owner?parent:window
 const root=host.document
 const current=owner??document.querySelector('main')
 let pending,staged,checking=false
 async function check(){
   if(checking||staged)return
   checking=true
   const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),10000)
   try{
     const response=await fetch('./index.html',{cache:'no-store',redirect:'error',signal:abort.signal})
     if(!response.ok)return
     const html=await response.text()
     const id=html.match(/<meta name="release" content="(M\d+(?:\.\d+)?-\d{8}T\d{6}Z)">/)?.[1]
     pending=id&&id!==release?id:null
   }catch{
     // Offline viewers keep running. A failed check is retried next poll.
   }finally{clearTimeout(timer);checking=false}
 }
 const poll=setInterval(check,30000)
 return {
   prepare(state,quality){
     if(!pending||staged)return
     const frame=root.createElement('iframe')
     const url=new URL(host.location.href)
     url.searchParams.set('mcBuild',pending)
     frame.dataset.marbleViewer=pending
     frame.marbleHandoff={state:JSON.stringify(state),quality}
     frame.title='Marble Civilization'
     frame.allow='autoplay'
     frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;opacity:0;pointer-events:none'
     frame.src=url.href
     root.body.append(frame)
     staged=frame
   },
   commit(audio,quality){
     if(!staged)return false
     const frame=staged
     staged=null
     const transfer=frame.marbleHandoff
     if(transfer.ready!==pending||transfer.quality!==quality){
       frame.remove()
       check()
       return false
     }
     transfer.activate(audio)
     delete frame.marbleHandoff
     clearInterval(poll)
     frame.style.opacity='1'
     frame.style.pointerEvents='auto'
     host.evolving=frame.contentWindow.evolving
     root.querySelector('meta[name=release]').content=pending
     root.querySelector('meta[name=version]').content=frame.contentDocument.querySelector('meta[name=version]').content
     current.remove()
     return true
   }
 }
}
