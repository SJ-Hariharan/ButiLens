/**
 * Compare whole-panel shapes across two photographs of the same roll.
 * The reference and current profiles are the medians *before* classification.
 * Neither an edit list nor a drawing identifier crosses this boundary.
 */
import {clamp,median} from './field'
import type {Scan} from './inspect'

const N=24,Size=N*N
export type Profile=NonNullable<Scan['profile']>
export interface Alignment {
  turn:number
  dx:number
  dy:number
  sx:number
  sy:number
}
export interface Comparison {
  state:'similar'|'repeat'|'unrelated'|'uncertain'
  reason?:'ground'|'ratio'|'shape'|'agreement'
  correlation:number
  count:number
  support:number
  direction?:'loss'|'gain'
  fine?:boolean
  // One byte per aligned location in the CURRENT impression. 0 = unmarked.
  mask?:string
  approved?:string
  transform?:Alignment
}
export const unpack=(tile:string)=>Float32Array.from(atob(tile),c=>c.charCodeAt(0)*1.25/255)
const encode=(tile:Float32Array)=>btoa(String.fromCharCode(...Uint8Array.from(tile,v=>Math.round(clamp(v/1.25)*255))))

function rotate(a:Float32Array,k:number){
  if(!k)return a
  const out=new Float32Array(Size)
  for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){
    if(k===1)out[i]=a[(N-1-x)*N+y]
    if(k===2)out[i]=a[Size-1-i]
    if(k===3)out[i]=a[x*N+N-1-y]
  }
  return out
}
function subpixel(a:Float32Array,x:number,y:number) {
  if(x<0||x>N-1||y<0||y>N-1)return 0
  const u=Math.min(x|0,N-2),v=Math.min(y|0,N-2),i=v*N+u
  x-=u;y-=v
  return (a[i]*(1-x)+a[i+1]*x)*(1-y)+(a[i+N]*(1-x)+a[i+N+1]*x)*y
}
/** Fit translation, rotation in quarter turns and small scale variation.
 * A change in camera distance is already removed by lattice estimation. */
