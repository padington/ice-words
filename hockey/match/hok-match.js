'use strict';
function freshHokDraft(){return {typed:'',high:0,wrong:0,hint:false,left:5000}}
// Old games recorded mistakes and the score, not continuous skating positions.
// Resume at a faceoff. Replaying those answers through new physics would change goals.
function migrateCupGame(saved,seed,cards){
  const {past=[],done,faults,draft:old}=saved;
  const prior=friendlyPrior(past),score=cupScore(done,new Set(faults));
  const state=hokFlow(5).open(past.length+1,{home:prior.home+score.home,away:prior.away+score.away},seed);
  state.done=done;
  const answers=[];
  for(const [period,errors] of [...past,faults].entries()){
    const count=period===past.length?done:5;
    for(let i=0;i<count;i++)answers.push({wrong:Number(errors.includes(i)),hint:false});
  }
  const draft=freshHokDraft();
  draft.hint=!!old?.hint;
  draft.wrong=Number(!!old?.wrong||(!draft.hint&&faults.includes(done)));
  draft.typed=typeof saved.typed==='string'?saved.typed:'';
  const card=cards?.[answers.length];
  if(card)Activities.restoreWordStart(draft,card[1]);
  draft.high=draft.typed.length;
  if(card&&!validHokProgress(card,draft)){
    draft.typed='';draft.high=0;
  }
  return {seed,state,answers,losses:0,draft};
}
function nextHokPeriod(game,flow){
  const s=game.state;
  const state=flow.open(s.period+1,s.score,(game.seed+s.period)>>>0);
  state.recent=s.recent;
  return {...game,state,draft:freshHokDraft()};
}
function validHokMatch(snapshot,flow,length,cards){
    const {state:s,answers,draft}=snapshot;
    const between=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
    const answer=a=>between(a?.wrong,Number.MAX_SAFE_INTEGER)&&typeof a.hint==='boolean';
    if(!between(snapshot.seed,0xffffffff)||!between(snapshot.losses,3*length)||
      !between(s?.period,3)||!s.period||!between(s.done,length)||!between(s.seed,0xffffffff)||!flow.validRoute(s)||
      !Array.isArray(answers)||answers.length!==(s.period-1)*length+s.done||!answers.every(answer)||
      !between(s.score?.home,answers.length)||!between(s.score?.away,answers.length)||
      !answer(draft)||!Number.isFinite(draft.left)||draft.left<0||draft.left>5000||typeof draft.typed!=='string')return false;
    const {puck,players}=s.ice;
    const ids=HokLines.isSupport(puck.owner)||players[7]?HokLines.ids:[1,31,4,5,8,9];
    if(!ids.every(id=>Array.isArray(players[id])&&players[id].length===2&&players[id].every(Number.isFinite)))return false;
    if(puck.owner===null?!(Number.isFinite(puck.x)&&Number.isFinite(puck.y)):
      !ids.includes(puck.owner)||puck.anchor!==([1,31].includes(puck.owner)?'mitt':'blade'))return false;
    if(s.done===length)return draft.typed==='';
    return validHokProgress(cards[answers.length],draft);
  }

