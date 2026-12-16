import { swatches, type Style } from './motifs'

export type Change='missing'|'faint'|'partial'|'extra'
export type Marks = Partial<Record<number,Change>>
export const side=5
export const clothSize=850
export function random(seed:number) {
  let state=seed>>>0
  return () => {
    state ^= state<<13; state ^= state>>>17; state ^= state<<5
    return (state>>>0)/4294967296
  }
}
export const presets:Record<Style,Marks> = {
  neel: { 8:'partial',16:'faint' },
  gul: { 17:'missing' },
  sona: { 6:'extra',18:'missing' }
}

/**
 * Original, deterministic practice textiles. Editing a print only affects
 * these pixels. No edit history, seed, row count or style reaches the worker.
 */
export type BlockChange='left'|'right'|'crown'|'smear'|'none'
export function paintCloth(p:CanvasRenderingContext2D,style:Style,marks:Marks,seed=3572,block:BlockChange='none') {
  const rand=random(seed), {primary,draw,ground}=swatches[style]
  const w=p.canvas.width, h=p.canvas.height, tw=w/side, th=h/side
  p.fillStyle=ground;p.fillRect(0,0,w,h)
  for(let row=0;row<side;row++) for(let col=0;col<side;col++){
    const index=row*side+col, change=marks[index]
    p.save()
    p.translate((col+.5+(rand()-.5)*.033)*tw,(row+.5+(rand()-.5)*.031)*th)
    p.rotate((rand()-.5)*.065)
    p.scale(tw/100,th/100)
    p.globalAlpha=(.9+rand()*.099)*(change==='faint' ? .34 : 1)
    if(change==='partial') {
      p.beginPath();p.moveTo(-50,-51);p.lineTo(50,-51);p.lineTo(50,-17)
      p.bezierCurveTo(26,-13,17,7,6,4)
      p.lineTo(0,14);p.lineTo(-8,17);p.lineTo(-19,35);p.lineTo(-50,40)
      p.clip()
    }
    if(change!=='missing'){
      draw(p)
      // Simulate damage to the printing block itself, in motif coordinates.
      // Every impression is affected, independent of local edits.
      if(block!=='none'){
        p.globalAlpha=1
        p.fillStyle=block==='smear'?primary:ground
        p.beginPath()
        if(block==='left'||block==='right') {
          if(block==='left')p.scale(-1,1)
          p.moveTo(3,19);p.bezierCurveTo(1,24,7,33,14,32)
          p.lineTo(36,29);p.lineTo(37,17);p.lineTo(24,19)
          p.lineTo(16,18);p.lineTo(6,21);p.closePath()
          if(block==='left')p.scale(-1,1)
        }else if(block==='crown')p.ellipse(0,-34,7,11,0,0,Math.PI*2)
        else p.ellipse(25,-16,9,13,.35,0,Math.PI*2)
        p.fill()
      }
    }
    if(change==='extra'){
      p.fillStyle=primary
      p.beginPath();p.moveTo(-16,11)
      p.bezierCurveTo(-25,-14,-43,-31,-24,-33)
      p.bezierCurveTo(-3,-33,-13,-23,12,-16)
      p.bezierCurveTo(26,-12,36,5,24,15)
      p.bezierCurveTo(-2,12,2,18,-16,11);p.fill()
      p.beginPath();p.ellipse(-31,-26,5,8,-.23,0,7);p.fill()
      p.beginPath();p.ellipse(-40,-35,2.4,3.4,-.23,0,7);p.fill()
    }
    p.restore()
  }
  // A woven surface, grain in the ink and low-frequency lighting variation.
  const img=p.getImageData(0,0,w,h),d=img.data
  const base=[1,3,5].map(i=>parseInt(ground.slice(i,i+2),16))
  const threads=Array.from({length:w},()=>rand()*8-4)
  for(let y=0,i=0;y<h;y++) {
    const row=rand()*9-4
    for(let x=0;x<w;x++,i+=4){
      const grain=rand(), light=.99+.035*Math.cos(x*.007+y*.009)+.01*Math.sin(y*.037)
      const weave=row+threads[x]+(rand()-.5)*17+
        Math.sin(.92*(x+y))*(y%4-2)+3*Math.cos(x*2.2)*Math.sin(y*2.3)
      const mix=grain<.047 ? rand()*.69 : .055*(grain-.3)
      for(let j=0;j<3;j++)d[i+j]=(d[i+j]*(1-mix)+base[j]*mix)*light+weave
    }
  }
  p.putImageData(img,0,0)
}
