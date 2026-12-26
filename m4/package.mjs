import {milestone,results} from '../m4/version.mjs'
// Run from the project root. Keep this study independent of the playable game.
import { build } from 'vite'
import { mkdir,readFile,writeFile,readdir,copyFile } from 'node:fs/promises'
import { resolve } from 'node:path'
await mkdir(results,{recursive:true})
const outDir=resolve('captures/tour')
await build({
  configFile:false,root:resolve('m4'),base:'./',
  build:{outDir,assetsInlineLimit:150000,emptyOutDir:false}
})
let html=await readFile(resolve(outDir,'index.html'),'utf8')
const asset=async path=>readFile(resolve(outDir,path),'utf8')
const script=html.match(/<script[^>]*src="([^"]+)"[^>]*><\/script>/)
const css=html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/)
const code=await asset(script[1])
const style=await asset(css[1])
html=html.replace(css[0],()=>'<style>'+style+'</style>').replace(script[0],()=>'<script type="module">'+code.replaceAll('</script','<\\/script')+'</script>')
if(/(?:src|href)="\.\/assets|url\(\.\//.test(html))throw Error('External assets remaining')
// Preserve the font licenses with the portable study.
let licenses=''
for(const dir of ['@fontsource-variable/oswald','@fontsource/ibm-plex-mono','three','@dimforge/rapier3d-compat']){
  const root=resolve('node_modules',dir)
  const license=(await readdir(root)).find(x=>/^license/i.test(x))
  licenses+=dir+'\n'+await readFile(resolve(root,license),'utf8')+'\n'
}
await writeFile('captures/Foundry-'+milestone+'.html',html+'\n<!--\n'+licenses.replaceAll('--','—')+'-->\n')
await copyFile('m4/follow.html',resolve(outDir,'follow.html'))
