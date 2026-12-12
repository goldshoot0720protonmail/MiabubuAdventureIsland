// Create an offline, portable copy with Node's built-in modules.
const path=require('node:path')
const fs=require('node:fs')
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
const uri=file=>'data:'+(file.endsWith('woff2')?'font/woff2':'image/png')+';base64,'+
  fs.readFileSync(path.join(__dirname,'assets',file)).toString('base64')
const table={}
for(const file of fs.readdirSync(path.join(__dirname,'assets'))){
  if(file.endsWith('.png')&&file!=='cover.png')table[file.slice(0,-4)]=uri(file)
}
const css=read('style.css').replace(/url\(assets\/([a-z0-9.]+)\)/g,(_,file)=>'url('+uri(file)+')')
const js=['diamond.js','display.js','play.js'].map(read).join('\n;\n')
  .replace("name=>'assets/'+name+'.png'","name=>media[name]")
if(!js.includes('name=>media[name]'))throw Error('Image loading code changed')
const html=read('index.html')
  .replace(/<a href="\.\.\/index.html#games"[^>]+class="brand game-room">‹ (.*?)<\/a>/g,'<div class="brand">$1</div>')
  .replace('assets/player-0-0.png',table['player-0-0'])
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n/*\n'+read('assets/anton-OFL.txt')+'\n*/\n'+css+'</style>')
  .replace(/  <script defer src="[^"]+"><\/script>\n/g,'')
  .replace('</body>',()=>'<script>\nconst media='+JSON.stringify(table)+'\n;\n'+js+'\n</script>\n</body>')
const dir=path.join(__dirname,'dist')
fs.mkdirSync(dir,{recursive:true})
const out=path.join(dir,'超級棒球喵.html')
fs.writeFileSync(out,html)
console.log(out)
