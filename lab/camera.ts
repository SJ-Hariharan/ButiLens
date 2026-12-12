import type { Sim } from './simulator'
import { random } from '../src/swatch/cloth'
import { clamp } from '../src/vision/field'

/** A small projective warp, a diffuse shadow, and a mild
 * warm cast. Warp the known point labels with the exact forward transform. */
export function camera(sim:Sim, seed:number) {
  const r=random(seed^0x1553be21)
  const {width:w,height:h,data:src}=sim.photo
  const dst=new Uint8ClampedArray(src.length)
  const a=(r()-.5)*.19, b=(r()-.5)*.19, zoom=1.02
  const shadow=.06+r()*.2, y0=.06+r()*.67
  for(let y=0,p=0;y<h;y++)for(let x=0;x<w;x++,p+=4){
    const u=x/w-.5, v=y/h-.5, q=zoom-a*u-b*v
    const sx=clamp((u/q+.5)*w,0,w-1.001), sy=clamp((v/q+.5)*h,0,h-1.001)
    const i=sx|0,j=sy|0,dx=sx-i,dy=sy-j, k=(j*w+i)*4
    const coef=1-shadow*Math.exp(-((y/h-y0-.23*u)**2)*35)
    for(let c=0;c<3;c++){
      const top=src[k+c]*(1-dx)+src[k+c+4]*dx
      const bottom=src[k+c+w*4]*(1-dx)+src[k+c+w*4+4]*dx
      dst[p+c]=((1-dy)*top+dy*bottom)*coef*(1.04-c*.04)
    }
    dst[p+3]=255
  }
  for(const t of sim.truth) {
    const u=t.x/w-.5,v=t.y/h-.5
    const d=1+a*u+b*v
    t.x=(.5+u*zoom/d)*w
    t.y=(.5+v*zoom/d)*h
  }
  sim.photo={width:w,height:h,data:dst}
}
