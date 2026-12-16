import {useEffect,useRef,useState} from 'preact/hooks'
import {ChevronRight,ScanLine,SlidersHorizontal,Volume2} from 'lucide-preact'
import {Sheet,useLanguage} from './common'
import {drawStamp,drawMap,ring} from './roll-art'
import {say,type Entry} from './session'
import type {Comparison} from '../vision/roll'

interface StampProps {
  e:Entry
  result:Comparison
  base?:boolean
  show?:boolean
  index?:number
}
function StampView({e,result,base,show,index}:StampProps) {
  const canvas=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const image=new Image()
    image.onload=()=>{
      const p=canvas.current?.getContext('2d')
      if(!p)return
      drawStamp(p,image,e,index??e.scan.reference,base?result.transform:undefined)
      if(show)ring(p,result)
    }
    image.src=e.image
    return ()=>{image.onload=null}
  },[e.image,result,base,index,show])
  return <canvas width={408} height={408} ref={canvas} aria-hidden="true"/>
}
function Heat({entry,result}:{entry:Entry;result:Comparison}) {
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{drawMap(ref.current!.getContext('2d')!,entry,result)},[entry,result])
  return <canvas width={312} height={312} aria-hidden="true" ref={ref}/>
}

interface PairProps {
  base:Entry
  current:Entry
  result:Comparison
  toast:(s:string)=>void
  open:()=>void
  step:string
}
export function PairView({base,current,result,toast,open,step}:PairProps){
  const {t,hindi}=useLanguage()
  const repeat=result.state==='repeat',unrelated=result.state==='unrelated',unsure=result.state==='uncertain'
  const loss=result.direction==='loss'
  const historical=base.source==='archive'
  const [magnify,setMagnify]=useState(false),[slider,setSlider]=useState(50)
  const [index,setIndex]=useState(current.scan.reference)
  const title=repeat&&result.fine?t('Check a fine detail','बारीक हिस्सा जाँचें'):repeat?loss?t('A detail is missing','एक हिस्सा छूट रहा है'):t('Extra ink repeats','अतिरिक्त रंग बार-बार लगा'):
    unrelated?t('Check the reference','नमूना फिर देखें'):unsure?t('Take another look','फिर जाँचें'):t('No repeated change','दोहराया बदलाव नहीं मिला')
  const line=repeat?t(result.support+' of '+result.count+' impressions show '+(loss?'less':'more')+' ink in the same place.',
      result.count+' में से '+result.support+' छापों में एक ही जगह '+(loss?'कम':'अधिक')+' रंग दिखा।'):
    unrelated?t('These patterns could not be lined up. Use the same motif and background, in even light.','ये बूटे मेल नहीं खाते। एक जैसी रोशनी में वही बूटा और पृष्ठभूमि लें।'):
    unsure?t('The two prints only partly align. Check the cloth and try a flatter view.','बूटे पूरी तरह मेल नहीं खाते। कपड़ा देखें और सपाट रखकर फिर जाँचें।'):
    historical?t('These two areas share a similar shape. Compare individual impressions by eye.','दोनों भागों का मुख्य आकार मिलता है। अलग-अलग छापें भी जाँचें।'):t('The main shape matches the approved print. Check individual impressions too.','मुख्य आकार नमूने से मिलता है। अलग-अलग बूटे भी जाँचें।')
  const local=current.scan.spots.filter(s=>s.kind!=='usual').length
  const checked=Object.values(current.decisions).filter(d=>d==='check').length
  const left=historical?t('Section A','भाग A'):t('Approved','स्वीकृत'),right=historical?t('Section B','भाग B'):t('This panel','यह भाग')
  const read=()=>{
    if(!say(title+'. '+line+' '+t(local+' individual flags.',local+' अलग निशान।'),hindi))toast(t('No offline voice available.','ऑफ़लाइन आवाज़ उपलब्ध नहीं है।'))
  }
  return <>
    <div class="lead">
      <div class="between"><div class="eyebrow"><span/>{step}</div>
        <button class="icon compact" aria-label={t('Read comparison','तुलना सुनें')} onClick={read}><Volume2 size={19}/></button>
      </div>
      <h2 aria-live="polite">{title}</h2>
      <p>{line}</p>
    </div>
    <div class="frame-area pair-area">
      <div class="roll-pair">
        <figure><StampView e={base} result={result} base show/><figcaption>{left}</figcaption></figure>
        <figure><StampView e={current} result={result} show/><figcaption>{right}</figcaption></figure>
      </div>
      {!unrelated&&<button class="textlink lens-open" onClick={()=>setMagnify(true)}><SlidersHorizontal size={16}/>{t('Slide to compare','खिसकाकर मिलाएँ')}</button>}
    </div>
    <div class="local-box">
      <button class="roll-line" onClick={open}>
        <img src={current.thumb} alt=""/>
        <span><b>{local?t(local===1?'1 individual flag':local+' individual flags',local+' अलग संकेत'):t('No individual flags','कोई अलग संकेत नहीं')}</b>
        <small>{checked?t(checked+' marked for recheck',checked+' फिर जाँचें'):t('Inspect all '+result.count+' prints','सभी '+result.count+' बूटे देखें')}</small></span>
        <ChevronRight size={20}/>
      </button>
      {repeat&&<p class="field-hint">{t('Check the block and the cloth. Pressure, light or an intentional change can look similar.','ठप्पा और कपड़ा देखें। दबाव, रोशनी या जानबूझकर किया बदलाव भी ऐसा दिख सकता है।')}</p>}
    </div>
    {magnify&&<Sheet title={t('Compare the prints','बूटे मिलाएँ')} close={()=>setMagnify(false)}>
      <div class="swipe-lens">
        <div class="between"><span>{left}</span><span>{right}</span></div>
        <div class="lens-stack">
          <StampView e={current} result={result} index={index}/>
          <div class="lens-before" style={{clipPath:'inset(0 '+(100-slider)+'% 0 0)'}}><StampView e={base} result={result} base/></div>
          <i style={{left:slider+'%'}}/>
          <input aria-label={t('Reveal approved print','स्वीकृत बूटा दिखाएँ')} type="range" min="0" max="100" value={slider} onInput={e=>setSlider(+e.currentTarget.value)}/>
        </div>
        <div class="between lens-pick">
          <button class="secondary" aria-label={t('Previous print','पिछला बूटा')} onClick={()=>setIndex((index+result.count-1)%result.count)}>−</button>
          <span>{t('Print ','बूटा ')}{index+1} / {result.count}</span>
          <button class="secondary" aria-label={t('Next print','अगला बूटा')} onClick={()=>setIndex((index+1)%result.count)}>+</button>
        </div>
      </div>
      {repeat&&<div class="map-explain">
        <Heat entry={current} result={result}/>
        <div><b>{t('Across this panel','इस पूरे भाग में')}</b>
          <span class={'key '+(loss?'':'more')}><i/>{loss?t('Less ink','कम रंग'):t('More ink','अधिक रंग')}</span>
          <small>{t('Median of the aligned prints','मिलाए गए बूटों का मध्य मान')}</small>
        </div>
      </div>}
      <button class="primary full" onClick={()=>setMagnify(false)}><ScanLine size={18}/>{t('Back to comparison','तुलना पर लौटें')}</button>
    </Sheet>}
  </>
}
