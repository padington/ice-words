// Same allowlist and cache keys for local acceptance and Pages. Never copy the checkout.
const fs=require('node:fs');
const path=require('node:path');
const {Script}=require('node:vm');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const pages=['index.html','animations.html','skating.html','puck-lab.html','season.html','reset.html'];
const files=`
  arena.css layout.css club/locker/locker.css club/shop/shop.css club/shop/shop-interiors.css
  views/coach.js club/shop/view.js club/locker/locker.js
  puck-engine.js puck-lab.js supporters.js stadium-art.js league.js career.js slap-shot.js puck-moves.js
  skating.js collection.js asset-gallery.js animations.js pictures.js topics.js passes.js
  turn.js attack.js defense.js solo-sampler.js solo.js goalie.js visuals.js scoring.js
  training/practice-deck.js training/exercise.js club/core/club-store.js club/core/club.js play-sequence.js arena.js cup.js plaza.js
  club/core/catalogue.js club/core/wardrobe.js club/art/equipment-art.js equipment.js club/art/arena-art.js club/arena/home-arena.js club/shop/shop.js split-flap.js rewards.js
  hok-slide.js hok-triangle.js hok-open-corner.js hok-cycle.js hok-board-duel.js
  hok-idle.css
  hok-save.js hok-press.js hok-breakaway.js
  hok-dribble.js hok-slap.js hok-pass-motion.js hok-wrap.js hok-two-on-one.js hok-flow.js hok-lines.js hok-skating.js hok-reclaim.js hok-defence-turn.js hok-stops-turn.js hok-deck.js hok-match.js hok-match.css hok-watch.js hok-watch.css
  cup-flow.js cup-ice.js coach-period.js tools/season-engine.js training/tracks.js training/word-hint.js training/lesson.js
  training/lesson.css training/first-topic.js training/animals.js training/week.js training/game.js training/tasks.js
  training/free-listening.js training/listening.js training/book.js training/catalog.js training/catalog.css
  training/units/u03.js training/units/u04.js training/units/u05.js training/units/u06.js
  training/units/u07.js training/units/u08.js training/units/u09.js training/units/u10.js
  training/drills.js training/drills.css
`.trim().split(/\s+/);

function stage(site,sha){
  if(!/^[0-9a-f]{40}$/.test(sha))throw Error('Expected full release SHA');
  fs.mkdirSync(site); // refuse a stale site, including any unlisted files
  // Only recorded lines from the public manifest. No course audio, demos or models.
  const manifest=fs.readFileSync(path.join(root,'training/tracks.js'),'utf8');
  const tracks=new Set(Object.values(JSON.parse(manifest.split('/* tracks */')[1])));
  for(const file of tracks)if(!/^training\/audio\/[a-f0-9]{16}\.mp3$/.test(file))throw Error('Invalid listening track: '+file);
  for(const name of [...files,...tracks]){
    const source=path.join(root,name),target=path.join(site,name);
    if(!fs.statSync(source).size)throw Error('Empty asset: '+name);
    if(name.endsWith('.js'))new Script(fs.readFileSync(source,'utf8'),{filename:name});
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.copyFileSync(source,target);
  }
  const marker='?v=dev',meta=`<meta name="release" content="${sha}">`;
  for(const name of pages){
    let html=fs.readFileSync(path.join(root,name),'utf8');
    for(const [,src] of html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/gi)){
      if(!src.endsWith(marker)||!files.includes(src.slice(0,-marker.length)))throw Error(`${name}: unstaged or unversioned asset: ${src}`);
    }
    for(const [,code] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))new Script(code,{filename:name});
    html=html.replaceAll(marker,'?v='+sha).replace(/<meta charset=[^>]+>/i,tag=>tag+meta);
    if(!html.includes(meta))throw Error(name+': release stamp missing');
    if(name==='index.html'){
      const version=` / 02 · ${sha.slice(0,7)}</small>`;
      html=html.replace(' / 02</small>',version);
      if(!html.includes(version))throw Error('Release stamp missing');
    }
    fs.writeFileSync(path.join(site,name),html);
  }
  execFileSync(process.execPath,[require.resolve('./asset-index.cjs'),site]);
}
module.exports={stage};
if(require.main===module)stage(process.argv[2],process.argv[3]);
