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
      if(ice!==club.icePeriod||ice.outcome||snapshot.done<ice.done)return;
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
      if(!persistClub(club))$('cupSave').textContent=storageProblem;
    }
    function onBreak(){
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
    return items.map(([prompt,answer,hint,meta])=>{
      const m={...meta};
      if(m.options){
        m.options=shuffle([...m.options]);
        if(m.kind===4&&m.options.join(' ')===answer)m.options.push(m.options.shift());
      }
      return [prompt,answer,hint,m];
    });
  }
  function setup(){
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
      $('next').textContent=!next||state.cursor===pack.end?'Свободная практика':s.phase==='practice'?'К маршруту →':
        next.phase==='retry'?'Разобрать ошибки →':next.period===1?(state.attempt?'Реванш →':next.cup?'Кубок →':'Начать матч →'):
        next.period?'Следующий период →':next.group!==s.group?'Следующая тема →':'Продолжить →';
      sync();return;
    }
    $('repeat').hidden=false;
    $('next').textContent=last?'К началу курса':sections[topic].lesson===sections[topic+1].lesson?'Продолжить →':'Следующий урок →';
  }
  let turn=0,timeout,voiceLine;
  function silence(){
    turn++;
    clearTimeout(timeout);
    if(voiceLine){voiceLine=null;speechSynthesis.cancel()}
  }
  function showSound(meta){
    const run=turn;
    const listen=document.createElement('button');listen.className='listen';listen.textContent='▶ Послушать';
    $('question').append(listen);
    const buttons=[...$('activities').children];
    buttons.forEach(b=>b.disabled=true);
    $('action').textContent='Послушай и выбери';
    $('feedback').textContent='Повтор звука бесплатный.';
    const finish=failed=>{
      if(run!==turn)return;
      clearTimeout(timeout);
      voiceLine=null;
      listen.disabled=failed;
      buttons.forEach(b=>b.disabled=false);
      if(failed){
        listen.textContent='Режим чтения';
        const line=document.createElement('div');line.textContent=meta.spoken;
        $('question').append(line);
        $('feedback').textContent='Нет звука. Прочитай фразу.';
        // A missing voice changes the assessed skill, not the child's accuracy.
        if(season)meta.asReading=true;
        else misses.add(current);
        saveMatch();
      }
    };
    if(season&&meta.asReading){finish(true);return}
    listen.onclick=()=>{
      if(run!==turn||busy)return;
      listen.disabled=true;listen.textContent='▶ Ещё раз';
      const voice=window.speechSynthesis?.getVoices().find(v=>v.localService&&/^en[-_]/i.test(v.lang));
      if(!voice){finish(true);return}
      const msg=new SpeechSynthesisUtterance(meta.spoken);msg.voice=voice;msg.lang=voice.lang;msg.rate=.85;
      voiceLine=msg;
      msg.onend=()=>{if(voiceLine===msg)finish(false)};
      msg.onerror=()=>{if(voiceLine===msg)finish(true)};
      timeout=setTimeout(()=>{if(voiceLine===msg){finish(true);speechSynthesis.cancel()}},30000);
      speechSynthesis.speak(msg);
    };
  }
  function iceCue(icon){
    // Choose free ice using the actual positions for this play, not the correct answer.
    const places=Object.values(actors).map(el=>el.style.transform.match(/-?[0-9.]+/g)).filter(Boolean);
    let best=-1,x=400,y=140;
    for(const cy of [146,80,205])for(const cx of [400,302,498,204,596,106]){
      const score=Math.min(145,...places.map(([px,py])=>Math.hypot(cx-px,cy-py+26)))-Math.abs(cx-400)*.035;
      if(score>best){best=score;x=cx;y=cy}
    }
    const size=Math.max(46,Math.min(88,best*.72));
    $('print').style.visibility='visible';$('print').setAttribute('transform','translate('+x+' '+y+')');
    $('symbol').removeAttribute('href');$('picture').textContent=icon;
    $('picture').setAttribute('font-size',size);$('picture').setAttribute('y',size*.34);
  }
  function present([prompt,,,meta]){
    silence();
    if(season){sync();$('routeBack').hidden=topic<pack.end||state.cursor===pack.end}
    const area=$('challenge');area.dataset.course=meta.skill;
    const first=prompt.split(' ')[0];
    const illustrated=/^(?:\p{Extended_Pictographic}|\p{Regional_Indicator})[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u200D\p{Emoji_Modifier}]*$/u.test(first);
    area.classList.toggle('withCue',illustrated);
    if(illustrated){
      const icon=document.createElement('span');icon.className='courseIcon';icon.textContent=first;
      $('question').replaceChildren(icon,document.createTextNode(prompt.slice(first.length).trim()));
      const count=Array.from(new Intl.Segmenter('en',{granularity:'grapheme'}).segment(first)).length;
      if(count===1)iceCue(first);
      else icon.classList.add('groupCue');
    }
    if(meta.skill==='listen'&&!demo)showSound(meta);
    else if(meta.skill==='listen')$('question').textContent=meta.spoken;
    if(meta.skill==='choose'&&!demo)$('feedback').textContent='';
  }
  return {clubGames:season?clubGames:null,playPeriod:season?playPeriod:null,setup,completed,results,welcome,deal,intro,present,silence,saveKey:`iceWords.course.v1:${pack.id}:${pack.revision}`};
})();
