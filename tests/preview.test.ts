import assert from 'node:assert/strict'
import {test} from 'node:test'
import {frameGuide,previewSize} from '../src/vision/preview'

const frame=(f:(x:number,y:number)=>number)=>{
  const d=new Uint8ClampedArray(previewSize**2*4)
  for(let i=0;i<d.length;i+=4){
    const v=f(i/4%previewSize,i/4/previewSize|0)
    d.set([v,v,v,255],i)
  }
  return d
}
test('preview hints distinguish low light, glare, uniform cloth and motion',()=>{
  const decide=frameGuide()
  assert.equal(decide(new Uint8ClampedArray(0)),'waiting')
  assert.equal(decide(frame(()=>17)),'dark')
  assert.equal(decide(frame(()=>247)),'bright')
  assert.equal(decide(frame(()=>110)),'flat')
  const checker=frame((x,y)=>((x>>3)+(y>>3))%2?190:42)
  assert.equal(frameGuide()(checker),'waiting')
  assert.equal(decide(checker),'moving')
  assert.equal(decide(checker),'ready')
  assert.equal(decide(frame((x,y)=>((x>>3)+(y>>3))%2?42:190)),'moving')
})
