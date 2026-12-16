import { ink, type Photo } from './field'
import { gridFor, type Grid } from './grid'
import { compare, type Comparison } from './compare'
import { fitRows } from './rows'

export type Retake = 'size' | 'contrast' | 'focus' | 'pattern' | 'few' | 'uncertain'
export type Failure = { ok:false; reason:Retake }
export type Extraction = Failure | {
  ok:true
  grid:Grid
  comparisons:Comparison[]
  medianTile:Float32Array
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
  let grid=gridFor(field)
  if(!grid) return {ok:false,reason:'pattern'}
  const n=grid.centers.length
  if(n<8) return {ok:false,reason:'few'}
  if(n>130) return {ok:false,reason:'pattern'}
  let evidence=compare(field,grid)
  // Revisit the geometry only when a group of prints fails to line up.
  // Score coherence without looking at any classifier outputs. A single
  // missing impression must not move the grid to hide that omission.
  const trouble=evidence.comparisons.filter(p=>p.similarity<.54).length
  if(trouble>=Math.max(2,n*.12)&&evidence.typical>.60){
    const alternative=fitRows(field,grid)
    if(alternative){
      const second=compare(field,alternative)
      const coherence=(a:Comparison[])=>a.reduce((s,p)=>s+Math.max(.2,p.similarity),0)/a.length
      if(second.typical>=evidence.typical-.055 &&
        coherence(second.comparisons)>coherence(evidence.comparisons)+.055){
        grid=alternative
        evidence=second
      }
    }
  }
  const {comparisons,typical,typicalMass}=evidence
  const weak=comparisons.filter(p=>p.similarity<.45).length
  // If too many observations disagree, the reference itself may be wrong.
  if(typical<.61 || typicalMass<.028 || typicalMass>.68 || weak>Math.max(2,comparisons.length*.18))
    return {ok:false,reason:'uncertain'}
  return {ok:true,grid,comparisons,similarity:typical,reverse,medianTile:evidence.medianTile}
}
