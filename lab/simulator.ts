/**
 * Independent synthetic family for supervised learning and stress tests.
 * No app demonstration stamps or archival images enter this generator.
 */
import { createCanvas, type SKRSContext2D } from '@napi-rs/canvas'
import { random } from '../src/swatch/cloth'
import type { Photo, Vec } from '../src/vision/field'

export const classes=['usual','missing','faint','partial','extra'] as const
export type Label=typeof classes[number]
export type Truth=Vec & { label:Label }
export type Sim={ photo:Photo; truth:Truth[]; step:number; variant:number; dark:boolean; stagger:boolean }
type Dice=()=>number

function motif(r:Dice,kind:number,ink:string,base:string) {
  const c=createCanvas(120,120),p=c.getContext('2d')
  p.translate(60,60)
  p.fillStyle=p.strokeStyle=ink
  p.lineJoin='round';p.lineCap='round'
  const spot=(x:number,y:number,w:number,h:number,a:number,color:string)=>{
    p.fillStyle=color;p.beginPath();p.ellipse(x,y,w,h,a,0,Math.PI*2);p.fill()
  }
  const line=(a:number,b:number,c:number,d:number,w:number)=>{
    p.beginPath();p.moveTo(a,b);p.lineTo(c,d);p.lineWidth=w;p.stroke()
  }
  const n=4+Math.floor(r()*6), fat=5+r()*6, length=11+r()*8
  const h=22+r()*6
  if(kind===0){
    for(let i=0;i<n;i++){
      spot(0,h,fat,length,0,ink)
      spot(0,h,Math.max(1,fat*.32),length*.53,0,base)
      p.rotate(Math.PI*2/n)
    }
    spot(0,0,10,10,0,ink); spot(0,0,6,6,0,base)
  } else if(kind===1) {
    const n=2+Math.floor(r()*3)
    line(0,-35,0,40,4)
    for(let t=0;t<n;t++)for(const side of [-1,1]){
      const y=-21+46*t/(n-1)
      const a=.4+r()*.5
      line(0,y+10,side*20,y,4)
      spot(side*22,y,14+r()*4,fat*.68,-side*a,ink)
      spot(side*26,y-3,7,1.4,-side*a,base)
    }
    spot(0,-34,8,fat,0,ink)
    spot(0,33,8,7,0,ink)
  } else if(kind===2) {
    for(let t=0;t<4;t++){
      line(-37,-32,0,-42,3+r()*5)
      line(0,-42,32,-37,3+r()*5)
      line(0,-27,0,-9,6)
      spot(-17,-19,9,fat,.2,ink)
      spot(-17,-19,3,3,.2,base)
      p.rotate(Math.PI/2)
    }
    spot(0,0,fat,fat,0,ink)
  } else if(kind===3) {
    // Offset strokes and dots with no rotational symmetry.
    for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
      if(i*i+j*j>7||r()<.23)continue
      spot(16*i,16*j,3+r()*6,3+r()*7,r()*Math.PI,ink)
    }
    line(-28,25,21,-30,2+r()*5)
    line(-26,-22,35,25,2+r()*5)
  } else if(kind===5) {
    // Test-only asymmetric mango with a curved spine, veins and spots.
    p.lineWidth=4+r()*3
    p.beginPath();p.moveTo(-25,25);p.bezierCurveTo(-49,-8,-6,-3,8,-41)
    p.bezierCurveTo(44,-7,36,38,1,39);p.bezierCurveTo(-9,41,-20,36,-25,25);p.stroke()
    p.lineWidth=3.5;p.beginPath();p.moveTo(-21,24);p.bezierCurveTo(0,21,8,4,10,-21);p.stroke()
    for(let i=0;i<4;i++){
      spot(-15+i*6,12-i*8,fat*.44,3.1,-.18,ink)
      spot(1+i*6,27-i*9,fat*.6,3.5,.44,ink)
    }
    spot(-29,-27,8,fat,-.64,ink);spot(-14,-34,5,9,.43,ink)
  } else if(kind===6) {
    // Test-only angular blossom inside a broken diamond.
    for(let i=0;i<4;i++){
      line(-34,-8,-5,-40,3+r()*4)
      line(0,-28,-10,-12,4);line(-10,-12,1,-4,4)
      line(1,-4,9,-12,4);line(9,-12,0,-28,4)
      spot(-27,-31,fat*.48,5,0,ink)
      p.rotate(Math.PI/2)
    }
    spot(0,0,7,7,0,ink)
  } else {
    // A distinct curved motif family reserved for evaluation.
    const l=3+r()*4
    for(let i=0;i<3;i++) {
      p.lineWidth=l
      p.beginPath();p.moveTo(1,2);p.bezierCurveTo(52,-23,20,-58,-6,-30)
      p.bezierCurveTo(-11,-13,20,-16,12,-32);p.stroke()
      spot(31,-12,5,fat,.2,ink)
      p.rotate(Math.PI*2/3)
    }
    spot(0,0,fat,fat,0,ink)
  }
  return c
}

