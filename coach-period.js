'use strict';
// The coach owns progression. This adapter owns input, the visible clock and
// one live rink. An animation can never commit an answer or a goal.
function playCoachPeriod({period,prior,saved,cards,exit,checkpoint,onBreak}){
  cup?.close();
  const flow=coachFlow(cards.length);
  const opening=flow.open(period,prior,saved);
  let state=opening.state;
  const help=$('help'),oldText=help.textContent,oldLabel=help.getAttribute('aria-label');
  const main=document.querySelector('main');
  const match={continuous:true,save,prompt,advance:complete,close,fault};
  cup=match;
  resetArena(0,false);
  main.classList.add('inCup');
  $('cupBar').hidden=false;$('cupReplay').hidden=true;
  $('cupExit').onclick=()=>{if(cup===match){close();exit()}};
  $('cupSave').textContent=storageProblem;
  $('banner').textContent='';
  help.textContent='Подсказка';help.setAttribute('aria-label','Подсказка — ответ не будет самостоятельным');
  help.disabled=true;$('challenge').hidden=true;$('keys').hidden=true;
  queue=cards;current=state.done;step=current;total=cards.length;busy=true;
  misses=new Set(saved.faults);rivalKit=Collection.items.kits[5];
  const rink=coachIce(saved.started?state.ice:opening.frames[0]||state.ice,arrive);
  function arrive(frame){
    if(cup!==match)return;
    const labels={goal:'Гол',block:'Блок!',rebound:'Шайба свободна',pickup:'Подбор',outlet:'Пас из зоны',
      save:'Сейв!',pass:'Передача',intercept:'Перехват',carry:'Ведение',shot:'Бросок',faceoff:'Вбрасывание',whistle:'Сирена'};
    if(labels[frame.kind])$('status').textContent=labels[frame.kind];
    if(frame.kind==='goal'){
      score();$('banner').textContent=frame.direction>0?'ГОЛ ЛОКО!':'ГОЛ ВОЛКОВ!';
    }else if(frame.kind==='faceoff')$('banner').textContent='';
  }
  let draft={wrong:!!saved.draft?.wrong,hint:!!saved.draft?.hint};
  function close(){
    if(cup!==match)return;
    cup=null;rink.cancel();
    main.classList.remove('inCup');$('cupBar').hidden=true;
    help.textContent=oldText;
    if(oldLabel===null)help.removeAttribute('aria-label');else help.setAttribute('aria-label',oldLabel);
    $('banner').textContent='';
  }
  function fault(reason){draft[reason]=true}
  function save(){
    if(cup!==match||state.done!==current)return;
    checkpoint({started:true,done:current,typed,faults:[...misses],draft:{...draft}},state.score);
  }
  function score(){
    $('cupScore').textContent=`${state.score.home}:${state.score.away}`;
    $('count').textContent=`Период ${period} из 3`;
  }
  function prompt(){
    const {ice}=state;
    const ours=ice.possession==='home';
    const shot=ice.kind==='shot';
    const task=shot?'Спаси ворота':ours?(ice.zone==='rival'?'Бросай по воротам':'Отдай пас'):
      ice.zone==='own'?'Блокируй бросок':'Верни шайбу';
    $('title').textContent=shot?'Бросок волков':ours?'Шайба у Локо':'Шайба у волков';
    $('status').textContent=task;
    $('railLabel').textContent=ours?'Атака':'Защита';
    $('explain').textContent=shot?'Самостоятельный ответ — сейв. Ошибка или подсказка — гол волков.':
      'Ответь без подсказки и ошибок. Время на ответ не ограничено.';
    $('number').textContent=`${current+1} / ${cards.length}`;
    $('progress').innerHTML=cards.map((_,i)=>`<i class="${i<current?'hit':i===current?'current':''}"></i>`).join('');
    score();
  }
  function question(resume){
    if(cup!==match)return;
    current=state.done;step=current;
    $('banner').textContent='';$('challenge').hidden=false;help.disabled=false;
    ask(resume?saved:undefined);
  }
  function complete(){
    if(cup!==match||current!==state.done)return;
    const turn=flow.complete(state,{period,index:current,wrong:draft.wrong||(misses.has(current)&&!draft.hint),hint:draft.hint});
    if(!turn)return;
    const read=cards[current][3].kind===4||$('question').querySelector('.gapMark.solved');
    const start=performance.now();
    const meta=cards[current][3];
    const answer={index:current,taskId:meta.taskId,...draft,asReading:!!meta.asReading};
    state=turn.next;draft={wrong:false,hint:false};
    checkpoint({started:true,done:state.done,faults:state.faults,typed:'',draft:{...draft}},state.score,answer);
    help.disabled=true;
    $('feedback').textContent=misses.has(current)?'Ответ принят':'Верно!';
    $('progress').children[current]?.classList.add('hit');
    rink.play(turn.frames,()=>{
      if(cup!==match)return;
      score();
      move(Math.max(100,read?950-(performance.now()-start):0),()=>{
        if(cup!==match)return;
        if(state.done<cards.length)question(false);
        else{close();onBreak()}
      });
    });
  }
  showClub();score();
  if(saved.started||state.done)question(true);
  else{
    $('title').textContent='Локомотив — Полярные волки';$('status').textContent='Вбрасывание';
    $('progress').replaceChildren();$('explain').textContent='Локо атакует вправо. Защищай левые ворота.';
    save();rink.play(opening.frames.slice(1),()=>question(false));
  }
}
