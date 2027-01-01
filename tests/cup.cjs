const test = require('node:test');
const assert = require('node:assert/strict');
const {cupScore, validCup, friendlyPrior, friendlyDraw, friendlyPool} = require('../championship/cup/cup.js');

test('Friendly: two clean answers suffice, goal only after shot', () => {
  assert.equal(cupScore(2,new Set()).home,0);
  for (const i of [0,1,2]) assert.equal(cupScore(3,new Set([i])).home,1);
  assert.deepEqual(cupScore(5,new Set()),{clean:3,home:1,away:0});
  assert.deepEqual(cupScore(5,new Set([0,2])),{clean:1,home:0,away:0});
});

test('Defence: at most one goal per completed save, even across a reload', () => {
  const faults = new Set([3,3,4]);
  for (const done of [3,4,5]) {
    const state = JSON.parse(JSON.stringify({ids:[4,2,6,1,0], done, faults:[...faults].filter(i=>i<=done)}));
    assert.ok(validCup(state,7));
    assert.equal(cupScore(state.done,new Set(state.faults)).away,done-3);
  }
});

test('Malformed checkpoints cannot supply arena cards or future faults', () => {
  const base = {ids:[0,1,2,3,4],done:2,faults:[]};
  for (const patch of [{done:6},{faults:[3]},{ids:[0,1,2,3,8]},{ids:null}])
    assert.equal(validCup({...base,...patch},5),false);
});

test('A break is a completed hand, not a spent goal in the next hand', () => {
  const ids = Array.from({length:15},(_,i)=>i);
  const state = {ids, past:[[1,3]], done:5, faults:[0,2,3,4]};
  assert.ok(validCup(state,124));
  const before = friendlyPrior(state.past);
  assert.deepEqual(before,{home:1,away:1,clean:2});
  const past = [...state.past,state.faults];
  const next = {ids,past,done:0,faults:[]};
  assert.ok(validCup(next,124));
  assert.deepEqual(friendlyPrior(JSON.parse(JSON.stringify(past))),{home:1,away:3,clean:3});
  assert.deepEqual(friendlyPrior(state.past),before);
  for (const patch of [{past:[[],[],[]]},{past:[null]},{past:[[5]]},{past:[[1,1]]},
    {ids:ids.slice(0,5)},{ids:ids.slice(0,10)},{ids:[...ids.slice(0,-1),0]},{faults:[1]}])
    assert.equal(validCup({...next,...patch},124),false);
});

test('The first 15-card deal honours a legacy deck; reshuffles never change an existing hand',()=>{
  const shuffle = list => list.reverse();
  let prev = friendlyDraw(124,null,shuffle);
  const seen = [...prev.ids];
  for (let i=0;i<30;i++) {
    const original = JSON.stringify(prev);
    const hand = friendlyDraw(124,prev,shuffle,[],15);
    assert.equal(JSON.stringify(prev),original);
    assert.deepEqual(hand.ids.slice(0,prev.rest.length),prev.rest.slice(0,15));
    assert.equal(new Set(hand.ids).size,15);
    assert.ok(hand.ids.every(id=>!prev.ids.includes(id)));
    seen.push(...hand.ids);
    prev=hand;
  }
  assert.equal(new Set(seen.slice(0,124)).size,124);
});

test('15-card priority respects the old deck tail and skips the whole previous match',()=>{
  const previous={ids:Array.from({length:15},(_,i)=>i),rest:[101,102,103,104]};
  const recent=Array.from({length:15},(_,i)=>70-i);
  const priority=[...previous.ids,102,...recent];
  const hand=friendlyDraw(124,previous,list=>list,priority,15);
  assert.deepEqual(hand.ids,[...previous.rest,...recent.slice(0,11)]);
  assert.equal(new Set([...hand.ids,...hand.rest]).size,124);
  const next=friendlyDraw(124,hand,list=>list,priority,15);
  assert.deepEqual(next.ids,previous.ids);
});