// One live rink per period. The caller owns the journal and the intermission.
function playHokPeriod({game,flow,length,cards,opponent,theme,periods=3,checkpoint,onBreak,onPause}){
  const limit=5000,help=$('help');
  const who=opponent?.short||'Волки',whose=opponent?.genitive||'волков';
  let rink,raf,deadline=0,failed=false,paused=false;
  const controller={continuous:true,prompt,advance:complete,save,beforeKey,close};
  const scoreText=()=>`${game.state.score.home}:${game.state.score.away}`;
  function commit(next){
    if(!checkpoint(next)){failed=true;close();return false}
    game=next;return true;
  }
  function resume(){
    if(failed)return;
    paused=false;
    const s=game.state,offset=(s.period-1)*length;
    resetArena(0,false);cup=controller;
    rivalKit=opponent?.kit||Collection.items.kits[5];queue=cards.slice(offset,offset+length);total=length;busy=true;
    misses=new Set(game.answers.slice(offset).flatMap((a,i)=>a.wrong||a.hint?[i]:[]));
    if(game.draft.wrong||game.draft.hint)misses.add(s.done);
    $('banner').textContent='';$('keys').hidden=false;$('challenge').hidden=false;
    rink=coachIce(s.ice,arrive,{fullTeam:true});
    question(true);
  }
  let previewProgress=0;
  function question(resume=false){
    if(failed||paused||cup!==controller)return;
    current=step=game.state.done;help.disabled=false;$('banner').textContent='';
    previewProgress=0;
    ask({typed:game.draft.typed,draft:game.draft});
    if(failed)return;
    $('feedback').textContent=resume&&game.draft.typed?'Продолжаем с места остановки!':game.state.stolen?who+' отобрали шайбу. Продолжай то же задание!':game.lastPlay||(!game.state.done?'Выиграй вбрасывание!':'Продолжай игру!');
    arm();
  }
  function prompt(){
    const {state:s}=game, ours=s.ice.possession==='home';
    $('cupScore').textContent=scoreText();$('count').textContent=`${theme?theme+' · ':'Период '}${s.period}/${periods}`;
    $('title').textContent=ours?'Шайба у Локо':s.ice.possession==='away'?'Шайба у '+whose:'Шайба свободна';
    $('status').textContent=flow.task(s);
    $('railLabel').textContent=ours?'Атака':s.ice.possession==='away'?'Оборона':'Борьба';
    $('number').textContent=`${s.done+1} / ${length}`;
    $('progress').innerHTML=queue.map((_,i)=>`<i class="${i<s.done?'hit':i===s.done?'current':''}"></i>`).join('');
    $('explain').textContent=s.immune?'Шайба под защитой до конца этого хода.':ours?'На ответ — 5 секунд. Новая буква или часть фразы даёт ещё 5.':'Закончи задание. Таймер отбора не идёт.';
  }
  function arrive(frame){
    if(failed||paused)return;
    if(frame.kind==='goal'){
      $('cupScore').textContent=scoreText();$('banner').textContent=frame.direction>0?'ГОЛ ЛОКО!':'ГОЛ '+whose.toUpperCase()+'!';
    }else if(frame.kind==='faceoff')$('banner').textContent='';
    const labels={rebound:'Шайба свободна',pickup:'Подбор',save:'Сейв!',post:'Штанга!',miss:'Мимо!',intercept:'Перехват',whistle:'Сирена'};
    if(labels[frame.kind])$('status').textContent=labels[frame.kind];
  }
  function resolve(s,{wrong,hint}){
    return flow.complete(s,{period:s.period,index:s.done,wrong:!!wrong,hint,corrected:true});
  }
  function save(index,input,progress){
    if(busy||failed||!game||game.state.done!==index)return;
    if(deadline&&input.high>game.draft.high)deadline=performance.now()+limit;
    if(!commit({...game,draft:{...input,left:remaining()}}))return;
    // Only a changed position previews the next movement. Never persist its outcome.
    if(progress===previewProgress)return;
    previewProgress=progress;
    waitForAnswer();
    const preview=resolve(game.state,input);
    if(preview?.frames.length)rink.prepare(preview.frames[0],progress,input.typed.length);
  }
  // Let the 140 ms prefix preview settle. No per-frame work or reads of layout.
  let idleTimer;
  function clearStance(){
    clearTimeout(idleTimer);
    for(const g of $('figures').querySelectorAll('[data-stance]'))delete g.dataset.stance;
  }
  function waitForAnswer(){
    clearStance();
    idleTimer=setTimeout(()=>{
      if(busy||paused||failed||cup!==controller||document.hidden)return;
      const {players,puck}=HokLines.expand(game.state.ice);
      const [x,y]=puck.owner==null?[puck.x,puck.y]:players[puck.owner];
      // Only the closest field player on either side reacts, even on a loose puck.
      const pair=new Map();
      for(const g of $('figures').querySelectorAll('.iw-skater')){
        const id=Number(g.querySelector('.iw-number').textContent),home=HokLines.isHome(id);
        const [px,py]=players[id],distance=Math.hypot(x-px,y-py);
        if(!pair.has(home)||distance<pair.get(home).distance)pair.set(home,{g,distance});
      }
      for(const [home,{g}] of pair)g.dataset.stance=home===HokLines.isHome(puck.owner)?'scan':'check';
    },480);
  }
  function remaining(){return deadline?Math.max(0,Math.min(limit,deadline-performance.now())):game.draft.left}
  function stop(){clearStance();cancelAnimationFrame(raf);deadline=0;meter.hidden=true}
  function arm(){
    stop();
    waitForAnswer();
    const s=game.state;
    if(s.ice.possession!=='home'||s.immune||document.hidden)return;
    deadline=performance.now()+game.draft.left;
    meter.hidden=false;meter.firstElementChild.textContent='До отбора';
    function tick(){
      if(!deadline||busy||failed||paused)return;
      const left=remaining();
      if(left<=0){turnover();return}
      meter.dataset.phase=left<1000?'charge':left<2500?'warning':'guard';
      meter.lastElementChild.style.setProperty('--fill',left/limit);
      raf=requestAnimationFrame(tick);
    }
    tick();
  }
  function beforeKey(){
    if(deadline&&performance.now()>=deadline){turnover();return false}
    return !failed&&!paused;
  }
  function turnover(){
    stop();
    const change=flow.steal(game.state);
    if(!change||failed||paused)return;
    if(!commit({...game,state:change.next,losses:game.losses+1,draft:{...game.draft,left:limit}}))return;
    busy=true;help.disabled=true;$('status').textContent='5 секунд — отбор!';
    rink.play(change.frames,()=>{
      if(failed||paused)return;
      prompt();busy=false;help.disabled=false;waitForAnswer();
      $('feedback').textContent=who+' отобрали шайбу. Продолжай то же задание!';
    });
  }
  function outcome(s,turn,d){
    const frames=turn.frames,has=k=>frames.some(f=>f.kind===k);
    if(turn.goal)return turn.goal==='home'?'Гол Локо!':who+' забили.';
    if(has('post'))return 'Штанга! Борись за отскок.';
    if(has('miss'))return 'Мимо ворот. Шайба свободна.';
    if(has('save')){
      const goalie=frames.find(f=>f.kind==='save').direction<0?'Вратарь '+whose:'Наш вратарь';
      return goalie+(has('rebound')?' отбил шайбу!':' поймал шайбу!');
    }
    if(has('intercept')&&turn.next.ice.possession==='home')return 'Шайба снова у нас!';
    if(has('loose'))return 'Шайба свободна. Подбери её!';
    if(has('block'))return 'Бросок заблокирован!';
    if(s.stolen&&turn.next.ice.possession==='away')return who+' продолжают атаку!';
    if((d.wrong||d.hint)&&turn.next.ice.possession==='away')return (d.hint?'С подсказкой':'С ошибкой')+' — шайба у '+whose+'.';
    if(s.ice.possession==='home'&&turn.next.ice.possession==='home'&&(d.wrong||d.hint))return 'Ответ принят. Продолжаем атаку!';
    return '';
  }
  function complete(result){
    if(typeof result?.clean!=='boolean'||failed||paused||cup!==controller)return;
    const {state:s}=game;
    if(s.done!==current||s.done===length)return;
    stop();
    const answer={wrong:result.wrong,hint:result.hint};
    const turn=resolve(s,answer);
    if(!turn)return;
    const lastPlay=outcome(s,turn,answer);
    if(!commit({...game,state:turn.next,lastPlay,draft:freshHokDraft(),answers:game.answers.concat(answer)}))return;
    if(lastPlay)$('feedback').textContent=lastPlay;
    help.disabled=true;$('progress').children[current]?.classList.add('hit');
    rink.play(turn.frames,()=>{
      if(failed||paused)return;
      if(game.state.done===length)onBreak();else question();
    });
  }
  function close(){
    paused=true;LessonCards.silence();stop();rink?.cancel();rink=null;
    if(cup===controller)cup=null;
    busy=true;
    document.removeEventListener('visibilitychange',visibility);
    window.removeEventListener('pagehide',onPause);
  }
  function visibility(){
    if(document.hidden){
      onPause();
      // A friendly keeps its controller on screen; freeze its saved clock too.
      if(cup===controller)stop();
    }
    else if(cup===controller&&!busy&&!failed&&!paused&&!deadline)arm();
  }
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',onPause);
  resume();
  return controller;
}

