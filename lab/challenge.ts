/** Geometry stress test for the frozen model, unrelated to defect scoring.
 * Points on three crops were identified visually before running inspection.
 * Measure alignment of distinctive sets of 24 interior landmarks, once each.
 * Both misses and rejected frames count against landmark coverage. */
import sharp from 'sharp'
import {writeFileSync,mkdirSync} from 'node:fs'
import {inspect} from '../src/vision/inspect'

const landmarks:Record<string,number[][]>={
 '1929.76':[
 [118,73],[191,75],[263,71],[335,73],[406,72],
 [87,117],[158,118],[231,118],[302,117],[377,117],
 [125,161],[198,163],[270,161],[343,161],[415,161],
 [93,204],[165,205],[238,204],[311,204],[385,205],
 [132,250],[205,251],[279,247],[354,250]],
 '1952.191':[
 [66,110],[139,130],[214,153],[287,168],[359,184],[438,207],
 [99,192],[173,215],[252,231],[325,244],[396,262],[474,286],
 [60,252],[135,274],[211,293],[285,311],[362,330],[437,348],
 [98,331],[171,350],[246,369],[322,385],[395,406],[178,78]],
 '1952.197':[
 [65,117],[157,117],[253,129],[337,134],[429,143],
 [106,166],[202,169],[285,174],[385,181],[469,196],
 [51,206],[148,217],[242,219],[327,225],[418,234],
 [88,259],[185,256],[276,265],[369,275],[464,282],
 [132,312],[218,310],[315,314],[406,319]]
}
const scores=[]
for(const size of ['probe','field']){
 for(const accession of (size==='probe'?Object.keys(landmarks):[...Object.keys(landmarks),'1952.194'])){
  const name=size+'-'+accession
  const {data,info:{width,height}}=await sharp('lab/challenge/'+name+'.jpg').ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const result=inspect({data,width,height})
  const selected=size==='probe'?landmarks[accession]:[]
  const used=new Set<number>()
  // 18 px on a 510-px-wide view is under half the closest landmark spacing.
  if(result.ok)for(const [x,y] of selected){
    const choices=result.spots.map((s,i)=>({i,d:Math.hypot(s.x*510/width-x,s.y*510/width-y)}))
    const next=choices.filter(v=>!used.has(v.i)).sort((a,b)=>a.d-b.d)[0]
    if(next&&next.d<=18)used.add(next.i)
  }
  scores.push({name,width,height,selected:selected.length,matched:used.size,...(result.ok?
     {result:result.stagger,repeatCount:result.spots.length,flags:result.spots.filter(s=>s.kind!=='usual').length}:
     {result:'retake-'+result.reason})})
 }
}
mkdirSync('.work',{recursive:true})
writeFileSync('.work/challenge.json',JSON.stringify(scores,null,2)+'\n')
console.table(scores)
