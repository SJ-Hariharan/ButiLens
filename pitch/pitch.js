const get=id=>document.getElementById(id)
const cloth=get('cloth'),picks=get('picks'),result=get('result')
const button=get('reveal'),clear=get('reset'),counter=get('counter')
document.querySelector('.watch').addEventListener('click',()=>{
  const film=document.querySelector('video')
  film.play().catch(()=>{/* The native player still exposes its play button. */})
})
const selected=new Set(), tiles=[]
let shown=false,running=false
const name=i=>'row '+(Math.floor(i/5)+1)+', column '+(i%5+1)
for(let i=0;i<25;i++){
  const b=document.createElement('button')
  b.type='button'
  b.setAttribute('aria-label','Select '+name(i))
  b.setAttribute('aria-pressed','false')
  b.addEventListener('click',()=>{
    if(shown||running)return
    if(selected.has(i))selected.delete(i)
    else{
      if(selected.size===2)selected.delete(selected.values().next().value)
      selected.add(i)
    }
    tiles.forEach((e,j)=>e.setAttribute('aria-pressed',String(selected.has(j))))
    counter.textContent=selected.size+' of 2 selected'
    clear.hidden=!selected.size
  })
  tiles.push(b)
  picks.append(b)
}
clear.onclick=()=>{
  if(running)return
  selected.clear();shown=false
  result.replaceChildren()
  tiles.forEach((e,i)=>{
    e.className='';e.setAttribute('aria-pressed','false')
    e.setAttribute('aria-label','Select '+name(i))
    e.replaceChildren();e.disabled=false
  })
  counter.textContent='Choose up to two'
  button.hidden=false;clear.hidden=true
  button.focus({preventScroll:true})
}
button.onclick=async()=>{
  if(running||shown)return
  button.disabled=true;button.textContent='Comparing…';clear.disabled=true;running=true
  let worker,timeout
  try{
    await cloth.decode()
    const canvas=document.createElement('canvas')
    canvas.width=cloth.naturalWidth;canvas.height=cloth.naturalHeight
    const pen=canvas.getContext('2d')
    pen.drawImage(cloth,0,0)
    const {data,width,height}=pen.getImageData(0,0,canvas.width,canvas.height)
    worker=new Worker('assets/inspect.js')
    const scan=await new Promise((resolve,reject)=>{
      timeout=setTimeout(reject,15000)
      worker.onmessage=e=>resolve(e.data)
      worker.onerror=reject
      worker.postMessage({data,width,height},[data.buffer])
    })
    if(!scan.ok)throw new Error('Try a different swatch')
    tiles.forEach((t,i)=>{t.disabled=true;if(selected.has(i))t.classList.add('picked')})
    const names={partial:'Incomplete print',extra:'Extra ink',different:'Unusual print',missing:'Missing print',faint:'Faint ink'}
    const marks=scan.spots.filter(s=>s.kind!=='usual')
    const list=document.createElement('ol')
    let matched=0
    marks.forEach((mark,n)=>{
      const i=Math.floor(mark.y/height*5)*5+Math.floor(mark.x/width*5)
      if(selected.has(i))matched++
      const label=names[mark.kind]+' in '+name(i)
      const tile=tiles[i],num=document.createElement('span')
      tile.classList.add('hit');tile.setAttribute('aria-label',label)
      num.textContent=n+1;tile.append(num)
      const item=document.createElement('li')
      item.textContent=label
      list.append(item)
    })
    counter.textContent=marks.length+' marks in '+scan.spots.length+' repeats'
    const score=document.createElement('strong')
    score.textContent=matched===2?'Both picks match the detector.':matched===1?
      (selected.size===2?'One pick matches the detector.':'Your pick matches the detector.'):
      selected.size?'ButiLens flagged different spots.':'ButiLens marked '+marks.length+' places to check.'
    const link=document.createElement('a')
    link.href='demo/#indigo';link.textContent='Change a flower and inspect it again'
    result.replaceChildren(score,list,link)
    button.hidden=true;clear.hidden=false;shown=true
    clear.focus({preventScroll:true})
  }catch{
    result.textContent='This browser could not run the check. Try the full demo or watch the Android recording below.'
  }finally{
    worker?.terminate();clearTimeout(timeout);running=false
    button.disabled=false;clear.disabled=false;button.textContent='Check this print'
  }
}
button.disabled=false
