'use strict';
// The compiler is the executable specification for ice-course/1. No input code runs.
const fs=require('node:fs');
const path=require('node:path');
const base=path.resolve(__dirname,'..');
function compile(doc){
  const fail=(p,msg)=>{throw new Error(`${p}: ${msg}`)};
  function object(v,p,keys){
    if(!v||Array.isArray(v)||typeof v!=='object')fail(p,'ожидается объект');
    if(keys)for(const k of Object.keys(v))if(!keys.includes(k))fail(`${p}.${k}`,'неизвестное поле');
  }
  function text(v,p,max=240){
    if(typeof v!=='string'||!v.trim()||v!==v.trim()||v.length>max||/[<>\u0000-\u001f]/.test(v))fail(p,`нужен текст без разметки, до ${max} символов`);
    return v;
  }
  function list(v,p,min=1){if(!Array.isArray(v)||v.length<min)fail(p,`ожидается список, минимум ${min}`);return v}
  function id(v,p){if(typeof v!=='string'||!/^[a-z][a-z0-9.-]{0,79}$/.test(v))fail(p,'неверный ID');return v}
  function unique(set,v,p){id(v,p);if(set.has(v))fail(p,`повтор ID ${v}`);set.add(v)}
  object(doc,'course',['format','id','revision','title','source','vocabulary','grammar','skills','units']);
  if(doc.format!=='ice-course/1')fail('format','ожидается ice-course/1');
  id(doc.id,'id');text(doc.title,'title',100);
  if(!Number.isSafeInteger(doc.revision)||doc.revision<1)fail('revision','нужна положительная целая версия');
  object(doc.source,'source',['book','basis','reference']);
  text(doc.source.book,'source.book');text(doc.source.reference,'source.reference',500);
  if(!['outline','verified','original'].includes(doc.source.basis))fail('source.basis','outline / verified / original');
  const refs=new Set(),words=new Map(),units=new Set(),lessons=new Set(),tasks=new Set(),sections=[];
  for(const w of list(doc.vocabulary,'vocabulary',0)){
    object(w,'vocabulary[]',['id','en','ru','forms']);unique(refs,w.id,'vocabulary.id');
    if(!w.id.startsWith('lex.'))fail(w.id,'нужен префикс lex.');
    text(w.en,w.id+'.en',60);text(w.ru,w.id+'.ru');words.set(w.id,w.en);
    if(w.forms!==undefined){object(w.forms,w.id+'.forms');for(const [k,v] of Object.entries(w.forms)){id(k,w.id+'.forms');text(v,w.id+'.forms.'+k,60)}}
  }
  for(const g of list(doc.grammar,'grammar',0)){
    object(g,'grammar[]',['id','rule']);unique(refs,g.id,'grammar.id');
    if(!g.id.startsWith('gram.'))fail(g.id,'нужен префикс gram.');text(g.rule,g.id+'.rule');
  }
  for(const skill of list(doc.skills===undefined?[]:doc.skills,'skills',0)){
    object(skill,'skill',['id','description']);unique(refs,skill.id,'skill.id');
    if(!skill.id.startsWith('skill.'))fail(skill.id,'нужен префикс skill.');
    text(skill.description,skill.id+'.description');
  }
  for(const u of list(doc.units,'units')){
    object(u,'unit',['id','title','reference','lessons']);unique(units,u.id,'unit.id');
    text(u.title,u.id+'.title',80);text(u.reference,u.id+'.reference');
    for(const l of list(u.lessons,u.id+'.lessons')){
      object(l,'lesson',['id','title','objective','intro','requires','targets','tasks']);
      const p=id(l.id,'lesson.id');
      for(const r of list(l.requires,p+'.requires',0))if(!lessons.has(r))fail(p,`нет предшествующего урока ${r}`);
      unique(lessons,p,'lesson.id');text(l.title,p+'.title',80);text(l.objective,p+'.objective');text(l.intro,p+'.intro',400);
      const targets=new Set(),used=new Set();
      for(const target of list(l.targets,p+'.targets')){
        unique(targets,target,p+'.targets');if(!refs.has(target))fail(p,`нет цели ${target} в словаре или грамматике`);
      }
      const cards=list(l.tasks,p+'.tasks',3).map(t=>{
        object(t,p+'.tasks[]',['id','kind','target','prompt','answer','options','hint','spoken']);unique(tasks,t.id,p+'.tasks.id');
        const q=p+'/'+t.id;
        if(!targets.has(t.target))fail(q,`не объявлена цель ${t.target}`);used.add(t.target);
        const kind=new Map([['type',0],['choose',2],['listen',2],['gap',1],['order',4]]).get(t.kind);
        if(kind===undefined)fail(q,'неподдерживаемый формат '+t.kind);
        const prompt=text(t.prompt,q+'.prompt',120);
        const answer=text(t.answer===undefined?words.get(t.target):t.answer,q+'.answer',60);
        const m={kind,taskId:t.id,target:t.target,skill:t.kind};
        if(t.kind==='listen')m.spoken=text(t.spoken,q+'.spoken',180);
        else if(t.spoken!==undefined)fail(q,'spoken только для listen');
        if(kind===0||kind===4){
          if(t.options!==undefined)fail(q,'варианты не требуются');
          if(!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(answer))fail(q,'для клавиатуры и плиток — латиница и одиночные пробелы');
          if(kind===4){m.options=answer.split(' ');if(m.options.length>8||new Set(m.options).size<2)fail(q,'нужны 2–8 слов для сборки')}
        }else{
          const opts=list(t.options,q+'.options',2).map(v=>text(v,q+'.option',48));
          if(opts.length>4||new Set(opts.map(v=>v.toLowerCase())).size!==opts.length||!opts.includes(answer))fail(q,'нужно 2–4 разных варианта с правильным ответом');
          if(kind===1&&prompt.split('___').length!==2)fail(q,'нужен один пропуск ___');
          m.options=opts;
        }
        return [prompt,answer,t.hint===undefined?null:text(t.hint,q+'.hint'),m];
      });
      for(const r of targets)if(!used.has(r))fail(p,`нет упражнения для ${r}`);
      // No padding or discarded cards: 6 -> 3+3; 8 -> 5+3; 9 -> 5+4.
      const batches=[];
      while(cards.length){const n=[7,5,4,3].find(n=>cards.length===n||cards.length>=n+3);batches.push(cards.splice(0,n))}
      batches.forEach((items,i)=>sections.push({name:`${u.title} · ${l.title}`+(batches.length>1?` (${i+1}/${batches.length})`:''),
        unit:u.id,lesson:p,objective:l.objective,intro:i===0?l.intro:'',items}));
    }
  }
  return {id:doc.id,revision:doc.revision,title:doc.title,sections};
}
function render(html,course){
  const marker='<script src="app/session/arena.js?';
  if(!html.includes(marker))throw Error('Не найдена точка входа арены');
  const data=JSON.stringify(course).replaceAll('<','\\u003c');
  return html.replace(marker,()=>`<link rel="stylesheet" href="tools/course.css"><script type="application/json" id="course-pack">${data}</script><script src="tools/course-tracks.js"></script><script src="tools/course-runtime.js"></script>${marker}`);
}
module.exports={compile,render};
if(require.main===module){
  try{
    const [, ,cmd,file]=process.argv;
    if(!file||!['check','build'].includes(cmd))throw Error('node tools/course.cjs check|build путь.json');
    const doc=JSON.parse(fs.readFileSync(file,'utf8'));
    const pack=compile(doc);
    console.log(`${pack.title} · ${doc.source.basis} · разделов: ${doc.units.length}, уроков: ${doc.units.flatMap(u=>u.lessons).length}, серий: ${pack.sections.length}, заданий: ${pack.sections.flatMap(s=>s.items).length}`);
    if(cmd==='build'){
      const output=path.join(base,'course.local.html');
      fs.writeFileSync(output,render(fs.readFileSync(path.join(base,'index.html'),'utf8'),pack));
      console.log(output);
    }
  }catch(e){console.error(e.message);process.exitCode=1}
}
