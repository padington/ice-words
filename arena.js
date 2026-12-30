'use strict';
const $ = id => document.getElementById(id);
let cup=null;
let scoring, rush, flight=380, wordStart=0;
let attack=null,animationMs=0;
// Keep mode IDs 4 and 5 and all earlier saved series and record keys intact.
const visibleModes=[0,4,5,6];
const oldOrders={...passes.carriers};
const modes = [
  ['Атака','Атака',2,3,passes],['3 паса','Тройка',3,4,passes],
  ['4 паса','Четвёрка',4,5,passes],['6 пасов','Длинная комбинация',4,7,passes],
  ['Буллит','Один на один',1,4,solo],['Вратарь','Защита ворот',1,5,goalie],
  ['Защита','Защита',2,5,null]
];
const course=window.courseRun;
let mode=0, topic=course?0:topics.length-1, current=0, typed='', step=0, total, busy=false, demo=false, queue=[], order=[], timers=[], actors={}, misses=new Set(), records={};
if(!course)try { records=JSON.parse(localStorage.iceSeason2||'{}') || {}; } catch {}
let career;
const recordKey=()=>career?.training||`${mode}:${topic}`;
// Write the round and the ledger together: refreshing during a goal cannot pay twice.
const saveKey=course?.saveKey||'iceWords.club.v1';
let club={stars:0,best:{},matches:{},records,mode,topic},revision=null,storageProblem='';
try{
  revision=localStorage.getItem(saveKey);
  if(revision){
    const saved=JSON.parse(revision);
    if(!saved?.matches||!saved.best||!saved.records||!Number.isSafeInteger(saved.stars))throw Error('Invalid save');
    club=saved;records=club.records;
    if(modes[club.mode]&&topics[club.topic]){mode=club.mode;topic=club.topic}
  }
}catch{storageProblem='Сохранение недоступно. Проверь настройки браузера.'}
if(club.wallet===undefined)club.wallet=Equipment.empty();
if(!Equipment.valid(club.wallet)){
  storageProblem='Кошелёк недоступен. Сохранение не изменено.';
  club.wallet=Equipment.empty();
}
Equipment.apply(club.wallet,$('ice'));
const playedGames=()=>course?.clubGames?.(records)??Object.values(records).reduce((sum,n)=>sum+n,0);
// A checkpoint owns its earned stars until completion or an explicit restart.
function matchStars(match){
  const value=match?.score?.stats?.total;
  return Number.isSafeInteger(value)&&value>0?value:0;
}
function starBalance(){
  const earned=Object.values(club.matches).reduce((sum,m)=>sum+matchStars(m),club.stars);
  return earned-(club.wallet.spentStars||0);
}
function levelMeter(node,count){
  const {level,done,left}=Equipment.clubProgress(count);
  const meter=node.querySelector('progress');
  meter.max=level;meter.value=done;
  const noun=left===1?'тренировка':left<5?'тренировки':'тренировок';
  const remaining=course?.clubGames?left+' '+(left===1?'шаг':left<5?'шага':'шагов'):left+' '+noun;
  node.querySelector('span').textContent=left?'До уровня '+(level+1)+' ещё '+remaining:'Максимальный уровень клуба';
  node.querySelector('b').textContent='Уровень клуба '+level;
}
function showLevelResult(intermission=false){
  const node=$('resultLevel');
  node.hidden=demo||intermission||!!storageProblem;
  if(!node.hidden)levelMeter(node,playedGames());
  if(storageProblem&&!demo)$('report').textContent=storageProblem;
}
function showClub(){
  const count=playedGames();
  const stars=starBalance();
  $('clubLocker').hidden=!club.wallet.owned.length;
  $('shopStars').innerHTML=Equipment.star+' '+stars;
  $('points').textContent=`★ ${stars}`;
  if($('cupStars'))$('cupStars').textContent=`★ ${stars}`;
  $('club').textContent=storageProblem?'⚠ Не сохранено':'Клуб · ур. '+Equipment.levelFor(count);
  $('club').classList.toggle('warn',!!storageProblem);
  $('saveStatus').textContent=storageProblem||'Автосохранение в этом браузере. При очистке данных сайта прогресс удалится.';
  $('clubStars').textContent=stars;
  $('clubLocker').textContent='Раздевалка · Куплено: '+Equipment.inventory(club.wallet).length;
  $('games').textContent=storageProblem?'—':count;
  $('profileLevel').hidden=!!storageProblem;
  if(!storageProblem)levelMeter($('profileLevel'),count);
  $('best').textContent=club.best[recordKey()]||'—';
  $('bestLabel').textContent=`${modes[mode][1]} · ${topics[topic].name}`;
}
function markMiss(reason){
  misses.add(current);
  cup?.fault(reason);
  saveMatch();
}
function saveMatch(next=false){
  if(cup){cup.save(current);return}
  if(demo)return;
  const key=recordKey();
  if(!career?.training){club.mode=mode;club.topic=topic}
  if(next&&!career?.training&&!course&&club.matches[key]){
    const assisted=misses.has(current);
    club.wordReview=Activities.updateReview(club.wordReview,queue[current],assisted,playedGames());
    club.practicedWords=Activities.practicedWords(club.practicedWords,queue[current],assisted);
  }
  if(next&&current+1===queue.length){
    if(!club.matches[key])return;
    const earned=scoring.summary().total;
    // A failed write must not confirm a new lesson or a club record in this tab.
    const completed={...club,stars:club.stars+earned,
      best:{...club.best,[key]:Math.max(earned,club.best[key]||0)},
      records:{...records,[key]:(records[key]||0)+1},matches:{...club.matches}};
    delete completed.matches[key];
    if(career?.training){
      completed.junior=career.completed(club.matches[key].runId);
      if(!completed.junior){storageProblem='Серия уже изменилась. Обнови страницу.';showClub();return}
    }else if(course)completed.topic=course.completed?.()??Math.min(topic+1,topics.length-1);
    else completed.topic=nextPractice();
    const saved=persistClub(completed);
    if(saved){
      club=completed;records=club.records;
      if(career?.training)career.onSaved();
    }
    showClub();return saved;
  }else{
    club.matches[key]={queue,defenseSeed,current:current+Number(next),typed:next?'':typed,step,misses:[...misses],score:scoring.snapshot(),attack:attack?.ticket,rush:attack?undefined:rush,markers:rush?.markers};
    if(career?.training)club.matches[key].runId=career.runId;
  }
  const saved=persistClub(club);
  if(next||storageProblem)showClub();
  return saved;
}
function persistClub(state){
  if(!storageProblem)try{
    if(localStorage.getItem(saveKey)!==revision){
      storageProblem='Прогресс изменился в другой вкладке. Обнови страницу перед игрой.';
    }else{
      const data=JSON.stringify(state);localStorage.setItem(saveKey,data);revision=data;
    }
  }catch{storageProblem='Не удалось сохранить. Проверь свободное место и настройки браузера.'}
  return !storageProblem;
}
function buyItem(kind,index){
  const next=Equipment.purchase(club.wallet,starBalance(),kind,index);
  if(!next)return 'Проверь баланс и покупки.';
  if(!persistClub({...club,wallet:next})){showClub();return storageProblem}
  club.wallet=next;
  showClub();
  return '';
}
function saveEquipment(wallet){
  if(!wallet)return 'Проверь уровень клуба и баланс.';
  if(!persistClub({...club,wallet})){showClub();return storageProblem}
  club.wallet=wallet;
  Equipment.apply(wallet,$('ice'),!cup);
  showClub();
  return '';
}
let clubOpenedAt=0;
function openClub(){
  if($('profile').open)return;
  clubOpenedAt=performance.now();
  stopPressure();
  showClub();$('profile').showModal();
}
$('club').onclick=openClub;
$('profile').addEventListener('close',()=>{
  if($('profile').open)return;
  const now=performance.now();
  if(arriving){
    arriving=false;
    try{history.replaceState({...history.state,onIce:true},'')}catch{}
    document.querySelector('main').hidden=false;
    career.show();
    return;
  }
  scoring.excludeBreak(clubOpenedAt,now);
  wordStart+=now-Math.max(wordStart,clubOpenedAt);
  if(!busy&&!stolen)watchPossession();
});
function move(ms,fn){timers.push(setTimeout(fn,ms))}
function place(node,x,y){visuals.place(node,x,y,attack ? .75 : 1)}
function puck(x,y,request){PuckEngine.place(x,y,request,attack ? .75 : 1)}
function player(id,x,y,kind='blue',label=''){
  if(!actors[id]){
    const g=document.createElementNS('http://www.w3.org/2000/svg','g');
    const home=mode===5?kind==='keeper':kind==='blue';
    visuals.player(g,kind,label,home);
    if(home){
      g.classList.add('club-skater');
      g.dataset.player=kind==='keeper'?'keeper':String(label);
      Equipment.dress(g,club.wallet,g.dataset.player,!cup);
    }else if(kind!=='keeper'){
      visuals.fitUniform(g,rivalKit.field);
    }
    place(g,x,y);$('figures').append(g);actors[id]=g;
  }
  place(actors[id],x,y);
  return actors[id];
}
const rinkMove=(ms,fn)=>move(visuals.motionMs(ms),fn);
// Stable insertion order: equal skate heights keep the previous frame's depth.
// Never detach the charging defender: insertBefore can restart CSS transitions
// on browsers without atomic moves. Include the keeper; the puck keeps its own plane.
function orderSkaters(depth,defender){
  const plane=$('figures');
  const field=Array.from(plane.children).filter(g=>depth.has(g));
  const move=(node,before)=>plane.moveBefore ? plane.moveBefore(node,before) : plane.insertBefore(node,before);
  for(let i=1;i<field.length;i++){
    const g=field[i];
    let j=i;
    while(j && depth.get(field[j-1])>depth.get(g))j--;
    if(j===i)continue;
    if(g===defender){
      const after=g.nextSibling;
      for(let k=j;k<i;k++)move(field[k],after);
    }else move(g,field[j]);
    field.splice(i,1);field.splice(j,0,g);
  }
}
let depthFrame;
function followDefender(defender){
  cancelAnimationFrame(depthFrame);
  const field=Object.entries(actors).filter(([id])=>id==='goalie'||/^(blue|red)-/.test(id)).map(([,g])=>g);
  function follow(){
    // During a steal the target is already set; sample the visible roots instead.
    orderSkaters(new Map(field.map(g=>[g,g.getCTM().f])),defender);
    if(defender.getAnimations().some(a=>a.transitionProperty==='transform'))depthFrame=requestAnimationFrame(follow);
  }
  depthFrame=requestAnimationFrame(follow);
}
// One puck per exercise. A rebound is a separate finish, not a free pass.
function drawAttackSteps(){
  const route=document.createElement('ol');
  route.className='attackRoute';
  route.setAttribute('aria-label','Шаги атаки');
  const number=Math.min(step+1,total);
  $('count').textContent=`Шаг ${number} из ${total}`;
  for(let i=0;i<total;i++){
    const marker=document.createElement('li');
    const done=i<step,last=i===total-1;
    const action=attack?.turns[i]?.label??(last?'Бросок':'Пас');
    marker.setAttribute('aria-label',`${i+1}. ${action}${done?' — выполнено':''}`);
    if(done)marker.className='passed';
    if(i===step)marker.setAttribute('aria-current','step');
    if(last)marker.innerHTML=`<svg aria-hidden="true" viewBox="0 0 46 28" fill="none">
      <path fill="#294764" d="M5 25V8Q5 3 10 3H36Q41 3 41 8V25Z"/>
      <path stroke="#abc6dd" d="M5 12L14 3M5 20L22 3M8 25L30 3M16 25L38 3M24 25L41 8M32 25L41 16M5 16L14 25M5 8L22 25M8 3L30 25M16 3L38 25M24 3L41 20M32 3L41 12"/>
      <path stroke="#ff696d" stroke-width="3" stroke-linecap="round" d="M4 25V8Q4 2 10 2H36Q42 2 42 8V25"/>
    </svg>`;
    const puck=document.createElement('span');
    puck.textContent=done?'✓':i+1;
    marker.append(puck);route.append(marker);
  }
  $('progress').replaceChildren(route);
}
function showProgress(progress){
  $('progress').innerHTML=Array.from({length:cup?queue.length:total},(_,i)=>`<i class="${i<progress?'hit':i===progress?'current':''}"></i>`).join('');
}
function keeperCount(){
  showProgress(step);
  $('count').textContent=`Сейвы: ${step}/${total}`;
  if(step===total)$('status').textContent='Ворота на замке!';
}
function keeperAim(lane){
  $('status').textContent=['Верхний угол','По центру','Нижний угол'][lane];
}
function draw(restoring=false,power=0,outcome={}){
  $('layer').replaceChildren();
  if(attack){
    cancelAnimationFrame(depthFrame);
    const depth=new Map();
    function position(id,x,y,kind,label){
      const actor=player(id,x,y,kind,label);
      depth.set(actor,y);
      return actor;
    }
    // Each sample ends with the disk, after both lines have their new Y.
    function finishSample(x,y,request){
      orderSkaters(depth);
      puck(x,y,request);
    }
    animationMs=Attack.animate(attack,step,flight,restoring,position,finishSample,power,outcome.blocked);
    if(cup){
      showProgress(current+Number(!restoring));
      return;
    }
    const event=attack.turns[step];
    drawAttackSteps();
    $('status').textContent=!event?'Бросок!':event.shot?(step>attack.n?'Добивание!':'Бросок по воротам'):event.label;
    return;
  }
  if(mode===4&&(restoring||!step)&&(cup||(!course&&!career?.training))){
    const forced=demo&&bullitLink?bullitLink[1]:bullitOverride;
    solo.variant=forced==='A'?null:forced||solo.pick(queue.slice(current-step,current-step+total));
  }
  modes[mode][4]({...outcome,step,total,flight,power,restoring,rush,n:modes[mode][2],order,player,puck,move:rinkMove,layer:$('layer'),
    onAim:mode===5&&!cup?keeperAim:undefined});
  if(!cup&&mode<4&&!course){
    drawAttackSteps();
    $('status').textContent=step>=total-1?'Бросок по воротам':`Пас № ${step+1}`;
    return;
  }
  if(mode===5&&!cup){
    // The checkpoint advances on input, but the visible save waits for impact.
    if(!step||restoring)keeperCount();
    return;
  }
  showProgress(cup?current+Number(!restoring):step);
  if(cup)return;
  $('count').textContent=mode===4?`Шаги: ${step}/${total}`:`Пасы: ${Math.min(step,total-1)}/${total-1}`;
  $('status').textContent=step===total?'Бросок!':step===total-1?'Бросок по воротам':mode===4?'Выход к воротам':`Пас № ${step+1}`;
}
// One deck per topic across all modes. Reserve on deal, not on match completion.
let decks={};
try { decks=JSON.parse(localStorage.iceDecks1||'{}')||{} } catch {}
function shuffle(list){
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
function newDeck(items,previous){
  const ids=items.map((_,i)=>i);
  if(topic!==topics.length-1){
    // Keep short answers ahead of phrases, but vary their order.
    const first=shuffle(ids.slice(0,7)),later=shuffle(ids.slice(7));
    if(!previous.length)return [...first,...later];
    // A full 7+7 series can span the shuffle. Preserve spacing across that boundary.
    const next=previous.slice();
    for(let i=0;i<next.length;i++){
      const j=i+Math.floor(Math.random()*Math.min(next.length-i,items.length-13));
      [next[i],next[j]]=[next[j],next[i]];
    }
    return next;
  }
  // Mixed topic: shuffle within difficulty bands, retaining the 3:1 ratio.
  const deck=[];
  for(let i=0;i<ids.length;i+=48){
    const band=ids.slice(i,i+48);
    const everyday=shuffle(band.filter(n=>n%4!==2));
    const rink=shuffle(band.filter(n=>n%4===2));
    while(rink.length)deck.push(everyday.pop(),everyday.pop(),rink.pop(),everyday.pop());
  }
  return deck;
}
function deal(size){
  const items=topics[topic].items;
  let state=decks[topic];
  if(!state||state.length!==items.length)state=decks[topic]={length:items.length,remaining:[],previous:[]};
  const hand=[];
  while(hand.length<size){
    if(!state.remaining.length){
      state.remaining=newDeck(items,state.previous);
      state.previous=state.remaining.slice();
    }
    hand.push(state.remaining.shift());
  }

  try { localStorage.iceDecks1=JSON.stringify(decks) } catch {}
  return hand.map(i=>items[i]);
}
// Only live passing rounds have an inactivity clock. A turnover never
// consumes a word or changes the route of the next pass.
// Score a whole escape once, not just its endpoint. Include both the
// defender and the puck against the projected silhouettes ahead of them.
function escapeLane(x,y,marker){
  const occupied=rush[step].concat(attack.defense.filter((_,i)=>i!==marker).map(f=>f(attack.holds[step])));
  const bodies=occupied.map(([a,b])=>visuals.project(a,b));
  const limit=attack.k>=7?825:645,dy=y>160?-71:71;
  let best,score=-Infinity;
  for(const [dx,shift] of [[62,dy],[62,-dy],[114,0],[106,dy],[106,-dy]]){
    const end=[Math.min(limit,x+dx),Math.max(80,Math.min(238,y+shift))];
    let gap=1;
    for(let i=1;i<=6;i++){
      const t=i/6,px=x+66+(end[0]-x-66)*t,py=y+(end[1]-y)*t;
      const [a,b]=visuals.project(px,py),[u,v]=visuals.project(...Attack.contact([px,py],-1));
      for(const [cx,cy] of bodies){
        gap=Math.min(gap,Math.hypot((cx-a)/42,(cy-b)/55),Math.hypot((cx-u)/32,(cy-22-v)/36));
      }
    }
    if(gap>score){score=gap;best=end}
  }
  return best;
}
function guard(id,phase='guard'){
  if(!attack)return markForward(rush,step,id,player,phase);
  const {id:marker,p:home}=Attack.challenge(attack,step);
  const [x,y]=rush[step][id];
  const left=actors['blue-'+id]?.dataset.facing==='left';
  const side=left?-1:1;
  // After the turn, skate away along the lower boards, not through the net.
  let point=home;
  if(phase==='contact')point=[x+66*side,y];
  if(phase==='carry')point=left?[x-110,Math.min(238,y+10)]:escapeLane(x,y,marker);
  const defender=player('red-'+marker,...point,'red',String(marker+5));
  followDefender(defender);
  if(left)RinkTurn.faceDefender(defender,phase==='contact'||phase==='carry');
  return Attack.contact(point,-side);
}
let pressureFrame, challenger, stolen=false, returnUntil=0, previousStatus='';
const meter=$('pressure');
function stopPressure(){
  cancelAnimationFrame(pressureFrame);
  meter.hidden=true;
  $('disk').style.transitionTimingFunction='';
  if(!challenger)return;
  const {id,red}=challenger;
  red.classList.remove('warning','charging');
  red.style.transitionDuration='';
  red.querySelector('.alert')?.remove();
  if(!stolen)guard(id);
  challenger=null;
}
function watchPossession(){
  stopPressure();
  if(defense || cup || !rush || demo || Activities.interactive() || $('profile').open)return;
  const id=passes.carriers[total][step], red=actors['red-'+(attack?Attack.challenge(attack,step).id:id)];
  const startTime=performance.now();
  meter.hidden=false;
  meter.dataset.phase='guard';
  meter.firstElementChild.textContent='До отбора';
  function update(){
    const elapsed=performance.now()-startTime;
    meter.lastElementChild.style.setProperty('--fill',Math.min(1,elapsed/5000));
    const chargeAt=5000-visuals.motionMs(1300);
    if(elapsed>=Math.min(2300,chargeAt-1000) && !challenger){
      challenger={id,red};
      meter.dataset.phase='warning';
      meter.firstElementChild.textContent='Опасность!';
      visuals.warn(red);
    }
    if(elapsed>=chargeAt && meter.dataset.phase==='warning'){
      meter.dataset.phase='charge';
      meter.firstElementChild.textContent='Отбор!';
      visuals.clearStride();
      red.classList.replace('warning','charging');
      red.style.transitionDuration=visuals.motionMs(1300)+'ms';
      guard(id,'contact');
      visuals.glide(red,640);visuals.glide(red,640,640,-1);
    }
    if(elapsed<5000){pressureFrame=requestAnimationFrame(update);return}
    stolen=true;
    meter.dataset.phase='stolen';
    meter.firstElementChild.textContent='У соперника';
    red.classList.remove('charging');
    red.querySelector('.alert')?.remove();
    red.style.transitionDuration=$('disk').style.transitionDuration=visuals.motionMs(520)+'ms';
    if(attack?.wrap)RinkTurn.release();
    if(attack)$('disk').style.transitionTimingFunction='cubic-bezier(.33,0,.57,1)';
    puck(...guard(id,'carry'));
    visuals.glide(red,520);
    previousStatus=$('status').textContent;
    $('status').textContent='Перехват!';
    $('feedback').textContent='Набери верную букву, чтобы вернуть шайбу.';
  }
  update();
}
function recoverPuck(){
  stopPressure();
  const id=passes.carriers[total][step];
  const [x,y]=rush[step][id];
  guard(id);
  $('disk').style.transitionDuration=visuals.motionMs(240)+'ms';
  const carrier=actors['blue-'+id];
  if(carrier.dataset.facing==='left')puck(...RinkTurn.recover(carrier,[x,y]));
  else puck(...(attack?Attack.contact([x,y]):passes.contact([x,y])));
  returnUntil=performance.now()+visuals.motionMs(240);
  stolen=false;
  $('status').textContent=previousStatus;
  $('feedback').textContent='Шайба у нас!';
}
let rivalKit;
// Keep English, checkpoints and scoring in their original owners. Only the
// last two cards change their on-ice action in a local season series.
let defense=null,defenseSeed=0;
function defending(){
  if(cup)return !cup.continuous&&(current===3||current===4);
  if(mode===6)return true;
  if(career?.training)return !club.junior.review&&current>=queue.length-2;
  return !!course?.playPeriod&&['training','period','practice'].includes(topics[topic].phase)&&current>=queue.length-2;
}
function defenseProgress(instant=false){
  if(defense)defense.progress(typed.length/Math.max(1,queue[current][1].length),instant);
}
function prepareDefense(finished=false){
  defense?.cancel();
  if(!defense){
    visuals.reset();Attack.rink(false);
  }
  $('figures').replaceChildren();$('layer').replaceChildren();
  const index=cup?Math.min(current,4)-3:current;
  defense=Defense.open(defenseSeed,index,(g,number,home,keeper)=>{
    if(home){
      g.classList.add('club-skater');g.dataset.player=keeper?'keeper':number;
      Equipment.dress(g,club.wallet,g.dataset.player,!cup);
    }else if(!keeper)visuals.fitUniform(g,rivalKit.field);
  });
  actors=Object.fromEntries(defense.players.map((g,i)=>['player'+i,g]));
  if(finished){defense.result(misses.has(4));return}
  defenseProgress(true);
  $('status').textContent=defense.title;
  $('progress').innerHTML=queue.map((_,i)=>`<i class="${i<current?'hit':i===current?'current':''}"></i>`).join('');
  if(career?.training)$('explain').textContent='Останови соперника и начни контратаку. Время не ограничено.';
  if(!cup)$('count').textContent=`Защита · ${current+1}/${queue.length}`;
}
function finishDefense(conceded,done){
  const play=defense;
  const read=queue[current][3]?.kind===4||$('question').querySelector('.gapMark.solved');
  $('feedback').textContent=conceded?'Соперник бросает!':'Защищаем ворота!';
  play.finish(conceded,()=>{
    if(play!==defense)return;
    $('banner').textContent=conceded?(cup?.opponent?'ГОЛ СОПЕРНИКА!':'ГОЛ ВОЛКОВ!'):'ОТБИТО!';
    $('progress').children[current]?.classList.add('hit');
    move(matchMedia('(prefers-reduced-motion: reduce)').matches?(read?950:450):320,()=>{
      $('banner').textContent='';done();
    });
  });
}
function clearDefense(){
  if(defense){
    defense.cancel();defense=null;visuals.singleRink();$('disk').style.transition='';
  }
}
function resetArena(m,preview){
  clearDefense();
  LessonCards.clear();
  stopPressure();stolen=false;returnUntil=0;
  cancelAnimationFrame(depthFrame);
  visuals.reset();Rewards.reset();scoring=Scoring.create();
  $('railLabel').textContent=preview?'Без очков':'';
  $('summary').close();$('showResults').hidden=true;$('resultLevel').hidden=true;
  $('challenge').hidden=false;$('breakdown').replaceChildren();
  timers.forEach(clearTimeout);timers=[];actors={};$('figures').replaceChildren();
  attack=null; Attack.rink(false); passes.carriers={...oldOrders};
  solo.variant=null;
  if(bullitLink)visuals.setRate(preview&&m===4?1:.5);
  mode=m;demo=preview;busy=demo;current=step=0;typed='';misses.clear();
}
function start(m=mode,preview=false,fresh=false){
  cup?.close();
  if(!preview&&course?.playPeriod?.())return;
  if(course)m=modes.findIndex(row=>row[3]===(topics[topic].size??topics[topic].items.length));
  else if(!career?.training&&m<4){
    const unfinished=i=>club.matches[i+':'+topic];
    m=preview||fresh?0:([m,0,1,2,3].find(unfinished)??0);
  }
  resetArena(m,preview);
  rivalKit=Collection.opponent(m,records[recordKey()]||0);
  if(fresh&&!preview){
    // Carry over answered cards only. No finish bonus, record or coins.
    club.stars+=matchStars(club.matches[recordKey()]);
    delete club.matches[recordKey()];
  }
  const saved=(!preview&&!fresh)?club.matches[recordKey()]:null;
  defenseSeed=m===6||career?.training||course?.playPeriod
    ? (Number.isSafeInteger(saved?.defenseSeed)&&saved.defenseSeed>=0?saved.defenseSeed:Math.floor(Math.random()*65536))
    : undefined;
  const [,title,,oldSize]=modes[m];
  attack=!career?.training&&!course&&m<4&&(!saved||saved.attack)?Attack.generate(-1,saved?.attack):null;
  Attack.rink(attack?.k>=7);
  passes.carriers={...oldOrders};
  const size=m===4?(saved?.queue.length??(2+Math.floor(Math.random()*3))):(attack?.turns.length??oldSize);
  if(attack)passes.carriers[size]=attack.carriers;
  rush=attack?.rush??(m<4?makeRush(modes[m][2],size):null);
  queue=saved?.queue||(career?.training?career.cards():course?course.deal(topics[topic],shuffle):Activities.dealSeries(size,attack,{
    list:club.wordReview,count:playedGames(),matches:club.matches
  }));
  if(saved){
    if(!career?.training&&!course&&topic===0)queue=queue.map(Activities.restorePronoun);
    current=saved.current;step=saved.step;misses=new Set(saved.misses);
    scoring=Scoring.create(saved.score);
    if(saved.rush)rush=Object.assign(saved.rush,{markers:saved.markers});
  }
  if(m===4){
    if(preview&&bullitLink)queue=[['Лёд','ice'],['Играй','play'],['Коньки','skates'],['Бросок','shot']];
    // Legacy bullits saved a step for each word and dealt five exercises.
    if(current>=4){
      // Bank the finished answers once. Keep the in-progress fifth card and its round.
      club.stars+=matchStars(saved);
      scoring=Scoring.create({round:saved.score.round});
      queue=[queue[current],...Activities.dealSeries(1)];
      misses=new Set(misses.has(current)?[0]:[]);
      current=0;
    }
    queue=queue.slice(0,4);
    step=current;
  }
  total=m===4?queue.length:size;
  order=queue.map((t,i)=>(t[1].length+i)%3);
  for(let i=1;i<order.length;i++)if(order[i]===order[i-1])order[i]=(order[i]+1)%3;
  $('title').textContent=attack?.title??title;
  $('explain').textContent=topic===0?'Прочитай обе части. Вставь одно английское слово вместо пропуска.':m===5?'Защити ворота от пяти бросков. Стрелка показывает, куда полетит шайба. Верный ответ — сейв.':m===4?'Одно задание — один шаг к воротам. Последний ответ — бросок!':'Верный ответ — пас или бросок. Если соперник отобрал шайбу, верни её правильной буквой.';
  if(m===6)$('explain').textContent='Отвечай, чтобы остановить соперника и начать контратаку.';
  else if(queue.some(t=>t[3]))$('explain').textContent='';
  if(course){
    $('title').textContent=topics[topic].name;
    $('explain').textContent=topics[topic].objective;
  }
  $('keys').hidden=demo;$('help').disabled=demo;
  $('preview').textContent=demo?'■ Играть':'▷ Показать';$('banner').textContent='';
  updateNav();
  if(!defending()&&(m!==4||course||career?.training))drawOpening(saved);
  const begin=()=>{ask(saved);showClub();if(demo)move(850,auto)};
  if(course&&!saved&&!demo&&topics[topic].intro)course.welcome(topics[topic],begin);
  else begin();
}
function updateNav(){
  [...$('modes').children].slice(0,visibleModes.length).forEach((b,index)=>{
    const i=visibleModes[index];
    b.setAttribute('aria-pressed',i===(mode<4?0:mode));
    b.classList.toggle('done',(i===0?[0,1,2,3]:[i]).some(k=>records[k+':'+topic]));
  });
}

function drawOpening(saved){
  $('disk').style.transition='none';draw(!!saved);
  $('disk').getBoundingClientRect();$('disk').style.transition='';
}
function ask(saved){
  if(mode===4&&!cup&&!course&&!career?.training&&(!step||saved))drawOpening(saved);
  PuckEngine.ready();
  typed=saved?.typed||'';busy=demo;wordStart=performance.now();
  if(defending())prepareDefense();
  watchPossession();
  if(!cup&&!demo&&!saved?.score.round)scoring.begin(queue[current][1],Activities.interactive());
  $('action').textContent=demo?'ПОКАЗ · БЕЗ ОЧКОВ':'Печатай по-английски';
  $('number').textContent=attack?'':`${current+1} / ${queue.length}`;
  const lesson=queue[current][3]?.skill;
  if(lesson){$('picture').textContent='';$('symbol').removeAttribute('href')}
  else{LessonCards.clear();drawPicture(queue[current])}
  $('question').textContent=queue[current][0];$('feedback').textContent=demo?'Нажми «Играть», чтобы попробовать самому.':'';
  Activities.show();
  if(!Activities.interactive()){
    prepareBoard();
    if(!demo&&!saved&&!decks.typingIntro){
      $('feedback').textContent='Начни с золотой рамки.';
      decks.typingIntro=true;
      try{localStorage.iceDecks1=JSON.stringify(decks)}catch{}
    }
  }
  if(course)course.present(queue[current]);
  else if(lesson)LessonCards.present(queue[current],true);
  Activities.markGap();
  // Choice cards have no letter events. Settle the puck while the question
  // is already available; a tap can interrupt this movement immediately.
  if(!cup?.continuous&&!defense&&mode<4&&Activities.interactive()){
    visuals.letter({mode,step,total,actors,order,count:1,fraction:.5});
  }
  if(saved&&mode===4&&typed&&!Activities.interactive())positionInWord(solo.variant?0:170);
  if(saved&&(typed||step||misses.size))$('feedback').textContent='Продолжаем с места остановки!';
  if(cup)cup.prompt();
  saveMatch();
}
// Build once per prompt. Only a newly accepted character turns a flap;
// restoring a match and backspacing must not replay earlier letters.
function prepareBoard(){
  const board=$('answer');
  const target=queue[current][1];
  $('rail').append($('help'));
  board.replaceChildren();
  board.setAttribute('role','group');
  const panel=document.createElement('div');
  panel.className='flaps';panel.setAttribute('aria-hidden','true');
  panel.style.setProperty('--slots',Math.min(target.length,21));
  for(const part of target.match(/[^ ]+ ?/g)){
    const word=document.createElement('div');word.className='flapWord';
    for(const char of part){
      const tile=SplitFlap.create();
      if(char===' ')tile.classList.add('spaceSlot');
      word.append(tile);
    }
    panel.append(word);
  }
  board.append(panel);
  renderAnswer();
}
function renderAnswer(turn=false){
  const board=$('answer'),target=queue[current][1];
  const n=typed.length;
  board.querySelectorAll('.flap').forEach((tile,i)=>{
    const filled=i<n;
    tile.classList.toggle('current',i===n);
    if(filled===tile.classList.contains('filled'))return;
    tile.classList.toggle('filled',filled);
    const symbol=target[i]===' '?'✓':target[i];
    SplitFlap.set(tile,filled?symbol:'',filled&&turn&&i===n-1);
  });
  const next=target[n]===' ' ? ' Нажми пробел.' : '';
  board.setAttribute('aria-label',`Введено ${n} из ${target.length}: ${typed}.${next}`);
  $('space').classList.toggle('expected',target[n]===' ');
}
function positionInWord(ms=170){
  solo.carry(actors.solo,step,total,typed.length/queue[current][1].length,ms,actors.rival);
}
function respond(pressure=false){
  const a=queue[current][1];
  if(typed.length===a.length){advance();return}
  if(cup?.continuous)return;
  if(defense){defenseProgress();return}
  const count=typed.length,size=a.length;
  const fast=performance.now()-wordStart<450+300*count;
  visuals.letter({mode,step,total,actors,order,count,fraction:count/size,
    pressure,fast,miss:misses.has(current)});
}
function auto(){
  if(Activities.interactive()){Activities.auto();return}
  const a=queue[current][1];
  typed=a.slice(0,typed.length+1);renderAnswer(true);respond();
  if(typed.length<a.length)move(185,auto);
}
function advance(){
  Activities.completeGap(queue[current][1]);
  Activities.recordPractice(queue[current][3],!misses.has(current));
  Activities.release();LessonCards.silence();
  stopPressure();
  busy=true;step++;
  if(cup){cup.advance();return}
  let power;
  if(demo)power=[.28,.62,.94][(step-1)%3];
  else{
    const earned=scoring.finish();power=earned.power;
    // Commit the answer and update the counter before decorating it.
    if(saveMatch(true)){
      try{Rewards.gain(earned.points)}
      catch{ /* A failed effect must not skip the play or leave input locked. */ }
    }
  }
  if(defense){
    finishDefense(false,()=>{
      if(step===total){finish();return}
      current++;ask();if(demo)move(450,auto);
    });
    return;
  }
  // Score at the keystroke, but let the puck land before a quick pass or shot.
  const delay=returnUntil-performance.now();
  if(delay>0)move(delay,()=>playAction(power));
  else playAction(power);
}
function launchPuck(power,outcome){
  flight=Math.round(460-240*power);
  $('disk').style.transitionDuration=attack?'0ms':visuals.motionMs(flight)+'ms';
  if(attack)for(const actor of Object.values(actors))actor.style.transitionDuration='0ms';
  $('figures').style.setProperty('--skate',visuals.motionMs(Math.min(390,flight))+'ms');
  const carryOnly=attack?.turns[step-1].carry;
  if(!carryOnly||attack.wrap)visuals.action({mode,step,total,power,actors,order,flight,carryOnly,slap:attack?.k===3});
  draw(false,power,outcome);
}
function playAction(power){
  launchPuck(power);
  const final=step===total;
  $('feedback').textContent=mode===5?'Лови!':final?'Бросок!':mode===4?'Ближе к воротам!':'Точный пас!';
  const teamParty=final && mode<4 && Rewards.teamParty(queue);
  if(attack?.k>=7&&step===1)$('status').textContent='За воротами!';
  if(attack?.k===6&&step===attack.n+1)$('feedback').textContent='Вратарь отбил! Добей шайбу!';
  const impact=attack?animationMs:flight+(mode===5?95:mode===4?420:155);
  if(mode===5||final)rinkMove(impact,()=>{
    $('banner').textContent=mode===5?(final?'5 ИЗ 5!':'СЕЙВ!'):'ГОЛ!';
    if(mode===5){keeperCount();visuals.save()}else visuals.goal();
    if(final){
      if(mode!==5)$('status').textContent='Шайба в воротах!';
      Rewards.victory({mode,actors,teamParty});
    }
  });
  const wait=final?impact+(teamParty?2450:1550):mode===5?impact+flight+300:attack?animationMs+80:flight+290;
  // Never start timing the next prompt before the receiver has the puck.
  const ready=attack||final||mode===5 ? visuals.motionMs(wait)
    : Math.max(wait,visuals.motionMs(flight+(mode===4?0:95)));
  const readingTime=(queue[current][3]?.kind===4||$('question').querySelector('.gapMark.solved'))?950:0;
  move(Math.max(ready,readingTime),()=>{
    $('banner').textContent='';
    if(final){finish();return}
    if(attack){
      for(const actor of Object.values(actors))actor.style.transitionDuration='';
      $('disk').style.transitionDuration='';
      $('status').textContent=attack.turns[step].shot?(step>attack.n?'Добивание!':'Бросок по воротам'):attack.turns[step].label;
    }
    current++;ask()
    if(demo)move(450,auto);
  });
}
// Public practice follows the menu order, not the local course cursor.
function nextPractice(){
  const mix=topics.length-1;
  if(topic===mix)return 6;
  if(topic===mix-1)return 0;
  return topic===5?mix:topic+1;
}
function finish(){
  if(demo&&mode===4&&bullitLink)return;
  if(!demo){
    updateNav();
    if(!storageProblem)document.dispatchEvent(new Event('club:victory'));
  }
  $('challenge').hidden=true;
  Activities.clear();
  $('action').textContent=demo?'ПОКАЗ ЗАВЕРШЁН':'СЕРИЯ ЗАВЕРШЕНА';
  $('number').textContent='';
  $('showResults').hidden=false;
  $('keys').hidden=true;$('help').disabled=true;
  $('result').textContent=defense?'Защита завершена!':mode===5?'Пять сейвов!':'Гол за «Локо»!';
  $('report').textContent=demo?'Показ завершён. Теперь твоя очередь!':`Без ошибок и подсказок: ${queue.length-misses.size} из ${queue.length}`;
  $('repeat').textContent=demo?'Играть':'Ещё серия';$('next').textContent=mode===5?'К атаке →':'Дальше →';
  if(career?.training){career.show();return}
  const suggest=!course&&!demo;
  $('summary').classList.toggle('suggest-topic',suggest);
  if(suggest){
    $('next').textContent='Дальше: '+topics[nextPractice()].name+' →';
    $('repeat').textContent='Ещё по теме';
  }
  course?.results();
  if(!course?.clubGames)showLevelResult();
  $('summary').showModal();
  if(suggest)$('next').focus();
  if(!demo)Rewards.tally($('breakdown'),scoring.summary());
}
function type(c){
  if(busy||Activities.interactive())return;
  const a=queue[current][1].toLowerCase();
  if(c==='⌫'){
    typed=typed.slice(0,-1);
    if(mode!==4||!solo.variant)visuals.clearStride();
    defenseProgress();
    if(mode===4)positionInWord();renderAnswer();
    $('feedback').textContent=a[typed.length]===' '?'Теперь пробел.':'Продолжай с золотой рамки.';saveMatch();return;
  }
  const ok=a[typed.length]===c.toLowerCase(), key=$(c===' '?'space':'key'+c.toUpperCase());
  scoring.key(ok);
  if(key){key.classList.add(ok?'flash':'bad');setTimeout(()=>key.classList.remove('flash','bad'),160)}
  if(!ok){
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      $('answer').querySelector('.current')?.animate?.([{borderColor:'#ff736c',transform:'translateX(-3px)'},{transform:'translateX(3px)'},{transform:'none'}],200);
    }
    if(!cup?.continuous&&!defense)visuals.fall({mode,step,total,actors});
    markMiss('wrong');$('feedback').textContent=queue[current][2]|| (a[typed.length]===' '?'Нажми пробел.':'Другая буква! Попробуй ещё раз.');return}
  typed+=c.toLowerCase();renderAnswer(true);$('feedback').textContent=a[typed.length]===' '?'Теперь пробел.':'Верно!';
  const pressure=!!challenger||stolen;
  if(stolen)recoverPuck();
  if(rush && typed.length<a.length)watchPossession();
  respond(pressure);
  if(!busy)saveMatch();
}
$('help').onclick=()=>{
  if(busy)return;
  scoring.hint();markMiss('hint');
  const [,answer,hint]=queue[current];
  $('feedback').textContent=hint||(course||Activities.interactive()?'Ответ: ':'Набери: ')+answer;
};
$('showResults').onclick=()=>$('summary').showModal();
$('preview').onclick=()=>{if(!career?.training&&!cup)start(mode,!demo)};$('repeat').onclick=()=>start();$('restart').onclick=()=>start(mode,false,true);$('next').onclick=()=>{
  if(!demo&&!course){topic=nextPractice();$('topic').value=String(topic)}
  start(mode<4?4:mode===4?5:0);
};
visibleModes.forEach(i=>{const label=modes[i][0];const b=document.createElement('button');b.textContent=label;b.onclick=()=>start(i);$('modes').append(b)});
if(course)course.setup();
else {
for(const [label,first,last] of [['На каждый день',6,topics.length-1],['На льду',0,6]]){
  const group=document.createElement('optgroup');group.label=label;
  for(let i=first;i<last;i++)group.append(new Option(topics[i].name,i));
  $('topic').append(group);
}
$('topic').add(new Option(topics.at(-1).name,topics.length-1),0);
}
$('topic').value=String(topic);
$('topic').onchange=()=>{topic=+$('topic').value;$('topic').blur();start()};
for(const row of ['QWERTYUIOP','ASDFGHJKL','ZXCVBNM⌫',' ']){
  const div=document.createElement('div');for(const c of row){const key=document.createElement('button');key.textContent=c===' '?'Пробел':c;key.id=c===' '?'space':'key'+c;if(c===' ')key.className='space';key.onclick=()=>type(c);div.append(key)}$('keys').append(div);
}
document.addEventListener('keydown',e=>{
  if(arriving||$('coach').open||course?.intro.open||$('summary').open||$('profile').open||e.altKey||e.ctrlKey||e.metaKey||e.target===$('topic')||e.isComposing)return;
  if(e.key===' '&&e.target===$('coachBack'))return;
  if(Activities.interactive())return Activities.chooseByKey(e);
  const c=/^Key[A-Z]$/.test(e.code)?e.code.slice(3):e.key.toUpperCase();if(c==='BACKSPACE'||/^[A-Z ]$/.test(c)){e.preventDefault();if(!e.repeat)type(c==='BACKSPACE'?'⌫':c)}});
