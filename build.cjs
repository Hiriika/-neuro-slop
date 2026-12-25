// Repack the standalone game after editing the sources. Build only: Node + sharp.
const fs = require('node:fs'), sharp = require('sharp');
process.chdir(__dirname);
const read = f => fs.readFileSync(f,'utf8');
(async()=>{
 const art={};
 for (const name of ['hero','tracks','sky','trees','stone','city']) {
  const img = await sharp('art/'+name+'.png').webp({quality:name==='hero'?94:90}).toBuffer();
  art[name]='data:image/webp;base64,'+img.toString('base64');
 }
 const fonts=['cy','en'].map(code=>'@font-face{font-family:Russo;src:url(data:font/woff2;base64,'+fs.readFileSync('lib/russo-'+code+'.woff2').toString('base64')+') format("woff2");unicode-range:'+(code==='cy'?'U+0400-052F,U+2116':'U+0000-03FF,U+2000-206F')+'}').join('');
 const licenses = ['THREE','RUSSO'].map(f=>read('lib/'+f+'-LICENSE.txt')).join('\n');
 const scripts = ['routes','core','career','utility','cars','world','scenery','interior','optimize','render','shop','showcase','monitor','match','multiplayer','app'].map(f=>read('src/'+f+'.js')).join('\n');
 const html = read('src/shell.html').replace('<!--style-->',()=>'<style>'+fonts+read('src/ui.css')+read('src/showcase.css')+'</style>')
 .replace('<!--scripts-->',()=>'<script>'+read('lib/three.min.js')+'</script>\n<script>"use strict";\nconst ART='+JSON.stringify(art)+';\n'+scripts+'</script>\n<!--\n'+licenses+'\n-->');
 fs.writeFileSync('APEX 67.html',html);
 console.log('APEX 67.html',Math.round(html.length/1024)+' KiB');
})();
