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
  const {ids, done, faults, past = []} = state || {};
  const validFaults = (list, limit) => Array.isArray(list) && list.length <= 5 &&
    new Set(list).size === list.length &&
    list.every(i => Number.isInteger(i) && i >= 0 && i <= limit && i < 5);
  return Number.isInteger(done) && done >= 0 && done <= 5 &&
    Array.isArray(ids) && (ids.length === 5 || ids.length === 15) &&
    new Set(ids).size === ids.length && ids.every(i => Number.isInteger(i) && i >= 0 && i < poolSize) &&
    validFaults(faults, done) && Array.isArray(past) && past.length < ids.length / 5 &&
    past.every(list => validFaults(list, 4));
}

// Only the continue button moves a finished period into past. Until then
// done === 5 restores the intermission (or the final result), not a new deal.
function friendlyPrior(past) {
  const total = {home:0, away:0, clean:0};
  for (const faults of past) {
    const score = cupScore(5, new Set(faults));
    total.home += score.home;
    total.away += score.away;
    total.clean += score.clean;
  }
  return total;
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
function friendlyDraw(size,previous,shuffle,priority=[],count=5){
  const last=previous?.ids||[];
  const rest=previous?.rest;
  const remaining=Array.isArray(rest)&&rest.length<=size-last.length&&new Set(rest).size===rest.length&&
    rest.every(i=>Number.isInteger(i)&&i>=0&&i<size&&!last.includes(i))?rest.slice():[];
  // Exhaust a partial deck before using the new one at the boundary.
  const carry=remaining.length<count?remaining.length:0;
  if(remaining.length<count){
    const ids=Array.from({length:size},(_,i)=>i);
    const available=ids.filter(i=>!last.includes(i)&&!remaining.includes(i));
    // Put the previous hand back after the boundary, never in the next hand.
    remaining.push(...shuffle(available),...shuffle(last.slice()));
  }
  const ids=remaining.splice(0,carry);
  for(const id of priority){
    if(ids.length===count)break;
    const pos=remaining.indexOf(id);
    if(pos>=0&&!last.includes(id))ids.push(...remaining.splice(pos,1));
  }
  while(ids.length<count)ids.push(remaining.shift());
  return {ids,rest:remaining};
}
if (typeof module !== 'undefined') module.exports = {cupScore, validCup, cupPhases, friendlyPool, friendlyDraw, friendlyPrior};
else if(!window.courseRun) (() => {
  const key = 'iceWords.cup.friendly.v1';
  const pool = friendlyPool(topics);
  const indexByWord=new Map(pool.map((card,i)=>[card[1],i]));
  const enter = document.createElement('button');
  enter.id = 'cupEnter';
  enter.textContent = 'Товарищеский матч';
  $('modes').append(enter);
  enter.onclick = () => openMatch(false);
  $('cupReplay').onclick = () => { if (cup && !$('cupReplay').hidden) openMatch(true); };
  function remember(inFriendly) {
    try { history.replaceState({...history.state, inFriendly}, ''); } catch {}
  }
  function openMatch(fresh, restoring=false) {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
    if (!validCup(saved, pool.length)) saved=null;
    // ?play is the direct practice link. Keep that entry between questions;
    // a break or a final, however, always returns to its scoreboard.
    if (restoring && (!saved || (!history.state?.onIce && saved.done!==5))) return;
    if (fresh || !saved){
      const practiced=Array.isArray(club.practicedWords)?club.practicedWords:[];
      const priority=practiced.map(w=>indexByWord.get(w)).filter(Number.isInteger);
      // A first match with little history starts with short words, not a placement test.
      if(!saved&&priority.length<15){
        const short=pool.flatMap(([,word],i)=>word.length<=4?[i]:[]);
        priority.push(...shuffle(short));
      }
      const {ids,rest}=friendlyDraw(pool.length,saved,shuffle,priority,15);
      // Keep the most recently practised words in the first hand. Shuffle
      // within each period only once, before saving the whole fixture.
      const plan=[];
      for(let i=0;i<15;i+=5)plan.push(...shuffle(ids.slice(i,i+5)));
      saved={done:0,faults:[],rest,ids:plan};
    }
    // Finish old five-card games as promised; only the next match is 3 × 5.
    remember(saved.ids.length===15);
    playFriendly(saved);
  }
  function playFriendly({ids,rest,past=[],...saved}) {
    const offset = past.length * 5;
    const cards = ids.slice(offset,offset+5).map(i=>pool[i]);
    let last;
    playCupPeriod({cards,saved,period:past.length+1,periods:ids.length/5,prior:friendlyPrior(past),
      exit(){remember(false);start(club.mode)},
      onContinue(faults){
        playFriendly({ids,rest,past:[...past,faults],done:0,faults:[]});
      },
      checkpoint(snapshot){
        try {
          const data = JSON.stringify({ids,rest,past,...snapshot});
          if (data!==last) localStorage.setItem(key,data);
          last=data;
          $('cupSave').textContent = '';
        } catch { $('cupSave').textContent = 'Матч не сохранён'; }
      }
    });
  }
  // A new visit still starts on the square. Only reload this tab into the match.
  if (!arriving && !location.hash && history.state?.inFriendly &&
      performance.getEntriesByType('navigation')[0]?.type==='reload') openMatch(false,true);
})();

// Same rink and rules for a friendly and one period of a learning match.
// Callers own their checkpoints; the friendly never writes to the course or club.
function playCupPeriod({cards,saved,exit,checkpoint,period=1,prior={home:0,away:0},onBreak,
                        periods=onBreak?3:1,onContinue,opponent}){
  cup?.close();
  const learning = !!onBreak; // The course owns its own intermission and answer protocol.
  const controller = {opponent, save, prompt, advance:completeTask, close};
  let completed = saved.done, nextPeriod;
  const labels = ['Начало атаки','Розыгрыш','Бросок','Сейв № 1','Сейв № 2','Выход один на один','Бросок'];
  const size=cards.length||saved.done; // Local season restores a completed break without the previous hand.
  const modeAt=index=>index<3?0:index<5?5:4;
  const help = $('help'), helpText = help.textContent, helpLabel = help.getAttribute('aria-label');
  const rivalName = opponent && $('cupScore').parentNode.lastChild;
  const defaultName = rivalName?.nodeValue;
  if(opponent) rivalName.nodeValue = ' '+opponent.name;
  let ticket,phases;
  function close(){
    if(opponent) rivalName.nodeValue = defaultName;
    nextPeriod?.remove();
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
  const flags=input=>({wrong:!!input?.wrong,hint:!!input?.hint});
  function save(index,input=saved.draft){
    if(cup!==controller || index!==current || index!==completed || index>=size)return;
    const draft=flags(input);
    if(draft.wrong||draft.hint)misses.add(index);
    checkpoint({done:index,ticket,faults:[...misses],typed:input?.typed??'',draft},scoreAt(index));
  }
  function scoreboard(done){
    const {home,away}=scoreAt(done);
    $('cupScore').textContent=home+':'+away;
  }
  function open(){
    cup = controller;
    resetArena(modeAt(saved.done), false);
    document.querySelector('main').classList.add('inCup');
    $('cupBar').hidden = false;
    $('cupReplay').hidden = true;
    help.textContent = 'Подсказка';
    help.setAttribute('aria-label','Подсказка — задание не будет чистым');
    $('keys').hidden=false;help.disabled = false;
    $('banner').textContent = '';
    $('title').textContent=opponent?'Чемпионат':learning?'Матч с волками':'Товарищеский матч';
    $('cupSave').textContent=learning?storageProblem:'';
    if(learning)showClub();
    const t=saved.ticket;
    ticket=t?.version===2 && t.force===-1 && Number.isInteger(t.seed) &&
      [t.last,t.previous,t.finisher].every(Number.isInteger) ? t : null;
    queue = cards;
    misses = new Set(saved.faults);
    current = saved.done;
    rivalKit = opponent?.kit ?? Collection.items.kits[5];
    scoreboard(current);
    if (current === size) {
      prepareIce(size-1);
      if(mode===5)prepareDefense(true);
      finishMatch();return;
    }
    prepareIce(current);
    // Reserve all three hands and this attack before the very first prompt.
    if (!learning && !current && !saved.ticket && !saved.typed) save(0);
    const target = queue[current][1].toLowerCase();
    // Friendlies and league fixtures store indices, not the old vocabulary cards.
    if (!learning || opponent) Activities.restoreWordStart(saved,target);
    const partial = typeof saved.typed==='string' && saved.typed.length<target.length &&
      target.startsWith(saved.typed.toLowerCase());
    ask(partial&&saved.typed?saved:undefined,flags(saved.draft));
  }
  function prepareIce(index) {
    clearDefense();
    actors = {};
    $('figures').replaceChildren();
    mode = modeAt(index);
    attack=mode===0 ? Attack.generate(-1,ticket) : null;
    Attack.rink();
    if(attack){
      ticket=attack.ticket;
      phases=cupPhases(attack);
      total=attack.turns.length;
      step=phases[index];
      passes.carriers[total]=attack.carriers;
    }else{
      total=2;step=index-(mode===4?5:3);
      if(mode===5)defenseSeed=(ticket?.seed??period)>>>0;
      passes.carriers={...oldOrders};
    }
    rush=null;
    order = [0,2];
    $('disk').style.transition = 'none';
    if(mode!==5)draw(true);
    $('disk').getBoundingClientRect();
    $('disk').style.transition = '';
  }
  function prompt() {
    $('title').textContent=attack?.title||(mode===4?'Буллит Локо':learning||opponent?'Защита ворот':'Товарищеский матч');
    $('status').textContent=attack?.turns[step].carry?'Ведение':current===2&&attack.k===6?'Добивание':defense?.title??labels[current];
    $('count').textContent=periods===1?'1 период · без наград':`Период ${period} из ${periods}`;
    $('number').textContent=(current+1)+' / '+size;
    if(learning){
      if(mode===4){
        $('railLabel').textContent='Буллит';
        $('explain').textContent='Два ответа без ошибок и подсказок — ещё один гол Локо.';
        return;
      }
      $('railLabel').textContent=attack?'Атака':'Защита';
      $('explain').textContent=attack?'Два самостоятельных ответа из трёх — гол. Время не ограничено.':'Ответь без ошибок и подсказок, чтобы защитить ворота.';
      return;
    }
    $('railLabel').textContent = attack ? 'Атака' : 'Защита';
    $('feedback').textContent = misses.has(current) ? 'Не считается чистым. Закончи слово!' :
      attack ? `Чистых ответов: ${cupScore(current, misses).clean} из 3. Для гола нужно 2.` :
      'Без ошибок и подсказок — сейв!';
    $('explain').textContent = opponent ? 'Два чистых ответа из трёх — гол. Затем отбей два броска!' : 'Два чистых ответа из трёх в атаке — гол. Затем два эпизода защиты: ошибка или подсказка — гол волков. Время не ограничено. Матч без наград.';
  }
  function completeTask(result,{read=false}={}) {
    if (cup !== controller || current !== completed || current >= size || typeof result?.clean !== 'boolean') return;
    const done = ++completed;
    if(!result.clean)misses.add(current);
    let answer;
    if(learning){
      const meta=cards[current][3];
      answer={index:current,taskId:meta.taskId,...flags(result),asReading:!!meta.asReading};
    }
    checkpoint({done,ticket,faults:[...misses],typed:'',draft:flags()},scoreAt(done),answer);
    const blocked = done === 7 ? !penaltyGoal(misses) : done === 3 && !cupScore(done, misses).home;
    const conceded = mode === 5 && misses.has(current);
    if(defense){
      finishDefense(conceded,()=>{
        scoreboard(done);nextTask(done);
      });
      return;
    }
    // The trail reflects accuracy, never typing speed.
    const power=misses.has(current) ? .5 : .94;
    function playTurn(){
      launchPuck(power,{blocked,conceded});
      if(attack && step<phases[done]){
        rinkMove(animationMs+45,()=>{step++;playTurn()});
        return;
      }
      afterTurn(done,blocked,conceded,learning&&read);
    }
    playTurn();
  }
  function afterTurn(done,blocked,conceded,read){
    $('feedback').textContent = misses.has(current) ? (learning?'Ответ принят!':'Слово собрано!') : 'Чистый ответ!';
    const shot = done === 3 || done === 7;
    const impact = attack ? animationMs : flight + (mode === 5 ? 95 : shot ? 420 : 0);
    rinkMove(impact, () => {
      if (shot && !blocked) visuals.goal();
      if (mode === 5 && !conceded) visuals.save();
      scoreboard(done);
      $('banner').textContent = done < 3 ? (attack.turns[step-1].carry?'ПРОРЫВ!':attack.turns[step-1].shot?'ОТСКОК!':'ПАС!') : shot ? (blocked ? 'ОТБИТО!' : 'ГОЛ!') :
        done === 6 ? 'ПРОРЫВ!' : conceded ? (opponent?'ГОЛ СОПЕРНИКА!':'ГОЛ ВОЛКОВ!') : 'СЕЙВ!';
    });
    const wait = shot ? 1450 : mode === 5 ? flight + 320 : 290;
    move(Math.max(visuals.motionMs(impact+wait),read?950:0),()=>{
      $('banner').textContent = '';
      nextTask(done);
    });
  }
  function nextTask(done){
    current=done;
    if(done===size){finishMatch();return}
    if(done===3||done===5)prepareIce(done);
    ask();
  }
  function finishMatch() {
    busy = true;
    $('keys').hidden=true;help.disabled=true;
    Activities.clear();
    $('print').style.visibility = 'hidden';
    $('challenge').hidden = true;
    scoreboard(size);
    $('progress').replaceChildren();
    $('layer').replaceChildren();
    $('number').textContent='';$('railLabel').textContent='';$('explain').textContent='';
    $('count').textContent = '';
    if(learning){
      $('action').textContent=period===periods?'Матч окончен':'Перерыв';
      $('status').textContent=`Период ${period} из ${periods}`;
      onBreak();return;
    }
    const result = cupScore(size,misses);
    if (period < periods) {
      $('status').textContent = 'Перерыв';
      $('count').textContent = `Период ${period} из ${periods}`;
      $('action').textContent = `Счёт периода — ${result.home}:${result.away}`;
      nextPeriod = document.createElement('button');
      nextPeriod.id = 'cupContinue';
      nextPeriod.setAttribute('aria-describedby','action');
      nextPeriod.textContent = `Начать ${period+1}-й период →`;
      nextPeriod.style.cssText = 'display:block;margin:16px auto;background:var(--mint);color:#08111f';
      nextPeriod.onclick = () => { if (cup===controller) onContinue([...misses]); };
      $('challenge').after(nextPeriod);
      nextPeriod.focus({preventScroll:true});
      return;
    }
    const {home,away} = scoreAt(size);
    $('cupReplay').hidden = false;
    $('status').textContent = 'Матч окончен';
    $('action').textContent = home > away ? 'Победа!' : home === away ? 'Ничья' : 'Поражение';
    $('number').textContent = `${home}:${away}`;
    $('explain').textContent = `Атака: ${(prior.clean||0)+result.clean} из ${3*periods} без ошибок и подсказок. Сейвы: ${2*periods-away} из ${2*periods}. Товарищеский матч без наград.`;
  }
  open();
}
