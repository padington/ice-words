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
    ]},
    {name:'Числа и жизнь волков',periodSize:7,lessons:[
      {title:'Считаем до шести.',tip:'4 — four · 5 — five · 6 — six. Один волк — one wolf, два волка — two wolves.',tasks:[
        ['Четыре волка. There are ___ wolves.','four',['three','four','five']],
        ['Число 5 по-английски','five'],['Здесь шесть волков.','There are six wolves'],
        ['Один волк. One ___.','wolf',['wolves','wolf']],['Число 4 по-английски','four']
      ]},
      {title:'Считаем до девяти.',tip:'7 — seven · 8 — eight · 9 — nine. Стая — a pack. Волки живут стаями — Wolves live in packs.',tasks:[
        ['Число 7 по-английски','seven'],['Восемь волков. ___ wolves.','eight',['five','eight','nine']],
        ['Здесь девять волков.','There are nine wolves'],['Стая волков. A ___ of wolves.','pack',['team','pack']],
        ['Волки живут стаями.','Wolves live in packs']
      ]},
      {title:'Считаем до двенадцати.',tip:'10 — ten · 11 — eleven · 12 — twelve. Волчонок — a pup. Волчата — pups.',tasks:[
        ['Число 10 по-английски','ten'],['Одиннадцать волков. ___ wolves.','eleven',['eleven','twelve','ten']],
        ['Здесь двенадцать волков.','There are twelve wolves'],['Волчонок по-английски','pup'],
        ['Здесь пять волчат.','There are five pups']
      ]},
      {title:'Читаем о стае.',tip:'Вспомни: one wolf, two wolves. Сосчитай взрослых волков и волчат вместе. Всего — in all.',tasks:[
        ['There are four wolves and two pups. Сколько всего?','six',['two','six','four']],
        ['There are seven wolves and one pup. Сколько всего?','eight',['nine','seven','eight']],
        ['Три волка. Three ___.','wolves',['wolves','wolf']],
        ['There are two pups. Сколько волчат? Напечатай число словом.','two'],
        ['Здесь один волк.','There is one wolf']
      ]}
    ],prior:[[2,10]]},
    {name:'Вопросы о животных',lessons:[
      {title:'Есть ли здесь кот?',tip:'There is a cat. → Is there a cat? Для нескольких — Are there any dogs? Начни вопрос с Is или Are.',tasks:[
        ['Здесь есть кот? ___ there a cat?','Is',['Is','Are']],
        ['Здесь есть собаки? ___ there any dogs?','Are',['Are','Is']],
        ['Здесь есть лев?','Is there a lion'],['Утка по-английски','duck'],
        ['Здесь есть утки?','Are there any ducks']
      ]},
      {title:'Короткий ответ.',tip:"Is there a wolf? → Yes, there is. / No, there isn't. Are there any wolves? → Yes, there are. / No, there aren't.",tasks:[
        ['Is there a wolf? Да. Yes, there ___.','is',['is','are']],
        ['Are there any cats? Нет. No, there ___.',"aren't",["isn't","aren't"]],
        ['Здесь есть волк?','Is there a wolf'],['Лев по-английски','lion'],
        ['Is there a duck? Нет. No, there ___.',"isn't",["isn't","aren't"]]
      ]},
      {title:'Спроси, сколько их.',tip:'Сколько здесь волков? How many wolves are there? Сначала How many, а дальше животное во множественном числе.',tasks:[
        ['Сколько здесь кошек? How ___ cats are there?','many',['many','any']],
        ['Сколько здесь собак? How many dogs ___ there?','are',['is','are']],
        ['Сколько здесь волков?','How many wolves are there'],
        ['How many pups are there? There are three pups. Напечатай число словом.','three'],
        ['Сколько здесь тигров?','How many tigers are there']
      ]}
    ]},
    // Indices into the original, already trained decks. Never sample an unseen item.
    {name:'Животные · кубок раздела',cup:true,periodSize:7,lessons:[],prior:[
      [0,1],[0,7],[0,9],[0,16], [1,4],[1,6],[1,11],[1,15],
      [2,0],[2,2],[2,6],[2,9],[2,12], [3,2],[3,5],[3,10],[3,15],
      [4,2],[4,6],[4,10],[4,14]
    ]}
  ];
  function state(){
    const s=club.junior??={unit:0,step:0};
    // A previous release may have ended at an earlier theme.
    if(s.finished&&s.unit+1<themes.length){
      s.unit++;s.step=0;delete s.finished;delete s.retry;
      s.note=themes[s.unit].cup?'Все пять тем зачтены. Для кубка нужно 17 из 21 без помощи.':'Прошлые матчи засчитаны. Впереди новая тема!';
    }
    return s;
  }
  const series=s=>(themes[s.unit].lessons||themes[s.unit].sets).length;
  const periodSize=s=>themes[s.unit].periodSize||5;
  const board=$('coach'),main=document.querySelector('main');
  let trainingKey='';
  function label(){
    const s=state();
    if(s.finished)return 'Повторить задания кубка';
    if(themes[s.unit].cup&&!s.step&&!s.retry&&!s.review)return 'Начать кубок';
    if(s.practice)return 'Повторение';
    if(s.review)return 'Разобрать 5 заданий';
    if(s.step<series(s))return `Тренировка ${s.step+1} из ${series(s)}`;
    return s.step===series(s)?(s.retry?'Реванш':'Начать матч'):`Период ${s.step-series(s)+1} из 3`;
  }
  function locationMark(value){
    try{history.replaceState({...history.state,junior:value},'')}catch{}
  }
  function plan(unit=state().unit){
    const s={unit};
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
  function deck(s){
    const all=plan(s.unit);
    for(const [unit,index] of themes[s.unit].prior||[])all.push(plan(unit)[index]);
    return all;
  }
  function cards(){
    const s=state(),all=deck(s);
    if(s.review&&!themes[s.unit].lessons)return s.review.map(i=>all[i]);
    const count=series(s);
    const size=s.step<count?5:periodSize(s);
    const offset=(s.step<count?s.step:s.step-count)*size;
    const list=s.review?s.review.map(i=>all[i]):s.step<count?all.slice(offset,offset+5):s.draw.slice(offset,offset+size).map(i=>all[i]);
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
    cup?.close();resetArena(0,true);Activities.clear();showClub();main.classList.add('junior');
    $('coachCup').hidden=!s.finished||!s.cupResult||!!storageProblem;
    $('coachTitle').textContent=`Тема ${s.unit+1} · ${themes[s.unit].name}`;
    $('coachTrack').textContent=`Подготовка ${Math.min(s.step,count)}/${count}  →  Матч · 3 периода`;
    if(themes[s.unit].cup){
      $('coachTitle').textContent=s.finished?'Раздел пройден!':'Кубок · Животные';
      $('coachTrack').textContent=s.finished?'5 тем · 18 тренировок · 1 кубок':`Пройдено тем: 5 из 5 · 3 периода по 7`;
    }
    $('coachTrack').style.setProperty('--done',count?Math.min(s.step,count)*100/count+'%':'100%');
    $('coachNote').textContent=storageProblem||s.note||'Сыграй четыре короткие тренировки. Потом — матч с «Полярными волками» на знакомых словах.';
    const words=$('coachWords');
    words.hidden=s.finished||(!s.review&&s.step>=series(s));
    if(!words.hidden){
      const list=deck(s);
      const batch=s.review?s.review.map(i=>list[i]):list.slice(s.step*5,s.step*5+5);
      const lesson=themes[s.unit].lessons?.[s.step];
      words.textContent=s.practice?'Пять заданий для закрепления. Кубок останется у тебя.':lesson?lesson.title+' '+lesson.tip:themes[s.unit].lessons?
        'Сначала вспомним трудные задания. Затем сыграем реванш.':batch.map(([ru,en])=>en+' — '+ru).join('   ·   ');
    }
    if(s.finished&&s.cupResult?.hard.length){
      const list=deck(s);
      words.hidden=false;
      words.textContent='Повторим: '+list.filter(c=>s.cupResult.hard.includes(c[3].taskId)).map(c=>c[1]).join(' · ');
    }
    const resume=s.period||club.matches[key()];
    if(resume&&!storageProblem){
      const n=(resume.done??resume.current)+1;
      $('coachNote').textContent=s.period?'Матч с «Полярными волками». Период '+(s.step-series(s)+1)+' из 3. Задание '+n+' из '+periodSize(s)+'.':'Ты остановился на задании '+n+' из 5. Продолжай с этого места.';
    }
    if(storageProblem&&s.finished)$('coachTitle').textContent='Не удалось сохранить результат';
    $('coachGo').textContent=(resume?'Продолжить · ':'')+label()+' →';
    $('coachFree').hidden=false;
    if(!board.open)board.showModal();
    $('coachGo').focus();
  }
  function key(){const s=state();return `junior:${s.unit}:${s.review?'retry':s.step}`}
  function completed(){
    const s=state();
    if(s.practice){
      delete s.practice;delete s.review;s.finished=true;
      s.note='Повторение завершено. Кубок уже засчитан.';
    }else if(s.review){delete s.review;s.step=series(s);s.retry=true;s.note='Разбор завершён. Сыграй ещё раз — повторять подготовку не нужно.'}
    else{
      s.step++;
      const rules=periodSize(s)===7?'В каждом периоде после двух сейвов — выход и бросок. Для зачёта нужно 17 из 21 без помощи.':'В каждом периоде — три задания в атаке и два в защите. Для зачёта ответь самостоятельно на 12 из 15.';
      s.note=s.step===series(s)?'Подготовка завершена! '+rules:`Тренировка ${s.step} из ${series(s)} завершена. До матча ещё ${series(s)-s.step}.`;
    }
    s.note+=' Награда: +'+scoring.summary().total+' ★';
    locationMark('board');
  }
  function play(){
    const s=state();
    if(s.finished){
      const list=deck(s),hard=s.cupResult?.hard||[];
      const ids=shuffle(list.map((_,i)=>i));
      s.review=ids.sort((a,b)=>Number(hard.includes(list[b][3].taskId))-Number(hard.includes(list[a][3].taskId))).slice(0,5);
      s.practice=true;delete s.finished;
    }
    board.close();main.classList.add('junior');locationMark('play');
    if(s.review||s.step<series(s)){
      trainingKey=key();start(s.review||s.step%2===0?2:5);
      $('title').textContent=label();$('explain').textContent=themes[s.unit].lessons?'Выбери слово или собери предложение по порядку.':'Собери слово по буквам или выбери перевод. После четырёх тренировок — матч.';
      return;
    }
    trainingKey='';
    const size=periodSize(s),total=size*3,required=Math.ceil(total*.8);
    s.draw??=shuffle(deck(s).map((_,i)=>i));
    const period=s.step-series(s)+1;
    const saved=s.period??={done:0,faults:[],cards:cards()};
    $('cupExit').textContent='← К тренеру';
    playCupPeriod({period,saved,cards:saved.cards,prior:s.score,exit:show,
      checkpoint(snapshot,score){
        if(s.period!==saved)return;
        Object.assign(saved,snapshot,{score});
        if(snapshot.done===size){
          s.score=score;s.wrong??=[];
          for(const i of snapshot.faults)s.wrong.push(s.draw[(period-1)*size+i]);
          delete s.period;
          const result=`Локомотив ${score.home}:${score.away} Полярные волки`;
          if(period<3){s.step++;s.note=`Перерыв после ${period}-го периода. ${result}.`}
          else{
            const clean=total-s.wrong.length;
            const title=score.home===score.away?'Ничья':score.home>score.away?'Победа!':'Поражение';
            s.note=`${title} ${result}. Самостоятельно: ${clean}/${total}. `;
            if(!s.retry)records['junior:matches']=(records['junior:matches']||0)+1;
            if(clean<required){
              s.review=[...new Set([...s.wrong,...s.draw])].slice(0,5);
              s.note+=`Нужно ${required}. Разбери трудные задания и сыграй реванш.`;
            }else if(s.unit+1<themes.length){
              s.note+='Тема пройдена! Следующая цель — подготовка к новому матчу.';
              s.step=0;s.unit++;delete s.retry;
              if(themes[s.unit].cup)s.note=`${title} ${result}. Самостоятельно: ${clean}/${total}. Все темы пройдены! В кубке нужно 17 из 21 без помощи.`;
            }else{
              s.finished=true;delete s.retry;
              s.note+='Зачёт по английскому! Теперь ты умеешь считать животных, задавать вопросы и составлять предложения.';
              s.cupResult={clean,total,score,hard:s.wrong.map(i=>deck(s)[i][3].taskId)};
            }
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
