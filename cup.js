'use strict';
// A friendly has its own checkpoint, never a club ledger entry. Derive goals
// from completed tasks so a reload during the shot cannot count it twice.
function penaltyGoal(faults) {
  return !faults.has(5) && !faults.has(6);
}
function cupScore(done, faults) {
  const clean = [0,1,2].filter(i => i < done && !faults.has(i)).length;
  const home = Number(done >= 3 && clean >= 2) + Number(done === 7 && penaltyGoal(faults));
  const away = [3,4].filter(i => i < done && faults.has(i)).length;
  return {clean, home, away};
}

function validCup(state, poolSize) {
  const {ids, done, faults} = state || {};
  return Number.isInteger(done) && done >= 0 && done <= 5 &&
    Array.isArray(ids) && ids.length === 5 && new Set(ids).size === 5 &&
    ids.every(i => Number.isInteger(i) && i >= 0 && i < poolSize) &&
    Array.isArray(faults) && faults.length <= 5 &&
    faults.every(i => Number.isInteger(i) && i >= 0 && i <= done && i < 5);
}

// Three prompts, irrespective of how many individual passes the play contains.
// A short play splits the receiver's skate into reception and carry.
function cupPhases(play){
  if(play.turns.length===2){
    const [pass,shot]=play.turns;
    const from=shot.from, start=pass.b, stop=shot.a-.02;
    play.turns.splice(1,0,{from,to:from,carry:true,a:start,b:stop,p:play.puck(start),q:play.puck(stop)});
    play.holds.splice(1,1,start,stop);
    play.carriers.splice(1,0,from);
    play.rush=play.holds.map(t=>play.paths.map(path=>path(t)));
  }
  const last=play.turns.length-1;
  return [0,Math.ceil(last/2),last,last+1];
}

// Preserve the first 16 indices for matches already saved on the device.
function friendlyPool(topics){
  const groups=[topics[2],topics[3],...topics.slice(6,-1)];
  return groups.flatMap(t=>t.items).filter(card=>/^[a-z]+$/i.test(card[1]));
}
function friendlyDraw(size,previous,shuffle,priority=[]){
  const last=previous?.ids||[];
  const rest=previous?.rest;
  const remaining=Array.isArray(rest)&&rest.length<=size-5&&new Set(rest).size===rest.length&&
    rest.every(i=>Number.isInteger(i)&&i>=0&&i<size&&!last.includes(i))?rest.slice():[];
  // Exhaust a partial deck before using the new one at the boundary.
  const carry=remaining.length<5?remaining.length:0;
  if(remaining.length<5){
    const ids=Array.from({length:size},(_,i)=>i);
    const available=ids.filter(i=>!last.includes(i)&&!remaining.includes(i));
    // Put the previous hand back after the boundary, never in the next hand.
    remaining.push(...shuffle(available),...shuffle(last.slice()));
  }
  const ids=remaining.splice(0,carry);
  for(const id of priority){
    if(ids.length===5)break;
    const pos=remaining.indexOf(id);
    if(pos>=0&&!last.includes(id))ids.push(...remaining.splice(pos,1));
  }
  while(ids.length<5)ids.push(remaining.shift());
  return {ids,rest:remaining};
}
if (typeof module !== 'undefined') module.exports = {cupScore, validCup, cupPhases, friendlyPool, friendlyDraw};
else if(!window.courseRun) (() => {
  const key = 'iceWords.cup.friendly.v1';
  const pool = friendlyPool(topics);
  const indexByWord=new Map(pool.map((card,i)=>[card[1],i]));
  const enter = document.createElement('button');
  enter.id = 'cupEnter';
  enter.textContent = 'Чемпионат';
  $('modes').append(enter);
  enter.onclick = () => openMatch(false);
  $('cupReplay').onclick = () => openMatch(true);
  function openMatch(fresh) {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
    if (!validCup(saved, pool.length)) saved=null;
    if (fresh || !saved){
      const practiced=Array.isArray(club.practicedWords)?club.practicedWords:[];
      const priority=practiced.map(w=>indexByWord.get(w)).filter(Number.isInteger);
      // A first match with little history starts with short words, not a placement test.
      if(!saved&&priority.length<5){
        const short=pool.flatMap(([,word],i)=>word.length<=4?[i]:[]);
        priority.push(...shuffle(short));
      }
      const hand=friendlyDraw(pool.length,saved,shuffle,priority);
      saved={done:0,faults:[],...hand,ids:shuffle(hand.ids)};
    }
    const {ids,rest}=saved;
    playCupPeriod({cards:ids.map(i=>pool[i]),saved,exit:()=>start(club.mode),
      checkpoint({done,ticket,faults}){
        try {
          localStorage.setItem(key, JSON.stringify({ids, rest, done, ticket, faults}));
          $('cupSave').textContent = '';
        } catch { $('cupSave').textContent = 'Матч не сохранён'; }
      }
    });
  }
})();

