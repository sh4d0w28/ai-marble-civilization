export const profiles={
 battery:{width:540,fps:24,grain:512,aa:0},
 mobile:{width:720,fps:30,grain:1024,aa:0},
 high:{width:900,fps:30,grain:2048,aa:2},
 ultra:{width:1080,fps:60,grain:2048,aa:4}
}
const names=Object.keys(profiles),key='marble:evolving:quality'
export class Quality{
 constructor(params,change){
   this.change=change
   let initial=params.get('quality')
   if(!initial)try{initial=localStorage.getItem(key)}catch{}
   this.select(initial||'auto')
 }
 select(name,remember=false){
   this.choice=names.includes(name)?name:'auto'
   this.max=this.choice==='auto'?(innerWidth<600?1:2):names.indexOf(name)
   this.apply(this.max)
   if(remember)try{localStorage.setItem(key,this.choice)}catch{}
 }
 apply(i){
   this.index=i;this.name=names[i];this.profile=profiles[this.name]
   this.slow=this.stable=this.window=this.frames=0
   this.change(this.profile)
 }
 sample(ms){
   if(ms>1000)return
   this.window+=ms;this.frames++
   if(this.window<1000)return
   const fps=this.frames*1000/this.window
   this.slow=fps<this.profile.fps*.89?this.slow+this.window:0
   this.stable=fps>this.profile.fps*.97?this.stable+this.window:0
   this.window=this.frames=0
   if(this.slow>=10000&&this.index)this.apply(this.index-1)
   else if(this.stable>=60000&&this.index<this.max)this.apply(this.index+1)
 }
}
