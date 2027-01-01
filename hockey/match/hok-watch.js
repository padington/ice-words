'use strict';
// The mixed50 audit profile supplies inputs, never shots, results or routes.
// One timeline entry per completed action, including any prior pressure loss.
function watchGame(seed){
  const flow=(typeof module==='undefined'?hokFlow:require('./hok-flow.js').hokFlow)();
  const plays=[];
  let state,r=seed*27191+998;
  const random=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296);
  for(let period=1;period<=3;period++){
    const previous=state;
    state=flow.open(period,previous?.score,(seed+period-1)>>>0);
    if(previous)state.recent=previous.recent;
    for(let index=0;index<20;index++){
      const wrong=random()<.5,late=random()<.25;
      const loss=late?flow.steal(state):null;
      const turn=flow.complete(loss?.next||state,{period,index,wrong,hint:false,corrected:true});
      plays.push({before:state,loss,turn});
      state=turn.next;
    }
  }
  return plays;
}
if(typeof module!=='undefined')module.exports={watchGame};

function openHokWatch(){
  document.title='Трибуна 5×5 · Север';
  const box=document.createElement('div');box.id='tribune';
  box.innerHTML=`<div class="wt-top"><a href="?play&debug&hok">← Играть самому</a>
    <strong>ТРИБУНА <span>5×5</span></strong><button id="wtNew">Новый матч ↻</button></div>
    <div class="wt-board">
      <div class="wt-score"><span>Локомотив</span><output id="wtScore"></output><span>Полярные волки</span></div>
      <div class="wt-info"><span id="wtPeriod"></span><span id="wtEvent"></span><span id="wtStep"></span></div>
      <div id="wtRink"></div>
      <div class="wt-line"><input type="range" id="wtRange" min="1" max="60" value="1" aria-label="Момент матча"></div>
    </div>
    <div class="wt-buttons"><button id="wtPrev" aria-label="Предыдущий момент">◀</button>
      <button id="wtToggle">Пауза</button><button id="wtNext" aria-label="Следующий момент">▶</button>
      <button id="wtReplay">↶ Повтор момента</button>
      <label>Скорость <select id="wtSpeed" aria-label="Скорость просмотра"><option value="0.25">¼×</option><option value="0.5">½×</option><option value="1" selected>1×</option><option value="1.5">1,5×</option><option value="2">2×</option></select></label></div>
    <div class="wt-bottom"><span id="wtId"></span><button id="wtLink">Ссылка на момент</button></div>
    <input id="wtUrl" readonly hidden aria-label="Ссылка для копирования">
    <div id="wtNote" role="status"></div>`;
  document.body.prepend(box);$('wtRink').append($('ice'));
  resetArena(0,true);rivalKit=Collection.items.kits[5];
  const labels={faceoff:'Вбрасывание',draw:'Выиграно вбрасывание',intercept:'Перехват',carry:'Ведение',pass:'Пас',
    pickup:'Подбор',loose:'Свободная шайба',rebound:'Отскок',shot:'Бросок',outlet:'Пас вратаря',save:'Сейв',
    block:'Блокировка',goal:'Гол!',miss:'Мимо',post:'Штанга',chase:'Прессинг',shield:'Укрывает шайбу',close:'Сближение',pin:'Борьба у борта',
    fake:'Ложный замах',commit:'Выход на ворота',deke:'Обводка',whistle:'Сирена'};
  let seed,plays,index,rink,wait,stepping=false,ended=false;
  let elapsed=0,stamp=performance.now(),rate=1;
  const clock={paused:false,resume:null,now(){
    const now=performance.now();
    if(!this.paused)elapsed+=(now-stamp)*rate;
    stamp=now;return elapsed;
  }};
  function pause(value){
    clock.now();clock.paused=value;
    $('wtToggle').textContent=ended?'Сначала':value?'Продолжить':'Пауза';
    box.classList.toggle('wt-paused',value);
    if(!value&&clock.resume){const resume=clock.resume;clock.resume=null;resume()}
  }
  function delay(ms,fn){
    const until=clock.now()+ms;
    function tick(){
      if(clock.paused){clock.resume=tick;return}
      if(clock.now()>=until)fn();else wait=requestAnimationFrame(tick);
    }
    wait=requestAnimationFrame(tick);
  }
  function score(s){$('wtScore').textContent=s.home+' : '+s.away}
  function event(frame){
    if(frame.kind==='goal')score(plays[index].turn.next.score);
    const side=frame.possession==='home'?'Локо':frame.possession==='away'?'Волки':'';
    const player=frame.puck.owner;
    $('wtEvent').textContent=frame.kind==='goal'?'Гол! '+(frame.direction>0?'Локомотив':'Полярные волки'):
      [labels[frame.kind]||'Игра',player&&side+' №'+player].filter(Boolean).join(' · ');
    $('wtEvent').classList.toggle('wt-goal',frame.kind==='goal');
  }
  function show(i,seek=false){
    const {before,loss,turn}=plays[i];index=i;
    $('wtUrl').hidden=true;$('wtNote').textContent='';
    $('wtPeriod').textContent=before.period+'-й период';$('wtStep').textContent='Ход '+(before.done+1)+' / 20';
    $('wtRange').value=i+1;$('wtPrev').disabled=i===0;$('wtNext').disabled=i===59;
    score(before.score);
    if(seek||before.done===0){
      rink?.cancel();$('figures').replaceChildren();
      rink=coachIce(before.ice,event,{fullTeam:true,playback:clock});
    }
    function play(){
      event(turn.frames[0]);
      rink.play(turn.frames,()=>{
        score(turn.next.score);
        if(i===59){ended=true;$('wtEvent').textContent='Матч окончен';pause(true);return}
        if(turn.next.done===20)$('wtEvent').textContent='Перерыв';
        if(stepping)pause(true);
        delay(turn.next.done===20?1800:300,()=>show(i+1));
      });
    }
    if(loss){$('wtEvent').textContent='Отбор под давлением';rink.play(loss.frames,play)}else play();
  }
  function jump(i,once){
    cancelAnimationFrame(wait);clock.resume=null;rink?.cancel();rink=null;
    ended=false;stepping=once;pause(false);show(i,true);
  }
  function start(id,move){
    seed=id;plays=watchGame(id);$('wtId').textContent='Матч № '+id;
    jump(move?move-1:0,!!move);
  }
  const randomSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]||1;
  $('wtToggle').onclick=()=>{if(ended)return jump(0,false);stepping=false;pause(!clock.paused)};
  $('wtReplay').onclick=()=>jump(index,true);
  $('wtPrev').onclick=()=>jump(Math.max(0,index-1),true);
  $('wtNext').onclick=()=>jump(Math.min(59,index+1),true);
  $('wtRange').oninput=e=>jump(Number(e.target.value)-1,true);
  $('wtNew').onclick=()=>{
    const id=randomSeed();
    if(location.protocol!=='file:')history.replaceState(null,'','?play&debug&watch&match='+id);
    start(id);
  };
  $('wtSpeed').onchange=e=>{clock.now();rate=Number(e.target.value)};
  $('wtLink').onclick=async()=>{
    if(!clock.paused)pause(true);
    const url=new URL('?play&debug&watch',location.href);
    url.searchParams.set('match',seed);url.searchParams.set('move',index+1);
    try{await navigator.clipboard.writeText(url.href);$('wtNote').textContent='Ссылка скопирована'}
    catch{$('wtUrl').value=url.href;$('wtUrl').hidden=false;$('wtUrl').select()}
  };
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select,button,a'))return;
    const control={Space:'wtToggle',ArrowLeft:'wtPrev',ArrowRight:'wtNext'}[e.code];
    if(control){e.preventDefault();$(control).click()}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)});
  window.addEventListener('pagehide',()=>pause(true));
  const id=Number(gameParams.get('match')),move=Number(gameParams.get('move'));
  start(Number.isInteger(id)&&id>0&&id<=0xffffffff?id:randomSeed(),Number.isInteger(move)&&move>0&&move<=60?move:0);
}
