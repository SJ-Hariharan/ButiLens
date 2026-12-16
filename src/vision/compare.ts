import { median, sample, type Field, type Vec } from './field'
import type { Grid } from './grid'

// Resolution of a normalized print. Padding lets us compensate for gentle
// hand placement differences without making a distinct missing patch vanish.
const N=24, P=4, D=N+2*P, SIZE=N*N
type Tile=Float32Array
interface Aligned {
  tile: Tile
  similarity: number
  dx: number
  dy: number
}
export interface Comparison {
  features: number[]
  center: Vec
  expected: Vec
  similarity: number
  contrastRatio: number
  difference: string
}

function patch(f:Field,c:Vec,u:Vec,v:Vec):Tile {
  const data=new Float32Array(D*D)
  const sx=u.x/N, sy=u.y/N, tx=v.x/N, ty=v.y/N
  const ax=.22*(sx+tx), ay=.22*(sy+ty), bx=.22*(sx-tx), by=.22*(sy-ty)
  for (let y=0,i=0;y<D;y++) for (let x=0;x<D;x++,i++) {
    const a=x+.5-D/2, b=y+.5-D/2
    const px=c.x-.5+a*sx+b*tx, py=c.y-.5+a*sy+b*ty
    data[i]=.25*(sample(f,px+ax,py+ay)+sample(f,px-ax,py-ay)+
      sample(f,px+bx,py+by)+sample(f,px-bx,py-by))
  }
  // Gentle low pass so that speckle, individual threads and JPEG edges
  // have less influence than a leaf or a gap in an impression.
  const smooth=data.slice()
  for(let y=1;y<D-1;y++) for(let x=1;x<D-1;x++) {
    const i=y*D+x
    smooth[i]=(4*data[i]+data[i-1]+data[i+1]+data[i-D]+data[i+D])/8
  }
  // A broad shadow adds a bias to every part of an impression. Use
  // lower quantiles in each quadrant to fit the remaining local ground.
  // Limit the slope so that part of a dark motif cannot erase itself.
  const base=[0,0,0,0]
  const temp=new Float32Array(N*N/4)
  for (let k=0;k<4;k++){
    let i=0
    const x0=P+(k%2)*N/2, y0=P+(k>>1)*N/2
    for(let y=y0;y<y0+N/2;y++)for(let x=x0;x<x0+N/2;x++)temp[i++]=smooth[y*D+x]
    base[k]=temp.sort()[Math.floor(temp.length*.13)]
  }
  const dc=(base[0]+base[1]+base[2]+base[3])*.25
  if(dc>.006) {
    const sx=Math.max(-.2,Math.min(.2,(base[1]+base[3]-base[0]-base[2])*.5))
    const sy=Math.max(-.2,Math.min(.2,(base[2]+base[3]-base[0]-base[1])*.5))
    for(let y=0,i=0;y<D;y++)for(let x=0;x<D;x++,i++){
      const plane=dc+2*(sx*(x+.5-D/2)+sy*(y+.5-D/2))/N
      smooth[i]=Math.max(0,smooth[i]-Math.max(0,plane*.94))
    }
  }
  return smooth
}

function cropped(patch:Tile,dx=0,dy=0) {
  const tile=new Float32Array(SIZE)
  for(let i=0;i<N;i++) {
    const k=(i+P+dy)*D+P+dx
    tile.set(patch.subarray(k,k+N),i*N)
  }
  return tile
}

function template(tiles:Tile[]) {
  const values=new Float32Array(tiles.length), t=new Float32Array(SIZE)
  for(let k=0;k<SIZE;k++) {
    for(let i=0;i<tiles.length;i++) values[i]=tiles[i][k]
    values.sort()
    t[k]=.5*(values[values.length>>1]+values[(values.length-1)>>1])
  }
  return t
}

