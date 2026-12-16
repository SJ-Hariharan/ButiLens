import {canvas,loadImage,native,type Translate} from './session'
import {counts,reportFocus,rolls,type Panel,type Roll} from './roll-store'
import {drawStamp,ring} from './roll-art'

/**
 * A4 pages are painted offline, including Hindi shaping, then embedded as
 * plain JPEG XObjects. Only our own canvas output enters the PDF structure.
 * No raw user-supplied strings, network requests or active PDF content.
 */
const W=1190,H=1684
const ascii=(value:string)=>new TextEncoder().encode(value)
export function packPages(images:Uint8Array[]){
  if(!images.length)throw Error('No pages')
  const parts:BlobPart[]=[],offset=[0]
  let size=0
  const put=(v:string|Uint8Array)=>{
    const bytes=typeof v==='string'?ascii(v):v
    parts.push(bytes as BlobPart);size+=bytes.byteLength
  }
  const obj=(s:string)=>{offset.push(size);put((offset.length-1)+' 0 obj\n'+s)}
  put('%PDF-1.4\n%');put(new Uint8Array([226,227,207,211,10]))
  obj('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')
  obj('<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3*i+3)+' 0 R').join(' ')+'] >>\nendobj\n')
  images.forEach((img,i)=>{
    const num=3*i+3
    obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Sheet '+(num+1)+' 0 R >> >> /Contents '+(num+2)+' 0 R >>\nendobj\n')
    obj('<< /Type /XObject /Subtype /Image /Width '+W+' /Height '+H+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+img.byteLength+' >>\nstream\n')
    put(img);put('\nendstream\nendobj\n')
    const draw='q 595 0 0 842 0 0 cm /Sheet Do Q\n'
    obj('<< /Length '+draw.length+' >>\nstream\n'+draw+'endstream\nendobj\n')
  })
  const start=size
  put('xref\n0 '+offset.length+'\n0000000000 65535 f \n')
  for(const n of offset.slice(1))put(String(n).padStart(10,'0')+' 00000 n \n')
  put('trailer\n<< /Size '+offset.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n')
  return new Blob(parts,{type:'application/pdf'})
}
const ink='#152945',rust='#a63820',muted='#4f5c70',green='#11654f'
export function verdict(panel:Panel,t:Translate){
  if(panel.result==='repeat')return panel.direction==='loss'?t('Repeated loss','बार-बार कमी'):t('Repeated extra ink','बार-बार अतिरिक्त रंग')
  return panel.result==='similar'?t('No repeated change','दोहराया बदलाव नहीं'):t('Inconclusive','अनिर्णीत')
}
export function status(panel:Panel,t:Translate){
  if(panel.disposition==='hold')return t('On hold','रोका गया')
  return panel.disposition==='resolved'?t('Released','जाँच पूरी'):t('Accepted','स्वीकृत')
}
const date=(time:number)=>new Date(time).toLocaleString('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
export async function renderReport(r:Roll,t:Translate) {
  const output:Uint8Array[]=[],c=canvas(W,H),p=c.getContext('2d')!
  const {hold,total,changes,resolved}=counts(r)
  const pages=Math.max(Math.ceil(r.panels.length/3),1)
  const base=(await rolls.image(r.id)).entry,approved=await loadImage(base.image)
  const crop=canvas(256,256),pen=crop.getContext('2d')!
  const fill=(x:number,y:number,w:number,h:number,color:string)=>{
    p.fillStyle=color;p.fillRect(x,y,w,h)
  }
  const print=(s:string,x:number,y:number,size:number,color=ink,weight=550,width=W-2*60,display=false)=>{
    p.fillStyle=color;p.font=weight+' '+size+'px "'+(display?'Fraunces':'DM Sans')+'","Noto Sans Devanagari",sans-serif'
    p.fillText(s,x,y,width)
  }
  const photo=async(url:string,x:number,y:number,size:number)=>{
    const image=await loadImage(url),k=size/Math.max(image.width,image.height)
    fill(x,y,size,size,'#ece7dc')
    p.drawImage(image,x+(size-image.width*k)/2,y+(size-image.height*k)/2,image.width*k,image.height*k)
  }
  const lines=(s:string,x:number,y:number,width:number)=>{
    // Wrap by word, falling back to a narrower last line for an unbroken label.
    let line='',number=0
    print('',x,y,22,muted)
    for(const word of s.trim().split(/\s+/)){
      if(number<2&&line&&p.measureText(line+' '+word).width>width){
        print(line,x,y+31*number,22,muted,500,width);number++;line=''
      }
      line+=(line?' ':'')+word
    }
    if(line)print(line,x,y+31*number,22,muted,500,width)
  }
  await document.fonts.ready
  for(let i=0;i<pages;i++){
    fill(0,0,W,H,'#fffdf8')
    fill(0,0,W,14,r.demo?rust:ink)
    print('ButiLens',60,91,49,ink,620,290,true)
    print(t('ROLL RECORD','थान का रिकॉर्ड'),353,85,22,muted,780,308)
    if(r.demo)print(t('PRACTICE  /  SYNTHETIC','अभ्यास  /  कृत्रिम नमूना'),738,84,24,rust,760,390)
    fill(60,126,1070,2,'#d8d6cc')
    await photo(r.reference.thumb,60,160,172)
    print(t('Approved reference','स्वीकृत नमूना')+'   ·   '+date(r.reference.time),264,188,23,muted,560,862)
    print(r.name,264,255,48,ink,580,870,true)
    print((r.closed?t('Closed','बंद'):t('Open','जारी'))+'   /   '+r.panels.length+t(r.panels.length===1?' panel':' panels',' भाग')+'   /   '+total+t(' prints',' छाप')+'   /   '+changes+t(' with shared changes',' में बदलाव'),264,312,24,ink,630,860)
    fill(60,372,1070,79,'#182d50')
    const phrases=[hold+t(' on hold',' रोके गए'),(r.panels.length-hold-resolved)+t(' accepted',' स्वीकृत'),resolved+t(' released',' जाँच पूरी')]
    phrases.forEach((s,k)=>print(s,92+k*348,421,29,'#fffdf8',630,320))
    if(!r.panels.length)print(t('No panels saved yet.','अभी कोई भाग दर्ज नहीं है।'),60,548,28,muted)
    for(const [index,q] of r.panels.slice(3*i,3*i+3).entries()){
      const y=498+index*334
      const {entry,comparison}=await rolls.image(q.id)
      const current=await loadImage(entry.image)
      drawStamp(pen,approved,base,base.scan.reference,comparison?.transform)
      ring(pen,comparison);p.drawImage(crop,752,y+8,179,179)
      const focus=reportFocus(entry,q.result)
      drawStamp(pen,current,entry,focus??entry.scan.reference)
      ring(pen,comparison);p.drawImage(crop,951,y+8,179,179)
      print(t('Approved','स्वीकृत'),752,y+222,22,muted,600,179)
      print(focus===undefined?t('Panel','यह भाग'):t('Repeat ','बूटा ')+(focus+1),951,y+222,22,focus===undefined?muted:rust,600,179)
      print('#'+String(q.number).padStart(2,'0')+'   '+(q.label||t('Panel','भाग')),60,y+32,30,ink,710,440)
      print(status(q,t),530,y+32,25,q.disposition==='hold'?rust:green,730,202)
      const support=q.result==='repeat'?'   ·   '+q.support+'/'+q.positions:''
      print(verdict(q,t)+support,60,y+85,26,q.result==='repeat'?rust:ink,640,642)
      print(q.local+t(q.local===1?' local flag':' local flags',' स्थानीय संकेत')+'  /  '+q.reviewed+t(' marked',' चुने')+'  /  '+q.manuallyHeld+t(' to recheck',' फिर जाँचें'),60,y+121,22,muted,560,650)
      print(date(q.time)+(q.resolvedAt?'    ›    '+t('Released','जाँच पूरी')+' '+date(q.resolvedAt):''),60,y+161,20,muted,550,650)
      lines(q.note||t('No note','कोई टिप्पणी नहीं'),60,y+206,673)
      fill(60,y+302,1070,2,'#dedad1')
    }
    print(t('The printer decides. Verify on cloth before cutting or dispatch.','निर्णय कारीगर का है। काटने या भेजने से पहले कपड़ा देखें।'),60,1565,24,ink,630,1070)
    print(t('Saved on this device','इस फ़ोन पर दर्ज')+'   /   '+date(r.updated)+'   /   ButiLens '+__VERSION__,60,1621,21,muted,530,887)
    print((i+1)+' / '+pages,1018,1621,23,ink,690,115)
    const blob=await new Promise<Blob>((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Report failed')),'image/jpeg',.9))
    output.push(new Uint8Array(await blob.arrayBuffer()))
  }
  return packPages(output)
}
export async function exportReport(r:Roll,t:Translate){
  const data=await renderReport(r,t)
  const name='ButiLens-'+(r.demo?'Practice-':'Roll-')+r.reference.time+'.pdf'
  if(native){
    const url=await new Promise<string>((resolve,reject)=>{
      const reader=new FileReader()
      reader.onload=()=>resolve(String(reader.result))
      reader.onerror=()=>reject(reader.error)
      reader.readAsDataURL(data)
    })
    native.savePdf(url,name)
  }else{
    const a=document.createElement('a'),url=URL.createObjectURL(data)
    a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),60000)
  }
}
