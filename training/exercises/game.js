// Card layout stays compatible with the arena: [prompt, answer, hint, optional activity].
// Store identifiers, never markup, in the match snapshot.
window.Activities=(()=>{
  'use strict';
  const {rounds,formats}=IceLessons;
  const meta=()=>queue[current]?.[3];
  const interactive=()=>!!meta()?.kind;
  const solution=([,target,,m])=>m?.kind===3?rounds[m.lesson][3][2]:target;

  // Keep the prompt and key identical across typing and recognition.
  const subjects=['I','you','he','she','it','we','they'];
  const owners=['my','your','his','her','our','their'];
  function gapCard([prompt,answer,hint,lesson],choose){
    const review=decks.pronouns?.[lesson.id]===true;
    const meta={kind:choose?1:0,pronoun:true,lessonId:lesson.id,review};
    if(review){prompt=lesson.check;hint=lesson.clue}
    else meta.focus=lesson.focus;
    if(choose){
      const pool=subjects.includes(answer)?subjects:owners;
      const wrong=shuffle(pool.filter(word=>word!==answer)).slice(0,2);
      meta.options=shuffle([answer,...wrong]);
    }
    return [prompt,answer,hint,meta];
  }
  function recordPractice(m,independent){
    if(!m?.pronoun||!m.lessonId||demo)return;
    // An assisted attempt brings the Russian scaffold back next time.
    (decks.pronouns??={})[m.lessonId]=independent;
    return true;
  }
  function restorePronoun(card){
    // Keep partially typed letters, old phrase tiles and step counts intact.
    if(card[3]?.spoken||card[0].includes('___')||card[1].includes(' '))return card;
    const matches=topics[0].items.filter(t=>t[1]===card[1]);
    const replacement=card[0]==='Две шайбы'?matches.at(-1):matches[0];
    if(!replacement)return card;
    return [...replacement.slice(0,3),{...card[3],kind:card[3]?.kind||0,pronoun:true}];
  }
  function topicCard(card,i,theme=topic){
    if(theme===0)return gapCard(card,i%2===1);
    const [prompt,answer,hint]=card;
    if(i%3===0)return card;
    if(answer.includes(' ')){
      const options=shuffle(answer.split(' '));
      if(options.join(' ')===answer)options.push(options.shift());
      return [prompt,answer,hint,{kind:4,options}];
    }
    const pool=topics[theme].items.map(t=>t[1]);
    const wrong=shuffle([...new Set(pool)].filter(a=>a!==answer&&!a.includes(' '))).slice(0,2);
    return wrong.length?[prompt,answer,hint,{kind:1,options:shuffle([answer,...wrong])}]:card;
  }
  // Public practice only. The pack for a local course has its own learning history.
  const vocabulary=new Map();
  topics.forEach(({items},index)=>{
    if(!wordTheme(index))return;
    for(const card of items)if(/^[a-z]+$/.test(card[1]))vocabulary.set(card[1],{index,card});
  });
  function wordTheme(index){return index>=1&&index<topics.length-1&&index!==4&&index!==5}
  // A saved prefix is not a new attempt. Keep the matching m, never fill in the o.
  function restoreWordStart(saved,answer){
    if(answer==='mom'&&saved.typed==='mu')saved.typed='m';
  }
  function restoreVocabulary(club){
    // Only the public vocabulary uses answers as keys. Keep prompt, picture,
    // shuffled options, scheduled reviews and friendly priority on the same word.
    function update(words){
      if(Array.isArray(words))words.forEach((word,i)=>{if(word==='mum')words[i]='mom'});
    }
    function hand(saved,cards,index){
      if(!Array.isArray(cards))return;
      for(const card of cards){
        if(card?.[1]==='mum'){
          const [prompt,answer,hint]=vocabulary.get('mom').card;
          card[0]=prompt;card[1]=answer;card[2]=hint;
        }
        update(card?.[3]?.options);
      }
      restoreWordStart(saved,cards[index]?.[1]);
    }
    update(club.practicedWords);
    if(Array.isArray(club.wordReview))for(const item of club.wordReview)if(item?.word==='mum')item.word='mom';
    for(const saved of Object.values(club.matches))hand(saved,saved?.queue,saved?.current);
    const period=club.junior?.period;
    if(period)hand(period,period.cards,period.done);
  }
  // A clean vocabulary answer is evidence of practice, not mastery or a course credit.
  function practicedWords(words,[prompt,word],assisted){
    const entry=vocabulary.get(word);
    if(!entry||entry.card[0]!==prompt)return words;
    const next=Array.isArray(words)?words.filter(w=>w!==word&&vocabulary.has(w)):[];
    if(!assisted)next.unshift(word);
    return next.length?next:undefined;
  }
  function updateReview(list,card,assisted,count){
    const [prompt,word]=card;
    const entry=vocabulary.get(word);
    if(!entry||entry.card[0]!==prompt)return list;
    const pending=Array.isArray(list)?list.filter(item=>item?.word!==word&&vocabulary.has(item?.word)):[];
    // Wait for the current series and a full intervening one, not a wall-clock timer.
    if(assisted)pending.push({word,due:count+2});
    return pending.length?pending:undefined;
  }
  function reviewCard(list,count,matches){
    if(!Array.isArray(list)||!list.length)return null;
    const reserved=new Set(Object.values(matches).flatMap(m=>(m.queue||[]).slice(m.current||0).filter(c=>c[3]?.revisit).map(c=>c[1])));
    for(const item of list){
      const entry=vocabulary.get(item?.word);
      if(!entry||entry.index===topic||!(item.due<=count)||reserved.has(item.word))continue;
      const [prompt,answer,hint]=entry.card;
      const choices=topics[entry.index].items.map(c=>c[1]).filter(w=>w!==answer&&vocabulary.has(w));
      const options=shuffle([answer,...shuffle(choices).slice(0,2)]);
      return [prompt,answer,hint,{kind:1,revisit:true,options}];
    }
    return null;
  }
  function dealSeries(size,attack=null,review=null){
    const listening=typeof Listening!=='undefined'&&typeof FreeListening!=='undefined'&&!demo&&mode<7;
    if(topic!==topics.length-1){
      const revisit=!demo&&size>=4&&wordTheme(topic)&&review?reviewCard(review.list,review.count,review.matches):null;
      // Reserve before deal() persists the deck. Nothing is drawn and then discarded.
      const audio=listening&&Listening.draw(decks,topic,size,shuffle);
      const hand=deal(size-Number(!!revisit)-Number(!!audio));
      if(revisit)hand.splice(1,0,revisit);
      if(audio)hand.splice(audio.index,0,audio.card);
      return hand.map((card,i)=>card===revisit||card===audio?.card?card:topicCard(card,i));
    }
    const sequence=decks.lessonTurn||0;
    // Debug drills preview the same fixed prefix without consuming audio turns.
    const plan=planMix(size,sequence,rounds.length,listening?decks:null,mode>=7);
    if(!demo)decks.lessonTurn=sequence+1;
    Object.assign(decks,plan.next);
    const original=deal(plan.slots.filter(slot=>slot.kind===-1).length);
    return plan.slots.map((slot,i)=>{
      if(slot.kind===-1)return original.shift();
      if(slot.command!==undefined){
        const card=passCard(slot.command,i,size,attack);
        if(card)return card;
      }
      return lessonCard(slot.kind,slot.lesson);
    });
  }

  // Pure syllabus: -1 reserves a deck card. An optional command always has
  // its own preplanned alternative, even when another choice is already due.
  function planMix(size,sequence,count,audio,fixedPreview=false){
    const lesson=sequence%count, next={};
    const short=[[-1,1,4],[0,3,-1],[-1,5,2]];
    const layouts=[[],[-1],[-1,1],short[sequence%3],[-1,3,5,sequence%2?1:4],
      [-1,1,3,5,4],[-1,1,3,5,4,0],[0,1,-1,2,3,5,4],[0,1,-1,2,3,5,4,1]];
    const layout=fixedPreview?[-1,2,3,1,4].slice(0,size):layouts[size];
    if(audio&&size===2){
      next.shortMix=!audio.shortMix;
      if(next.shortMix)layout[1]=3;
    }
    const used=new Set();
    const slots=layout.map(kind=>{
      if(kind===-1)return {kind};
      if(kind===3&&audio){
        const sound=Number.isInteger(audio.mixSound)&&audio.mixSound>=0&&audio.mixSound<=count?audio.mixSound:0;
        next.mixSound=(sound+1)%(count+1);
        return {kind,lesson:sound};
      }
      const command=kind===5;
      if(command)kind=2;
      // Move repeated formats to another lesson. Offset two also separates
      // the first two picture questions, both of which have the answer 'two'.
      const source=used.has(kind)?(lesson+2)%count:lesson;
      used.add(kind);
      return command?{kind,lesson:source,command:lesson}:{kind,lesson:source};
    });
    return {slots,next};
  }

  function lessonCard(kind,lesson){
    if(kind===3&&lesson===rounds.length)return Listening.free(topic,0,shuffle);
    const [prompt,,answer,hint,options,transcript]=rounds[lesson][kind];
    const target=kind===3?transcript.replace(/\.$/,''):kind===0?answer.toLowerCase():answer;
    return [prompt,target,hint,{kind,lesson,order:options?shuffle(options.map((_,j)=>j)):[]}];
  }

  // Only this adapter knows whether a command has a real recipient.
  function passCard(lesson,i,size,attack){
    if(mode>=4||i+1>=size||attack?.turns[i].shot||attack?.turns[i].carry)return null;
    const receiver=attack?attack.turns[i].to:passes.carriers[size][i+1];
    if(!Number.isInteger(receiver))return null;
    const answer=rounds[lesson][5][2];
    const names=['Max','Anna','Leo','Sofia'].slice(0,attack?.paths.length??modes[mode][2]);
    if(!names.includes(answer))names[receiver]=answer;
    const target=names.indexOf(answer);
    [names[receiver],names[target]]=[names[target],names[receiver]];
    return [`Pass to ${answer}!`,answer,`Отдай пас: ${answer}.`,{kind:5,names}];
  }
  function release(){
    $('ice').querySelector('#passTargets')?.remove();
    document.querySelector('.wordGhost')?.remove();
  }
  // Keyboard and touch go through the same check (including audio and busy guards).
  function chooseByKey(event){
    if(event.repeat||event.shiftKey||busy||demo||!['1','2','3'].includes($('rail').dataset.kind))return;
    if(!/^[1-9]$/.test(event.key))return;
    const option=$('activities').children[Number(event.key)-1];
    if(!option||option.disabled)return;
    event.preventDefault();option.click();
  }
  function clear(){
    release();
    $('space').classList.remove('expected');
    $('answer').replaceChildren();
    $('answer').removeAttribute('role');$('answer').removeAttribute('aria-label');
    if($('help').parentElement===$('rail'))$('answer').after($('help'));
    delete $('challenge').dataset.exercise;
    $('activities').replaceChildren();$('activities').hidden=true;
    $('print').style.visibility='';$('answer').classList.remove('dropZone','over');
    $('answer').hidden=false;delete $('rail').dataset.kind;
    $('question').classList.remove('illustrated');
  }
  // A newline is the card author's explicit boundary, never infer it from punctuation.
  function showGap(prompt,m){
    const [context,phrase,extra]=prompt.split('\n');
    if(!context||!phrase||extra!==undefined)return;
    const [before,after,other]=phrase.split('___');
    if(after===undefined||other!==undefined)return;
    const cue=document.createElement('span');
    cue.className='gapContext';cue.lang=m.review?'en':'ru';
    const at=m.focus?context.indexOf(m.focus):-1;
    if(at<0)cue.textContent=context;
    else{
      const focus=document.createElement('strong');focus.textContent=m.focus;
      cue.append(context.slice(0,at),focus,context.slice(at+m.focus.length));
    }
    const sentence=document.createElement('span');
    sentence.className='gapSentence';sentence.lang='en';
    const blank=document.createElement('span');
    blank.className='gapMark';blank.textContent='___';
    // Keep the gap and its following word on the same line.
    sentence.append(before,blank,after.replace(/^ /,'\u00a0'));
    $('question').replaceChildren(cue,sentence);
  }
  // A multi-word answer is not necessarily a sentence (e.g. apple juice).
  const phrases=new Set([
    'two pucks','three goals','blue helmets','two red sticks','hockey stick','hockey skates',
    'goalie mask','black gloves','white laces','my blue helmet','your red jersey',
    'good pass','great shot','good game','my turn','your turn','on the ice','behind the net',
    'my dog','two cats','my family','my best friend','apple juice','my book','my room',
    'blue sky','red car','by bus','blue eyes','my hands',
    'my helmet','your stick','his puck','her skates','our coach','their team','our captain','your gloves'
  ]);
  function orderGoal([prompt,answer,,m]){
    if(m.target?.startsWith('lex.')||phrases.has(answer))return 'phrase';
    if(m.lesson===undefined&&prompt.endsWith('?'))return 'question';
    return 'sentence';
  }
  function show(){
    clear();const card=queue[current],m=meta();
    if(m?.pronoun||m?.contextGap)showGap(card[0],m);
    const kind=m?.kind||0;
    $('keys').hidden=demo||!!kind;
    $('rail').dataset.kind=kind;
    const label=kind===4?({phrase:'Собери словосочетание',question:'Собери вопрос',sentence:formats[4]})[orderGoal(card)]
      :m?.pronoun||card[0].includes('___')?(kind?'Выбери пропущенное слово':'Впиши пропущенное слово')
      :!m?(card[1].includes(' ')?'Напечатай фразу по-английски':'Напечатай слово по-английски'):formats[kind];
    $('action').textContent=m?.revisit?'Вспомни слово':(demo?'Показ · ':'')+label;
    if(!m)return;
    const source=rounds[m.lesson]?.[kind];
    $('print').style.visibility='hidden';
    if(kind===4&&source)$('question').textContent=source[0];
    if(source?.[1]){
      const image=document.createElement('span');image.className='activityPicture';
      image.innerHTML=source[1];$('question').prepend(image);$('question').classList.add('illustrated');
    }
    if(!kind)return;
    const box=$('activities');box.hidden=false;
    $('answer').hidden=kind!==4;
    if(kind!==5){
      $('challenge').dataset.exercise=kind===4?'order':'choice';
      $('rail').append($('help'));
    }
    $('feedback').textContent=demo?'Показ без очков.':kind===4?'Нажимай на слова по порядку или перетаскивай их в рамку.':kind===5?'Нажми на имя игрока на льду.':'';
    if(kind===5){drawTargets(m.names);box.hidden=true;return}
    const options=m.options||m.order.map(i=>source[4][i]);
    for(const value of options){
      const b=document.createElement('button');
      if(kind===3){b.innerHTML=value;b.disabled=true;b.className='audioPicture';b.setAttribute('aria-label','Картинка '+(box.children.length+1))}
      else b.textContent=value;
      if(kind!==4){
        const key=String(box.children.length+1);
        b.dataset.key=key;b.setAttribute('aria-keyshortcuts',key);
      }
      b.onclick=()=>check(value,b);box.append(b);
      if(kind===4)dragTile(b,value);
    }
    if(kind===3){
      // Old mixed hands store only a lesson number and the order of the pictures.
      if(demo)$('question').textContent=source[5];
      else LessonCards.showSound(m,true,source[5]);
    }
    if(kind===4){$('answer').classList.add('dropZone');updateWords()}
  }
  // Run after course illustrations have been placed. Keep pictures and audio controls intact.
  function markGap(){
    const question=$('question');
    if(question.querySelector('.gapMark'))return;
    const text=[...question.childNodes].find(n=>n.nodeType===3&&/_{2,3}/.test(n.data));
    if(!text)return;
    const [before,blank,after]=text.data.split(/(_{2,3})/);
    if(!blank)return;
    const line=document.createElement('span');line.className='gapSentence';
    const mark=document.createElement('span');mark.className='gapMark';mark.textContent=blank;
    line.append(before,mark,after);text.replaceWith(line);
    if(demo)return;
    const options=meta()?.options||[];
    const unit=/[a-z]$/i.test(before)||/^[a-z]/i.test(after);
    if(unit&&options.every(v=>/^[a-z]+$/i.test(v)))
      $('action').textContent=options.every(v=>v.length===1)?'Выбери пропущенную букву':'Выбери пропущенные буквы';
    else if(options.length&&options.every(v=>/^[?!.,]$/.test(v)))$('action').textContent='Выбери знак препинания';
  }
  function completeGap(answer){
    const mark=$('question').querySelector('.gapMark');
    if(!mark)return false;
    const first=mark.parentElement.textContent.trimStart().startsWith('_');
    mark.textContent=first?answer[0].toUpperCase()+answer.slice(1):answer;
    mark.classList.add('solved');
    return true;
  }
  function drawTargets(names){
    const layer=document.createElementNS('http://www.w3.org/2000/svg','g');layer.id='passTargets';
    names.forEach((name,id)=>{
      const [x,y]=visuals.project(...rush[step][id]);
      const tag=document.createElementNS(layer.namespaceURI,'g');
      tag.setAttribute('transform',`translate(${x} ${y})`);
      tag.setAttribute('role','button');tag.setAttribute('aria-label',name);tag.setAttribute('tabindex','0');
      tag.innerHTML='<rect x="-47" y="-84" width="94" height="128" fill="transparent"/><rect class="nameTag" x="-46" y="-83" width="92" height="36" rx="12"/><text text-anchor="middle" y="-57"></text>';
      tag.querySelector('text').textContent=name;
      tag.onclick=()=>check(name,tag);
      tag.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();check(name,tag)}};
      layer.append(tag);
    });
    $('ice').append(layer);
  }
  function updateWords(selected){
    const used=typed.trim().toLowerCase().split(' ');
    const card=queue[current],goal=orderGoal(card),count=card[1].split(' ').length;
    let text=typed.trim();
    if(!text)text='Используй все '+count+(count<5?' слова':' слов');
    else{
      if(goal!=='phrase')text=text[0].toUpperCase()+text.slice(1);
      if(typed!==card[1])text+=' …';
      else if(goal!=='phrase')text+=goal==='question'?'?':card[0].endsWith('!')?'!':'.';
    }
    $('answer').textContent=text;
    // Consume the actual tile tapped first, even when both articles say “the”.
    const tiles=[...$('activities').children];
    if(selected)selected.disabled=true;
    for(const b of tiles.sort((a,b)=>Number(b.disabled)-Number(a.disabled))){
      const i=used.indexOf(b.textContent.toLowerCase());
      b.disabled=i>=0;if(i>=0)used.splice(i,1);
    }
  }
  function check(value,b,automatic=false){
    if((busy&&!automatic)||!b.isConnected||b.disabled&&!automatic||$('profile').open)return;
    const change=exerciseInput('pick',value,automatic);
    if(!change)return;
    const kind=meta().kind, target=queue[current][1];
    if(change.status==='wrong'){
      const gapHint=$('question').querySelector('.gapMark')&&queue[current][2];
      $('feedback').textContent=kind===3||meta().spoken?(meta().asReading?'Прочитай ещё раз.':'Послушай ещё раз.'):kind===4?(typed?'Какое слово идёт дальше?':'С какого слова начнётся ответ?'):gapHint||'Попробуй ещё раз.';
      b.classList.add('wrong');setTimeout(()=>b.classList.remove('wrong'),350);return;
    }
    if(kind===4){
      updateWords(b);
      if(!change.result){
        $('feedback').textContent='Собрано слов: '+typed.trim().split(' ').length+' из '+target.split(' ').length;
        if(typeof defenseProgress==='function')defenseProgress();
        if(demo)move(540,auto);
        else saveMatch();
        return;
      }
    }else b.classList.add('correct');
    advance(change.result);
  }
  function auto(){
    const m=meta();
    const target=queue[current][1];
    const value=m.kind===3?rounds[m.lesson][3][2]:m.kind===4?target.slice(typed.length).split(' ')[0]:target;
    const buttons=m.kind===5?$('passTargets').children:$('activities').children;
    const b=m.kind===3 ? buttons[m.order.indexOf(rounds[m.lesson][3][4].indexOf(value))]
      : [...buttons].find(b=>!b.disabled&&b.textContent.toLowerCase()===value.toLowerCase());
    // The silent demo already shows the transcript. Only a tap may start audio.
    if(m.kind===3)move(1800,()=>check(value,b,true));
    else check(value,b,true);
  }
