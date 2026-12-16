import { useEffect, useRef, useState, useLayoutEffect } from 'preact/hooks'
import { ArrowRight, Camera, Check, ChevronLeft, ChevronRight, CircleDashed, Crop, Droplets, Eraser, Focus, Images, LoaderCircle, Minus, Plus, RefreshCw, RotateCcw, ScanLine, SunDim, Unplug } from 'lucide-preact'
import { Bar, useLanguage } from './common'
import { canvas, signal, styleName } from './session'
import { clothSize, paintCloth, presets, side, type Change, type Marks } from '../swatch/cloth'
import type { Style } from '../swatch/motifs'
import { archivesLabel, guidance } from './labels'
import type { Retake } from '../vision/extract'
import {frameGuide,previewSize,type Feedback} from '../vision/preview'

type Back={back:()=>void}
type Send={run:(c:HTMLCanvasElement)=>void}

export function Practice({pattern,marks,setMarks,run,back}:Back&Send&{pattern:Style; marks:Marks;setMarks:(m:Marks)=>void}) {
  const {t}=useLanguage()
  const cloth=useRef<HTMLCanvasElement>(null)
  const [current,setCurrent]=useState<Change>('missing')
  const choices=[
    {key:'missing',icon:CircleDashed,title:t('Omit','हटाएँ')},
    {key:'faint',icon:SunDim,title:t('Fade','हल्का')},
    {key:'partial',icon:Eraser,title:t('Clip','अधूरा')},
    {key:'extra',icon:Droplets,title:t('Smudge','धब्बा')}
  ] as const
  useLayoutEffect(()=>{
    paintCloth(cloth.current!.getContext('2d')!,pattern,marks)
  },[pattern,marks])
  const change=(i:number)=>{
    const next={...marks}
    if(i in next)delete next[i]
    else next[i]=current
    signal()
    setMarks(next)
  }
  return <div class="flow">
    <Bar title={t('Practice swatch','अभ्यास का नमूना')} back={back}/>
    <div class="split">
      <div class="lead">
        <div class="eyebrow"><span/>{styleName(pattern,t)} · {t('Simulated cloth','बनाया गया नमूना')}</div>
        <h2>{t('Test the detector','जाँच आज़माएँ')}</h2>
        <p>{t('Scan this sample or change a motif yourself. Tap an edited spot to restore it.','इस नमूने को जाँचें या किसी बूटे को छूकर बदलें। वापस लाने के लिए फिर छुएँ।')}</p>
      </div>
      <div class="frame-area">
        <div class="frame swatch">
          <canvas ref={cloth} width={clothSize} height={clothSize} aria-label={t('Simulated block print','कृत्रिम ब्लॉक प्रिंट')}/>
          <div class="edit-map">
            {Array.from({length:side*side},(_,i)=>
              <button key={i} aria-label={t('Row '+(1+Math.floor(i/side))+', column '+(i%side+1),'कतार '+(1+Math.floor(i/side))+', कॉलम '+(i%side+1))}
                aria-pressed={!!marks[i]} onClick={()=>change(i)}/>)}
          </div>
        </div>
      </div>
      <div class="tools">
        <div class="between">
          <b>{t('Edit a motif','बूटा बदलें')}</b>
          {Object.keys(marks).length?<button class="textlink" onClick={()=>setMarks({})}><RotateCcw size={15}/>{t('Clear edits','बदलाव हटाएँ')}</button>:
            <button class="textlink" onClick={()=>setMarks({...presets[pattern]})}><RefreshCw size={15}/>{t('Load example','नमूना देखें')}</button>}
        </div>
        <div class="options">{choices.map(({key,icon:Icon,title})=>
          <button aria-pressed={current===key} onClick={()=>setCurrent(key)}><Icon size={21}/>{title}</button>)}</div>
        <button onClick={()=>run(cloth.current!)} class="primary full"><ScanLine size={21}/>{t('Inspect swatch','नमूना जाँचें')}</button>
        <small class="hint">{t('Only the image pixels go to the detector.','जाँच में सिर्फ़ तस्वीर के पिक्सेल जाते हैं।')}</small>
      </div>
    </div>
  </div>
}

