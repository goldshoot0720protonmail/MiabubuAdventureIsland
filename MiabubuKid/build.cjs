// Package a standalone copy. Keep the source game usable directly over file://.
const fs=require('node:fs');
const path=require('node:path');
const file=name=>path.join(__dirname,name);
const read=name=>fs.readFileSync(file(name),'utf8');
const types={woff2:'font/woff2',png:'image/png',svg:'image/svg+xml',webp:'image/webp'};
function uri(name){
  const mime=types[name.split('.').pop()];
  return 'data:'+mime+';base64,'+fs.readFileSync(file('art/'+name)).toString('base64');
}
const art={};
for(const name of fs.readdirSync(file('art'))) {
  if(/^(player-\d-\d\.png|\w+\.webp)$/.test(name))art[name]=uri(name);
}
const inline=text=>text.replace(/art\/([\w.-]+\.(?:woff2|png|svg))/g,(_,name)=>uri(name));
const styles=inline(read('style.css'));
const scripts=['engine','bay','paint','sound','main'].map(s=>read(s+'.js')).join('\n;\n')
  .replace('file => "art/" + file',()=> 'file => embedded[file]');
if(!scripts.includes('file => embedded[file]'))throw Error('Update asset lookup');
const page=inline(read('index.html'))
  .replace(/<a class="game-room"[^>]+>[^<]*<\/a>/g,'')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>/*\n'+read('art/font-license.txt')+'\n*/\n'+styles+'</style>')
  .replace(/  <script src="[^"]+" defer><\/script>\n/g,'')
  .replace('</body>',()=>'<script>\n"use strict";\nconst embedded='+JSON.stringify(art)+';\n'+scripts+'\n</script>\n</body>');
fs.mkdirSync(file('dist'),{recursive:true});
fs.writeFileSync(file('dist/MiabubuKid.html'),page);
