import {camera} from "./camera"
import { mkdirSync,writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { inspect } from '../src/vision/inspect'
import { nearest, simulate, type Truth } from './simulator'
import { archivalPhoto, archives, type Accession } from './fixtures'
import sharp from 'sharp'

type Counts={photos:number;accepted:number;defects:number;found:number;correctKind:number;falseFlags:number;normalPhotos:number;normalAlert:number}
const counts=():Counts=>({photos:0,accepted:0,defects:0,found:0,correctKind:0,falseFlags:0,normalPhotos:0,normalAlert:0})
const overall=counts(), clean=counts(), degraded=counts()
const byKind:Record<string,{targets:number,found:number,correct:number}>={}
const failures:Record<string,number>={}
const timings:number[]=[]
const samples=Number(process.argv[2]??600)
const offset=Number(process.argv[3]??91300)
const failuresBySeed:string[]=[]
for(let i=0;i<samples;i++){
  const seed=offset+i
  const n=[0,1,2,1,0,2,1,1,2,1][i%10]
  const sim=simulate(seed,n,true)
  const noisy=(i%8>=4)
  if(noisy){
    camera(sim,seed)
    const {data,width,height}=sim.photo
    const photo=await sharp(data,{raw:{width,height,channels:4}})
      .blur(.58+(seed%5)*.26).jpeg({quality:52+(seed%4)*8}).toBuffer()
    sim.photo={width,height,data:await sharp(photo).ensureAlpha().raw().toBuffer()}
  }
  const res=inspect(sim.photo)
  let found=0,correct=0,fp=0
  const matches=new Set<Truth>()
  for(const t of sim.truth)if(t.label!=='usual'){
    const bucket=byKind[t.label]??={targets:0,found:0,correct:0}
    bucket.targets++
  }
  if(res.ok){
    timings.push(res.ms)
    for(const spot of res.spots)if(spot.kind!=='usual'){
      const t=nearest(spot,sim)
      if(!t||t.label==='usual'||matches.has(t)){fp++;continue}
      matches.add(t)
      found++
      byKind[t.label].found++
      if(spot.kind===t.label){correct++;byKind[t.label].correct++}
    }
  }else failures[res.reason]=(failures[res.reason]??0)+1
  if(!res.ok||found!==n||fp||correct!==n)failuresBySeed.push([seed,res.ok?'analyzed':res.reason,n,found,correct,fp].join(','))
  for(const c of [overall,noisy?degraded:clean]){
    c.photos++;c.accepted+=+res.ok;c.defects+=n;c.found+=found;c.correctKind+=correct;c.falseFlags+=fp
    if(n===0){c.normalPhotos++;if(fp)c.normalAlert++}
  }
}
timings.sort((a,b)=>a-b)
const museum={}
for (const id of Object.keys(archives) as Accession[]){
  const p=await archivalPhoto(id)
  const result=inspect(p)
  Object.assign(museum,{[id]:result.ok?{tiles:result.spots.length,layout:result.stagger,
    flags:result.spots.filter(x=>x.kind!=='usual').map(x=>x.kind)}:result})
}
const digest=createHash('sha256').update(readFileSync('src/vision/model.json')).digest('hex')
const output={modelSha256:digest,firstSeed:offset,samples,overall,clean,degraded,byKind,failures,museum}
console.log(JSON.stringify(output,null,2))
console.log('Host inference ms, median',timings[timings.length>>1],'p95',timings[Math.floor(timings.length*.95)])
mkdirSync('.work',{recursive:true})
writeFileSync('.work/evaluation.json',JSON.stringify(output,null,2)+'\n')
writeFileSync('.work/errors.csv',['seed,result,targets,found,correct,falseFlags',...failuresBySeed].join('\n')+'\n')
