import type {Entry} from './session'
import type {Comparison} from '../vision/roll'

export type Disposition='keep'|'hold'|'resolved'
export type Stamp={id:string;thumb:string;time:number;positions:number;ms:number}
export interface Panel extends Stamp {
  number:number
  result:Comparison['state']
  direction?:Comparison['direction']
  disposition:Disposition
  label:string
  note:string
  support:number
  local:number
  manuallyHeld:number
  reviewed:number
  resolvedAt?:number
}
export interface Roll {
  id:string
  name:string
  demo:boolean
  updated:number
  revision:number
  reference:Stamp
  panels:Panel[]
  closed?:number
}
export interface RollPhoto {entry:Entry;comparison?:Comparison}
/** A shared change needs the typical stamp under its registered overlay.
 * Otherwise show the first manual recheck or an unresolved individual flag.
 * A consciously kept difference must not outrank an unresolved one. */
export function reportFocus({scan,decisions}:Pick<Entry,'scan'|'decisions'>,state:Panel['result']){
  if(state==='repeat')return undefined
  const recheck=scan.spots.findIndex((_,i)=>decisions[i]==='check')
  if(recheck>=0)return recheck
  const local=scan.spots.findIndex((s,i)=>s.kind!=='usual'&&decisions[i]!=='keep')
  return local<0?undefined:local
}
export function counts(r:Roll){
  const hold=r.panels.filter(p=>p.disposition==='hold').length
  const resolved=r.panels.filter(p=>p.disposition==='resolved').length
  const changes=r.panels.filter(p=>p.result==='repeat').length
  const total=r.panels.reduce((n,p)=>n+p.positions,0)
  return {hold,changes,resolved,total}
}
export function stamp(e:Entry):Stamp {
  return {id:e.id,thumb:e.thumb,time:e.timestamp,positions:e.scan.spots.length,ms:e.scan.ms}
}
export function openRoll(name:string,e:Entry,demo:boolean):Roll{
  if(!e.scan.profile||!name.trim())throw Error('Invalid reference')
  return {id:e.id,name:name.trim().slice(0,42),demo,reference:stamp(e),updated:e.timestamp,revision:0,panels:[]}
}
export function newPanel(r:Roll,e:Entry,check:Comparison,action:'keep'|'hold',label:string,note:string):Panel{
  if(r.closed||r.panels.some(p=>p.id===e.id)||e.id===r.id||check.state==='unrelated')throw Error('Invalid panel')
  return {...stamp(e),number:r.panels.length+1,result:check.state,direction:check.direction,disposition:action,
    label:label.trim().slice(0,32),note:note.trim().slice(0,160),support:check.support,
    local:e.scan.spots.filter(s=>s.kind!=='usual').length,
    manuallyHeld:Object.values(e.decisions).filter(s=>s==='check').length,
    reviewed:Object.keys(e.decisions).length}
}
export function revised(roll:Roll,properties:Partial<Pick<Roll,'name'|'panels'|'closed'>>):Roll{
  const updated={...roll,...properties,revision:roll.revision+1,updated:Date.now()}
  if(updated.closed&&counts(updated).hold)throw Error('Open holds remain')
  return updated
}
const header='roll',pictures='captures'
let link:Promise<IDBDatabase>|undefined
function database(){
  if(!link)link=new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('butilens-rolls',1)
    req.onupgradeneeded=()=>{
      req.result.createObjectStore(header,{keyPath:'id'})
      req.result.createObjectStore(pictures)
    }
    req.onblocked=()=>reject(Error('Storage blocked'))
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>{
      req.result.onversionchange=()=>{req.result.close();link=undefined}
      resolve(req.result)
    }
  })
  return link
}
async function read<T>(store:string,query:(s:IDBObjectStore)=>IDBRequest<T>){
  const db=await database()
  return new Promise<T>((resolve,reject)=>{
    const tx=db.transaction(store,'readonly')
    const request=query(tx.objectStore(store))
    tx.oncomplete=()=>resolve(request.result)
    tx.onabort=()=>reject(tx.error)
  })
}
export class ConcurrentEdit extends Error {}
// The small roll manifest and its full-size photos are committed atomically.
// Revision checks prevent a second open tab from silently overwriting a check.
async function write(next:Roll,photo?:RollPhoto,remove=false){
  const db=await database()
  return new Promise<void>((resolve,reject)=>{
    const tx=db.transaction([header,pictures],'readwrite')
    const rolls=tx.objectStore(header),images=tx.objectStore(pictures)
    let conflict=false
    tx.oncomplete=()=>resolve()
    tx.onabort=()=>reject(conflict?new ConcurrentEdit():tx.error)
    const req=rolls.get(next.id)
    req.onsuccess=()=>{
      const current=req.result as Roll|undefined
      if((current?.revision??-1)!==(remove?next.revision:next.revision-1)){
        conflict=true;tx.abort();return
      }
      if(remove){
        rolls.delete(next.id)
        images.delete(next.id)
        for(const p of next.panels)images.delete(p.id)
        return
      }
      if(photo)images.add(photo,photo.entry.id)
      rolls.put(next)
    }
  })
}
export const rolls={
  async list(){
    const all=await read<Roll[]>(header,s=>s.getAll())
    return all.sort((a,b)=>b.updated-a.updated)
  },
  async get(id:string){
    const item=await read<Roll|undefined>(header,s=>s.get(id))
    if(!item)throw Error('Roll unavailable')
    return item
  },
  async image(id:string){
    const image=await read<RollPhoto|undefined>(pictures,s=>s.get(id))
    if(!image)throw Error('Image unavailable')
    return image
  },
  async save(r:Roll,p?:RollPhoto){await write(r,p);return r},
  async remove(r:Roll){await write(r,undefined,true)}
}
