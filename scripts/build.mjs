import { build } from 'esbuild'
import sharp from 'sharp'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import {createCanvas} from '@napi-rs/canvas'
import {paintCloth} from '../src/swatch/cloth.ts'

const text=p=>readFile(p,'utf8')
const version=JSON.parse(await text('package.json')).version
const single=async (src,options={})=>(await build({
  entryPoints:[src],bundle:true,write:false,minify:true,format:'iife',target:['chrome90','safari15'],
  legalComments:'none',loader:{'.woff2':'dataurl'},...options
})).outputFiles[0].text
const notices=['preact','lucide-preact','@fontsource-variable/dm-sans','@fontsource-variable/fraunces','@fontsource-variable/noto-sans-devanagari']
const licenses=(await Promise.all(notices.map(async p=>p+'\n'+await text('node_modules/'+p+'/LICENSE')))).join('\n\n')
const source='The Cleveland Museum of Art, Fragment, Rajasthan, 1800s. Purchase from the J. H. Wade Fund, 1925.678. CC0, cropped. https://www.clevelandart.org/art/1925.678'
const credit='Original editorial image generated with OpenAI ImageGen. Practice prints drawn in code. Developed with assistance from OpenAI Codex.'
const second='The Cleveland Museum of Art, Fragment, Rajasthan or Northern Deccan, 1700s. Purchase from the J. H. Wade Fund, 1952.192. Two non-overlapping crops of one CC0 photograph. https://www.clevelandart.org/art/1952.192'
const credits=[source,second,credit,licenses].join('\n\n')
const pair=await Promise.all(['a','b'].map(async side=>'data:image/jpeg;base64,'+(await readFile('lab/panels/1952.192-'+side+'.jpg')).toString('base64')))
const hero=await sharp('design/printing-block.png').resize({width:1180}).webp({quality:86}).toBuffer()
const archive=await readFile('lab/fixtures/1925.678-crop.jpg')
// Keep the practice inputs comparable across WebView and desktop rasterizers.
// Bake only the images. Findings, maps and counts still come from the pixels
// at run time. The single-section swatch editor remains fully editable.
const samples={}
await mkdir('dist/samples',{recursive:true})
for(const mode of ['base','crown','smear','none','local','gul']){
  const stamp=createCanvas(850,850)
  paintCloth(stamp.getContext('2d'),mode==='gul'?'gul':'neel',mode==='local'?{11:'missing'}:{},
    mode==='base'?3572:5891,mode==='crown'||mode==='smear'?mode:'none')
  const image=await sharp(stamp.toBuffer('image/png')).resize(640).webp({quality:84}).toBuffer()
  samples[mode]='data:image/webp;base64,'+image.toString('base64')
  await writeFile('dist/samples/'+mode+'.webp',image)
}
const inline={ __WORKER__:await single('src/worker.ts'),__HERO__:'data:image/webp;base64,'+hero.toString('base64'),
  __ROLL_INPUTS__:samples,__PAIR__:pair,__ARCHIVE__:'data:image/jpeg;base64,'+archive.toString('base64'),__LICENSES__:credits,__VERSION__:version }
const script=await single('src/app/main.tsx',{define:Object.fromEntries(Object.entries(inline).map(([k,v])=>[k,JSON.stringify(v)]))})
const css=await single('src/app/styles.css')+await single('src/app/roll.css')
const icon=await text('design/mark.svg')
const html=`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#faf7ef">
<meta name="description" content="Check a repeating block print on your phone. Try a practice swatch, choose a photo or capture a section of cloth.">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; worker-src blob:; media-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(icon)}">
<title>ButiLens · Print check</title>
<style>${css}</style></head><body><div id="app"></div><noscript>ButiLens needs JavaScript to run the inspection on this device.</noscript>
<script>${script.replace(/<\/script/gi,'<\\/script')}</script></body></html>`
await mkdir('dist',{recursive:true})
await writeFile('dist/index.html',html)
await writeFile('dist/NOTICES.txt',credits)
console.log('Built offline HTML ('+Math.round(Buffer.byteLength(html)/1024)+' KiB)')
if (process.argv.includes('--serve')){
  const port=Number(process.env.PORT??4177)
  createServer((request,response)=>{
    if(request.url!=='/' && request.url!=='/index.html'){response.writeHead(404);response.end();return}
    response.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
    response.end(html)
  }).listen(port,'127.0.0.1',()=>console.log('Local preview http://127.0.0.1:'+port))
}
