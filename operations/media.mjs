import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {basename} from 'node:path'
export function measure(path){
 const probe=(...args)=>execFileSync('ffprobe',['-v','error',...args,path],{encoding:'utf8'})
 const streams=JSON.parse(probe('-show_entries','stream=codec_type,width,height,channels','-of','json')).streams
 const video=streams.find(s=>s.codec_type==='video'),audio=streams.find(s=>s.codec_type==='audio')
 if(!video||!audio)throw Error('Missing video or audio')
 const times=probe('-select_streams','v','-show_entries','packet=pts_time','-of','csv=p=0')
   .trim().split('\n').map(parseFloat).filter(Number.isFinite)
 if(times.length<2)throw Error('Incomplete recording')
 const duration=times.at(-1)-times[0]
 const expected=Math.round(duration*30)+1
 const gaps=times.slice(1).map((t,i)=>1000*(t-times[i])).sort((a,b)=>a-b)
 return {file:basename(path),width:video.width,height:video.height,channels:audio.channels,frames:times.length,expected,
   fps:+((times.length-1)/duration).toFixed(3),p95ms:Math.round(gaps[Math.floor(gaps.length*.95)]),
   maxGapMs:Math.round(gaps.at(-1)),shortfallPercent:+(100*Math.max(0,1-times.length/expected)).toFixed(3)}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)for(const file of process.argv.slice(2)){
 try{console.log(JSON.stringify(measure(file)))}catch(e){console.error(basename(file),e.message.slice(0,80));process.exitCode=1}
}
