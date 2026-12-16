/** Small preview-only statistics. All thresholds are engineering heuristics.
 * Never interpret a well-exposed frame as evidence of an intact print.
 */
export type Feedback='waiting'|'dark'|'bright'|'flat'|'moving'|'ready'
export const previewSize=96
export function frameGuide(){
  const n=previewSize,size=n*n,last=new Uint8Array(size),hist=new Uint16Array(256)
  let first=true
  return (pixels:Uint8ClampedArray):Feedback=>{
    if(pixels.length!==size*4)return 'waiting'
    hist.fill(0)
    let movement=0,edge=0
    for(let i=0;i<size;i++){
      const j=i*4,y=(pixels[j]*77+pixels[j+1]*150+pixels[j+2]*29)>>8
      hist[y]++;movement+=Math.abs(y-last[i]);last[i]=y
      if(i>=n&&i%n!==0)edge+=Math.abs(y-last[i-1])+Math.abs(y-last[i-n])
    }
    const start=first;first=false
    let lo=0,hi=255
    for(let sum=hist[0];sum<size*.04;)sum+=hist[++lo]
    for(let sum=hist[255];sum<size*.04;)sum+=hist[--hi]
    if(hi<65)return 'dark'
    if(lo>217)return 'bright'
    if(hi-lo<32||edge<size*5.5)return 'flat'
    if(start)return 'waiting'
    return movement>size*7?'moving':'ready'
  }
}
