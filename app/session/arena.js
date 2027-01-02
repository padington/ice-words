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
const gameParams=new URLSearchParams(location.search);
const debugUI=!course&&gameParams.get('debug')==='';
// Preview uses session storage in this tab. The question catalogue never starts a club.
const lessonCatalog=debugUI&&gameParams.has('lessons');
const coachSandbox=lessonCatalog||(debugUI&&gameParams.has('coach'));
const gameStorage=()=>coachSandbox?sessionStorage:localStorage;
const watching=debugUI&&!coachSandbox&&gameParams.has('watch');
if(debugUI&&!coachSandbox){
  const links=$('debugLinks');
  links.replaceWith(links.content);
}
// Always register the saved IDs: a debug series must survive a normal visit.
let drill=null;
if(!course&&typeof IceDrills!=='undefined'){
  for(const {title,steps} of IceDrills.list)modes.push([title,title,2,steps.length,null]);
}
let current=0, typed='', step=0, total, busy=false, demo=false, queue=[], order=[], timers=[], actors={}, misses=new Set();
let career;
const recordKey=()=>career?.training||`${mode}:${topic}`;
const clubStore=openClubStore({storage:lessonCatalog?()=>({getItem:()=>null}):gameStorage,equipment:Wardrobe,activities:Activities,course,
  modeCount:modes.length,topicCount:topics.length,nextPractice});
