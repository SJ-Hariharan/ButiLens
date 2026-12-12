import {camera} from './camera'
import sharp from 'sharp'
import {mkdirSync,createWriteStream} from 'node:fs'
import {extract} from '../src/vision/extract'
import {simulate,nearest,classes} from './simulator'

mkdirSync('.work',{recursive:true})
const file=createWriteStream('.work/features.csv')
let accepted=0,rows=0
const N=Number(process.argv[2]??3200)
for(let seed=1;seed<=N;seed++) {
  const sim=simulate(seed,1+seed%3)
  if((seed*23)%41<23){
    camera(sim,seed+980123)
    const {data,width,height}=sim.photo
    const photo=await sharp(data,{raw:{width,height,channels:4}})
      .blur(.42+(seed%11)*.125).jpeg({quality:48+(seed%13)*4}).toBuffer()
    sim.photo={width,height,data:await sharp(photo).ensureAlpha().raw().toBuffer()}
  }
  const e=extract(sim.photo)
  if(!e.ok)continue
  accepted++
  for(const c of e.comparisons){
    const t=nearest(c.expected,sim)
    if(!t)continue
    file.write([seed,classes.indexOf(t.label),...c.features.map(n=>n.toFixed(5))].join(',')+'\n')
    rows++
  }
}
file.end()
console.log({generated:N,accepted,matchedTiles:rows})