export function CameraView({back,captured,choose}:Back&{captured:(src:string)=>void;choose:()=>void}){
  const {t}=useLanguage()
  const stream=useRef<HTMLVideoElement>(null)
  const [state,setState]=useState<'loading'|'ready'|'denied'>('loading')
  const [auto,setAuto]=useState(false),[quality,setQuality]=useState<Feedback>('waiting')
  const snapped=useRef(false)
  useEffect(()=>{
    let tracks:MediaStreamTrack[]=[],disposed=false
    ;(async()=>{
      try{
        const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1600},height:{ideal:1200}},audio:false})
        tracks=media.getTracks()
        if(disposed){tracks.forEach(t=>t.stop());return}
        const v=stream.current!
        v.srcObject=media
        await v.play()
        if(!disposed)setState('ready')
      } catch {if(!disposed)setState('denied')}
    })()
    return ()=>{disposed=true;tracks.forEach(track=>track.stop())}
  },[])
  const snap=()=>{
    if(snapped.current)return
    const v=stream.current!, size=Math.min(v.videoWidth,v.videoHeight)
    if(!size){setState('denied');return}
    snapped.current=true
    const c=canvas(Math.min(size,1320),Math.min(size,1320))
    c.getContext('2d')!.drawImage(v,(v.videoWidth-size)/2,(v.videoHeight-size)/2,size,size,0,0,c.width,c.height)
    captured(c.toDataURL('image/jpeg',.96))
  }
  useEffect(()=>{
    if(state!=='ready')return
    const test=frameGuide(),c=canvas(previewSize,previewSize)
    const p=c.getContext('2d',{willReadFrequently:true})!
    let since=0
    const timer=window.setInterval(()=>{
      const v=stream.current
      if(document.hidden||!v||v.readyState<2||v.paused){since=0;return}
      const side=Math.min(v.videoWidth,v.videoHeight)
      if(!side)return
      try{
        p.drawImage(v,(v.videoWidth-side)/2,(v.videoHeight-side)/2,side,side,0,0,previewSize,previewSize)
        const result=test(p.getImageData(0,0,previewSize,previewSize).data)
        setQuality(result)
        if(auto&&result==='ready'){
          if(!since)since=performance.now()
          if(performance.now()-since>=750)snap()
        }else since=0
      }catch{since=0;setQuality('waiting')}
    },240)
    return ()=>window.clearInterval(timer)
  },[state,auto])
  const hints:Record<Feedback,string>={
    waiting:t('Frame the cloth','कपड़ा फ़्रेम में लें'),dark:t('Add light','रोशनी बढ़ाएँ'),
    bright:t('Reduce glare','चमक घटाएँ'),flat:t('Find a sharper pattern','साफ़ डिज़ाइन चुनें'),
    moving:t('Hold still','फ़ोन स्थिर रखें'),ready:auto?t('Hold for auto capture','ऑटो फ़ोटो के लिए स्थिर रखें'):t('Steady','स्थिर')
  }
  return <div class="flow camera">
    <Bar title={t('Camera','कैमरा')} back={back}/>
    {state==='denied'?<div class="message">
      <div class="message-icon"><Unplug size={30}/></div>
      <h2>{t('Camera unavailable','कैमरा उपलब्ध नहीं है')}</h2>
      <p>{t('Allow camera access in your browser or choose a photo from this device.','ब्राउज़र में कैमरे की अनुमति दें या अपने डिवाइस से फ़ोटो चुनें।')}</p>
      <button class="primary" onClick={choose}><Images size={20}/>{t('Use photo','फ़ोटो चुनें')}</button>
      <button class="textlink" onClick={back}><ChevronLeft size={16}/>{t('Back to inspect','वापस जाएँ')}</button>
    </div>:<div class="viewfinder">
      <div class="lens">
        <video ref={stream} autoPlay muted playsInline/>
        <div class="camera-grid"/><span class="corners"/>
        {state==='loading'&&<LoaderCircle class="spinner" size={35}/>}
        {state==='ready'&&<span class={'frame-guide '+quality}>{hints[quality]}</span>}
      </div>
      <p>{t('Hold parallel to the cloth. Fill the frame with 4–8 repeats across.','फ़ोन कपड़े के समानांतर रखें। एक कतार में 4–8 बूटे दिखाएँ।')}</p>
      <div class="camera-actions">
        <button class="secondary auto" aria-pressed={auto} disabled={state!=='ready'} onClick={()=>setAuto(!auto)}>{auto?t('Auto on','ऑटो चालू'):t('Auto off','ऑटो बंद')}</button>
        <button class="shutter" onClick={snap} disabled={state!=='ready'} aria-label={t('Capture','फ़ोटो लें')}><Camera/></button>
        <button class="textlink" onClick={choose}><Images size={19}/>{t('Photo','फ़ोटो')}</button>
      </div>
    </div>}
  </div>
}

