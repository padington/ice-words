const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const openClubStore=require('../club/core/club-store.js');

// Exercise the real wallet, score and review rules without a page or an arena.
const game={Audio:class {},performance:{now:()=>0}};
game.window=game;
for(const file of ['hockey/scoring/scoring.js','training/vocabulary/topics.js','training/exercises/tasks.js','training/exercises/game.js']){
  runInNewContext(readFileSync(require.resolve('../'+file),'utf8'),game);
}
const Equipment=require('../club/core/wardrobe.js');
const {Scoring,Activities,topics}=game;
const key='iceWords.club.v1';
const profile=fields=>({stars:70,mode:5,topic:6,records:{'5:6':1},best:{},matches:{},...fields});
function memory(initial={}){
  const data=new Map(Object.entries(initial));
  return {data,writes:0,getItem:k=>data.get(k)??null,
    setItem(k,value){this.writes++;data.set(k,value)}};
}
const open=(db,options={})=>openClubStore({storage:()=>db,equipment:Equipment,activities:Activities,
  modeCount:7,topicCount:topics.length,nextPractice:()=>7,...options});
function turn(fields={}){
  const scoring=Scoring.create();scoring.begin('cat');
  return {key:'5:6',mode:5,topic:6,queue:[['Кот','cat'],['Собака','dog']],
    current:0,typed:'ca',step:0,misses:new Set(),scoring,...fields};
}

test('legacy counters only seed an absent public club; opening never saves or creates a career',()=>{
  const db=memory({iceSeason2:'{"0:2":3}'});
  const first=open(db);
  assert.equal(first.saveKey,key);
  assert.deepEqual([first.club.mode,first.club.topic,first.playedGames(),first.starBalance()],[0,topics.length-1,3,0]);
  assert.equal(first.club.junior,undefined);
  assert.equal(first.revision,null);
  const raw=JSON.stringify(profile({matches:{'4:2':{score:{stats:{total:57,autonomy:4}}}},extra:{keep:true}}),null,2);
  db.data.set(key,raw);
  const restored=open(db);
  assert.equal(restored.revision,raw);
  assert.equal(restored.playedGames(),1);
  assert.equal(restored.starBalance(),127);
  assert.ok(Equipment.valid(restored.club.wallet));
  assert.equal(db.writes,0);
  assert.ok(restored.saveMatch(turn()).saved);
  const persisted=JSON.parse(db.getItem(key));
  assert.deepEqual(persisted.matches['4:2'],JSON.parse(raw).matches['4:2']);
  assert.deepEqual(persisted.extra,{keep:true});
  assert.equal(db.getItem('iceSeason2'),'{"0:2":3}');
});

test('bad JSON, damaged club, invalid wallet and denied storage cannot overwrite progress',()=>{
  for(const raw of ['{',JSON.stringify(profile({matches:null})),JSON.stringify(profile({wallet:{coins:0}}))]){
    const db=memory({[key]:raw}),store=open(db);
    assert.match(store.storageProblem,/недоступ/);
    assert.ok(Equipment.valid(store.club.wallet));
    assert.equal(store.saveMatch(turn()).saved,false);
    assert.equal(db.writes,0);
    assert.equal(db.getItem(key),raw);
  }
  const denied=open(null,{storage(){throw Error('blocked')}});
  assert.match(denied.storageProblem,/Сохранение недоступно/);
  assert.equal(denied.persist(denied.club),false);
});

