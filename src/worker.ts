import {inspect} from './vision/inspect'
import type {Photo} from './vision/field'
self.onmessage=({data}:{data:Photo})=>{
  try{ self.postMessage(inspect(data)) }
  catch { self.postMessage({ok:false,reason:'uncertain'}) }
}
