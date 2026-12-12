import {clothSize,paintCloth,presets} from '../src/swatch/cloth'
import {inspect} from '../src/vision/inspect'

const byId=(name:string)=>document.getElementById(name)!
const start=byId('start') as HTMLButtonElement,stop=byId('stop') as HTMLButtonElement
const exportButton=byId('export') as HTMLButtonElement,progress=byId('progress') as HTMLProgressElement
const preview=byId('preview') as HTMLCanvasElement
const pen=preview.getContext('2d',{willReadFrequently:true})!
const styles=['neel','gul','sona'] as const
const names=['Indigo','Madder','Gold']
const total=30
const status=byId('status')
type Row={run:number;pattern:string;elapsed:number;ok:boolean;flagged:number;reason:string}
let rows:Row[]=[],running=false,cancelled=false,completed=false
function summary(){
  const timed=rows.filter(r=>r.run>0)
  const xs=timed.map(r=>r.elapsed).sort((a,b)=>a-b)
  const middle=Math.floor(xs.length/2)
  const median=xs.length%2?xs[middle]:(xs[middle-1]+xs[middle])/2
  byId('median').textContent=xs.length?median.toFixed(1)+' ms':'—'
  byId('slow').textContent=xs.length?xs[Math.ceil(.95*xs.length)-1].toFixed(1)+' ms':'—'
  byId('matches').textContent=timed.filter(r=>r.ok).length+' / '+timed.length
  const first=rows.find(r=>!r.run)
  byId('first').textContent=first?'First run, excluded from timing summary, took '+first.elapsed.toFixed(1)+' ms. '+(first.ok?'Expected marks matched.':'Unexpected result. See the CSV.'):''
  progress.value=timed.length
}
const paint=(i:number)=>paintCloth(pen,styles[i],presets[styles[i]])
paint(0)
function abort(){
  if(!running)return
  cancelled=true
  stop.disabled=true
  status.textContent='Stopping after this check…'
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)abort()})
stop.onclick=abort
start.onclick=async()=>{
  if(running)return
  cancelled=false;completed=false;running=true
  start.disabled=true;stop.disabled=false;exportButton.disabled=true
  rows=[];summary()
  try{
    for(let run=0;run<=total;run++){
      const i=run? (run-1)%3:0
      status.textContent=run?'Checking '+names[i]+' · '+run+' of '+total:'First run on Indigo…'
      await new Promise<void>(r=>setTimeout(r,60))
      if(cancelled||document.hidden)break
      paint(i)
      const pixels=pen.getImageData(0,0,clothSize,clothSize)
      const expected=presets[styles[i]]
      const t=performance.now()
      const result=inspect(pixels)
      const elapsed=performance.now()-t
      const ok=result.ok && result.spots.length===25 && result.spots.every((s,j)=>s.kind===(expected[j]??'usual'))
      const flagged=result.ok?result.spots.filter(s=>s.kind!=='usual').length:0
      rows.push({run,pattern:names[i],elapsed,ok,flagged,reason:result.ok?(ok?'match':'unexpected'):result.reason})
      summary()
    }
    completed=rows.length===total+1
    const mismatches=rows.filter(r=>!r.ok).length
    status.textContent=completed?'Complete. '+(mismatches?mismatches+' unexpected results. See CSV.':'All expected marks matched.'):'Stopped. Partial results only.'
  }catch{
    status.textContent='This browser could not complete a run. Any results below are partial.'
  }finally{
    running=false;start.disabled=false;stop.disabled=true;exportButton.disabled=rows.length===0
    start.textContent='Run again'
  }
}
exportButton.onclick=()=>{
  const header='complete,run,phase,pattern,width,height,inspect_ms,expected_marks_match,flagged,status'
  const lines=rows.map(r=>[completed,r.run,r.run?'timed':'first',r.pattern,clothSize,clothSize,r.elapsed.toFixed(3),r.ok,r.flagged,r.reason].join(','))
  const url=URL.createObjectURL(new Blob([[header,...lines].join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'}))
  const link=document.createElement('a')
  link.download='ButiLens-browser-timing-'+Date.now()+'.csv';link.href=url
  document.body.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),4000)
}
