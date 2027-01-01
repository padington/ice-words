const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const ctx={window:{}};
vm.runInNewContext(fs.readFileSync(require.resolve('../training/lessons/week.js'),'utf8'),ctx);
const plan=ctx.window.WeekPlan,lessons=plan.flatMap(t=>t.lessons),skills=['type','choose','gap','listen','order'];
test('week: public cards are playable, uniquely identified and staged with the coach',()=>{
  assert.deepEqual(Array.from(plan,t=>t.lessons.length),[3,3,5,5]);
  const ids=new Set();
  for(const lesson of lessons){
    assert.ok(lesson.title&&lesson.tip);
    assert.deepEqual(Array.from(lesson.cards,c=>c[3].skill),skills);
    for(const [prompt,answer,hint,m] of lesson.cards){
      assert.ok(prompt&&answer&&hint&&m.taskId);ids.add(m.taskId);
      if(!m.kind)assert.match(answer,/^[a-z]+$/i);
      else if(m.kind===4)assert.equal(m.options.join(' '),answer);
      else assert.equal(m.options.filter(x=>x===answer).length,1);
      if(m.skill==='listen')assert.ok(m.spoken);
    }
  }
  assert.equal(ids.size,80);
  for(const file of ['index.html','.github/scripts/stage.cjs'])assert.ok(fs.readFileSync(require.resolve('../'+file),'utf8').includes('week.js'));
});
test('week: complete lesson coverage, every period includes all five skills and no duplicates',()=>{
  for(let seed=0;seed<30;seed++){
    const rotate=a=>a.slice(seed%a.length).concat(a.slice(0,seed%a.length));
    for(const theme of [...plan,{lessons,cup:true}]){
      const ids=ctx.weekDraw(theme.lessons,theme.cup,rotate),n=theme.cup?7:5;
      assert.equal(ids.length,3*n);assert.equal(new Set(ids).size,ids.length);
      const cards=theme.lessons.flatMap(l=>l.cards);
      assert.equal(new Set(ids.map(i=>Math.floor(i/5))).size,theme.lessons.length);
      for(let p=0;p<3;p++)assert.equal(new Set(ids.slice(n*p,n*p+n).map(i=>cards[i][3].skill)).size,5);
      if(theme.cup)for(let i=1;i<=4;i++){
        const selected=ids.map(k=>cards[k][3]).filter(m=>m.taskId.startsWith('week-'+i+'-'));
        assert.ok(selected.some(m=>m.skill==='order')&&selected.some(m=>m.skill!=='order'));
      }
    }
  }
});
