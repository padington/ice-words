const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const {compile}=require('../tools/course.cjs');
const animals=require('../training/lessons/animals.js');
const first=require('../training/lessons/first-topic.js');
const {friendlyPool}=require('../championship/cup/cup.js');
const game={};game.window=game;
for(const file of ['training/vocabulary/topics.js','training/vocabulary/pictures.js','training/lessons/week.js','training/exercises/tasks.js'])
  runInNewContext(readFileSync(require.resolve('../'+file),'utf8'),game);

// Check teaching text, not source-book names or immutable IDs used by saved progress.
function check(text,where){
  assert.doesNotMatch(text,/брит\.|британ|£|\b(?:mum|favourite|colour|grey|timetable|football|flat|shop|jumper|lorry|motorbike|pavement|autumn|holiday|film|ill|pounds)\b/i,where);
}
function card([prompt,key,hint,m]){check([prompt,key,hint,m?.spoken,...(m?.options||[])].join(' '),m?.taskId||prompt)}

test('US: family, mixed practice, illustration, friendly pool, coach and schedule agree',()=>{
  const family=game.topics[7].items[1];
  assert.equal(family[0],'Мама');assert.equal(family[1],'mom');
  assert.ok(game.topics.at(-1).items.includes(family));
  assert.equal(friendlyPool(game.topics).indexOf(family),29);
  assert.equal(runInNewContext('pictures.mom',game),'👩');
  const legacy=animals.deck(0)[10];assert.equal(legacy[1],'mom');
  assert.doesNotMatch(legacy[2],/\bu\b/i);
  assert.match(animals.themes[0].lessons[2].tip,/mom — мама/);
  assert.match(game.WeekPlan[3].lessons.at(-1).tip,/Schedule — расписание/);
  check(JSON.stringify([game.topics,game.WeekPlan,animals.themes,first,game.IceLessons.rounds]));
});

test('US: local course, alternate unit and season use consistent keys, instructions and speech',()=>{
  for(const file of ['academy-stars-2','academy-stars-2.unit01','academy-stars-2.demo']){
    const doc=require(`../courses/${file}.json`);
    for(const {en,ru} of doc.vocabulary)check(`${en} ${ru}`);
    for(const section of compile(doc).sections){
      check([section.name,section.objective,section.intro].join(' '));section.items.forEach(card);
    }
  }
  check(JSON.stringify(require('../courses/academy-stars-2.season.json')));
  const doc=require('../courses/academy-stars-2.json');
  const cards=Object.fromEntries(compile(doc).sections.flatMap(s=>s.items.map(c=>[c[3].taskId,c])));
  for(const [id,key] of Object.entries({'u02-recall4-2':'soccer','u04-recall1-2':'apartment','u04-recall2-2':'store',
    'u05-recall3-1':'sweater','u06-recall1-3':'truck','u06-recall1-4':'motorcycle','u06-recall3-1':'sidewalk',
    'u07-recall1-3':'fall','u07-recall3-3':'vacation','u08-sound-3':'$4','u09-recall1-3':'entryway','u10-words4-4':'sick'}))
    assert.equal(cards[id][1],key,id);
  assert.match(cards['u04-l2-1'][0],/in an apartment/);
  assert.equal(cards['u04-l5-2'][0].replace('__',cards['u04-l5-2'][1]),'Летать: fly');
  assert.equal(cards['u04-l5-4'][1],[...cards['u04-l5-4'][3].options].sort()[0]);
  assert.doesNotMatch(cards['u07-l4-1'][0],/\bfall\b/i);
  assert.match(cards['u08-sound-3'][3].spoken,/four dollars/);
  assert.match(cards['u09-l5-2'][0],/cute/);assert.equal(cards['u09-l5-2'][1],'cube');
});
