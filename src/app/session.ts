import type {Scan,Inspection} from '../vision/inspect'
import type {Style} from '../swatch/motifs'

export type Source='practice'|'archive'|'photo'|'camera'
export type Decision='keep'|'check'
export interface Entry {
  id:string
  timestamp:number
  image:string
  thumb:string
  source:Source
  pattern?:Style
  scan:Scan
  decisions:Record<number,Decision>
  name:string
}
export type Summary=Omit<Entry,'image'>
export type Translate=(en:string,hi:string)=>string
export const archiveSrc=__ARCHIVE__
export const native=window.ButiNative
export function signal(type=1) {
  native?.buzz(type)
}
export function flags(e:Pick<Entry,'scan'|'decisions'>) {
  return e.scan.spots.map((spot,i)=>({spot,i})).filter(({spot,i})=>spot.kind!=='usual'||e.decisions[i]==='check').map(({i})=>i)
}
export function sourceName(e:Pick<Entry,'source'|'pattern'>,t:Translate) {
  if(e.source==='practice') return t('Practice','अभ्यास')+' · '+styleName(e.pattern??'neel',t)
  if(e.source==='archive')return t('Museum sample','संग्रहालय का नमूना')
  return e.source==='photo' ? t('Photo','तस्वीर') : t('Camera','कैमरा')
}
export function styleName(style:Style,t:Translate) {
  return style==='neel'?t('Indigo','नील'):style==='gul'?t('Madder','मंजीठ'):t('Gold','सुनहरा')
}

let processWorker: Worker|undefined
/** This function deliberately accepts only a pixel buffer. */
export function analyze(frame:ImageData):Promise<Inspection>{
  return new Promise((resolve,reject)=>{
    if(!processWorker){
      const url=URL.createObjectURL(new Blob([__WORKER__],{type:'text/javascript'}))
      try {processWorker=new Worker(url)}
      finally {URL.revokeObjectURL(url)}
    }
    const worker=processWorker
    const cancel=()=>{
      worker.terminate();processWorker=undefined
      reject(Error('Worker unavailable'))
    }
    const timer=setTimeout(cancel,16000)
    worker.onerror=()=>{clearTimeout(timer);cancel()}
    worker.onmessage=e=>{clearTimeout(timer);resolve(e.data)}
    worker.postMessage({data:frame.data,width:frame.width,height:frame.height},[frame.data.buffer])
  })
}

let connection:Promise<IDBDatabase>|undefined
function db(){
  if(!connection)connection=new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('butilens-local',1)
    req.onupgradeneeded=()=>{
      req.result.createObjectStore('index',{keyPath:'id'})
      req.result.createObjectStore('images')
    }
    req.onblocked=()=>reject(Error('Local storage blocked'))
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>resolve(req.result)
  })
  return connection
}
// Metadata and photographs commit together. Reading the logbook never loads
// a batch of full-size photos into memory.
async function transaction<T>(mode:IDBTransactionMode,fn:(meta:IDBObjectStore,images:IDBObjectStore)=>IDBRequest<T>) {
  const store=await db()
  return new Promise<T>((resolve,reject)=>{
    const tx=store.transaction(['index','images'],mode)
    const request=fn(tx.objectStore('index'),tx.objectStore('images'))
    tx.oncomplete=()=>resolve(request.result)
    tx.onabort=tx.onerror=()=>reject(tx.error)
  })
}
export const book={
  async list():Promise<Summary[]> {
    const items=await transaction('readonly',m=>m.getAll())
    return items.sort((a,b)=>b.timestamp-a.timestamp)
  },
  async put(entry:Entry){
    const {image,...meta}=entry
    await transaction('readwrite',(m,i)=>{i.put(image,entry.id);return m.put(meta)})
  },
  async load(item:Summary):Promise<Entry> {
    const image=await transaction('readonly',(_,i)=>i.get(item.id))
    if(!image)throw Error('No saved image')
    return {...item,image}
  },
  async remove(id:string){
    await transaction('readwrite',(m,i)=>{i.delete(id);return m.delete(id)})
  }
}

export function canvas(w:number,h:number) {
  const el=document.createElement('canvas')
  el.width=Math.round(w); el.height=Math.round(h)
  return el
}
export async function loadImage(url:string) {
  const image=new Image()
  image.src=url
  await image.decode()
  return image
}
export function shrink(img:HTMLImageElement|HTMLCanvasElement,max:number) {
  const k=Math.min(1,max/Math.max(img.width,img.height))
  const c=canvas(img.width*k,img.height*k)
  const p=c.getContext('2d')!
  p.fillStyle='#fff';p.fillRect(0,0,c.width,c.height)
  p.imageSmoothingQuality='high'
  p.drawImage(img,0,0,c.width,c.height)
  return c
}
export async function decodeFile(file:File){
  if(!/^image\/(jpeg|png|webp|avif|heic|heif|bmp)$/i.test(file.type)||file.size>32*1024*1024)throw Error('Unsupported photo')
  const url=URL.createObjectURL(file)
  try {
    const img=await loadImage(url)
    if(img.width*img.height>75000000)throw Error('Image too large')
    return shrink(img,1440).toDataURL('image/jpeg',.96)
  }finally{URL.revokeObjectURL(url)}
}
export function download(data:string,name:string){
  if(native){native.saveImage(data,name);return}
  const a=document.createElement('a')
  a.href=data;a.download=name
  document.body.appendChild(a);a.click();a.remove()
}

export function say(text:string,hindi:boolean){
  if(native){native.speak(text,hindi);return true}
  if(!('speechSynthesis' in window))return false
  const voice=speechSynthesis.getVoices().find(v=>v.localService && v.lang.startsWith(hindi?'hi':'en'))
  if(!voice)return false
  const utterance=new SpeechSynthesisUtterance(text)
  utterance.voice=voice;utterance.lang=voice.lang
  speechSynthesis.cancel();speechSynthesis.speak(utterance)
  return true
}