function align(patch:Tile,ref:Tile):Aligned {
  let mean=0,energy=0
  for(const val of ref) { mean+=val; energy+=val*val }
  mean/=SIZE; energy-=mean*mean*SIZE
  let best=-Infinity, similarity=0, dx=0, dy=0
  for(let y=-P;y<=P;y++) for(let x=-P;x<=P;x++) {
    let sum=0, norm=0, product=0
    for(let j=0,i=0;j<N;j++) {
      const off=(j+y+P)*D+x+P
      for(let k=0;k<N;k++,i++) {
        const a=patch[off+k]
        sum+=a; norm+=a*a; product+=a*ref[i]
      }
    }
    const corr=(product-mean*sum)/Math.sqrt(Math.max(1e-10,energy*(norm-sum*sum/SIZE)))
    const score=corr-.0025*(x*x+y*y)
    if (score>best) { best=score; dx=x; dy=y; similarity=corr }
  }
  if (similarity<.26) dx=dy=0
  return {tile:cropped(patch,dx,dy),similarity,dx,dy}
}

function stats(a:Tile) {
  let mass=0, power=0, mx=0, my=0, edges=0
  for(let j=0,i=0;j<N;j++) for(let k=0;k<N;k++,i++) {
    const v=a[i]
    mass+=v
    power+=v*v
    mx+=v*v*k; my+=v*v*j
    if (j>0 && k>0) edges+=Math.abs(v-a[i-1])+Math.abs(v-a[i-N])
  }
  return { mass, power, mx:mx/(power+.001), my:my/(power+.001), edges }
}

function describe(a:Aligned,t:Tile) {
  const {tile:b}=a, s=stats(b), r=stats(t)
  let lost=0, added=0, present=0, absent=0, backdrop=0, overlap=0, full=0
  const blocks=new Float32Array(16)
  for(let y=0,i=0;y<N;y++) for(let x=0;x<N;x++,i++) {
    const x0=t[i], x1=b[i], diff=x1-x0
    if (diff<0) lost+=diff*diff
    else added+=diff*diff
    if (x0>.18) {
      present+=x0
      if (x1<x0*.33) absent+=x0
    } else backdrop+=x1*x1
    overlap+=x0*x1
    full+=x0>.15 && x1>x0*.72 ? x0 : 0
    blocks[Math.floor(y/6)*4+Math.floor(x/6)]+=diff
  }
  const e=r.power+.01, scale=r.mass+.1
  const features=[
    s.mass/scale, Math.sqrt(s.power/e), s.edges/(r.edges+.1),
    a.similarity, lost/e, added/e, absent/(present+.01),
    backdrop/e, overlap/e, full/(present+.01),
    Math.hypot(r.mx-s.mx,r.my-s.my)/N,
    Math.max(0,...blocks)/scale, -Math.min(0,...blocks)/scale,
    Math.hypot(a.dx,a.dy)/N,
    (s.power/(s.mass+.1))/(e/scale),
    Math.sqrt(Math.max(0,s.power-overlap*overlap/e)/e)
  ]
  return features
}

export function compare(f:Field,g:Grid) {
  const patches=g.centers.map(c=>patch(f,c,g.u,g.v))
  let t=template(patches.map(p=>cropped(p)))
  const first=patches.map(p=>align(p,t))
  t=template(first.map(p=>p.tile))
  const aligned=patches.map(p=>align(p,t))
  const raw=aligned.map(a=>describe(a,t))
  const keys=[0,1,2,3,5,6,8,10,15]
  const mid=keys.map(k=>median(raw.map(r=>r[k])))
  const mad=keys.map((k,j)=>median(raw.map(r=>Math.abs(r[k]-mid[j]))))
  const comparisons:Comparison[]=aligned.map((a,i)=>{
    const expected=g.centers[i]
    const center={
      x:expected.x+(a.dx*g.u.x+a.dy*g.v.x)/N,
      y:expected.y+(a.dx*g.u.y+a.dy*g.v.y)/N
    }
    const extra=keys.map((k,j)=>(raw[i][k]-mid[j])/(.06+mad[j]*1.4826))
    return {
      features:raw[i].concat(extra), center, expected,
      // Signed 24 x 24 aligned ink differences, packed one byte per cell.
      // This is an inspection aid, not a learned attention map.
      difference:btoa(String.fromCharCode(...Uint8Array.from(a.tile,(x,k)=>
        Math.round(128+Math.min(1,Math.max(-1,x-t[k]))*127)))),
      similarity:a.similarity, contrastRatio:raw[i][1]/Math.max(mid[1],.01)
    }
  })
  return { comparisons, typical:mid[3], typicalMass:stats(t).mass/SIZE, medianTile:t }
}
