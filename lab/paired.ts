/**
 * A pair shares a stamp and physical lattice dimensions. New jitter, rotation,
 * light, offsets and optional warp/JPEG simulate photographing another section.
 * No hidden seed or treatment ever reaches the engine.
 */
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {simulate,type RollTreatment} from './simulator'
import {camera} from './camera'
import {inspect} from '../src/vision/inspect'
import {compareRoll} from '../src/vision/roll'
const outcomes=['stable','loss','gain','other'] as const
type Action=typeof outcomes[number]
const trials=Number(process.argv[2]??200)
const start=Number(process.argv[3]??381000)
const holdout=process.argv.includes('--reserve')
const bucket=()=>({pairs:0,unreadable:0,similar:0,repeat:0,correctDirection:0,uncertain:0,unrelated:0})
const counts=Object.fromEntries(outcomes.map(a=>[a,bucket()]))
const lines=['seed,treatment,cameraEffects,frameA,frameB,outcome,direction,support,positions,correlation']
async function run(seed:number,change:Action,second:boolean,noise:boolean){
 const pair:RollTreatment={change,exposureSeed:seed*2+Number(second)}
 const frame=simulate(seed,0,holdout,pair)
 if(noise){
  camera(frame,seed+(second?712701:182604))
  const {width,height,data}=frame.photo
  const encoded=await sharp(data,{raw:{width,height,channels:4}}).blur(.63+(seed%4)*.17).jpeg({quality:66}).toBuffer()
  frame.photo={width,height,data:await sharp(encoded).ensureAlpha().raw().toBuffer()}
 }
 return inspect(frame.photo)
}
for(let i=0;i<trials;i++){
 const seed=i+start, treatment=outcomes[i%outcomes.length], noisy=i%8>=4
 const base=await run(seed,'stable',false,noisy)
 const now=await run(seed,treatment,true,noisy)
 const result=base.ok&&now.ok?compareRoll(base.profile!,now):undefined
 const c=counts[treatment]
 c.pairs++
 c[result?.state??'unreadable']++
 if(result?.direction===treatment)c.correctDirection++
 lines.push([seed,treatment,noisy,base.ok?'ok':base.reason,now.ok?'ok':now.reason,result?.state??'unreadable',
   result?.direction||'',result?.support??'',result?.count??'',result?.correlation.toFixed(5)??''].join(','))
}
const hash=(file:string)=>createHash('sha256').update(readFileSync(file)).digest('hex')
const summary={firstSeed:start,pairs:trials,holdout,geometrySha256:hash('src/vision/roll.ts'),modelSha256:hash('src/vision/model.json'),counts}
mkdirSync('.work',{recursive:true})
writeFileSync('.work/paired.json',JSON.stringify(summary,null,2)+'\n')
writeFileSync('.work/paired.csv',lines.join('\n')+'\n')
console.log('Seeds',start,start+trials-1,'reserved',holdout)
console.table(counts)
