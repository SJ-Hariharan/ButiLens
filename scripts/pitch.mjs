import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises'
import {build} from 'esbuild'
import sharp from 'sharp'
import { createCanvas } from '@napi-rs/canvas'
import {paintCloth,presets} from '../src/swatch/cloth.ts'
import {execFileSync} from 'node:child_process'

// Build an explicit allowlist. Only the pitch and the demo belong in this tree.
const base='sites/butilens/dist/',a=base+'assets/',d=base+'demo/'
for(const dir of [a,d])await mkdir(dir,{recursive:true})
const text=p=>readFile(p,'utf8')
const file=(from,to)=>copyFile(from,base+to)
await file('output/pdf/ButiLens-pitch.pdf','pitch.pdf')
await file('pitch/index.html','index.html')
for(const name of ['pitch.css','pitch.js'])await file('pitch/'+name,name)
await file('dist/index.html','demo/index.html')
await file('output/demo/ButiLens.mp4','demo/film.mp4')
await file('output/demo/ButiLens-transcript.txt','demo/transcript.txt')
await file('design/mark.svg','assets/mark.svg')
const ornament=(await text('design/rosette.svg')).replaceAll('currentColor','#ad3e24').replaceAll('var(--paper)','#fbf8f1')
await writeFile(a+'rosette.svg',ornament)
for(const [name,family,style] of [['fraunces','fraunces','normal'],['fraunces-i','fraunces','italic'],['dm-sans','dm-sans','normal']]){
  await file('node_modules/@fontsource-variable/'+family+'/files/'+family+'-latin-wght-'+style+'.woff2','assets/'+name+'.woff2')
}
await file('dist/NOTICES.txt','assets/credits.txt')
await sharp('design/printing-block.png').resize(1536).webp({quality:86}).toFile(a+'cover.webp')
const poster=execFileSync('ffmpeg',['-loglevel','error','-ss','18','-i','output/demo/ButiLens.mp4','-frames:v','1','-f','image2pipe','-c:v','png','-'],{maxBuffer:2e7})
await sharp(poster).resize(1184).webp({quality:88}).toFile(a+'poster.webp')
const cloth=createCanvas(850,850)
paintCloth(cloth.getContext('2d'),'neel',presets.neel)
await sharp(cloth.toBuffer('image/png')).webp({quality:92}).toFile(a+'indigo.webp')
await build({entryPoints:['src/worker.ts'],bundle:true,minify:true,legalComments:'none',target:['chrome90','safari15'],outfile:a+'inspect.js'})
console.log('Prepared the static pitch at '+base)

