'use strict';
// Scoring for learning periods and checkpoints from before continuous play.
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
  return validCupIds(state?.ids,poolSize)&&validCupProgress(state,state.ids.length/5);
}
function validCupIds(ids,poolSize){
  return Array.isArray(ids) && (ids.length === 5 || ids.length === 15) &&
    new Set(ids).size === ids.length && ids.every(i => Number.isInteger(i) && i >= 0 && i < poolSize);
}
function validCupProgress({done,faults,past=[]},periods){
  const validFaults = (list, limit) => Array.isArray(list) && list.length <= 5 &&
    new Set(list).size === list.length &&
    list.every(i => Number.isInteger(i) && i >= 0 && i <= limit && i < 5);
  return Number.isInteger(done) && done >= 0 && done <= 5 &&
    validFaults(faults, done) && Array.isArray(past) && past.length < periods &&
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
// Deal independently of the training decks. The same card factories choose
// distractors, shuffle tiles and honour previously practised pronouns.
function friendlyPlan(selected,practiced,previous){
  const mix=topics.length-1;
  const rank=word=>{
    const index=practiced.indexOf(word);
    return index<0?Infinity:index;
  };
  const recent=i=>Math.min(...topics[i].items.map(([,answer])=>rank(answer)));
  // A gap adds a second line; a practised pronoun can change its entire cue.
  // Match the source instead of comparing the displayed question verbatim.
  const key=([prompt,,,m])=>m?.lessonId||m?.id||prompt.split('\n')[0];
  const used=new Map(previous?.plan?.map(card=>[key(card),card[3]?.kind||0]));
  const freshness=(a,b)=>Number(used.has(key(a)))-Number(used.has(key(b)));
  // Finish a cycle of vocabulary themes even if the same six are always
  // first in the practice history. Older fixtures only know their last three.
  const vocabulary=topics.map((_,i)=>i).filter(i=>i<mix&&i!==0&&i!==4&&i!==5);
  const last=previous?.themes||[];
  const history=Array.isArray(previous?.mixSeen)?previous.mixSeen:new Set(last).size===3?last:[];
  const seen=vocabulary.filter(i=>history.includes(i));
  if(seen.length>vocabulary.length-3)seen.length=0;
  const themes=selected===mix ? shuffle(vocabulary)
    .sort((a,b)=>Number(seen.includes(a))-Number(seen.includes(b))||
      Number(last.includes(a))-Number(last.includes(b))||recent(a)-recent(b))
    .slice(0,3) : [selected,selected,selected];
  const bags=new Map();
  // Take unseen material first. Once exhausted, prefer a different response
  // for the same source: recall vs recognition, gap vs assembly.
  function take(bag,kind){
    const index=bag.findIndex(card=>used.get(key(card))!==kind);
    return bag.splice(Math.max(0,index),1)[0];
  }
  function reserve(i){
    const items=topics[i].items;
    const words=shuffle(items.filter(([,answer])=>!answer.includes(' ')))
      .sort((a,b)=>freshness(a,b)||rank(a[1])-rank(b[1])||Number(a[1].length>4)-Number(b[1].length>4));
    const phrases=shuffle(items.filter(([,answer])=>answer.includes(' '))).sort(freshness);
    const audio=shuffle(FreeListening[i].map(([,prompt],index)=>[prompt,index])).sort(freshness);
    return {words,phrases,audio};
  }
  // Keep the original Russian cue and English context together. In to be
  // questions, practise the verb rather than a random noun or article.
  function gap([prompt,phrase],i){
    const parts=phrase.split(' ');
    const index=i===4?parts.findIndex(w=>['am','is','are'].includes(w)):parts.length-1;
    const answer=parts[index];
    parts[index]='___';
    const goal=Activities.orderGoal([prompt,phrase,'',{}]);
    if(goal!=='phrase')parts[0]=parts[0][0].toUpperCase()+parts[0].slice(1);
    const end=goal==='phrase'?'':goal==='question'?'?':prompt.endsWith('!')?'!':'.';
    return [`${prompt}\n${parts.join(' ')}${end}`,answer.toLowerCase(),'',{kind:0,contextGap:true}];
  }
  const prior=previous?.plan?.slice(0,5).findIndex(card=>card[3]?.spoken)??-1;
  const plan=themes.flatMap((i,period)=>{
    if(!bags.has(i))bags.set(i,reserve(i));
    const bag=bags.get(i),{words,phrases,audio}=bag;
    const choose=card=>Activities.topicCard(card,1,i);
    const listen=Listening.free(i,audio.shift()[1],shuffle);
    let hand;
    if(i===0||i===4||i===5){
      const pair=()=>i===0?[Activities.topicCard(take(words,0),0,i),choose(take(words,1))]:
        [gap(take(phrases,0),i),choose(take(phrases,4))];
      hand=[...pair(),...pair()];
      if(period===1)hand.reverse();
    }else{
      const type=take(words,0),pick=choose(take(words,1));
      if(phrases.length||bag.revisit){
        const [order,fill]=bag.revisit||[take(phrases,4),take(phrases,0)];
        // Two-phrase topics revisit both in the opposite format, then
        // switch to fresh words. Do not re-sort this deliberate second pair.
        bag.revisit=period===0&&!phrases.length?[fill,order]:null;
        hand=[type,pick,choose(order),gap(fill,i)];
      }else hand=[type,pick,take(words,0),choose(take(words,1))];
      if(period===1)hand=[hand[1],hand[0],hand[2],hand[3]];
      if(period===2)hand=[hand[2],hand[3],hand[0],hand[1]];
    }
    // Keep the opening recall pair and move listening across the three
    // periods and replays, independently of the generated attack.
    hand.splice(2+((prior<2?0:prior-1)+period)%3,0,listen);
    return hand;
  });
  return selected===mix?{themes,plan,mixSeen:[...seen,...themes]}:{themes,plan};
}

function validFriendlyPlan({themes,plan}){
  if(!Array.isArray(themes)||themes.length!==3||!themes.every(i=>Number.isInteger(i)&&i>=0&&i<topics.length-1))return false;
  return Array.isArray(plan)&&plan.length===15&&plan.every(card=>{
    if(!Array.isArray(card))return false;
    const [prompt,answer,,m]=card;
    if(typeof prompt!=='string'||typeof answer!=='string'||!answer)return false;
    if(!m)return /^[a-z]+$/i.test(answer);
    if(m.kind===0)return (m.pronoun||m.contextGap)&&/^[a-z]+$/i.test(answer);
    if(!Array.isArray(m.options)||!m.options.every(v=>typeof v==='string'))return false;
    if(m.kind===4)return m.options.slice().sort().join(' ')===answer.split(' ').sort().join(' ');
    return (m.kind===1||m.kind===2&&m.skill==='listen'&&typeof m.spoken==='string')&&m.options.includes(answer);
  });
}
if (typeof module !== 'undefined') module.exports = {cupScore, validCup, cupPhases, friendlyPool, friendlyDraw, friendlyPrior};
else if(!window.courseRun&&!coachSandbox) (() => {
  const key = 'iceWords.cup.friendly.v1';
  const pool = friendlyPool(topics), flow=hokFlow(5);
  const drawSeed=()=>Math.floor(Math.random()*2**32);
  const deal=s=>s.plan||s.ids.map(i=>pool[i]);
  function valid(s){
    if(!s)return false;
    if(s.plan ? !validFriendlyPlan(s) : !validCupIds(s.ids,pool.length))return false;
    const cards=deal(s),periods=cards.length/5;
    if(!s.game)return validCupProgress(s,periods);
    return validHokMatch(s.game,flow,5,cards)&&s.game.state.period<=periods&&
      ['home','away'].every(k=>Number.isInteger(s.prior?.[k])&&s.prior[k]>=0&&s.prior[k]<=s.game.state.score[k]);
  }
  $('cupEnter').onclick=()=>{
    $('matchHall').close();
    openMatch(false);
  };
  $('cupReplay').onclick = () => { if (cup && !$('cupReplay').hidden) openMatch(true); };
  function remember(inFriendly) {
    try { history.replaceState({...history.state, inFriendly}, ''); } catch {}
  }
  function openMatch(fresh, restoring=false) {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
    if (!valid(saved)) saved=null;
    // ?play is the direct practice link. Keep that entry between questions;
    // a break or a final, however, always returns to its scoreboard.
    if (restoring && (!saved || (!history.state?.onIce && (saved.game?.state.done??saved.done)!==5))) return;
    if (fresh || !saved){
      const practiced=Array.isArray(club.practicedWords)?club.practicedWords:[];
      const seed=drawSeed(),prior={home:0,away:0};
      const game={seed,state:flow.open(1,prior,seed),answers:[],losses:0,draft:freshHokDraft()};
      saved={...friendlyPlan(topic,practiced,saved),prior,game};
    }
    // Finish old games by index; only a replay adopts the new exercises.
    remember(!!saved.plan||saved.ids.length===15);
    if(history.state?.squareDoor===7)$('cupExit').textContent='← К матчам';
    playFriendly(saved);
  }
  function playFriendly(saved) {
    cup?.close();
    const {ids,rest,plan,themes,mixSeen,past=[]}=saved;
    const fixture=plan?{plan,themes,mixSeen}:{ids,rest};
    const cards=deal(saved),periods=cards.length/5;
    let game=saved.game||migrateCupGame(saved,drawSeed(),cards);
    const {home,away}=friendlyPrior(past);
    let prior=saved.game?saved.prior:{home,away};
    const main=document.querySelector('main'),help=$('help');
    const defaults={help:help.textContent,label:help.getAttribute('aria-label'),kit:rivalKit};
    let nextPeriod,last;
    main.classList.add('inCup','hokPilot');
    $('cupBar').hidden=false;$('cupReplay').hidden=true;$('cupSave').textContent='';
    help.textContent='Подсказка';help.setAttribute('aria-label','Подсказка — задание не будет чистым');
    $('cupExit').onclick=()=>{
      pause();cup.close();remember(false);
      if(history.state?.squareDoor===7){resetArena(0,true);Activities.clear();showMatchHall()}
      else start(club.mode);
    };
    function cleanup(){
      nextPeriod?.remove();
      main.classList.remove('inCup','hokPilot');
      $('cupBar').hidden=true;$('cupExit').onclick=null;
      help.textContent=defaults.help;help.setAttribute('aria-label',defaults.label);
      rivalKit=defaults.kit;
    }
    function pause(){if(!busy)saveMatch()}
    function checkpoint(next){
      game=next;
      try {
        const data=JSON.stringify({...fixture,prior,game});
        if(data!==last)localStorage.setItem(key,data);
        last=data;$('cupSave').textContent='';
      }catch{$('cupSave').textContent='Матч не сохранён'}
      return true;
    }
    function play(){
      const theme=plan?topics[themes[game.state.period-1]].name:null;
      // A break closes just the live rink, an exit closes the friendly header too.
      const session=playHokPeriod({game,flow,length:5,cards,theme,periods,checkpoint,onPause:pause,
        onBreak(){stop();board()}
      });
      const stop=session.close;
      session.close=()=>{stop();cleanup()};
    }
    function board(){
      const {period,score}=game.state;
      resetArena(0,false);busy=true;
      rivalKit=Collection.items.kits[5];
      const rink=coachIce(game.state.ice,()=>{},{fullTeam:true});
      cup={save(){},close(){rink.cancel();cup=null;cleanup()}};
      $('keys').hidden=true;help.disabled=true;Activities.clear();
      $('print').style.visibility='hidden';$('challenge').hidden=true;
      $('progress').replaceChildren();$('layer').replaceChildren();
      $('title').textContent='Товарищеский матч';$('banner').textContent='';
      $('cupScore').textContent=score.home+':'+score.away;
      $('number').textContent='';$('explain').textContent='';
      $('count').textContent='Период '+period+' из '+periods;
      if(period<periods){
        $('status').textContent='Перерыв';
        $('action').textContent='Счёт периода — '+(score.home-prior.home)+':'+(score.away-prior.away);
        nextPeriod=document.createElement('button');
        nextPeriod.id='cupContinue';nextPeriod.setAttribute('aria-describedby','action');
        nextPeriod.textContent='Начать '+(period+1)+'-й период →';
        nextPeriod.style.cssText='display:block;margin:16px auto;background:var(--mint);color:#08111f';
        nextPeriod.onclick=()=>{
          nextPeriod.onclick=null;nextPeriod.remove();rink.cancel();
          prior=score;game=nextHokPeriod(game,flow);play();
        };
        $('challenge').after(nextPeriod);nextPeriod.focus({preventScroll:true});
        return;
      }
      const clean=game.answers.filter(a=>!a.wrong&&!a.hint).length;
      $('cupReplay').hidden=false;$('status').textContent='Матч окончен';
      $('action').textContent=score.home>score.away?'Победа!':score.home===score.away?'Ничья':'Поражение';
      $('number').textContent=$('cupScore').textContent;
      $('explain').textContent='Без ошибок и подсказок: '+clean+' из '+cards.length+'. Товарищеский матч без наград.';
    }
    if(game.state.done===5)board();else play();
  }
  // A new visit still starts on the square. Only reload this tab into the match.
  if (!arriving && !location.hash && history.state?.inFriendly &&
      performance.getEntriesByType('navigation')[0]?.type==='reload') openMatch(false,true);
})();

// The scenario period remains only for old coach saves and the local course.
// Both public sports competitions use playHokPeriod, including resumed games.
function playCupPeriod({cards,saved,exit,checkpoint,period=1,prior={home:0,away:0},onBreak}){
  cup?.close();
  const controller = {save, prompt, advance:completeTask, close};
  let completed = saved.done;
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
    $('title').textContent='Матч с волками';
    $('cupSave').textContent=storageProblem;
    showClub();
    const t=saved.ticket;
    ticket=t?.version===2 && t.force===-1 && Number.isInteger(t.seed) &&
      [t.last,t.previous,t.finisher].every(Number.isInteger) ? t : null;
    queue = cards;
    misses = new Set(saved.faults);
    current = saved.done;
    rivalKit = Collection.items.kits[5];
    scoreboard(current);
    if (current === size) {
      prepareIce(size-1);
      if(mode===5)prepareDefense(true);
      finishMatch();return;
    }
    prepareIce(current);
    const target = queue[current][1].toLowerCase();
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
    $('title').textContent=attack?.title||(mode===4?'Буллит Локо':'Защита ворот');
    $('status').textContent=attack?.turns[step].carry?'Ведение':current===2&&attack.k===6?'Добивание':defense?.title??labels[current];
    $('count').textContent=`Период ${period} из 3`;
    $('number').textContent=(current+1)+' / '+size;
    if(mode===4){
      $('railLabel').textContent='Буллит';
      $('explain').textContent='Два ответа без ошибок и подсказок — ещё один гол Локо.';
      return;
    }
    $('railLabel').textContent=attack?'Атака':'Защита';
    $('explain').textContent=attack?'Два самостоятельных ответа из трёх — гол. Время не ограничено.':'Ответь без ошибок и подсказок, чтобы защитить ворота.';
  }
  function completeTask(result,{read=false}={}) {
    if (cup !== controller || current !== completed || current >= size || typeof result?.clean !== 'boolean') return;
    const done = ++completed;
    if(!result.clean)misses.add(current);
    const meta=cards[current][3];
    const answer={index:current,taskId:meta.taskId,...flags(result),asReading:!!meta.asReading};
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
      afterTurn(done,blocked,conceded,read);
    }
    playTurn();
  }
  function afterTurn(done,blocked,conceded,read){
    $('feedback').textContent = misses.has(current) ? 'Ответ принят!' : 'Чистый ответ!';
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
    $('action').textContent=period===3?'Матч окончен':'Перерыв';
    $('status').textContent=`Период ${period} из 3`;
    onBreak();
  }
  open();
}