const clubActions=createClubActions(clubStore,persistClub);
const {club,saveKey,playedGames,starBalance}=clubStore;
let {mode,topic,records}=club;
let {revision,storageProblem}=clubStore;
Equipment.apply(club.wallet,$('ice'));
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
// All input sources cross the same deadline before changing the draft.
let exercise;
function exerciseInput(action,value,automatic=false){
  if((busy&&!automatic)||cup?.beforeKey?.()===false)return null;
  // Opening the tools is not starting a free game. Commit the pending
  // opening deal only if the user actually interacts with its first card.
  if(pendingDebugDeal&&!cup){
    pendingDebugDeal=null;saveDecks();saveMatch();
  }
  const change=exercise.input(action,value);
  if(!change)return null;
  typed=change.typed;
  if(!demo&&!cup){
    if(action==='hint')scoring.hint();
    else if(action!=='erase')scoring.key(change.status!=='wrong');
  }
  if(change.status==='wrong'||change.status==='hint'){
    misses.add(current);
    saveMatch();
  }
  return change;
}
// The coach also reports recovery errors and uses the last revision to undo
// an unsaved period. Keep its bindings current before running any effects.
function writeClub(write){
  clubStore.storageProblem||=storageProblem;
  const result=write();
  ({revision,storageProblem}=clubStore);
  records=club.records;
  return result;
}
function persistClub(state){return writeClub(()=>clubStore.persist(state))}
function saveMatch(next=false){
  if(lessonCatalog||pendingDebugDeal&&!cup)return;
  if(cup){cup.save(current,exercise.snapshot(),exercise.progress());return}
  if(demo)return;
  const {saved,completed}=writeClub(()=>clubStore.saveMatch({key:recordKey(),mode,topic,career,
    queue,defenseSeed,current,typed,step,misses,scoring,attack,rush,next}));
  if(completed&&career?.training)career.onSaved();
  if(next||storageProblem)showClub();
  return saved;
}
let clubOpenedAt=0;
function openClub(){
  if($('profile').open)return;
  clubOpenedAt=performance.now();
  stopPressure();
  showClub();$('profile').showModal();
}
$('club').onclick=openClub;
// Dialog close events run in a later task. Mount the coach before the
// browser can paint an empty page between the square and the arena.
function showArrival(){
  const door=Number($('profile').dataset.destination||0);
  delete $('profile').dataset.destination;
  try{history.replaceState({...history.state,onIce:door!==7,squareDoor:door},'')}catch{}
  bindSquareReturn(door);
  document.querySelector('main').hidden=false;
  if(door===6)return career.free();
  if(door===7)return showMatchHall();
  const board=$('coach');
  board.classList.add('fromPlaza');
  board.addEventListener('close',()=>board.classList.remove('fromPlaza'),{once:true});
  career.show();
}
function bindSquareReturn(door){
  $('coachBack').hidden=door===6;
  $('rinkSquare').hidden=false;
  $('rinkSquare').onclick=()=>returnToSquare(career.training?0:6);
  $('coachSquare').hidden=false;
  $('coachSquare').onclick=()=>returnToSquare(0);
}
function showMatchHall(){
  const hall=$('matchHall'),league=$('leagueEnter');
  const locked=!window.LokoLeague?.unlocked()||!!storageProblem;
  league.disabled=locked;
  league.querySelector('span').textContent=storageProblem||(!window.LokoLeague?'Чемпионат недоступен':locked?'Заверши одну тренировку, чтобы открыть':'Три тура и финал за кубок');
  league.onclick=()=>{
    if(league.disabled)return;
    hall.close();
    window.LokoLeague.open(showMatchHall,true);
  };
  $('matchBack').onclick=()=>{hall.close();returnToSquare(7)};
  hall.oncancel=e=>{e.preventDefault();$('matchBack').click()};
  // Chromium can still target the entry button for the first keys after close.
  hall.onkeydown=e=>{if(hall.open)e.stopPropagation()};
  hall.showModal();
  $('cupEnter').focus({preventScroll:true});
}
function returnToSquare(door){
  $('coach').close();
  resetArena(0,true);Activities.clear();
  document.querySelector('main').classList.remove('junior');
  document.dispatchEvent(new CustomEvent('ice:square',{detail:door}));
}
$('profile').addEventListener('close',()=>{
  if($('profile').open)return;
  const now=performance.now();
  if(arriving){
    arriving=false;
    if(document.querySelector('main').hidden)showArrival(); // Escape / native dialog dismissal
    return;
  }
  scoring.excludeBreak(clubOpenedAt,now);
  wordStart+=now-Math.max(wordStart,clubOpenedAt);
  if(!busy&&!stolen)watchPossession();
});
function place(node,x,y){visuals.place(node,x,y,visuals.playerScale)}
function puck(x,y,request){PuckEngine.place(x,y,request,visuals.playerScale)}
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
let decks={},pendingDebugDeal=null;
function saveDecks(){
  if(!pendingDebugDeal&&!lessonCatalog)try{gameStorage().iceDecks1=JSON.stringify(decks)}catch{}
}
if(lessonCatalog)decks.typingIntro=true;
else try { decks=JSON.parse(gameStorage().iceDecks1||'{}')||{} } catch {}
function shuffle(list){
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
function deal(size){
  const hand=PracticeDeck.draw(topics[topic].items,topic===topics.length-1,decks,topic,size,shuffle);
  saveDecks();
  return hand;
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
      const t=i/6,px=x+88+(end[0]-x-88)*t,py=y+(end[1]-y)*t;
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
  if(phase==='contact')point=[x+(left?75:88)*side,y];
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
  drill?.progress(current,typed.length/queue[current][1].length);
  if(defense&&!defense.approach)defense.progress(typed.length/Math.max(1,queue[current][1].length),instant);
}
function freeDefense(){return mode===6&&!cup&&!course&&!career?.training}
// Legacy five-card saves keep their original questions and scoring.
function pairedDefense(){return freeDefense()&&queue.length===2*modes[6][3]}
function shootingTurn(){return pairedDefense()&&current%2===1}
function prepareDefense(finished=false){
  defense?.cancel();
  if(!defense){
    visuals.reset();Attack.rink();
  }
  $('figures').replaceChildren();$('layer').replaceChildren();
  const index=pairedDefense()?Math.floor(current/2):cup?Math.min(current,4)-3:current;
  defense=Defense.open(defenseSeed,index,(g,number,home,keeper)=>{
    if(home){
      g.classList.add('club-skater');g.dataset.player=keeper?'keeper':number;
      Equipment.dress(g,club.wallet,g.dataset.player,!cup);
    }else if(!keeper)visuals.fitUniform(g,rivalKit.field);
  },freeDefense()?{free:true,order:orderSkaters,shooting:shootingTurn()}:undefined);
  actors=Object.fromEntries(defense.players.map((g,i)=>['player'+i,g]));
  if(finished){defense.result(misses.has(4));return}
  defenseProgress(true);
  $('status').textContent=defense.title;
  $('progress').innerHTML=queue.map((_,i)=>`<i class="${i<current?'hit':i===current?'current':''}"></i>`).join('');
  if(career?.training)$('explain').textContent='Останови соперника и начни контратаку. Время не ограничено.';
  if(!cup)$('count').textContent=(shootingTurn()?'Бросок':'Защита')+' · '+(index+1)+'/'+(pairedDefense()?queue.length/2:queue.length);
}
function finishDefense(conceded,done){
  const play=defense;
  const read=queue[current][3]?.kind===4||$('question').querySelector('.gapMark.solved');
  $('feedback').textContent=conceded?'Соперник бросает!':shootingTurn()?'Бросок!':'Защищаем ворота!';
  if(play.approach)$('print').style.visibility='hidden';
  play.finish(conceded,()=>{
    if(play!==defense)return;
    if(play.approach){
      $('feedback').textContent=play.label;
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)$('banner').textContent=play.label;
    }else $('banner').textContent=conceded?(cup?.opponent?'ГОЛ СОПЕРНИКА!':'ГОЛ ВОЛКОВ!'):'ОТБИТО!';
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
  drill?.cancel();drill=null;
  clearDefense();
  LessonCards.clear();
  stopPressure();stolen=false;returnUntil=0;
  cancelAnimationFrame(depthFrame);
  visuals.reset();Rewards.reset();scoring=Scoring.create();
  $('railLabel').textContent=preview?'Без очков':'';
  $('summary').close();$('showResults').hidden=true;$('resultLevel').hidden=true;
  $('challenge').hidden=false;$('breakdown').replaceChildren();
  playSequence.cancel();actors={};$('figures').replaceChildren();
  attack=null; Attack.rink(); passes.carriers={...oldOrders};
  solo.variant=null;
  if(bullitLink)visuals.setRate(preview&&m===4?1:.5);
  mode=m;demo=preview;busy=demo;current=step=0;typed='';misses.clear();
}
function start(m=mode,preview=false,fresh=false,toolsLanding=false){
  if(pendingDebugDeal){decks=pendingDebugDeal;pendingDebugDeal=null}
  if(toolsLanding){pendingDebugDeal=decks;decks=structuredClone(decks)}
  cup?.close();
  if(!debugUI&&!course&&m>=IceDrills.first)m=0;
  if(!preview&&course?.playPeriod?.())return;
  if(course)m=modes.findIndex(row=>row[3]===(topics[topic].size??topics[topic].items.length));
  else if(!career?.training&&m<4){
    const unfinished=i=>clubStore.matches()[i+':'+topic];
    m=preview||fresh?0:([m,0,1,2,3].find(unfinished)??0);
  }
  resetArena(m,preview);
  rivalKit=Collection.opponent(m,records[recordKey()]||0);
  const matches=fresh&&!preview?clubStore.restart(recordKey()):clubStore.matches();
  const saved=preview?null:matches[recordKey()];
  defenseSeed=m===6||career?.training||course?.playPeriod
    ? (Number.isSafeInteger(saved?.defenseSeed)&&saved.defenseSeed>=0?saved.defenseSeed:Math.floor(Math.random()*65536))
    : undefined;
  const [,title,,oldSize]=modes[m];
  attack=!career?.training&&!course&&m<4&&(!saved||saved.attack)?Attack.generate(-1,saved?.attack):null;
  Attack.rink();
  passes.carriers={...oldOrders};
  // A resumed training keeps its original length, even after the lesson plan changes.
  const training=career?.training?(saved?.queue??career.cards()):null;
  const size=training?.length??(m===4?(saved?.queue.length??(2+Math.floor(Math.random()*3))):(attack?.turns.length??oldSize));
  if(attack)passes.carriers[size]=attack.carriers;
  rush=attack?.rush??(m<4?makeRush(modes[m][2],size):null);
  queue=training||saved?.queue||(course?course.deal(topics[topic],shuffle):Activities.dealSeries(size,attack,{
    list:club.wordReview,count:playedGames(),matches
  }));
  // Two standard hands preserve the five-card mix and its listening schedule.
  if(freeDefense()&&!saved)queue=queue.concat(Activities.dealSeries(size));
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
      clubStore.restart(recordKey());
      scoring=Scoring.create({round:saved.score.round});
      queue=[queue[current],...Activities.dealSeries(1)];
      misses=new Set(misses.has(current)?[0]:[]);
      current=0;
    }
    queue=queue.slice(0,4);
    step=current;
  }
  if(lessonCatalog)current=step=career.offset;
  total=m===4||freeDefense()?queue.length:size;
  // An audio choice must not reveal its key through the keeper's aim.
  order=queue.map(([prompt,answer,,m],i)=>((m?.skill==='listen'?prompt:answer).length+i)%3);
  for(let i=1;i<order.length;i++)if(order[i]===order[i-1])order[i]=(order[i]+1)%3;
  $('title').textContent=attack?.title??title;
  $('explain').textContent=topic===0?'Прочитай обе части. Вставь одно английское слово вместо пропуска.':m===5?'Защити ворота от пяти бросков. Стрелка показывает, куда полетит шайба. Верный ответ — сейв.':m===4?'Одно задание — один шаг к воротам. Последний ответ — бросок!':'Верный ответ — пас или бросок. Если соперник отобрал шайбу, верни её правильной буквой.';
  if(pairedDefense())$('explain').textContent='Первый ответ — защити ворота. Второй — брось по воротам соперника!';
  else if(m===6)$('explain').textContent='Следи за атакой. Когда игра остановится, ответь, чтобы защитить ворота.';
  else if(queue.some(t=>t[3]))$('explain').textContent='';
  if(course){
    $('title').textContent=topics[topic].name;
    $('explain').textContent=topics[topic].objective;
  }
  $('keys').hidden=demo;$('help').disabled=demo;
  $('preview').textContent=demo?'■ Играть':'▷ Показать';$('banner').textContent='';
  updateNav();
  if(!course&&m>=7)drill=IceDrills.open(m,current);
  else if(!defending()&&(m!==4||course||career?.training))drawOpening(saved);
  const begin=()=>{ask(saved);showClub();if(demo&&!freeDefense())move(850,auto)};
  if(course&&!saved&&!demo&&topics[topic].intro)course.welcome(topics[topic],begin);
  else begin();
}
function updateNav(){
  $('drillEntry')?.setAttribute('aria-pressed',String(mode>=7));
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
function ask(saved,draft=saved?.draft){
  if(mode===4&&!cup&&!course&&!career?.training&&(!step||saved))drawOpening(saved);
  PuckEngine.ready();
  typed=saved?.typed||'';
  if(freeDefense()){
    busy=true;
    LessonCards.clear();Activities.clear();
    $('challenge').hidden=true;
    $('print').style.visibility='hidden';
    $('action').textContent='Следи за атакой';
    $('number').textContent='';
    prepareDefense();
    const play=defense;
    if(!saved)saveMatch();
    play.approach(!!saved?.score?.round,()=>{
      if(play!==defense)return;
      $('status').textContent=play.title;
      $('challenge').hidden=false;
      presentQuestion(saved,draft);
      if(demo)move(850,auto);
    });
    return;
  }
  presentQuestion(saved,draft);
}
function presentQuestion(saved,draft){
  busy=demo;wordStart=performance.now();
  const round=saved?.score?.round;
  if(lessonCatalog)career.onQuestion(current);
  exercise=openExercise(queue[current],{typed,high:draft?.high,
    wrong:draft?.wrong??round?.mistakes,hint:draft?.hint??round?.helped},Activities.solution(queue[current]));
  if(defending()&&!freeDefense())prepareDefense();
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
    if(!cup&&!demo&&!saved&&!decks.typingIntro){
      $('feedback').textContent='Начни с золотой рамки.';
      decks.typingIntro=true;
      saveDecks();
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
  if(!lessonCatalog&&saved&&(typed||step||misses.size))$('feedback').textContent='Продолжаем с места остановки!';
  if(drill){drill.prompt(current);if(typed)drill.progress(current,typed.length/queue[current][1].length)}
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
function respond(change,pressure=false){
  if(change.result){advance(change.result);return}
  const a=queue[current][1];
  if(cup?.continuous)return;
  if(drill||defense){defenseProgress();return}
  const count=typed.length,size=a.length;
  const fast=performance.now()-wordStart<450+300*count;
  visuals.letter({mode,step,total,actors,order,count,fraction:count/size,
    pressure,fast,miss:misses.has(current)});
}
function auto(){
  if(Activities.interactive()){Activities.auto();return}
  const a=queue[current][1];
  const change=exerciseInput('key',a[typed.length],true);
  if(!change)return;
  renderAnswer(true);respond(change);
  if(!change.result)move(185,auto);
}
function advance(result){
  const read=Activities.completeGap(queue[current][1])||queue[current][3]?.kind===4;
  if(!cup&&Activities.recordPractice(queue[current][3],!misses.has(current)))saveDecks();
  Activities.release();LessonCards.silence();
  stopPressure();
  busy=true;step++;
  if(cup){cup.advance(result,{read});return}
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
  if(drill){drill.play(current,()=>nextCard(step===total));return}
  if(defense){finishDefense(false,()=>nextCard(step===total));return}
  playAction(power,returnUntil-performance.now());
}
function nextCard(final){
  if(final){finish();return}
  current++;ask();if(demo&&!freeDefense())move(450,auto);
}
const playSequence=createPlaySequence({
  timers,visuals,rewards:Rewards,
  prepare(ms,diskMs,skateMs){
    flight=ms;
    $('disk').style.transitionDuration=diskMs+'ms';
    if(attack)for(const actor of Object.values(actors))actor.style.transitionDuration='0ms';
    $('figures').style.setProperty('--skate',skateMs+'ms');
  },
  render(power,outcome){
    draw(false,power,outcome);
    return animationMs;
  },
  started(final){
    $('feedback').textContent=mode===5?'Лови!':final?'Бросок!':mode===4?'Ближе к воротам!':'Точный пас!';
    if(attack?.k>=7&&step===1)$('status').textContent='За воротами!';
    if(attack?.k===6&&step===attack.n+1)$('feedback').textContent='Вратарь отбил! Добей шайбу!';
  },
  impact(final){
    $('banner').textContent=mode===5?(final?'5 ИЗ 5!':'СЕЙВ!'):'ГОЛ!';
    if(mode===5)keeperCount();else $('status').textContent='Шайба в воротах!';
  },
  ready(final){
    // A slow compositor must not carry a bank into the first new letter.
    if(mode===4&&solo.bankDuration(step,total))visuals.syncSoloRelease(flight);
    $('banner').textContent='';
    if(attack&&!final){
      for(const actor of Object.values(actors))actor.style.transitionDuration='';
      $('disk').style.transitionDuration='';
      $('status').textContent=attack.turns[step].shot?(step>attack.n?'Добивание!':'Бросок по воротам'):attack.turns[step].label;
    }
    nextCard(final);
  }
});
function move(ms,fn){playSequence.move(ms,fn)}
const rinkMove=playSequence.rinkMove;
function puckTurn(power){
  const carryMs=mode===4?solo.bankDuration(step,total):0;
  return {mode,step,total,actors,order,attack,power,carryMs};
}
// The cup and the workshop read flight and animationMs synchronously and own
// their own result, including multiple turns for a single accepted answer.
function launchPuck(power,outcome){playSequence.launch(puckTurn(power),outcome)}
function playAction(power,delay=0){
  const read=queue[current][3]?.kind===4||$('question').querySelector('.gapMark.solved');
  playSequence.play(puckTurn(power),{queue,read,delay});
}
// Public practice follows the menu order, not the local course cursor.
function nextPractice(){
  const mix=topics.length-1;
  if(topic===mix)return 6;
  if(topic===mix-1)return 0;
  return topic===5?mix:topic+1;
}
function finish(){
  if(lessonCatalog){career.show();return}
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
  $('result').textContent=drill?drill.result():defense?'Защита завершена!':mode===5?'Пять сейвов!':'Гол за «Локо»!';
  $('report').textContent=demo?'Показ завершён. Теперь твоя очередь!':`Без ошибок и подсказок: ${queue.length-misses.size} из ${queue.length}`;
  $('repeat').textContent=demo?'Играть':'Ещё серия';$('next').textContent=mode===5?'К атаке →':'Дальше →';
  if(career?.training){career.show();return}
  const suggest=!course&&!demo;
  $('summary').classList.toggle('suggest-topic',suggest);
  if(suggest){
    $('next').textContent='Дальше: '+topics[nextPractice()].name+' →';
    $('repeat').textContent='Ещё по теме';
  }
  if(drill){$('next').textContent='К эпизодам';$('repeat').textContent=demo?'Играть':'Повторить'}
  course?.results();
  if(!course?.clubGames)showLevelResult();
  $('summary').showModal();
  if(suggest)$('next').focus();
  if(!demo)Rewards.tally($('breakdown'),scoring.summary());
}
function type(c){
  if(Activities.interactive())return;
  const change=exerciseInput(c==='⌫'?'erase':'key',c);
  if(!change)return;
  const a=queue[current][1].toLowerCase();
  if(c==='⌫'){
    if(mode!==4||!solo.variant)visuals.clearStride();
    defenseProgress();
    if(mode===4)positionInWord();renderAnswer();
    $('feedback').textContent=a[typed.length]===' '?'Теперь пробел.':'Продолжай с золотой рамки.';saveMatch();return;
  }
  const ok=change.status!=='wrong', key=$(c===' '?'space':'key'+c.toUpperCase());
  if(key){key.classList.add(ok?'flash':'bad');setTimeout(()=>key.classList.remove('flash','bad'),160)}
  if(!ok){
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      $('answer').querySelector('.current')?.animate?.([{borderColor:'#ff736c',transform:'translateX(-3px)'},{transform:'translateX(3px)'},{transform:'none'}],200);
    }
    if(!cup?.continuous&&!defense&&!drill)visuals.fall({mode,step,total,actors});
    $('feedback').textContent=queue[current][2]|| (a[typed.length]===' '?'Нажми пробел.':'Другая буква! Попробуй ещё раз.');return}
  renderAnswer(true);$('feedback').textContent=a[typed.length]===' '?'Теперь пробел.':'Верно!';
  const pressure=!!challenger||stolen;
  if(stolen)recoverPuck();
  if(rush && typed.length<a.length)watchPossession();
  respond(change,pressure);
  if(!busy)saveMatch();
}
$('help').onclick=()=>{
  if(busy||!exercise)return;
  const replay=exercise.snapshot().hint;
  if(!exerciseInput('hint'))return;
  if(LessonCards.hintWord(queue[current],replay))return;
  const [,answer,hint]=queue[current];
  $('feedback').textContent=hint||(course||Activities.interactive()?'Ответ: ':'Набери: ')+answer;
};
$('showResults').onclick=()=>$('summary').showModal();
$('preview').onclick=()=>{if(!career?.training&&!cup)start(mode,!demo)};$('repeat').onclick=()=>start();$('restart').onclick=()=>start(mode,false,true);$('next').onclick=()=>{
  if(drill){$('summary').close();$('drillEntry').click();return}
  if(!demo&&!course){topic=nextPractice();$('topic').value=String(topic)}
  start(mode<4?4:mode===4?5:0);
};
visibleModes.forEach(i=>{const label=modes[i][0];const b=document.createElement('button');b.textContent=label;b.onclick=()=>start(i);$('modes').append(b)});
if(debugUI&&!coachSandbox)mountDrillBoard();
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
  if(lessonCatalog&&(!$('studyIndex').hidden||e.target.closest?.('#studyBar,#studyAnswer')))return;
  // The rink can accept keys before the plaza dialog dispatches its queued close event.
  if(watching||$('matchHall')?.open||$('drillBoard')?.open||(arriving&&document.querySelector('main').hidden)||$('coach').open||course?.intro.open||$('summary').open||$('profile').open||e.altKey||e.ctrlKey||e.metaKey||e.target===$('topic')||e.isComposing)return;
  if(e.key===' '&&(e.target===$('coachBack')||e.target===$('rinkSquare')))return;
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
  Attack.rink();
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
let arriving=!course&&!location.hash&&!gameParams.has('play')&&!debugUI
  && !(performance.getEntriesByType('navigation')[0]?.type==='reload'&&history.state?.onIce);
if(!course&&!lessonCatalog){
  career=firstCareer();$('coachBack').hidden=false;
  if(!arriving&&!debugUI)bindSquareReturn(history.state?.onIce?history.state.squareDoor:0);
}
if(lessonCatalog){
  busy=true;
  document.addEventListener('DOMContentLoaded',()=>{career=openLessonCatalog(firstCareer().catalogue);career.show()},{once:true});
}else if(watching){
  busy=demo=true;
  document.addEventListener('DOMContentLoaded',openHokWatch,{once:true});
}else if(!arriving){
  document.querySelector('main').hidden=false;
  if(coachSandbox){
    document.body.classList.add('coach-sandbox');
    document.addEventListener('DOMContentLoaded',()=>{
      const link=document.createElement('a');
      link.id='studyReturn';link.href='?debug&lessons';link.textContent='Тестовый профиль · К списку заданий';
      $('coachFront').append(link);
      if(history.state?.junior==='play')career.play();
      else if(history.state?.junior||gameParams.has('board'))career.show();
      else start();
    },{once:true});
  }else if(debugUI&&gameParams.has('hok')){
    busy=true;document.addEventListener('DOMContentLoaded',openHokPilot,{once:true});
  }else if(!course&&['#defense-demo','#cross-pass','#block-shot','#poke-check','#board-battle','#two-on-one','#keeper-saves'].includes(location.hash)){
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
  else {
    start(mode,false,false,debugUI&&!location.hash&&[...gameParams].length===1);
    if(debugUI&&gameParams.has('episodes'))$('drillEntry').click();
  }
}
