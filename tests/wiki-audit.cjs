const test=require('node:test');
const assert=require('node:assert/strict');
const {corpus,related,regressions}=require('../tools/wiki-audit.cjs');

test('current contracts do not repeat known obsolete rules',()=>{
  const docs=corpus();
  assert.ok(docs.has('agents/knowledge.md')&&docs.has('wiki/maintenance.md'));
  assert.equal(related(docs).length,docs.size);
  assert.deepEqual(regressions(docs),[]);
});

test('find incoming links with anchors and related pages without a link',()=>{
  const docs=new Map([
    ['wiki/a.md','[пример](../training/lessons/lesson.js#play)'],
    ['training/wiki/index.md','Аудирование в тренировке'],
    ['agents/test.md','Счётчик']
  ]);
  const rows=related(docs,['./training/lessons/lesson.js']);
  assert.deepEqual(rows.map(row=>row.file),['wiki/a.md','training/wiki/index.md']);
  assert.deepEqual(rows[0].links,['training/lessons/lesson.js']);
});

test('reject known stale statements without banning historical and legacy notes',()=>{
  const cases={architecture:'LessonCards управляет синтезом',gameplay:'- **Защита** — Верные буквы или части фразы двигают розыгрыш',
    education:'Аудирование проверяет выбор картинки, а не произношение',
    storage:'На шестой и седьмой восстанавливаются стадия буллита',
    'championship-learning':'Проверка: 4 × 7, матч'};
  const docs=new Map(Object.entries(cases).map(([name,line])=>[`wiki/${name}.md`,line]));
  docs.set('wiki/decisions.md','superseded: '+cases.architecture);
  assert.equal(regressions(docs).length,5);
  docs.set('wiki/gameplay.md','В следующей встрече слова предыдущей не повторяются.');
  assert.match(regressions(docs).join('\n'),/gameplay.md:1:.*повторы/);
});

test('documented release limits, catalogue rows and totals agree with the coach',()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const source=fs.readFileSync(require.resolve('../training/lessons/book.js'),'utf8');
  const coach=vm.runInNewContext(source+'\nCoachBook');
  const page=corpus().get('wiki/program-check.md');
  const limits=page.match(/Обычный профиль: (\d+) раздел[а-я]*; предпросмотр: (\d+) раздел/);
  assert.ok(limits,'Укажите обе границы программы в wiki/program-check.md');
  assert.deepEqual(limits.slice(1).map(Number),[coach.limitFor(false),coach.limitFor(true)]);
  const rows=[...page.matchAll(/^\| (\d+) \| [^|]+ \| (\d+) \| (\d+) \| (\d+) \|/gm)];
  assert.deepEqual(rows.map(row=>+row[1]),Array.from({length:coach.limitFor(true)},(_,i)=>i+1));
  const totals=page.match(/Всего (\d+) тренировок, (\d+) тематических матча, (\d+) кубков и (\d+) разных заданий/);
  const sum=i=>rows.reduce((n,row)=>n+Number(row[i]),0);
  assert.deepEqual(totals?.slice(1).map(Number),[sum(2),sum(3),rows.length,sum(4)]);
});
