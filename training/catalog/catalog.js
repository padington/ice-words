// Mounted only from ?debug&lessons. Reuse actual coach hands, inputs and rink;
// never copy the child's profile or create a completion in the club ledger.
function openLessonCatalog(catalogue){
  'use strict';
  const main=document.querySelector('main');
  const index=document.createElement('div'),bar=document.createElement('div');
  index.id='studyIndex';bar.id='studyBar';bar.hidden=true;
  document.body.prepend(index);main.prepend(bar);
  document.body.classList.add('study-lab');
  index.innerHTML=`
    <div class="study-head">
      <div><a href="?debug">← Инструменты</a><h1>Учебная программа</h1></div>
      <a class="study-test" href="?debug&coach&board">Пройти в тестовом профиле →</a>
    </div>
    <div id="studyStats"></div>
    <div class="study-filters">
      <label>Раздел<select id="studySection"></select></label>
      <label>Тема или кубок<select id="studyTheme"></select></label>
      <label>По всей программе<input id="studySearch" type="search" placeholder="Вопрос, слово или ID" autocomplete="off"></label>
    </div>
    <div id="studyBody">
      <div id="studyStages"></div>
      <div class="study-sheet">
        <div class="study-line"><h2 id="studyTitle"></h2><button id="studyReroll">Другая раздача</button></div>
        <p id="studyTip"></p>
        <div id="studyCards"></div>
      </div>
    </div>`;
  bar.innerHTML=`
    <button id="studyBack">← К списку</button><span id="studyPosition"></span>
    <button id="studyPrev" aria-label="Предыдущий вопрос">←</button>
    <button id="studyNext" aria-label="Следующий вопрос">→</button>
    <button id="studyReveal" aria-expanded="false" aria-controls="studyAnswer">Ответ</button>
    <div hidden id="studyAnswer"></div>`;
  const node=(tag,text,cls)=>{
    const el=document.createElement(tag);el.textContent=text;
    if(cls)el.className=cls;
    return el;
  };
  const field=$('studySearch'),section=$('studySection'),theme=$('studyTheme');
  const stages=$('studyStages'),list=$('studyCards'),answer=$('studyAnswer');
  const parse=(key,defaultValue=0)=>{
    const n=Number(gameParams.get(key));
    return Number.isSafeInteger(n)&&n>0?n:defaultValue;
  };
  let seed=parse('seed',1),groups=[],rounds=[],active,position=0,playing=false;
  let fromList=false,lastFocus=null;
  const labels={type:'Набор',gap:'Пропуск',choose:'Выбор',listen:'На слух',order:'Сборка'};
  const kind=([prompt,,,m])=>labels[m.skill]||(!m.kind?'Набор':m.kind===4?'Сборка':prompt.includes('___')?'Пропуск':'Выбор');
  const normalize=s=>s.toLowerCase().replaceAll('ё','е').replace(/[’‘]/g,"'");
  function load(){
    // A shared URL recreates the same sample, including the order of options.
    let value=seed>>>0;
    groups=catalogue(items=>{
      for(let i=items.length-1;i>0;i--){
        value=(Math.imul(value,1664525)+1013904223)>>>0;
        const j=value%(i+1);
        [items[i],items[j]]=[items[j],items[i]];
      }
      return items;
    });
    const ids=new Set();
    let lessons=0,cups=0;
    rounds=[];
    for(const group of groups){
      if(group.cup)cups++;
      const add=(id,title,cards,tip,period=0)=>{
        const round={group,id,title,cards,tip,period};
        rounds.push(round);
        return round;
      };
      group.lessons.forEach((l,i)=>{
        lessons++;
        for(const c of l.cards)ids.add(c[3].taskId);
        add('t'+(i+1),l.title,l.cards,l.tip);
      });
      group.periods.forEach((cards,i)=>{
        const total=cards.length*3;
        add('p'+(i+1),(group.cup?'Кубок':'Матч')+' · Период '+(i+1),cards,
          'Пример раздачи № '+seed+'. Для зачёта — '+Math.ceil(total*.8)+' из '+total+' самостоятельно.',i+1);
      });
      add('review','Разбор · пример',group.periods[0].slice(0,5),
        'Здесь пример из пяти заданий. В игре тренер подбирает их по ошибкам в матче.');
    }
    const count=new Set(groups.map(g=>g.section)).size;
    $('studyStats').textContent=count+' разделов   /   '+lessons+' тренировок   /   '+(groups.length-cups)+' матча   /   '+cups+' кубков   /   '+ids.size+' разных заданий';
  }
  function locate(unit,id){
    const group=groups[unit]||groups[0];
    return rounds.find(r=>r.group===group&&r.id===id)||rounds.find(r=>r.group===group);
  }
  function fillSections(){
    section.replaceChildren();
    for(const [n,title] of new Map(groups.map(g=>[g.section,g.sectionName])))
      section.add(new Option(n+'. '+title,n));
  }
  function setTopic(){
    section.value=String(active.group.section);
    theme.replaceChildren();
    for(const g of groups)if(g.section===active.group.section)
      theme.add(new Option(g.name,g.unit));
    theme.value=String(active.group.unit);
  }
  const route=(includeQuestion=false)=>{
    const url=new URL(location.href);
    url.hash='';
    url.search='?debug&lessons&unit='+active.group.unit+'&round='+active.id+'&seed='+seed;
    if(includeQuestion)url.search+='&q='+(position+1);
    return url;
  };
  function mark(push=false){
    const url=route(playing);
    if(location.href!==url.href)history[push?'pushState':'replaceState']({study:playing},'',url);
  }
  function details([,key,hint,m],container){
    if(m.spoken)container.append(node('div','Запись: '+m.spoken));
    if(m.options)container.append(node('div','Варианты: '+m.options.join(' · ')));
    container.append(node('b','Ответ: '+key));
    if(hint)container.append(node('div','Подсказка: '+hint));
    container.append(node('code',m.taskId));
  }
  function row(r,i,search){
    const card=r.cards[i],item=node('div','','study-row');
    const button=node('button','','study-open');
    const prompt=node('span',card[0]);
    prompt.append(node('small',kind(card)+' · '+card[3].taskId));
    if(search)prompt.prepend(node('small',r.group.section+'. '+r.group.name+' / '+r.title));
    button.append(node('b',String(i+1)),prompt,node('span','На лёд →'));
    button.onclick=()=>{lastFocus=button;begin(r,i,true)};
    const more=node('details','');
    more.append(node('summary','Ответ и подсказка'));
    details(card,more);item.append(button,more);list.append(item);
  }
  function render(){
    const text=normalize(field.value.trim());
    list.replaceChildren();stages.replaceChildren();
    $('studyReroll').hidden=!!text||active.id.startsWith('t');
    $('studyBody').classList.toggle('study-found',!!text);
    if(text){
      const seen=new Set();
      for(const r of rounds){
        if(!r.id.startsWith('t'))continue;
        r.cards.forEach(([prompt,key,,m],i)=>{
          if(seen.has(m.taskId)||!normalize([r.group.name,r.title,prompt,key,m.spoken,m.taskId,...(m.options||[])].join(' ')).includes(text))return;
          seen.add(m.taskId);row(r,i,true);
        });
      }
      $('studyTitle').textContent='Найдено: '+seen.size;
      $('studyTip').textContent=seen.size?'Показаны задания без повторов в матчах.':'Попробуй другое слово или номер задания.';
      return;
    }
    for(const r of rounds.filter(r=>r.group===active.group)){
      const b=node('button','');
      b.dataset.round=r.id;
      b.append(node('span',r.id[0]==='t'?r.id.slice(1):r.period?'П'+r.period:'↻'),node('span',r.title),node('small',r.cards.length));
      b.setAttribute('aria-pressed',String(r===active));
      b.onclick=()=>select(r);
      stages.append(b);
    }
    $('studyTitle').textContent=active.title;
    $('studyTip').textContent=active.tip;
    active.cards.forEach((_,i)=>row(active,i,false));
  }
  function select(r){
    active=r;field.value='';lastFocus=null;
    setTopic();render();mark();
  }
  function reveal(open){
    answer.hidden=!open;
    $('studyReveal').setAttribute('aria-expanded',String(open));
    answer.replaceChildren();
    if(open)details(active.cards[position],answer);
  }
  function onQuestion(i){
    position=i;
    $('studyPosition').textContent=active.group.section+'. '+active.group.name+' / '+active.title+' · '+(i+1)+' из '+active.cards.length;
    $('studyPrev').disabled=i===0;
    $('studyNext').disabled=i===active.cards.length-1;
    reveal(false);mark();
  }
  function begin(r,i,push=false){
    active=r;playing=true;position=i;
    index.hidden=true;main.hidden=false;bar.hidden=false;main.classList.add('junior');
    if(push){mark(true);fromList=true}
    const hand=structuredClone(active.cards);
    club.junior={unit:r.group.unit,review:r.id==='review'};
    review.cards=()=>hand;review.offset=i;
    cup?.close();
    onQuestion(i);
    if(r.period){
      playCoachPeriod({period:r.period,saved:{done:i,faults:[]},cards:hand,
        checkpoint:()=>{},exit:back,onBreak:back});
    }else{
      start(r.id==='review'?2:r.group.unit===0?3:Number(r.id.slice(1))%2?2:5);
      $('title').textContent=r.title;
    }
    window.scrollTo(0,0);
  }
  function show(){
    playing=false;cup?.close();resetArena(0,true);Activities.clear();
    bar.hidden=true;main.hidden=true;index.hidden=false;
    if(!field.value){setTopic();if(!lastFocus?.isConnected)render()}
    if(lastFocus?.isConnected){
      const target=field.value?lastFocus:list.querySelectorAll('.study-open')[position];
      target?.focus();
    }
    mark();
  }
  function back(){
    if(fromList){fromList=false;busy=true;history.back()}
    else show();
  }
  const review={show:back,training:'inspection',onQuestion};
  section.onchange=()=>select(locate(groups.find(g=>g.section===Number(section.value)).unit));
  theme.onchange=()=>select(locate(Number(theme.value)));
  field.oninput=render;
  $('studyReroll').onclick=()=>{seed++;load();select(locate(active.group.unit,active.id))};
  $('studyPrev').onclick=()=>{if(position>0)begin(active,position-1)};
  $('studyNext').onclick=()=>{if(position+1<active.cards.length)begin(active,position+1)};
  $('studyReveal').onclick=()=>reveal(answer.hidden);
  $('studyBack').onclick=back;
  addEventListener('popstate',()=>{
    fromList=false;
    const params=new URLSearchParams(location.search);
    active=locate(Number(params.get('unit')),params.get('round'));
    const n=Number(params.get('q'));
    if(n>0&&active.cards[n-1]){fromList=true;begin(active,n-1)}
    else show();
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&playing)back()});
  try{load()}catch(e){
    index.replaceChildren(node('h1','Не удалось открыть программу'),node('p',e.message));
    return {show(){}};
  }
  fillSections();
  active=locate(parse('unit'),gameParams.get('round'));
  setTopic();render();
  const q=parse('q');
  // The arena installs this controller before opening an individual question.
  review.show=()=>{
    review.show=back;
    if(q&&active.cards[q-1])begin(active,q-1);
    else show();
  };
  return review;
}
