// node tests/browser/club-upgrade.cjs [previous index.html URL] [next index.html URL]
// Only ephemeral contexts. Transfer a synthetic club between releases, including a rollback.
'use strict';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const local=pathToFileURL(require.resolve('../../index.html')).href;
const [before=local,after=local]=process.argv.slice(2);
const versions=process.argv.length>2;
if(versions){
  const path=url=>{const u=new URL(url);u.hash='';u.search='';return u.href};
  assert.notEqual(path(before),path(after),'upgrade requires two distinct builds');
}
const key='iceWords.club.v1',match='5:6';
const read=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const legacy={mode:5,topic:6,stars:1000,best:{'4:2':72},records:{'4:2':1},matches:{},
  wallet:{coins:15,sticks:0,pucks:-1,owned:['sticks:0','helmets:3'],kit:{1:{helmets:3}}}};

async function open(browser,index,saved){
  const p=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768}});
  p.setDefaultTimeout(8000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const time=new Date('2025-01-01T00:00:00Z');
  await p.clock.install({time});await p.clock.pauseAt(new Date(+time+60000));
  await p.addInitScript(({key,saved})=>{
    if(!localStorage.getItem(key)){
      localStorage.setItem(key,JSON.stringify(saved));
      const ids=Array.from({length:14},(_,i)=>i);
      localStorage.setItem('iceDecks1',JSON.stringify({listening:{6:6},6:{length:14,remaining:ids,previous:ids}}));
    }
  },{key,saved});
  const url=new URL(index);url.searchParams.set('play','');
  await p.goto(url.href);
  assert.deepEqual(errors,[]);
  assert.equal(await p.isVisible('#club.warn'),false);
  return {p,async close(){await p.close();assert.deepEqual(errors,[])}};
}

async function check(browser){
  const old=await open(browser,before,legacy);
  await old.p.keyboard.type('ca');
  const partial=await read(old.p);
  assert.equal(partial.matches[match].typed,'ca');
  assert.deepEqual(partial.wallet,legacy.wallet);
  await old.p.keyboard.type('tt'); // second key lands during the shot
  const baseline=await read(old.p);
  assert.equal(baseline.matches[match].score.stats.total,29);
  await old.close();

  const next=await open(browser,after,partial);
  const {p}=next;
  assert.deepEqual(await read(p),partial);
  await p.keyboard.type('tt');
  assert.deepEqual(await read(p),baseline,'same saved result before the effect completes');
  await p.reload();
  assert.equal(await p.innerText('#points'),'★ 1029');
  assert.equal(await p.innerText('#question'),'Собака');
  const results=await p.evaluate(()=>[clubActions.purchase('visors',0),clubActions.purchase('visors',0),
    clubActions.equip({kind:'visors',index:0,player:'1'})]);
  assert.equal(results[0],'');assert.ok(results[1]);assert.equal(results[2],'');
  const paid=await read(p);
  assert.deepEqual(paid.wallet,{...legacy.wallet,owned:[...legacy.wallet.owned,'visors:0'],
    spentStars:700,kit:{1:{helmets:3,visors:0}}});
  await next.close();

  const rollback=await open(browser,before,paid);
  assert.deepEqual(await read(rollback.p),paid);
  assert.equal(await rollback.p.innerText('#points'),'★ 329');
  await rollback.p.locator('#activities button').getByText('dog',{exact:true}).tap();
  const resumed=await read(rollback.p);
  assert.equal(resumed.matches[match].score.stats.total,53);
  await rollback.close();

  const final=await open(browser,after,resumed);
  assert.equal(await final.p.innerText('#points'),'★ 353');
  await final.p.locator('#activities button').getByText('fish',{exact:true}).tap();
  await final.p.clock.fastForward(2300);
  await final.p.keyboard.type('bird');await final.p.clock.fastForward(2300);
  await final.p.locator('#activities button').getByText('duck',{exact:true}).tap();
  const end=await read(final.p);
  assert.deepEqual([end.stars,end.wallet,end.matches,end.records,end.best],
    [1140,paid.wallet,{},{...legacy.records,[match]:1},{...legacy.best,[match]:140}]);
  await final.p.reload();
  assert.equal(await final.p.innerText('#points'),'★ 440');
  assert.deepEqual((await read(final.p)).records,end.records);
  await final.close();
  console.log(browser.browserType().name(),versions?'legacy → upgrade → rollback → upgrade:':'one build only (no upgrade check):',
    '140 earned, 700 spent once, 440 left');
}
(async()=>{for(const engine of [chromium,webkit]){
  const browser=await engine.launch();try{await check(browser)}finally{await browser.close()}
}})();
