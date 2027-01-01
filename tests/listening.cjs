const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const first=require('../training/lessons/first-topic.js');
const animals=require('../training/lessons/animals.js');
const read=file=>readFileSync(require.resolve('../'+file),'utf8');

function arena(){
  const g={document:{querySelector:()=>({})},$:()=>({}),club:{matches:{}},decks:{},
    mode:5,demo:false,shuffle:a=>a.reverse(),first,animals};
  g.window=g;
  for(const src of ['training/vocabulary/topics.js','training/exercises/tasks.js','training/lessons/lesson.js','training/lessons/first-topic.js',
    'training/lessons/animals.js','training/lessons/week.js','training/listening/free-listening.js','training/listening/listening.js',
    'training/exercises/game.js','tools/season-engine.js','championship/career/career.js'])runInNewContext(read(src),g);
  return g;
}
const id=c=>c[3]?.taskId;
const audio=c=>!!c[3]?.spoken;
function check([prompt,key,hint,m]){
  assert.equal(m.kind,2);assert.equal(m.skill,'listen');
  assert.match(m.spoken,/^[A-Z][a-zA-Z ,.?!']+[.?!]$/);
  assert.ok(prompt.endsWith('?')&&hint&&key,m.taskId);
  assert.equal(m.options.length,3);assert.equal(new Set(m.options).size,3);
  assert.ok(m.options.includes(key));
  assert.doesNotMatch([prompt,hint,m.spoken,...m.options].join(' '),/[<>£]|\b(?:mum|favourite|colour|grey|timetable|football|flat|shop|jumper|lorry|motorbike|pavement|autumn|holiday|film|ill|pounds)\b/i,m.taskId);
}

test('coach: six listens per theme in real hands; all 177 originals, typing and one spaced repeat remain',()=>{
  const g=arena(),career=g.firstCareer();
  const sizes=[[8,8,8,8],[6,7,7,6],[7,7,7],[7,6,6,7],[7,7,7],[],[6,6,6],[6,6,6],[6,5,5,5,5],[6,5,5,5,5]];
  const original=new Set(),added=new Set(),heard=new Set();
  const history={};
  for(const [unit,lessons] of sizes.entries()){
    if(!lessons.length)continue;
    const speech=new Set();
    for(const [step,size] of lessons.entries()){
      g.club.junior={unit,step,program:'animals',history};
      const hand=Array.from(career.cards());
      assert.equal(hand.length,size,unit+':'+step);
      const base=hand.filter(c=>!id(c).startsWith('ear:'));
      let source;
      if(!unit){
        source=first.sections[step].base.map(k=>first.cards[k]);
        if(step===1){
          const extra=id(base.at(-1));
          assert.ok(first.sections[0].base.includes(extra)&&!audio(first.cards[extra]));
          source.push(first.cards[extra]);
        }
      }else if(unit<5){
        source=animals.deck(unit).slice(5*step,5*step+5);
        if(unit===1)source=animals.vocabularyCards(source,a=>a);
      }else source=g.WeekPlan[unit-6].lessons[step].cards;
      const identity=c=>[id(c),...c.slice(0,3),c[3].kind,c[3].spoken];
      assert.deepEqual(base.map(identity),Array.from(source,identity));
      assert.ok(hand.some(c=>!c[3].kind)||unit===0&&step<2);
      for(const [i,c] of hand.entries()){
        history[id(c)]={due:0,level:0};
        if(id(c).startsWith('ear:')){
          check(c);added.add(id(c));
        }else original.add(id(c));
        if(audio(c)){
          assert.ok(i>0&&!audio(hand[i-1]),id(c));
          speech.add(c[3].spoken);heard.add(id(c));
        }
      }
    }
    assert.equal(speech.size,6,'unit '+unit);
  }
  assert.deepEqual([original.size,added.size,heard.size],[177,36,54]);
  assert.ok([...added].every(k=>!Object.hasOwn(first.cards,k)));
});

test('legacy vocabulary: six listens are interleaved only on fresh training draws',()=>{
  const g=arena(),career=g.firstCareer(),heard=new Set();
  for(const [step,size] of [6,7,6,7].entries()){
    g.club.junior={unit:0,step};
    g.club.matches={'junior:0:0':{}};
    const hand=Array.from(career.cards());
    assert.equal(hand.length,size);
    assert.deepEqual(hand.filter(c=>!audio(c)).map(id),animals.deck(0).slice(5*step,5*step+5).map(id));
    for(const c of hand.filter(audio)){check(c);heard.add(c[3].spoken)}
  }
  assert.equal(heard.size,6);
  g.club.junior={unit:0,step:7,review:[1,2,3,4,5]};
  assert.equal(career.cards().some(audio),false);
});

test('all 15 free themes: 6 checks + recall hand; reserve slots without discarding a word or a review',()=>{
  const g=arena(),a=g.Activities,speech=new Set();
  for(g.topic=0;g.topic<15;g.topic++){
    const words=g.topics[g.topic].items,expected=[],seen=[];
    g.deal=n=>Array.from({length:n},()=>{
      const c=words[expected.length%words.length];expected.push(c[1]);return c;
    });
    const sounds=new Set();
    for(const [turn,size] of [5,4,3,4,7,8,5].entries()){
      const list=[{word:'cat',due:1}];
      const hand=Array.from(a.dealSeries(size,null,{count:2,list,matches:{}}));
      assert.equal(hand.length,size);assert.equal(hand.filter(audio).length,Number(turn<6));
      for(const [i,c] of hand.entries()){
        if(i%(g.topic===0?2:3)===0)assert.ok(!c[3]?.kind);
        if(c[3]?.revisit){assert.equal(i,1);assert.equal(c[1],'cat');continue}
        if(!audio(c)){seen.push(c[1]);continue}
        check(c);speech.add(c[3].spoken);sounds.add(c[3].spoken);
        assert.equal(a.updateReview(list,c,true,2),list);
        assert.equal(a.practicedWords(undefined,c,false),undefined);
        if(!g.topic)assert.equal(a.restorePronoun(c),c);
      }
      if(g.topic===7&&size>=4)assert.ok(hand[1][3]?.revisit);
      g.decks=JSON.parse(JSON.stringify(g.decks));
    }
    assert.equal(sounds.size,6);assert.deepEqual(seen,expected);
  }
  assert.equal(speech.size,90);
  g.topic=6;g.deal=n=>g.topics[6].items.slice(0,n);
  const before=JSON.stringify(g.decks.listening);
  g.demo=true;assert.equal(g.Activities.dealSeries(5).some(audio),false);
  g.demo=false;g.mode=7;assert.equal(g.Activities.dealSeries(5).some(audio),false);
  assert.equal(JSON.stringify(g.decks.listening),before);
});

test('short free hands alternate the only choice slot, including two-step mixed attacks',()=>{
  for(const [topic,size] of [[1,2],[0,3],[15,2]]){
    const g=arena(),heard=new Set();
    g.mode=0;g.topic=topic;g.deal=n=>g.topics[topic].items.slice(0,n);
    const attack={turns:Array.from({length:size},()=>({shot:false}))};
    for(let i=0;i<12;i++){
      const hand=g.Activities.dealSeries(size,attack);
      assert.equal(hand.length,size);assert.ok(!hand[0][3]?.kind);
      const m=hand[1][3];
      if(i%2===1){assert.equal(m.kind,1);continue}
      heard.add(m.spoken??g.IceLessons.rounds[m.lesson][3][5]);
    }
    assert.equal(heard.size,6);
  }
});

test('mix: all five picture prompts plus a sixth choice in six actual audio slots',()=>{
  const g=arena(),heard=[];
  g.topic=g.topics.length-1;g.deal=n=>g.topics[g.topic].items.slice(0,n);
  for(let i=0;i<7;i++){
    const hand=g.Activities.dealSeries(5);
    const c=hand[2],m=c[3];
    if(i===5)check(c);
    else{assert.equal(m.kind,3);assert.equal(m.lesson,i%6)}
    heard.push(m.spoken??g.IceLessons.rounds[m.lesson][3][5]);
    assert.equal(hand.length,5);
    assert.ok(!JSON.stringify(hand).includes('<svg'));
  }
  assert.equal(new Set(heard).size,6);assert.equal(heard[0],heard[6]);
});

test('public game: no separate speaking board, microphone, or old assets',()=>{
  const prod=['index.html','app/scenes/coach.js','championship/career/career.js','app/session/arena.js','training/listening/listening.js',
    'training/listening/free-listening.js','training/exercises/game.js','.github/scripts/stage.cjs'].map(read).join('\n');
  assert.doesNotMatch(prod,/coachSpeak|freeSpeak|saySheet|Скажи вслух|VoiceBoard|voice-board|training\/speaking|SpeechRecognition|MediaRecorder|getUserMedia/);
  for(const bank of ['free-listening','listening']){
    assert.ok(read('index.html').includes('training/listening/'+bank+'.js?v=dev'));
    assert.ok(read('.github/scripts/stage.cjs').includes('training/listening/'+bank+'.js'));
  }
});
