const test=require('node:test');
const assert=require('node:assert/strict');
const {build}=require('../tools/season.cjs');
const season=require('../tools/season-engine.js');
const pack=build(require('../courses/academy-stars-2.json'));
const {sections,cards,end}=pack;
const e=season(pack),day=86400000;
function random(seed){return list=>{
  for(let i=list.length-1;i>0;i--){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const j=seed%(i+1);[list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}}
const identity=x=>x;
function play(state,faults=[],now=day){
  const i=state.cursor;
  return e.complete(state,i,e.deal(state,i,now,identity),new Set(faults),now);
}
test('season: 614 source + 125 application tasks, taught once before any assessment',()=>{
  const base=sections.filter(s=>s.phase==='training').flatMap(s=>s.base);
  assert.equal(base.length,739);assert.equal(new Set(base).size,739);
  assert.equal(base.filter(id=>id.startsWith('season-')).length,125);
  for(const id of base){
    const [prompt,key,,m]=cards[id];assert(prompt&&key);
    if(m.kind===4){assert.equal(m.options.join(' '),key);assert(m.options.length<=8)}
    if([1,2].includes(m.kind))assert(m.options.includes(key));
  }
});
test('season: every roster covers its drills and vocabulary/grammar, with full sentences in every period',()=>{
  for(let seed=0;seed<12;seed++){
    const state=e.initial(),seen=new Set(),shuffle=random(seed);
    let regular=0,cups=0,training=0,matchItems=0,drills=0;
    while(state.cursor<end){
      const i=state.cursor,s=sections[i],q=e.deal(state,i,day,shuffle);
      assert.equal(q.length,s.size);assert([5,7].includes(q.length));
      if(s.phase==='training'){
        training++;drills++;
        for(const id of s.base)seen.add(id);
      }else{
        assert.equal(s.phase,'period');matchItems+=q.length;
        assert(q.some(c=>c[3].kind===4&&!c[3].target.startsWith('lex.')),s.name);
        if(s.period===1){
          if(s.cup)cups++;else{regular++;assert(drills>=3&&drills<=5);drills=0}
          const {ids}=state.match;assert.equal(new Set(ids).size,s.size*3);
          const tasks=ids.map(id=>cards[id]).map(([q,a,,m])=>JSON.stringify([q,a,m.kind,m.spoken]));
          assert.equal(new Set(tasks).size,ids.length,s.group);
          for(const block of s.blocks)assert(block.some(id=>ids.includes(id)),s.group);
          const meta=ids.map(id=>cards[id][3]);
          assert(meta.filter(m=>m.kind===0).length>=2);
          assert(meta.filter(m=>m.spoken).length>=2);
          assert(meta.some(m=>m.kind===1));assert(meta.some(m=>m.kind===2&&!m.spoken));
          if(!s.cup)for(const id of s.eligible){
            const {target}=cards[id][3];
            if(!target.startsWith('skill.'))assert(meta.some(m=>m.target===target),target);
          }
        }
      }
      assert(q.every(c=>seen.has(c[3].taskId)));
      e.complete(state,i,q,new Set([seed%q.length]),day);
    }
    assert.deepEqual([regular,cups,training,matchItems],[41,10,152,831]);
    assert.equal(Object.keys(state.results).length,51);
  }
});
test('failed match: keep errors across reload, five targeted cards, rematch starts at zero',()=>{
  let state=e.initial();for(let i=0;i<4;i++)play(state);
  play(state,[0,1,2,3]);const first=state.match.errors.slice();state=JSON.parse(JSON.stringify(state));
  play(state);play(state);assert.equal(state.cursor,7);assert.equal(state.results[4].clean,11);
  assert.deepEqual(state.remedial.slice(0,4),first);assert.equal(state.remedial.length,5);
  play(state);assert.equal(state.cursor,4);
  play(state,[0,1,2]);play(state);play(state);
  assert.deepEqual(state.results[4],{clean:12,total:15,passed:true,reading:0,attempt:2});
  assert.equal(state.cursor,8);
});
test('practice does not advance the route; a missing voice is recorded as reading, not a mistake',()=>{
  const st=e.initial();const q=e.deal(st,end,day,identity);e.complete(st,end,q,new Set([1]),day);
  assert.deepEqual(st,e.initial());assert.throws(()=>e.deal(st,4,day,identity));
  while(st.cursor!==4)play(st);
  const rows=structuredClone(e.deal(st,4,day,identity));rows.find(c=>c[3].spoken)[3].asReading=true;
  e.complete(st,4,rows,new Set(),day);play(st);play(st);
  assert.equal(st.results[4].reading,1);assert.equal(st.results[4].clean,15);
});
test('weak cards precede other repeats and rapid retries do not inflate spacing',()=>{
  const st=e.initial();play(st,[0]);const id=sections[0].base[0];
  assert(st.history[id].weak);assert(e.deal(st,1,day,identity).some(c=>c[3].taskId===id));
  play(st);assert.equal(st.history[id].due,day*2);
});

test('championship: only a prepared topic opens; reload keeps the same cards, order and answer position',()=>{
  let state=e.initial();
  assert.equal(e.openPeriod(state,day,identity),null);
  for(let i=0;i<4;i++)play(state);
  const first=e.openPeriod(state,day,random(3));
  assert.equal(first.period,1);assert.equal(first.attempt,1);
  assert.equal(first.total,15);assert.equal(first.required,12);
  const [a,b]=first.queue;
  const event={key:first.key,index:0,taskId:a[3].taskId,wrong:true,hint:true,asReading:false};
  assert.equal(e.answer(state,{...event,taskId:b[3].taskId},day),null);
  assert.equal(e.answer(state,{...event,index:1},day),null);
  assert.equal(e.answer(state,event,day).done,1);
  const stored=JSON.stringify(state);state=JSON.parse(stored);
  assert.equal(e.answer(state,event,day),null);
  const again=e.openPeriod(state,2*day,()=>{throw Error('unexpected redraw')});
  assert.deepEqual(again.queue,first.queue);assert.equal(again.key,first.key);
  assert.equal(again.answers.length,1);assert.equal(again.answers[0].hint,true);
  assert.equal(JSON.stringify(state),stored);
});

test('all 51 matches: a failed check, a targeted drill and a rematch share one fixture, not one attempt',()=>{
  const st=e.initial(),shuffle=random(22),matches=new Set();
  let firstKey,firstId;
  while(st.cursor<end){
    const section=sections[st.cursor];
    if(!section.period){play(st);continue}
    const p=e.openPeriod(st,day,shuffle),threshold=p.total===15?12:17;
    assert.equal(p.required,threshold);
    if(p.period===1&&p.attempt===1){firstKey=p.key;firstId=p.matchId;matches.add(p.matchId)}
    assert.equal(p.matchId,firstId);assert(p.attempt<=2);
    for(const [index,card] of p.queue.entries()){
      const {taskId,spoken}=card[3];
      const missed=p.period===1&&index<p.total-threshold+Number(p.attempt===1);
      const event={key:p.key,index,taskId,wrong:missed,hint:missed&&index===0,asReading:!!spoken};
      if(p.period===1&&p.attempt===2)assert.equal(e.answer(st,{...event,key:firstKey},day),null);
      const accepted=e.answer(st,event,day);
      assert.equal(accepted.done,index+1);assert.equal(e.answer(st,event,day),null);
      if(index!==p.queue.length-1){assert(!accepted.outcome);continue}
      assert(accepted.outcome);
      if(p.period===1){const row=st.history[p.queue[0][3].taskId];assert(row.wrong&&row.hint)}
      if(p.period!==3)assert.equal(accepted.result,null);
      else{
        assert.equal(accepted.result.clean,threshold-Number(p.attempt===1));
        assert.equal(accepted.result.passed,p.attempt===2);assert(accepted.result.reading>=2);
        if(p.attempt===1){assert.equal(st.remedial.length,5);assert.equal(e.openPeriod(st,day,shuffle),null)}
      }
    }
  }
  assert.equal(matches.size,51);
});