// Same rink and rules for a friendly and one period of a learning match.
// Callers own their checkpoints; the friendly never writes to the course or club.
function playCupPeriod({cards,saved,exit,checkpoint,period=0,prior={home:0,away:0},onBreak}){
  cup?.close();
  const labels = ['Начало атаки','Розыгрыш','Бросок','Сейв № 1','Сейв № 2','Выход один на один','Бросок'];
  const size=cards.length||saved.done; // Local season restores a completed break without the previous hand.
  const modeAt=index=>index<3?0:index<5?5:4;
  const help = $('help'), helpText = help.textContent, helpLabel = help.getAttribute('aria-label');
  let ticket,phases;
  function close(){
    cup = null;
    document.querySelector('main').classList.remove('inCup');
    $('cupBar').hidden = true;
    help.textContent = helpText;
    help.setAttribute('aria-label', helpLabel);
  }
  $('cupExit').onclick=()=>{close();exit()};
  function scoreAt(done){
    const score=cupScore(done,misses);
    return {home:prior.home+score.home,away:prior.away+score.away};
  }
  // Partial input and help survive a reload, but only a completed card emits an answer.
  let draft={wrong:!!saved.draft?.wrong,hint:!!saved.draft?.hint};
  function save(done){
    let answer;
    if(done>current){
      const meta=queue[current][3];
      if(period)answer={index:current,taskId:meta.taskId,...draft,asReading:!!meta.asReading};
      draft={wrong:false,hint:false};
    }
    checkpoint({done,ticket,faults:[...misses],typed:done===current?typed:'',draft},scoreAt(done),answer);
  }
  function scoreboard(done){
    const {home,away}=scoreAt(done);
    $('cupScore').textContent=home+':'+away;
  }
  function open(){
    cup = {save, prompt, advance:completeTask, close, fault(reason){draft[reason]=true}};
    resetArena(modeAt(saved.done), false);
    document.querySelector('main').classList.add('inCup');
    $('cupBar').hidden = false;
    $('cupReplay').hidden = true;
    help.textContent = 'Подсказка';
    help.setAttribute('aria-label','Подсказка — задание не будет чистым');
    $('keys').hidden=false;help.disabled = false;
    $('banner').textContent = '';
    $('title').textContent=period?'Матч с волками':'Товарищеский матч';
    $('cupSave').textContent=period?storageProblem:'';
    if(period)showClub();
    const t=saved.ticket;
    ticket=t?.version===2 && t.force===-1 && Number.isInteger(t.seed) &&
      [t.last,t.previous,t.finisher].every(Number.isInteger) ? t : null;
    queue = cards;
    misses = new Set(saved.faults);
    current = saved.done;
    rivalKit = Collection.items.kits[5];
    scoreboard(current);
    if (current === size) { prepareIce(size-1); finishMatch(); return; }
    prepareIce(current);
    ask(period&&saved.typed?saved:undefined);
  }
  function prepareIce(index) {
    actors = {};
    $('figures').replaceChildren();
    mode = modeAt(index);
    attack=mode===0 ? Attack.generate(-1,ticket) : null;
    Attack.rink(attack?.k>=7);
    if(attack){
      ticket=attack.ticket;
      phases=cupPhases(attack);
      total=attack.turns.length;
      step=phases[index];
      passes.carriers[total]=attack.carriers;
    }else{
      total=2;step=index-(mode===4?5:3);
      passes.carriers={...oldOrders};
    }
    rush=null;
    order = [0,2];
    $('disk').style.transition = 'none';
    draw(true);
    $('disk').getBoundingClientRect();
    $('disk').style.transition = '';
  }
  function prompt() {
    $('title').textContent=attack?.title||(mode===4?'Буллит Локо':period?'Защита ворот':'Товарищеский матч');
    $('status').textContent=attack?.turns[step].carry?'Ведение':current===2&&attack.k===6?'Добивание':labels[current];
    if(period){
      $('count').textContent='Период '+period+' из 3';
      $('number').textContent=(current+1)+' / '+size;
      if(mode===4){
        $('railLabel').textContent='Буллит';
        $('explain').textContent='Два ответа без ошибок и подсказок — ещё один гол Локо.';
        return;
      }
      $('railLabel').textContent=attack?'Атака':'Защита';
      $('explain').textContent=attack?'Два самостоятельных ответа из трёх — гол. Время не ограничено.':'Ответь без ошибок и подсказок, чтобы отбить шайбу.';
      return;
    }
    $('count').textContent = '1 период · без наград';
    $('railLabel').textContent = attack ? 'Атака' : 'Защита';
    $('feedback').textContent = misses.has(current) ? 'Не считается чистым. Закончи слово!' :
      attack ? `Чистых ответов: ${cupScore(current, misses).clean} из 3. Для гола нужно 2.` :
      'Без ошибок и подсказок — сейв!';
    $('explain').textContent = 'Три задания в атаке: для гола нужны два ответа без ошибок и подсказок. Затем два сейва: ошибка или подсказка — гол волков. Закончи каждое слово. Время не ограничено.';
  }
  function completeTask() {
    const done = current + 1;
    save(done);
    const blocked = done === 7 ? !penaltyGoal(misses) : done === 3 && !cupScore(done, misses).home;
    const conceded = mode === 5 && misses.has(current);
    // The trail reflects accuracy, never typing speed.
    const power=misses.has(current) ? .5 : .94;
    function playTurn(){
      launchPuck(power,{blocked,conceded});
      if(attack && step<phases[done]){
        rinkMove(animationMs+45,()=>{step++;playTurn()});
        return;
      }
      afterTurn(done,blocked,conceded);
    }
    playTurn();
  }
  function afterTurn(done,blocked,conceded){
    $('feedback').textContent = misses.has(current) ? (period?'Ответ принят!':'Слово собрано!') : 'Чистый ответ!';
    const shot = done === 3 || done === 7;
    const impact = attack ? animationMs : flight + (mode === 5 ? 95 : shot ? 420 : 0);
    rinkMove(impact, () => {
      if (shot && !blocked) visuals.goal();
      if (mode === 5 && !conceded) visuals.save();
      scoreboard(done);
      $('banner').textContent = done < 3 ? (attack.turns[step-1].carry?'ПРОРЫВ!':attack.turns[step-1].shot?'ОТСКОК!':'ПАС!') : shot ? (blocked ? 'ОТБИТО!' : 'ГОЛ!') :
        done === 6 ? 'ПРОРЫВ!' : conceded ? 'ГОЛ ВОЛКОВ!' : 'СЕЙВ!';
    });
    const wait = shot ? 1450 : mode === 5 ? flight + 320 : 290;
    const read=period&&(queue[current][3].kind===4||$('question').querySelector('.gapMark.solved'));
    move(Math.max(visuals.motionMs(impact+wait),read?950:0),()=>{
      $('banner').textContent = '';
      current = done;
      if (done === size) { finishMatch(); return; }
      if (done === 3 || done === 5) prepareIce(done);
      ask();
    });
  }
  function finishMatch() {
    busy = true;
    $('keys').hidden=true;help.disabled=true;
    Activities.clear();
    $('print').style.visibility = 'hidden';
    $('challenge').hidden = true;
    scoreboard(size);
    $('cupReplay').hidden=!!period;
    const {home,away,clean}=cupScore(size,misses);
    $('status').textContent = 'Матч окончен';
    $('count').textContent = '';
    $('progress').replaceChildren();
    $('layer').replaceChildren();
    if(period){
      $('action').textContent=period===3?'Матч окончен':'Перерыв';
      $('status').textContent='Период '+period+' из 3';
      $('number').textContent='';$('railLabel').textContent='';$('explain').textContent='';
      onBreak();return;
    }
    $('action').textContent = home > away ? 'Победа!' : home === away ? 'Ничья' : 'Поражение';
    $('number').textContent = `${home}:${away}`;
    $('railLabel').textContent = '';
    $('explain').textContent = `Атака: ${clean} из 3 без ошибок и подсказок. Сейвы: ${2-away} из 2. Товарищеский матч без наград.`;
  }
  open();
}
