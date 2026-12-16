import {useEffect,useRef,useState} from 'preact/hooks'
import {ArrowRight,Check,ChevronRight,Download,Layers,Lock,Plus,ShieldCheck,Trash2,Unlock,Camera,Images,ScanLine} from 'lucide-preact'
import {useLanguage,Rosette} from './common'
import {counts,rolls,type Panel,type Roll} from './roll-store'
import {status,verdict} from './roll-pdf'
import type {Translate} from './session'
import {museumPair,shrink} from './session'
import type {RollStart} from './roll'

export function RollList({open}:{open:(s:RollStart)=>void}) {
  const {t,hindi}=useLanguage()
  const [items,setItems]=useState<Roll[]>()
  const [error,setError]=useState(false)
  useEffect(()=>{
    const refresh=()=>{rolls.list().then(setItems).catch(()=>setError(true))}
    refresh();window.addEventListener('focus',refresh)
    return ()=>window.removeEventListener('focus',refresh)
  },[])
  return <section class="content rolls">
    <div class="eyebrow"><span/>{t('On this device','इस फ़ोन पर')}</div>
    <h1>{t('Fabric rolls','कपड़े के थान')}</h1>
    <p>{t('Approve a good print first. Compare later panels to catch a change across every motif.','पहले अच्छी छपाई चुनें। आगे के भाग मिलाकर हर बूटे में बार-बार होने वाला बदलाव देखें।')}</p>
    <div class="actions">
      <button class="primary" onClick={()=>open({mode:'new'})}><Plus size={20}/>{t('New roll','नया थान')}</button>
      <button class="secondary" onClick={()=>open({mode:'demo'})}>{t('Try roll demo','डेमो देखें')}<ArrowRight size={17}/></button>
    </div>
    <button class="archive museum-option" onClick={()=>open({mode:'museum'})}>
      <img src={museumPair[0]} alt=""/>
      <div><strong>{t('Compare a real textile','असली कपड़ा मिलाएँ')}</strong><small>{t('Two regions from one museum photograph','संग्रहालय की एक फ़ोटो के दो भाग')}</small></div>
    </button>
    {error?<p role="alert">{t('Local records unavailable. Enable site storage to use rolls.','स्थानीय रिकॉर्ड उपलब्ध नहीं है। थान के लिए स्टोरेज चालू करें।')}</p>:
      !items?<p>{t('Loading…','खुल रहा है…')}</p>:items.length?<div class="roll-rows">
        {items.map(r=><button key={r.id} class="roll-line" onClick={()=>open({mode:'saved',id:r.id})}>
          <img alt="" src={r.reference.thumb}/>
          <span><b>{r.name}</b><small>{r.demo&&t('Practice · ','अभ्यास · ')}{new Date(r.updated).toLocaleDateString(hindi?'hi-IN':'en-IN',{day:'numeric',month:'short'})} · {r.panels.length} {t('checked','जाँचे')}</small>
            <small class={counts(r).hold?'held':'safe'}>{r.closed?t('Closed','बंद'):counts(r).hold?t(counts(r).hold+' on hold',counts(r).hold+' रोके गए'):t('Open','जारी')}</small>
          </span><ChevronRight size={20}/>
        </button>)}
      </div>:<div class="blank-book"><div class="step-icon"><Layers/></div><h2>{t('No saved rolls yet','कोई थान दर्ज नहीं है')}</h2>
        <p>{t('Each roll keeps one reference, the photos you save and your decisions. Clearing app or browser data erases these records.','हर थान में नमूना, सहेजी हुई फ़ोटो और फ़ैसले रहते हैं। ऐप या ब्राउज़र का डेटा मिटाने पर ये भी हट जाएँगे।')}</p>
      </div>}
  </section>
}
type SummaryProps={
  r:Roll
  add:()=>void
  view:(p:Panel)=>void
  change:(task:'delete'|'end'|'rename'|'export'|'reference')=>void
}
export function Board({r,add,view,change}:SummaryProps){
  const {t}=useLanguage()
  const {total,hold}=counts(r)
  const [filter,setFilter]=useState(false)
  const visible=r.panels.filter(x=>!filter||!hold||x.disposition==='hold').reverse()
  return <section class="board">
    <div class="board-heading">
      <div class="between">
        <div class="eyebrow"><span/>{r.demo?t('Practice roll','अभ्यास का थान'):t('Fabric roll','कपड़े का थान')}</div>
        <button class="textlink" onClick={()=>change('rename')}>{t('Rename','नाम बदलें')}</button>
      </div>
      <h2>{r.name}</h2>
      <button class="ref-strip" onClick={()=>change('reference')}>
        <img src={r.reference.thumb} alt=""/>
        <span><b>{t('Approved reference','स्वीकृत नमूना')}</b><small>{r.reference.positions} {t('prints','बूटे')} · {new Date(r.reference.time).toLocaleDateString('en-IN')}</small></span>
        <ChevronRight size={19}/>
      </button>
      <div class="roll-counts">
        <span><b>{r.panels.length}</b>{t(r.panels.length===1?'Panel':'Panels','भाग')}</span>
        <span><b>{total}</b>{t('Prints','बूटे')}</span>
        <span class={hold?'held':'safe'}><b>{hold}</b>{t('On hold','रोके गए')}</span>
      </div>
      <div class="actions">
        {r.closed?<button class="primary" onClick={()=>change('end')}><Unlock size={17}/>{t('Reopen roll','थान फिर खोलें')}</button>:
          <button class="primary" onClick={add}><Plus size={20}/>{t('Next panel','अगला भाग')}</button>}
        <button class="secondary" onClick={()=>change('export')}><Download size={17}/>{t('Save PDF','PDF सहेजें')}</button>
      </div>
      {r.closed&&<p class="field-hint">{t('Closed on ','बंद किया ')+new Date(r.closed).toLocaleDateString('en-IN')}</p>}
      <small class="hint"><ShieldCheck size={16}/>{r.demo?t('Practice photos only · saved locally','अभ्यास की फ़ोटो · यहीं सहेजी'):t('Stored on this device only','सिर्फ़ इसी डिवाइस पर')}</small>
    </div>
    <div class="panel-list">
      <div class="between">
        <h3>{t('Panel history','भागों का रिकॉर्ड')}</h3>
        {!!hold&&<button class="textlink" aria-pressed={filter} onClick={()=>setFilter(!filter)}>{filter?t('Show all','सभी देखें'):t('On hold only','केवल रुके हुए')}</button>}
      </div>
      {!visible.length?<p>{t('Reference saved. Check your first panel to start a record.','नमूना सहेजा गया। पहला भाग जाँचें।')}</p>:visible.map(p=>
        <button class="roll-line" key={p.id} onClick={()=>view(p)}>
          <img src={p.thumb} alt=""/>
          <span><b>{'#'+String(p.number).padStart(2,'0')+'  '+(p.label||t('Panel','भाग'))}</b>
            <small>{verdict(p,t)}{p.local?' · '+p.local+t(' local',' अलग'):''}</small>
            <small class={p.disposition==='hold'?'held':'safe'}>{status(p,t)}</small>
          </span><ChevronRight size={19}/>
        </button>)}
      <div class="board-end">
        {!r.closed&&<button class="textlink" disabled={hold>0} onClick={()=>change('end')}><Lock size={15}/>{t('Close roll','थान बंद करें')}</button>}
        <button class="textlink" onClick={()=>change('delete')}><Trash2 size={15}/>{t('Delete roll','थान हटाएँ')}</button>
      </div>
      {!!hold&&<p class="field-hint">{t('Review the held panels before closing this roll.','थान बंद करने से पहले रोके गए भाग जाँचें।')}</p>}
    </div>
  </section>
}
export function RollName({value,set}:{value:string;set:(s:string)=>void}) {
  const {t}=useLanguage()
  return <label class="roll-name"><span>{t('Roll name','थान का नाम')}</span>
    <input class="field" type="text" maxLength={42} value={value} onInput={e=>set(e.currentTarget.value)} placeholder={t('e.g. Blue floral · 04','जैसे नीले फूल · 04')}/>
  </label>
}

