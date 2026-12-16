import { canvas,flags,loadImage,sourceName,type Entry,type Translate } from './session'
import {areaName,categoryName} from './labels'
export async function makeReport(entry:Entry,t:Translate,hindi:boolean) {
  await document.fonts.ready
  const image=await loadImage(entry.image)
  const {scan}=entry, marks=flags(entry)
  const scale=Math.min(1080/scan.width,1060/scan.height)
  const w=scan.width*scale,h=scan.height*scale, left=(1200-w)/2, top=304
  const sheet=canvas(1200,top+h+224+72*marks.length),p=sheet.getContext('2d')!
  const navy='#192c51',gray='#47566c',rust='#ad3a23',cream='#faf7ef',green='#176147'
  const line=(word:string,x:number,y:number,size=34,weight=500,color=navy,maxWidth=1080)=>{
    p.fillStyle=color
    p.font=weight+' '+size+'px "DM Sans", "Noto Sans Devanagari", sans-serif'
    p.fillText(word,x,y,maxWidth)
  }
  p.fillStyle=cream;p.fillRect(0,0,sheet.width,sheet.height)
  p.fillStyle=navy;p.fillRect(0,0,1200,95)
  line('ButiLens',60,65,45,750,cream)
  line(t('PRINT CHECK','छपाई की जाँच'),816,61,27,700,'#f7ca72',316)
  const time=new Date(entry.timestamp).toLocaleString(hindi?'hi-IN':'en-IN',{dateStyle:'medium',timeStyle:'short'})
  line(entry.name||sourceName(entry,t),60,165,52,700)
  line((entry.name?sourceName(entry,t)+'    /    ':'')+time,60,216,30,500,gray)
  line(t(scan.spots.length+' repeats checked',scan.spots.length+' बूटे जाँचे')+'    ·    '+
    t(marks.length+' marked',marks.length+' निशान')+'    ·    '+scan.ms+' ms',60,266,31,600,navy)
  p.drawImage(image,left,top,w,h)
  const r=Math.min(23,Math.min(scan.u.x,scan.v.y)*scale*.3)
  marks.forEach((index,i)=>{
    const x=left+scan.spots[index].x*scale,y=top+scan.spots[index].y*scale
    const color=entry.decisions[index]==='keep'?green:rust
    p.beginPath();p.arc(x,y,r,0,Math.PI*2)
    p.fillStyle=color;p.fill();p.strokeStyle='white';p.lineWidth=3;p.stroke()
    p.textAlign='center';line(String(i+1),x,y+r*.37,r*1.08,750,'white',r*1.6);p.textAlign='left'
  })
  const y0=top+h+55
  marks.forEach((idx,i)=>{
    const state=entry.decisions[idx], y=y0+72*i
    line(String(i+1).padStart(2,'0'),60,y,32,700,gray)
    const kind=scan.spots[idx].kind
    line(kind==='usual'?t('Manually marked','हाथ से चुना'):categoryName(kind,t),146,y,32,600,navy,369)
    line(areaName(scan,idx,t),540,y,29,500,gray,279)
    p.textAlign='right'
    line(state==='keep'?t('Keep','स्वीकार'):state==='check'?t('Check again','फिर जाँचें'):t('Undecided','बाकी'),1140,y,32,650,state==='keep'?green:state==='check'?rust:gray,294)
    p.textAlign='left'
    p.fillStyle='#d6d4c9';p.fillRect(60,y+22,1080,2)
  })
  const end=y0+72*marks.length
  line(t('Review aid only. Check the rest of the cloth by eye.','सहायक जाँच। बाकी कपड़े को आँख से भी जाँचें।'),60,end+15,30,600)
  line(entry.source==='archive'?'The Cleveland Museum of Art · '+(entry.accession||'1925.678')+' · CC0':
       entry.source==='practice'?t('Simulated textile for practice','अभ्यास के लिए बनाया गया कपड़ा'):
       t('On-device inspection of one photographed section','फ़ोन पर एक हिस्से की जाँच'),60,end+76,26,500,gray)
  return sheet.toDataURL('image/jpeg',.93)
}
