// Run with node --test tests/scoring.cjs; no packages required.
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const source = readFileSync(require.resolve('../hockey/scoring/scoring.js'), 'utf8');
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
  assert.equal(s.total,s.base+s.difficulty+s.accuracy+s.speed+s.timeBonus-s.hintCost);
  assert.equal(s.total,result.points+s.timeBonus);
  assert.equal(s.total,window.Scoring.breakdown(s).reduce((sum,[,n])=>sum+n,0));
  assert.ok(result.power>=0 && result.power<=1);
  return {...s,...result};
}
test('accuracy and help bonuses are independent',()=>{
  assert.equal(run('cat',500,{error:true}).accuracy,0);
  assert.equal(run('cat',500,{hint:true}).hinted,1);
  assert.equal(run('cat').accuracy,5);
  assert.equal(run('cat').hinted,0);
});
test('longer answers and phrases receive difficulty points',()=>{
  assert.equal(run('I').difficulty,0);
  assert.equal(run('my cat').difficulty,13);
});
test('a quicker shot is stronger; slow answers still count',()=>{
  const fast=run('helmet',280), slow=run('helmet',3200);
  assert.ok(fast.power>slow.power && fast.speed>slow.speed);
  assert.equal(fast.timeBonus,2);assert.equal(slow.timeBonus,0);
  assert.equal(slow.base,15);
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
test('hint halves exactly one card, including speed, difficulty and its share of the time bonus',()=>{
  for(const text of ['I','cat','red helmet'])for(const error of [false,true])for(const ms of [300,900,3500]){
    const full=run(text,ms,{error}), half=run(text,ms,{error,hint:true});
    assert.equal(half.points,Math.ceil(full.points/2));
    assert.equal(half.total,Math.ceil(full.total/2));
  }
});
test('repeated hints, including after reload, do not stack or affect later words',()=>{
  const window={};runInNewContext(source,{window,performance:{now:()=>0}});
  let s=window.Scoring.create();s.begin('cat');s.hint();s.hint();
  s=window.Scoring.create(s.snapshot());s.hint();
  const half=s.finish().points;s.begin('cat');const full=s.finish().points;
  assert.equal(half,Math.ceil(full/2));assert.equal(full,29);
  assert.equal(s.summary().total,half+full+3);assert.equal(s.summary().hinted,1);
});

test('exercise pace changes shot power but never the score, including multi-tap answers',()=>{
  function exercise(intervals){
    const window={};let now=0;
    runInNewContext(source,{window,performance:{now:()=>now}});
    const s=window.Scoring.create();s.begin('my red cat',true);
    for(const delay of intervals){now+=delay;s.key(true)}
    const result=s.finish();return {...result,total:s.summary().total};
  }
  for(const [fast,slow] of [[[800],[2800]],[[700,650,800],[9000,450,230]]]){
    const a=exercise(fast),b=exercise(slow);
    assert.ok(a.power>=.92&&b.power<.92);
    assert.equal(a.total,b.total);assert.equal(a.points,b.points);
  }
});

test('streak threshold accounts for the number of required characters',()=>{
  assert.ok(run('cat',350).power>=.92);
  assert.ok(run('cat',650).power<.92);
  assert.ok(run('goalkeeper',300).power>=.92);
  assert.ok(run('goalkeeper',1000).power<.92);
});