function dragTile(b,word){
  const answer=$('answer');
  b.className='tile';
  let ghost,x,y,id;
  const inside=e=>{const r=answer.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom};
  b.onpointerdown=e=>{
    if(!e.isPrimary||busy||e.button!==0)return;
    id=e.pointerId; x=e.clientX; y=e.clientY; b.setPointerCapture(id);
  };
  b.onpointermove=e=>{
    if(e.pointerId!==id)return;
    if(!ghost){
      if(Math.hypot(e.clientX-x,e.clientY-y)<8)return;
      ghost=b.cloneNode(true); ghost.setAttribute('aria-hidden','true'); ghost.className='wordGhost'; document.body.append(ghost);
    }
    ghost.style.left=e.clientX+'px'; ghost.style.top=e.clientY+'px';
    answer.classList.toggle('over',inside(e));
  };
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{
    if(e.pointerId!==id)return;
    id=null;
    if(!ghost)return;
    ghost.remove(); ghost=null; answer.classList.remove('over');
    b.onclick=null; setTimeout(()=>b.onclick=()=>check(word,b),250);
    if(e.type==='pointerup'&&inside(e))check(word,b);
  };
}
  return {planMix,topicCard,solution,practicedWords,updateReview,restoreVocabulary,restoreWordStart,orderGoal,markGap,completeGap,recordPractice,restorePronoun,interactive,chooseByKey,dealSeries,show,auto,release,clear};
})();
