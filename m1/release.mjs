// Stage a strict allowlist. Only the published viewer, its two referenced assets,
// attribution and the viewer test go to the static host.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const name='marble-civilization'
const release=process.argv[2]
if(!/^M\d+-\d{8}T\d{6}Z$/.test(release))throw Error('Use a UTC release ID such as M1-20261225T053000Z')
const dir='deployment/'+release
const manifest=[]
const root='captures/viewer/'
const html=await readFile(root+'index.html','utf8')
const portable=await readFile('captures/Foundry.html','utf8')
const assets=[...html.matchAll(/(?:src|href)="\.\/(assets\/index-[A-Za-z0-9_-]+\.(?:css|js))"/g)].map(m=>m[1])
assert.equal(assets.length,2)
assert.ok(assets.some(a=>a.endsWith('.css'))&&assets.some(a=>a.endsWith('.js')))
const license=portable.slice(portable.lastIndexOf('<!--\n')+5,portable.lastIndexOf('-->'))
assert.ok(license.includes('Apache License')&&license.includes('three')&&license.includes('OFL'))
await mkdir('deployment',{recursive:true})
await mkdir(dir)
await mkdir(dir+'/site/assets',{recursive:true})
for(const path of ['index.html','follow.html','licenses.txt',...assets]){
  const content=path==='licenses.txt'?Buffer.from(license):await readFile(root+path)
  if(path.startsWith('assets/'))assert.ok(portable.includes(content.toString().replaceAll('</script','<\\/script')),'asset drift')
  if(path==='follow.html')assert.deepEqual(content,await readFile('m1/follow.html'))
  await writeFile(dir+'/site/'+path,content)
  manifest.push(createHash('sha256').update(content).digest('hex')+'  '+path)
}
await writeFile(dir+'/site.sha256',manifest.join('\n')+'\n')
console.log(name,release,manifest)
