// Run with Playwright: node tests/browser/apple-sentence.cjs
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
async function check(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(5000);
  const button=word=>p.getByRole('button',{name:word,exact:true,disabled:false});
  const answer=p.locator('#answer');
  await p.goto(pathToFileURL(require.resolve('../../index.html')).href+'?play');
  await p.evaluate(()=>{
    topic=topics.length-1;decks.lessonTurn=2;start(5,false,true);
    current=step=4;ask();
  });
  assert.equal(await p.textContent('#action'),'Собери целое предложение');
  assert.match(await p.textContent('#question'),/Где яблоко/);
  assert.equal(await answer.textContent(),'Используй все 6 слов');
  assert(await p.evaluate(()=>$('feedback').getBoundingClientRect().bottom<=innerHeight));
  const before=await p.locator('#activities').boundingBox();
  if(width>height)assert(await p.evaluate(()=>{
    const back=$('coachBack').getBoundingClientRect(),modes=$('modes').getBoundingClientRect();
    return back.right<=modes.left&&back.top===modes.top&&back.height>=44;
  }),'coach board shares the row without covering modes');
  await button('on').tap();
  assert.deepEqual(await p.locator('#activities').boundingBox(),before);
  assert(await p.evaluate(()=>$('feedback').getBoundingClientRect().bottom<=innerHeight));
  assert.equal(await answer.textContent(),'Используй все 6 слов');
  const articles=p.locator('#activities button').filter({hasText:/^the$/i});
  await articles.last().tap();
  assert(await articles.last().isDisabled());assert(await articles.first().isEnabled());
  await button('apple').dragTo(answer);
  assert.equal(await answer.textContent(),'The apple …');
  await p.reload();
  assert.equal(await answer.textContent(),'The apple …');
  for(const word of ['is','on','the','table'])await button(word).tap();
  assert.equal(await answer.textContent(),'The apple is on the table.');
  await p.waitForSelector('#summary[open]');
  await p.close();console.log(browser.browserType().name(),width,height,'OK');
}
(async()=>{for(const engine of [chromium,webkit]){
  const b=await engine.launch();
  try{await Promise.all([check(b,768,1024),check(b,1024,768)])}finally{await b.close()}
}})();
