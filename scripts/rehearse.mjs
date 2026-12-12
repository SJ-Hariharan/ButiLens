/** Exercise each single edit in the shipped browser UI without networking.
 * These are deterministic demo checks, never estimates of field accuracy. */
import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
const browser=await chromium.launch(process.env.BUTI_BROWSER?{executablePath:process.env.BUTI_BROWSER}:{})
const report={trials:0,locations:0,categories:0,otherFlags:0,exceptions:[]}
try {
  const page=await browser.newPage({viewport:{width:375,height:812},offline:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(6000)
  const problems=[]
  page.on('pageerror',e=>problems.push(e.message))
  page.on('request',r=>{if(r.url().startsWith('http'))problems.push('Unexpected network request')})
  const go=async name=>page.getByRole('button',{name,exact:typeof name==='string'}).evaluate(el=>el.click())
  const edits={'Omit':'Missing print','Fade':'Faint ink','Clip':'Incomplete print','Smudge':'Extra ink'}
  for(const swatch of ['Indigo','Gold','Madder']){
    await page.goto(pathToFileURL(resolve('dist/index.html')).href)
    await go(new RegExp('^'+swatch+' · Practice'))
    for(const [action,expected] of Object.entries(edits)){
      for(let i=0;i<25;i++){
        await go('Clear edits')
        await go(action)
        await go('Row '+(Math.floor(i/5)+1)+', column '+(i%5+1))
        await go('Inspect swatch')
        await page.locator('.result-map,.retake').first().waitFor()
        const marks=await page.locator('.target.flagged').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')))
        const match=marks.find(m=>m.startsWith('Repeat '+(i+1)+' · '))
        const correct=match?.endsWith(expected)===true
        report.trials++
        report.categories+=Number(correct)
        report.locations+=Number(!!match)
        report.otherFlags+=marks.length-Number(!!match)
        if(!correct||marks.length!==1)report.exceptions.push({swatch,action,position:i+1,marks})
        await go('Go back')
      }
      console.log(swatch,action,'complete.',report.trials,'checks and',report.exceptions.length,'exceptions so far')
    }
  }
  if(problems.length)throw Error(problems.join(', '))
  await mkdir('.work',{recursive:true})
  await writeFile('.work/rehearsal.json',JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify({...report,exceptions:report.exceptions.length}))
  if(report.exceptions.length)process.exitCode=1
}finally{await browser.close()}
