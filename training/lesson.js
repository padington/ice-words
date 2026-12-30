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
  let turn=0,timeout,voiceLine;
  function silence(){
    turn++;
    clearTimeout(timeout);
    if(voiceLine){voiceLine=null;window.speechSynthesis?.cancel?.()}
  }
  // Free picture prompts, the coach and local courses use the same on-device voice.
  function speak(text,done){
    const finish=failed=>{clearTimeout(timeout);voiceLine=null;done(failed)};
    try{
      const voice=window.speechSynthesis?.getVoices().find(v=>v.localService&&/^en[-_]US(?:[-_]|$)/i.test(v.lang));
      if(!voice){finish(true);return}
      const msg=new SpeechSynthesisUtterance(text);msg.voice=voice;msg.lang='en-US';msg.rate=.85;
      voiceLine=msg;
      msg.onend=()=>{if(voiceLine===msg)finish(false)};
      msg.onerror=()=>{if(voiceLine===msg)finish(true)};
      timeout=setTimeout(()=>{if(voiceLine===msg){finish(true);window.speechSynthesis?.cancel?.()}},30000);
      speechSynthesis.speak(msg);
    }catch{finish(true)}
  }
  function showSound(meta,allowReading,spoken=meta.spoken){
    const run=turn;
    const listen=document.createElement('button');listen.className='listen';listen.textContent='▶ Послушать';
    $('question').append(listen);
    const buttons=[...$('activities').children];
    buttons.forEach(b=>b.disabled=true);
    $('action').textContent='Послушай и выбери ответ';
    $('feedback').textContent='Повтор звука бесплатный.';
    const finish=failed=>{
      if(run!==turn)return;
      listen.disabled=failed;
      if(!failed)listen.textContent='▶ Ещё раз';
      buttons.forEach(b=>b.disabled=false);
      if(failed){
        listen.textContent='Режим чтения';
        $('action').textContent='Прочитай и выбери ответ';
        const line=document.createElement('div');line.lang='en-US';line.textContent=spoken;
        $('question').append(line);
        $('feedback').textContent='Нет звука. Прочитай фразу.';
        // A missing voice changes the assessed skill, not the child's accuracy.
        // On restore ask() already writes the draft after presenting this card.
        const restored=allowReading&&meta.asReading;
        if(allowReading)meta.asReading=true;
        else misses.add(current);
        if(!restored)saveMatch();
      }
    };
    if(allowReading&&meta.asReading){finish(true);return}
    listen.onclick=()=>{
      if(run!==turn||busy)return;
      listen.disabled=true;listen.textContent='Звучит…';
      speak(spoken,finish);
    };
  }
  function iceCue(icon){
    // Choose free ice using the actual positions for this play, not the correct answer.
    const places=Object.values(actors).map(el=>el.style.transform.match(/-?[0-9.]+/g)).filter(Boolean);
    let best=-1,x=400,y=140;
    for(const cy of [146,80,205])for(const cx of [400,302,498,204,596,106]){
      const score=Math.min(145,...places.map(([px,py])=>Math.hypot(cx-px,cy-py+26)))-Math.abs(cx-400)*.035;
      if(score>best){best=score;x=cx;y=cy}
    }
    const size=Math.max(46,Math.min(88,best*.72));
    $('print').style.visibility='visible';$('print').setAttribute('transform','translate('+x+' '+y+')');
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
  return {prepare,present,showSound,speak,silence,clear};
})();
