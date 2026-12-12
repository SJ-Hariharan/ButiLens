import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCanvas } from '@napi-rs/canvas'
import { inspect } from '../src/vision/inspect'
import { paintCloth, presets, type Marks } from '../src/swatch/cloth'
import { simulate, nearest } from '../lab/simulator'
import { archivalPhoto } from '../lab/fixtures'
import { type Style } from '../src/swatch/motifs'

function checkSwatch(name:Style, edits:Marks) {
  const c=createCanvas(720,720)
  const p=c.getContext('2d')
  paintCloth(p as unknown as CanvasRenderingContext2D,name,edits)
  const photo=p.getImageData(0,0,c.width,c.height)
  const result=inspect(photo)
  assert.ok(result.ok)
  assert.equal(result.spots.length,25)
  assert.equal(result.spots[result.reference].kind,'usual')
  assert.equal(result.stagger,'none')
  for (const [i,s] of result.spots.entries()){
    assert.equal(s.kind,edits[i]??'usual','unexpected classification at '+i+' in '+name)
    assert.ok(Number.isFinite(s.relativeInk))
    assert.ok(Math.abs(s.x-144*(i%5+.5))<10)
    assert.ok(Math.abs(s.y-144*(Math.floor(i/5)+.5))<10)
  }
}
for(const style of ['neel','gul','sona'] as const){
  test(style+' practice preset uses pixel data',()=>checkSwatch(style,presets[style]))
  test(style+' clean practice print',()=>checkSwatch(style,{}))
  test(style+' edited corners',()=>checkSwatch(style,{0:'faint',4:'partial',20:'missing',24:'extra'}))
}

test('declines empty and tiny frames',()=>{
  assert.deepEqual(inspect({width:210,height:210,data:new Uint8Array(210*210*4).fill(230)}),{ok:false,reason:'contrast'})
  assert.deepEqual(inspect({width:48,height:70,data:new Uint8Array(48*70*4)}),{ok:false,reason:'size'})
  assert.deepEqual(inspect({width:510,height:510,data:new Uint8Array(10)}),{ok:false,reason:'size'})
})

test('a one-direction stripe is not a field of impressions',()=>{
  const c=createCanvas(400,400), p=c.getContext('2d')
  p.fillStyle='#fff';p.fillRect(0,0,400,400)
  p.fillStyle='#111'
  for(let i=0;i<400;i+=50)p.fillRect(i,0,16,400)
  assert.equal(inspect(p.getImageData(0,0,400,400)).ok,false)
})

test('archival photos allow alignment checks on staggered rows',async()=>{
  for(const id of ['1925.677','1925.678','1952.192'] as const){
    const res=inspect(await archivalPhoto(id))
    assert.ok(res.ok)
    assert.equal(res.stagger,'rows')
    assert.ok(res.spots.length>20)
  }
})

test('varying row spacing does not invent a band of absent impressions',async()=>{
  const result=inspect(await archivalPhoto('1925.685'))
  assert.ok(result.ok)
  assert.equal(result.stagger,'rows')
  assert.ok(result.spots.length>=15)
  // Verify a fit against specific hand-located motif centres. No defect labels
  // are available for this cloth. Avoid treating a lack of flags as ground truth.
  for(const [x,y] of [[133,150],[311,261],[371,347]]){
    assert.ok(result.spots.some(s=>Math.hypot(s.x*510/result.width-x,s.y*510/result.width-y)<20))
  }
})

for(const seed of [40088,40118,40186])test('half-drop pitch ambiguity '+seed,()=>{
  const scene=simulate(seed,seed===40186?1:2,true)
  const e=inspect(scene.photo)
  assert.ok(e.ok)
  assert.equal(e.stagger,'rows')
  const targets=scene.truth.filter(t=>t.label!=='usual')
  const hits=e.spots.filter(s=>s.kind!=='usual')
  assert.equal(hits.length,targets.length)
  for(const s of hits)assert.equal(nearest(s,scene)?.label,s.kind)
})