export function CaptureIntro({r,name,setName,choose,capture,demo}:{r?:Roll;name:string;setName:(v:string)=>void;choose:()=>void;capture:()=>void;demo:()=>void}){
  const {t}=useLanguage()
  return <div class="roll-intro">
    {r?<div class="intro-art"><img alt="" src={r.reference.thumb}/><b><Check size={17}/>{t('Reference','नमूना')}</b></div>:
      <div class="intro-symbol"><Rosette size={64}/></div>}
    <div class="eyebrow"><span/>{r?r.name:t('First step','पहला कदम')}</div>
    <h2>{r?t('Photograph the next panel','अगले भाग की फ़ोटो लें'):t('Start with a good print','अच्छी छपाई से शुरू करें')}</h2>
    <p>{r?t('Use the same design, lighting and background. Keep at least four full rows and four columns in view.','वही डिज़ाइन, रोशनी और पृष्ठभूमि रखें। कम से कम चार पूरी पंक्तियाँ और चार कॉलम लें।'):
      t('Pick a section you trust. Lay it flat and frame four to eight rows and columns of a single motif.','भरोसेमंद भाग चुनें। कपड़ा सपाट रखें और एक ही बूटे की चार से आठ कतारें और कॉलम लें।')}</p>
    {!r&&<RollName value={name} set={setName}/>}
    <div class="actions">
      <button class="primary" onClick={capture}><Camera size={20}/>{t('Open camera','कैमरा खोलें')}</button>
      <button class="secondary" onClick={choose}><Images size={19}/>{t('Use photo','फ़ोटो चुनें')}</button>
    </div>
    <small class="hint"><ShieldCheck size={15}/>{t('Keep photos on this device','फ़ोटो इसी फ़ोन पर रखें')}</small>
    {!r&&<button class="textlink" onClick={demo}>{t('Try with practice cloth','नमूने पर आज़माएँ')}<ArrowRight size={16}/></button>}
  </div>
}
const choices=['crown','smear','local','none','gul'] as const
export type Scenario=typeof choices[number]
function scenarioNames(t:Translate):Record<Scenario,string> {
  return {crown:t('Worn tip','घिसा सिरा'),smear:t('Extra ink','अधिक रंग'),local:t('One skip','एक छूटा'),none:t('Intact','सही छाप'),gul:t('Other motif','दूसरा बूटा')}
}
const samples=__ROLL_INPUTS__
export function DemoFrame({r,name,setName,run,scenario,setScenario}:{
  r?:Roll;name:string;setName:(s:string)=>void;run:(c:HTMLCanvasElement)=>void;scenario:Scenario;setScenario:(s:Scenario)=>void
}) {
  const {t}=useLanguage()
  const image=useRef<HTMLImageElement>(null)
  const [loaded,setLoaded]=useState('')
  const mode=r?scenario:'base'
  const names=scenarioNames(t)
  return <div class="split roll-demo">
    <div class="lead">
      <div class="eyebrow"><span/>{r?t('Practice · panel '+(r.panels.length+1),'अभ्यास · भाग '+(r.panels.length+1)):t('Practice · reference','अभ्यास · नमूना')}</div>
      <h2>{r?t('Test the next panel','अगला भाग जाँचें'):t('Approve a good print','अच्छी छपाई चुनें')}</h2>
      <p>{r?t('Change the cloth below. The phone checks the pixels against your approved print.','कपड़ा बदलें। फ़ोन तस्वीर को स्वीकृत नमूने से मिलाता है।'):
        t('Start with 25 intact flowers. Then see what happens when a detail disappears from every one.','25 पूरे फूलों से शुरू करें। फिर देखें कि हर फूल का एक हिस्सा छूटने पर क्या होता है।')}</p>
    </div>
    <div class="frame-area"><div class="frame demo-swatch">
      <img ref={image} key={mode} width={640} height={640} src={samples[mode]} onLoad={()=>setLoaded(mode)}
        alt={r?names[scenario]:t('Indigo practice cloth','नीला अभ्यास कपड़ा')}/>
    </div></div>
    <div class="tools">
      {r?<div class="scenario-grid">
        {choices.map(s=><button aria-pressed={scenario===s} onClick={()=>setScenario(s)}>{names[s]}</button>)}
      </div>:<RollName value={name} set={setName}/>}
      <button class="primary full" onClick={()=>run(shrink(image.current!,640))} disabled={loaded!==mode||(!r&&!name.trim())}>
        {r?<ScanLine size={21}/>:<Check size={20}/>}{r?t('Compare panel','भाग मिलाएँ'):t('Approve reference','नमूना स्वीकारें')}
      </button>
      <small class="hint"><ShieldCheck size={15}/>{r?t('Generated cloth · checked on this device','कृत्रिम कपड़ा · इसी फ़ोन पर जाँच'):t('Saves a practice roll on this device','अभ्यास का थान इसी फ़ोन पर सहेजें')}</small>
    </div>
  </div>
}
