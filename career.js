// A single coach and club ledger. A player who already started the old five-word
// sequence finishes that theme (including the match and retries) on the same deck.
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
  const weekStart=themes.length;
  const weekReady=Array.isArray(window.WeekPlan)&&typeof weekDraw==='function';
  if(weekReady){
    for(const theme of WeekPlan)themes.push({...theme,week:true});
    themes.push({name:'Кубок расписания',week:true,cup:true,periodSize:7,lessons:[]});
  }
  const canContinue=s=>s.finished&&s.unit===weekStart-1;
  function state(){
    const s=club.junior??={unit:0,step:0};
    // A previous release may have ended at an earlier theme.
    if(s.finished&&!themes[s.unit].cup&&s.unit+1<themes.length){
      s.unit++;s.step=0;delete s.finished;delete s.retry;
      s.note=themes[s.unit].cup?'Все пять тем зачтены. Для кубка нужно 17 из 21 без помощи.':'Прошлые матчи засчитаны. Впереди новая тема!';
    }
    return s;
  }
  const series=s=>(themes[s.unit].lessons||themes[s.unit].sets).length;
  const periodSize=s=>themes[s.unit].periodSize||5;
  const engine=learningSeason(FirstTopic);
  const usesPack=s=>s.unit===0&&(s.program===FirstTopic.id||
    (!s.step&&!s.program&&!club.matches['junior:0:0']&&!s.period&&!s.draw&&!s.review));
  // Translate the existing junior names at the engine boundary. No second cursor.
  function learn(s,operation){
    const route={cursor:s.step,history:s.history??{},results:s.results??{},attempt:s.attempt??0,
      match:s.match,remedial:s.review};
    const result=operation(route);
    Object.assign(s,{program:FirstTopic.id,step:route.cursor,history:route.history,results:route.results,attempt:route.attempt});
    if(route.match)s.match=route.match;else delete s.match;
    if(route.remedial)s.review=route.remedial;else delete s.review;
    return result;
  }
  const board=$('coach'),main=document.querySelector('main');
  let trainingKey='',runId;
  function label(){
    const s=state();
    if(canContinue(s)&&!weekReady)return 'Загрузить раздел 2 заново';
    if(canContinue(s))return 'Раздел 2 · Дни недели';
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
  function weekLessons(theme){return theme.cup?WeekPlan.flatMap(t=>t.lessons):theme.lessons}
  function deck(s){
    const theme=themes[s.unit];
    if(theme.week)return weekLessons(theme).flatMap(lesson=>lesson.cards);
    const all=plan(s.unit);
    // Four places in the cup come from the first topic. Keep their positions
    // stable for saved draws, but never ask a new player for legacy-only words.
    const studied={1:'welcome-l1-5',7:'welcome-l1-2',9:'spell-wolf',16:'camel-face'};
    for(const [unit,index] of themes[s.unit].prior||[]){
      all.push(unit===0&&s.program===FirstTopic.id?FirstTopic.cards[studied[index]]:plan(unit)[index]);
    }
    return all;
  }
  function cards(){
    const s=state();
    if(usesPack(s))return learn(s,route=>LessonCards.prepare(engine.deal(route,s.step,Date.now(),shuffle),shuffle));
    const all=deck(s);

    if(s.review&&!themes[s.unit].lessons)return s.review.map(i=>all[i]);
    const count=series(s);
    const size=s.step<count?5:periodSize(s);
    const offset=(s.step<count?s.step:s.step-count)*size;
    const list=s.review?s.review.map(i=>all[i]):s.step<count?all.slice(offset,offset+5):s.draw.slice(offset,offset+size).map(i=>all[i]);
    if(themes[s.unit].lessons)return LessonCards.prepare(list,shuffle);
    return list.map(([ru,en,hint,info],i)=>{
      // Teach the spelling before asking for recall. No timeout on the prompt.
      if(s.step<count&&i%2===0)return [`${ru} · ${en}`,en,hint,info];
      if(i%2===0)return [ru,en,hint,info];
      const options=shuffle([en,...list.filter(c=>c[1]!==en).slice(0,2).map(c=>c[1])]);
      return [ru,en,hint,{...info,kind:1,options}];
    });
  }
  function free(){
    board.close();trainingKey='';runId=undefined;locationMark(false);
    main.classList.remove('junior');$('cupExit').textContent='← Тренировки';
    topic=club.topic;$('topic').value=String(topic);start(club.mode);
  }
  // A view of the coach cursor, not an independent calendar save. The match
  // can be over while the English review and the rematch are still ahead.
  function schedule(s,resume){
    const paper=$('coachSchedule'),list=$('coachList');
    paper.hidden=!!storageProblem;
    if(paper.hidden)return;
    list.replaceChildren();
    const node=(tag,text,cls)=>{
      const el=document.createElement(tag);el.textContent=text;
      if(cls)el.className=cls;return el;
    };
    const oldTitles=[['Знакомство','Домашние животные','Семья и команда','Лесные звери'],
      ['На ферме','В зоопарке','Размер и цвет','Части тела']];
    function progressText(here,finished,n,done){
      if(finished)return 'Зачтено';
      if(here&&s.review)return 'Разбор';
      if(here&&s.retry)return 'Реванш · '+(s.step-n+1)+'/3';
      if(here&&done===n)return 'Период '+(s.step-n+1)+' из 3';
      return n?'Тренировки '+done+'/'+n:'После всех тем';
    }
    let trained=0,possible=0,passed=0,fixture=0;
    const focus=s.unit+(canContinue(s)&&weekReady?1:0);
    const past=document.createDocumentFragment();
    for(const [unit,theme] of themes.entries()){
      const here=unit===s.unit,finished=unit<s.unit||(here&&(s.finished||s.practice));
      const first=!unit&&(s.program===FirstTopic.id||usesPack(s));
      const titles=first?FirstTopic.sections.slice(0,series({unit})).map(t=>t.name):
        theme.lessons?.map(t=>t.title)??oldTitles[unit];
      const n=titles.length,done=finished?n:here?Math.min(n,s.step):0;
      possible+=n;trained+=done;
      if(finished)passed++;
      const archive=finished&&unit!==focus;
      if(!archive&&(unit===focus||unit===weekStart))list.append(node('div',theme.week?'02  /  Моя неделя':'01  /  Животные','schedule-section'));
      const item=node('details','',finished?'is-past':unit===focus?'is-now':'');
      item.dataset.unit=unit;
      const toggle=node('summary','');
      const title=theme.cup?(theme.week?'Кубок расписания':'Кубок животных'):theme.name;
      const size=periodSize({unit});
      if(!theme.cup)fixture++;
      const badge=node('span',finished?'✓':theme.cup?'★':String(fixture),'sheet-number');
      const caption=node('span','');
      caption.append(node('strong',title));
      const progress=progressText(here,finished,n,done);
      caption.append(node('small',`${progress} · ${theme.cup?'Кубок':'Матч'} 3×${size}`));
      toggle.append(badge,caption);item.append(toggle);
      const steps=node('ol','');
      const row=(name,status,active=false)=>{
        const li=node('li',''),body=node(active?'button':'div','');
        body.append(node('span',name),node('small',status));
        if(active){
          body.type='button';body.setAttribute('aria-current','step');
          body.onclick=()=>{if(board.open&&!storageProblem)$('coachGo').click()};
        }
        li.append(body);steps.append(li);
      };
      titles.forEach((name,i)=>{
        const nextSectionReady=unit===focus&&unit!==s.unit&&i===0;
        const active=nextSectionReady||(here&&!finished&&i===s.step&&!s.review);
        row(`${i+1}. ${name}`,i<done?'✓':nextSectionReady?'К разделу →':active?(resume?'Продолжить →':'На лёд →'):'Позже',active);
      });
      const playing=here&&!finished&&done===n;
      if(playing&&s.review)row('Разбор · 5 заданий',resume?'Продолжить →':'На лёд →',true);
      const current=playing&&!s.review;
      const matchName=theme.cup?'Кубок раздела':'Локо — Полярные волки';
      const score=s.scores?.[unit]??(theme.cup?(here?s.cupResult:s.firstCup)?.score:null);
      const record=score?`${score.home}:${score.away}`:'✓';
      row(playing&&(s.review||s.retry)?'Реванш':matchName,finished?record:current?(resume?'Продолжить →':'Играть →'):s.review&&here?'После разбора':n?'После подготовки':'Позже',current);
      if(here&&finished&&s.practice)row('Закрепление','Продолжить →',true);
      item.append(steps);
      (archive?past:list).append(item);
      if(unit===focus)item.open=true;
    }
    if(past.childNodes.length)list.append(node('div','Пройдено','schedule-section'),past);
    $('coachTotals').textContent=`Тренировки ${trained}/${possible}  ·  Матчи и кубки ${passed}/${themes.length}`;
    list.scrollTop=0;
  }
  function show(){
    if(!weekReady&&club.junior?.unit>=weekStart){
      $('coachTitle').textContent='Не загрузились задания недели';
      $('coachNote').textContent='Проверь интернет и попробуй ещё раз. Твой прогресс сохранён.';
      $('coachGo').textContent='Загрузить заново';
      $('coachGo').onclick=()=>location.reload();
      if(!board.open)board.showModal();
      return;
    }
    const s=state(),count=series(s);trainingKey='';runId=undefined;locationMark('board');
    cup?.close();resetArena(0,true);Activities.clear();showClub();main.classList.add('junior');
    $('coachCup').hidden=!s.finished||!s.cupResult||!!storageProblem;
    const theme=themes[s.unit];
    $('coachTitle').textContent=theme.week?`Раздел 2 · ${theme.name}`:`Тема ${s.unit+1} · ${theme.name}`;
    $('coachTrack').textContent=`Подготовка ${Math.min(s.step,count)}/${count}  →  Матч · 3 периода`;
    if(theme.cup&&!theme.week){
      $('coachTitle').textContent=s.finished?'Раздел пройден!':'Кубок · Животные';
      $('coachTrack').textContent=s.finished?'5 тем · 18 тренировок · 1 кубок':`Пройдено тем: 5 из 5 · 3 периода по 7`;
    }
    if(theme.week&&theme.cup){
      $('coachTitle').textContent=s.finished?'Раздел 2 пройден!':theme.name;
      $('coachTrack').textContent=s.finished?'4 темы · 16 тренировок · 1 кубок':'Все 4 темы пройдены · 3 периода по 7';
    }
    $('coachRepeat').hidden=!canContinue(s)||!!storageProblem;
    $('coachTrack').style.setProperty('--done',count?Math.min(s.step,count)*100/count+'%':'100%');
    const intro=s.unit?'Иди по списку: сначала тренировки, потом матч.':'Сыграй четыре короткие тренировки. В конце каждой — два задания в защите. Потом — матч с «Полярными волками» на знакомых заданиях.';
    $('coachNote').textContent=storageProblem||s.note||intro;
    const words=$('coachWords');
    words.hidden=s.finished||(!s.review&&s.step>=series(s));
    if(!words.hidden&&usesPack(s)){
      const section=FirstTopic.sections[s.step];
      words.textContent=s.review?'Начнём с трудных заданий. '+FirstTopic.cards[s.review[0]][2]:
        `${section.name} · ${section.size} заданий\n${section.objective}\n${section.intro}`;
    }else if(!words.hidden){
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
      $('coachNote').textContent=s.period?'Матч с «Полярными волками». Период '+(s.step-series(s)+1)+' из 3. Задание '+n+' из '+periodSize(s)+'.':`Ты остановился на задании ${n} из ${resume.queue.length}. Продолжай с этого места.`;
    }
    if(storageProblem&&s.finished)$('coachTitle').textContent='Не удалось сохранить результат';
    $('coachGo').textContent=storageProblem?'Обновить страницу':(resume?'Продолжить · ':'')+label()+' →';
    $('coachFree').hidden=false;
    $('coachLeague').hidden=!window.LokoLeague||!!storageProblem;
    if(!board.open)board.showModal();
    schedule(s,resume);
    $('coachGo').focus({preventScroll:true});
    board.scrollTop=0;
  }
  function key(){const s=state();return `junior:${s.unit}:${s.review?'retry':s.step}`}
  // Same ordinal on reload. A real new run follows a committed club record.
  function ordinal(){return key()+':'+((records[key()]||0)+1)}
  function completed(savedRun){
    if(trainingKey!==key()||runId!==savedRun||runId!==ordinal())return null;
    const s={...state(),lastRun:runId},review=!!s.review;
    const count=series(s);
    if(s.practice){
      delete s.practice;delete s.review;s.finished=true;
      s.note='Повторение завершено. Кубок уже засчитан.';
    }else if(usesPack(s)){
      s.history={...s.history};
      learn(s,route=>engine.complete(route,s.step,queue,misses,Date.now()));
      s.note=review?'Разбор завершён. Сыграй ещё раз — повторять подготовку не нужно.':
        s.step===count?'Подготовка завершена! Три периода по пять заданий. Для перехода нужно 12 из 15 без ошибок и подсказок.':
        `Подготовка к матчу: ${s.step} из ${count}. До матча ещё ${count-s.step}.`;
      if(review)s.retry=true;
    }else if(s.review){delete s.review;s.step=series(s);s.retry=true;s.note='Разбор завершён. Сыграй ещё раз — повторять подготовку не нужно.'}
    else{
      s.step++;
      const rules='Следи за шайбой: отдай пас, брось по воротам или защити свои. Для зачёта нужно '+(periodSize(s)===7?'17 из 21':'12 из 15')+' без помощи.';
      s.note=s.step===series(s)?'Подготовка завершена! '+rules:`Тренировка ${s.step} из ${series(s)} завершена. До матча ещё ${series(s)-s.step}.`;
    }
    s.note+=' Награда: +'+scoring.summary().total+' ★';
    return s;
  }
  function nextSection(){
    const s=state();
    if(!canContinue(s)||storageProblem)return;
    if(!weekReady){location.reload();return}
    const next={...s,unit:weekStart,step:0,firstCup:s.cupResult,
      note:'Первый кубок у тебя! Теперь составим расписание на неделю.'};
    delete next.cupResult;delete next.finished;delete next.retry;
    if(persistClub({...club,junior:next}))club.junior=next;
    show();
  }
  function play(){
    if(storageProblem||(!weekReady&&club.junior?.unit>=weekStart)){show();return}
    const s=state();
    if(s.finished){
      const list=deck(s),hard=s.cupResult?.hard||[];
      const ids=shuffle(list.map((_,i)=>i));
      s.review=ids.sort((a,b)=>Number(hard.includes(list[b][3].taskId))-Number(hard.includes(list[a][3].taskId))).slice(0,5);
      s.practice=true;delete s.finished;
    }
    board.close();main.classList.add('junior');locationMark('play');
    const guided=usesPack(s);
    if(s.review||s.step<series(s)){
      trainingKey=key();runId=club.matches[trainingKey]?.runId??ordinal();
      start(s.review?2:guided?3:s.step%2===0?2:5);
      $('title').textContent=label();
      if(!defense)$('explain').textContent=s.review?'Повтори трудные задания перед реваншем.':guided?FirstTopic.sections[s.step].objective:
        themes[s.unit].lessons?'Выбери слово или собери предложение по порядку.':'Собери слово по буквам или выбери перевод. После четырёх тренировок — матч.';
      return;
    }
    trainingKey='';runId=undefined;
    const size=periodSize(s),total=size*3,required=Math.ceil(total*.8);
    const period=s.step-series(s)+1;
    if(period===1&&!s.draw&&!s.period&&!s.match)s.matchRules=2;
    let round;
    if(guided){
      round=learn(s,route=>engine.openPeriod(route,Date.now(),shuffle));
      if(!round||(s.period&&(s.period.key!==round.key||s.period.done!==round.answers.length))){
        storageProblem='Не удалось восстановить состав периода.';show();return;
      }
      if(!s.period){
        // Commit a new draw, including tile order, before opening the rink.
        // An existing period already has this draw; ask() saves its draft.
        s.period={key:round.key,done:0,faults:[]};
        if(!persistClub(club)){show();return}
      }
    }else{
      const theme=themes[s.unit];
      s.draw??=theme.week?weekDraw(weekLessons(theme),theme.cup,shuffle):shuffle(deck(s).map((_,i)=>i));
      s.period??={done:0,faults:[],cards:cards()};
    }
    const saved=s.period;
    $('cupExit').textContent='← К тренеру';
    const playPeriod=s.matchRules===2?playCoachPeriod:playCupPeriod;
    playPeriod({period,saved,cards:round?.queue??saved.cards,prior:s.score,exit:show,
      checkpoint(snapshot,score,answer){
        if(s.period!==saved||s!==club.junior||storageProblem||snapshot.done<saved.done)return;
        let reply;
        if(guided&&snapshot.done>saved.done){
          // An older two-argument period checkpoint has just reset draft.
          // Use the previous draft only when a whole card has closed.
          const i=saved.done,meta=round.queue[i][3];
          const event=answer??{index:i,taskId:meta.taskId,wrong:!!saved.draft?.wrong,
            hint:!!saved.draft?.hint,asReading:!!meta.asReading};
          reply=learn(s,route=>engine.answer(route,{...event,key:round.key},Date.now()));
          if(!reply||reply.done!==snapshot.done)throw Error('Ответ не соответствует периоду');
        }
        Object.assign(saved,snapshot,{score});
        if(snapshot.done===size){
          s.score=score;
          if(!guided){
            s.wrong??=[];
            for(const i of snapshot.faults)s.wrong.push(s.draw[(period-1)*size+i]);
          }
          delete s.period;
          const result=`Локомотив ${score.home}:${score.away} Полярные волки`;
          if(period<3){if(!guided)s.step++;s.note=`Перерыв после ${period}-го периода. ${result}.`}
          else{
            const clean=guided?reply.result.clean:total-s.wrong.length;
            const title=score.home===score.away?'Ничья':score.home>score.away?'Победа!':'Поражение';
            s.note=`${title} ${result}. Самостоятельно: ${clean}/${total}. `;
            if(reply?.result.reading)s.note+=`Вместо звука — чтение: ${reply.result.reading}. `;
            if(!s.retry){
              records['junior:matches']=(records['junior:matches']||0)+1;
              (s.scores??={})[s.unit]={home:score.home,away:score.away};
            }
            const passed=guided?reply.result.passed:clean>=required;
            if(!passed){
              if(!guided)s.review=[...new Set([...s.wrong,...s.draw])].slice(0,5);
              s.note+=`Нужно ${required}. Разбери трудные задания и сыграй реванш.`;
            }else if(!themes[s.unit].cup&&s.unit+1<themes.length){
              s.note+='Тема пройдена! Следующая цель — подготовка к новому матчу.';
              s.step=0;s.unit++;delete s.retry;
              if(themes[s.unit].cup)s.note=`${title} ${result}. Самостоятельно: ${clean}/${total}. Все темы пройдены! В кубке нужно 17 из 21 без помощи.`;
            }else{
              s.finished=true;delete s.retry;
              s.note+=themes[s.unit].week?'Зачёт по английскому! Ты можешь рассказать о своём дне и спросить о расписании.':'Зачёт по английскому! Теперь ты умеешь считать животных, задавать вопросы и составлять предложения.';
              s.cupResult={clean,total,score,hard:s.wrong.map(i=>deck(s)[i][3].taskId)};
            }
            delete s.matchRules;delete s.draw;delete s.score;delete s.wrong;
          }
          locationMark('board');
        }
        if(!persistClub(club)){
          // Do not reflect an uncommitted period/record when returning to the board.
          const previous=JSON.parse(revision);
          club.junior=previous.junior;records=club.records=previous.records;
          $('cupSave').textContent=storageProblem;
        }
      },onBreak:show});
  }
  $('coachGo').onclick=()=>storageProblem?location.reload():canContinue(state())?nextSection():play();
  $('coachRepeat').onclick=play;$('coachFree').onclick=free;
  $('coachLeague').onclick=()=>{
    if(!window.LokoLeague||storageProblem)return;
    board.close();window.LokoLeague.open(show);
  };
  $('coachBack').onclick=show;
  board.oncancel=e=>{e.preventDefault();free()};
  return {show,play,completed,cards,onSaved:()=>locationMark('board'),get training(){return trainingKey},get runId(){return runId}};
}
