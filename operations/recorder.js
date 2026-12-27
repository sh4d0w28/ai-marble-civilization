// Inject only into the local game page. No display or microphone access.
export function attach(state){
 const connect=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(target,...args){
   if(target===this.context.destination){
     const dest=this.context.createMediaStreamDestination()
     connect.call(this,dest)
     window.meter=this.context.createAnalyser()
     connect.call(this,meter)
     window.feedAudio=dest.stream
   }
   return connect.call(this,target,...args)
 }
 if(state)localStorage.setItem('marble:evolving:v1',state)
 addEventListener('wood-heat',event=>window.commitHeat(event.detail))
}

export function startRecorder(){
 const video=document.querySelector('canvas').captureStream()
 video.addTrack(feedAudio.getAudioTracks()[0])
 const recorder=window.rec=new MediaRecorder(video,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:4800000})
 window.finish=new Promise((resolve,reject)=>{
   let pending=Promise.resolve()
   recorder.ondataavailable=({data})=>{
     if(!data.size)return
     pending=pending.then(()=>new Promise((done,fail)=>{
       const reader=new FileReader()
       reader.onload=()=>done(writeChunk(reader.result.split(',').at(-1)))
       reader.onerror=fail
       reader.readAsDataURL(data)
     }))
   }
   recorder.onerror=reject
   recorder.onstop=()=>{clearInterval(flush);resolve(pending)}
 })
 // Request explicit delivery even across quiet sections between heats.
 const flush=setInterval(()=>{if(recorder.state==="recording")recorder.requestData()},1500)
 recorder.start(1000)
}
export async function stopRecorder(){
 if(rec.state!=='inactive')rec.stop()
 await finish
 for(const t of rec.stream.getVideoTracks())t.stop()
}
export function heartbeat(){
 const {time,number,fps,p95,missed,framesTotal,quality,revision}=evolving.status()
 const samples=new Float32Array(meter.fftSize)
 meter.getFloatTimeDomainData(samples)
 return {time,number,fps,p95,missed,framesTotal,quality,revision,heap:performance.memory?.usedJSHeapSize,
   rms:Math.sqrt(samples.reduce((a,v)=>a+v*v,0)/samples.length),audio:meter.context.state,encoder:rec.state}
}
