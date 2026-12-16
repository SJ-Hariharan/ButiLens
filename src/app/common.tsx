import { createContext, type ComponentChildren } from 'preact'
import { useContext, useEffect, useRef } from 'preact/hooks'
import { ArrowLeft, BookOpen, BookMarked, Layers, ScanLine, X, Languages } from 'lucide-preact'
import { paintCloth } from '../swatch/cloth'
import type { Style } from '../swatch/motifs'
import type { Translate } from './session'

type Language={hindi:boolean; t:Translate; toggle:()=>void}
export const LanguageContext=createContext<Language>({hindi:false,t:(en)=>en,toggle:()=>{}})
export const useLanguage=()=>useContext(LanguageContext)

export function Rosette({size=36}:{size?:number}){
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 100 100" class="rosette">
    {Array.from({length:8},(_,i)=><g transform={'rotate('+i*45+' 50 50)'}>
      <path fill="currentColor" d="M50 38C36 30 37 19 42 19Q41 10 50 4Q59 10 58 19C63 19 64 30 50 38Z"/>
      <path fill="none" stroke="var(--paper)" stroke-width="2.6" d="M50 36V14M50 29L44 23M50 29L56 23"/>
      <circle fill="currentColor" cx="67" cy="10" r="3"/>
    </g>)}
    <circle fill="currentColor" cx="50" cy="50" r="9"/>
    <circle fill="var(--paper)" cx="50" cy="50" r="3"/>
  </svg>
}
export function LanguageButton(){
  const {toggle,hindi}=useLanguage()
  return <button class="lang" onClick={toggle} aria-label={hindi?'Switch to English':'हिन्दी में देखें'}>
    <Languages size={17}/><span lang={hindi?'en':'hi'}>{hindi?'English':'हिन्दी'}</span>
  </button>
}
export type Tab='home'|'book'|'guide'|'rolls'
export function Header({tab,goto}:{tab:Tab;goto:(tab:Tab)=>void}){
  const {t}=useLanguage()
  const tabs=[{key:'home',icon:ScanLine,title:t('Inspect','जाँच')},{key:'rolls',icon:Layers,title:t('Rolls','थान')},{key:'book',icon:BookMarked,title:t('Logbook','रिकॉर्ड')},{key:'guide',icon:BookOpen,title:t('Guide','गाइड')}] as const
  return <header class="header"><div class="topbar">
    <button class="wordmark" onClick={()=>goto('home')} aria-label={t('ButiLens home','ButiLens होम')}><Rosette/>ButiLens</button>
    <nav class="nav" aria-label={t('Main','मुख्य मेन्यू')}>{tabs.map(({key,icon:Icon,title})=>
      <button aria-current={tab===key?'page':undefined} onClick={()=>goto(key)}><Icon size={21}/>{title}</button>)}</nav>
    <LanguageButton/>
  </div></header>
}
export function Bar({title,back,end}:{title:string;back:()=>void;end?:ComponentChildren}){
  const {t}=useLanguage()
  return <header class="bar"><button class="icon" onClick={back} aria-label={t('Go back','पीछे जाएँ')}><ArrowLeft/></button>
    <h1>{title}</h1>{end??<LanguageButton/>}</header>
}

export function SwatchThumb({pattern}:{pattern:Style}){
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const c=ref.current!
    paintCloth(c.getContext('2d')!,pattern,{})
  },[pattern])
  return <canvas ref={ref} width={340} height={340} aria-hidden="true"/>
}

export function Sheet({title,close,children}:{title:string;close:()=>void;children:ComponentChildren}){
  const {t}=useLanguage()
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const el=ref.current!
    const focus=document.activeElement as HTMLElement
    if(el.showModal)el.showModal()
    else el.setAttribute('open','')
    const overflow=document.body.style.overflow
    document.body.style.overflow='hidden'
    return ()=>{document.body.style.overflow=overflow;el.close?.();focus?.focus?.({preventScroll:true})}
  },[])
  return <dialog class="sheet" ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{
    if(e.target===ref.current)close()
  }}>
    <div class="sheet-inner">
      <div class="between"><h2>{title}</h2><button class="icon" aria-label={t('Close','बंद करें')} onClick={close}><X size={23}/></button></div>
      {children}
    </div>
  </dialog>
}
