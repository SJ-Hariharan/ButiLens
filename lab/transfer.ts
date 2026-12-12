/**
 * Stress test only. For each hand-selected site on a historical crop,
 * suppress local contrast at the detector input. Discard the perturbed
 * buffer after scoring. This cannot measure real textile defect accuracy.
 */
import {mkdirSync,writeFileSync} from 'node:fs'
import {archivalPhoto, type Accession} from './fixtures'
import {inspect} from '../src/vision/inspect'
import {clamp,type Photo} from '../src/vision/field'

type Test={pitch:[number,number],centres:[number,number][],dark?:boolean}
// Manual points from the four source crops as viewed at 510 px width.
// No call to the alignment code to choose sites or localize the target.
const plan: Record<Accession,Test>={
  '1925.677':{pitch:[71,59],centres:[
    [100,98],[242,86],[384,85],[142,154],[282,146],[428,149],
    [113,210],[248,204],[391,199],[152,273],[286,266],[426,268]]},
  '1925.678':{pitch:[85,66],centres:[
    [120,91],[210,84],[383,83],[163,158],[243,153],[334,158],
    [111,225],[282,231],[367,232],[150,294],[235,291],[409,296]]},
  '1925.685':{pitch:[106,99],dark:true,centres:[
    [133,150],[242,153],[351,154],[469,151],
    [100,262],[205,258],[310,261],[414,261],
    [50,356],[157,354],[262,349],[371,347]]},
  '1952.192':{pitch:[75,82],centres:[
    [139,62],[211,62],[364,59],[100,141],[248,143],[392,143],
    [137,220],[277,219],[442,220],[98,306],[251,306],[391,305]]}
}
function attenuate(input:Photo,cx:number,cy:number,px:number,py:number,dark:boolean,loss:number):Photo{
  const {width,height}=input,data=new Uint8ClampedArray(input.data)
  const hist=[[],[],[]] as number[][]
  const points:number[]=[]
  for(let y=Math.max(0,Math.floor(cy-.58*py));y<Math.min(height,cy+.58*py);y++)
    for(let x=Math.max(0,Math.floor(cx-.48*px));x<Math.min(width,cx+.48*px);x++){
      const index=(y*width+x)*4
      const r=Math.hypot((x-cx)/(.48*px),(y-cy)/(.58*py))
      if(r>1)continue
      points.push(index,clamp((1-r)/.19))
      for(let c=0;c<3;c++)hist[c].push(data[index+c])
    }
  const bg=hist.map(a=>a.sort((a,b)=>a-b)[Math.floor((dark?.12:.88)*a.length)])
  for(let j=0;j<points.length;j+=2){
    const idx=points[j],w=loss*points[j+1]
    for(let c=0;c<3;c++)data[idx+c]+=w*(bg[c]-data[idx+c])
  }
  return {width,height,data}
}
const counts=()=>({trials:0,marked:0,retakes:0,otherMarks:0})
const totals=counts(), perCrop:Record<string,ReturnType<typeof counts>>={},perLevel:typeof perCrop={}
const lines=['accession,site,attenuation,markAtTarget,otherMarks,retake']
for(const id of Object.keys(plan) as Accession[]){
  const photo=await archivalPhoto(id)
  const {pitch,centres,dark}=plan[id]
  const k=photo.width/510,px=pitch[0]*k,py=pitch[1]*k
  perCrop[id]=counts()
  for(const [site,[x,y]] of centres.entries())for(const loss of [.60,.95]){
    const cx=k*x,cy=k*y
    const output=inspect(attenuate(photo,cx,cy,px,py,!!dark,loss))
    const flags=output.ok?output.spots.filter(s=>s.kind!=='usual'):[]
    const matched=flags.find(s=>Math.hypot(s.x-cx,s.y-cy)<.36*Math.min(px,py))
    const others=flags.length-Number(!!matched)
    const degree=perLevel[String(loss)]??=counts()
    for(const c of [totals,perCrop[id],degree]){
      c.trials++;c.marked+=Number(!!matched);c.retakes+=Number(!output.ok);c.otherMarks+=others
    }
    lines.push([id,site+1,loss,matched?.kind||'',others,output.ok?'':output.reason].join(','))
  }
}
const report=JSON.stringify({totals,perCrop,perLevel},null,2)+'\n'
mkdirSync('.work',{recursive:true})
writeFileSync('.work/transfer.json',report)
writeFileSync('.work/transfer.csv',lines.join('\n')+'\n')
console.log(report)
