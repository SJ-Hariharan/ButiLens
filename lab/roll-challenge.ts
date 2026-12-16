/**
 * A harder second experiment on two new stamp families. All comparison
 * conditions share the same base capture for that seed. One impression
 * may be abnormal even when the shared design has not changed.
 */
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {simulate,type RollTreatment} from './simulator'
import {camera} from './camera'
import {inspect} from '../src/vision/inspect'
import {compareRoll} from '../src/vision/roll'

const cases=['stable','isolated','loss','gain','smallLoss','smallGain','other'] as const
type Trial=typeof cases[number]
const counters=()=>({pairs:0,retake:0,similar:0,repeat:0,loss:0,gain:0,uncertain:0,unrelated:0})
const counts=Object.fromEntries(cases.map(a=>[a,counters()]))
const lines=['seed,family,turn,condition,reference,current,result,direction,support,positions,localFlags']
const first=Number(process.argv[2]||947300),designs=Number(process.argv[3]||250)
async function frame(seed:number,trial:Trial,base:boolean,turn:number){
  const change=trial==='isolated'?'stable':trial==='smallLoss'?'loss':trial==='smallGain'?'gain':trial
  const pair:RollTreatment={change,motif:seed%2?5:6,tiny:trial.startsWith('small'),exposureSeed:seed*2+Number(base)}
  const example=simulate(seed,trial==='isolated'?1:0,false,pair)
  camera(example,seed+(base?812634:97819))
  const {width,height,data}=example.photo
  const encoded=await sharp(data,{raw:{width,height,channels:4}}).rotate(turn*90)
    .blur(.64+((seed+(base?1:0))%4)*.14).jpeg({quality:69}).toBuffer()
  const rgb=await sharp(encoded).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  return inspect({width:rgb.info.width,height:rgb.info.height,data:rgb.data})
}
for(let seed=first;seed<first+designs;seed++){
  const turn=Math.floor((seed-first)/2)%4
  const a=await frame(seed,'stable',true,0)
  for(const trial of cases){
    const b=await frame(seed,trial,false,turn)
    const result=a.ok&&b.ok?compareRoll(a.profile!,b):undefined
    const c=counts[trial]
    c.pairs++;c[result?.state??'retake']++
    if(result?.direction)c[result.direction]++
    lines.push([seed,seed%2?'mango':'diamond',turn*90,trial,a.ok?'ok':a.reason,b.ok?'ok':b.reason,result?.state??'retake',
      result?.direction??'',result?.support??'',result?.count??'',b.ok?b.spots.filter(s=>s.kind!=='usual').length:''].join(','))
  }
}
mkdirSync('.work',{recursive:true})
writeFileSync('.work/roll-challenge.json',JSON.stringify({first,designs,total:designs*cases.length,counts},null,2)+'\n')
writeFileSync('.work/roll-challenge.csv',lines.join('\n')+'\n')
console.table(counts)
