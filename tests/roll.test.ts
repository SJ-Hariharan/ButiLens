import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {inspect} from '../src/vision/inspect'
import {compareRoll,unpack} from '../src/vision/roll'
import {paintCloth,type BlockChange,type Marks} from '../src/swatch/cloth'
import {counts,openRoll,newPanel,reportFocus,revised} from '../src/app/roll-store'
import type {Entry} from '../src/app/session'
import type {Style} from '../src/swatch/motifs'

function scan(block:BlockChange='none',seed=5891,marks:Marks={},style:Style='neel',turn=0){
  const c=createCanvas(850,850)
  paintCloth(c.getContext('2d') as unknown as CanvasRenderingContext2D,style,marks,seed,block)
  const out=createCanvas(850,850),p=out.getContext('2d')
  p.translate(425,425);p.rotate(turn*Math.PI/2);p.drawImage(c,-425,-425)
  const result=inspect(p.getImageData(0,0,850,850))
  assert.ok(result.ok)
  assert.ok(result.profile)
  return result
}

const original=scan('none',3572)
test('a damaged block defeats the single-panel check but changes all 25 repeats',()=>{
  for(const mode of ['crown','left','right','smear'] as const){
    const next=scan(mode)
    if(mode==='crown')assert.equal(next.spots.filter(s=>s.kind!=='usual').length,0)
    const result=compareRoll(original.profile!,next)
    assert.equal(result.state,'repeat')
    assert.equal(result.direction,mode==='smear'?'gain':'loss')
    assert.equal(result.support,result.count)
    assert.equal(result.count,25)
    assert.equal(atob(result.mask!).length,24*24)
    assert.ok(unpack(result.approved!).every(Number.isFinite))
  }
})
test('intact and one-off changes do not become roll-wide changes',()=>{
  for(const marks of [{},{11:'missing'}] as Marks[]){
    const other=scan('none',5891,marks)
    assert.equal(compareRoll(original.profile!,other).state,'similar')
    assert.equal(other.spots.filter(s=>s.kind!=='usual').length,Object.keys(marks).length)
  }
})
test('a PDF pictures the skipped impression unless a person chose a different recheck',()=>{
  const scanWithSkip=scan('none',5891,{11:'missing'})
  const index=scanWithSkip.spots.findIndex(s=>s.kind==='missing')
  assert.ok(index>0)
  assert.equal(reportFocus({scan:scanWithSkip,decisions:{}},'similar'),index)
  assert.equal(reportFocus({scan:scanWithSkip,decisions:{0:'check'}},'similar'),0)
  assert.equal(reportFocus({scan:scanWithSkip,decisions:{[index]:'keep'}},'similar'),undefined)
  assert.equal(reportFocus({scan:scanWithSkip,decisions:{0:'check'}},'repeat'),undefined)
  assert.equal(reportFocus({scan:original,decisions:{}},'similar'),undefined)
})
test('camera quarter turns register to a common orientation',()=>{
  for(const angle of [1,2,3]){
    const b=scan('crown',5891,{},'neel',angle)
    const result=compareRoll(original.profile!,b)
    assert.equal(result.state,'repeat')
    assert.equal(result.direction,'loss')
    assert.equal(result.transform?.turn,angle)
    assert.equal(result.support,25)
  }
})
test('an unrelated motif, inverted cloth or incompatible dimensions cannot certify a good print',()=>{
  for(const style of ['gul','sona'] as const){
    const b=scan('none',5891,{},style)
    assert.equal(compareRoll(original.profile!,b).state,'unrelated')
  }
  assert.equal(compareRoll({...original.profile!,aspect:4},original).reason,'ratio')
  assert.equal(compareRoll(original.profile!,{...original,profile:undefined}).state,'unrelated')
})
test('a changed median without support across the prints is inconclusive',()=>{
  const b=scan('crown')
  const before=unpack(original.profile!.tile),after=unpack(b.profile!.tile)
  const restore=btoa(String.fromCharCode(...Uint8Array.from(before,(x,i)=>Math.round(128+(x-after[i])*127))))
  const inconsistent={...b,spots:b.spots.map((s,i)=>i<20?{...s,difference:restore}:s)}
  const result=compareRoll(original.profile!,inconsistent)
  assert.equal(result.state,'uncertain')
  assert.ok(result.support<Math.ceil(result.count*.68))
})
test('roll records keep isolated reviews, prevent duplicate panels and block closing a held roll',()=>{
  const fake=(id:string,result=original):Entry=>({id,scan:result,timestamp:Date.now(),name:'',image:'',thumb:'',source:'photo',decisions:{}})
  const roll=openRoll(' Blue cotton ',fake('a'),false)
  assert.equal(roll.name,'Blue cotton')
  const sample=fake('b',scan('crown'))
  sample.decisions[1]='check'
  const comparison=compareRoll(original.profile!,sample.scan)
  const held=newPanel(roll,sample,comparison,'hold',' 3m ',' Verify tip ')
  assert.equal(held.manuallyHeld,1)
  assert.equal(held.label,'3m')
  assert.equal(held.note,'Verify tip')
  const pending=revised(roll,{panels:[held]})
  assert.deepEqual(counts(pending),{hold:1,resolved:0,changes:1,total:25})
  assert.throws(()=>revised(pending,{closed:Date.now()}))
  assert.throws(()=>newPanel(pending,sample,comparison,'keep','',''))
  assert.throws(()=>newPanel(roll,sample,{...comparison,state:'unrelated'},'keep','',''))
  const reviewed=revised(pending,{panels:[{...held,disposition:'resolved',resolvedAt:Date.now()}]})
  const closed=revised(reviewed,{closed:Date.now()})
  assert.equal(counts(closed).hold,0)
  assert.equal(counts(closed).resolved,1)
  assert.throws(()=>newPanel(closed,fake('c'),comparison,'keep','',''))
})
