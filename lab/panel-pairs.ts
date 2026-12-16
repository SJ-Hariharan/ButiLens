/**
 * Read two non-overlapping regions per object, rather than transformed
 * copies of a single crop. A/B coordinates chosen visually before scoring.
 * No object has defect labels. These checks exercise transfer only.
 */
import {writeFileSync,mkdirSync} from 'node:fs'
import sharp from 'sharp'
import {inspect} from '../src/vision/inspect'
import {compareRoll} from '../src/vision/roll'

const cuts:Record<string,number[][]>={
 '1925.677':[[370,720,620,620],[2180,2070,620,620]],
 '1925.678':[[322,333,1160,1130],[1510,1268,1200,1130]],
 '1929.76':[[294,890,415,385],[819,1995,415,385]],
 '1952.191':[[390,583,490,445],[791,1990,490,445]],
 '1952.192':[[381,618,940,940],[1370,1840,940,940]],
 '1952.197':[[359,337,1000,965],[1900,370,1000,965]],
 '1952.194':[[155,435,780,780],[155,1960,780,780]]
}
const setup=process.argv.includes('--prepare')
async function getImage(id:string,j:number) {
  const [left,top,w,h]=cuts[id][j],file='lab/panels/'+id+'-'+(j?'b':'a')+'.jpg'
  if(setup)await sharp('.research/full/'+id+'.jpg').extract({left,top,width:w,height:h})
      .resize(720,720,{fit:'inside',withoutEnlargement:true}).toColourspace('srgb').jpeg({quality:90}).toFile(file)
  const {data,info:{width,height}}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  return inspect({width,height,data})
}
const ids=Object.keys(cuts)
const scans=await Promise.all(ids.map(async id=>({id,a:await getImage(id,0),b:await getImage(id,1)})))
const results=[]
for(const {a,id:first} of scans)for(const {b,id:second} of scans){
  const outcome=a.ok&&b.ok?compareRoll(a.profile!,b):undefined
  results.push({first,second,a:a.ok?a.spots.length:a.reason,b:b.ok?b.spots.length:b.reason,
    result:outcome?.state??'retake',correlation:outcome?.correlation.toFixed(4)??''})
}
const same=results.filter(r=>r.first===r.second),different=results.filter(r=>r.first!==r.second)
const cross:Record<string,number>={}
for(const r of different)cross[r.result]=(cross[r.result]||0)+1
console.table(same)
console.log('Cross-object comparisons',cross)
mkdirSync('.work',{recursive:true})
writeFileSync('.work/panel-photos.json',JSON.stringify({cuts,same,cross,different},null,2)+'\n')
