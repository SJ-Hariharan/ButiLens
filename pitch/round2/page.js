const $=s=>document.querySelector(s)
const slider=$('.lens input')
function reveal(n){
  slider.value=n
  $('.lens').style.setProperty('--show',n+'%')
  slider.setAttribute('aria-valuetext',n+'% approved, '+(100-n)+'% next panel')
}
slider.addEventListener('input',()=>reveal(slider.value))
$('#approved').onclick=()=>reveal(100)
$('#panel').onclick=()=>reveal(0)
const cases={
  tip:['All 25 flowers lost the same petal.','Each matches its neighbours. Only the comparison with the approved section reveals the loss.','A simulated impression with a gap at the top of the flower.','Look at the top petal.'],
  ink:['All 25 have extra ink.','Look at the right side of the flower. The same dark spot appears on every impression in this panel.','A dark patch of extra ink on the right of a practice flower.','Look beside the flower.'],
  skip:['One flower is missing.','Print 12 is blank. The individual check flags this position, but the rest of the panel still matches the reference.','A blank square of practice cloth at the twelfth position.','Look for the gap.'],
  intact:['The design matches.','The flowers line up without a repeated change or an individual warning. A printer should still check the cloth.','An intact practice flower from the second panel.','Check the same petal.']
}
for(const button of document.querySelectorAll('[data-sample]')){
  button.addEventListener('click',()=>{
    const id=button.dataset.sample
    const [title,body,alt,header]=cases[id]
    for(const b of document.querySelectorAll('[data-sample]')) b.setAttribute('aria-pressed',String(b===button))
    $('#before').src='assets/'+id+'-approved.webp'
    $('#after').src='assets/'+id+'-current.webp'
    $('#after').alt=alt
    $('.story h2').textContent=header
    $('#finding').textContent=title
    $('#explain').textContent=body
    reveal(id==='ink'?34:41)
  })
}
$('.watch').addEventListener('click',()=>{
  const clip=$('video')
  if(clip.ended)clip.currentTime=0
  clip.play().catch(()=>{})
})
reveal(slider.value)