$('size').onclick=()=>{
  const large=$('guide').classList.toggle('large');
  $('size').setAttribute('aria-pressed',String(large));
  $('size').textContent=large?'Уменьшить клавиши':'Увеличить клавиши';
};
visuals.init();
visuals.setRate();
// Workshop playback runs directly on the rink: no deal, lesson, club write or prize.
function playScene(id){
  resetArena(0,true);
  visuals.setRate(1);
  document.querySelector('main').classList.add('sceneDemo');
  $('sceneControls').hidden=false;
  $('sceneReplay').onclick=()=>playScene(id);
  $('banner').textContent='';
  $('print').style.visibility='hidden';
  attack=Attack.generate(id);
  rivalKit=Collection.opponent(0,0);
  total=attack.turns.length;
  passes.carriers[total]=attack.carriers;
  Attack.rink(attack.k>=7);
  $('title').textContent=attack.title;
  draw(true);
  function nextTurn(){
    step++;
    launchPuck(.85);
    if(attack.k>=7&&step===1)$('status').textContent='За воротами!';
    rinkMove(animationMs+60,()=>{
      if(step<total){nextTurn();return}
      $('banner').textContent='ГОЛ!';
      visuals.goal();
    });
  }
  move(550,nextTurn);
}
const bullitLink=!course&&/^#bullit=(A|arc|fake|pace|board)$/.exec(location.hash);
const bullitOverride=solo.preview(new URLSearchParams(location.search).get('bullit'));
const sceneLink=!course&&/^#attack-demo=([0-8])$/.exec(location.hash);
// The square is the front door, not a pause in an already timed exercise.
let arriving=!course&&!location.hash&&!new URLSearchParams(location.search).has('play')
  && !(performance.getEntriesByType('navigation')[0]?.type==='reload'&&history.state?.onIce);
if(!course){
  career=firstCareer();$('coachBack').hidden=false;
}
if(!arriving){
  document.querySelector('main').hidden=false;
  if(!course&&['#defense-demo','#cross-pass','#block-shot','#poke-check','#board-battle','#two-on-one','#keeper-saves'].includes(location.hash)){
    resetArena(0,true);
    window.showDefenseDemo(location.hash);
  }else if(bullitLink){
    topic=2;
    $('sceneControls').hidden=false;
    $('sceneReplay').onclick=()=>start(4,true);
    start(4,true);
  }else if(sceneLink)playScene(Number(sceneLink[1]));
  else if(career&&history.state?.junior){
    document.addEventListener('DOMContentLoaded',()=>history.state.junior==='play'?career.play():career.show(),{once:true});
  }
  else start();
}
