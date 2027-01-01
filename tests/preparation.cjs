const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const pack=require('../training/lessons/first-topic.js');
const engine=require('../tools/season-engine.js')(pack);
const first=require('../tools/season.cjs').build(require('../courses/academy-stars-2.json'));

test('preparation: only the approved first four drills, no book, scans or local player',()=>{
  const selected=first.sections.slice(0,4).map(s=>s.base);
  const ids=selected.flat();
  assert.equal(ids.length,27);
  assert.deepEqual(pack.sections.slice(0,4).map(s=>s.base),selected);
  assert.deepEqual(Object.keys(pack.cards),ids);
  for(const id of ids){
    const [,key,hint,meta]=pack.cards[id];
    assert.equal(key,first.cards[id][1]);
    assert.deepEqual(meta,first.cards[id][3]);
    assert(hint&&!hint.toLowerCase().includes('ответ: '+key.toLowerCase()));
  }
  const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
  const workflow=fs.readFileSync(require.resolve('../.github/workflows/pages.yml'),'utf8');
  const stage=fs.readFileSync(require.resolve('../.github/scripts/stage.cjs'),'utf8');
  assert(workflow.includes('node .github/scripts/stage.cjs'));
  for(const file of ['first-topic.js','lesson.js','lesson.css','season-engine.js']){
    assert(html.includes(file+'?v='));assert(stage.includes(file));
  }
  for(const src of [html,workflow,stage])assert.doesNotMatch(src,/courses\/|academy-stars-2|season\.local|course\.local|course-runtime|cp -r\s+(?:training|tools)/);
});

test('preparation: 4 × 7, one learned repeat, 3 × 5 drawn from the same four drills',()=>{
  const s=engine.initial(),ids=[];
  assert.equal(engine.openPeriod(s,1000,x=>x),null);
  for(let i=0;i<4;i++){
    const queue=engine.deal(s,i,1000,x=>x);
    assert.equal(queue.length,7);ids.push(...queue.map(c=>c[3].taskId));
    if(i===1)assert.equal(queue[6][3].taskId,'welcome-l1-2');
    engine.complete(s,i,queue,new Set(i===0?[1]:[]),1000);
  }
  assert.equal(ids.length,28);assert.equal(new Set(ids).size,27);
  assert.deepEqual(s.results,{});
  const round=engine.openPeriod(s,1001,x=>x),draw=s.match.ids;
  assert.equal(round.period,1);assert.equal(new Set(draw).size,15);
  assert(draw.every(id=>ids.includes(id)));
  for(const section of pack.sections.slice(0,4))assert(section.base.some(id=>draw.includes(id)));
  for(let i=0;i<15;i+=5)assert(draw.slice(i,i+5).some(id=>pack.cards[id][3].kind===4));
  assert.deepEqual(new Set(draw.map(id=>pack.cards[id][3].skill)),new Set(['type','order','gap','listen','choose']));
});
