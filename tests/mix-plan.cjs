'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const {readFileSync}=require('node:fs');
const read=file=>readFileSync(require.resolve('../'+file+'.js'),'utf8');
function load(files){
  const g={};g.window=g;
  for(const file of files)runInNewContext(read(file),g);
  return g;
}
function game(){
  const g=load(['training/vocabulary/topics','training/exercises/tasks','training/listening/free-listening','training/listening/listening','training/exercises/game']);
  g.topic=g.topics.length-1;g.demo=false;g.mode=0;g.decks={};
  const {draw}=require('../training/exercises/practice-deck.js');
  g.shuffle=a=>a.reverse();g.deal=n=>draw(g.topics[g.topic].items,true,g.decks,g.topic,n,g.shuffle);
  return g;
}
function unique(cards,size){
  assert.equal(cards.length,size);
  // A different option order or lesson index must not disguise the same question.
  const keys=cards.map(([prompt,answer,,m])=>JSON.stringify([prompt,answer,m?.kind??0]));
  assert.equal(new Set(keys).size,size,keys.join(' / '));
  assert.ok(!JSON.stringify(cards).includes('<svg'));
}

test('mix syllabus needs no rink, deck, clock or randomness and only proposes counter changes',()=>{
  const {Activities:{planMix}}=load(['training/vocabulary/topics','training/exercises/tasks','training/exercises/game']);
  const state=Object.freeze({mixSound:5,shortMix:false});
  for(let size=1;size<=8;size++)for(let sequence=0;sequence<30;sequence++){
    const plan=planMix(size,sequence,5,state);
    assert.deepEqual(plan,planMix(size,sequence,5,state));
    assert.equal(plan.slots.length,size);
    const sound=plan.slots.filter(s=>s.kind===3);
    assert.ok(sound.length<=1);
    assert.equal(plan.next.mixSound,sound.length?0:undefined);
    if(sound.length)assert.equal(sound[0].lesson,5);
    if(size===2)assert.equal(plan.next.shortMix,true);
  }
});

test('only the optional command changes between a pass, a shot and a non-passing series',()=>{
  const g=game();
  for(let size=2;size<=8;size++)for(let sequence=0;sequence<30;sequence++){
    function draw(mode,shot,carry=false){
      g.mode=mode;g.decks={lessonTurn:sequence,mixSound:sequence%6};
      const attack=mode===0?{paths:[[],[]],turns:Array.from({length:size},()=>({shot,carry,to:shot?null:1}))}:null;
      const cards=g.Activities.dealSeries(size,attack);
      unique(cards,size);
      return {cards,state:g.decks};
    }
    const pass=draw(0,false),shot=draw(0,true),solo=draw(4,false);
    assert.deepEqual(shot,solo);
    assert.deepEqual(shot,draw(0,false,true));
    assert.deepEqual(pass.state,shot.state);
    assert.ok(!shot.cards.some(c=>c[3]?.kind===5));
    if(size>=4)assert.equal(pass.cards.filter(c=>c[3]?.kind===5).length,1);
    pass.cards.forEach((card,i)=>{
      if(card[3]?.kind!==5)return assert.deepEqual(card,shot.cards[i]);
      assert.equal(card[3].names[1],card[1]);
      assert.equal(shot.cards[i][3].kind,2);
    });
  }
});

test('real attack tickets: no duplicate tasks on long routes, including a shot before a rebound',()=>{
  const g=game(),attack=require('../hockey/modes/attack.js'),sizes=new Set();let rebound=0;
  for(let i=0;i<500;i++){
    const a=attack.generate(-1,{version:2,force:i%9,seed:123456*i+7,previous:0,last:-1,finisher:0});
    const size=a.turns.length,cards=g.Activities.dealSeries(size,a);
    sizes.add(size);unique(cards,size);
    cards.forEach(([,answer,,m],j)=>{
      const turn=a.turns[j];
      if(m?.kind===5){assert.ok(!turn.shot);assert.equal(m.names[turn.to],answer)}
      if(size===7&&j===5&&turn.shot){
        rebound++;assert.equal(m.kind,2);assert.notEqual(m.lesson,cards[3][3].lesson);
      }
    });
  }
  assert.deepEqual(sizes,new Set([2,3,4,5,6,7,8]));assert.ok(rebound>0);
});

test('all debug drills keep their fixed prefix and leave the free audio cycle alone',()=>{
  const g=game(),{first,list}=require('../training/exercises/drills.js');
  g.decks={mixSound:5,shortMix:true};
  for(const [index,{steps}] of list.entries()){
    g.mode=first+index;
    const cards=g.Activities.dealSeries(steps.length);
    unique(cards,steps.length);
    assert.deepEqual(Array.from(cards,c=>c[3]?.kind??-1),[-1,2,3,1,4].slice(0,steps.length));
    assert.equal(g.decks.mixSound,5);assert.equal(g.decks.shortMix,true);
  }
});
