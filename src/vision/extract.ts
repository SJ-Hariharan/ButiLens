import { ink, type Photo } from './field'
import { gridFor, type Grid } from './grid'
import { compare, type Comparison } from './compare'

export type Retake = 'size' | 'contrast' | 'focus' | 'pattern' | 'few' | 'uncertain'
export type Failure = { ok:false; reason:Retake }
export type Extraction = Failure | {
  ok:true
  grid:Grid
  comparisons:Comparison[]
  similarity:number
  reverse:boolean
}
export function extract(photo:Photo):Extraction {
  const {width:w,height:h}=photo
  if(Math.min(w,h)<150 || Math.max(w,h)>1600 || w*h*4!==photo.data.length ||
    !Number.isInteger(w) || !Number.isInteger(h) || Math.max(w,h)>2.4*Math.min(w,h)) return {ok:false,reason:'size'}
  const {field,focus,spread,reverse}=ink(photo)
  if(spread<29) return {ok:false,reason:'contrast'}
  if(focus<.165) return {ok:false,reason:'focus'}
  const grid=gridFor(field)
  if(!grid) return {ok:false,reason:'pattern'}
  const n=grid.centers.length
  if(n<8) return {ok:false,reason:'few'}
  if(n>130) return {ok:false,reason:'pattern'}
  const {comparisons,typical,typicalMass}=compare(field,grid)
  const weak=comparisons.filter(p=>p.similarity<.45).length
  // If too many observations disagree, the reference itself may be wrong.
  if(typical<.61 || typicalMass<.028 || typicalMass>.68 || weak>Math.max(2,n*.18))
    return {ok:false,reason:'uncertain'}
  return {ok:true,grid,comparisons,similarity:typical,reverse}
}
