// Same allowlist and cache keys for local acceptance and Pages. Never copy the checkout.
const fs=require('node:fs');
const path=require('node:path');
const {Script}=require('node:vm');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const pages=['index.html','animations.html','skating.html','puck-lab.html','season.html','reset.html'];
const files=`
  graphics/rink/arena.css shared/ui/layout.css club/locker/locker.css club/shop/shop.css club/shop/shop-interiors.css
  app/scenes/coach.js club/shop/view.js club/locker/locker.js
  hockey/engine/puck-engine.js graphics/lab/puck-lab.js graphics/rink/supporters.js graphics/rink/stadium-art.js championship/league/league.js championship/career/career.js hockey/motion/slap-shot.js hockey/motion/puck-moves.js
  graphics/lab/skating.js graphics/players/collection.js graphics/lab/asset-gallery.js graphics/lab/animations.js training/vocabulary/pictures.js training/vocabulary/topics.js hockey/modes/passes.js
  hockey/motion/defense-skating.js
  hockey/motion/defense-shot.js
  hockey/motion/turn.js hockey/modes/attack.js hockey/modes/defense.js hockey/motion/solo-sampler.js hockey/modes/solo.js hockey/modes/goalie.js graphics/rink/visuals.js hockey/scoring/scoring.js
  training/exercises/practice-deck.js training/exercises/exercise.js club/core/club-store.js club/core/club.js app/session/play-sequence.js app/session/arena.js championship/cup/cup.js app/navigation/plaza.js
  club/core/catalogue.js club/core/wardrobe.js club/art/equipment-art.js graphics/players/equipment.js club/art/arena-art.js club/arena/home-arena.js club/shop/shop.js shared/ui/split-flap.js shared/ui/rewards.js
  hockey/match/hok-slide.js hockey/match/hok-triangle.js hockey/match/hok-open-corner.js hockey/match/hok-cycle.js hockey/match/hok-board-duel.js
  hockey/match/hok-idle.css
  hockey/match/hok-save.js hockey/match/hok-press.js hockey/match/hok-breakaway.js
  hockey/match/hok-dribble.js hockey/match/hok-slap.js hockey/match/hok-pass-motion.js hockey/match/hok-wrap.js hockey/match/hok-two-on-one.js hockey/match/hok-flow.js hockey/match/hok-lines.js hockey/match/hok-skating.js hockey/match/hok-reclaim.js hockey/match/hok-defence-turn.js hockey/match/hok-stops-turn.js hockey/match/hok-deck.js hockey/match/hok-match.js hockey/match/hok-match.css hockey/match/hok-watch.js hockey/match/hok-watch.css
  championship/cup/cup-flow.js championship/cup/cup-ice.js championship/career/coach-period.js tools/season-engine.js training/listening/tracks.js training/exercises/word-hint.js training/lessons/lesson.js
  training/lessons/lesson.css training/lessons/first-topic.js training/lessons/animals.js training/lessons/week.js training/exercises/game.js training/exercises/tasks.js
  training/listening/free-listening.js training/listening/listening.js training/lessons/book.js training/catalog/catalog.js training/catalog/catalog.css
  training/units/u03.js training/units/u04.js training/units/u05.js training/units/u06.js
  training/units/u07.js training/units/u08.js training/units/u09.js training/units/u10.js
  training/exercises/drills.js training/exercises/drills.css
`.trim().split(/\s+/);

function stage(site,sha){
  if(!/^[0-9a-f]{40}$/.test(sha))throw Error('Expected full release SHA');
  fs.mkdirSync(site); // refuse a stale site, including any unlisted files
  // Only recorded lines from the public manifest. No course audio, demos or models.
  const manifest=fs.readFileSync(path.join(root,'training/listening/tracks.js'),'utf8');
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
