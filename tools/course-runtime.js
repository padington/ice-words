// Loaded by course.local.html only. Course data is JSON, never executable HTML.
window.courseRun=(()=>{
  const pack=JSON.parse(document.getElementById('course-pack').textContent);
  const sections=pack.sections;
  document.title=pack.title;
  window.topics=sections;
  const intro=document.createElement('dialog');
  intro.id='courseIntro';
  document.body.append(intro);
  function welcome(section,begin){
    intro.replaceChildren();
    for(const [tag,value] of [['small',pack.title],['h2',section.name],['p',section.objective],['p',section.intro]]){
      const el=document.createElement(tag);el.textContent=value;intro.append(el);
    }
    const ok=document.createElement('button');ok.textContent='Начать';ok.onclick=()=>intro.close();
    intro.append(ok);intro.onclose=begin;intro.showModal();
  }
  function deal(section,shuffle){
    return section.items.map(([prompt,answer,hint,meta])=>{
      const m={...meta};
      if(m.options){
        m.options=shuffle([...m.options]);
        if(m.kind===4&&m.options.join(' ')===answer)m.options.push(m.options.shift());
      }
      return [prompt,answer,hint,m];
    });
  }
  function setup(){
    $('restart').textContent='↻ Сначала';
    $('modes').style.display='none';
    $('topic').setAttribute('aria-label','Серия курса');
    let group;
    sections.forEach((s,i)=>{
      if(!i||s.unit!==sections[i-1].unit){
        group=document.createElement('optgroup');group.label=s.name.split(' · ')[0];$('topic').append(group);
      }
      group.append(new Option(`${i+1}. ${s.name}`,i));
    });
    $('next').onclick=()=>{
      topic=(topic+1)%sections.length;
      $('topic').value=String(topic);start();
    };
  }
  function results(){
    const last=topic===sections.length-1;
    $('repeat').textContent=demo?'Играть':'Повторить';
    $('next').hidden=demo;
    $('next').textContent=last?'К началу курса':sections[topic].lesson===sections[topic+1].lesson?'Продолжить →':'Следующий урок →';
  }
  let turn=0,timeout,voiceLine;
  function silence(){
    turn++;
    clearTimeout(timeout);
    if(voiceLine){voiceLine=null;speechSynthesis.cancel()}
  }
  function showSound(meta){
    const run=turn;
    const listen=document.createElement('button');listen.className='listen';listen.textContent='▶ Послушать';
    $('question').append(listen);
    const buttons=[...$('activities').children];
    buttons.forEach(b=>b.disabled=true);
    $('action').textContent='Послушай и выбери';
    $('feedback').textContent='Повтор звука бесплатный.';
    const finish=failed=>{
      if(run!==turn)return;
      clearTimeout(timeout);
      voiceLine=null;
      listen.disabled=failed;
      buttons.forEach(b=>b.disabled=false);
      if(failed){
        listen.textContent='Режим чтения';
        const line=document.createElement('div');line.textContent=meta.spoken;
        $('question').append(line);
        $('feedback').textContent='Нет звука. Прочитай фразу.';
        // This was reading, not independent listening. No charge for missing audio.
        misses.add(current);saveMatch();
      }
    };
    listen.onclick=()=>{
      if(run!==turn||busy)return;
      listen.disabled=true;listen.textContent='▶ Ещё раз';
      const voice=window.speechSynthesis?.getVoices().find(v=>v.localService&&/^en[-_]/i.test(v.lang));
      if(!voice){finish(true);return}
      const msg=new SpeechSynthesisUtterance(meta.spoken);msg.voice=voice;msg.lang=voice.lang;msg.rate=.85;
      voiceLine=msg;
      msg.onend=()=>{if(voiceLine===msg)finish(false)};
      msg.onerror=()=>{if(voiceLine===msg)finish(true)};
      timeout=setTimeout(()=>{if(voiceLine===msg){finish(true);speechSynthesis.cancel()}},30000);
      speechSynthesis.speak(msg);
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
  function present([prompt,,,meta]){
    silence();
    const area=$('challenge');area.dataset.course=meta.skill;
    const first=prompt.split(' ')[0];
    const illustrated=/^(?:\p{Extended_Pictographic}|\p{Regional_Indicator})[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u200D\p{Emoji_Modifier}]*$/u.test(first);
    area.classList.toggle('withCue',illustrated);
    if(illustrated){
      const icon=document.createElement('span');icon.className='courseIcon';icon.textContent=first;
      $('question').replaceChildren(icon,document.createTextNode(prompt.slice(first.length).trim()));
      const count=Array.from(new Intl.Segmenter('en',{granularity:'grapheme'}).segment(first)).length;
      if(count===1)iceCue(first);
      else icon.classList.add('groupCue');
    }
    if(meta.skill==='gap')$('action').textContent='Выбери слово для пропуска';
    if(meta.skill==='listen'&&!demo)showSound(meta);
    else if(meta.skill==='listen')$('question').textContent=meta.spoken;
    if(meta.skill==='choose'&&!demo)$('feedback').textContent='';
  }
  return {setup,results,welcome,deal,intro,present,silence,saveKey:`iceWords.course.v1:${pack.id}:${pack.revision}`};
})();
