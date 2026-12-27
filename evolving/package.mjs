// The base viewer remains byte-identical to the validated M5 bundle.
// Route only the new query to an independently hashed module.
import {build} from 'vite'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const release=process.argv[2]
assert.match(release,/^M(?:5\.[1-6]|6|7)-\d{8}T\d{6}Z$/)
const dir='deployment/'+release
const [{output}]=await build({configFile:false,build:{write:false,lib:{entry:'evolving/main.js',formats:['es']},minify:true,rollupOptions:{output:{codeSplitting:false}}}})
const code=output.find(x=>x.type==='chunk').code
const sha=b=>createHash('sha256').update(b).digest('hex')
const path='assets/evolving-'+sha(code).slice(0,14)+'.js'
execFileSync('node',['m4/release.mjs',release,'--evolving'])
let html=await readFile(dir+'/site/index.html','utf8')
html=html.replace('name="version" content="5"','name="version" content="'+release.split('-')[0].slice(1)+'"')
 .replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/,(_,src)=>'<script type="module">import(new URLSearchParams(location.search).get("wood")==="evolving"?"./'+path+'":"'+src+'")</script>')
assert.ok(html.includes(path))
await writeFile(dir+'/site/index.html',html)
await writeFile(dir+'/site/'+path,code)
const old=await readFile(dir+'/site.sha256','utf8')
await writeFile(dir+'/site.sha256',old.replace(/^[a-f0-9]{64}/,sha(html))+sha(code)+'  '+path+'\n')
console.log(release,path)
