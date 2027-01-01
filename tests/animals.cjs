const test=require('node:test');
const assert=require('node:assert/strict');
const animals=require('../training/lessons/animals.js');
const first=require('../training/lessons/first-topic.js');

test('animals: spell from memory, not from the board, hint or another word in the question',()=>{
  const ids=new Set();
  assert.deepEqual(animals.themes.map(t=>t.lessons.length),[4,4,3,4,3,0]);
  for(const [unit,theme] of animals.themes.entries()){
    const deck=animals.deck(unit);
    for(const [k,lesson] of theme.lessons.entries()){
      const batch=deck.slice(k*5,k*5+5);
      assert.equal(batch.length,5);
      for(const [i,[prompt,answer,hint,meta]] of batch.entries()){
        assert.equal(meta.taskId,`junior:${unit}:${k}:${i}`);ids.add(meta.taskId);
        assert.ok(hint&&prompt&&answer);
        const solution=new RegExp(`\\b${answer}\\b`,'i');
        assert.doesNotMatch(hint,/ответ:|набери:/i,meta.taskId);
        assert.doesNotMatch(hint,solution,meta.taskId);
        if(!meta.kind)assert.doesNotMatch(prompt,solution,meta.taskId);
        if(meta.kind===4)assert.equal(meta.options.join(' '),answer);
        if(meta.kind===1)assert.equal(meta.options.filter(x=>x===answer).length,1);
      }
      if(!theme.vocabulary)continue;
      const cards=animals.vocabularyCards(batch,options=>options.reverse());
      assert.deepEqual(cards.map(c=>c[3].kind),[0,1,0,1,0]);
      for(const [prompt,answer,,meta] of cards){
        assert.ok(lesson.tip.includes(`${answer} — ${prompt}`));
        assert.doesNotMatch(prompt,/[a-z]/i);
        if(meta.kind)assert.ok(meta.options.includes(answer)&&new Set(meta.options).size===3);
      }
    }
  }
  assert.equal(ids.size,90); // includes 20 slots for the old first topic
});

test('animals: help is specific to the task in training, review and the two cup versions',()=>{
  for(const [unit,slot,answer,clue] of [[1,7,'elephant',/ph/],[1,9,'zebra',/алфавита/],
    [2,1,'are',/несколько/],[3,18,'two',/не слышно/],[4,13,'three',/гласная/]]){
    const card=animals.deck(unit)[slot];
    assert.equal(card[1],answer);assert.match(card[2],clue);
    const old=[['старый пример',answer,'Ответ: '+answer,card[3]]];
    animals.refresh(old);assert.deepEqual(old,[card]);
  }
  for(const source of [null,first.cards]){
    const cup=animals.deck(5,source);
    assert.equal(new Set(cup.map(c=>c[3].taskId)).size,21);
    assert.equal(cup[0][3].taskId,source?'welcome-l1-5':'junior:0:0:1');
    for(const [,,hint] of cup)assert.doesNotMatch(hint,/ответ:/i);
  }
  const unknown=[['old','different','kept',{taskId:'junior:1:1:2'}],['day','Monday','kept',{taskId:'week-1-1-1'}]];
  const before=structuredClone(unknown);animals.refresh(unknown);assert.deepEqual(unknown,before);
});