test('friendly keeps original ids, deals the full vocabulary and avoids back-to-back repeats',()=>{
  const context={};context.window=context;
  require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../training/vocabulary/topics.js'),'utf8'),context);
  const pool=friendlyPool(context.topics),answers=pool.map(c=>c[1]);
  assert.deepEqual(answers.slice(0,16),[...context.topics[2].items,...context.topics[3].items].filter(c=>!c[1].includes(' ')).map(c=>c[1]));
  assert.equal(new Set(answers).size,124);
  let prev=null;const seen=[];
  for(let i=0;i<80;i++){
    const hand=friendlyDraw(pool.length,prev,a=>a.reverse());
    assert.equal(new Set(hand.ids).size,5);
    assert.ok(hand.ids.every(n=>!prev?.ids.includes(n)));
    seen.push(...hand.ids);prev=hand;
  }
  assert.equal(new Set(seen.slice(0,124)).size,124);
});

test('friendly favors practice without repeating the last five or losing a deck tail',()=>{
  const first=friendlyDraw(124,null,a=>a,[25,26,27,28,29]);
  assert.deepEqual(first.ids,[25,26,27,28,29]);
  let hand=first;const all=[...hand.ids];
  for(let i=0;i<70;i++){
    const next=friendlyDraw(124,hand,a=>a,[...hand.ids,100,30,40,50,60,70]);
    assert.equal(new Set([...hand.ids,...next.ids]).size,10);
    if(!i)assert.deepEqual(next.ids,[100,30,40,50,60]);
    all.push(...next.ids);hand=next;
  }
  assert.equal(new Set(all.slice(0,124)).size,124);
});

test('Seven cards: only two independent penalty answers add a goal, never a concession',()=>{
  for(let mask=0;mask<128;mask++){
    const faults=new Set(Array.from({length:7},(_,i)=>i).filter(i=>mask&(1<<i)));
    const regular=cupScore(5,faults);
    assert.deepEqual(cupScore(6,faults),regular);
    assert.deepEqual(cupScore(7,faults),{...regular,home:regular.home+Number(!(mask&96))});
  }
});

test('Penalty: resume either card, checkpoint each answer once and break only after the shot',()=>{
  const vm=require('node:vm'),fs=require('node:fs');
  for(const fault of [null,5,6]){
    const nodes={},answers=[],path=[];
    const $=id=>nodes[id]??={style:{},classList:{add(){},remove(){}},getAttribute(){},setAttribute(){},
      getBoundingClientRect(){},replaceChildren(){},querySelector(){}};
    let defended=0,breaks=0,goals=0,saved={done:4,faults:[3]},score;
    const cards=Array.from({length:7},(_,taskId)=>['','ice',null,{taskId}]);
    const ctx={module:{},SoloSampler:require('../hockey/motion/solo-sampler.js'),$,document:{querySelector:$,getElementById:$},cup:null,storageProblem:'',
      queue:null,misses:null,current:0,rivalKit:null,actors:null,attack:null,mode:0,total:0,step:0,
      rush:null,order:null,typed:'',busy:false,flight:240,passes:{},oldOrders:{},Attack:{rink(){}},
      Collection:{items:{kits:[]}},Activities:{clear(){}},resetArena(){},showClub(){},
      visuals:{motionMs:t=>t,goal(){goals++},save(){},wake(){},project:(x,y)=>[x,y]},
      defense:null,defenseSeed:0,clearDefense(){ctx.defense=null},
      finishDefense(conceded,done){assert.equal(conceded,false);defended++;done()},
      move:(ms,f)=>f(),rinkMove:(ms,f)=>f(),ask(state){
        if(ctx.mode===5)ctx.defense={title:'Защита'};
        ctx.typed=state?.typed||'';ctx.cup.prompt();
      },
      draw(){},launchPuck(power,outcome){
        if(ctx.mode===4)ctx.solo({...outcome,step:ctx.step,total:ctx.total,flight:ctx.flight,
          player(){},puck:(x,y)=>path.push([x,y]),move:ctx.move,layer:$('layer')});
      }};
    ctx.window=ctx;vm.createContext(ctx);
    for(const file of ['hockey/modes/solo','championship/cup/cup'])vm.runInContext(fs.readFileSync(require.resolve(`../${file}.js`),'utf8'),ctx);
    function resume(){ctx.playCupPeriod({cards,saved,period:2,prior:{home:1,away:2},onBreak(){breaks++},
      checkpoint(state,result,answer){saved=state;score=result;if(answer)answers.push(answer)}})}
    resume();
    for(let i=4;i<7;i++){
      assert.equal(breaks,0);
      if(i>=5){
        assert.equal(defended,1);assert.equal(ctx.defense,null);
        ctx.cup.save(i,{typed:'i',wrong:0,hint:i===fault});resume();
        assert.equal(saved.draft.hint,i===fault);
        assert.equal(ctx.mode,4);assert.equal(ctx.step,i-5);assert.equal(ctx.typed,'i');
        assert.equal($('number').textContent,`${i+1} / 7`);
        assert.equal($('cupScore').textContent,'2:3');
      }
      ctx.step++;ctx.cup.advance({wrong:0,hint:!!saved.draft?.hint,clean:!saved.draft?.hint});
    }
    assert.deepEqual(answers.map(a=>a.taskId),[4,5,6]);
    assert.deepEqual(answers.filter(a=>a.hint).map(a=>a.index),fault===null?[]:[fault]);
    assert.equal(breaks,1);assert.equal(goals,Number(fault===null));
    assert.equal(score.home,2+goals);assert.equal(score.away,3);
    assert.equal(path.some(([x])=>x>=750),fault===null);
    if(fault!==null)assert.ok(path.at(-1)[0]<path.at(-2)[0]);
  }
});

