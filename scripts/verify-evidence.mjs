// Compare a fresh deterministic run to every final machine-readable report.
// Only .work receives new files. The original evidence remains untouched.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const node=process.execPath
const reports='docs/evidence/'
const run=(program,...args)=>execFileSync(node,['--import','tsx','lab/'+program+'.ts',...args],{stdio:'inherit'})
const verify=(name,reference=name)=>{
  const a=readFileSync('.work/'+name)
  const b=readFileSync(reports+reference)
  assert.ok(a.equals(b),'Result differs from '+reference+'. Compare the runtime and the two reports.')
  console.log('Verified',reference)
}
const expected=JSON.parse(readFileSync(reports+'fresh-1000.json','utf8')).modelSha256
assert.equal(createHash('sha256').update(readFileSync('src/vision/model.json')).digest('hex'),expected)
run('challenge')
verify('challenge.json')
run('transfer')
verify('transfer.json')
verify('transfer.csv')
run('evaluate','600','91300')
verify('evaluation.json')
verify('errors.csv')
run('evaluate','1000','519000')
verify('evaluation.json','fresh-1000.json')
verify('errors.csv','fresh-1000.csv')
run('panel-pairs')
verify('panel-photos.json')
run('paired','1000','817000','--reserve')
verify('paired.json','roll-1000.json')
verify('paired.csv','roll-1000.csv')
run('roll-challenge')
verify('roll-challenge.json')
verify('roll-challenge.csv')
run('roll-challenge','1261280','400')
verify('roll-challenge.json','roll-final.json')
verify('roll-challenge.csv','roll-final.csv')
console.log('Geometry, transfer, single-section and comparative trials reproduced byte for byte.')
