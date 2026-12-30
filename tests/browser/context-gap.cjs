// Run with Playwright, after integrating the contextual pronoun deck (#44, #45).
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(require.resolve('../../index.html')).href+'?play';
async function check(browser,width,height,large){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:large?'reduce':'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(6000);
  const at=s=>page.locator(s);
  const shot=async label=>{
    if(process.argv.includes('--shots'))await at('article').screenshot({path:`${browser.browserType().name()}-${width}-${large?'large':'normal'}-${label}.png`});
  };
  const keyBox=()=>at('#keys').boundingBox();
  await page.goto(url);
  await page.evaluate(()=>{
    topic=0;
    const deck=topics[0].items;
    decks.listening={0:6}; // Plain recall hand after the six listening cards.
    const original=deal;
    // Fix only the draw; retain the real typing/choice assignment and scoring.
    deal=()=>[deck.find(c=>c[0].startsWith('Вот два яблока')), ...['their','I','we','their'].map(key=>deck.find(c=>c[1]===key))];
    start(5,false,true); // Five saves for five cards; a shootout has only 2–4.
    deal=original;
  });
  if(large)await at('#size').tap();
  assert.deepEqual(await page.evaluate(()=>queue.map(c=>c[3].kind)),[0,1,0,1,0]);
  assert.equal(await at('.gapContext').innerText(),'Вот два яблока.');
  assert.equal(await at('.gapSentence').textContent().then(s=>s.replace(/\s/g,' ')),'___ are red.');
  assert.equal(await at('.gapContext strong').textContent(),'два яблока');
  assert.equal(await at('#action').textContent(),'Впиши пропущенное слово');
  const keys=await keyBox();
  assert(keys.y+keys.height<=height,JSON.stringify({width,height,large,keys}));
  await shot('start');
  await at('#keyT').tap();
  await shot('typed');
  await page.keyboard.press('z');
  await page.waitForTimeout(220);
  assert.equal(await at('#feedback').innerText(),'Сколько яблок: одно или два?');
  assert.deepEqual(await keyBox(),keys);
  await shot('error');
  await at('#help').tap();
  assert.equal(await at('#feedback').innerText(),'Сколько яблок: одно или два?');
  assert.deepEqual(await keyBox(),keys);
  assert.equal(await at('.flap.current').count(),1);
  assert.equal(await at('.flaps').textContent(),'t');
  await shot('hint');
  await page.reload();
  if(large&&!await at('#guide.large').count())await at('#size').tap();
  assert.equal(await at('.flaps').textContent(),'t');
  assert.deepEqual(await keyBox(),keys);
  await shot('restore');
  await page.keyboard.press('Backspace');
  assert.equal(await at('.flaps').textContent(),'');
  await page.keyboard.type('they');
  assert.equal(await at('.gapMark.solved').textContent(),'They');
  await at('#activities button').first().waitFor();
  assert.equal(await at('.gapContext').innerText(),'У Тома и Лизы есть собака.');
  assert.equal(await at('#feedback').innerText(),'');
  await shot('choice');
  assert.equal(await at('#action').textContent(),'Выбери пропущенное слово');
  await at('#activities').getByText('their',{exact:true}).tap();
  assert.equal(await at('.gapMark.solved').textContent(),'their');
  await at('.flap.current').waitFor();
  assert.equal(await at('.flap').count(),1);
  assert.equal(await at('#feedback').textContent(),'');
  assert.deepEqual(await page.evaluate(()=>[decks.pronouns.apples,decks.pronouns.dog]),[false,true]);
  assert(await at('#keyI').isEnabled());
  await page.keyboard.press('i');
  await at('#activities').getByText('we',{exact:true}).tap();
  await at('.flap.current').waitFor();
  assert.equal(await at('.flap').count(),5);
  await shot('their');
  await page.evaluate(()=>{
    topic=topics.findIndex(t=>t.items.some(c=>c[1]==='where is the puck'));
    start(4,false,true);queue[0]=topics[topic].items.find(c=>c[1]==='where is the puck');ask();
  });
  assert.equal(await at('.gapContext').count(),0);
  await page.keyboard.type('where ');
  assert.equal(await at('.spaceSlot.filled').count(),1);
  await shot('phrase');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(browser.browserType().name(),width,height,large?'large reduced':'normal','OK');
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{await Promise.all([768,1024].flatMap(width=>[false,true].map(large=>check(browser,width,1792-width,large))))}
    finally{await browser.close()}
  }
})();
