import {archiveSrc} from './session'
import { ArrowUpRight, ArrowRight, Camera, ChevronRight, Images, ShieldCheck, Info, ChevronDown, Check, X, Trash2, BookMarked, ScanLine, Focus, Smartphone, Image as ImageIcon, Sun } from 'lucide-preact'
import {useState} from 'preact/hooks'
import {SwatchThumb,useLanguage,Sheet,Rosette} from './common'
import type {Style} from '../swatch/motifs'
import {flags,sourceName,styleName,type Summary, type Entry} from './session'
import {archivesLabel} from './labels'

const patterns=['neel','gul','sona'] as const
export function Home({capture,choose,practice,archive,guide}:{
  capture:()=>void;choose:()=>void;practice:(s:Style)=>void;archive:()=>void;guide:()=>void
}) {
  const {t}=useLanguage()
  return <div class="home">
    <div class="hero">
      <img src={__HERO__} alt={t('A carved printing block resting on indigo floral cotton','नीले फूलों वाले कपड़े पर लकड़ी का छापा')}/>
      <div class="onsite"><span class="dot"/>{t('Works offline','ऑफ़लाइन जाँच')}</div>
    </div>
    <section class="start">
      <div class="eyebrow"><span/>{t('Block print inspection','ब्लॉक प्रिंट की जाँच')}</div>
      <h1>{t('Check a print','छपाई जाँचें')}</h1>
      <p>{t('Spot uneven ink and missed prints. Frame at least four rows and four columns of one motif.','छूटे बूटे और हल्की छपाई खोजें। एक ही बूटे की कम से कम चार कतारें और चार कॉलम फ़्रेम में लें।')}</p>
      <div class="actions">
        <button class="primary" onClick={capture}><Camera size={22}/>{t('Open camera','कैमरा खोलें')}</button>
        <button class="secondary" onClick={choose}><Images size={21}/>{t('Use photo','फ़ोटो चुनें')}</button>
      </div>
    </section>
    <section class="samples">
      <div class="between"><h2>{t('Try a swatch','नमूना आज़माएँ')}</h2><button class="textlink" onClick={guide}>{t('How it works','तरीका देखें')}<ChevronRight size={16}/></button></div>
      <div class="fabric-list">
      {patterns.map(name=><button class="fabric" onClick={()=>practice(name)} aria-label={styleName(name,t)+' · '+t('Practice','अभ्यास')}>
        <div><SwatchThumb pattern={name}/></div>
        <span>{styleName(name,t)}</span>
      </button>)}
      </div>
      <button class="archive" onClick={archive}>
        <img src={archiveSrc} alt=""/>
        <div><strong>{t('Explore a real textile','असली कपड़ा देखें')}</strong><small>{t('Rajasthan · 19th century','राजस्थान · 19वीं सदी')}</small></div>
        
      </button>
    </section>
    <div class="privacy"><ShieldCheck size={17}/>{t('Photos stay on this device.','फ़ोटो इसी डिवाइस पर रहती हैं।')}</div>
  </div>
}

