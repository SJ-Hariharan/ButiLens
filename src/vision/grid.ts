import { reduce, type Vec, type Field, clamp } from './field'
import { peaks, type Peak } from './correlation'

export type Stagger = 'none' | 'rows' | 'columns'
export interface Grid {
  u: Vec
  v: Vec
  stagger: Stagger
  strength: number
  centers: Vec[]
}
type Basis = Omit<Grid, 'centers'>
const len = (p: Vec) => Math.hypot(p.x, p.y)
const move = (p: Vec, q: Vec, k: number): Vec => ({ x: p.x+q.x*k, y: p.y+q.y*k })

/**
 * Work in cloth coordinates. A short translation may include a half step
 * along the other axis on staggered rows. Compare both interpretations.
 */
function fitBasis(candidates: Peak[], w: number, h: number): Basis | undefined {
  let best = -Infinity, answer: Basis | undefined
  for (const a of candidates) for (const raw of candidates) {
    const b = raw.y<0 ? { x:-raw.x, y:-raw.y, score:raw.score } : raw
    if (a.x<7 || b.y<7 || a.x>w*.408 || b.y>h*.408) continue
    if (a.x*b.y-a.y*b.x<45) continue
    for (const shift of [0, .5, -.5, 1, -1]) {
      const rows = Math.abs(shift)===.5
      const u = Math.abs(shift)===1 ? move(a,b,shift*.5) : { x:a.x, y:a.y }
      const v = rows ? move(b,a,shift) : { x:b.x, y:b.y }
      if (u.x<7 || v.y<7 || Math.abs(u.y)>u.x*.50 || Math.abs(v.x)>v.y*.50) continue
      const lu = len(u), lv = len(v), ratio = lu/lv
      const skew = Math.abs(u.x*v.x+u.y*v.y)/lu/lv
      if (ratio<.32 || ratio>3.1 || skew>.25) continue
      const min = Math.min(a.score,b.score)
      const strength = .5*min+.25*(a.score+b.score)
      const score = Math.log(strength)-.255*Math.log(lu*lv)-.50*skew-
        .09*Math.abs(Math.log(ratio))-.18*(Math.abs(u.y)/lu + Math.abs(v.x)/lv)-(shift ? .064 : 0)
      if (score>best) {
        best=score
        answer={ u,v, strength, stagger:shift===0 ? 'none' : rows ? 'rows' : 'columns' }
      }
    }
  }
  return answer
}

// Locate the quietest strip between motifs, preferring a valley with ink
// balanced around the middle of the cell. Phase is circular and in repeats.
function phase(coords: Float32Array, data: Float32Array) {
  const n=96, histogram=new Float64Array(n)
  for (let i=0; i<coords.length; i++) {
    const t=coords[i], bins=(t-Math.floor(t))*n
    const j=Math.floor(bins), k=bins-j
    const ink=data[i]**1.28
    histogram[j%n]+=ink*(1-k)
    histogram[(j+1)%n]+=ink*k
  }
  let best=Infinity, result=0
  for (let j=0; j<n; j++) {
    let cost=0
    for (let k=0; k<n; k++) {
      const d=Math.abs(((k-j+n+n/2)%n)/n-.5)
      cost+=histogram[k]*(d**2+2*d**4+Math.max(0,d-.35)**2*35)
    }
    if (cost<best) { best=cost; result=j/n }
  }
  return result
}

// A tall flower can interleave with the next row. Summing a whole row
// then places the seam through a petal. Measure the central stripe of
// the print against the gaps on either side in a two-row neighbourhood.
function centreStaggered(along:Float32Array,across:Float32Array,data:Float32Array,a:number,b:number) {
  const n=32,inside=new Float64Array(n*2),wi=new Float64Array(n*2)
  const edges=new Float64Array(n*2),we=new Float64Array(n*2)
  for(let i=0;i<along.length;i++){
    const x=along[i]-a,y=across[i]-b
    const d=Math.abs(x-Math.round(x))
    const p=2*(y/2-Math.floor(y/2+.5))
    const j=clamp(Math.floor((p+1)*n),0,2*n-1)
    if(d<.23){inside[j]+=data[i];wi[j]++}
    if(d>.32){edges[j]+=data[i];we[j]++}
  }
  const contrast=Array.from(inside,(v,i)=>v/Math.max(1,wi[i])-edges[i]/Math.max(1,we[i]))
  let best=-Infinity,offset=0,original=0
  for(let k=-7;k<=7;k++){
    let score=0
    for(let j=n/2+k;j<n*1.5+k;j++)score+=contrast[j]
    if(k===0)original=score
    const value=score-.003*k*k
    if(value>best){best=value;offset=k/n}
  }
  return best>original+.12 && original>1 ? offset : 0
}

