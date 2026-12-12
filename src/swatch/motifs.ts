type Pen=CanvasRenderingContext2D
type Draw=(p:Pen)=>void
export type Style='neel'|'gul'|'sona'
export const swatches: Record<Style,{ground:string; primary:string; accent:string; draw:Draw}> = {
  neel:{ground:'#f3e5ca', primary:'#123962', accent:'#c84928', draw:sprig},
  gul:{ground:'#f9ecd0', primary:'#802b38', accent:'#b15a32', draw:rosette},
  sona:{ground:'#182f4a', primary:'#efc270', accent:'#dd8642', draw:palmette}
}

function stroke(p:Pen,d:string,color:string,size=1.6) {
  p.beginPath()
  const numbers=d.split(' ')
  while(numbers.length) {
    const op=numbers.shift()
    const next=()=>Number(numbers.shift())
    if(op==='M')p.moveTo(next(),next())
    if(op==='L')p.lineTo(next(),next())
    if(op==='Q')p.quadraticCurveTo(next(),next(),next(),next())
    if(op==='C')p.bezierCurveTo(next(),next(),next(),next(),next(),next())
    if(op==='Z')p.closePath()
  }
  if(size===0) {p.fillStyle=color; p.fill()}
  else {p.strokeStyle=color;p.lineWidth=size;p.lineCap='round';p.lineJoin='round';p.stroke()}
}
function circle(p:Pen,x:number,y:number,r:number,color:string){
  p.fillStyle=color;p.beginPath();p.arc(x,y,r,0,Math.PI*2);p.fill()
}
function mirror(p:Pen,draw:()=>void){
  p.save();draw();p.scale(-1,1);draw();p.restore()
}
function sprig(p:Pen) {
  const {primary:ink,accent:red,ground}=swatches.neel
  p.save()
  stroke(p,'M 0 38 C -4 20 2 -2 0 -18',ink,2.6)
  mirror(p,()=>{
    stroke(p,'M 0 30 C 7 17 14 15 25 16 M 0 16 Q 9 -2 22 0 M 1 -2 Q 8 -10 12 -9',ink,1.8)
    stroke(p,'M 4 21 C 10 6 17 8 24 8 L 20 12 Q 29 10 32 17 Q 19 12 14 18 L 14 15 Z',ink,0)
    stroke(p,'M 6 25 Q 19 11 31 23 Q 20 31 6 25 Z',ink,0)
    stroke(p,'M 4 6 C 7 -8 13 -6 16 -8 L 15 -5 Q 26 -7 27 3 C 17 -2 15 4 11 4 L 12 1 Z',ink,0)
    stroke(p,'M 3 -16 Q 14 -20 17 -12 Q 7 -13 1 -6 Z',ink,0)
    stroke(p,'M 6 24 Q 19 19 26 23 M 9 -1 Q 16 -5 22 -1',ground,1.1)
    stroke(p,'M 1 -20 C 4 -36 18 -43 17 -32 C 16 -26 9 -29 1 -20 Z',red,0)
    stroke(p,'M 4 -19 Q 16 -31 21 -26 Q 27 -20 18 -21 Q 10 -22 4 -19 Z',red,0)
    circle(p,21,-13,1.7,red)
    circle(p,25,4.8,1.25,ink)
    circle(p,9,32,1.45,ink)
    stroke(p,'M 0 37 Q 9 31 16 36 L 7 38 Z',ink,0)
  })
  stroke(p,'M 0 -20 C -8 -36 -5 -42 0 -42 C 6 -42 6 -32 0 -20 Z',red,0)
  circle(p,0,-16.5,3.5,ink)
  circle(p,0,-16.5,1.25,ground)
  p.restore()
}
function rosette(p:Pen) {
  const {primary:ink,accent,ground}=swatches.gul
  p.save()
  for(let i=0;i<8;i++){
    p.rotate(Math.PI/4)
    stroke(p,'M 0 -9 C -12 -16 -9 -23 -5 -22 Q -6 -30 0 -32 Q 6 -30 5 -22 C 9 -23 12 -16 0 -9 Z',ink,0)
    stroke(p,'M 0 -12 L 0 -27 M 0 -15 L -4 -19 M 0 -15 L 4 -19',ground,1.15)
    p.save();p.rotate(Math.PI/8)
    stroke(p,'M 0 -21 Q 8 -29 0 -38 Q -8 -29 0 -21',accent,0)
    circle(p,0,-30,2.1,ground)
    circle(p,0,-40,1.4,ink)
    p.restore()
    circle(p,0,-36,1.8,ink)
  }
  circle(p,0,0,9,ink);circle(p,0,0,6,ground);circle(p,0,0,4,accent);circle(p,0,0,1.6,ink)
  p.restore()
}
function palmette(p:Pen) {
  const {primary:gold,accent,ground}=swatches.sona
  p.save()
  mirror(p,()=>{
    stroke(p,'M 0 39 C 9 39 37 17 27 -9 C 25 -22 8 -27 0 -40',gold,2.5)
    stroke(p,'M 1 30 Q 21 22 23 4 Q 5 12 1 30 M 1 14 Q 17 7 22 -8 Q 5 -7 1 14 M 1 -5 Q 18 -10 11 -19 Q 0 -18 1 -5',gold,0)
    stroke(p,'M 1 29 Q 12 16 18 13 M 1 13 Q 9 1 16 -3',ground,.9)
    for(let i=0;i<5;i++) circle(p,32+2*Math.sin(i),i*6-7,1.65,gold)
    circle(p,21,-17,1.8,accent)
  })
  stroke(p,'M 0 -12 Q -13 -21 0 -32 Q 13 -21 0 -12',accent,0)
  circle(p,0,-21,2.5,gold)
  p.restore()
}