function register(a:Float32Array,b:Float32Array,ratio:number,product:number){
  const base:Alignment={turn:0,dx:0,dy:0,sx:1,sy:1}
  let best=-Infinity,fit=base,correlation=0
  const ref=new Float32Array(Size)
  const rotations=[a,rotate(a,1),rotate(a,2),rotate(a,3)]
  function attempt(c:Alignment){
    let aa=0,bb=0,ab=0,ma=0,mb=0
    const src=rotations[c.turn],half=(N-1)/2
    const size=N-2
    for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){
      const val=subpixel(src,(x-half)*c.sx+half+c.dx,(y-half)*c.sy+half+c.dy)
      const other=b[y*N+x]
      aa+=val*val;bb+=other*other;ab+=val*other;ma+=val;mb+=other
    }
    const area=size*size
    const score=(ab-ma*mb/area)/Math.sqrt(Math.max(1e-10,(aa-ma*ma/area)*(bb-mb*mb/area)))
    const constrained=score-.0018*(c.dx**2+c.dy**2)-.7*((c.sx-1)**2+(c.sy-1)**2)
    if(constrained>best){best=constrained;fit=c;correlation=score}
  }
  for(let turn=0;turn<4;turn++){
    if(Math.abs(Math.log(turn%2?product:ratio))>.28)continue
    for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++)attempt({...base,turn,dx,dy})
  }
  if(best===-Infinity)return
  for(const step of [.5,.25,.125]){
    let start=fit
    for(const x of [-1,0,1])for(const y of [-1,0,1])attempt({...start,dx:start.dx+x*step,dy:start.dy+y*step})
    start=fit
    for(const x of [-1,0,1])for(const y of [-1,0,1])attempt({...start,sx:start.sx+x*step*.09,sy:start.sy+y*step*.09})
  }
  const half=(N-1)/2
  for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){
    ref[i]=subpixel(rotations[fit.turn],(x-half)*fit.sx+half+fit.dx,(y-half)*fit.sy+half+fit.dy)
  }
  // Estimate a common contrast gain using surviving foreground only.
  const ratios:number[]=[]
  for(let i=0;i<Size;i++)if(ref[i]>.25&&b[i]>.22)ratios.push(b[i]/ref[i])
  const gain=ratios.length>10?clamp(median(ratios),.76,1.3):1
  for(let i=0;i<Size;i++)ref[i]*=gain
  return {ref,fit,correlation}
}
function regions(reference:Float32Array,current:Float32Array){
  const labels=new Int8Array(Size)
  for(let i=0;i<Size;i++){
    const x=i%N,y=i/N|0
    if(x<1||x>=N-1||y<1||y>=N-1)continue
    const a=reference[i],b=current[i],d=b-a
    if(Math.abs(d)>.18 && Math.min(a,b)<.58*Math.max(a,b))labels[i]=Math.sign(d)
  }
  const groups:{sign:number;score:number;ids:number[]}[]=[]
  for(let k=0;k<Size;k++)if(labels[k]){
    const sign=labels[k],ids=[k]
    let score=0
    labels[k]=0
    for(let i=0;i<ids.length;i++){
      const j=ids[i]
      score+=Math.max(0,Math.abs(reference[j]-current[j])-.13)
      for(const n of [j-1,j+1,j-N,j+N,j-N-1,j+N+1,j-N+1,j+N-1]){
        if(labels[n]===sign){ids.push(n);labels[n]=0}
      }
    }
    groups.push({sign,score,ids})
  }
  return groups.sort((a,b)=>b.score-a.score)
}
// A fine missing line can be too small for the connected-region test.
// Search the signed residual with a 3x3 binomial filter. A single compact
// peak has to dominate other parts of the motif and survive a stricter
// per-impression vote. This pass runs only for close shape matches.
function fineDetail(a:Float32Array,b:Float32Array,frame:Scan){
  const delta=b.map((v,i)=>v-a[i]),smooth=new Float32Array(Size)
  let energy=0,peak=0,index=0
  for(let y=2;y<N-2;y++)for(let x=2;x<N-2;x++){
    const i=y*N+x
    let sum=0
    for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++)
      sum+=delta[i+v*N+u]*(2-Math.abs(u))*(2-Math.abs(v))
    const score=Math.abs(sum)/16
    smooth[i]=score;energy+=delta[i]**2
    if(score>peak){index=i;peak=score}
  }
  if(peak<.16)return
  const cx=index%N,cy=index/N|0
  for(let i=0;i<Size;i++){
    const distance=(i%N-cx)**2+((i/N|0)-cy)**2
    if(distance>12.25&&smooth[i]*1.95>=peak)return
  }
  const sign=Math.sign(delta[index]),ids:number[]=[]
  let power=0,mass=0
  for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++){
    const i=index+v*N+u
    if(sign*delta[i]<=Math.max(.11,peak*.37))continue
    ids.push(i);power+=delta[i]**2;mass+=sign*delta[i]
  }
  if(ids.length<3||power<energy*.24||mass<.9)return
  let support=0
  for(const spot of frame.spots){
    const offsets=atob(spot.difference)
    let amount=0
    for(const i of ids)amount+=sign*(delta[i]+(offsets.charCodeAt(i)-128)/127)
    if(amount>.58*mass)support++
  }
  if(support<=.8*frame.spots.length)return
  const weights=new Uint8Array(Size)
  for(const i of ids)weights[i]=Math.round(255*clamp(Math.abs(delta[i])*2))
  const direction=sign===1?'gain' as const:'loss' as const
  return {direction,support,mask:btoa(String.fromCharCode(...weights)),fine:true}
}
export function compareRoll(approved:Profile,current:Scan):Comparison{
  const count=current.spots.length
  const fail=(reason:Comparison['reason'],correlation=0):Comparison=>({state:'unrelated',reason,correlation,support:0,count})
  const profile=current.profile
  if(!profile||profile.tile.length!==768||approved.tile.length!==768)return fail('shape')
  if(approved.reverse!==profile.reverse)return fail('ground')
  const b=unpack(profile.tile)
  const reg=register(unpack(approved.tile),b,profile.aspect/approved.aspect,profile.aspect*approved.aspect)
  if(!reg)return fail('ratio')
  const {ref,fit,correlation}=reg
  if(correlation<.63)return fail('shape',correlation)
  const common={count,correlation,approved:encode(ref),transform:fit}
  const groups=regions(ref,b)
  const best=groups[0]
  // Genuine local wear should leave a recognisable motif outside the largest
  // changed region. Two rosettes can otherwise have a misleadingly high
  // whole-tile correlation while disagreeing across many petals.
  const excluded=new Set(best?.ids||[])
  let disagreement=0,ink=0,inside=0,outside=0
  let aa=0,bb=0,ab=0,ma=0,mb=0,n=0
  for(let i=0;i<Size;i++){
    const sq=(ref[i]-b[i])**2
    if(excluded.has(i)){inside+=sq;continue}
    outside+=sq
    aa+=ref[i]**2;bb+=b[i]**2;ab+=ref[i]*b[i];ma+=ref[i];mb+=b[i];n++
    if(Math.max(ref[i],b[i])>.20)ink++
    if(Math.abs(ref[i]-b[i])>.22)disagreement++
  }
  const spread=disagreement/Math.max(1,ink)
  if(ink<20||spread>.25||excluded.size>80)return fail('shape',correlation)
  const ambiguous=correlation<.92||spread>.15
  if(!ambiguous&&(!best||best.ids.length<5||best.score<1.72||inside<.34*(inside+outside))){
    const detail=fineDetail(ref,b,current)
    if(detail)return {...common,...detail,state:'repeat'}
  }
  if(best&&best.ids.length>=5&&best.score>=1.42){
    // Weakly printed areas may disagree almost everywhere but never reach
    // an absolute difference threshold. Check the structure outside the
    // proposed patch with a second, contrast-independent correlation.
    const rest=(ab-ma*mb/n)/Math.sqrt(Math.max(1e-10,(aa-ma*ma/n)*(bb-mb*mb/n)))
    if(rest<.85)return fail('shape',correlation)
    // Diffuse disagreement is more consistent with blur or a poor fit
    // than one broken edge. Ask for another photograph in that case.
    if(rest<.89||spread>.15||inside<.34*(inside+outside)||best.score<1.72)
      return {...common,state:'uncertain',reason:'agreement',support:0}
    // Reconstruct each aligned motif from its signed residual. A single local
    // blot cannot stand in for evidence across the entire panel.
    let support=0
    for(const spot of current.spots){
      const residual=atob(spot.difference)
      let energy=0
      for(const i of best.ids){
        const val=b[i]+(residual.charCodeAt(i)-128)/127
        energy+=best.sign*(val-ref[i])
      }
      if(energy>=.62*best.score+.06*best.ids.length)support++
    }
    const signed=new Uint8Array(Size)
    for(const i of best.ids)signed[i]=Math.floor(255*clamp(Math.abs(b[i]-ref[i])*2))
    const mask=btoa(String.fromCharCode(...signed))
    if(support>=Math.ceil(.68*count))return {...common,state:'repeat',direction:best.sign<0?'loss':'gain',mask,support}
    return {...common,state:'uncertain',reason:'agreement',support}
  }
  if(ambiguous)return {...common,state:'uncertain',reason:'agreement',support:0}
  return {...common,state:'similar',support:0}
}
