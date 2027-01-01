const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const g={Audio:class{},decks:{},demo:false,mode:0,shuffle:a=>a,deal:n=>Array.from({length:n},()=>['Пас','pass'])};
g.window=g;
for(const file of ['training/vocabulary/topics.js','hockey/modes/passes.js','hockey/modes/attack.js','training/exercises/tasks.js','training/exercises/game.js'])
  runInNewContext(readFileSync(require.resolve('../'+file),'utf8'),g);
g.topic=g.topics.length-1;
const draw=(force,seed)=>g.Attack.generate(-1,{force,seed,previous:0,last:-1,finisher:0});
test('nine attacks preserve the route, active skater and lesson after reload',()=>{
  const lengths=new Set();
  for(let i=0;i<90;i++){
    const a=draw(i%9,123456*i+7);
    lengths.add(a.n);
    const saved=g.Attack.generate(-1,JSON.parse(JSON.stringify(a.ticket)));
    assert.deepEqual(saved.rush,a.rush);
    assert.deepEqual(saved.turns,a.turns);
    assert.equal(a.turns.length,a.n+1+Number(a.k===6));
    const size=a.turns.length;
    g.passes.carriers[size]=a.carriers;
    const cards=g.Activities.dealSeries(size,a);
    assert.equal(cards.length,size);
    a.turns.forEach((e,j)=>{
      assert.equal(e.from,a.carriers[j]);
      const [x,y]=a.rush[j][e.from];
      assert.deepEqual([...a.puck(a.holds[j])],[x+36,y+4]);
      if(cards[j][3]?.kind===5){
        assert.notEqual(e.to,null);
        assert.equal(cards[j][3].names[e.to],cards[j][1]);
      }
    });
    for(const path of a.defense){
      let prev=path(0);
      for(let t=1/60;t<a.end;t+=1/60){
        const p=path(t);
        assert.ok(Math.hypot(p[0]-prev[0],p[1]-prev[1])<6);
        prev=p;
      }
    }
  }
  assert.equal(lengths.size,7);
});
test('both routes clear the back of the net and the full-size boards',()=>{
  for(const k of [7,8]){
    const a=draw(k,31);
    let behind=false;
    for(let t=1.12;t<a.turns[1].a;t+=.01){
      const [x,y]=a.paths[0](t);
      assert.ok(x+36+16<891);
      if(y>96&&y<188){assert.ok(x-26>778);behind=true}
    }
    assert.ok(behind);
    assert.equal(a.turns[1].shot===true,k===7);
  }
});
test('a seven-pass draw following a positional attack still has a valid alternative',()=>{
  const a=g.Attack.generate(-1,{force:-1,seed:1900,last:4,previous:4,finisher:1});
  assert.notEqual(a.k,4);
  assert.ok(a.carriers.every(id=>typeof a.paths[id]==='function'));
  assert.deepEqual(g.Attack.generate(-1,a.ticket).turns,a.turns);
});

test('new draws raise the wraparound threshold without rerolling older saves',()=>{
  const old={seed:9,last:-1,previous:0,finisher:0,force:-1};
  assert.equal(g.Attack.generate(-1,old).k,6);
  assert.equal(g.Attack.generate(-1,{...old,version:2}).k,8);
  assert.equal(g.Attack.generate().ticket.version,2);
  // Sequential integer seeds correlate with each other; the browser uses independent draws.
  let seed=123456, last=-1,previous=0,behind=0;
  for(let i=0;i<100000;i++){
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
    const play=g.Attack.drawPlay({...old,seed:seed>>>0,version:2,last,previous});
    previous=play.n;
    if(play.k>=7){assert.ok(last<7);behind++}
    last=play.k;
  }
  console.log(`Behind the net: ${behind}/100000`);
  assert.ok(behind>=15000&&behind<=20000,`${behind} / 100000`);
});

test('cup maps every attack to three restored prompts with a final shot',()=>{
  const {cupPhases}=require('../championship/cup/cup.js');
  for(let i=0;i<54;i++){
    const play=draw(i%9,i*54321);
    const phases=cupPhases(play);
    assert.equal(phases.length,4);
    assert.equal(phases[0],0);
    assert.ok(phases.slice(1).every((v,j)=>v>phases[j]));
    assert.equal(phases[3],play.turns.length);
    assert.ok(play.turns[phases[2]].shot);
    const restored=g.Attack.generate(-1,play.ticket);
    assert.deepEqual(cupPhases(restored),phases);
    assert.deepEqual(restored.rush,play.rush);
    assert.deepEqual(restored.carriers,play.carriers);
  }
});

test('wraparounds enter fast, slow behind the net and keep the original release',()=>{
  for(const k of [7,8]){
    const play=draw(k,31),{entry,peak}=play.wrap;
    const distance=t=>{
      const [x,y]=play.paths[0](t-.06),[a,b]=play.paths[0](t+.06);
      return Math.hypot(a-x,b-y);
    };
    assert.ok(play.wrap.catch<entry&&entry<peak&&peak<play.holds[1]);
    assert.ok(distance(entry)>2*distance(peak-.1));
    assert.ok(distance(peak+.4)>distance(peak-.1));
    assert.equal(play.turns[1].a,k===7?4.4:3.75);
    assert.equal(play.turns[1].from,0);
  }
  for(let k=0;k<7;k++)assert.equal(draw(k,31).wrap,undefined);
});
