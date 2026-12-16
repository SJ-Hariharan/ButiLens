declare const __WORKER__:string
declare const __HERO__:string
declare const __ARCHIVE__:string
declare const __PAIR__:string[]
declare const __ROLL_INPUTS__:Record<string,string>
declare const __LICENSES__:string
declare const __VERSION__:string
interface Window {
  ButiNative?:{
    capture(hindi:boolean):void
    selectPhoto():void
    saveImage(data:string,name:string):void
    savePdf(data:string,name:string):void
    buzz(kind:number):void
    speak(text:string,hindi:boolean):void
    close():void
  }
  butiEvent?:(kind:string,value?:string)=>void
}
