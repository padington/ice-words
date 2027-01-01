// Only disposable browser profiles. Never attach to a running browser.
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=new URL('reset.html',process.argv[2]).href;
const keys=['iceWords.club.v1','iceWords.league.v1','iceWords.cup.friendly.v1','iceWords.hok.pilot.v1','iceDecks1','iceSeason2','iceResume','northSeason01'];
(async()=>{for(const engine of [webkit,chromium]){
  const b=await engine.launch();try{
    const p=await b.newPage({hasTouch:true,viewport:{width:768,height:1024}}),errors=[];
    p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
    await p.goto(url);assert.equal(await p.locator('button').isVisible(),false);
    await p.evaluate(keys=>{for(const k of keys)localStorage.setItem(k,'{}');localStorage.unrelated='keep';localStorage['iceWords.club.v1']=JSON.stringify({stars:5000,matches:{},records:{},best:{}})},keys);
    await p.reload();const read=()=>p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),keys);
    const old=await read();assert.ok(old.every(Boolean));
    p.once('dialog',d=>d.dismiss());await p.tap('button');assert.deepEqual(await read(),old);
    p.once('dialog',d=>d.accept());await p.tap('button');await p.waitForSelector('#plaza [data-id="0"]');
    assert.equal(await p.evaluate(()=>localStorage.unrelated),'keep');
    assert.equal(await p.evaluate(()=>starBalance()),0);
    assert.ok((await read()).slice(1).every(x=>x===null));
    await p.tap('#plaza [data-id="0"]');await p.waitForSelector('#coach[open]');assert.match(await p.innerText('#coachGo'),/1 из 4/);
    await p.evaluate(()=>localStorage.iceResume='new');await p.goto(url);assert.equal(await p.locator('button').isVisible(),false);
    assert.equal(await p.evaluate(()=>localStorage.iceResume),'new');assert.deepEqual(errors,[]);
    console.log(engine.name(),'cancel, reset, first lesson, repeat blocked OK');
  }finally{await b.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
