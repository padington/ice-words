'use strict';
const assert = require('node:assert/strict');

// Read the current deal, including a partial answer retained after a steal.
// Only real key presses and taps change the game. Pages need hasTouch: true.
async function controls(page) {
  const [card,typed] = await page.evaluate(()=>{
    const {cards,answers,draft} = JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1'));
    return [cards[answers.length],draft.typed];
  });
  const [,target,,meta] = card, kind = meta?.kind ?? 0;
  const rest = target.slice(typed.length);
  assert.ok(rest && target.startsWith(typed),'expected an unfinished card');
  const key = value=>()=>page.keyboard.press(value);
  if (kind===1) {
    assert.equal(typed,'','choice has no partial answer');
    const right = meta.options.indexOf(target);
    const other = meta.options.findIndex(v=>v.toLowerCase()!==target.toLowerCase());
    assert.ok(right>=0 && other>=0,'missing choice');
    return {kind,expected:'',steps:[key(String(right+1))],
      miss:()=>page.locator('#activities button').nth(other).tap()};
  }
  if (kind===4) {
    assert.ok(!typed || typed.endsWith(' '),'incomplete word in phrase draft');
    const words = rest.split(' ');
    const other = words.find(v=>v.toLowerCase()!==words[0].toLowerCase());
    // Resolve at tap time: repeated words have separate, individually disabled tiles.
    // The 350 ms wrong marker changes the accessible name, not the tile text.
    const tile = name=>()=>page.locator('#activities .tile:enabled').filter({hasText:new RegExp('^'+name+'$')}).first().tap();
    return {kind,expected:target.slice(0,-words.at(-1).length),steps:words.map(tile),miss:other && tile(other)};
  }
  assert.equal(kind,0,'unknown pilot card');
  return {kind,expected:target.slice(0,-1),steps:[...rest].map(key),miss:key(rest[0]==='x'?'z':'x')};
}

async function input(page,action,ms) {
  assert.ok(action,'no different tile left for a wrong attempt');
  await action();
  if (ms!==undefined) await page.clock.runFor(ms);
}

async function miss(page,{ms}={}) {
  await input(page,(await controls(page)).miss,ms);
}

// Stop before the committing event. finish() itself never advances the clock:
// motion tests can sample the exact release frame or align it to the next RAF.
async function prefix(page,{wrong=false,ms}={}) {
  const {kind,expected,steps,miss} = await controls(page);
  if (wrong) await input(page,miss,ms);
  const finish = steps.pop();
  for (const step of steps) await input(page,step,ms);
  return {kind,expected,finish};
}

async function answer(page,options={}) {
  const {finish} = await prefix(page,options);
  await input(page,finish,options.ms);
}

module.exports = {answer,prefix,miss};
