const test=require('node:test');
const assert=require('node:assert/strict');
const {openExercise}=require('../training/exercises/exercise.js');
const {hokFlow}=require('../hockey/match/hok-flow.js');

const formats=[
  {card:['Кот','cat'],action:'key',steps:['C','a','T']},
  {card:['Кот','cat','',{kind:1,options:['dog','cat','lion']}],action:'pick',steps:['Cat']},
  {card:['Мой кот','my cat','',{kind:4,options:['cat','my']}],action:'pick',steps:['my','cat']},
  {card:['','A green apple','',{kind:3}],solution:'🍏',action:'pick',steps:['🍏']},
  {card:['Pass to Max!','Max','',{kind:5}],action:'pick',steps:['Max']}
];

test('only completion emits a result; equivalent answers drive exactly the same play',()=>{
  const flow=hokFlow(),opening=flow.open(1,undefined,17);
  for(const wrong of [0,2])for(const hint of [false,true]){
    const turns=formats.map(({card,solution,action,steps})=>{
      const task=openExercise(card,{},solution);
      assert.equal(task.input(action==='key'?'pick':'key','cat'),null);
      for(let i=0;i<wrong;i++)assert.equal(task.input(action,'x').result,null);
      if(hint)for(let i=0;i<2;i++)assert.equal(task.input('hint').result,null);
      for(const step of steps.slice(0,-1)){
        const event=task.input(action,step);
        assert.equal(event.status,'progress');assert.equal(event.result,null);
        assert.ok(task.progress()>0&&task.progress()<1);
      }
      const {result}=task.input(action,steps.at(-1));
      assert.deepEqual(result,{wrong,hint,clean:!wrong&&!hint});
      assert.equal(task.progress(),1);
      for(const kind of [action,'hint','erase'])assert.equal(task.input(kind,steps.at(-1)),null);
      const event={index:0,period:1,wrong:!!result.wrong,hint:result.hint,corrected:true};
      const turn=flow.complete(opening,event);assert.equal(turn.next.done,1);
      assert.equal(flow.complete(turn.next,event),null);
      return turn;
    });
    for(const turn of turns)assert.deepEqual(turn,turns[0]);
    assert.equal(opening.done,0);
  }
});

test('resume a keyboard draft: repeating a deleted letter is not new progress',()=>{
  const {card}=formats[0], first=openExercise(card);
  first.input('key','c');first.input('key','a');first.input('key','z');first.input('hint');
  assert.equal(first.input('erase').typed,'c');
  const saved=Object.freeze(first.snapshot());
  assert.deepEqual(saved,{typed:'c',high:2,wrong:1,hint:true});
  const restored=openExercise(card,saved);
  restored.input('key','a');assert.equal(restored.snapshot().high,2);
  restored.input('key','z');
  assert.deepEqual(restored.input('key','T').result,{wrong:2,hint:true,clean:false});
  assert.deepEqual(first.snapshot(),saved);
});

test('assemble repeated words in order; restore only complete tiles, preserving case and space',()=>{
  const card=['','The sky is the limit','',{kind:4}];
  let task=openExercise(card);
  assert.equal(task.input('pick','sky').status,'wrong');
  assert.equal(task.input('pick','the').typed,'The ');
  assert.equal(task.input('erase'),null);
  for(const word of ['sky','is','the']){
    task=openExercise(card,task.snapshot());
    assert.equal(task.input('pick',word).result,null);
  }
  assert.deepEqual(task.snapshot(),{typed:'The sky is the ',high:15,wrong:1,hint:false});
  assert.deepEqual(task.input('pick','limit').result,{wrong:1,hint:false,clean:false});
});