export function CropView({back,src,run,archive}:Back&Send&{src:string;archive:boolean}){
  const {t}=useLanguage()
  const img=useRef<HTMLImageElement>(null)
  const [zoom,setZoom]=useState(1)
  const [offset,setOffset]=useState({x:0,y:0})
  const [loaded,setLoaded]=useState(false)
  const start=useRef({x:0,y:0,dx:0,dy:0})
  const bounds=(value:number,k:number)=>Math.min((k-1)/2,Math.max(-(k-1)/2,value))
  const shift=(clientX:number,clientY:number)=>{
    const area=img.current!.parentElement!.getBoundingClientRect()
    const s=start.current
    setOffset({x:bounds(s.dx+(clientX-s.x)/area.width,zoom),y:bounds(s.dy+(clientY-s.y)/area.height,zoom)})
  }
  const reset=(z:number)=>{
    const k=Math.min(3,Math.max(1,z))
    setZoom(k)
    setOffset({x:bounds(offset.x*k/zoom,k),y:bounds(offset.y*k/zoom,k)})
  }
  const send=()=>{
    const el=img.current!
    const width=el.naturalWidth/zoom,height=el.naturalHeight/zoom
    const c=canvas(width,height)
    c.getContext('2d')!.drawImage(el,((zoom-1)*.5-offset.x)*width,((zoom-1)*.5-offset.y)*height,width,height,0,0,c.width,c.height)
    run(c)
  }
  return <div class="flow">
    <Bar title={archive?t('Museum sample','संग्रहालय का नमूना'):t('Frame the print','फ़्रेम चुनें')} back={back}/>
    <div class="split cropper">
      <div class="lead">
        <div class="eyebrow"><span/>{archive?t('Rajasthan · 1800s','राजस्थान · 19वीं सदी'):t('Print area','छपाई का हिस्सा')}</div>
        <h2>{archive?t('An archival print','पुराना प्रिंट'):t('Check the frame','फ़्रेम जाँचें')}</h2>
        <p>{archive?t('A photograph of block-printed cotton muslin. Try finding the offset rows. The museum has supplied no defect labels.','सूती मलमल पर ब्लॉक प्रिंट की तस्वीर। आड़ी कतारें ढूँढकर देखें। संग्रहालय ने कमियों का विवरण नहीं दिया है।'):t('Zoom and drag to exclude edges. Keep at least four rows and four columns in view.','ज़ूम करें और खींचकर किनारे हटाएँ। चार कतारें और चार कॉलम ज़रूर रखें।')}</p>
      </div>
      <div class="frame-area">
        <div class="frame photo" style={{touchAction:zoom>1?'none':'pan-y',cursor:zoom>1?'grab':'default'}}
          onPointerDown={e=>{start.current={x:e.clientX,y:e.clientY,dx:offset.x,dy:offset.y};e.currentTarget.setPointerCapture(e.pointerId)}}
          onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)&&zoom>1)shift(e.clientX,e.clientY)}}>
          <img ref={img} src={src} alt={t('Section to inspect','जाँच के लिए चुना हिस्सा')} draggable={false} onLoad={()=>setLoaded(true)}
            style={{transform:'translate('+offset.x*100+'%,'+offset.y*100+'%) scale('+zoom+')'}}/>
          <span class="corners"/>
        </div>
      </div>
      <div class="tools">
        <div class="between"><b class="inline"><Crop size={17}/>{t('Crop','फ़्रेम')}</b><button class="textlink" onClick={()=>reset(1)}>{zoom.toFixed(1)}× · {t('Reset','रीसेट')}</button></div>
        <div class="zoom">
          <button aria-label={t('Zoom out','छोटा करें')} class="icon" onClick={()=>reset(zoom-.1)}><Minus/></button>
          <input type="range" aria-label={t('Zoom','ज़ूम')} min="1" max="3" step=".05" value={zoom} onInput={e=>reset(Number(e.currentTarget.value))}/>
          <button aria-label={t('Zoom in','बड़ा करें')} class="icon" onClick={()=>reset(zoom+.1)}><Plus/></button>
        </div>
        <button class="primary full" onClick={send} disabled={!loaded}><ScanLine size={21}/>{t('Inspect print','छपाई जाँचें')}</button>
        <small class="hint">{archive?archivesLabel(t)+' · CC0':t('Runs on this device. No upload.','इसी डिवाइस पर जाँच होती है।')}</small>
      </div>
    </div>
  </div>
}

export function RetakeView({why,back,newScan}:Back&{why:Retake;newScan:()=>void}){
  const {t}=useLanguage()
  return <div class="flow">
    <Bar title={t('Try another frame','फिर कोशिश करें')} back={back}/>
    <div class="message">
      <div class="message-icon"><Focus size={32}/></div>
      <h2>{t('No reliable match','पक्का मिलान नहीं मिला')}</h2>
      <p>{guidance(why,t)}</p>
      <button class="primary" onClick={back}>{t('Adjust this frame','फ़्रेम बदलें')}<ChevronRight size={19}/></button>
      <button class="secondary" onClick={newScan}>{t('Start again','नई जाँच')}</button>
      <small class="hint">{t('No inspection result was recorded.','कोई नतीजा नहीं सहेजा गया।')}</small>
    </div>
  </div>
}
