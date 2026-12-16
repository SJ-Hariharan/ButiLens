import {useEffect,useLayoutEffect,useRef,useState} from 'preact/hooks'
import {Check,Flag,LoaderCircle,RotateCcw,ShieldCheck} from 'lucide-preact'
import {Bar,Sheet,useLanguage} from './common'
import {CameraView,CropView,RetakeView} from './input'
import {Result} from './result'
import {Board,CaptureIntro,DemoFrame,RollName,type Scenario} from './roll-board'
import {PairView} from './roll-pair'
import {MuseumPair} from './roll-museum'
import {rolls,openRoll,revised,newPanel,ConcurrentEdit,type Roll,type Panel} from './roll-store'
import {compareRoll,type Comparison} from '../vision/roll'
import {decodeFile,inspectSection,native,signal,type Entry,type Source} from './session'
import {exportReport,status} from './roll-pdf'
import type {Retake} from '../vision/extract'
export {RollList} from './roll-board'

export type RollStart={mode:'demo'|'new'|'museum'}|{mode:'saved';id:string}
export type RollEvent=(kind:string,value?:string)=>boolean
type Stage='load'|'input'|'camera'|'crop'|'retake'|'approve'|'board'|'compare'|'local'
type Modal='rename'|'delete'|'end'|'discard'|'reference'|'conflict'|'hold'|'keep'|'release'|'mark'
interface Props {
  start:RollStart
  event:{current:RollEvent|undefined}
  leave:()=>void
  list:()=>void
  toast:(msg:string)=>void
}
export function RollFlow(props:Props) {
  return props.start.mode==='museum'?<MuseumPair {...props}/>:<RollSession {...props}/>
}
function RollSession({start,event,leave,list,toast}:Props){
  const {t,hindi}=useLanguage()
  const [stage,go]=useState<Stage>(start.mode==='saved'?'load':'input')
  const [demo,setDemo]=useState(start.mode==='demo')
  const [name,setName]=useState(start.mode==='demo'?t('Indigo sampler','नीला नमूना'):'')
  const [scenario,setScenario]=useState<Scenario>('crown')
  const [r,setRoll]=useState<Roll>()
  const [base,setBase]=useState<Entry>()
  const [photo,setPhoto]=useState('')
  const [source,setSource]=useState<Source>('photo')
  const [entry,setEntry]=useState<Entry>()
  const [reason,setReason]=useState<Retake>('pattern')
  const [match,setMatch]=useState<Comparison>()
  const [modal,show]=useState<Modal>()
  const [panel,setPanel]=useState<Panel>()
  const [label,setLabel]=useState(''),[note,setNote]=useState('')
  const [busy,setBusy]=useState('')
  const input=useRef<HTMLInputElement>(null)
  const inUse=useRef(false)
  const dirty=!panel&&entry&&(Object.keys(entry.decisions).length||label.trim()||note.trim())
  const failStorage=()=>t('Could not open local records. Check free space and browser storage.','रिकॉर्ड नहीं खुला। खाली जगह और स्टोरेज जाँचें।')
  const work=async(title:string,run:()=>Promise<void>,message?:string)=>{
    if(inUse.current)return
    inUse.current=true;setBusy(title)
    try{await run()}
    catch(e){
      if(e instanceof ConcurrentEdit)show('conflict')
      else {toast(message||failStorage());if(stage==='load')go('input')}
    }finally{inUse.current=false;setBusy('')}
  }
  const saving=t('Saving on this device…','इसी डिवाइस पर सहेज रहे हैं…')
  const reading=t('Opening record…','रिकॉर्ड खुल रहा है…')
  const clear=()=>{
    show(undefined);setLabel('');setNote('');setPanel(undefined);setEntry(undefined);setMatch(undefined);setPhoto('')
  }
  const board=()=>{clear();go('board')}
  const add=()=>{clear();go('input')}
  const discard=()=>{
    if(panel)board()
    else {show(undefined);setEntry(undefined);setNote('');setLabel('');setMatch(undefined);go(photo&&!demo?'crop':'input')}
  }
  const back=()=>{
    if(inUse.current)return
    if(modal){if(modal==='conflict')list();else show(undefined);return}
    switch(stage){
      case 'board':list();break
      case 'input':if(r)board();else leave();break
      case 'local':go(match?'compare':'approve');break
      case 'approve':case 'compare':if(dirty)show('discard');else discard();break
      case 'retake':go(demo?'input':'crop');break
      case 'camera':case 'crop':add();break
      default:leave()
    }
  }
  const makeRoll=async(e:Entry)=>{
    const safe=name.trim()||t('Roll ','थान ')+new Date(e.timestamp).toLocaleDateString('en-IN')
    const fresh=openRoll(safe,e,demo)
    await rolls.save(fresh,{entry:e})
    setRoll(fresh);setBase(e);setName(fresh.name);signal()
    if(demo)add();else board()
  }
  const analyze=async(c:HTMLCanvasElement)=>{
    await work(t('Checking the print…','छपाई की जाँच…'),async()=>{
      signal()
      const result=await inspectSection(c,demo?'practice':source,r&&scenario==='gul'?'gul':'neel')
      if(!result.ok){setReason(result.reason);go('retake');return}
      const e=result.entry
      if(!base){
        if(demo){await makeRoll(e);return}
        setEntry(e);go('approve')
        return
      }
      const check=compareRoll(base.scan.profile!,e.scan)
      setEntry(e);setMatch(check)
      setLabel('');setNote('');go('compare')
      signal(check.state==='repeat'||e.scan.spots.some(s=>s.kind!=='usual')?2:1)
    },t('Check failed. Allow local storage and try again.','जाँच नहीं हुई। स्टोरेज चालू करके फिर कोशिश करें।'))
  }
  const inspectSaved=(p:Panel)=>work(reading,async()=>{
    const detail=await rolls.image(p.id)
    if(!detail.comparison)throw Error('No comparison')
    setEntry(detail.entry);setMatch(detail.comparison);setPanel(p);go('compare')
  })
  const updateRoll=(properties:Partial<Pick<Roll,'name'|'panels'|'closed'>>)=>work(saving,async()=>{
    const latest=revised(r!,properties)
    await rolls.save(latest)
    setRoll(latest);signal();board()
  })
  const record=(decision:'hold'|'keep')=>work(saving,async()=>{
    const next=newPanel(r!,entry!,match!,decision,label,note)
    const fresh=revised(r!,{panels:[...r!.panels,next]})
    await rolls.save(fresh,{entry:entry!,comparison:match})
    setRoll(fresh);signal();board()
    toast(decision==='hold'?t('Panel on hold','भाग रोका गया'):t('Panel accepted','भाग स्वीकार किया'))
    if(demo)setScenario(scenario==='crown'?'none':scenario==='none'?'local':'smear')
  })
  const decideAgain=(release:boolean)=>{
    const panels=r!.panels.map(p=>p.id!==panel!.id?p:{...p,disposition:release?'resolved' as const:'hold' as const,resolvedAt:release?Date.now():undefined})
    void updateRoll({panels})
  }
  const choose=()=>native?native.selectPhoto():input.current?.click()
  const capture=()=>native?native.capture(hindi):go('camera')
  const usePhoto=(src:string,kind:Source)=>{setSource(kind);setPhoto(src);go('crop')}
  const load=(f:File)=>work(t('Opening photo…','फ़ोटो खुल रही है…'),async()=>{
    usePhoto(await decodeFile(f),'photo')
  },t('Choose a valid photo under 32 MB.','32 MB से छोटी सही फ़ोटो चुनें।'))
  useLayoutEffect(()=>{
    event.current=(kind,value)=>{
      if(kind==='back'){back();return true}
      if((kind==='photo'||kind==='camera')&&value){usePhoto('data:image/jpeg;base64,'+value,kind);return true}
      return false
    }
    return ()=>{event.current=undefined}
  })
  useEffect(()=>{
    if(start.mode==='saved')void work(reading,async()=>{
      const item=await rolls.get(start.id),reference=await rolls.image(item.id)
      setRoll(item);setBase(reference.entry);setName(item.name);setDemo(item.demo);board()
    })
  },[start])
  useLayoutEffect(()=>{
    window.scrollTo(0,0)
    document.querySelector<HTMLElement>('main')?.focus({preventScroll:true})
  },[stage])
  useEffect(()=>{
    if(!dirty||native)return
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[!!dirty])
  const title=stage==='board'?t('Roll record','थान का रिकॉर्ड'):stage==='compare'?t('Compare prints','छाप मिलाएँ'):stage==='approve'?t('Review reference','नमूना देखें'):
    demo?t('Roll demo','थान का अभ्यास'):r?t('Next panel','अगला भाग'):t('New roll','नया थान')
  const ask=(action:'delete'|'end'|'rename'|'export'|'reference')=>{
    if(action==='export'){
      void work(t('Preparing PDF…','PDF बन रही है…'),async()=>{
        await exportReport(r!,t)
        if(!native)toast(t('PDF prepared','PDF तैयार है'))
      },t('Could not create the report.','रिपोर्ट नहीं बन सकी।'))
      return
    }
    if(action==='rename')setName(r!.name)
    show(action)
  }
  const currentNumber=panel?.number??(r?.panels.length??0)+1
  const manual=entry?Object.values(entry.decisions).filter(v=>v==='check').length:0
  const local=entry?.scan.spots.filter(s=>s.kind!=='usual').length??0
  const review=()=>go('local')
  const close=()=>{if(!inUse.current)show(undefined)}
  const highlight=match?.state==='repeat'||match?.state==='uncertain'||!!manual||!!local
  return <>
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,image/bmp" hidden
      onChange={e=>{const file=e.currentTarget.files?.[0];if(file)void load(file);e.currentTarget.value=''}}/>
    {stage==='camera'?<CameraView back={back} captured={src=>usePhoto(src,'camera')} choose={choose}/>:
      stage==='crop'?<CropView src={photo} run={analyze} archive={false} back={back}/>:
      stage==='retake'?<RetakeView why={reason} back={back} newScan={add}/>:
      stage==='local'&&entry?<Result entry={entry} panel={panel?'read':'review'} back={back} finish={back} saved={!!panel} fromBook={false} toast={toast} update={setEntry} save={async()=>false}/>:
      <div class="flow roll-flow">
        <Bar title={title} back={back}/>
        {stage==='input'&&(demo?<DemoFrame r={r} name={name} setName={setName} run={analyze} scenario={scenario} setScenario={setScenario}/>:
          <CaptureIntro r={r} name={name} setName={setName} choose={choose} capture={capture} demo={()=>{setName(t('Indigo sampler','नीला नमूना'));setDemo(true)}}/>)}
        {stage==='approve'&&entry&&<div class="split roll-demo">
          <div class="lead">
            <div class="eyebrow"><span/>{t('Reference','नमूना')}</div>
            <h2>{t('Is this a good print?','क्या यह छपाई सही है?')}</h2>
            <p>{t('Check the details by eye. This shape will be used for the whole roll.','आँख से सभी हिस्से देखें। यही आकार पूरे थान के लिए इस्तेमाल होगा।')}</p>
          </div>
          <div class="frame-area"><div class="frame demo-swatch"><img src={entry.image} alt={t('Proposed reference','नमूने की फ़ोटो')}/></div></div>
          <div class="tools">
            <button class="textlink" onClick={review}>{t('Review '+entry.scan.spots.length+' prints','सभी '+entry.scan.spots.length+' बूटे देखें')} · {t(local+' flagged',local+' संकेत')}</button>
            {!!manual&&<p class="field-hint held">{t('Clear recheck marks or choose another reference.','फिर जाँचने के निशान हटाएँ या दूसरा नमूना चुनें।')}</p>}
            <RollName value={name} set={setName}/>
            <button class="primary full" disabled={!!manual} onClick={()=>work(saving,()=>makeRoll(entry))}><Check size={20}/>{t('Approve reference','नमूना स्वीकारें')}</button>
            <button class="textlink retake-link" onClick={back}>{t('Reframe','फ़्रेम बदलें')}</button>
            <small class="hint"><ShieldCheck size={15}/>{t('Saves the reference on this device','नमूना इसी डिवाइस पर सहेजें')}</small>
          </div>
        </div>}
        {stage==='board'&&r&&<Board r={r} add={add} view={inspectSaved} change={ask}/>}
        {stage==='compare'&&r&&entry&&base&&match&&<div class="split roll-result">
          <PairView base={base} current={entry} result={match} open={review} toast={toast}
            step={(demo?t('Practice · ','अभ्यास · '):'')+t('Panel ','भाग ')+String(currentNumber).padStart(2,'0')}/>
          <div class="panel-action">
            {panel?<div class="saved-panel">
              <b class={panel.disposition==='hold'?'held':'safe'}>{status(panel,t)}{panel.label&&' · '+panel.label}</b>
              {panel.note&&<p>{panel.note}</p>}
              {panel.resolvedAt&&<small>{t('Released on ','जाँच पूरी ')+new Date(panel.resolvedAt).toLocaleString('en-IN')}</small>}
              {!r.closed&&(panel.disposition==='hold'?<button class="primary full" onClick={()=>show('release')}><Check size={18}/>{t('Release after review','जाँच के बाद छोड़ें')}</button>:
                <button class="secondary full" onClick={()=>show('mark')}><Flag size={18}/>{t('Put on hold','रोकें')}</button>)}
              <button class="textlink retake-link" onClick={board}>{t('Back to roll','थान पर लौटें')}</button>
            </div>:<>
              {match.state!=='unrelated'&&<div class="actions decide-roll">
                <button class={highlight?'primary hold':'secondary'} onClick={()=>show('hold')}><Flag size={18}/>{t('Hold panel','भाग रोकें')}</button>
                <button class={highlight?'secondary':'primary'} onClick={()=>show('keep')}><Check size={19}/>{t('Accept','स्वीकारें')}</button>
              </div>}
              <button class={match.state==='unrelated'?'primary full':'textlink retake-link'} onClick={back}><RotateCcw size={16}/>{demo?t('Change sample','नमूना बदलें'):t('Try again','फिर जाँचें')}</button>
            </>}
          </div>
        </div>}
      </div>}
    {(modal==='keep'||modal==='hold')&&<Sheet title={modal==='hold'?t('Hold for review','जाँच के लिए रोकें'):t('Accept panel','भाग स्वीकारें')} close={close}>
      {modal==='keep'&&highlight&&<p class="held">{t('Check all concerns on the cloth first. The recorded findings will remain visible.','पहले कपड़ा देखकर जाँचें। रिकॉर्ड में सभी संकेत बने रहेंगे।')}</p>}
      <label class="roll-name"><span>{t('Position on roll (optional)','थान में जगह (वैकल्पिक)')}</span><input class="field" value={label} placeholder={t('e.g. 3.5 m, left edge','जैसे 3.5 मीटर, बायाँ किनारा')} maxLength={32} onInput={e=>setLabel(e.currentTarget.value)}/></label>
      <label class="roll-name"><span>{t('Note (optional)','टिप्पणी (वैकल्पिक)')}</span><textarea rows={2} class="field" maxLength={160} value={note} onInput={e=>setNote(e.currentTarget.value)}/></label>
      <button class="primary full" onClick={()=>record(modal)}>{t('Save panel','भाग सहेजें')}</button>
      <small class="hint"><ShieldCheck size={15}/>{t('Photo and decision stay on this device','फ़ोटो और निर्णय इसी फ़ोन पर रहेंगे')}</small>
    </Sheet>}
    {modal==='reference'&&base&&<Sheet title={t('Approved print','स्वीकृत छाप')} close={close}>
      <div class="frame"><img src={base.image} alt={t('Reference','नमूना')}/></div>
      <p>{base.scan.spots.length} {t('prints','बूटे')} · {new Date(base.timestamp).toLocaleString('en-IN')}</p>
      <button class="primary full" onClick={close}>{t('Done','हो गया')}</button>
    </Sheet>}
    {modal==='rename'&&r&&<Sheet title={t('Rename roll','थान का नाम बदलें')} close={close}>
      <RollName value={name} set={setName}/>
      <button class="primary full" disabled={!name.trim()} onClick={()=>updateRoll({name:name.trim()})}>{t('Save name','नाम सहेजें')}</button>
    </Sheet>}
    {modal==='delete'&&r&&<Sheet title={t('Delete this roll?','थान हटाएँ?')} close={close}>
      <p>{t('This permanently removes the reference and all '+r.panels.length+' panels from this device.','नमूना और सभी '+r.panels.length+' भाग इस डिवाइस से हमेशा के लिए हट जाएँगे।')}</p>
      <div class="actions"><button class="secondary" onClick={close}>{t('Cancel','रद्द करें')}</button>
        <button class="primary danger" onClick={()=>work(saving,async()=>{await rolls.remove(r);list()})}>{t('Delete','हटाएँ')}</button></div>
    </Sheet>}
    {modal==='end'&&r&&<Sheet title={r.closed?t('Reopen roll?','फिर खोलें?'):t('Close this roll?','थान बंद करें?')} close={close}>
      <p>{r.closed?t('You can add panels again.','फिर से भाग जोड़ पाएँगे।'):t('The record stays here. Reopen it at any time to add more panels.','रिकॉर्ड यहीं रहेगा। नए भाग जोड़ने के लिए इसे फिर खोलें।')}</p>
      <button class="primary full" onClick={()=>updateRoll({closed:r.closed?undefined:Date.now()})}>{r.closed?t('Reopen','फिर खोलें'):t('Confirm close','बंद करें')}</button>
    </Sheet>}
    {(modal==='release'||modal==='mark')&&<Sheet title={modal==='release'?t('Cloth checked by hand?','कपड़ा जाँच लिया?'):t('Review this panel again?','इस भाग की फिर जाँच करें?')} close={close}>
      <p>{t('Keep the original photos, findings and note. Only the panel decision will change.','फ़ोटो, संकेत और टिप्पणी बने रहेंगे। केवल भाग का निर्णय बदलेगा।')}</p>
      <button class="primary full" onClick={()=>decideAgain(modal==='release')}>{modal==='release'?t('Confirm release','जाँच पूरी'):t('Confirm hold','रोकें')}</button>
    </Sheet>}
    {modal==='discard'&&<Sheet title={t('Discard panel review?','भाग की जाँच छोड़ें?')} close={close}>
      <p>{t('Unsaved notes and marks will be lost.','बिना सहेजे निशान और टिप्पणियाँ मिट जाएँगी।')}</p>
      <div class="actions"><button class="secondary" onClick={close}>{t('Stay','वापस')}</button><button class="primary danger" onClick={discard}>{t('Discard','छोड़ें')}</button></div>
    </Sheet>}
    {modal==='conflict'&&<Sheet title={t('Roll changed elsewhere','थान बदल चुका है')} close={list}>
      <p>{t('A newer copy exists or this roll was removed. Reopen from Rolls to avoid overwriting another check.','नया रिकॉर्ड है या थान हट गया है। थान फिर खोलें।')}</p>
      <button class="primary full" onClick={list}>{t('View rolls','थान देखें')}</button>
    </Sheet>}
    {busy&&<div class="busy" role="status"><LoaderCircle size={38} class="spinner"/>{busy}</div>}
  </>
}
