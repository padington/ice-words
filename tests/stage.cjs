const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const root=path.join(__dirname,'..');
const html=(dir,name)=>fs.readFileSync(path.join(dir,name),'utf8');
const tags=text=>Array.from(text.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)=["']([^"']+)["'][^>]*>/gi),m=>m[1]);
const pages=['index.html','animations.html','skating.html','puck-lab.html','season.html','reset.html'];

test('source asset URLs are stable; one dependency per line',()=>{
  for(const name of pages){
    const source=html(root,name);
    for(const url of tags(source))assert.match(url,/\.(js|css)\?v=dev$/,name+': '+url);
    for(const line of source.split('\n'))assert.ok(tags(line).length<=1,name+': grouped asset URLs');
  }
});

test('Pages stages only public assets and invalidates all entry points together',t=>{
  const {stage}=require('../.github/scripts/stage.cjs');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ice-stage-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  for(const sha of ['a'.repeat(40),'b'.repeat(40)]){
    const site=path.join(dir,sha);
    stage(site,sha);
    for(const name of pages){
      const output=html(site,name);
      assert.deepEqual(tags(output),tags(html(root,name)).map(url=>url.replace('?v=dev','?v='+sha)));
      assert.ok(output.includes(`<meta name="release" content="${sha}">`));
      assert.ok(!output.includes('?v=dev'));
      for(const url of tags(output))assert.ok(fs.statSync(path.join(site,url.split('?')[0])).size>0,url);
    }
    const index=html(site,'index.html');
    assert.ok(index.includes(`<meta name="release" content="${sha}">`));
    assert.ok(index.includes(` / 02 · ${sha.slice(0,7)}</small>`));
    assert.ok(index.includes('season.html?v='+sha));
    assert.deepEqual(fs.readdirSync(path.join(site,'app','scenes')),['coach.js']);
    const club={
      arena:['home-arena.js'],art:['arena-art.js','equipment-art.js'],
      core:['catalogue.js','club-store.js','club.js','wardrobe.js'],
      locker:['locker.css','locker.js'],shop:['shop-interiors.css','shop.css','shop.js','view.js']
    };
    assert.deepEqual(fs.readdirSync(path.join(site,'club')).sort(),Object.keys(club).sort());
    for(const [dir,files] of Object.entries(club)){
      assert.deepEqual(fs.readdirSync(path.join(site,'club',dir)).sort(),files,dir);
    }
    const order=tags(index).map(src=>src.split('?')[0]);
    for(const [name,before] of [['app/scenes/coach.js','championship/career/career.js'],['club/shop/view.js','club/locker/locker.js'],['club/locker/locker.js','app/session/arena.js']]){
      assert.equal(order.filter(src=>src===name).length,1,name);
      assert.ok(order.indexOf(name)<order.indexOf(before),name+' before '+before);
    }
    for(const page of ['index.html','animations.html']){
      const scripts=tags(html(site,page)).map(src=>src.split('?')[0]);
      const chain=['club/core/catalogue.js','club/core/wardrobe.js','graphics/players/equipment.js','graphics/players/collection.js'];
      if(page==='index.html')chain.push('club/core/club-store.js','club/core/club.js','app/session/play-sequence.js','app/session/arena.js');
      assert.deepEqual(scripts.filter(name=>chain.includes(name)),chain,page);
    }
    assert.ok(html(site,'animations.html').includes('id="assetIndex"'));
    for(let n=1;n<=5;n++)assert.equal(fs.existsSync(path.join(site,`training/${n}.mp3`)),false);
    const media=JSON.parse(html(site,'training/listening/tracks.js').split('/* tracks */')[1]);
    const soundFiles=new Set(fs.readdirSync(path.join(site,'training/audio')).map(name=>'training/audio/'+name));
    assert.deepEqual(soundFiles,new Set(Object.values(media)));
    assert.ok(!html(site,'training/listening/tracks.js').includes('tools/course-audio'));
    assert.deepEqual(fs.readdirSync(path.join(site,'tools')),['season-engine.js']);
    for(const name of ['shared/ui/rewards.js','training/vocabulary/pictures.js','shared/ui/layout.css'])assert.ok(index.includes(name+'?v='+sha));
    assert.ok(html(site,'animations.html').includes('graphics/lab/animations.js?v='+sha));
    for(const file of ['courses','wiki','season.local.html','course.local.html','tests','node_modules','.git'])
      assert.equal(fs.existsSync(path.join(site,file)),false,file);
    for(const id of Object.keys(require('../tools/module-memory.cjs').modules)){
      for(const item of ['AGENTS.md','wiki'])assert.ok(!fs.existsSync(path.join(site,id,item)),id+'/'+item);
    }
    assert.throws(()=>stage(site,sha),/EEXIST/);
  }
  assert.throws(()=>stage(path.join(dir,'bad'),'HEAD'),/SHA/);
});

test('Pages must check the stamped artifact before upload; a gate failure stops deploy',()=>{
  const workflow=html(root,'.github/workflows/pages.yml');
  const stage=workflow.indexOf('node .github/scripts/stage.cjs "$RUNNER_TEMP/site" "$GITHUB_SHA"');
  const gate=workflow.indexOf('node tests/browser/visual-gate.cjs "file://$RUNNER_TEMP/site/"\n');
  const upload=workflow.indexOf('uses: actions/upload-pages-artifact@');
  const prepare=workflow.indexOf('run: bash .github/scripts/prepare-qa.sh\n');
  assert.ok(prepare>0&&prepare<stage&&stage<gate&&gate<upload);
  assert.doesNotMatch(workflow.slice(prepare,stage),/continue-on-error:|\bif:|set \+e|\|\|/);
  assert.match(workflow,/Build including upload: .*budget 20s/);
  assert.match(workflow,/elapsed > 20/);
  assert.match(workflow,/elapsed > 60/);
  assert.ok(workflow.slice(stage,gate).includes('ICE_QA_SHA: ${{ github.sha }}'));
  assert.match(workflow.slice(stage,gate),/ICE_QA_ENGINE: chromium/);
  assert.doesNotMatch(workflow.slice(stage,gate),/continue-on-error:|\bif:|set \+e|\|\|/);
  assert.match(workflow.slice(gate,upload),/uses: actions\/upload-artifact@[0-9a-f]{40}/);
  assert.match(workflow.slice(upload),/path: \$\{\{ runner\.temp \}\}\/site\s/);
  assert.match(workflow,/deploy:\s+needs: build/);
});
