// Same cards on the main rink and in a locally compiled course. No course or club data here.
const LessonCards=(()=>{
  'use strict';
  function prepare(items,shuffle){
    return items.map(([prompt,answer,hint,meta])=>{
      const m={...meta};
      if(m.options){
        m.options=shuffle([...m.options]);
        if(m.kind===4&&m.options.join(' ')===answer)m.options.push(m.options.shift());
      }
      return [prompt,answer,hint,m];
    });
  }
  let turn=0,stopTrack;
  function silence(){
    turn++;
    stopTrack?.();
  }
  // Call play in the tap itself (iPad). Only one recording owns the controls.
  // A late ended/error or a rejected play promise must not affect the next card.
  function playTrack(text,done){
    stopTrack?.();
    const src=window.ListeningTracks?.[text];
    if(typeof src!=='string'){done(true);return}
    let audio,timer;
    function stop(){
      clearTimeout(timer);
      stopTrack=undefined;
      if(audio){
        audio.onended=audio.onerror=null;
        audio.pause();
      }
    }
    function finish(failed){
      if(stopTrack!==stop)return;
      stop();done(failed);
    }
    stopTrack=stop;
    try{
      audio=new Audio(src);
      audio.onended=()=>finish(false);
      audio.onerror=()=>finish(true);
      timer=setTimeout(()=>finish(true),30000);
      audio.play()?.catch(()=>finish(true));
    }catch{finish(true)}
  }
  function hintWord(card,replay){
    const text=WordHint.word(card);
    if(!text)return false;
    const feedback=$('feedback'),mask=WordHint.mask(card[1]);
    const clue=document.createElement('span');
    clue.className='wordHint';clue.lang='en-US';clue.textContent=mask;
    const label=document.createTextNode(replay?' · ▶ Слушай':' · Ещё раз — звук');
    feedback.replaceChildren(clue,label);
    if(replay){
      playTrack(text,failed=>{
        label.data=failed?' · Нет звука. Повтори':' · Ещё раз — звук';
      });
    }
    return true;
  }
  function showSound(meta,allowReading,spoken=meta.spoken){
    const run=turn;
    const listen=document.createElement('button');listen.className='listen';listen.textContent='▶ Послушать';
    $('question').append(listen);
    const buttons=[...$('activities').children];
    buttons.forEach(b=>b.disabled=true);
    $('action').textContent='Послушай и выбери ответ';
    const finish=failed=>{
      if(run!==turn)return;
      listen.disabled=false;
      listen.textContent='▶ Ещё раз';
      buttons.forEach(b=>b.disabled=false);
      if(!failed&&$('feedback').textContent==='Нет звука. Прочитай фразу.')$('feedback').textContent='';
      if(failed&&!$('question').querySelector('[lang="en-US"]')){
        $('action').textContent='Прочитай и выбери ответ';
        const line=document.createElement('div');line.lang='en-US';line.textContent=spoken;
        $('question').append(line);
        $('feedback').textContent='Нет звука. Прочитай фразу.';
        // Even a successful retry cannot un-reveal the text or restore listening credit.
        // On restore ask() already writes the draft after presenting this card.
        const restored=allowReading&&meta.asReading;
        if(allowReading)meta.asReading=true;
        else misses.add(current);
        if(!restored)saveMatch();
      }
    };
    listen.onclick=()=>{
      if(run!==turn||busy)return;
      listen.disabled=true;listen.textContent='Звучит…';
      playTrack(spoken,finish);
    };
    if(allowReading&&meta.asReading)finish(true);
  }
  function iceCue(icon){
    // Keep the rink's projected centre and scale, shared with free practice.
    const size=86;
    $('print').style.visibility='visible';
    $('symbol').removeAttribute('href');$('picture').textContent=icon;
    $('picture').setAttribute('font-size',size);$('picture').setAttribute('y',size*.34);
  }
  function present([prompt,,,meta],allowReading){
    silence();
    const area=$('challenge');area.dataset.course=meta.skill;
    const first=prompt.split(' ')[0];
    const illustrated=/^(?:\p{Extended_Pictographic}|\p{Regional_Indicator})[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u200D\p{Emoji_Modifier}]*$/u.test(first);
    area.classList.toggle('withCue',illustrated);
    if(illustrated){
      const icon=document.createElement('span');icon.className='courseIcon';icon.textContent=first;
      $('question').replaceChildren(icon,document.createTextNode(prompt.slice(first.length).trim()));
      const count=Intl.Segmenter?Array.from(new Intl.Segmenter('en',{granularity:'grapheme'}).segment(first)).length:Array.from(first).length;
      if(count===1)iceCue(first);
      else icon.classList.add('groupCue');
    }
    if(meta.skill==='listen'&&!demo)showSound(meta,allowReading);
    else if(meta.skill==='listen')$('question').textContent=meta.spoken;
    if(meta.skill==='choose'&&!demo){
      $('feedback').textContent='';
      if(meta.options.every(option=>/^[a-z]+$/i.test(option)))$('action').textContent='Выбери слово';
    }
  }
  function clear(){
    silence();
    delete $('challenge').dataset.course;
    $('challenge').classList.remove('withCue');
  }
  return {prepare,present,showSound,hintWord,silence,clear};
})();
