// Public starter route. Original cards only; no import from a local course.
function firstCareer(){
  const themes=[
    {name:'Знакомство и животные',sets:[
      'привет:hello|друг:friend|имя:name|да:yes|нет:no',
      'кот:cat|собака:dog|птица:bird|рыба:fish|волк:wolf',
      'мама:mum|папа:dad|мальчик:boy|девочка:girl|команда:team',
      'медведь:bear|лиса:fox|утка:duck|заяц:hare|лягушка:frog']},
    {name:'Животные и их приметы',sets:[
      'корова:cow|лошадь:horse|свинья:pig|овца:sheep|коза:goat',
      'лев:lion|тигр:tiger|слон:elephant|обезьяна:monkey|зебра:zebra',
      'маленький:small|большой:big|белый:white|чёрный:black|красный:red',
      'хвост:tail|нос:nose|ухо:ear|глаз:eye|лапа:paw']},
    {name:'Кто здесь есть?',lessons:[
      {title:'Один или несколько?',tip:'Кот: a cat → There is a cat. Собаки: dogs → There are dogs. Один — is, несколько — are.',tasks:[
        ['Здесь есть кот. There ___ a cat.','is',['is','are']],
        ['Здесь есть собаки. There ___ dogs.','are',['is','are']],
        ['Здесь есть утка.','There is a duck'],['Тигр','tiger'],['Здесь есть тигры.','There are tigers']
      ]},
      {title:'Кого здесь нет?',tip:"Кота нет: There isn't a cat. Собак нет: There aren't any dogs. Запомни aren't any вместе.",tasks:[
        ['Кота нет. There ___ a cat.',"isn't",['is',"isn't"]],
        ['Собак нет. There ___ any dogs.',"aren't",['are',"aren't"]],
        ['Льва нет.',"There isn't a lion"],['Лягушка','frog'],['Лягушек нет.',"There aren't any frogs"]
      ]},
      {title:'Сколько животных?',tip:'1 — one · 2 — two · 3 — three. Один лев: There is one lion. Две утки: There are two ducks.',tasks:[
        ['Один медведь. There is ___ bear.','one',['one','two','three']],
        ['Две утки. There ___ two ducks.','are',['is','are']],
        ['Здесь три козы.','There are three goats'],['Число 2 по-английски','two'],['Здесь один лев.','There is one lion']
      ]}
    ]}
  ];
  function state(){
    const s=club.junior??={unit:0,step:0};
    // The last release marked a completed second match as the end of the route.
    if(s.finished&&s.unit+1<themes.length){
      s.unit++;s.step=0;delete s.finished;delete s.retry;
      s.note='Прошлые матчи засчитаны. Теперь составим предложения о знакомых животных.';
    }
    return s;
  }
  const series=s=>(themes[s.unit].lessons||themes[s.unit].sets).length;
  const board=$('coach'),main=document.querySelector('main');
  let trainingKey='';
  function label(){
    const s=state();
    if(s.finished)return 'Открыть свободную игру';
    if(s.review)return 'Разобрать 5 заданий';
    if(s.step<series(s))return `Тренировка ${s.step+1} из ${series(s)}`;
    return s.step===series(s)?(s.retry?'Реванш':'Начать матч'):`Период ${s.step-series(s)+1} из 3`;
  }
  function locationMark(value){
    try{history.replaceState({...history.state,junior:value},'')}catch{}
  }
  function plan(){
    const s=state();
    const lessons=themes[s.unit].lessons;
    if(lessons)return lessons.flatMap(({tasks,tip},k)=>tasks.map(([prompt,en,choices],i)=>{
      const kind=choices?1:en.includes(' ')?4:0;
      const options=choices||en.split(' ');
      return [prompt,en,kind?tip:'Ответ: '+en,{kind,taskId:`junior:${s.unit}:${k}:${i}`,...(kind?{options}:{})}];
    }));
    return themes[s.unit].sets.flatMap((set,k)=>set.split('|').map((pair,i)=>{
      const [ru,en]=pair.split(':');
      return [ru,en,'Ответ: '+en,{kind:0,taskId:`junior:${s.unit}:${k}:${i}`}];
    }));
  }
  function cards(){
    const s=state(),all=plan();
    if(s.review&&!themes[s.unit].lessons)return s.review.map(i=>all[i]);
    const count=series(s);
    const offset=(s.step<count?s.step:s.step-count)*5;
    const list=s.review?s.review.map(i=>all[i]):s.step<count?all.slice(offset,offset+5):s.draw.slice(offset,offset+5).map(i=>all[i]);
    if(themes[s.unit].lessons)return list.map(([prompt,answer,hint,meta])=>{
      if(!meta.options)return [prompt,answer,hint,meta];
      const options=shuffle([...meta.options]);
      if(meta.kind===4&&options.join(' ')===answer)options.push(options.shift());
      return [prompt,answer,hint,{...meta,options}];
    });
    return list.map(([ru,en,hint,info],i)=>{
      // Teach the spelling before asking for recall. No timeout on the prompt.
      if(s.step<count&&i%2===0)return [`${ru} · ${en}`,en,hint,info];
      if(i%2===0)return [ru,en,hint,info];
      const options=shuffle([en,...list.filter(c=>c[1]!==en).slice(0,2).map(c=>c[1])]);
      return [ru,en,hint,{...info,kind:1,options}];
    });
  }
  function free(){
    board.close();trainingKey='';locationMark(false);
    main.classList.remove('junior');$('cupExit').textContent='← Тренировки';
    topic=club.topic;$('topic').value=String(topic);start(club.mode);
  }
  function show(){
    const s=state(),count=series(s);trainingKey='';locationMark('board');
    cup?.close();resetArena(0,true);Activities.clear();main.classList.add('junior');
    $('coachTitle').textContent=`Тема ${s.unit+1} · ${themes[s.unit].name}`;
    $('coachTrack').textContent=`Подготовка ${Math.min(s.step,count)}/${count}  →  Матч · 3 периода`;
    $('coachTrack').style.setProperty('--done',Math.min(s.step,count)*100/count+'%');
    $('coachNote').textContent=storageProblem||s.note||'Сыграй четыре короткие тренировки. Потом — матч с «Полярными волками» на знакомых словах.';
    const words=$('coachWords');
    words.hidden=s.finished||(!s.review&&s.step>=series(s));
    if(!words.hidden){
      const list=plan();
      const batch=s.review?s.review.map(i=>list[i]):list.slice(s.step*5,s.step*5+5);
      const lesson=themes[s.unit].lessons?.[s.step];
      words.textContent=lesson?lesson.title+' '+lesson.tip:themes[s.unit].lessons?
        'Сначала вспомним трудные задания. Затем сыграем реванш.':batch.map(([ru,en])=>en+' — '+ru).join('   ·   ');
    }
    const resume=s.period||club.matches[key()];
    if(resume&&!storageProblem){
      const n=(resume.done??resume.current)+1;
      $('coachNote').textContent=s.period?'Матч с «Полярными волками». Период '+(s.step-series(s)+1)+' из 3. Задание '+n+' из 5.':'Ты остановился на задании '+n+' из 5. Продолжай с этого места.';
    }
    $('coachGo').textContent=(resume?'Продолжить · ':'')+label()+' →';
    $('coachFree').hidden=!!s.finished;
    if(!board.open)board.showModal();
    $('coachGo').focus();
  }
  function key(){const s=state();return `junior:${s.unit}:${s.review?'retry':s.step}`}
  function completed(){
    const s=state();
    if(s.review){delete s.review;s.step=series(s);s.retry=true;s.note='Разбор завершён. Сыграй ещё раз — повторять подготовку не нужно.'}
    else{
      s.step++;
      s.note=s.step===series(s)?'Подготовка завершена! В каждом периоде — три задания в атаке и два в защите. Для зачёта ответь самостоятельно на 12 из 15.':`Тренировка ${s.step} из ${series(s)} завершена. До матча ещё ${series(s)-s.step}.`;
    }
    s.note+=' Награда: +'+scoring.summary().total+' ★';
    locationMark('board');
  }
  function play(){
    const s=state();if(s.finished)return free();
    board.close();main.classList.add('junior');locationMark('play');
    if(s.review||s.step<series(s)){
      trainingKey=key();start(s.review||s.step%2===0?2:5);
      $('title').textContent=label();$('explain').textContent=themes[s.unit].lessons?'Выбери слово или собери предложение по порядку.':'Собери слово по буквам или выбери перевод. После четырёх тренировок — матч.';
      return;
    }
    trainingKey='';
    s.draw??=shuffle(plan().map((_,i)=>i));
    const period=s.step-series(s)+1;
    const saved=s.period??={done:0,faults:[],cards:cards()};
    $('cupExit').textContent='← К тренеру';
    playCupPeriod({period,saved,cards:saved.cards,prior:s.score,exit:show,
      checkpoint(snapshot,score){
        if(s.period!==saved)return;
        Object.assign(saved,snapshot,{score});
        if(snapshot.done===5){
          s.score=score;s.wrong??=[];
          for(const i of snapshot.faults)s.wrong.push(s.draw[(period-1)*5+i]);
          delete s.period;
          const result=`Локомотив ${score.home}:${score.away} Полярные волки`;
          if(period<3){s.step++;s.note=`Перерыв после ${period}-го периода. ${result}.`}
          else{
            const clean=15-s.wrong.length;
            const title=score.home===score.away?'Ничья':score.home>score.away?'Победа!':'Поражение';
            s.note=`${title} ${result}. Самостоятельно: ${clean}/15. `;
            if(!s.retry)records['junior:matches']=(records['junior:matches']||0)+1;
            if(clean<12){
              s.review=[...new Set([...s.wrong,...s.draw])].slice(0,5);
              s.note+='Нужно 12. Разбери трудные задания и сыграй реванш.';
            }else if(s.unit+1<themes.length){
              s.note+='Тема пройдена! Следующая цель — подготовка к новому матчу.';
              s.step=0;s.unit++;delete s.retry;
            }else{s.finished=true;s.note+='Все доступные темы пройдены! Можно продолжить в свободной игре.'}
            delete s.draw;delete s.score;delete s.wrong;
          }
          locationMark('board');
        }
        if(!persistClub(club))$('cupSave').textContent=storageProblem;
      },onBreak:show});
  }
  $('coachGo').onclick=play;$('coachFree').onclick=free;
  $('coachBack').onclick=show;
  board.oncancel=e=>{e.preventDefault();free()};
  return {show,play,completed,cards,get training(){return trainingKey}};
}
