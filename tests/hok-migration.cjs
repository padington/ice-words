'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const {hokFlow}=require('../hockey/match/hok-flow.js');
const HokLines=require('../hockey/match/hok-lines.js');
const {cupScore,friendlyPrior}=require('../championship/cup/cup.js');
const context={hokFlow,HokLines,cupScore,friendlyPrior,Activities:{restoreWordStart(){}}};
for(const file of ['hok-deck','hok-match'])vm.runInNewContext(fs.readFileSync(require.resolve(`../hockey/match/${file}.js`),'utf8'),context);
const {migrateCupGame,validHokMatch}=context;
const flow=hokFlow(5);
const cards=Array.from({length:15},()=>['Лягушка','frog','',{kind:0}]);

test('5×5: old score and completed answers survive every five-card checkpoint, without replaying goals',()=>{
  for(let period=1;period<=3;period++)for(let done=0;done<=5;done++)for(let mask=0;mask<32;mask++){
    const past=[[],[1,2,4]].slice(0,period-1);
    const faults=[0,1,2,3,4].filter(i=>i<done&&(mask&(1<<i)));
    const saved={past,done,faults,typed:done===5?'':'fr'};
    const before=structuredClone(saved);
    const game=structuredClone(migrateCupGame(saved,123,cards));
    const {home,away}=cupScore(done,new Set(faults));
    assert.deepEqual(saved,before);
    assert.equal(game.state.period,period);
    assert.equal(game.state.done,done);
    assert.deepEqual(game.state.score,{home:home+Number(period>1),away:away+Number(period>2)});
    assert.equal(game.draft.typed,saved.typed);
    assert.equal(game.answers.length,5*(period-1)+done);
    assert.equal(game.answers.filter(a=>a.wrong).length,faults.length+(period===3?3:0));
    assert.ok(validHokMatch(game,flow,5,cards));
    assert.equal(Object.keys(HokLines.expand(game.state.ice).players).length,12);
    if(done<5){
      const result=flow.complete(game.state,{period,index:done,wrong:false,hint:false,corrected:true});
      assert.equal(result.next.done,done+1);
      assert.equal(flow.complete(result.next,{period,index:done,wrong:false,hint:false}),null);
    }
  }
});

test('5×5: unfinished assisted answer is not charged twice; tile prefix and hint survive',()=>{
  const plan=cards.slice();plan[6]=['Моя клюшка','my stick','',{kind:4}];
  const saved={past:[[]],done:1,faults:[1],typed:'my ',draft:{hint:true,wrong:false}};
  const game=structuredClone(migrateCupGame(saved,1,plan));
  assert.deepEqual(game.state.score,{home:1,away:0});
  assert.deepEqual(game.draft,{typed:'my ',high:3,hint:true,wrong:0,left:5000});
  assert.equal(game.answers.length,6);
  assert.ok(validHokMatch(game,flow,5,plan));
  assert.equal(migrateCupGame({...saved,typed:'no '},1,plan).draft.typed,'');
});