test('draft, answered card and final each write once; review, bonus, record and deletion share the checkpoint',()=>{
  const db=memory({[key]:JSON.stringify(profile({best:{'5:6':100},practicedWords:['cat']}))});
  const store=open(db),round=turn({defenseSeed:0,attack:{ticket:{seed:2,version:2}},rush:[[0,1]]});
  round.misses.add(0);round.scoring.key(false);round.scoring.hint();
  assert.ok(store.saveMatch(round).saved);
  const draft=JSON.parse(store.revision).matches['5:6'];
  assert.deepEqual([draft.typed,draft.misses,draft.current,draft.step,draft.defenseSeed],['ca',[0],0,0,0]);
  assert.deepEqual(draft.attack,round.attack.ticket);assert.equal(draft.rush,undefined);
  assert.ok(draft.score.round.helped);assert.equal(draft.score.round.mistakes,1);
  assert.equal(store.club.wordReview,undefined);
  const one=round.scoring.finish();
  const answer={...round,step:1,next:true};
  assert.deepEqual(store.saveMatch(answer),{saved:true,completed:false});
  assert.equal(store.saveMatch(answer).saved,false);
  const partial=JSON.parse(db.getItem(key)),m=partial.matches['5:6'];
  assert.deepEqual([m.typed,m.current,m.step,m.score.round,m.score.stats.total],['',1,1,null,one.points]);
  assert.equal(store.starBalance(),70+one.points);
  assert.deepEqual(partial.wordReview,[{word:'cat',due:3}]);
  assert.equal(partial.practicedWords,undefined);
  assert.equal(db.writes,2);
  const resumed=open(db),scoring=Scoring.create(m.score);
  scoring.begin('dog');scoring.finish();
  const final={...answer,scoring,current:1,step:2};
  assert.deepEqual(resumed.saveMatch(final),{saved:true,completed:true});
  assert.equal(resumed.saveMatch(final).saved,false);
  const finished=JSON.parse(db.getItem(key));
  assert.equal(resumed.revision,db.getItem(key));
  assert.deepEqual([finished.matches,finished.topic,finished.records,finished.best,finished.practicedWords],
    [{},7,{'5:6':2},{'5:6':100},['dog']]);
  assert.equal(finished.stars,70+scoring.summary().total);
  assert.equal(open(db).starBalance(),finished.stars);assert.equal(db.writes,3);
});

test('restart banks the old hand once without a bonus, preserving other modes, legacy gear and expenses',()=>{
  const wallet={coins:17,owned:['sticks:0'],sticks:0,pucks:-1,spentStars:25};
  const matches={'5:6':{score:{stats:{total:32}}},'junior:0:0':{score:{stats:{total:15}}}};
  const db=memory({[key]:JSON.stringify(profile({wallet,matches}))}),store=open(db);
  const before=store.starBalance();assert.equal(before,92);
  assert.deepEqual(Object.keys(store.restart('5:6')),['junior:0:0']);assert.equal(db.writes,0);
  const rush=Object.assign([[0,1]],{markers:[2]});
  assert.ok(store.saveMatch(turn({rush})).saved);
  assert.ok(store.saveMatch(turn({rush})).saved);
  const saved=JSON.parse(db.getItem(key));
  assert.deepEqual(saved.matches['5:6'].markers,[2]);assert.deepEqual(saved.matches['5:6'].rush,[[0,1]]);
  assert.deepEqual([saved.stars,saved.wallet,saved.records,saved.best],[102,wallet,{'5:6':1},{}]);
  assert.equal(open(db).starBalance(),before);
});

test('a changed raw revision blocks even a stale purchase and stays blocked until reload',()=>{
  const db=memory({[key]:JSON.stringify(profile())});
  const a=open(db),b=open(db),raw=b.revision;
  assert.ok(a.saveMatch(turn()).saved);
  const wallet=Equipment.purchase(b.club.wallet,b.starBalance(),'pucks',0);
  assert.ok(wallet);
  assert.equal(b.persist({...b.club,wallet}),false);
  assert.match(b.storageProblem,/другой вкладке/);
  assert.equal(b.revision,raw);assert.equal(db.getItem(key),a.revision);
  assert.equal(b.club.wallet.owned.length,0);
  db.data.set(key,raw);
  assert.equal(b.saveMatch(turn()).saved,false);assert.equal(db.writes,1);
});

test('quota failure keeps the last committed draft; intermediate points are local, no final credit or review leaks',()=>{
  for(const final of [false,true]){
    const db=memory(),store=open(db),round=turn();
    if(final)round.queue.length=1;
    store.saveMatch(round);
    const raw=store.revision;
    db.setItem=()=>{throw Error('quota')};
    const {points}=round.scoring.finish();
    assert.deepEqual(store.saveMatch({...round,next:true,step:1}),{saved:false,completed:false});
    assert.match(store.storageProblem,/Не удалось сохранить/);
    assert.equal(store.revision,raw);assert.equal(db.getItem(key),raw);
    assert.equal(JSON.stringify(store.club),raw);
    assert.equal(store.starBalance(),final?0:points);
    assert.equal(open(db).starBalance(),0);
  }
});

