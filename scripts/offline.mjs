import {build} from 'esbuild'
import {readdir,readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
const read=file=>readFile('public/'+file,'utf8')
const inline=async (name,type)=>'data:'+type+';base64,'+(await readFile('public/assets/'+name)).toString('base64')
const art={}
for(const name of await readdir('public/assets')){
  if(name.endsWith('.webp')&&!['map.webp','town.webp'].includes(name)){
    art[name.slice(0,-5)]=await inline(name,'image/webp')
  }
}
const css=(await Promise.all(['style.css','trail.css','motion.css'].map(read))).join('\n')
  .replaceAll('./assets/town.webp',await inline('town.webp','image/webp'))
  .replaceAll('./assets/paw.woff2',await inline('paw.woff2','font/woff2'))
const bundle=await build({
  entryPoints:['public/main.js'],format:'iife',bundle:true,write:false,target:'es2020',minify:true,charset:'utf8'
})
const script='globalThis.pawArt='+JSON.stringify(art)+';\n'+bundle.outputFiles[0].text
const credits=await read('assets/OFL.txt')+'\n'+await read('vendor/LICENSE.txt')
const html=(await read('index.html'))
  .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+css+'</style>')
  .replace(/<link rel="stylesheet" href="\.\/(?:trail|motion)\.css">/g,'')
  .replace(/<link rel="preload"[^>]+>/g,'')
  .replace('./assets/paw.svg',await inline('paw.svg','image/svg+xml'))
  .replace('srcset="./assets/homePhone.webp"','')
  .replace('src="./assets/home.webp"','')
  .replace('<script type="module" src="./main.js"></script>',()=>'<!--\n'+credits.replaceAll('--','—')+'\n-->\n<script>'+script.replaceAll('</script>','<\\/script>')+'</script>')
const path=resolve('dist','线条小狗的日常-同屏版.html')
await mkdir('dist',{recursive:true})
await writeFile(path,html)
console.log(path)