function cellCenters(f: Field,{u,v,stagger}: Basis) {
  const det=u.x*v.y-u.y*v.x
  const xs=new Float32Array(f.data.length), ys=new Float32Array(f.data.length)
  for (let y=0,i=0;y<f.h;y++) for (let x=0;x<f.w;x++,i++) {
    xs[i]=((x+.5)*v.y-(y+.5)*v.x)/det
    ys[i]=((y+.5)*u.x-(x+.5)*u.y)/det
  }
  let dx=phase(xs,f.data), dy=phase(ys,f.data)
  if (stagger==='rows') {
    const x0=xs.slice()
    for (let i=0;i<xs.length;i++) xs[i]-=.5*(Math.round(ys[i]-dy)&1)
    dx=phase(xs,f.data)
    dy+=centreStaggered(x0,ys,f.data,dx,dy)
    for (let i=0;i<xs.length;i++) xs[i]=x0[i]-.5*(Math.round(ys[i]-dy)&1)
  } else if (stagger==='columns') {
    const y0=ys.slice()
    for (let i=0;i<ys.length;i++) ys[i]-=.5*(Math.round(xs[i]-dx)&1)
    dy=phase(ys,f.data)
    dx+=centreStaggered(y0,xs,f.data,dy,dx)
    for (let i=0;i<ys.length;i++) ys[i]=y0[i]-.5*(Math.round(xs[i]-dx)&1)
  }
  // Two coordinate systems can represent a half-drop lattice. A print
  // should lie *inside* its cell, not straddle two adjacent cells.
  let spill=0, mass=0
  for(let i=0;i<xs.length;i++) {
    const x=xs[i]-dx,y=ys[i]-dy
    const edge=Math.max(Math.abs(x-Math.round(x)),Math.abs(y-Math.round(y)))
    const weight=f.data[i]**1.25
    spill+=weight*clamp((edge-.35)/.15)
    mass+=weight
  }
  const centers: Vec[]=[]
  const kx=.438*(u.x+Math.abs(v.x)), ky=.438*(v.y+Math.abs(u.y))
  const bound=Math.ceil((f.w+f.h)/Math.min(len(u),len(v)))+2
  for (let j=-bound;j<=bound;j++) for (let i=-bound;i<=bound;i++) {
    const a=i+dx+(stagger==='rows' ? .5*(j&1) : 0)
    const b=j+dy+(stagger==='columns' ? .5*(i&1) : 0)
    const x=a*u.x+b*v.x, y=a*u.y+b*v.y
    if (x>=kx && y>=ky && x<=f.w-kx && y<=f.h-ky) centers.push({x,y})
  }
  return {centers,spill:spill/Math.max(mass,1)}
}

export function gridFor(f: Field): Grid | undefined {
  const small=reduce(f)
  const found=fitBasis(peaks(small),small.w,small.h)
  if (!found || found.strength<.255) return
  const scale = (p:Vec) => ({x:p.x*f.w/small.w, y:p.y*f.h/small.h})
  let basis={ ...found, u:scale(found.u), v:scale(found.v) }
  const mid=reduce(f,320)
  const smaller=(p:Vec)=>({x:p.x*mid.w/f.w,y:p.y*mid.h/f.h})
  const position=(b:Basis)=>cellCenters(mid,{...b,u:smaller(b.u),v:smaller(b.v)})
  let cells=position(basis)
  if(basis.stagger!=='none'){
    const k=basis.stagger==='rows' ? .5 : 2
    const alt:Basis={u:{x:basis.u.x*k,y:basis.u.y*k},
      v:{x:basis.v.x/k,y:basis.v.y/k},
      stagger:k===.5?'columns':'rows',strength:basis.strength}
    if (Math.min(len(alt.u),len(alt.v))>=18 && len(alt.u)<f.w*.46 && len(alt.v)<f.h*.46) {
      const other=position(alt)
      const prior=(b:Basis)=>.075*Math.abs(Math.log(len(b.u)/len(b.v)))
      if(other.spill+prior(alt)+.01<cells.spill+prior(basis)) {basis=alt;cells=other}
    }
  }
  if (Math.min(len(basis.u),len(basis.v)) < 21) return
  const centers=cells.centers.map(p=>({x:clamp(p.x/mid.w)*f.w,y:clamp(p.y/mid.h)*f.h}))
  return { ...basis, centers }
}
