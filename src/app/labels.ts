import type {Category,Scan} from '../vision/inspect'
import type {Retake} from '../vision/extract'
import type {Translate} from './session'

export function archivesLabel(t:Translate) {return t('Cleveland Museum of Art · 1925.678','क्लीवलैंड कला संग्रहालय · 1925.678')}
/** Describe the photographed area, even when a partial row starts at the edge. */
export function areaName(scan:Scan,index:number,t:Translate) {
  const {x,y}=scan.spots[index]
  const third=(fraction:number)=>Math.max(0,Math.min(2,Math.floor(fraction*3)))
  const area=third(y/scan.height)*3+third(x/scan.width)
  return t(
    ['Top left','Top centre','Top right','Middle left','Centre','Middle right','Bottom left','Bottom centre','Bottom right'][area],
    ['ऊपर बाएँ','ऊपर बीच में','ऊपर दाएँ','बीच में बाएँ','बीच में','बीच में दाएँ','नीचे बाएँ','नीचे बीच में','नीचे दाएँ'][area]
  )
}
export function categoryName(k:Category,t:Translate) {
  return {
    usual:t('Similar print','समान छपाई'),
    missing:t('Missing print','छूटा बूटा'),
    faint:t('Faint ink','हल्की स्याही'),
    partial:t('Incomplete print','अधूरी छपाई'),
    extra:t('Extra ink','अधिक स्याही'),
    different:t('Unusual print','अलग छपाई')
  }[k]
}
export function guidance(k:Retake,t:Translate){
  return {
    size:t('Choose a larger, less narrow crop. Show four or more rows and columns.','थोड़ा बड़ा हिस्सा चुनें। कम से कम चार कतारें और चार कॉलम दिखाएँ।'),
    contrast:t('Try brighter, even light. The print needs to stand out from the cloth.','एक जैसी, तेज़ रोशनी में फिर कोशिश करें। बूटे कपड़े से अलग दिखने चाहिए।'),
    focus:t('Hold still, wait for focus and try again.','फ़ोन स्थिर रखें और फ़ोकस होने पर दोबारा कोशिश करें।'),
    few:t('Step back until at least four rows and four columns fit in the frame.','थोड़ा पीछे हटकर कम से कम चार कतारें और चार कॉलम दिखाएँ।'),
    pattern:t('Use one spaced motif. Straighten the rows and remove borders or blank edges.','एक ही बूटा चुनें। कतारें सीधी रखें और किनारी या खाली जगह काट दें।'),
    uncertain:t('Too many impressions differ. Flatten the cloth and try a smaller section with one repeat.','कई बूटे अलग हैं। कपड़ा सपाट रखकर एक ही तरह के बूटे वाला छोटा हिस्सा चुनें।')
  }[k]
}
