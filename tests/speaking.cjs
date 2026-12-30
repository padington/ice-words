const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const {themes,deck}=require('../training/animals.js');
const first=require('../training/first-topic.js');
const {guided,legacy,free}=require('../training/speaking.js');
const game={};game.window=game;
for(const file of ['topics.js','training/week.js','training/tasks.js'])
  runInNewContext(readFileSync(require.resolve('../'+file),'utf8'),game);

test('six spoken turns, one or two before every existing training; none dealt in the cup',()=>{
  const plan=[...themes.filter(t=>!t.cup),...game.WeekPlan];
  assert.deepEqual(Object.keys(guided),plan.map(t=>t.name));
  assert.equal(plan.reduce((n,t)=>n+t.lessons.length,0),34);
  for(const {name,lessons} of plan){
    assert.equal(guided[name].length,lessons.length,name);
    assert.ok(guided[name].every(group=>[1,2].includes(group.length)),name);
    assert.equal(guided[name].flat().length,6,name);
  }
  assert.equal(guided['Животные и их приметы'][1][0].line,'Elephant.');
  assert.equal(guided['Вопросы о животных'][1][0].model,"No, there isn't.");
  assert.equal(legacy.length,themes[0].lessons.length);
  assert.equal(legacy.flat().length,6);
  assert.deepEqual(legacy.map(group=>group[0].line),['Hello!','A cat. A dog.','Mom. Dad.','A frog.']);
});

test('every theme including free play and the mix has six distinct US prompts, not six replays',()=>{
  assert.deepEqual(Object.keys(free),Array.from(game.topics,t=>t.name));
  assert.equal(Object.keys(free).length,16);
  const unique=new Set();
  for(const group of [...Object.values(guided),...Object.values(free)]){
    const turns=group.flat();
    assert.equal(turns.length,6);
    assert.ok(turns.some(t=>!t.model)&&turns.some(t=>t.model));
    for(const {line} of turns)unique.add(line.toLowerCase().replace(/[.!?,]/g,''));
  }
  assert.equal(unique.size,150);
  for(const {line,cue,model} of [...Object.values(guided).flat(2),...Object.values(free).flat(),...legacy.flat()]){
    assert.match(cue,/[а-я]/i);
    if(model){assert.doesNotMatch(cue,/[a-z]/i);assert.notEqual(line,model)}
    else for(const word of cue.match(/[a-z]+/ig)||[])assert.ok(line.toLowerCase().includes(word.toLowerCase()));
    for(const text of [line,model].filter(Boolean)){
      assert.match(text,/^[A-Z][a-zA-Z ,.?!']+[.!?]$/);
      assert.doesNotMatch(text,/\b(mum|favourite|colour|grey|timetable|football|flat|shop|jumper|lorry|motorbike|pavement|autumn|holiday|film|ill)\b/i);
    }
  }
});

test('oral practice is additional: keep all 177 coach tasks, 18 listening tasks and five picture prompts',()=>{
  const firstIds=first.sections.filter(s=>s.phase==='training').flatMap(s=>s.base);
  const animals=[...new Set(firstIds)].map(id=>first.cards[id]);
  for(const unit of [1,2,3,4])animals.push(...deck(unit).slice(0,themes[unit].lessons.length*5));
  const week=game.WeekPlan.flatMap(t=>t.lessons.flatMap(l=>l.cards));
  const counts=list=>[new Set(list.map(c=>c[3].taskId)).size,list.filter(c=>c[3].spoken).length];
  assert.deepEqual(counts(animals),[97,2]);assert.deepEqual(counts(week),[80,16]);
  assert.equal(game.IceLessons.rounds.filter(r=>r[3][5]).length,5);
  assert.equal(game.topics.at(-1).items.length,168);
});
