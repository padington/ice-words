const {test}=require('node:test');
const assert=require('node:assert/strict');
const {compile,render}=require('../tools/course.cjs');
const schema=require('../courses/ice-course.schema.json');
const demo=require('../courses/academy-stars-2.demo.json');
const fs=require('node:fs');
const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
test('course: both lessons compile into the arena, without copying the reference or private book',()=>{
  assert.equal(schema.properties.format.const,demo.format);
  const pack=compile(demo),page=render(html,pack);
  assert.deepEqual(pack.sections.map(s=>s.items.length),[5,5]);
  assert.equal(pack.sections[0].items[0][1],'fox');
  assert.deepEqual([...new Set(pack.sections.flatMap(s=>s.items.map(c=>c[3].kind)))].sort(),[0,1,2,4]);
  assert.doesNotMatch(page,/docs\/learning-methodology/);
  assert(page.indexOf('tools/course-runtime.js')<page.indexOf('src="arena.js?'));
  assert.deepEqual(JSON.parse(page.match(/id="course-pack">(.*?)<\/script>/s)[1]),pack);
});
test('course: any lesson of 3–50 tasks splits into playable batches without loss or reordering',()=>{
  for(let n=3;n<=50;n++){
    const doc=structuredClone(demo),l=doc.units[0].lessons[0];
    doc.units[0].lessons=[l];l.tasks=Array.from({length:n},(_,i)=>({...l.tasks[i%3],id:'task-'+i}));
    const {sections}=compile(doc);
    assert(sections.every(s=>[3,4,5,7].includes(s.items.length)));
    assert.deepEqual(sections.flatMap(s=>s.items.map(t=>t[3].taskId)),l.tasks.map(t=>t.id));
  }
});
for(const [name,breakIt,reason] of [
  ['missing word',d=>d.vocabulary.shift(),/нет цели/],
  ['missing rule',d=>d.grammar.shift(),/нет цели/],
  ['future prerequisite',(_,l)=>l.requires=['forest'],/предшествующего/],
  ['uncovered target',(_,l)=>l.targets.push('gram.some-any'),/нет упражнения/],
  ['unknown format',d=>d.format='ice-course/2',/ice-course\/1/],
  ['missing answer',(_,l)=>l.tasks[0].options=['bird','bear'],/правильным/],
  ['duplicate ID',(_,l)=>l.tasks[1].id=l.tasks[0].id,/повтор ID/],
  ['ambiguous choices',(_,l)=>l.tasks[0].options=['Fox','fox'],/разных/],
  ['unsafe markup',(_,l)=>l.intro='</script>',/без разметки/],
  ['unsupported skill',(_,l)=>l.tasks[0].kind='speak',/неподдерживаемый/],
  ['untypable answer',(_,l)=>l.tasks[3].answer="don't",/латиница/],
  ['incorrect gap',d=>d.units[0].lessons[1].tasks[1].prompt='There are foxes.',/пропуск/]
])test('course rejects '+name,()=>{
  const d=structuredClone(demo);breakIt(d,d.units[0].lessons[0]);assert.throws(()=>compile(d),reason);
});

test('Academy Stars 2 Unit 1: all dictionary entries targeted; pages 12–13 stay in lesson four',()=>{
  const unit=require('../courses/academy-stars-2.unit01.json');
  const pack=compile(unit),cards=pack.sections.flatMap(s=>s.items);
  assert.equal(unit.units[0].lessons.length,8);
  assert.equal(unit.vocabulary.length,19);
  const targets=new Set(cards.map(c=>c[3].target));
  for(const w of unit.vocabulary)assert(targets.has(w.id),w.id);
  assert.equal(pack.sections.length,10);assert.equal(cards.length,56);
  assert.equal(pack.sections[5].lesson,'wolves');
  assert.equal(pack.sections[5].items.filter(c=>c[3].taskId.startsWith('wolf-')).length,5);
});
