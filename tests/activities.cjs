const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const fs=require('node:fs');
function game(){
  const g={performance:{now:()=>0},decks:{},demo:false,shuffle:a=>a,
    modes:[[0,0,2],[0,0,3],[0,0,4],[0,0,4],[0,0,1],[0,0,1]],
    deal:n=>g.topics[g.topic].items.slice(0,n)};
  g.window=g;
  for(const file of ['training/vocabulary/topics.js','hockey/modes/passes.js','training/exercises/tasks.js','training/exercises/game.js','hockey/scoring/scoring.js'])
    runInNewContext(fs.readFileSync(require.resolve('../'+file),'utf8'),g);
  g.topic=g.topics.length-1;return g;
}
test('mixed cards follow the actual pass route and survive saving without SVG in the ledger',()=>{
  const g=game();
  for(const [mode,size] of [3,4,5,7,4,5].entries()){
    g.mode=mode;
    for(let j=0;j<15;j++){
      const cards=g.Activities.dealSeries(size);
      assert.equal(cards.length,size);assert(!JSON.stringify(cards).includes('<svg'));
      if(mode===3)assert.equal(new Set(cards.map(t=>t[3]?.kind)).size,7);
      cards.forEach(([,answer,,m],i)=>{
        if(m?.kind===5){assert(mode<4&&i<size-1);assert.equal(m.names[g.passes.carriers[size][i+1]],answer)}
        if(m?.kind===3){
          const c=g.IceLessons.rounds[m.lesson][3];
          assert(c[4].includes(c[2]));assert.equal(c[5],answer+'.');
          assert.deepEqual([...m.order].sort(),Array.from(c[4].keys()));
        }
      });
    }
  }
});
test('topic tasks stay in the selected deck',()=>{
  const g=game();
  for(g.topic=0;g.topic<g.topics.length-1;g.topic++){
    const cards=g.Activities.dealSeries(7);
    cards.forEach((t,i)=>{assert.equal(t[1],g.topics[g.topic].items[i][1]);if(t[3]?.kind===1)assert(t[3].options.includes(t[1]))});
  }
});
test('bullits deal exactly 2–4 exercises without a pass to a teammate',()=>{
  const g=game();g.mode=4;
  for(const size of [2,3,4])for(let n=0;n<16;n++){
    const cards=g.Activities.dealSeries(size);
    assert.equal(cards.length,size);
    assert.ok(cards.every(card=>card[3]?.kind!==5));
  }
});
test('slow choices and repeated hints do not affect the next typing bonus',()=>{
  const g=game();let clock=0;g.performance.now=()=>clock;
  const s=g.Scoring.create();s.begin('two',true);s.hint();s.hint();clock=60000;s.key(true);s.finish();
  assert.equal(s.summary().speed,0);assert.equal(s.summary().total,12);
  const resumed=g.Scoring.create(s.snapshot());resumed.begin('cat');clock+=700;resumed.key(true);resumed.finish();
  assert.equal(resumed.summary().activeMs,700);assert.equal(resumed.summary().timeBonus,2);
});
test('number shortcuts use the displayed order and respect disabled choices, demo, busy and repeat',()=>{
  const g=game(),clicks=[];g.busy=false;
  const rail={dataset:{kind:'1'}};
  const options=[0,1,2].map(i=>({click:()=>clicks.push(i)}));
  g.$=id=>id==='rail'?rail:{children:options};
  const press=(key,extra={})=>g.Activities.chooseByKey({key,preventDefault(){},...extra});
  press('2');press('0');press('4');press('1',{repeat:true});press('1',{shiftKey:true});
  g.busy=true;press('3');g.busy=false;
  g.demo=true;press('3');g.demo=false;
  rail.dataset.kind='3';options[2].disabled=true;press('3');
  options[2].disabled=false;press('3');
  rail.dataset.kind='4';press('2');
  assert.deepEqual(clicks,[1,2]);
});
test('pronouns: one contextual gap, alternating typing and choice, no answer in the hint',()=>{
  const g=game();g.topic=0;
  const cards=g.Activities.dealSeries(18);
  assert.equal(cards.length,18);
  for(const [i,[prompt,key,hint,m]] of cards.entries()){
    assert.match(prompt,/^[^\n]+\n[^\n]*___[^\n]+$/);
    assert.equal(prompt.split('___').length,2);
    assert.match(key,/^[a-z]+$/i);assert.doesNotMatch(hint,/[a-z]/i);
    assert.equal(m.kind,i%2);assert(m.pronoun);
    if(m.kind){
      assert.equal(new Set(m.options).size,3);assert(m.options.includes(key));
      const owner=/^(my|your|his|her|our|their)$/;
      assert(m.options.every(o=>owner.test(o)===owner.test(key)));
    }else assert.equal(m.options,undefined);
  }
  const old=g.Activities.restorePronoun(['Две шайбы','they','use they']);
  assert.match(old[0],/___/);assert.equal(old[1],'they');assert.equal(old[3].kind,0);
  const phrase=['Мой шлем','my helmet'];assert.equal(g.Activities.restorePronoun(phrase),phrase);
});
test('every pronoun has an English check; assistance restores the scaffold; demos do not teach',()=>{
  const g=game();g.topic=0;
  const first=g.Activities.dealSeries(18);
  assert.equal(new Set(first.map(c=>c[3].lessonId)).size,18);
  for(const [prompt,,hint,m] of first){
    assert(prompt.split('\n')[0].includes(m.focus));assert(hint);
    g.Activities.recordPractice(m,true);
  }
  const checks=g.Activities.dealSeries(18);
  checks.forEach(([prompt,key,hint,m],i)=>{
    assert.match(prompt,/^[A-Za-z ,.!?]+\n[A-Za-z ]*___[A-Za-z .]+$/);
    assert.equal(key,first[i][1]);assert.equal(m.kind,i%2);
    assert(m.review&&!m.focus);assert.doesNotMatch(hint,/[A-Za-z]/);
  });
  g.demo=true;g.Activities.recordPractice(checks[0][3],false);g.demo=false;
  assert(g.Activities.dealSeries(1)[0][3].review);
  g.Activities.recordPractice(checks[0][3],false);
  assert.equal(g.Activities.dealSeries(1)[0][0],first[0][0]);
});
test('assembly distinguishes sentences, questions and phrases across the decks and course',()=>{
  const g=game(),goal=g.Activities.orderGoal;
  for(const [i,round] of g.IceLessons.rounds.entries()){
    const [prompt,,answer]=round[4];
    assert.equal(goal([prompt,answer,null,{kind:4,lesson:i}]),'sentence');
  }
  const counts={sentence:0,question:0,phrase:0};
  for(const t of g.topics.slice(0,-1))for(const [p,a] of t.items){
    if(a.includes(' '))counts[goal([p,a,null,{kind:4}])]++;
  }
  assert.deepEqual(counts,{sentence:33,question:3,phrase:30});
  const pack=require('../tools/course.cjs').compile(require('../courses/academy-stars-2.json'));
  const cards=pack.sections.flatMap(s=>s.items).filter(c=>c[3].kind===4);
  assert.equal(cards.filter(c=>goal(c)==='sentence').length,21);
  assert.equal(cards.filter(c=>goal(c)==='phrase').length,22);
});
test('one delayed vocabulary review, not in a demo, short attack, same theme or unfinished second hand',()=>{
  const g=game(),a=g.Activities,cat=g.topics[6].items[0];
  let list=a.updateReview(undefined,cat,true,0);
  list=a.updateReview(list,cat,true,0);
  assert.equal(list.length,1);
  const deal=(count,size=5,matches={})=>a.dealSeries(size,null,{count,list,matches});
  const reviews=hand=>hand.filter(c=>c[3]?.revisit);
  g.topic=7;
  assert.equal(reviews(deal(1)).length,0);
  for(const size of [2,3,4,5,6,7,8]){
    const hand=deal(2,size),expected=size>=4?1:0;
    assert.equal(hand.length,size);
    assert.equal(reviews(hand).length,expected);
    assert.deepEqual(Array.from(hand.filter(c=>!c[3]?.revisit),c=>c[1]),
      Array.from(g.topics[7].items.slice(0,size-expected),c=>c[1]));
  }
  g.topic=6;assert.equal(reviews(deal(2)).length,0);
  g.topic=8;g.demo=true;assert.equal(reviews(deal(2)).length,0);
  g.demo=false;const queue=deal(2);
  assert.equal(queue.length,5);assert.equal(reviews(queue).length,1);
  assert.equal(queue[1][1],'cat');assert.equal(new Set(queue[1][3].options).size,3);
  assert.equal(reviews(deal(2,5,{other:{queue}})).length,0);
  list=a.updateReview(list,queue[1],true,2);
  assert.equal(reviews(deal(3)).length,0);
  assert.equal(reviews(deal(4)).length,1);
  assert.equal(a.updateReview(list,queue[1],false,4),undefined);
});

test('practice evidence requires an exact vocabulary prompt, ignores phrases and follows the latest answer',()=>{
  const g=game(),track=g.Activities.practicedWords,cat=g.topics[6].items[0],dog=g.topics[6].items[1];
  let words=track(undefined,cat,false);
  words=track(words,dog,false);words=track(words,cat,false);
  assert.deepEqual([...words],['cat','dog']);
  assert.equal(track(words,['Other prompt','cat'],true),words);
  assert.equal(track(words,['A phrase','my cat'],false),words);
  assert.deepEqual([...track(words,cat,true)],['dog']);
});
