// For local recovery tests on machines without a GPU. The browser uses
// the real game, physics, sound and scoring with a lightweight test image.
import {build} from 'vite'
export async function drillViewer(){
 const plugin={name:'recovery-fixture',transform(code,id){
   if(!id.endsWith('/evolving/view.js'))return
   return `export class View {
     constructor(canvas){
       canvas.width=180;canvas.height=320
       this.ctx=canvas.getContext('2d')
     }
     renderer={info:{memory:{}}}
     director={pan(){return 0}}
     positions=[]
     poses=Array.from({length:8},()=>({grip:0}))
     setup(){} assemble(){}
     draw(race,time){
       const c=this.ctx
       c.fillStyle='#152641';c.fillRect(0,0,180,320)
       c.fillStyle='#ffdc92';c.fillText('RECOVERY DRILL '+time.toFixed(2),12,22)
       for(const ball of race.balls)c.fillRect(12+ball.id*20,280-ball.p.y*4,10,10)
     }
   }`
 }}
 const [{output}]=await build({plugins:[plugin],configFile:false,build:{write:false,lib:{entry:'evolving/main.js',formats:['es']},rollupOptions:{output:{codeSplitting:false}}}})
 return output.find(x=>x.type==='chunk').code
}
