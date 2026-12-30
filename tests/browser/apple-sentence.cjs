// Run with Playwright: node tests/browser/apple-sentence.cjs
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
async function check(browser,width,height,minIceWidth){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(5000);
  const button=word=>p.getByRole('button',{name:word,exact:true,disabled:false});
  const answer=p.locator('#answer');
  async function checkLayout(){
    const frame=await p.evaluate(()=>{
      const feedback=$('feedback'),box=feedback.getBoundingClientRect();
      const range=document.createRange();range.selectNodeContents(feedback);
      const text=range.getBoundingClientRect();
      const inView=r=>r.width>0&&r.height>0&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;
      // Transparent ancestors still leave layout boxes and pointer targets in place.
      const visible=el=>el.checkVisibility({opacityProperty:true,visibilityProperty:true});
      const controls=document.querySelectorAll('header button,#topic,#coachBack,#modes button,#help,#activities button');
      const missed=[...controls].filter(el=>{
        const r=el.getBoundingClientRect();
        return !visible(el)||!inView(r)||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }).map(el=>el.id||el.textContent);
      const ice=$('ice'),rect=ice.getBoundingClientRect(),camera=ice.getScreenCTM();
      return {bottom:box.bottom,textBottom:text.bottom,scroll:scrollY,missed,
        visible:visible(feedback)&&inView(box)&&inView(text)&&text.top>=box.top&&text.bottom<=box.bottom,
        iceWidth:rect.width,iceHeight:rect.height,viewBox:ice.getAttribute('viewBox'),
        scaleX:camera.a,scaleY:camera.d};
    });
    assert(frame.visible&&frame.scroll===0,`${width}×${height} feedback: ${JSON.stringify(frame)}`);
    // Keep both the outer box and the painted rink at full width. An SVG
    // with a capped height can still have a full-width but letterboxed box.
    assert.equal(frame.viewBox,'-100 0 1000 280');
    assert(frame.iceWidth>=minIceWidth,`narrow rink: ${frame.iceWidth}`);
    const expected=frame.iceWidth/1000;
    for(const size of [frame.iceHeight,frame.scaleX*280,frame.scaleY*280]){
      assert(Math.abs(size-expected*280)<.05,`${width}×${height} rink: ${JSON.stringify(frame)}`);
    }
    assert.deepEqual(frame.missed,[],'all controls in view and reachable by touch');
  }
  await p.goto(pathToFileURL(require.resolve('../../index.html')).href+'?play');
  await p.evaluate(()=>{
    topic=topics.length-1;decks.lessonTurn=2;start(5,false,true);
    current=step=4;ask();
  });
  assert.equal(await p.textContent('#action'),'Собери целое предложение');
  assert.match(await p.textContent('#question'),/Где яблоко/);
  assert.equal(await answer.textContent(),'Используй все 6 слов');
  await checkLayout();
  const before=await p.locator('#activities').boundingBox();
  if(width>height)assert(await p.evaluate(()=>{
    const back=$('coachBack').getBoundingClientRect(),modes=$('modes').getBoundingClientRect();
    return back.right<=modes.left&&back.top===modes.top&&back.height>=44;
  }),'coach board shares the row without covering modes');
  await button('on').tap();
  assert.deepEqual(await p.locator('#activities').boundingBox(),before);
  assert.equal(await p.textContent('#feedback'),'С какого слова начнётся ответ?');
  await checkLayout();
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
  try{
    // Viewport and usable ice width after the original margins and padding.
    for(const size of [[768,1024,722],[1024,768,974],[390,844,344]])await check(b,...size);
  }finally{await b.close()}
}})();
