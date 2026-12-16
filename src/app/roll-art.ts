import type {Entry} from './session'
import type {Alignment,Comparison} from '../vision/roll'
import {unpack} from '../vision/roll'

type Pen=CanvasRenderingContext2D
/** Invert the fitted lattice so a real stamp can be displayed upright.
 * The optional transform registers the approved stamp to the latest one. */
export function drawStamp(p:Pen,source:HTMLImageElement,entry:Entry,index:number,fit?:Alignment) {
  const {u,v,spots}=entry.scan,center=spots[index].aligned||spots[index]
  const w=p.canvas.width,h=p.canvas.height,d=u.x*v.y-v.x*u.y
  p.fillStyle='#f4ecd9';p.fillRect(0,0,w,h);p.save()
  p.translate(w/2,h*.523)
  // Include a small band of surrounding cloth so the ring at a flower's
  // outside tip is visible even on small displays and printed reports.
  p.scale(.93,.93)
  if(fit){
    p.scale(1/fit.sx,1/fit.sy)
    p.translate(-fit.dx*w/24,-fit.dy*h/24)
    p.rotate(fit.turn*Math.PI*.5)
  }
  p.transform(w*v.y/d,-h*u.y/d,-w*v.x/d,h*u.x/d,0,0)
  p.translate(-center.x,-center.y)
  p.drawImage(source,0,0)
  p.restore()
}
export function maskBounds(mask:string){
  const a=atob(mask)
  let top=24,left=24,right=0,bottom=0
  for(let i=0;i<a.length;i++)if(a.charCodeAt(i)>0){
    const x=i%24,y=i/24|0
    left=Math.min(left,x);top=Math.min(top,y)
    right=Math.max(right,x+1);bottom=Math.max(bottom,y+1)
  }
  return {x:(left+right)/48,y:(top+bottom)/48,rx:(right-left+2.8)/48,ry:(bottom-top+2.8)/48}
}
export function ring(p:Pen,result?:Comparison){
  if(!result?.mask)return
  const {x,y,rx,ry}=maskBounds(result.mask)
  const w=p.canvas.width,h=p.canvas.height
  p.save();p.translate(w*.035,h*.058);p.scale(.93,.93)
  p.beginPath();p.ellipse(x*w,y*h,rx*w,ry*h,0,0,Math.PI*2)
  p.lineWidth=w*.032;p.strokeStyle='rgba(255,255,255,.9)';p.stroke()
  p.lineWidth=w*.016;p.strokeStyle=result.direction==='loss'?'#c24a21':'#175ca3';p.stroke();p.restore()
}
export function drawMap(p:Pen,current:Entry,result:Comparison){
  const ref=unpack(result.approved!)
  const now=unpack(current.scan.profile!.tile)
  const mask=result.mask?atob(result.mask):''
  const size=p.canvas.width/24
  p.fillStyle='#f7f2e6';p.fillRect(0,0,p.canvas.width,p.canvas.height)
  for(let i=0;i<576;i++){
    const v=mask.charCodeAt(i)
    p.fillStyle=v?(result.direction==='loss'?'#bd411c':'#155dac'):'#112b4f'
    p.globalAlpha=v?Math.max(.6,v/255):Math.min(1,.4*Math.max(now[i],ref[i]))
    p.fillRect(i%24*size,(i/24|0)*size,Math.ceil(size),Math.ceil(size))
  }
  p.globalAlpha=1
}
