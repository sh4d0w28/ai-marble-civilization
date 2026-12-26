import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const release=process.argv[2]
assert.match(release,/^M\d+(?:\.\d+)?-\d{8}T\d{6}Z$/)
const dir='deployment/'+release,base='https://stat.edushm.com/marble-civilization/'
const files=(await readFile(dir+'/site.sha256','utf8')).trim().split('\n').map(row=>row.split('  '))
const verified=[]
for(const [hash,path] of [...files,[files[0][0],'']]){
  const response=await fetch(base+path,{cache:'no-store',redirect:'error'})
  assert.equal(response.status,200)
  const body=Buffer.from(await response.arrayBuffer())
  const digest=createHash('sha256').update(body).digest('hex')
  assert.equal(digest,hash,path||'directory index')
  verified.push({path,hash,bytes:body.length,status:response.status})
  console.log('OK',path||'/',body.length)
}
await writeFile(dir+'/https.json',JSON.stringify({base,release,checkedAt:new Date(),verified},null,2)+'\n')
