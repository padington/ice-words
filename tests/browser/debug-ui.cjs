// Both entry points share the club, but only an explicit debug URL exposes pilots.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const root=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(10000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const visit=query=>p.goto(new URL(query,root).href);
  const absent=async()=>assert.equal(await p.locator('#drillEntry,#drillBoard,#hokTicket,#hokBoard,#debugTools,a[href^="season.html"],a[href*="#shop"]').count(),0);
  const child=async()=>{
    await absent();
    assert.deepEqual(await p.locator('#modes button').allInnerTexts(),['Атака','Буллит','Вратарь','Защита','Товарищеский матч']);
    assert(await p.evaluate(()=>mode<7&&!drill));
    assert.equal(await p.locator('#ice .iw-net').count(),2);
  };
  try{
    await visit('?debug');
    await p.tap('#debugTools summary');
    assert(await p.isVisible('#debugTools a[href="animations.html"]'));
    await p.tap('#debugTools summary');
    await p.selectOption('#topic','2');
    const pick=()=>p.locator('.drillSheet button').getByText('Отбор клюшкой',{exact:true}).tap();
    await p.tap('#drillEntry');await pick();
    const [key,initial]=await p.evaluate(()=>[recordKey(),queue[0][1][0]]);
    await p.keyboard.type(initial);
    const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(saveKey)).matches[k],key);
    const before=await saved();assert.equal(before.typed,initial);
    for(const query of ['?play&episodes','?play&hok','?play&debug=0&hok','?play']){
      await visit(query);await child();assert.deepEqual(await saved(),before);
    }
    await visit('?play&debug&episodes');await pick();
    assert.equal(await p.evaluate(()=>typed),initial);
    await p.tap('#drillEntry');await p.tap('#hokTicket');await p.waitForSelector('#hokBoard[open]');
    assert(new URL(p.url()).searchParams.has('debug'));
    await p.tap('#hokBoard a');await p.waitForSelector('#drillBoard[open]');
    await p.tap('#drillBoard form button');await p.tap('#debugTools summary');
    await p.tap('#debugTools a[href="?play"]');await p.waitForURL(u=>u.search==='?play');
    await child();await p.reload();await child();
    await visit('?');await p.waitForSelector('#plaza .place');await absent();
    assert.deepEqual(errors,[]);console.log(browser.browserType().name(),width,'child/debug, routes, draft OK');
  }finally{await p.close()}
}
(async()=>{for(const engine of [chromium,webkit]){
  const b=await engine.launch();try{await Promise.all([[1024,768],[768,1024],[390,844]].map(size=>check(b,...size)))}finally{await b.close()}
}})();
