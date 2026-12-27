import {milestone,version,results} from '../m4/version.mjs'
// Stage a strict allowlist. Only the published viewer, its two referenced assets,
// attribution and the viewer test go to the static host.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {physicsHash} from './sources.mjs'
const name='marble-civilization'
const release=process.argv[2]
if((!release?.startsWith(milestone+'-')&&process.argv[3]!=='--evolving')||!/^M[0-9]+(?:\.[0-9]+)?-\d{8}T\d{6}Z$/.test(release))throw Error('Use a UTC release ID such as '+milestone+'-20261225T053000Z')
const dir='deployment/'+release
const manifest=[]
const root='captures/tour/'
const html=await readFile(root+'index.html','utf8')
const portable=await readFile('captures/Foundry-'+milestone+'.html','utf8')
assert.ok(html.includes('name="version" content="'+version+'"'))
const names=['crystal','observatory','foundry']
for(const course of [...names,'willow','maple']){
  const folder=names.includes(course)?'4.1':'4.2'
  const sweep=JSON.parse(await readFile('m4/results/'+folder+'/sweep-'+course+'-2000.json','utf8'))
  assert.equal(physicsHash(course),sweep.hash,course+' sweep source changed')
  assert.equal(sweep.course,course)
  assert.ok(sweep.count===2000&&sweep.unassisted>=1990&&sweep.incomplete===0)
  assert.ok(sweep.last[.5]>=18&&sweep.last[.5]<=35&&sweep.last[1]<=60)
  assert.ok(sweep.laneWins.every(n=>n>=200&&n<=300))
}
const cycle=JSON.parse(await readFile(results+'cycle.json','utf8'))
assert.equal(cycle.hash,createHash('sha256').update(await readFile('m4/labyrinth.js')).digest('hex'))
assert.equal(cycle.stats.length,8)
assert.ok(cycle.closest>.688&&cycle.colors.length===8&&cycle.colors.every(n=>n===8))
assert.ok(cycle.stats.every(s=>s.duration>60&&s.duration<84.8))
const season=JSON.parse(await readFile(results+'season.json','utf8'))
assert.equal(season.buildHash,createHash('sha256').update(portable).digest('hex'),'record this build first')
assert.equal(season.decoded,season.submitted)
assert.equal(season.records.length,12)
assert.ok(season.records.every((r,i)=>r.status==='scored'&&r.points===39*(i+1)))
assert.ok(season.records[11].champion!==null)
assert.ok(season.records.every((r,i)=>r.version===names[i%3]+'-4.1'))
const sync=JSON.parse(await readFile(results+'sync.json','utf8'))
assert.equal(season.audit.length,96)
assert.equal(season.buildHash,sync.buildHash)
assert.equal(sync.tests.length,12)
assert.ok(sync.tests.every(r=>r.correlation>.9&&Math.abs(r.lagSamples)<=48))
assert.ok(season.clips.some(c=>c.heat===12))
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
  if(path==='follow.html')assert.deepEqual(content,await readFile('m4/follow.html'))
  await writeFile(dir+'/site/'+path,content)
  manifest.push(createHash('sha256').update(content).digest('hex')+'  '+path)
}
await writeFile(dir+'/site.sha256',manifest.join('\n')+'\n')
console.log(name,release,manifest)
