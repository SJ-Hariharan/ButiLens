import { useEffect,useRef,useState } from 'preact/hooks'
import { ZoomIn, Bookmark, Check, CheckCheck, ChevronLeft, ChevronRight, Download, Grid2x2, Eye, Flag, Volume2, PencilLine, Plus, ScanLine, ShieldCheck, X, Clock3 } from 'lucide-preact'
import {Bar,Sheet,useLanguage} from './common'
import {areaName,categoryName} from './labels'
import {download,flags,native,say,signal,sourceName,type Decision,type Entry} from './session'
import {makeReport} from './report'

function DetailCrop({entry,index}:{entry:Entry;index:number}){
  const ref=useRef<HTMLCanvasElement>(null),{scan,image}=entry
  useEffect(()=>{
    const img=new Image()
    img.onload=()=>{
      if(!ref.current)return
      const {u,v,spots}=scan, {x,y}=spots[index],p=ref.current.getContext('2d')!
      const f=196/Math.max(Math.hypot(u.x,u.y),Math.hypot(v.x,v.y))
      p.fillStyle='#f3e7d2';p.fillRect(0,0,196,196)
      p.save()
      p.translate(98,98);p.scale(f,f);p.rotate(-Math.atan2(u.y,u.x));p.drawImage(img,-x,-y)
      p.restore()
    }
    img.src=image
    return ()=>{img.onload=null}
  },[index,scan,image])
  return <canvas width="196" height="196" ref={ref} aria-hidden="true"/>
}

function statusText(markCount:number,t:(a:string,b:string)=>string){
  if(!markCount)return t('No unusual spots','कोई अलग निशान नहीं')
  return t(markCount===1?'1 spot to check':markCount+' spots to check',markCount+' जगह जाँचें')
}