test('training uses its stored run ID, keeps free practice selected and rejects a stale lesson',()=>{
  const training='junior:0:0',runId=training+':1';
  for(const valid of [true,false]){
    const db=memory({[key]:JSON.stringify(profile({junior:{unit:0,step:0}}))}),store=open(db);
    const career={training,runId,completed(id){assert.equal(id,runId);return valid?{step:1,unit:0,lastRun:id}:null}};
    const round=turn({key:training,career,mode:3,queue:[['Кот','cat']]});
    store.saveMatch(round);
    const raw=store.revision;
    assert.equal(JSON.parse(raw).matches[training].runId,runId);
    round.scoring.finish();
    assert.equal(store.saveMatch({...round,next:true,step:1}).completed,valid);
    const after=JSON.parse(db.getItem(key));
    assert.deepEqual([after.mode,after.topic,after.junior.step,after.practicedWords],[5,6,Number(valid),undefined]);
    if(valid){assert.equal(after.records[training],1);assert.equal(after.junior.lastRun,runId)}
    else{assert.match(store.storageProblem,/Серия уже изменилась/);assert.equal(store.revision,raw)}
  }
});

test('course key is isolated and a failed final restores its existing season object in place',()=>{
  const saveKey='iceWords.course.v1:sample:3';
  const db=memory({iceSeason2:'{"0:0":4}',[key]:JSON.stringify(profile())});
  const season={cursor:0,history:{},remedial:['cat']};
  const course={saveKey,completed(){season.history.cat={weak:true};delete season.remedial;return ++season.cursor}};
  const store=open(db,{course});store.club.season=season;
  assert.deepEqual([store.saveKey,store.club.topic,store.playedGames()],[saveKey,0,0]);
  const round=turn({key:'0:0',mode:0,topic:0,queue:[['Кот','cat']]});
  store.saveMatch(round);round.scoring.finish();
  db.setItem=()=>{throw Error('quota')};
  assert.equal(store.saveMatch({...round,next:true,step:1}).saved,false);
  assert.equal(store.club.season,season);
  assert.deepEqual(season,JSON.parse(db.getItem(saveKey)).season);
  assert.equal(db.getItem(key),JSON.stringify(profile()));
});

test('US English: migrate family drafts, distractors and practice history in memory only',()=>{
  const old=['Мама (британский вариант)','mum'];
  const hand={queue:[old,['Папа (3 буквы)','dad',null,{kind:1,options:['mum','dad','brother']}]],
    current:0,typed:'mu',misses:[0],step:0,defenseSeed:7};
  const source=profile({matches:{'5:7':hand,'5:15':{...hand,typed:'m'},
    '4:6':{...hand,queue:[['Мама (британский вариант)','mum',null,{kind:1,revisit:true,options:['dad','family','mum']}]],typed:''}},
    practicedWords:['son','mum','dog'],wordReview:[{word:'mum',due:12}],
    junior:{unit:0,step:4,period:{cards:[['мама','mum','В середине гласная u.',{kind:0,taskId:'junior:0:2:0'}]],done:0,typed:'mu',faults:[0]}}});
  const raw=JSON.stringify(source),db=memory({[key]:raw}),s=open(db),c=s.club;
  assert.equal(db.writes,0);assert.equal(s.revision,raw);assert.equal(db.getItem(key),raw);
  assert.deepEqual(c.practicedWords,['son','mom','dog']);assert.deepEqual(c.wordReview,[{word:'mom',due:12}]);
  for(const id of ['5:7','5:15']){
    const m=c.matches[id];assert.equal(m.typed,'m');assert.deepEqual(m.misses,[0]);assert.equal(m.defenseSeed,7);
    assert.deepEqual(m.queue[0],[...topics[7].items[1]]);assert.deepEqual(m.queue[1][3].options,['mom','dad','brother']);
  }
  assert.deepEqual(c.matches['4:6'].queue[0][3],{kind:1,revisit:true,options:['dad','family','mom']});
  assert.equal(c.junior.period.typed,'m');assert.deepEqual(c.junior.period.faults,[0]);
  assert.equal(c.junior.period.cards[0][3].taskId,'junior:0:2:0');
  assert.doesNotMatch(JSON.stringify(c),/британ|\bmum\b|гласная u/);
  assert.equal(s.persist(c),true);assert.deepEqual(open(db).club,c);
  assert.deepEqual(open(db,{course:{saveKey:'custom'}}).club.matches,{});
  db.data.set('custom',raw);assert.deepEqual(open(db,{course:{saveKey:'custom'}}).club.matches,source.matches);
});
