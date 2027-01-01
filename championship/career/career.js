// A single coach and club ledger. A player who already started the old five-word
// sequence finishes that theme (including the match and retries) on the same deck.
function firstCareer(){
  const animalsReady=typeof AnimalPlan!=='undefined';
  const themes=animalsReady?AnimalPlan.themes.map(t=>({...t,section:1})):[];
  const weekStart=themes.length;
  const weekReady=Array.isArray(window.WeekPlan)&&typeof weekDraw==='function';
  if(weekReady){
    for(const theme of WeekPlan)themes.push({...theme,week:true,section:2});
    themes.push({name:'Кубок расписания',week:true,section:2,cup:true,periodSize:7,lessons:[]});
  }
  const book=typeof CoachBook==='undefined'?null:CoachBook;
  const limit=book?.limit??2;
  // Only append a contiguous prefix: a failed script must never shift saved unit IDs.
  if(weekReady)for(let n=3;n<=limit;n++){
    const section=book.sections.get(n);
    if(!section)break;
    themes.push(...section);
  }
  const sectionName=n=>book?.names[n]??(n===1?'Животные':'Моя неделя');
  const canContinue=s=>s.finished&&themes[s.unit]?.cup&&themes[s.unit].section<limit;
  function state(){
    const s=club.junior??={unit:0,step:0};
    // A previous release may have ended at an earlier theme.
    if(s.finished&&themes[s.unit]&&!themes[s.unit].cup&&s.unit+1<themes.length){
      s.unit++;s.step=0;delete s.finished;delete s.retry;
      s.note=themes[s.unit].cup?'Все пять тем зачтены. Для кубка нужно 17 из 21 без помощи.':'Прошлые матчи засчитаны. Впереди новая тема!';
    }
    return s;
  }
  const series=s=>themes[s.unit].lessons.length;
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
    if(canContinue(s)){
      const next=themes[s.unit+1],n=themes[s.unit].section+1;
      if(!next)return 'Загрузить раздел '+n+' заново';
      return 'Раздел '+n+' · '+(n===2?next.name:sectionName(n));
    }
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
  function weekLessons(theme){return theme.cup?WeekPlan.flatMap(t=>t.lessons):theme.lessons}
  function deck(s){
    const theme=themes[s.unit];
    if(theme.section>=3)return book.lessons(theme).flatMap(lesson=>lesson.cards);
    if(theme.week)return weekLessons(theme).flatMap(lesson=>lesson.cards);
    return AnimalPlan.deck(s.unit,s.program===FirstTopic.id?FirstTopic.cards:null);
  }
  function draw(s,mix){
    const theme=themes[s.unit];
    if(theme.section>=3)return book.draw(theme,mix);
    return theme.week?weekDraw(weekLessons(theme),theme.cup,mix):mix(deck(s).map((_,i)=>i));
  }
  function cards(s=state(),mix=shuffle){
    if(usesPack(s)){
      const hand=learn(s,route=>LessonCards.prepare(engine.deal(route,s.step,Date.now(),mix),mix));
      return s.review||s.step>=series(s)?hand:Listening.insert(hand,'welcome',s.step,mix);
    }
    const theme=themes[s.unit];
    if(theme.section>=3&&!s.review&&s.step<series(s))return LessonCards.prepare(theme.lessons[s.step].cards,mix);
    const all=deck(s);
    const count=series(s);
    const size=s.step<count?5:periodSize(s);
    const offset=(s.step<count?s.step:s.step-count)*size;
    const list=s.review?s.review.map(i=>all[i]):s.step<count?all.slice(offset,offset+5):s.draw.slice(offset,offset+size).map(i=>all[i]);
    const hand=theme.vocabulary?(s.review?list:AnimalPlan.vocabularyCards(list,mix)):LessonCards.prepare(list,mix);
    return s.review||s.step>=count?hand:Listening.insert(hand,s.unit,s.step,mix);
  }
  // Build a reproducible index on temporary cursors, not the player's save.
  function catalogue(mix){
    if(!book||!animalsReady||themes.at(-1)?.section!==limit||typeof Listening==='undefined')
      throw Error('Загрузились не все разделы. Обнови страницу.');
    return themes.map((theme,unit)=>{
      const s={unit,step:0,program:FirstTopic.id,history:{}};
      const lessons=theme.lessons.map((lesson,step)=>{
        s.step=step;
        const hand=cards(s,mix);
        for(const c of hand)s.history[c[3].taskId]={due:0,level:0};
        const info=unit?lesson:FirstTopic.sections[step];
        return {title:unit?info.title:info.name,tip:unit?info.tip:info.intro,cards:hand};
      });
      s.step=series(s);
      if(unit)s.draw=draw(s,mix);
      const periods=Array.from({length:3},(_,i)=>{
        s.step=series(s)+i;
        return cards(s,mix);
      });
      return {unit,section:theme.section,sectionName:sectionName(theme.section),
        name:unit===5?'Кубок животных':theme.name,cup:!!theme.cup,lessons,periods};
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
    const list=$('coachList');
    $('coachPlan').hidden=!!storageProblem;
    if(storageProblem)return;
    list.replaceChildren();
    const node=(tag,text,cls)=>{
      const el=document.createElement(tag);el.textContent=text;
      if(cls)el.className=cls;return el;
    };
    function progressText(here,finished,n,done){
      if(finished)return 'Зачтено';
      if(here&&s.review)return 'Разбор';
      if(here&&s.retry)return 'Реванш · '+(s.step-n+1)+'/3';
      if(here&&done===n)return 'Период '+(s.step-n+1)+' из 3';
      return n?'Тренировки '+done+'/'+n:'После всех тем';
    }
    let trained=0,possible=0,passed=0,fixture=0;
    const focus=s.unit+(canContinue(s)&&themes[s.unit+1]?1:0);
    const past=document.createDocumentFragment();
    for(const [unit,theme] of themes.entries()){
      const here=unit===s.unit,finished=unit<s.unit||(here&&(s.finished||s.practice));
      const first=!unit&&(s.program===FirstTopic.id||usesPack(s));
      const titles=first?FirstTopic.sections.slice(0,series({unit})).map(t=>t.name):
        theme.lessons.map(t=>t.title);
      const n=titles.length,done=finished?n:here?Math.min(n,s.step):0;
      possible+=n;trained+=done;
      if(finished)passed++;
      const archive=finished&&unit!==focus;
      if(!archive&&(unit===focus||themes[unit-1]?.section!==theme.section))
        list.append(node('div',String(theme.section).padStart(2,'0')+'  /  '+sectionName(theme.section),'schedule-section'));
      const item=node('details','',finished?'is-past':unit===focus?'is-now':'');
      item.dataset.unit=unit;
      const toggle=node('summary','');
      const title=unit===5?'Кубок животных':theme.name;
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
          body.onclick=()=>{if(board.open&&!storageProblem){turnPage();$('coachGo').click()}};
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
      const award=here?s.cupResult:s.cups?.[theme.section]??(theme.section===1?s.firstCup:null);
      const score=s.scores?.[unit]??(theme.cup?award?.score:null);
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
  function missingPlan(){
    if(!animalsReady)return 'Не загрузились задания о животных';
    if(!weekReady&&club.junior?.unit>=weekStart)return 'Не загрузились задания недели';
    if(!themes[club.junior?.unit??0])return 'Не загрузился учебный раздел';
    if(typeof Listening==='undefined'&&themes[club.junior?.unit??0].section<=2){
      const s=state();
      if(!s.review&&s.step<series(s)&&!club.matches[key()])return 'Не загрузились задания на слух';
    }
  }
  // Only the next action is visible. The two paper sheets are read-only views
  // of this board; turning a page must never restart a lesson or change a save.
  const front=$('coachFront');
  const tabs=[$('coachTips'),$('coachPlan')];
  function turnPage(active){
    front.hidden=!!active;
    for(const tab of tabs){
      const paper=$(tab.getAttribute('aria-controls'));
      tab.setAttribute('aria-expanded',String(active===tab));
      paper.hidden=active!==tab;
      if(!paper.hidden){
        $(tab.id+'Back').focus({preventScroll:true});
        if(tab===$('coachPlan'))$('coachList').scrollTop=0;
      }
    }
    board.setAttribute('aria-labelledby',active?.id||'coachTitle');
    board.scrollTop=0;
  }
  for(const tab of tabs){
    const back=$(tab.id+'Back');
    tab.onclick=()=>turnPage(tab);
    back.onclick=()=>{turnPage();tab.focus({preventScroll:true})};
  }
  function drawTrack(count,done){
    const track=$('coachTrack');
    track.replaceChildren();
    track.hidden=!count;
    if(!count)return;
    track.setAttribute('aria-label','Тренировки: '+done+'/'+count+'. Дальше — матч.');
    for(let i=0;i<count;i++){
      const puck=document.createElement('span');
      puck.setAttribute('aria-hidden','true');
      puck.className=i<done?'passed':i===done?'next':'';
      puck.textContent=i<done?'✓':i+1;
      track.append(puck);
    }
    const net=document.createElement('span');net.className='coach-net';
    net.innerHTML='<svg viewBox="0 0 60 44" aria-hidden="true"><path d="M6 40V12Q6 5 13 5H41Q48 5 48 12L57 34L47 40Z" fill="#d6fbff22" stroke="#def6fa" stroke-width="2"/><path d="M7 12H47M7 20H50M7 28H53M7 36H54M13 6V39M21 6V39M29 6V39M37 6V39M44 6V39" stroke="#c4e5e8" opacity=".68"/><path d="M6 40V12Q6 5 13 5H41Q48 5 48 12V40" fill="none" stroke="#ff7461" stroke-linecap="round" stroke-width="5"/></svg>Матч';
    track.append(net);
  }
  function show(){
    turnPage();
    const problem=missingPlan();
    if(problem){
      $('coachTrack').hidden=true;$('coachNote').hidden=false;
      $('coachTitle').textContent=problem;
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
    const trainingNow=s.step<count&&!s.practice&&!s.review;
    const title=usesPack(s)&&trainingNow?FirstTopic.sections[s.step].name:theme.name;
    $('coachTitle').textContent=s.finished?(theme.section===10?'Сезон пройден!':
      theme.section===1?'Раздел пройден!':'Раздел '+theme.section+' пройден!'):
      s.review?'Разбор матча':s.practice?'Повторим слова':theme.cup?theme.name:
      trainingNow?title:'Локо — Полярные волки';
    $('coachRepeat').hidden=!canContinue(s)||!!storageProblem;
    const resume=s.period||club.matches[key()];
    drawTrack(s.practice?0:count,Math.min(s.step,count));
    const note=$('coachNote');
    // Existing saves keep the result as prose. Keep it verbatim on the back.
    const reward=s.note?.match(/\+\d+ ★/)?.[0];
    const score=s.note?.match(/Локомотив (\d+:\d+) Полярные волки/)?.[1];
    note.textContent=storageProblem||[score&&'Локо '+score+' Волки',reward].filter(Boolean).join(' · ');
    $('coachDetails').textContent=storageProblem?'':s.note||'';
    const words=$('coachWords');
    words.hidden=s.finished||(!s.review&&s.step>=series(s));
    if(!words.hidden&&usesPack(s)){
      const section=FirstTopic.sections[s.step];
      words.textContent=s.review?'Начнём с трудных заданий. '+FirstTopic.cards[s.review[0]][2]:
        `${section.name} · ${resume?.queue?.length??section.size+Listening.extras('welcome',s.step).length} заданий\n${section.objective}\n${section.intro}`;
    }else if(!words.hidden){
      const lesson=theme.lessons[s.step];
      words.textContent=s.practice?'Пять заданий для закрепления. Кубок останется у тебя.':
        s.review?'Сначала вспомним трудные задания. Затем сыграем реванш.':
        theme.vocabulary?lesson.tip:lesson.title+' '+lesson.tip;
    }
    if(s.finished&&s.cupResult?.hard.length){
      const list=deck(s);
      words.hidden=false;
      words.textContent='Повторим: '+list.filter(c=>s.cupResult.hard.includes(c[3].taskId)).map(c=>c[1]).join(' · ');
    }
    $('coachTips').hidden=!!storageProblem||(words.hidden&&!s.note);
    $('coachTipsLabel').textContent=words.hidden?'Итоги':'Слова';
    if(resume&&!storageProblem){
      const n=(resume.done??resume.current)+1;
      note.textContent='Задание '+n+' из '+(s.period?periodSize(s):resume.queue.length);
    }
    note.hidden=!note.textContent;
    if(storageProblem&&s.finished)$('coachTitle').textContent='Не удалось сохранить результат';
    $('coachGo').textContent=storageProblem?'Обновить страницу':(resume?'Продолжить · ':'')+label()+' →';
    $('coachFree').hidden=false;
    $('coachLeague').hidden=!window.LokoLeague||!!storageProblem||coachSandbox;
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
    if(!themes[s.unit+1]){location.reload();return}
    const n=themes[s.unit].section;
    const cups={...s.cups,[n]:s.cupResult};
    if(s.firstCup)cups[1]=s.firstCup;
    const next={...s,unit:s.unit+1,step:0,cups,
      note:n===1?'Первый кубок у тебя! Теперь составим расписание на неделю.':'Впереди — «'+sectionName(n+1)+'».'};
    if(n===1)next.firstCup=s.cupResult;
    delete next.cupResult;delete next.finished;delete next.retry;
    if(persistClub({...club,junior:next}))club.junior=next;
    show();
  }
  function play(){
    if(storageProblem||missingPlan()){show();return}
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
      trainingKey=key();
      const saved=club.matches[trainingKey];
      runId=saved?.runId??ordinal();
      AnimalPlan.refresh(saved?.queue);
      start(s.review?2:guided?3:s.step%2===0?2:5);
      $('title').textContent=label();
      if(!defense)$('explain').textContent=s.review?'Повтори трудные задания перед реваншем.':guided?FirstTopic.sections[s.step].objective:
        themes[s.unit].vocabulary?'Вспомни, как пишется слово, или выбери перевод.':'Выбери слово или собери предложение по порядку.';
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
      s.draw??=draw(s,shuffle);
      if(s.period)AnimalPlan.refresh(s.period.cards);
      else s.period={done:0,faults:[],cards:cards()};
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
            s.reading=(s.reading||0)+saved.cards.filter(c=>c[3]?.asReading).length;
          }
          delete s.period;
          const result=`Локомотив ${score.home}:${score.away} Полярные волки`;
          if(period<3){if(!guided)s.step++;s.note=`Перерыв после ${period}-го периода. ${result}.`}
          else{
            const clean=guided?reply.result.clean:total-s.wrong.length;
            const title=score.home===score.away?'Ничья':score.home>score.away?'Победа!':'Поражение';
            s.note=`${title} ${result}. Самостоятельно: ${clean}/${total}. `;
            const reading=reply?.result.reading??s.reading??0;
            if(reading)s.note+='Вместо звука — чтение: '+reading+'. ';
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
              if(themes[s.unit].cup)s.note+=' Все темы пройдены! В кубке нужно 17 из 21 без помощи.';
            }else{
              s.finished=true;delete s.retry;
              const n=themes[s.unit].section;
              s.note+=n===10?'Все десять разделов пройдены. Можно повторить трудные задания.':
                n===2?'Зачёт по английскому! Ты можешь рассказать о своём дне и спросить о расписании.':
                n===1?'Зачёт по английскому! Теперь ты умеешь считать животных, задавать вопросы и составлять предложения.':
                'Зачтён раздел «'+sectionName(n)+'».';
              s.cupResult={clean,total,score,reading,hard:s.wrong.map(i=>deck(s)[i][3].taskId)};
            }
            delete s.matchRules;delete s.draw;delete s.score;delete s.wrong;delete s.reading;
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
    if(!window.LokoLeague||storageProblem||coachSandbox)return;
    board.close();window.LokoLeague.open(show);
  };
  $('coachBack').onclick=show;
  board.oncancel=e=>{
    e.preventDefault();
    const active=tabs.find(tab=>tab.getAttribute('aria-expanded')==='true');
    if(active){turnPage();active.focus()}else free();
  };
  return {show,play,completed,cards,catalogue,onSaved:()=>locationMark('board'),get training(){return trainingKey},get runId(){return runId}};
}