function friendlyArena(){
  const g={module:{},decks:{},shuffle:a=>a.reverse()};g.window=g;
  for(const file of ['training/vocabulary/topics.js','training/exercises/tasks.js','training/listening/free-listening.js','training/listening/listening.js','training/exercises/game.js','championship/cup/cup.js'])
    require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../'+file),'utf8'),g);
  return g;
}

test('Each friendly period uses its own theme, real cues and playable alternatives',()=>{
  const g=friendlyArena(),mix=g.topics.length-1;
  for(let selected=0;selected<=mix;selected++){
    const fixture=JSON.parse(JSON.stringify(g.friendlyPlan(selected,['cat','rain','mom'])));
    assert.ok(g.validFriendlyPlan(fixture));
    if(selected===mix)assert.deepEqual(fixture.themes,[6,11,7]);
    else assert.deepEqual(fixture.themes,[selected,selected,selected]);
    const audio=new Set();
    fixture.themes.forEach((theme,p)=>{
      const items=g.topics[theme].items,hand=fixture.plan.slice(p*5,p*5+5);
      assert.ok(new Set(hand.map(c=>c[3]?.kind||0)).size>=3);
      for(const [prompt,answer,,m] of hand){
        if(m?.spoken){
          assert.ok(m.taskId.startsWith('ear:free:'+theme+':'));
          audio.add(m.taskId);
        }else if(m?.contextGap){
          const [cue,line]=prompt.split('\n');
          const restored=line.replace('___',answer).replace(/[.!?]$/,'').toLowerCase();
          assert.ok(items.some(([q,a])=>q===cue&&a.toLowerCase()===restored));
        }else assert.ok(items.some(([q,a])=>q===prompt&&a===answer));
        if(m?.kind===4){
          assert.notEqual(m.options.join(' '),answer);
          assert.deepEqual(m.options.slice().sort(),answer.split(' ').sort());
        }else if(m?.kind){
          assert.equal(new Set(m.options).size,3);
          assert.ok(m.options.includes(answer));
        }
      }
    });
    assert.equal(audio.size,3);
    assert.ok(fixture.plan.some(c=>c[0].includes('___')));
    if(selected!==0)assert.ok(fixture.plan.some(c=>c[3]?.kind===4));
    fixture.plan[0]=['bad','answer','',{kind:1,options:['other']}];
    assert.equal(g.validFriendlyPlan(fixture),false);
  }
  assert.deepEqual(g.decks,{});
});
