/** Extract real UI comparison crops for the judge page, using the shipped
 * offline build. Regenerate if the renderer, the samples or the fit change. */
import {chromium} from '@playwright/test'
import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const out='pitch/round2/prints/'
await mkdir(out,{recursive:true})
const browser=await chromium.launch(process.env.BUTI_BROWSER?{executablePath:process.env.BUTI_BROWSER}:{})
try{
  const page=await browser.newPage({offline:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
  const tap=name=>page.getByRole('button',{name,exact:true}).click()
  const cases=[
    ['Worn tip','tip','25 of 25 impressions show less ink','No individual flags'],
    ['Extra ink','ink','25 of 25 impressions show more ink','No individual flags'],
    ['One skip','skip','No repeated change','1 individual flag'],
    ['Intact','intact','No repeated change','No individual flags']
  ]
  await page.goto(pathToFileURL(resolve('dist/index.html')).href+'#roll')
  await tap('Approve reference')
  for(const [label,id,shared,individual] of cases){
    await tap(label)
    await tap('Compare panel')
    await page.locator('.pair-area').waitFor()
    const outcome=await page.locator('.roll-result').innerText()
    assert.ok(outcome.includes(shared)&&outcome.includes(individual),outcome)
    await tap('Slide to compare')
    const lens=page.locator('.swipe-lens')
    const number=()=>lens.locator('.lens-pick span').innerText()
    // A manual reader can also use the next-print control to reach a gap.
    for(let j=0;id==='skip'&&j<25&&!(await number()).startsWith('Print 12 /');j++)await tap('Next print')
    console.log(label,await number(),shared,individual)
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('.lens-stack canvas')).filter(c=>c.getContext('2d').getImageData(4,4,1,1).data[3]===255).length===2)
    await page.waitForTimeout(150)
    const drawings=await lens.locator('.lens-stack canvas').evaluateAll(cs=>cs.map(c=>c.toDataURL().split(',')[1]))
    assert.equal(drawings.length,2)
    for(const [i,name] of ['current','approved'].entries())await sharp(Buffer.from(drawings[i],'base64')).webp({quality:93}).toFile(out+id+'-'+name+'.webp')
    await tap('Back to comparison')
    await tap('Change sample')
  }
}finally{await browser.close()}