// A friendly pilot has its own journal. It never updates the coach, the club or the league.
function openHokPilot(){
  const key='iceWords.hok.pilot.v1', flow=hokFlow();
  const main=document.querySelector('main'), help=$('help');
  const dialog=document.createElement('dialog');
  dialog.id='hokBoard';dialog.setAttribute('aria-labelledby','hokTitle');
  dialog.innerHTML=`<b>ЛОКО · ПРОБНЫЙ МАТЧ</b><h2 id="hokTitle"></h2><p id="hokInfo"></p>
    <div id="hokReview"></div>
    <label id="hokChoose" hidden>Тема на весь матч<select id="hokTheme"></select></label>
    <button id="hokGo"></button><a href="?play&debug&episodes">← К эпизодам</a>`;
  document.body.append(dialog);
  // The final training entry is a cross-topic mix, not a single match theme.
  const themes=topics.slice(0,-1), picker=$('hokTheme');
  themes.forEach(({name},i)=>picker.add(new Option(name,i)));
  picker.selectedIndex=themes[topic]?topic:2;
  dialog.oncancel=e=>e.preventDefault();dialog.onkeydown=e=>e.stopPropagation();
  main.classList.add('inCup','hokPilot');
  $('cupBar').hidden=false;$('cupReplay').hidden=true;
  $('cupExit').textContent='Ⅱ Пауза';$('cupExit').onclick=pause;
  $('cupStars').textContent='5 на 5';$('cupSave').textContent='';
  help.textContent='Подсказка';help.setAttribute('aria-label','Подсказка — ответ не будет самостоятельным');
  let game,revision,session,failed=false,release;
  function close(){session?.close();session=null}
  const scoreText=()=>`${game.state.score.home}:${game.state.score.away}`;
  function panel(title,info,action,fn,choose=false){
    busy=true;help.disabled=true;
    $('hokTitle').textContent=title;$('hokInfo').textContent=info;
    $('hokChoose').hidden=!choose;
    $('hokReview').replaceChildren();
    const go=$('hokGo');go.hidden=!fn;go.textContent=action;
    go.onclick=()=>{go.disabled=true;dialog.close();fn();go.disabled=false};
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
  }
  function fail(message){
    failed=true;close();
    panel('Матч остановлен',message,'Загрузить заново',()=>location.reload());
  }
  // The last confirmed snapshot includes the active word and the entire resolved play.
  function commit(next){
    if(failed)return false;
    try{
      if(localStorage.getItem(key)!==revision){fail('Матч изменился в другой вкладке.');return false}
      const data=JSON.stringify(next);
      if(data!==revision)localStorage.setItem(key,data);
      revision=data;game=next;return true;
    }catch{fail('Не удалось сохранить ход. Проверь свободное место и доступ к хранилищу.');return false}
  }
  function load(){
    try{
      revision=localStorage.getItem(key);
      if(revision!==null){
        game=JSON.parse(revision);
        if((game.version===2&&(typeof game.theme!=='string'||!game.theme.trim()))||
          !validHokDeck(game.cards,game.version)||!validHokMatch(game,flow,20,game.cards))throw Error('invalid');
        const selected=themes.findIndex(t=>t.name===game.theme);
        if(selected!==-1)picker.selectedIndex=selected;
        if(game.state.done===20){report();return}
      }
    }catch{fail('Не удалось прочитать пробный матч. Сохранение не перезаписано.');return}
    if(game){resume();return}
    panel('Локомотив — Полярные волки','3 периода по 20 заданий. Атакуем вправо. Если 5 секунд не продвигаться, соперник отберёт шайбу. Продолжай то же задание — теперь ты в защите. Игра без наград.','На вбрасывание',newMatch,true);
  }
  function newMatch(){
    const seed=crypto.getRandomValues(new Uint32Array(1))[0]||1;
    const theme=themes[picker.selectedIndex];
    const cards=hokExercises(theme,club.practicedWords||[],seed);
    if(!validHokDeck(cards,2)){fail('Не загрузился словарь матча.');return}
    if(commit({version:2,theme:theme.name,seed,cards,answers:[],draft:freshHokDraft(),losses:0,state:flow.open(1,{home:0,away:0},seed)}))resume();
  }
  function resume(){
    if(!failed)session=playHokPeriod({game,flow,length:20,cards:game.cards,checkpoint:commit,onBreak:report,onPause:pause});
  }
  function report(){
    busy=true;
    const {state:s,answers}=game,final=s.period===3;
    const rows=final?answers:answers.slice(-20),clean=rows.filter(a=>!a.wrong&&!a.hint).length;
    const outcome=s.score.home===s.score.away?'Ничья':s.score.home>s.score.away?'Победа Локо!':'Победа волков';
    $('cupScore').textContent=scoreText();$('count').textContent=`Период ${s.period}/3`;
    panel(`${final?outcome:'Перерыв после '+s.period+'-го периода'} · ${scoreText()}`,
      `Самостоятельно: ${clean} из ${rows.length}. Подсказки: ${rows.filter(a=>a.hint).length}. Потери по таймеру за матч: ${game.losses}.`,
      final?'Реванш':`Начать ${s.period+1}-й период`,()=>{
        close();
        if(final){newMatch();return}
        if(commit(nextHokPeriod(game,flow)))resume();
      },final);
    const words=new Set();
    rows.forEach((a,i)=>{if(a.wrong||a.hint)words.add(game.cards[answers.length-rows.length+i][1])});
    $('hokReview').textContent=words.size?'Повтори: '+[...words].join(', '):'Все ответы без ошибок и подсказок!';
  }
  function pause(){
    if(!game||failed||!session||dialog.open)return;
    if(!busy)saveMatch();
    if(failed)return;
    close();
    if(game.state.done===20){report();return}
    const theme=game.theme?`Тема: ${game.theme}. `:'';
    panel(`Пауза · ${scoreText()}`,`${theme}Период ${game.state.period}. Завершено ${game.state.done} из 20. Ввод сохранён.`, 'Продолжить',resume);
  }
  window.addEventListener('pagehide',()=>{pause();release?.()});
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  window.addEventListener('storage',e=>{
    // A pagehide save from the outgoing document can arrive before the
    // new lock callback or after a newer checkpoint. Compare live storage.
    if(failed||revision===undefined||(e.key!==null&&e.key!==key))return;
    try{
      if(localStorage.getItem(key)!==revision)fail('Сохранение изменилось в другой вкладке.');
    }catch{fail('Не удалось проверить сохранение матча.')}
  });
  busy=true;
  if(!navigator.locks){load();return}
  navigator.locks.request(key,{ifAvailable:true},lock=>{
    if(!lock){fail('Пробный матч уже открыт. Закрой другую вкладку и обнови страницу.');return}
    return new Promise(resolve=>{release=resolve;load()});
  }).catch(()=>fail('Не удалось открыть пробный матч.'));
}
