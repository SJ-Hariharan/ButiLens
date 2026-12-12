import {build} from 'esbuild'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
const code=await build({entryPoints:['lab/timing.ts'],bundle:true,format:'iife',minify:true,write:false,legalComments:'none',target:['chrome90','safari15']})
const shell=await readFile('lab/timing.html','utf8')
const js=code.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
await mkdir('dist',{recursive:true})
await writeFile('dist/ButiLens-timing.html',shell.replace('/* LOCAL_ENGINE */',()=>js))
console.log('Built the private browser timing test at dist/ButiLens-timing.html')
