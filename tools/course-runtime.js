// Loaded by course.local.html or season.local.html only. Course data is JSON, never executable HTML.
window.courseRun=(()=>{
  const pack=JSON.parse(document.getElementById('course-pack').textContent);
  const sections=pack.sections;
  const season=pack.end?learningSeason(pack):null;
  let state,outcome,synced=-1;
  // Local vertical slice: the first fixture uses the championship rink. All other
  // fixtures (including 3x7) retain the original player pending the cup calendar.
  const pilot=season?sections.findIndex(s=>s.period===1):-1;
  function playPeriod(){
    const s=sections[topic];
    if(!s.period||s.start!==pilot)return false;
    // cup.js follows arena.js. A reload can land directly in a saved period.
    if(document.readyState==='loading'){
      document.addEventListener('DOMContentLoaded',()=>start(),{once:true});return true;
    }
    // Finish pre-bridge saves with their original engine, never reinterpret stars as goals.
    if(!club.icePeriod&&(state.match||s.period!==1))return false;
    const intermission=club.icePeriod?.topic===topic&&club.icePeriod.outcome;
    const round=intermission?null:season.openPeriod(state,Date.now(),shuffle);
    if(!intermission&&!round)throw Error('Не удалось восстановить состав матча');
    if(!intermission&&round.key!==club.icePeriod?.key){
      const prior=s.period===1?{home:0,away:0}:club.icePeriod.score;
      club.icePeriod={topic,key:round.key,prior,done:0,faults:[]};
    }
    const ice=club.icePeriod;
    club.topic=topic;
    function checkpoint(snapshot,score,answer){
      if(storageProblem||ice!==club.icePeriod||ice.outcome||snapshot.done<ice.done)return;
      if(answer){
        const reply=season.answer(state,{...answer,key:round.key},Date.now());
        if(!reply||reply.done!==snapshot.done)throw Error('Ответ не соответствует периоду');
        if(reply.outcome)ice.outcome=reply.outcome;
        if(reply.result){
          ice.outcome.title=`Самостоятельно: ${reply.result.clean}/${reply.result.total}`;
          if(!reply.result.passed)ice.outcome.detail=`Для перехода нужно ${round.required}. `+ice.outcome.detail;
        }
      }
      Object.assign(ice,snapshot,{score});
      if(!persistClub(club)){
        // season.answer() advances in place. Discard its uncommitted cursor and
        // detach this controller from the persisted period until reload.
        const previous=revision&&JSON.parse(revision);
        state=club.season=previous?.season??season.initial();
        club.icePeriod=previous?.icePeriod;
        $('cupSave').textContent=storageProblem;
      }
    }
    function onBreak(){
      if(storageProblem){
        showClub();
        $('result').textContent='Период не сохранён';
        $('report').textContent=storageProblem;
        $('repeat').hidden=$('resultLevel').hidden=true;
        $('next').hidden=false;
        $('next').textContent='Обновить страницу';
        $('showResults').hidden=false;
        $('summary').showModal();
        return;
      }
      const {home,away}=ice.score;
      outcome=ice.outcome;
      showClub();
      results();
      const status=s.period!==3?'Перерыв':home>away?'Победа':home<away?'Поражение':'Ничья';
      $('report').textContent=`${status} · Локомотив ${home}:${away} Полярные волки\n`+$('report').textContent;
      $('showResults').hidden=false;
      $('summary').showModal();
    }
    function exit(){
      topic=pack.end;
      sync();start();
    }
    function begin(){
      ice.started=true;
      playCupPeriod({cards:round?.queue||[],saved:ice,prior:ice.prior,period:s.period,checkpoint,onBreak,exit});
    }
    if(ice.started||s.period>1)begin();
    else{
      // Persist the draw before showing it, including the order of answer tiles.
      persistClub(club);
      resetArena(0,false);
      busy=true;$('challenge').hidden=true;$('print').style.visibility='hidden';
      const name=s.group+(round.attempt>1?' · Реванш':' · Матч');
      welcome({...s,name,objective:'Локомотив — Полярные волки'},begin);
    }
    return true;
  }
  function resume(){
    if(storageProblem){location.reload();return}
    topic=Math.min(state.cursor,pack.end);
    if(club.icePeriod?.outcome&&sections[club.icePeriod.topic].period===3){
      delete club.icePeriod;club.topic=topic;persistClub(club);
    }
    sync();start();
  }
  function sync(){
    if(synced!==state.cursor){
      synced=state.cursor;
      const route=$('topic').options[0];
      route.hidden=route.disabled=synced===pack.end;
      route.value=String(synced===pack.end?-1:synced);
      route.textContent=synced===pack.end?'Сезон завершён':'Маршрут · '+sections[synced].name;
    }
    $('topic').value=String(topic);
    const match=sections[topic].phase==='period';
    $('preview').hidden=match;$('restart').hidden=match;
  }
  // Called before the existing atomic club + series checkpoint, not at animation end.
  function completed(){
    if(!season)return;
    outcome=season.complete(state,topic,queue,misses,Date.now());
    return Math.min(state.cursor,pack.end);
  }
  document.title=pack.title;
  window.topics=sections;
  const intro=document.createElement('dialog');
  intro.id='courseIntro';
  document.body.append(intro);
  function welcome(section,begin){
    intro.replaceChildren();
    for(const [tag,value] of [['small',pack.title],['h2',section.name],['p',section.objective],['p',section.intro]]){
      const el=document.createElement(tag);el.textContent=value;intro.append(el);
    }
    if(season&&section.phase==='training'){
      const progress=document.createElement('p');
      progress.textContent=section.remaining===1?'Последняя тренировка перед матчем.':('До матча тренировок: '+section.remaining+' (включая эту).');
      intro.append(progress);
    }
    if(season&&section.phase==='retry'){
      const first=state.remedial[0];
      const source=sections.find(s=>s.phase==='training'&&s.base.includes(first));
      const tip=document.createElement('p');tip.textContent=pack.cards[first][2]||source.intro;
      intro.append(tip);
    }
    const ok=document.createElement('button');ok.textContent=season&&section.period?'Начать период':'Начать';ok.onclick=()=>intro.close();
    intro.append(ok);intro.onclose=begin;intro.showModal();
  }
  function deal(section,shuffle){
    if(season)sync();
    const items=season?season.deal(state,topic,Date.now(),shuffle):section.items;
    return LessonCards.prepare(items,shuffle);
  }
  // Only the bundled Academy Stars material changed dialect in revision 1.
  // Use the current authored text by task ID but leave the child's draw in place.
  function restoreEnglish(){
    if(pack.revision!==1||!['academy-stars-2-general','academy-stars-2-general-season','academy-stars-2-unit-1'].includes(pack.id))return;
    const hands=Object.values(club.matches).filter(saved=>Array.isArray(saved?.queue));
    if(!hands.length)return;
    const byId=pack.cards??Object.fromEntries(sections.flatMap(s=>s.items.map(c=>[c[3].taskId,c])));
    const replacements=new Map(Object.entries({football:'soccer',flat:'apartment',shop:'store',jumper:'sweater',
      lorry:'truck',motorbike:'motorcycle',pavement:'sidewalk',autumn:'fall',holiday:'vacation',
      hall:'entryway',ill:'sick',favourite:'favorite',grey:'gray','£3':'$3','£4':'$4','£5':'$5'}));
    const token=word=>replacements.get(word)??word;
    for(const saved of hands){
      saved.queue.forEach((card,i)=>{
        const meta=card?.[3],source=byId[meta?.taskId];
        if(!Array.isArray(source)||source[3].target!==meta.target||source[3].kind!==meta.kind)return;
        const [prompt,answer,hint,model]=source;
        // Old local HTML can still embed the original answer keys. Change tiles
        // only when their translations belong to this very version of the task.
        if(Array.isArray(meta.options)&&model.options){
          const options=meta.options.map(token);
          if(!options.every(word=>model.options.includes(word)))return;
          meta.options=options;
        }
        if(i===saved.current&&card[1]!==answer){
          // Keep completed tiles or the longest correct prefix, without a fault.
          const input=typeof saved.typed==='string'?saved.typed:'';
          const prefix=meta.kind===4?input.split(' ').map(token).join(' '):input;
          let n=0;
          while(n<prefix.length&&n<answer.length-1&&prefix[n].toLowerCase()===answer[n].toLowerCase())n++;
          saved.typed=prefix.slice(0,n);
          if(saved.score?.round)saved.score.round.letters=answer.replaceAll(' ','').length;
        }
        card[0]=prompt;card[1]=answer;card[2]=hint;
        if(model.spoken)meta.spoken=model.spoken;
      });
    }
  }
  function setup(){
    restoreEnglish();
    $('restart').textContent='↻ Сначала';
    $('modes').style.display='none';
    $('topic').setAttribute('aria-label','Серия курса');
    if(season){
      state=club.season??=season.initial();
      if(topic<pack.end&&!(club.icePeriod?.topic===topic&&club.icePeriod.outcome))topic=Math.min(state.cursor,pack.end);
      $('topic').append(new Option('Маршрут','-1'));
      let group;
      sections.slice(pack.end).forEach((s,i)=>{
        if(!i||s.unit!==sections[pack.end+i-1].unit){
          group=document.createElement('optgroup');group.label='Практика · '+s.name.split(' · ')[0];$('topic').append(group);
        }
        group.append(new Option(s.name,pack.end+i));
      });
      $('next').onclick=resume;
      const back=document.createElement('button');back.textContent='К маршруту';
      back.id='routeBack';back.onclick=resume;$('topic').after(back);
      sync();return;
    }
    let group;
    sections.forEach((s,i)=>{
      if(!i||s.unit!==sections[i-1].unit){
        group=document.createElement('optgroup');group.label=s.name.split(' · ')[0];$('topic').append(group);
      }
      group.append(new Option(`${i+1}. ${s.name}`,i));
    });
    $('next').onclick=()=>{
      topic=(topic+1)%sections.length;
      $('topic').value=String(topic);start();
    };
  }
  // In the local season a legacy series may be a single period. Both players
  // store the final result under the same fixture key, even after a rematch.
  function clubGames(records){
    let count=0;
    for(const [key,n] of Object.entries(records)){
      const section=sections[Number(key.split(':')[1])];
      if(section&&section.phase!=='period')count+=n;
    }
    for(const key of Object.keys(state?.results||{})){
      if(sections[key]?.period===1)count++;
    }
    return count;
  }
  function results(){
    const last=topic===sections.length-1;
    $('repeat').textContent=demo?'Играть':'Повторить';
    $('next').hidden=demo;
    if(season&&!demo){
      const s=sections[topic],next=sections[state.cursor];
      $('result').textContent=outcome.title;
      const answers=$('report').textContent;
      $('report').textContent=outcome.detail+(s.phase==='period'?'':' '+answers);
      if(s.phase==='training'){
        let first=topic;
        while(first>0&&sections[first-1].phase==='training'&&sections[first-1].group===s.group)first--;
        const done=topic-first+1;
        $('report').textContent='Подготовка к матчу: '+done+' из '+(done+s.remaining-1)+'. '+
          (s.remaining===1?'Впереди матч! ':'')+answers;
      }
      showLevelResult(s.phase==='period'&&s.period!==3);
      $('repeat').hidden=s.phase!=='practice';
      $('next').textContent=storageProblem?'Обновить страницу':!next||state.cursor===pack.end?'Свободная практика':s.phase==='practice'?'К маршруту →':
        next.phase==='retry'?'Разобрать ошибки →':next.period===1?(state.attempt?'Реванш →':next.cup?'Кубок →':'Начать матч →'):
        next.period?'Следующий период →':next.group!==s.group?'Следующая тема →':'Продолжить →';
      sync();return;
    }
    $('repeat').hidden=false;
    $('next').textContent=last?'К началу курса':sections[topic].lesson===sections[topic+1].lesson?'Продолжить →':'Следующий урок →';
  }
  function present(card){
    if(season){sync();$('routeBack').hidden=topic<pack.end||state.cursor===pack.end}
    LessonCards.present(card,!!season);
  }
  return {clubGames:season?clubGames:null,playPeriod:season?playPeriod:null,setup,completed,results,welcome,deal,intro,present,silence:LessonCards.silence,saveKey:`iceWords.course.v1:${pack.id}:${pack.revision}`};
})();
