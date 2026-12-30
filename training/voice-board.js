// Both entry points are breaks (coach / free-play results). The underlying
// dialog stays open: the rink receives neither key presses nor extra answers.
const VoiceBoard=(()=>{
  'use strict';
  function coach(name,step,legacy,blocked){
    const entry=$('coachSpeak');
    entry.hidden=blocked||typeof Speaking==='undefined';
    if(entry.hidden)return;
    const lessons=legacy?Speaking.legacy:Speaking.guided[name];
    const warmup=step===null?null:lessons?.[step];
    $('saySize').textContent=warmup?(warmup.length===1?'1 задание':'2 задания'):'выбрать тему';
    entry.onclick=()=>open(entry,name,warmup,legacy);
  }
  function result(name){
    const entry=$('freeSpeak');
    entry.hidden=!name||typeof Speaking==='undefined'||!Speaking.free[name];
    if(!entry.hidden)entry.onclick=()=>open(entry,name);
  }
  function open(entry,name,warmup,legacy){
    const sheet=$('saySheet'),picker=$('sayTopic'),play=$('sayPlay'),model=$('sayModel');
    const guided=entry===$('coachSpeak');
    $('sayBack').textContent=guided?'← К плану':'← К итогам';
    const sets=[];
    let fullTopic;
    picker.replaceChildren();
    function group(label,rows){
      const section=document.createElement('optgroup');section.label=label;
      for(const [title,items] of Object.entries(rows)){
        const option=new Option(title,String(sets.length));
        if(name===title){fullTopic=sets.length;option.selected=!warmup}
        sets.push(items.flat());section.append(option);
      }
      picker.append(section);
    }
    if(warmup)group('Перед тренировкой',{'Короткая разминка':warmup});
    const plan=legacy?{...Speaking.guided,[name]:Speaking.legacy}:Speaking.guided;
    group('Темы тренера · по 6 заданий',plan);
    group('Свободная игра · по 6 заданий',Speaking.free);

    let cards,index;
    const status=$('sayStatus');
    function listen(example){
      LessonCards.silence();
      const card=cards[index];
      const text=example?card.model:card.line;
      if(example){
        $('sayExample').textContent=text;
        $('sayModelLabel').textContent='Пример ответа · ещё раз';
      }
      sheet.dataset.playing=example?'model':'line';
      $('sayPlayLabel').textContent=example?'Послушать задание':'Слушай тренера…';
      status.textContent=example?'Сравни со своим ответом.':'Слушай тренера.';
      LessonCards.speak(text,failed=>{
        delete sheet.dataset.playing;
        $('sayPlayLabel').textContent=failed?'Попробовать звук':example?'Послушать задание':'Послушать ещё раз';
        if(failed)status.textContent=card.model&&!example?'Нет звука. Прочитай и ответь.':'Нет звука. Прочитай вслух.';
        else status.textContent=example?'Сравни и скажи ещё раз.':'Твоя очередь! Скажи вслух.';
      });
    }
    function show(i,autoplay=true){
      cards=sets[picker.selectedIndex];index=i;
      $('sayAll').hidden=!warmup||picker.selectedIndex!==0;
      const {line,cue,model:answer}=cards[index];
      $('sayPosition').textContent=`Задание ${index+1} из ${cards.length}`;
      $('saySteps').replaceChildren(...cards.map((_,k)=>{
        const dot=document.createElement('i');if(k===index)dot.className='current';return dot;
      }));
      $('sayGoal').textContent=!answer?'Повтори вслух':line.endsWith('?')&&!answer.endsWith('?')?'Ответь вслух':'Скажи по образцу';
      $('sayLine').textContent=line;
      $('sayCue').textContent=cue;
      $('sayExample').textContent='';
      $('sayModelLabel').textContent='Сравнить с примером';model.hidden=!answer;
      $('sayPrev').disabled=index===0;
      $('sayNext').textContent=index+1===cards.length?'Готово':'Дальше →';
      $('sayPlayLabel').textContent='Послушать';
      status.textContent='Выбери тему или послушай тренера.';
      if(autoplay)listen(false);
    }
    function leave(){
      LessonCards.silence();delete sheet.dataset.playing;
      document.removeEventListener('visibilitychange',pause);
      sheet.close();entry.focus({preventScroll:true});
    }
    function pause(){
      if(!document.hidden||!sheet.dataset.playing)return;
      LessonCards.silence();delete sheet.dataset.playing;
      $('sayPlayLabel').textContent='Послушать';status.textContent='Звук остановлен.';
    }
    sheet.oncancel=e=>{e.preventDefault();leave()};
    $('sayBack').onclick=leave;
    picker.onchange=()=>show(0);
    $('sayAll').onclick=()=>{picker.selectedIndex=fullTopic;show(0);play.focus()};
    $('sayPrev').onclick=()=>show(index-1);
    $('sayNext').onclick=()=>index+1===cards.length?leave():show(index+1);
    play.onclick=()=>listen(false);
    model.onclick=()=>listen(true);
    document.addEventListener('visibilitychange',pause);
    show(0,!!warmup||!guided);
    sheet.showModal();
  }
  return {coach,result};
})();