export function Guide({archive,practice}:{archive:()=>void;practice:()=>void}) {
  const {t}=useLanguage()
  const [show,setShow]=useState(false)
  const steps=[
    [Sun,t('Use even light','रोशनी एक समान रखें'),t('Lay one section flat. Avoid folds, glare, deep shadows and decorative borders.','कपड़ा सपाट रखें। सिलवट, तेज़ चमक, गहरी छाया और किनारी को फ़्रेम में न लें।')],
    [Focus,t('Fill the frame','फ़्रेम भरें'),t('Include 4–8 rows and columns of one spaced motif. Straight and staggered repeats both work.','एक ही बूटे की 4–8 कतारें और कॉलम लें। सीधी और आड़ी दोनों कतारें चलेंगी।')],
    [Smartphone,t('Hold the phone parallel','फ़ोन सीधा रखें'),t('Point down. Keep the rows close to horizontal and hold still. Crop out any table or blank edge.','कैमरा नीचे की ओर रखें। पंक्तियाँ सीधी रखें और फ़ोन स्थिर रखें। मेज़ या खाली हिस्सा काट दें।')],
    [ScanLine,t('Review each mark','हर निशान की जाँच करें'),t('Compare the highlighted print to a typical one from the same frame. Keep natural variation or mark it for a closer look.','उभरे हुए निशान को उसी तस्वीर के आम बूटे से मिलाएँ। फ़र्क स्वाभाविक हो तो रहने दें, वरना जाँच के लिए चुनें।')]
  ] as const
  return <div class="content guide">
    <div class="guide-top">
    <div class="eyebrow"><span/>{t('Field guide','काम की गाइड')}</div>
    <h1>{t('A clearer scan','साफ़ जाँच')}</h1>
    <div class="good-bad">
      <div><div class="example"><SwatchThumb pattern="neel"/><span class="corners"/></div><b><Check size={17}/>{t('One motif','एक बूटा')}</b></div>
      <div><div class="example angled"><SwatchThumb pattern="neel"/><span class="corners"/></div><b><X size={17}/>{t('Tilt and borders','झुकाव और किनारी')}</b></div>
    </div>
    <button class="primary full" onClick={practice}>{t('Try a practice scan','अभ्यास करें')}</button>
    </div>
    <div class="steps">{steps.map(([Icon,title,hint])=><section class="step"><div class="step-icon"><Icon size={21}/></div><div><strong>{title}</strong><p>{hint}</p></div></section>)}</div>
    <div class="guide-detail">
      <details>
        <summary>{t('What the phone learns','फ़ोन क्या सीखता है')}<ChevronDown/></summary>
        <p>{t('ButiLens finds a repeated spacing in two directions, aligns the impressions and builds a typical print from this photo. A small neural network compares each impression to the others. It can flag missing, faint, incomplete or extra ink.','ButiLens दो दिशाओं में दोहराव ढूँढता है। तस्वीर के बूटों को मिलाकर नमूना बनाता है। एक छोटा न्यूरल नेटवर्क तुलना करके छूटा बूटा, हल्की, अधूरी या ज़्यादा स्याही दिखा सकता है।')}</p>
        <p>{t('The classifier was trained on simulated prints. The displayed time covers local analysis, excluding photo capture, loading and display.','मॉडल का प्रशिक्षण बनाए गए नमूनों पर हुआ है। समय सिर्फ़ तस्वीर के विश्लेषण का है।')}</p>
      </details>
      <details>
        <summary>{t('Limits and retakes','सीमाएँ और दोबारा जाँच')}<ChevronDown/></summary>
        <p>{t('Check every section by eye too. The tool can miss subtle marks, uniform errors or changes in colour. Dense all-over prints, stripes, mixed motifs and unevenly spaced rows can defeat the grid. Only the marked frame is checked.','हर हिस्सा आँख से भी देखें। छोटे निशान, हर बूटे में एक ही कमी या रंग का फ़र्क छूट सकता है। घनी छपाई, धारियाँ, मिले-जुले बूटे और अनियमित कतारें मुश्किल हैं। जाँच केवल चुने हुए हिस्से की है।')}</p>
      </details>
      <details>
        <summary>{t('Photos, privacy and storage','फ़ोटो और गोपनीयता')}<ChevronDown/></summary>
        <p>{t('Analysis runs here without a server. Only saved checks enter this device’s local logbook. Clearing app or browser storage removes them. Export a copy to keep it elsewhere.','जाँच इसी डिवाइस पर होती है। रिकॉर्ड में केवल आपके सहेजे गए नतीजे रहते हैं। ऐप या ब्राउज़र का डेटा मिटाने पर ये भी मिट जाएँगे। कॉपी रखने के लिए डाउनलोड करें।')}</p>
      </details>
      <button class="archive" onClick={archive}><img src={archiveSrc} alt=""/><div><strong>{t('Test a museum photograph','संग्रहालय की फ़ोटो जाँचें')}</strong><small>{archivesLabel(t)}</small></div></button>
      <button class="textlink attribution" onClick={()=>setShow(true)}><Info size={15}/>{t('Credits and licenses','श्रेय और लाइसेंस')} · {__VERSION__}</button>
    </div>
    {show&&<Sheet title={t('Credits and licenses','श्रेय और लाइसेंस')} close={()=>setShow(false)}><pre class="notices">{__LICENSES__}</pre></Sheet>}
  </div>
}

export function Logbook({items,open,remove,start,error}:{items:Summary[];open:(s:Summary)=>void;remove:(s:Summary)=>void;start:()=>void;error:boolean}){
  const {t,hindi}=useLanguage()
  const [pending,setPending]=useState<Summary>()
  return <div class="content logbook">
    <div class="eyebrow"><span/>{t('On this device','इस डिवाइस पर')}</div>
    <h1>{t('Logbook','रिकॉर्ड')}</h1>
    {error?<p>{t('Local storage is unavailable. You can still export checks as images.','रिकॉर्ड उपलब्ध नहीं है। नतीजे फ़ोटो के रूप में डाउनलोड कर सकते हैं।')}</p>:
    items.length===0 ? <div class="blank-book">
      <div class="blank-logo"><Rosette size={100}/><BookMarked size={43}/></div>
      <h2>{t('No saved prints yet','कोई जाँच नहीं सहेजी गई')}</h2>
      <p>{t('Save a check with a batch name to revisit the marks and your decisions here.','बैच का नाम देकर जाँच सहेजें। यहाँ आप निशान और अपने फ़ैसले फिर देख सकते हैं।')}</p>
      <button class="secondary" onClick={start}><ImageIcon size={19}/>{t('Check a print','छपाई जाँचें')}</button>
    </div>:<div class="entries">{items.map(item=>{
      const candidates=flags(item), count=candidates.filter(i=>item.decisions[i]==='check').length
      return <div class="entry" key={item.id}>
        <button onClick={()=>open(item)}><img src={item.thumb} alt=""/>
        <div><small>{sourceName(item,t)} · {new Date(item.timestamp).toLocaleDateString(hindi?'hi-IN':'en-IN',{day:'numeric',month:'short'})}</small>
        <strong>{item.name}</strong><small>{t(count+' for review',count+' जाँच के लिए')} · {t(candidates.filter(i=>!item.decisions[i]).length+' undecided',candidates.filter(i=>!item.decisions[i]).length+' बाकी')}</small>
        </div></button><button class="icon" aria-label={t('Delete ','मिटाएँ ')+item.name} onClick={()=>setPending(item)}><Trash2 size={18}/></button>
      </div>
    })}</div>}
    {pending&&<Sheet title={t('Delete this check?','यह रिकॉर्ड मिटाएँ?')} close={()=>setPending(undefined)}>
      <p>{t('This removes the saved photo and decisions for ','इस रिकॉर्ड की तस्वीर और फ़ैसले मिट जाएँगे। ')}<b>{pending.name}</b></p>
      <div class="actions"><button class="secondary" onClick={()=>setPending(undefined)}>{t('Cancel','रद्द करें')}</button>
      <button class="primary danger" onClick={()=>{remove(pending);setPending(undefined)}}>{t('Delete','मिटाएँ')}</button></div>
    </Sheet>}
  </div>
}
