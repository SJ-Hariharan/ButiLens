import model from './model.json'
import { clamp, type Photo, type Vec } from './field'
import { extract, type Failure } from './extract'
import type { Stagger } from './grid'

export type Category='usual'|'missing'|'partial'|'extra'|'faint'|'different'
export interface Spot extends Vec {
  kind:Category
  // Relative to the median apparent ink energy, not a color calibration.
  relativeInk:number
  aligned?:Vec
  difference:string
  similarity:number
}
export interface Scan {
  ok:true
  width:number
  height:number
  u:Vec
  v:Vec
  stagger:Stagger
  spots:Spot[]
  reference:number
  // Older, single-frame logbook entries have no stored median.
  profile?:{tile:string;reverse:boolean;aspect:number}
  similarity:number
  ms:number
}
export type Inspection=Scan|Failure

// Signed 8-bit dense weights, one scale per layer. Kept in memory for the
// worker lifetime. Biases and multiplications use floating point.
const layers=model.layers.map(l=>({
  weights:Int8Array.from(atob(l.weights),c=>c.charCodeAt(0)),
  scale:l.scale,bias:l.bias
}))

export function classify(features:number[]):Category {
  let input=features.map((v,i)=>clamp((v-model.center[i])/model.std[i],-5,5))
  layers.forEach((layer,i)=>{
    const output=layer.bias.slice()
    for(let k=0,w=0;k<input.length;k++){
      const x=input[k]*layer.scale
      for(let j=0;j<output.length;j++)output[j]+=x*layer.weights[w++]
    }
    input=i<layers.length-1 ? output.map(x=>Math.max(0,x)) : output
  })
  const max=Math.max(...input)
  const scores=input.map(x=>Math.exp(x-max))
  const sum=scores.reduce((a,b)=>a+b,0)
  // Uncalibrated class scores are used to rank candidates, never displayed as
  // probabilities. Leave ambiguous differences for the craftsperson.
  if(scores[0]/sum >= .36) return 'usual'
  if(1/sum<.72) return 'different'
  return model.labels[input.indexOf(max)] as Category
}

export function inspect(photo:Photo):Inspection {
  const start=performance.now()
  const result=extract(photo)
  if(!result.ok)return result
  const {grid:{u,v,stagger},comparisons,similarity}=result
  let reference=0, best=-Infinity, changes=0
  const spots=comparisons.map((c,i)=>{
    const kind=classify(c.features)
    if(kind!=='usual')changes++
    const quality=c.similarity-Math.abs(c.contrastRatio-1)*.3
    if(kind==='usual' && quality>best){best=quality;reference=i}
    return {x:c.expected.x,y:c.expected.y,kind,difference:c.difference,aligned:c.center,
      relativeInk:Math.round(c.contrastRatio*100),similarity:c.similarity}
  })
  if(changes>Math.max(2,spots.length*.28))return {ok:false,reason:'uncertain'}
  const profile={
    tile:btoa(String.fromCharCode(...Uint8Array.from(result.medianTile,v=>Math.round(clamp(v/1.25)*255)))),
    reverse:result.reverse,aspect:Math.hypot(u.x,u.y)/Math.hypot(v.x,v.y)
  }
  return {ok:true,width:photo.width,height:photo.height,u,v,stagger,spots,profile,
    reference,similarity,ms:Math.max(1,Math.round(performance.now()-start))}
}
