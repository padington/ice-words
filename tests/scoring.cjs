// Run with node --test tests/scoring.cjs; no packages required.
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const source = readFileSync(require.resolve('../scoring.js'), 'utf8');
function run(text,interval=500,{error=false,hint=false}={}) {
  let now=0;
  const window={};
  runInNewContext(source,{window,performance:{now:()=>now}});
  const scorer=window.Scoring.create();
  scorer.begin(text);
  if(error)scorer.key(false);
  if(hint)scorer.hint();
  for(const char of text){now+=interval;scorer.key(true)}
  const result=scorer.finish();
  now+=5000; // time for goal animation must not count
  const s=scorer.summary();
  assert.equal(s.total,s.base+s.difficulty+s.accuracy+s.autonomy+s.speed+s.timeBonus);
  assert.equal(s.total,result.points+s.timeBonus);
  assert.ok(result.power>=0 && result.power<=1);
  return {...s,...result};
}
test('accuracy and help bonuses are independent',()=>{
  assert.equal(run('cat',500,{error:true}).accuracy,0);
  assert.equal(run('cat',500,{hint:true}).autonomy,0);
  assert.equal(run('cat').accuracy,5);
  assert.equal(run('cat').autonomy,5);
});
test('longer answers and phrases receive difficulty points',()=>{
  assert.equal(run('I').difficulty,0);
  assert.equal(run('my cat').difficulty,13);
});
test('a quicker shot is stronger; slow answers still count',()=>{
  const fast=run('helmet',280), slow=run('helmet',3200);
  assert.ok(fast.power>slow.power && fast.speed>slow.speed);
  assert.equal(fast.timeBonus,2);assert.equal(slow.timeBonus,0);
  assert.equal(slow.base,10);
  assert.equal(run('cat',30000).activeMs,12000);
});

test('restores score, mistakes and help without counting time outside the game',()=>{
  let now=0;
  const window={};
  runInNewContext(source,{window,performance:{now:()=>now}});
  const s=window.Scoring.create();
  s.begin('I');now=500;s.key(true);s.finish();
  s.begin('cat');now=900;s.key(false);s.hint();now=1000;s.key(true);
  const checkpoint=JSON.parse(JSON.stringify(s.snapshot()));
  now+=86400000;
  const resumed=window.Scoring.create(checkpoint);
  now+=200;resumed.key(true);now+=300;resumed.key(true);resumed.finish();
  const stats=resumed.summary();
  assert.equal(stats.activeMs,1500);assert.equal(stats.clean,1);
  assert.equal(stats.independent,1);assert.equal(stats.answers,2);
});
test('club visit excludes only the time overlapping the current prompt',()=>{
  let now=0;
  const window={};
  runInNewContext(source,{window,performance:{now:()=>now}});
  const score=window.Scoring.create();
  score.begin('it'); now=500; score.key(true);
  now=11000; score.excludeBreak(1000,now); now+=500; score.key(true);score.finish();
  assert.equal(score.summary().activeMs,1500);
  now=13000; score.begin('I'); now=18000; score.excludeBreak(12000,now);
  now+=500; score.key(true);score.finish();
  assert.equal(score.summary().activeMs,2000);
});
