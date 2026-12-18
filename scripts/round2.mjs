// Only explicitly listed public pitch and demo files are staged for hosting.
import {mkdir,readFile,writeFile,copyFile,readdir} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import sharp from 'sharp'
const base='sites/butilens/dist/round2/',pitch='pitch/round2/',out='output/round2/'
const targets=new Set()
const target=n=>{targets.add(n);return base+n}
const copy=(p,n)=>copyFile(p,target(n))
for(const d of ['app','assets'])await mkdir(join(base,d),{recursive:true})
for(const f of ['index.html','style.css','page.js'])await copy(pitch+f,f)
await copy('dist/index.html','app/index.html')
await copy('dist/NOTICES.txt','assets/notices.txt')
await copy('design/mark.svg','assets/mark.svg')
await writeFile(target('assets/rosette.svg'),(await readFile('design/rosette.svg','utf8')).replaceAll('currentColor','#ac3b21').replaceAll('var(--paper)','#fbf8f1'))
for(const family of ['dm-sans','fraunces'])await copy('node_modules/@fontsource-variable/'+family+'/files/'+family+'-latin-wght-normal.woff2','assets/'+family+'.woff2')
for(const id of ['tip','skip','intact','ink'])for(const s of ['current','approved']){
  const f=id+'-'+s+'.webp'
  await copy(pitch+'prints/'+f,'assets/'+f)
}
await sharp('design/printing-block.png').resize(1536).webp({quality:86}).toFile(target('assets/cover.webp'))
await sharp('lab/panels/1952.192-a.jpg').resize(840,575).webp({quality:91}).toFile(target('assets/muslin.webp'))
const video=out+'ButiLens-demo.mp4'
const frame=execFileSync('ffmpeg',['-loglevel','error','-ss','18.5','-i',video,'-frames:v','1','-f','image2pipe','-c:v','png','-'],{maxBuffer:10000000})
await sharp(frame).resize(1376).webp({quality:91}).toFile(target('assets/poster.webp'))
await copy(video,'demo.mp4')
for(const [name,link]of [['demo.txt','transcript.txt'],['demo.vtt','captions.vtt'],['sample-report.pdf','report.pdf'],['sample-report-hi.pdf','report-hi.pdf']])await copy(out+'ButiLens-'+name,link)
await copy('output/pdf/ButiLens-round2-test-sheets.pdf','sheets.pdf')
if(!process.argv.includes('--preview'))await copy('output/pdf/ButiLens-round2-pitch.pdf','pitch.pdf')
for(const path of await readdir(base,{recursive:true,withFileTypes:true})){
  if(path.isDirectory())continue
  const name=join(path.parentPath,path.name).slice(base.length)
  if(!targets.has(name)&&!(process.argv.includes('--preview')&&name==='pitch.pdf'))throw Error('Unexpected public file '+name)
}
console.log('Prepared '+targets.size+' reviewed public files at '+base)
