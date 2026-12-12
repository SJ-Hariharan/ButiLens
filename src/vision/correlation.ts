import { clamp, type Field } from './field'

/** In-place radix-2 transform. Each pass operates on one row or one column. */
function fft(a: Float64Array, b: Float64Array, n: number, start: number, stride: number, inverse: boolean) {
  for (let i=1, j=0; i<n; i++) {
    let bit=n>>1
    while (j & bit) { j ^= bit; bit >>= 1 }
    j |= bit
    if (i < j) {
      const u=start+i*stride, v=start+j*stride, x=a[u], y=b[u]
      a[u]=a[v]; b[u]=b[v]; a[v]=x; b[v]=y
    }
  }
  for (let size=2; size<=n; size*=2) {
    const theta=(inverse ? 2 : -2)*Math.PI/size
    const c=Math.cos(theta), s=Math.sin(theta)
    for (let offset=0; offset<n; offset+=size) {
      let wr=1, wi=0
      for (let k=0; k<size/2; k++) {
        const u=start+(offset+k)*stride, v=u+size/2*stride
        const x=a[v]*wr-b[v]*wi, y=b[v]*wr+a[v]*wi
        a[v]=a[u]-x; b[v]=b[u]-y
        a[u]+=x; b[u]+=y
        const next=wr*c-wi*s
        wi=wr*s+wi*c; wr=next
      }
    }
  }
}

export interface Peak { x: number; y: number; score: number }
export function peaks(f: Field): Peak[] {
  // Zero padding prevents correlation wrapping back into the search window.
  const {w,h,data}=f
  const W = 2**Math.ceil(Math.log2(w*1.5+2)), H = 2**Math.ceil(Math.log2(h*1.5+2))
  const re = new Float64Array(W*H), im = new Float64Array(W*H)
  const iw = w+1, sum = new Float64Array(iw*(h+1))
  const mean=data.reduce((a,b)=>a+b,0)/data.length
  for (let y=0; y<h; y++) {
    let energy=0
    for (let x=0; x<w; x++) {
      const v = data[y*w+x]-mean
      re[y*W+x]=v
      energy+=v*v
      sum[(y+1)*iw+x+1]=sum[y*iw+x+1]+energy
    }
  }
  const pass = (inv: boolean) => {
    for (let y=0; y<H; y++) fft(re,im,W,y*W,1,inv)
    for (let x=0; x<W; x++) fft(re,im,H,x,W,inv)
  }
  pass(false)
  for (let i=0; i<re.length; i++) { re[i]=re[i]**2+im[i]**2; im[i]=0 }
  pass(true)
  const box = (x: number,y: number,x1: number,y1: number) =>
    sum[y1*iw+x1]+sum[y*iw+x]-sum[y1*iw+x]-sum[y*iw+x1]
  const corr=(x: number,y: number) => {
    const a=Math.max(x,0), b=Math.max(y,0), c=Math.max(-x,0), d=Math.max(-y,0)
    const norm=Math.sqrt(box(a,b,w-c,h-d)*box(c,d,w-a,h-b))
    return re[((y+H)%H)*W+(x+W)%W]/Math.max(1e-8,norm*W*H)
  }
  // Parabolic interpolation avoids snapping the period to an integer bin.
  const delta=(lo:number,mid:number,hi:number) =>
    clamp(.5*(lo-hi)/(lo-2*mid+hi || 1),-.5,.5)
  const list: Peak[]=[]
  for (let y=-Math.floor(h*.45);y<=h*.45;y++) for (let x=0;x<=w*.45;x++) {
    if (x*x+y*y<54 || (!x && y<0)) continue
    const s=corr(x,y)
    if (s<.20) continue
    const a=corr(x-1,y), b=corr(x+1,y), c=corr(x,y-1), d=corr(x,y+1)
    if (s<Math.max(a,b,c,d,corr(x+1,y+1),corr(x+1,y-1),corr(x-1,y+1),corr(x-1,y-1))) continue
    list.push({ x:x+delta(a,s,b), y:y+delta(c,s,d), score:s })
  }
  return list.sort((a,b)=>b.score-a.score).slice(0,80)
}
