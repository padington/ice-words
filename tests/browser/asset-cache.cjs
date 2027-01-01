// Run both releases on one origin and in one context: the first JS stays cached.
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),http=require('node:http'),path=require('node:path');
const {once}=require('node:events');
const {chromium,webkit}=require('playwright');
const {stage}=require('../../.github/scripts/stage.cjs');
const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',mp3:'audio/mpeg'};

async function check(engine){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ice-cache-'));
  let site,browser;
  const server=http.createServer((req,res)=>{
    const {pathname}=new URL(req.url,'http://localhost');
    const file=pathname.slice(1),ext=file.split('.').pop();
    if(!/^[a-z0-9./-]+$/.test(file)||file.includes('..')||!Object.hasOwn(types,ext)||!fs.existsSync(path.join(site,file))){
      res.writeHead(404).end();return;
    }
    res.setHeader('Content-Type',types[ext]);
    res.setHeader('Cache-Control',ext==='html'?'no-store':'max-age=86400, immutable');
    res.end(fs.readFileSync(path.join(site,file)));
  });
  try{
    server.listen(0,'127.0.0.1');await once(server,'listening');
    const base=`http://127.0.0.1:${server.address().port}/`;
    browser=await engine.launch();const page=await browser.newPage({reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    for(const sha of ['a'.repeat(40),'b'.repeat(40)]){
      site=path.join(dir,sha);stage(site,sha);
      for(const [view,src] of Object.entries({coach:'app/scenes/coach.js',shop:'club/shop/view.js',locker:'club/locker/locker.js'})){
        fs.appendFileSync(path.join(site,src),
          `\ndocument.getElementById('${view}').dataset.build='${sha}';`);
      }
      fs.appendFileSync(path.join(site,'app/session/arena.js'),`\nwindow.testBuild='${sha}';`);
      fs.appendFileSync(path.join(site,'graphics/rink/arena.css'),`\n:root{--test-build:${sha}}`);
      await page.goto(base+'index.html?play');
      assert.deepEqual(await page.evaluate(()=>[document.querySelector('meta[name=release]').content,
        window.testBuild,getComputedStyle(document.documentElement).getPropertyValue('--test-build').trim()]),[sha,sha,sha]);
      // These independently editable views must mount once before their controllers.
      for(const selector of ['#coach #coachGo','#shop #shopGrid','#locker #roomPlayer']){
        const [parent,child]=selector.split(' ');
        assert.equal(await page.locator(parent).getAttribute('data-build'),sha);
        assert.equal(await page.locator(child).count(),1,selector);
        assert.equal(await page.locator(selector).count(),1,selector);
      }
      await page.goto(base+'animations.html');
      await page.waitForSelector('#catalog [aria-pressed=true]');
      assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--test-build').trim()),sha);
    }
    assert.deepEqual(errors,[]);
    console.log(engine.name(),'two releases, one cache: HTML, views, JS, CSS, workshop OK');
  }finally{
    await browser?.close();server.close();fs.rmSync(dir,{recursive:true,force:true});
  }
}
(async()=>{for(const engine of [chromium,webkit])await check(engine)})();
