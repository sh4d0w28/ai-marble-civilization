// The base viewer remains byte-identical to the validated M5 bundle.
// Build both wood entry points so all wooden courses get the same sound.
import {build} from 'vite'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const release=process.argv[2]
assert.match(release,/^M(?:5\.(?:[1-9]|10)|6|7)-\d{8}T\d{6}Z$/)
const dir='deployment/'+release
const sha=b=>createHash('sha256').update(b).digest('hex')
async function bundle(entry,name){
 const [{output}]=await build({configFile:false,build:{write:false,lib:{entry,formats:['es']},minify:true,rollupOptions:{output:{codeSplitting:false}}}})
 const code=output.find(x=>x.type==='chunk').code
 return {code,path:'assets/'+name+'-'+sha(code).slice(0,14)+'.js'}
}
const evolving=await bundle('evolving/main.js','evolving')
const wood=await bundle('m4/shot.js','wood')
execFileSync('node',['m4/release.mjs',release,'--evolving'])
let html=await readFile(dir+'/site/index.html','utf8')
html=html.replace('name="version" content="5"','name="version" content="'+release.split('-')[0].slice(1)+'"')
 .replace('</head>','<meta name="release" content="'+release+'"></head>')
 .replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/,(_,src)=>`<script type="module">const mode=new URLSearchParams(location.search).get("wood");import(mode==="evolving"?"./${evolving.path}":mode===null?"${src}":"./${wood.path}")</script>`)
assert.ok(html.includes(evolving.path)&&html.includes(wood.path))
await writeFile(dir+'/site/index.html',html)
const old=await readFile(dir+'/site.sha256','utf8')
let manifest=old.replace(/^[a-f0-9]{64}/,sha(html))
for(const {code,path} of [evolving,wood]){
 await writeFile(dir+'/site/'+path,code)
 manifest+=sha(code)+'  '+path+'\n'
 console.log(release,path)
}
await writeFile(dir+'/site.sha256',manifest)
