// Index the staged site, never the checkout (which also holds private drafts).
const fs=require('node:fs');
const path=require('node:path');
const root=process.argv[2];
const file=name=>path.join(root,name);
function list(dir='') {
  return fs.readdirSync(file(dir),{withFileTypes:true}).flatMap(entry=>{
    const name=dir+entry.name;
    return entry.isDirectory()?list(name+'/'):entry.isFile()?[name]:[];
  });
}
const files=list().sort().filter(name=>/\.(png|jpe?g|svg|webp|gif|avif|mp3|m4a|wav|ogg|mp4|webm)$/i.test(name));
const defs=fs.readFileSync(file('index.html'),'utf8').match(/<svg id="ice"[^>]*>\s*<defs>([\s\S]*?)<\/defs>/)[1];
const gallery=file('animations.html');
const source=fs.readFileSync(gallery,'utf8');
const marker='<!-- asset-index -->';
if(!source.includes(marker))throw Error('Missing asset index insertion point');
const data=JSON.stringify({files,defs}).replaceAll('<','\\u003c');
fs.writeFileSync(gallery,source.replace(marker,()=>`<script id="assetIndex" type="application/json">${data}</script>`));
