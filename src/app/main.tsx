import { render } from 'preact'
import { useEffect,useRef,useState,useLayoutEffect } from 'preact/hooks'
import { LoaderCircle } from 'lucide-preact'
import { Header,LanguageContext,Sheet,type Tab } from './common'
import { Home,Guide,Logbook } from './home'
import { CameraView,CropView,Practice,RetakeView } from './input'
import { Result } from './result'
import { archiveSrc,book,decodeFile,native,inspectSection,signal,type Entry,type Summary,type Source } from './session'
import { RollFlow,RollList,type RollStart,type RollEvent } from './roll'
import { presets,type Marks } from '../swatch/cloth'
import type { Style } from '../swatch/motifs'
import type { Retake } from '../vision/extract'

type Route=Tab|'practice'|'capture'|'crop'|'result'|'retake'|'roll'
const mainTabs:Tab[]=['home','rolls','book','guide']
const top=(r:Route):r is Tab=>(mainTabs as string[]).includes(r)
const langKey='butilens-lang'
// An explicit practice link opens the editor. It can never grant access to a
// camera or photo, automatically start a scan or set the model's output.
const sampleLink=!native&&location.hash==='#indigo'
const museumLink=!native&&location.hash==='#museum'
const rollLink=!!museumLink||(!native&&location.hash==='#roll')
function App(){
  const [hindi,setHindi]=useState(()=>{try{return localStorage.getItem(langKey)==='hi'}catch{return false}})
  const t=(en:string,hi:string)=>hindi?hi:en
  const [route,setRoute]=useState<Route>(sampleLink?'practice':rollLink?'roll':'home')
  const [start,setStart]=useState<RollStart>({mode:museumLink?'museum':'demo'})
  const rollEvent=useRef<RollEvent|undefined>(undefined)
  const startRoll=(intent:RollStart)=>{setStart(intent);setRoute('roll')}
  const [previous,setPrevious]=useState<Tab>('home')
  const [photo,setPhoto]=useState(''), [source,setSource]=useState<Source>(sampleLink?'practice':'photo')
  const [pattern,setPattern]=useState<Style>('neel'),[marks,setMarks]=useState<Marks>(sampleLink?{...presets.neel}:{})
  const [entry,setEntry]=useState<Entry>()
  const [saved,setSaved]=useState(false), [changed,setChanged]=useState(false)
  const [fromBook,setFromBook]=useState(false)
  const [items,setItems]=useState<Summary[]>([])
  const [reason,setReason]=useState<Retake>('pattern')
  const [busy,setBusy]=useState(false),[storageError,setStorageError]=useState(false)
  const [notice,setNotice]=useState(''),[leave,setLeave]=useState<Route>()
  const notifyTimer=useRef<number>(0)
  const input=useRef<HTMLInputElement>(null)
  const toast=(msg:string)=>{
    setNotice(msg)
    window.clearTimeout(notifyTimer.current)
    notifyTimer.current=window.setTimeout(()=>setNotice(''),3400)
  }
  const go=(to:Route)=>{
    if(top(to)) {
      // Clear the launch shortcut in the same navigation as leaving it.
      // A refresh can arrive before the next paint or passive effect.
      if(!native&&['#indigo','#roll','#museum'].includes(location.hash)){
        try{history.replaceState(history.state,'',location.href.split('#')[0])}catch{/* local files */}
      }
      setEntry(undefined);setSaved(false);setChanged(false);setPhoto('');setFromBook(false);setPrevious(to)
      setNotice('')
    }
    setRoute(to)
  }
  const requestLeave=(to:Route)=>{if(changed)setLeave(to);else go(to)}
  const tabBack=()=>go(previous)
  const workflowBack=()=>requestLeave(fromBook?'book':source==='practice'?'practice':'crop')
  const back=()=>{
    const sheet=document.querySelector('dialog[open]')
    if(sheet){sheet.dispatchEvent(new Event('cancel',{cancelable:true}));return}
    if(busy)return
    if(route==='roll'&&rollEvent.current?.('back'))return
    if(route==='home'){native?.close();return}
    if(route==='result'||route==='retake')workflowBack()
    else if(top(route))go('home')
    else tabBack()
  }
  const choose=()=>{
    if(native){native.selectPhoto();return}
    input.current?.click()
  }
  const openPractice=(name:Style)=>{
    setPattern(name);setMarks({...presets[name]});setSource('practice');setRoute('practice')
  }
  const capture=()=>{
    if(native){native.capture(hindi);return}
    setRoute('capture')
  }
  const showPhoto=(src:string,kind:Source)=>{setPhoto(src);setSource(kind);setRoute('crop')}
  const archive=()=>showPhoto(archiveSrc,'archive')
  const photoError=()=>toast(t('Choose a valid photo under 32 MB.','32 MB से छोटी सही फ़ोटो चुनें।'))
  const loadFile=async(file:File)=>{
    try{showPhoto(await decodeFile(file),'photo')}
    catch{photoError()}
  }
  const scan=async(c:HTMLCanvasElement)=>{
    if(busy)return
    setBusy(true)
    setChanged(false)
    signal()
    try{
      const result=await inspectSection(c,source,pattern)
      if(!result.ok){setReason(result.reason);setRoute('retake');return}
      const {entry}=result
      setEntry(entry);setFromBook(false);setSaved(false)
      setRoute('result');signal(entry.scan.spots.some(s=>s.kind!=='usual')?2:1)
    } catch {toast(t('Analysis could not start. Please try again.','जाँच शुरू नहीं हुई। फिर कोशिश करें।'))}
    finally{setBusy(false)}
  }
  const storeError=()=>toast(t('Local storage unavailable. Export a copy instead.','रिकॉर्ड उपलब्ध नहीं है। कॉपी डाउनलोड करें।'))
  const refresh=async()=>{
    try{setItems(await book.list());setStorageError(false)}
    catch{setStorageError(true)}
  }
  const save=async(next:Entry)=>{
    try{
      await book.put(next)
      setEntry(next);setChanged(false);setSaved(true);signal()
      toast(t('Saved to logbook','रिकॉर्ड में सहेजा गया'))
      return true
    }catch{storeError();return false}
  }
  const open=async(summary:Summary)=>{
    try{
      setEntry(await book.load(summary))
      setFromBook(true);setSaved(true);setChanged(false);setRoute('result')
    }catch{storeError()}
  }
  const remove=async(summary:Summary)=>{
    try{await book.remove(summary.id);await refresh();toast(t('Check deleted','रिकॉर्ड मिटाया गया'))}
    catch{storeError()}
  }
  useLayoutEffect(()=>{
    document.documentElement.lang=hindi?'hi':'en'
    try{localStorage.setItem(langKey,hindi?'hi':'en')}catch{/* Saving a preference is optional. */}
  },[hindi])
  useEffect(()=>{
    if(route==='book')void refresh()
    window.scrollTo(0,0)
    const main=document.querySelector<HTMLElement>('main')
    main?.focus({preventScroll:true})
  },[route])
  useEffect(()=>{
    window.butiEvent=(kind,value='')=>{
      if(kind==='back'){back();return}
      if(route==='roll'&&rollEvent.current?.(kind,value))return
      if(kind==='camera'||kind==='photo')showPhoto('data:image/jpeg;base64,'+value,kind)
      if(kind==='storage')photoError()
      if(kind==='cameraUnavailable')toast(t('Allow camera access or use a photo.','कैमरे की अनुमति दें या फ़ोटो चुनें।'))
      if(kind==='exported')toast(t('Report saved','रिपोर्ट सहेजी गई'))
      if(kind==='exportError')toast(t('Could not save the report.','रिपोर्ट सहेजी नहीं गई।'))
      if(kind==='noVoice')toast(t('No offline voice for this language.','इस भाषा की ऑफ़लाइन आवाज़ उपलब्ध नहीं है।'))
    }
    return ()=>{delete window.butiEvent}
  })
  const browserBack=useRef(back)
  browserBack.current=back
  useEffect(()=>{
    if(native)return
    if(!top(route)&&!history.state?.buti) {
      try{history.pushState({buti:true},'')}catch{/* Embedders can disable history. */}
    }
    const pop=()=>{if(!top(route)){browserBack.current();if(route==='result'||route==='retake'||route==='roll')history.pushState({buti:true},'')}}
    window.addEventListener('popstate',pop)
    return ()=>window.removeEventListener('popstate',pop)
  },[route])
  return <LanguageContext.Provider value={{hindi,t,toggle:()=>setHindi(!hindi)}}>
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,image/bmp" hidden
      onChange={e=>{const file=e.currentTarget.files?.[0];if(file)void loadFile(file);e.currentTarget.value=''}}/>
    {top(route)&&<Header tab={route} goto={go}/>}
    <main tabIndex={-1} class={top(route)?'root':'workflow'}>
      {route==='home'&&<Home capture={capture} choose={choose} practice={openPractice} archive={archive} guide={()=>go('guide')} roll={demo=>startRoll({mode:demo?'demo':'new'})}/>}
      {route==='rolls'&&<RollList open={startRoll}/>}
      {route==='roll'&&<RollFlow start={start} event={rollEvent} leave={tabBack} list={()=>go('rolls')} toast={toast}/>}
      {route==='guide'&&<Guide archive={archive} practice={()=>openPractice('neel')}/>}
      {route==='book'&&<Logbook items={items} open={open} remove={remove} start={()=>go('home')} error={storageError}/>}
      {route==='capture'&&<CameraView back={tabBack} captured={src=>showPhoto(src,'camera')} choose={choose}/>}
      {route==='practice'&&<Practice pattern={pattern} marks={marks} setMarks={setMarks} back={tabBack} run={scan}/>}
      {route==='crop'&&<CropView src={photo} run={scan} archive={source==='archive'} back={tabBack}/>}
      {route==='retake'&&<RetakeView why={reason} back={workflowBack} newScan={()=>go('home')}/>}
      {route==='result'&&entry&&<Result entry={entry} update={e=>{setEntry(e);setSaved(false);setChanged(true)}} save={save} back={workflowBack}
        finish={()=>requestLeave('home')} saved={saved} fromBook={fromBook} toast={toast}/>}
    </main>
    {busy&&<div class="busy" role="status"><LoaderCircle size={40} class="spinner"/>{t('Checking repeats…','बूटों की जाँच हो रही है…')}</div>}
    {notice&&<div class="toast" role="status">{notice}</div>}
    {leave&&<Sheet title={t('Leave without saving?','बिना सहेजे बाहर जाएँ?')} close={()=>setLeave(undefined)}>
      <p>{t('Your unsaved decisions will be lost.','बिना सहेजे हुए फ़ैसले मिट जाएँगे।')}</p>
      <div class="actions">
        <button class="secondary" onClick={()=>setLeave(undefined)}>{t('Stay','वापस')}</button>
        <button class="primary danger" onClick={()=>{setLeave(undefined);setChanged(false);go(leave)}}>{t('Discard','छोड़ें')}</button>
      </div>
    </Sheet>}
  </LanguageContext.Provider>
}
render(<App/>,document.querySelector('#app')!)
