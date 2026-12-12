import {test,expect, type Page} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import sharp from 'sharp'
const url=pathToFileURL(resolve('dist/index.html')).href
const button=(p:Page,name:string|RegExp)=>p.getByRole('button',{name,exact:typeof name==='string'})
const issues=new WeakMap<Page,string[]>()
test.beforeEach(async({page})=>{
  const errors:string[]=[]
  issues.set(page,errors)
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Network request '+r.url())})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url)
  await expect(page.getByRole('heading',{name:'Check a print'})).toBeVisible()
})
test.afterEach(async({page})=>{
  expect(issues.get(page)).toEqual([])
})
test('practice, local decisions, export, reload, rename and deletion',async({page})=>{
  await button(page,/Indigo · Practice/).click()
  await button(page,'Inspect swatch').click()
  await expect(page.getByText('2 spots to check')).toBeVisible()
  await expect(page.getByText('Incomplete print')).toBeVisible()
  await button(page,'Compare ink map').click()
  await expect(page.getByText('Aligned ink map')).toBeVisible()
  await button(page,'Back to review').click()
  await button(page,'Show grid').click()
  await expect(page.locator('.target')).toHaveCount(25)
  await button(page,'Original').click()
  await expect(button(page,'Show marks')).toBeVisible()
  await button(page,'Show marks').click()
  await button(page,'Keep').click()
  await expect(page.getByText('Faint ink')).toBeVisible()
  await button(page,'Check again').click()
  await expect(page.getByText('Review complete')).toBeVisible()
  await button(page,'Save check').click()
  await page.getByLabel('Batch name (optional)').fill('Blue 03')
  await button(page,'Save locally').click()
  await expect(button(page,'Rename')).toBeVisible()
  const downloaded=page.waitForEvent('download')
  await button(page,'Export image').click()
  const download=await downloaded
  expect(download.suggestedFilename()).toMatch(/^ButiLens-.*\.jpg$/)
  expect((await sharp(await download.path()).metadata()).width).toBe(1200)
  await page.reload()
  await button(page,'Logbook').click()
  await button(page,/^Practice · Indigo/).click()
  await expect(page.getByText('Blue 03',{exact:true})).toBeVisible()
  await expect(page.getByText('1 to recheck')).toBeVisible()
  await button(page,'Rename').click()
  await page.locator('#batch').fill('Roll 2')
  await button(page,'Save locally').click()
  await expect(page.getByText('Roll 2',{exact:true})).toBeVisible()
  await button(page,'Go back').click()
  await button(page,'Delete Roll 2').click()
  await button(page,'Delete').click()
  await expect(page.getByText('No saved prints yet')).toBeVisible()
})
test('custom edit and unedited control are scored separately',async({page})=>{
  await button(page,/Gold · Practice/).click()
  await button(page,'Clear edits').click()
  await button(page,'Inspect swatch').click()
  await expect(page.getByText('No unusual spots')).toBeVisible()
  await button(page,/Repeat 7 ·/).click()
  await button(page,'Check again').click()
  await expect(page.getByText('Manually marked')).toBeVisible()
  await button(page,'Go back').click()
  await button(page,'Stay').click()
  await button(page,'Go back').click()
  await button(page,'Discard').click()
  await button(page,'Fade').click()
  await button(page,'Row 2, column 4').click()
  await button(page,'Inspect swatch').click()
  await expect(page.getByText('1 spot to check')).toBeVisible()
  await expect(button(page,'Repeat 9 · Faint ink')).toHaveClass(/flagged/)
})
test('real textile import, cropping, retake and camera fallback',async({page})=>{
  const input=page.locator('input[type=file]')
  await input.setInputFiles('lab/fixtures/1925.678-crop.jpg')
  await button(page,'Zoom in').click()
  await expect(page.getByText('1.1× · Reset')).toBeVisible()
  await button(page,/Reset/).click()
  await button(page,'Inspect print').click()
  await expect(page.getByText(/repeats · Staggered/)).toBeVisible()
  await button(page,'New scan').click()
  const blank=await sharp({create:{width:500,height:500,channels:3,background:'#eee'}}).png().toBuffer()
  await input.setInputFiles({name:'blank.png',mimeType:'image/png',buffer:blank})
  await button(page,'Inspect print').click()
  await expect(page.getByText('No reliable match')).toBeVisible()
  await button(page,'Start again').click()
  await button(page,'Open camera').click()
  await expect(page.getByText('Camera unavailable')).toBeVisible()
  await button(page,'Back to inspect').click()
})
test('Hindi navigation, archive, guide and local language preference',async({page})=>{
  await button(page,'हिन्दी में देखें').click()
  await expect(page.getByText('छपाई जाँचें')).toBeVisible()
  await page.reload()
  await button(page,/असली कपड़ा/).click()
  await button(page,'छपाई जाँचें').click()
  await expect(page.getByText(/बूटे · आड़ी कतारें/)).toBeVisible()
  await button(page,'नई जाँच').click()
  await button(page,'गाइड').click()
  await page.locator('summary').first().click()
  await expect(page.getByText(/न्यूरल नेटवर्क/)).toBeVisible()
  await button(page,/श्रेय और लाइसेंस/).click()
  await expect(page.locator('.notices')).toContainText('Cleveland')
  await button(page,'बंद करें').click()
  await button(page,'Switch to English').click()
  await button(page,'Try a practice scan').click()
  await expect(button(page,'Inspect swatch')).toBeVisible()
})
test('all screens fit narrow widths in both languages',async({page})=>{
  for(const width of [320,360,412,760,820,1024]){
    await page.setViewportSize({width,height:780})
    for(const language of ['en','hi']){
      const check=async()=>{
        const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1)
        expect(overflow,'overflow in '+language+' '+width).toBeFalsy()
      }
      const hindi=language==='hi'
      if(hindi)await button(page,'हिन्दी में देखें').click()
      await check()
      await button(page,hindi?/मंजीठ · अभ्यास/:/Madder · Practice/).click()
      await check()
      await button(page,hindi?'नमूना जाँचें':'Inspect swatch').click()
      await expect(page.locator('.result-map')).toBeVisible()
      await check()
      await button(page,hindi?'नई जाँच':'New scan').click()
      if(hindi)await button(page,'Switch to English').click()
    }
  }
})

