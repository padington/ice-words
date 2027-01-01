'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {openExercise}=require('../training/exercises/exercise.js');
const {coachFlow}=require('../championship/cup/cup-flow.js');

// At 1:0 the fifth task is a save in both modes. In the continuous match,
// two previous mistakes have put a shot on goal. Hold the animation open.
const periods=[
  {file:'championship/cup/cup',play:'playCupPeriod',faults:[]},
  {file:'championship/career/coach-period',play:'playCoachPeriod',faults:[2,3]}
];
const typing=['Лёд','ice','',{kind:0,taskId:'ice'}];
const choice=['Лёд','ice','',{kind:1,taskId:'gap',options:['ice','car']}];
const tiles=['Красная машина','red car','',{kind:4,taskId:'car',options:['car','red']}];
function open({file,play,faults},card=typing,saved={started:true,done:4,faults},size=5){
  const writes=[],plays=[],delays=[],nodes={};
  const $=id=>id==='question'?null:nodes[id]??={style:{},children:[],classList:{add(){}},
    getAttribute(){},setAttribute(){},replaceChildren(){},getBoundingClientRect(){}};
  function playOnIce(kind){
    assert.equal(writes.at(-1)?.snapshot.done,saved.done+1,'commit the card before animation');
    plays.push(kind);
  }
  let exercise;
  // No arena input handler: typed stays empty and only the adapter can mark faults.
  const ctx={module:{},$,document:{querySelector:$},coachFlow,performance:{now:()=>0},
    cup:null,queue:null,typed:'',misses:null,current:0,step:0,mode:0,total:0,busy:false,storageProblem:'',
    actors:null,attack:null,defense:null,defenseSeed:0,order:null,rush:null,rivalKit:null,
    Collection:{items:{kits:[]}},Attack:{rink(){}},passes:{},oldOrders:{},
    resetArena(){},showClub(){},clearDefense(){},
    ask(restore,draft=restore?.draft){
      if(ctx.mode===5)ctx.defense={};
      exercise=openExercise(ctx.queue[ctx.current],{typed:restore?.typed,...draft});
    },
    finishDefense(conceded){playOnIce(conceded?'goal':'save')},
    coachIce(){return {play(frames,end){playOnIce(frames[0].kind);end()}}},
    flight:240,draw(){},launchPuck(){},rinkMove(){},visuals:{motionMs:()=>0},
    move(ms){delays.push(ms)}
  };
  vm.runInNewContext(fs.readFileSync(require.resolve(`../${file}.js`),'utf8'),ctx);
  const cards=Array.from({length:size},(_,i)=>i===saved.done?card:['','other','',{taskId:i}]);
  ctx[play]({cards,period:1,saved,onBreak(){},
    checkpoint(snapshot,score,answer){writes.push(structuredClone({snapshot,score,answer}))}});
  return {cup:ctx.cup,exercise,writes,plays,delays};
}

