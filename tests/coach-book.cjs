'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs'),vm=require('node:vm');
const {openExercise}=require('../training/exercises/exercise.js');
const {build}=require('../tools/season.cjs');
const pack=build(require('../courses/academy-stars-2.json'));
const source=n=>pack.sections.slice(0,pack.end).filter(s=>s.phase==='training'&&s.unit==='u'+String(n).padStart(2,'0'));
const book=vm.createContext({});
const run=file=>vm.runInContext(fs.readFileSync(require.resolve('../'+file),'utf8'),book,{filename:file});
run('training/lessons/book.js');
for(let n=3;n<=10;n++)run('training/units/u'+String(n).padStart(2,'0')+'.js');
const coach=vm.runInContext('CoachBook',book);
const routes=[[3,3,4,4],[3,3,4,4],[3,3,4,4],[3,3,5,5],[3,3,5,5],[3,3,5,5],[3,3,4,4],[3,3,3,4,5]];
const skills=['type','choose','gap','listen','order'];
const sentence=c=>c[3].kind===4&&!c[3].target?.startsWith('lex.');
const speech=c=>c[3].spoken;
const type=c=>!c[3].kind;
let seed=298610;
function mix(a){
  for(let i=a.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=seed%(i+1);
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
test('coach book: the public prefix and the isolated ten-section preview are independent',()=>{
  assert.ok(coach.limit>=2&&coach.limit<=10);
  assert.equal(coach.limitFor(true),10);
  assert.deepEqual([...coach.sections.keys()],[3,4,5,6,7,8,9,10]);
  const ids=new Set();
  for(const [n,section] of coach.sections){
    assert.ok(coach.names[n]);
    assert.ok(section.at(-1).cup&&section.at(-1).name.startsWith('Кубок'));
    assert.deepEqual(Array.from(section.slice(0,-1),t=>t.lessons.length),routes[n-3]);
    const lessons=coach.lessons(section.at(-1)),original=source(n);
    assert.ok(original.length>0);assert.equal(original.length,lessons.length);
    const unit=new Set();
    for(const [i,lesson] of lessons.entries()){
      assert.ok(lesson.title&&lesson.tip&&!lesson.tip.includes('TODO'));
      assert.ok(lesson.cards.length>=5&&lesson.cards.length<=8);
      assert.ok([1,2].includes(lesson.cards.filter(speech).length));
      for(const c of lesson.cards){
        const id=c[3].taskId;
        assert.ok(id&&!ids.has(id),id);ids.add(id);unit.add(id);
      }
    }
    for(const id of original.flatMap(s=>s.base))assert.ok(unit.has(id),'source: '+id);
  }
  assert.equal(ids.size,816);
});
for(const [n,themes] of coach.sections){
  test('section '+n+': enter every key and restore partial words or tiles',()=>{
    for(const theme of themes.slice(0,-1)){
      const cards=theme.lessons.flatMap(l=>l.cards);
      assert.equal(cards.filter(speech).length,6);
      assert.equal(new Set(cards.filter(speech).map(speech)).size,6);
      assert.ok(!cards.some((c,i)=>speech(c)&&cards[i+1]&&speech(cards[i+1])));
      assert.ok(cards.filter(sentence).length>=3&&cards.filter(type).length>=3);
      for(const c of cards){
        const [prompt,key,hint,m]=c,id=m.taskId;
        assert.ok(prompt&&key&&hint&&!hint.includes('TODO'),id);
        assert.ok(skills.includes(m.skill),id);
        if(!m.kind){
          assert.match(key,/^[a-z]+$/i,id);
          assert.ok(!new RegExp('\\b'+key+'\\b','i').test(prompt+' '+hint),id+' copies the answer');
        }else if(m.kind===4){
          assert.match(key,/^[a-z]+(?: [a-z]+){1,7}$/i,id);
          assert.equal(m.options.join(' '),key);
        }else{
          if(m.kind===1)assert.equal(prompt.split('___').length,2,id);
          assert.ok(m.options.includes(key)&&m.options.length>=2&&m.options.length<=4,id);
          assert.equal(new Set(m.options).size,m.options.length,id);
          if(m.skill==='listen')assert.ok(m.spoken&&m.options.length===3,id);
        }
        const input=m.kind?'pick':'key',parts=!m.kind?[...key]:m.kind===4?key.split(' '):[key];
        let ex=openExercise(c),last;
        for(const part of parts){
          last=ex.input(input,part);
          if(!last.result)ex=openExercise(c,ex.snapshot());
        }
        assert.equal(last.result?.clean,true,id);
        assert.equal(ex.input(input,parts.at(-1)),null);
      }
    }
  });
  test('section '+n+': 200 draws per topic and cup, covered lessons, real sentences and only studied cards',()=>{
    for(const theme of themes){
      const all=coach.lessons(theme).flatMap(l=>l.cards),size=theme.cup?7:5;
      for(let i=0;i<200;i++){
        const draw=coach.draw(theme,mix);
        assert.equal(draw.length,3*size);assert.equal(new Set(draw).size,draw.length);
        const picked=draw.map(k=>all[k]);
        const tasks=picked.map(([q,a,,m])=>JSON.stringify([q,a,m.kind,m.spoken]));
        assert.equal(new Set(tasks).size,picked.length,theme.name);
        assert.deepEqual(new Set(picked.map(c=>c[3].skill)),new Set(skills));
        for(let offset=0;offset<draw.length;offset+=size){
          const period=picked.slice(offset,offset+size);
          assert.ok(period.some(sentence)&&period.some(type));
          assert.equal(period.filter(speech).length,1);
          assert.ok(!speech(period[0])&&!speech(period.at(-1)));
        }
        if(theme.cup)for(const topic of themes.slice(0,-1)){
          const studied=topic.lessons.flatMap(l=>l.cards);
          const found=picked.filter(c=>studied.includes(c));
          assert.ok(found.length>=2&&found.some(sentence)&&found.some(c=>!sentence(c)));
        }
        else for(const lesson of theme.lessons)assert.ok(picked.some(c=>lesson.cards.includes(c)));
      }
    }
  });
}
