import { clamp, median, reduce, type Field, type Vec } from './field'
import type { Grid } from './grid'

/**
 * A global translation can describe the lower rows of a cloth but skip a
 * stretched row near the top. Recover a second candidate by finding bands
 * of ink across the width and estimating the horizontal offset of each.
 * Only use it when row spacing and offsets still agree with the global grid.
 */
export function fitRows(field:Field,initial:Grid):Grid|undefined{
  if(initial.stagger==='columns')return
  const f=reduce(field,320),{w,h}=f,kx=w/field.w,ky=h/field.h
  const angle=Math.atan2(initial.u.y*ky,initial.u.x*kx)
  const c=Math.cos(angle),s=Math.sin(angle),period=Math.hypot(initial.u.x*kx,initial.u.y*ky)
  const step=initial.v.y*ky*c-initial.v.x*kx*s
  if(step<12||period<14)return
  const xs=new Float32Array(f.data.length),ys=new Float32Array(f.data.length)
  const energy=new Float32Array(f.data.length),sum=new Float64Array(h+1)
  for(let j=0,i=0;j<h;j++)for(let k=0;k<w;k++,i++){
    const a=k+.5-w/2,b=j+.5-h/2
    xs[i]=c*a+s*b+w/2;ys[i]=c*b-s*a+h/2
    const y=Math.floor(ys[i]),e=f.data[i]**1.5
    energy[i]=e
    if(y>=0&&y<h)sum[y+1]+=e
  }
  for(let i=1;i<=h;i++)sum[i]+=sum[i-1]
  const at=(p:number)=>sum[clamp(Math.round(p),0,h)]
  const integral=(p:number,r:number)=>(at(p+step*r)-at(p-step*r))/(2*r*step)
  // Score a central ink band against the two inter-row gaps.
  const candidates:{y:number,w:number}[]=[]
  for(let y=Math.ceil(step*.34);y<h-step*.34;y++){
    const w=integral(y,.31)-.47*(integral(y-.54*step,.109)+integral(y+.54*step,.109))
    if(w>0)candidates.push({y,w})
  }
  candidates.sort((a,b)=>b.w-a.w)
  const bands:number[]=[]
  for(const {y,w} of candidates){
    if(w<candidates[0].w*.25)break
    if(bands.every(centre=>Math.abs(centre-y)>step*.7))bands.push(y)
  }
  bands.sort((a,b)=>a-b)
  if(bands.length<3)return
  const distances=bands.slice(1).map((y,j)=>y-bands[j])
  if(distances.some(d=>d/step>1.6||d/step<.73))return
  const pitch=median(distances)
  if(pitch<.76*step||pitch>1.37*step)return
  const centers:Vec[]=[]
  let previous=0
  for(const [j,y] of bands.entries()){
    let mx=0,my=0,total=0
    for(let i=0;i<energy.length;i++){
      const q=Math.abs(ys[i]-y)/Math.min(pitch,step*1.2)
      if(q>.51)continue
      const weight=energy[i]*clamp((.51-q)/.2)
      const a=2*Math.PI*xs[i]/period
      mx+=weight*Math.cos(a);my+=weight*Math.sin(a);total+=weight
    }
    if(Math.hypot(mx,my)<.12*total)return
    const origin=Math.atan2(my,mx)/(2*Math.PI)
    const offset=origin-previous-(initial.stagger==='rows'?.5:0)
    if(j>0&&Math.abs(offset-Math.round(offset))>.32)return
    previous=origin
    for(let r=-2;r<w/period+3;r++){
      const a=(r+origin)*period-w/2,b=y-h/2
      const x0=c*a-s*b+w/2,y0=c*b+s*a+h/2
      const ax=.415*(period*c+Math.abs(pitch*s)),ay=.415*(pitch*c+Math.abs(period*s))
      if(x0>=ax&&y0>=ay&&x0<=w-ax&&y0<=h-ay)centers.push({x:x0/kx,y:y0/ky})
    }
  }
  if(centers.length<Math.max(8,initial.centers.length*.65)||centers.length>Math.min(130,initial.centers.length*1.45))return
  return {...initial,v:{x:-s*pitch/kx,y:c*pitch/ky},centers}
}