interface ResultProps {
  panel?:'review'|'read'
  entry:Entry
  update:(entry:Entry)=>void
  save:(entry:Entry)=>Promise<boolean>
  back:()=>void
  finish:()=>void
  saved:boolean
  fromBook:boolean
  toast:(message:string)=>void
}
export function Result({entry,update,save,back,finish,saved,fromBook,toast,panel}:ResultProps){
  const {t,hindi}=useLanguage()
  const {scan,decisions}=entry
  const ids=flags(entry), initial=ids.find(i=>!decisions[i])??ids[0]??-1
  const [current,setCurrent]=useState(initial)
  const [grid,setGrid]=useState(false), [hidden,setHidden]=useState(false)
  const [showSave,setShowSave]=useState(false)
  const [compareOpen,setCompareOpen]=useState(false)
  const [name,setName]=useState(entry.name),[working,setWorking]=useState(false)
  const sel=current>=0 ? scan.spots[current] : undefined
  const count=ids.length,position=ids.indexOf(current)
  const pending=ids.filter(i=>!decisions[i]).length
  const marked=ids.filter(i=>decisions[i]==='check').length
  const title=fromBook?entry.name:count>0&&pending===0?t('Review complete','जाँच पूरी'):statusText(count,t)
  const hint=t(scan.spots.length+' repeats',scan.spots.length+' बूटे')+
    (scan.stagger!=='none'?' · '+t('Staggered','आड़ी कतारें'):'')+' · '+scan.ms+' ms'
  const move=(step:number)=>{
    const index=position<0?0:(position+step+count)%count
    if(count)setCurrent(ids[index])
  }
  const choose=(index:number)=>{
    if(hidden)setHidden(false)
    setCurrent(index)
  }
  const decide=(value:Decision)=>{
    const next={...decisions}
    if(value===next[current]||sel?.kind==='usual'&&value==='keep')delete next[current]
    else next[current]=value
    update({...entry,decisions:next})
    signal()
    const outstanding=ids.slice(position+1).concat(ids.slice(0,Math.max(position,0))).find(i=>!next[i] && i!==current)
    if(next[current]&&outstanding!==undefined)setCurrent(outstanding)
  }
  const exportImage=async()=>{
    try{
      setWorking(true)
      const report=await makeReport(entry,t,hindi)
      download(report,'ButiLens-'+entry.timestamp+'.jpg')
      if(!native)toast(t('Report prepared','रिपोर्ट तैयार है'))
    }catch{toast(t('Could not export this image.','रिपोर्ट नहीं बन सकी।'))}
    finally{setWorking(false)}
  }
  const read=()=>{
    const text=[statusText(count,t),...ids.map((i,j)=>{
      const kind=scan.spots[i].kind
      const label=kind==='usual'?t('Manually marked','हाथ से चुना'):categoryName(kind,t)
      return (j+1)+'. '+areaName(scan,i,t)+', '+label
    })].join('. ')
    if(!say(text,hindi))toast(t('No offline voice available.','ऑफ़लाइन आवाज़ उपलब्ध नहीं है।'))
  }
  const commit=async()=>{
    const title=name.trim()||t('Batch','बैच')+' · '+new Date(entry.timestamp).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',hour12:false})
    setWorking(true)
    try{if(await save({...entry,name:title})){setName(title);setShowSave(false)}}finally{setWorking(false)}
  }
  const heading=sel ? sel.kind==='usual'&&decisions[current]==='check'?t('Manually marked','हाथ से चुना'):categoryName(sel.kind,t):''
  const spotStyle=(index:number)=>{
    const s=scan.spots[index]
    return {left:s.x/scan.width*100+'%',top:s.y/scan.height*100+'%',
      width:Math.hypot(scan.u.x,scan.u.y)/scan.width*98+'%',height:Math.hypot(scan.v.x,scan.v.y)/scan.height*98+'%',
      transform:'translate(-50%,-50%) rotate('+Math.atan2(scan.u.y,scan.u.x)+'rad)'}
  }
  return <div class="flow result">
    <Bar title={panel?t('Individual prints','अलग-अलग बूटे'):fromBook?t('Saved check','सहेजी हुई जाँच'):t('Inspection','जाँच का नतीजा')} back={back}
      end={<button class="icon" disabled={working} aria-label={t('Export image','रिपोर्ट डाउनलोड करें')} onClick={exportImage}><Download size={22}/></button>}/>
    <div class="split">
      <div class="lead">
        <div class="between">
          <div class="eyebrow"><span/>{sourceName(entry,t)}</div>
          <div class="result-meta"><Clock3 size={14}/>{hint}</div>
          <button onClick={read} class="icon compact" aria-label={t('Read findings','नतीजा सुनें')}><Volume2 size={18}/></button>
        </div>
        <h2 aria-live="polite">{title}</h2>
      </div>
      <div class="frame-area">
        <div class={'frame result-map'+(grid?' grid-on':'')+(hidden?' hidden-marks':'')}>
          <img src={entry.image} alt={t('Inspected section of print','छपाई का जाँचा हुआ हिस्सा')}/>
          {scan.spots.map((s,i)=>{
            const n=ids.indexOf(i)
            return <button class={'target '+(n>=0?'flagged ':'')+(current===i?'selected ':'')+(decisions[i]||'')} style={spotStyle(i)}
               onClick={()=>choose(i)} aria-label={t('Repeat ','बूटा ')+(i+1)+' · '+categoryName(s.kind,t)}
               aria-description={areaName(scan,i,t)} title={areaName(scan,i,t)} aria-pressed={i===current}>
              {n>=0&&<span>{decisions[i]==='keep'?<Check size={16}/>:n+1}</span>}
            </button>
          })}
        </div>
        <div class="map-tools between">
          <button class="textlink" aria-pressed={grid} onClick={()=>{setGrid(!grid);setHidden(false)}}><Grid2x2 size={16}/>{grid?t('Hide grid','जाल हटाएँ'):t('Show grid','जाल देखें')}</button>
          <button class="textlink" aria-pressed={hidden} onClick={()=>setHidden(!hidden)}><Eye size={16}/>{hidden?t('Show marks','निशान देखें'):t('Original','मूल फ़ोटो')}</button>
        </div>
      </div>
      <div class="tools">
        {sel?<section class="evidence">
          <div class="between">
            <h3>{position>=0&&<span class={'index '+(decisions[current]||'')}>{position+1}</span>}{heading}</h3>
            {count>1?<div class="arrows"><button class="icon" onClick={()=>move(-1)} aria-label={t('Previous spot','पिछला निशान')}><ChevronLeft size={20}/></button>
              <button class="icon" onClick={()=>move(1)} aria-label={t('Next spot','अगला निशान')}><ChevronRight size={20}/></button></div>:
              position<0&&<button class="icon" onClick={()=>setCurrent(ids[0]??-1)} aria-label={t('Close detail','बंद करें')}><X size={18}/></button>}
          </div>
          <button class="evidence-row" onClick={()=>setCompareOpen(true)} aria-label={t('Compare ink map','स्याही का फ़र्क देखें')}>
            <figure><DetailCrop entry={entry} index={current}/><figcaption>{t('This spot','यह बूटा')}</figcaption></figure>
            <figure><DetailCrop entry={entry} index={scan.reference}/><figcaption>{t('Typical','सामान्य')}</figcaption></figure>
            <div class="compare-copy">
              <p>{t('Ink contrast is ', 'यहाँ कंट्रास्ट औसत का ')}<strong>{sel.relativeInk}%</strong>{t(' of typical.',' है।')}</p>
              <span><ZoomIn size={15}/>{t('Compare','तुलना करें')}</span>
            </div>
          </button>
          {panel!=='read'&&<div class="decisions">
            <button aria-pressed={decisions[current]==='keep'} onClick={()=>{if(sel.kind==='usual'&&!decisions[current])setCurrent(ids[0]??-1);else decide('keep')}}><Check size={18}/>{sel.kind==='usual'?decisions[current]?t('Unmark','हटाएँ'):t('Done','बंद करें'):t('Keep','स्वीकार')}</button>
            <button aria-pressed={decisions[current]==='check'} onClick={()=>decide('check')}><Flag size={17}/>{t('Check again','फिर जाँचें')}</button>
          </div>
          }
        </section>:<section class="no-flags">
          <div class="step-icon"><CheckCheck/></div>
          <div><strong>{t('Similar impressions','एक जैसी छपाई')}</strong>
          <p>{t('Check by eye too. Tap any repeat to compare it or mark it yourself.','आँख से भी जाँचें। तुलना या निशान लगाने के लिए किसी भी बूटे पर टैप करें।')}</p></div>
        </section>}
        {count>0&&<div class="progress-line"><span>{t(marked+' to recheck',marked+' फिर जाँचें')}</span><span>{pending?t(pending+' undecided',pending+' बाकी'):t('All reviewed','सभी जाँचे गए')}</span></div>}
        {panel?<button class="primary full save" onClick={back}>{t('Back to roll','थान पर लौटें')}</button>:<div class="actions save">
          <button class="primary" disabled={working} onClick={()=>setShowSave(true)}>{saved?<PencilLine size={18}/>:<Bookmark size={18}/>}{saved?t('Rename','नाम बदलें'):fromBook?t('Save changes','बदलाव सहेजें'):t('Save check','सहेजें')}</button>
          <button class="secondary" onClick={finish}>{t('New scan','नई जाँच')}</button>
        </div>}
        <small class="hint">{saved?<><ShieldCheck size={14}/>{t('Saved on this device','इसी डिवाइस पर सहेजा गया')}</>:t('Review aid only. Inspect the full cloth by eye.','सहायक जाँच। पूरा कपड़ा आँख से भी जाँचें।')}</small>
      </div>
    </div>
    {sel&&compareOpen&&<Sheet title={t('Ink comparison','स्याही की तुलना')} close={()=>setCompareOpen(false)}>
      <div class="close-look">
        <figure><DetailCrop entry={entry} index={current}/><figcaption>{t('Selected spot','चुना हुआ बूटा')}</figcaption></figure>
        <figure><DetailCrop entry={entry} index={scan.reference}/><figcaption>{t('Typical repeat','सामान्य बूटा')}</figcaption></figure>
      </div>
      {sel.difference&&<div class="difference">
        <Difference value={sel.difference}/>
        <div><b>{t('Aligned ink map','स्याही का फ़र्क')}</b>
          <div class="key"><i/>{t('Less ink','कम स्याही')}</div><div class="key more"><i/>{t('More ink','ज़्यादा स्याही')}</div>
        </div>
      </div>}
      <p class="explainer">{t('The map compares this spot with the median of aligned repeats. Light, folds and hand placement can also change the pattern.','यह नक्शा चुने बूटे की तुलना बाकी बूटों के बीच के मान से करता है। रोशनी, सिलवट और हाथ की स्थिति से भी फ़र्क आ सकता है।')}</p>
      <button class="primary full" onClick={()=>setCompareOpen(false)}>{t('Back to review','जाँच पर लौटें')}</button>
    </Sheet>}
    {showSave&&<Sheet title={t('Save to logbook','रिकॉर्ड में सहेजें')} close={()=>setShowSave(false)}>
      <label class="field-label" for="batch">{t('Batch name (optional)','बैच का नाम (वैकल्पिक)')}</label>
      <input id="batch" class="field" value={name} maxLength={48} onInput={e=>setName(e.currentTarget.value)} placeholder={t('e.g. Indigo, roll 3','जैसे नील, रोल 3')} onKeyDown={e=>{if(e.key==='Enter'&&!working)void commit()}}/>
      <p>{t('Saves the photo, marks and decisions on this device.','तस्वीर, निशान और आपके फ़ैसले इसी डिवाइस पर सहेजे जाएँगे।')}</p>
      <button class="primary full" disabled={working} onClick={commit}><Bookmark size={19}/>{t('Save locally','यहीं सहेजें')}</button>
    </Sheet>}
  </div>
}

function Difference({value}:{value:string}){
  const ref=useRef<HTMLCanvasElement>(null)
  const {t}=useLanguage()
  useEffect(()=>{
    const d=atob(value),p=ref.current!.getContext('2d')!
    p.fillStyle='#efece3';p.fillRect(0,0,240,240)
    for(let i=0;i<d.length;i++){
      const x=d.charCodeAt(i)-128
      if(Math.abs(x)<16)continue
      p.fillStyle=x<0?'#c64923':'#214e93'
      p.globalAlpha=Math.min(1,Math.abs(x)/64)
      p.fillRect(i%24*10,Math.floor(i/24)*10,10,10)
    }
    p.globalAlpha=1
  },[value])
  return <canvas ref={ref} width="240" height="240" aria-label={t('Difference from typical ink pattern','स्याही का फ़र्क')}/>
}