test('pitch shortcut opens an editable sample and spoken results include positions',async({page})=>{
  await page.goto(url+'#indigo')
  await page.reload()
  await expect(button(page,'Inspect swatch')).toBeVisible()
  await button(page,'Inspect swatch').click()
  await expect(page.getByText('2 spots to check')).toBeVisible()
  const received=await page.evaluate(()=>{
    let spoken=''
    class SampleUtterance {constructor(public text:string){}}
    Object.defineProperty(window,'SpeechSynthesisUtterance',{value:SampleUtterance})
    Object.defineProperty(window,'speechSynthesis',{value:{
      getVoices:()=>[{localService:false,lang:'en-IN'},{localService:true,lang:'en-GB'}],
      cancel:()=>{},
      speak:(u:SpeechSynthesisUtterance)=>{spoken=u.lang+' '+u.text}
    }})
    document.querySelector<HTMLButtonElement>('button[aria-label="Read findings"]')!.click()
    return spoken
  })
  expect(received).toContain('en-GB')
  expect(received).toMatch(/Top right, Incomplete print/)
  expect(received).toMatch(/Bottom left, Faint ink/)
  await button(page,'New scan').click()
  await expect(page.getByText('Check a print',{exact:true})).toBeVisible()
  expect(new URL(page.url()).hash).toBe('')
})

test('offline browser blocking a worker after transfer still inspects new pixels',async({page})=>{
  await page.evaluate(()=>{
    class BlockedWorker {
      onerror:(()=>void)|null=null
      postMessage(data:unknown,transfer:Transferable[]){
        structuredClone(data,{transfer})
        setTimeout(()=>this.onerror?.(),0)
      }
      terminate(){}
    }
    Object.defineProperty(window,'Worker',{value:BlockedWorker})
  })
  await button(page,/Indigo · Practice/).click()
  await button(page,'Clear edits').click()
  await button(page,'Row 3, column 3').click()
  await button(page,'Inspect swatch').click()
  await expect(page.getByText('1 spot to check')).toBeVisible()
  await expect(button(page,'Repeat 13 · Missing print')).toHaveClass(/flagged/)
  await button(page,'Go back').click()
  await button(page,'Clear edits').click()
  await button(page,'Inspect swatch').click()
  await expect(page.getByText('No unusual spots')).toBeVisible()
})