for(const period of periods){
  test(`${period.play}: typing, choice and tiles make the same clean save without #question`,()=>{
    for(const [card,action,steps] of [[typing,'key','ice'],[choice,'pick',['ice']],[tiles,'pick',['red','car']]]){
      const {cup,exercise,writes,plays}=open(period,card);
      let change;
      for(const value of steps)change=exercise.input(action,value);
      cup.advance(change.result);
      assert.deepEqual(plays,['save']);
      assert.equal(writes.length,1);
      assert.deepEqual(writes[0].score,{home:1,away:0});
      assert.deepEqual(writes[0].snapshot.faults,period.faults);
      assert.deepEqual(writes[0].answer,{index:4,taskId:card[3].taskId,wrong:false,hint:false,asReading:false});
    }
  });

  test(`${period.play}: read controls the pause, not credit for listening`,()=>{
    // The sixth card also takes the non-defense path in playCupPeriod.
    const audio=['','ice','',{kind:2,taskId:'ear',asReading:true,options:['ice','car']}];
    for(const read of [false,true]){
      const {cup,exercise,writes,delays}=open(period,audio,{started:true,done:5,faults:[]},7);
      cup.advance(exercise.input('pick','ice').result,{read});
      assert.equal(delays.length,1);
      assert.equal(delays[0]>=950,read);
      assert.deepEqual(writes[0].answer,{index:5,taskId:'ear',wrong:false,hint:false,asReading:true});
      assert.deepEqual(writes[0].snapshot.faults,[]);
    }
  });

  test(`${period.play}: a corrected answer alone concedes one goal, not a save`,()=>{
    const {cup,exercise,writes,plays}=open(period);
    for(const key of 'zzic')assert.equal(exercise.input('key',key).result,null);
    const {result}=exercise.input('key','e');
    cup.advance(result,{read:false});
    cup.advance(result,{read:false}); // duplicate during the play
    assert.deepEqual(plays,['goal']);
    assert.equal(writes.length,1);
    const {snapshot,score,answer}=writes[0];
    assert.deepEqual(score,{home:1,away:1});
    assert.deepEqual(answer,{index:4,taskId:'ice',wrong:true,hint:false,asReading:false});
    assert.equal(snapshot.done,5);
    assert.deepEqual(snapshot.faults,[...period.faults,4]);
    assert.equal(snapshot.typed,'');
    assert.deepEqual(snapshot.draft,{wrong:false,hint:false});
  });

  test(`${period.play}: a wrong key and a partial word are a draft, not an answer`,()=>{
    const {cup,exercise,writes,plays}=open(period);
    exercise.input('key','z');
    cup.save(4,exercise.snapshot(),exercise.progress());
    const partial=exercise.input('key','i');
    cup.save(4,exercise.snapshot(),exercise.progress());
    assert.equal(writes.length,2);
    const {snapshot,score,answer}=writes[1];
    assert.equal(snapshot.done,4);
    assert.equal(snapshot.typed,'i');
    assert.deepEqual(snapshot.draft,{wrong:true,hint:false});
    assert.deepEqual(snapshot.faults,[...period.faults,4]);
    assert.deepEqual(score,{home:1,away:0});
    assert.equal(answer,undefined);
    cup.advance(partial.result);
    cup.advance(exercise.snapshot());
    assert.equal(writes.length,2);
    assert.deepEqual(plays,[]);
    exercise.input('key','c');
    cup.advance(exercise.input('key','e').result);
    assert.deepEqual(plays,['goal']);
    assert.deepEqual(writes[2].score,{home:1,away:1});
    assert.equal(writes[2].answer.wrong,true);
  });

  test(`${period.play}: partial tiles, help and errors survive reload without a play`,()=>{
    const {cup,exercise,writes,plays}=open(period,tiles);
    for(const [action,value] of [['pick','car'],['hint'],['hint'],['pick','red']]){
      const change=exercise.input(action,value);
      assert.equal(change.result,null);
      cup.save(4,exercise.snapshot());
      const {snapshot,score,answer}=writes.at(-1);
      assert.equal(snapshot.done,4);
      assert.equal(snapshot.typed,change.typed);
      assert.deepEqual(snapshot.faults,[...period.faults,4]);
      assert.equal(answer,undefined);
      assert.deepEqual(score,{home:1,away:0});
    }
    assert.deepEqual(plays,[]);
    const {snapshot}=writes.at(-1);
    assert.equal(snapshot.typed,'red ');
    assert.deepEqual(snapshot.draft,{wrong:true,hint:true});
    const resumed=open(period,tiles,snapshot);
    const {result}=resumed.exercise.input('pick','car');
    assert.deepEqual(result,{wrong:1,hint:true,clean:false});
    resumed.cup.advance(result,{read:true});
    assert.deepEqual(resumed.plays,['goal']);
    assert.deepEqual(resumed.writes[0].answer,{index:4,taskId:'car',wrong:true,hint:true,asReading:false});
    assert.deepEqual(resumed.writes[0].snapshot.faults,[...period.faults,4]);
  });

  test(`${period.play}: a legacy fault without draft flags still counts once after resuming`,()=>{
    const faults=[...period.faults,4];
    const {cup,exercise,writes,plays}=open(period,typing,{done:4,faults,typed:'i'});
    exercise.input('key','c');
    cup.advance(exercise.input('key','e').result);
    assert.deepEqual(plays,['goal']);
    assert.deepEqual(writes[0].snapshot.faults,faults);
    assert.deepEqual(writes[0].score,{home:1,away:1});
  });

  test(`${period.play}: a draft for a different position cannot close or overwrite a card`,()=>{
    const {cup,exercise,writes,plays}=open(period);
    exercise.input('hint');
    for(const index of [3,5])cup.save(index,exercise.snapshot());
    assert.deepEqual(writes,[]);
    for(const key of 'ic')exercise.input('key',key);
    cup.advance(exercise.input('key','e').result);
    cup.save(4,exercise.snapshot());
    cup.save(5,exercise.snapshot());
    assert.equal(writes.length,1);
    assert.deepEqual(writes[0].answer,{index:4,taskId:'ice',wrong:false,hint:true,asReading:false});
    assert.deepEqual(plays,['goal']);
  });
}
