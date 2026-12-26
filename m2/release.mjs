// Stage a strict allowlist. Only the published viewer, its two referenced assets,
// attribution and the viewer test go to the static host.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const name='marble-civilization'
const release=process.argv[2]
if(!/^M2-\d{8}T\d{6}Z$/.test(release))throw Error('Use a UTC release ID such as M2-20261225T053000Z')
const dir='deployment/'+release
const manifest=[]
const root='captures/course/'
const html=await readFile(root+'index.html','utf8')
const portable=await readFile('captures/Foundry-M2.html','utf8')
const sweep=JSON.parse(await readFile('m2/results/sweep-2000.json','utf8'))
const physicsHash=createHash('sha256').update(await readFile('m2/motion.js')).update(await readFile('m1/track.js')).digest('hex')
assert.equal(physicsHash,sweep.hash,'repeat the sweep after changing the physics')
assert.ok(sweep.count===2000 && sweep.unassisted>=1990 && sweep.incomplete===0)
assert.ok(sweep.last[.5]>=18 && sweep.last[.5]<=35 && sweep.last[1]<=60)
const season=JSON.parse(await readFile('m2/results/season.json','utf8'))
assert.equal(season.buildHash,createHash('sha256').update(portable).digest('hex'),'record this build first')
assert.equal(season.decoded,season.submitted)
assert.equal(season.records.length,12)
assert.ok(season.records.every((r,i)=>r.status==='scored'&&r.points===39*(i+1)))
assert.ok(season.records[11].champion!==null)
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
  if(path==='follow.html')assert.deepEqual(content,await readFile('m2/follow.html'))
  await writeFile(dir+'/site/'+path,content)
  manifest.push(createHash('sha256').update(content).digest('hex')+'  '+path)
}
await writeFile(dir+'/site.sha256',manifest.join('\n')+'\n')
console.log(name,release,manifest)