function imprint(p:SKRSContext2D, stamp:ReturnType<typeof motif>, ink:string, label:Label, r:Dice) {
  if(label==='missing') return
  if(label==='faint') p.globalAlpha*=.18+r()*.42
  if(label==='partial'){
    const angle=r()*Math.PI*2
    p.rotate(angle)
    const end=-11+r()*26
    p.beginPath();p.moveTo(-64,-64);p.lineTo(64,-64);p.lineTo(64,end)
    p.lineTo(27,end+3);p.lineTo(11,end-4);p.lineTo(-28,end+3);p.lineTo(-64,end)
    p.clip();p.rotate(-angle)
  }
  p.drawImage(stamp,-60,-60)
  if(label==='extra'){
    p.rotate(r()*Math.PI*2)
    p.fillStyle=ink
    const u=r()*19,v=r()*23
    p.beginPath();p.ellipse(u,v,14+r()*16,10+r()*13,r(),0,Math.PI*2);p.fill()
    p.beginPath();p.ellipse(u+13,v-12,7+r()*6,4+r()*7,r(),0,Math.PI*2);p.fill()
  }
}

export type RollTreatment={exposureSeed:number;change:'stable'|'loss'|'gain'|'other';motif?:5|6;tiny?:boolean}
function changeBlock(stamp:ReturnType<typeof motif>,seed:number,mode:'loss'|'gain',ink:string,tiny=false){
  const ctx=stamp.getContext('2d')
  const pixels=ctx.getImageData(0,0,120,120).data
  const dice=random((seed^0x13c551)+4321)
  // Place the same local patch on the physical stamp before compositing any
  // impression. Choose an inked site for loss or a mostly empty one for gain.
  const radius=tiny?6+4*dice():14+5*dice()
  let x=60,y=60,score=-Infinity
  for(let j=0;j<40;j++){
    const ang=dice()*Math.PI*2,r=18+18*dice()
    const u=Math.round(60+Math.cos(ang)*r),v=Math.round(60+Math.sin(ang)*r)
    let filled=0
    for(let a=-16;a<=16;a+=2)for(let b=-16;b<=16;b+=2){
      if(a*a+b*b>radius*radius)continue
      if(pixels[4*((v+b)*120+u+a)+3]>120)filled++
    }
    const quality=(mode==='loss'?filled:-filled)+dice()*28
    if(quality>score){x=u;y=v;score=quality}
  }
  ctx.save();ctx.resetTransform();ctx.beginPath()
  ctx.ellipse(x,y,radius,radius*.88,dice()*Math.PI,0,Math.PI*2)
  if(mode==='loss'){ctx.clip();ctx.clearRect(0,0,120,120)}
  else{ctx.fillStyle=ink;ctx.fill()}
  ctx.restore()
}
export function simulate(seed:number, howMany=2, holdout=false,paired?:RollTreatment): Sim {
  let r=random(Math.imul(seed,0x9e3779b1)>>>0)
  const cols=4+Math.floor(r()*4), rows=4+Math.floor(r()*4)
  const dark=r()<.24, variant=paired?.motif??(holdout?4:Math.floor(r()*4))
  const stagger=r()<.32
  const color=dark?'#ecbe66':r()<.65?'#193958':'#953a31', base=dark?'#19304b':'#f1e7ca'
  const w=320+Math.floor(r()*130), h=Math.round(w*(.78+r()*.38))
  const alt=paired?.change==='other'
  const other=paired?.motif===undefined?(variant+1)%4:Math.floor(seed/7)%5
  const c=createCanvas(w,h), p=c.getContext('2d'), stamp=motif(r,alt?other:variant,color,base)
  let size=.9
  if(paired){
    if(paired.change==='loss'||paired.change==='gain')changeBlock(stamp,seed,paired.change,color,paired.tiny)
    size=.77+r()*.31
    r=random(Math.imul(paired.exposureSeed,0x5347d72b)>>>0)
  }
  const tw=w/cols, th=h/rows
  p.fillStyle=base;p.fillRect(0,0,w,h)
  const yaw=(r()-.5)*.29, sx=(r()-.5)*.068, sy=(r()-.5)*.056
  const strength=.73+r()*.27
  if(!paired)size=.77+r()*.31
  const jitter=.025+r()*.06
  const offsetX=(r()-.5)*.49, offsetY=(r()-.5)*.46
  const skew=(r()-.5)*.06
  const truth:Truth[]=[]
  const slots=[] as {x:number;y:number}[]
  for(let j=-2;j<rows+2;j++)for(let i=-2;i<cols+2;i++){
    const x=(i+.5+(stagger ? .5*(j&1):0)+offsetX)*tw-w/2, y=(j+.5+offsetY)*th-h/2
    const u=x*(1+skew*y/h)+sx*y, v=y+sy*x
    slots.push({x:w/2+u*Math.cos(yaw)-v*Math.sin(yaw),y:h/2+u*Math.sin(yaw)+v*Math.cos(yaw)})
  }
  // Defects are intentionally placed in the interior. Other slots may be
  // clipped by the frame and are not labeled as defects in the simulator.
  const active=slots.filter(({x,y})=>Math.min(x,w-x)>tw*.88 && Math.min(y,h-y)>th*.88)
  const bad=new Map<Vec,Label>()
  for(let n=0;n<howMany && active.length;n++)
    bad.set(active.splice(Math.floor(r()*active.length),1)[0],classes[1+(seed+n)%4])
  for(const s of slots){
    const label=bad.get(s)??'usual'
    p.save()
    const x=s.x+(r()-.5)*tw*jitter, y=s.y+(r()-.5)*th*jitter
    p.translate(x,y);p.rotate(yaw+(r()-.5)*.17)
    p.scale(tw/120*size*(.965+r()*.07),th/120*size*(.965+r()*.07))
    p.globalAlpha=strength*(.81+r()*.19)
    imprint(p,stamp,color,label,r);p.restore()
    if(s.x>=0 && s.x<w && s.y>=0 && s.y<h)truth.push({...s,label})
  }
  const photo=p.getImageData(0,0,w,h)
  const amplitude=r()*19+5, slope=(r()-.5)*.31, illum=r()*18
  for(let y=0,k=0;y<h;y++){
    const strand=(r()-.5)*8
    for(let x=0;x<w;x++,k+=4) {
      const delta=(r()-.5)*amplitude+strand+illum*Math.sin((x+y)*.013)+slope*(x/w-.5)*180
      for(let channel=0;channel<3;channel++)photo.data[k+channel]+=delta
    }
  }
  return {photo, truth, step:Math.min(tw,th),variant,dark,stagger}
}

export function nearest(point:Vec, sim:Sim) {
  let best=sim.step*.36, answer:Truth|undefined
  for(const t of sim.truth) {
    const d=Math.hypot(point.x-t.x,point.y-t.y)
    if(d<best){answer=t;best=d}
  }
  return answer
}
