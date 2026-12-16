import {useLayoutEffect,useState} from 'preact/hooks'
import {LoaderCircle,ScanLine} from 'lucide-preact'
import {Bar,useLanguage} from './common'
import {inspectSection,loadImage,museumPair,shrink,type Entry} from './session'
import {compareRoll,type Comparison} from '../vision/roll'
import {PairView} from './roll-pair'
import {Result} from './result'
import type {RollEvent} from './roll'

async function read(src:string) {
  const frame=await inspectSection(shrink(await loadImage(src),920),'archive')
  if(!frame.ok)throw Error('Crop could not be aligned')
  return {...frame.entry,accession:'1952.192' as const}
}
export function MuseumPair({event,leave,toast}:{event:{current:RollEvent|undefined};leave:()=>void;toast:(s:string)=>void}){
  const {t}=useLanguage()
  const [busy,working]=useState(false),[local,showLocal]=useState(false)
  const [pair,setPair]=useState<{base:Entry;current:Entry;result:Comparison}>()
  const back=()=>{if(busy)return;if(local)showLocal(false);else if(pair)setPair(undefined);else leave()}
  useLayoutEffect(()=>{
    event.current=kind=>{if(kind==='back'){back();return true}return false}
    return ()=>{event.current=undefined}
  })
  useLayoutEffect(()=>{window.scrollTo(0,0)},[local,pair])
  const check=async()=>{
    if(busy)return
    working(true)
    try{
      const base=await read(museumPair[0]),current=await read(museumPair[1])
      setPair({base,current,result:compareRoll(base.scan.profile!,current.scan)})
    }catch{toast(t('These sections could not be aligned.','इन भागों का मेल नहीं मिला।'))}
    finally{working(false)}
  }
  if(pair&&local)return <Result entry={pair.current} panel="read" back={back} finish={back} saved={false} fromBook={false} toast={toast} update={()=>{}} save={async()=>false}/>
  return <div class="flow roll-flow museum-pair">
    <Bar title={t('Museum textile','संग्रहालय का कपड़ा')} back={back}/>
    {pair?<div class="split roll-result">
      <PairView {...pair} toast={toast} open={()=>showLocal(true)} step={t('Historical sample','पुराना नमूना')}/>
      <div class="panel-action">
        <p>{t('The phone found '+pair.base.scan.spots.length+' prints in A and '+pair.current.scan.spots.length+' in B. No quality labels exist for this photograph.',
          'फ़ोन ने A में '+pair.base.scan.spots.length+' और B में '+pair.current.scan.spots.length+' बूटे ढूँढे। इस फ़ोटो की गुणवत्ता के लेबल उपलब्ध नहीं हैं।')}</p>
        <button class="primary full" onClick={leave}>{t('Done','हो गया')}</button>
      </div>
    </div>:<div class="split">
      <div class="lead"><div class="eyebrow">{t('Printed cotton · 1700s','छपा सूती कपड़ा · 18वीं सदी')}</div>
        <h2>{t('One cloth, two sections','एक कपड़ा, दो भाग')}</h2>
        <p>{t('Can the phone match a hand-printed motif in two different areas? Both crops come from one photograph.','क्या फ़ोन अलग-अलग हिस्सों के बूटे मिला सकता है? दोनों भाग एक ही फ़ोटो से लिए गए हैं।')}</p>
      </div>
      <div class="frame-area"><div class="roll-pair">
        {museumPair.map((src,i)=><figure><img src={src} alt={t('Printed fabric','छपा कपड़ा')}/><figcaption>{t('Section ','भाग ')+(i?'B':'A')}</figcaption></figure>)}
      </div></div>
      <div class="tools"><p>{t('This checks alignment. No defects have been added.','यह आकार मिलाने की जाँच है। कोई कमी नहीं जोड़ी गई है।')}</p>
        <button class="primary full" onClick={check} disabled={busy}><ScanLine size={20}/>{t('Compare sections','भाग मिलाएँ')}</button>
        <small class="hint">{t('Cleveland Museum of Art','क्लीवलैंड कला संग्रहालय')} · 1952.192 · CC0</small>
      </div>
    </div>}
    {busy&&<div class="busy" role="status"><LoaderCircle size={38} class="spinner"/>{t('Checking both sections…','दोनों भागों की जाँच…')}</div>}
  </div>
}
