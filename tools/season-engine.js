'use strict';
// Shared by the local course player and Node tests. No access to game currency or clocks.
function learningSeason(pack){
  const {sections,cards,end}=pack;
  const days=[1,3,7,14,30];
  const initial=()=>({cursor:0,history:{},results:{},attempt:0});
  function priority(pool,state,now){
    return pool.slice().sort((a,b)=>{
      const rank=id=>{
        const h=state.history[id];
        return !h?Infinity:h.weak?-1:h.due<=now?h.due:now+1+h.last;
      };
      return rank(a)-rank(b);
    });
  }
  const mode=id=>{
    const m=cards[id][3];
    if(m.spoken)return 'audio';
    if(m.kind===4)return m.target.startsWith('lex.')?'phrase':'sentence';
    return ['type','gap','choice'][m.kind];
  };
  function roster(s,state,now,shuffle){
    const current=shuffle(s.eligible.slice()),old=priority(shuffle(s.prior.slice()),state,now);
    const chosen=new Set(),count=k=>[...chosen].filter(id=>mode(id)===k).length;
    const targets=id=>cards[id][3].target;
    // A review ID can be another copy of a lesson question. Deduplicate
    // only the fixture; training, scheduled reviews and saved IDs stand.
    const used=new Set();
    function exercise(id){
      const [prompt,answer,,meta]=cards[id];
      return JSON.stringify([prompt,answer,meta.kind,meta.spoken]);
    }
    const wanted={sentence:3,type:3,audio:2,gap:3,choice:3,phrase:1};
    // Cover knowledge before filling quotas. Never use a noun phrase as a sentence.
    function pick(ids){
      const value=id=>Number(!!state.history[id]?.weak)+
        (count(mode(id))<wanted[mode(id)]?3:0)+
        (mode(id)==='type'&&count('type')<3?6:0)+
        (mode(id)==='sentence'&&count('sentence')<3?4:0);
      const best=ids.filter(id=>!used.has(exercise(id))).sort((a,b)=>value(b)-value(a))[0];
      if(best){chosen.add(best);used.add(exercise(best))}
      return best;
    }
    if(s.cup){
      // Every topic in the unit contributes both an applied sentence and a different task.
      for(const block of s.blocks){
        pick(current.filter(id=>block.includes(id)&&mode(id)==='sentence'));
        pick(current.filter(id=>block.includes(id)&&mode(id)!=='sentence'));
      }
    }else{
      for(const target of new Set(current.map(targets))){
        if(!target.startsWith('skill.'))pick(current.filter(id=>targets(id)===target));
      }
      for(const block of s.blocks){
        if(!block.some(id=>chosen.has(id)))pick(current.filter(id=>block.includes(id)));
      }
    }
    // Only draw on previous trainings for skills absent from the current pool.
    const minimum=s.cup?{sentence:5,type:4,gap:4,choice:4,audio:3}:{sentence:3,type:2,gap:1,choice:1,audio:2};
    for(const [k,n] of Object.entries(minimum)){
      while(count(k)<n){
        if(!pick(current.filter(id=>mode(id)===k))&&!pick(old.filter(id=>mode(id)===k)))throw Error(s.group+': не хватает '+k);
      }
    }
    const total=3*s.size;
    if(chosen.size>total)throw Error(s.group+': требуется '+chosen.size);
    while(chosen.size<total)if(!pick(current)&&!pick(old))throw Error('Неполный состав матча');
    const remaining=shuffle([...chosen]),periods=[[],[],[]];
    function place(i,k){
      const pos=remaining.findIndex(id=>mode(id)===k);
      if(pos!==-1)periods[i].push(remaining.splice(pos,1)[0]);
    }
    for(let i=0;i<3;i++){
      place(i,'sentence');place(i,'type');place(i,'gap');
      if(i!==1||s.cup)place(i,'audio');
    }
    for(const period of periods){
      period.push(...remaining.splice(0,s.size-period.length));shuffle(period);
    }
    return periods.flat();
  }
  function deal(state,index,now,shuffle){
    const s=sections[index];
    if(s.phase==='practice')return s.items;
    if(index!==state.cursor)throw Error('Сначала закончи текущую серию');
    if(s.phase==='training'){
      const past=Object.keys(state.history).filter(id=>cards[id]&&!s.base.includes(id)&&!cards[id][3].spoken);
      const add=priority(past,state,now).slice(0,s.size-s.base.length);
      return [...s.base,...add].map(id=>cards[id]);
    }
    if(s.phase==='retry')return state.remedial.map(id=>cards[id]);
    if(s.period===1&&!state.match)state.match={ids:roster(s,state,now,shuffle),errors:[],reading:0};
    return state.match.ids.slice(s.size*(s.period-1),s.size*s.period).map(id=>cards[id]);
  }
  function complete(state,index,queue,misses,now){
    const s=sections[index];
    if(index!==state.cursor||s.phase==='practice')return {title:'Свободная тренировка',detail:'Маршрут сохранён.'};
    const errors=[];
    queue.forEach((card,i)=>{
      const id=card[3].taskId,old=state.history[id];
      const weak=misses.has(i);
      if(weak)errors.push(id);
      // Several attempts in one sitting must not advance the spacing ladder.
      const level=weak||!old||old.weak?0:Math.min(days.length-1,old.level+Number(now>=old.due));
      state.history[id]={weak,asReading:!!card[3].asReading,last:now,level,due:weak?now:old&&!old.weak&&now<old.due?old.due:now+days[level]*86400000};
    });
    state.cursor++;
    if(s.phase==='training')return {title:'Тренировка завершена',detail:s.remaining===1?'Впереди матч!':`До матча осталось тренировок: ${s.remaining-1}.`};
    if(s.phase==='retry'){
      state.cursor=s.start;delete state.remedial;
      return {title:'Готов к реваншу',detail:'Три периода с чистого листа.'};
    }
    const match=state.match;
    match.errors.push(...errors);
    match.reading+=queue.filter(c=>c[3].asReading).length;
    const note=match.reading?' Вместо звука — чтение: '+match.reading+'.':'';
    const total=s.period*s.size,clean=total-match.errors.length;
    if(s.period<3)return {title:`Период ${s.period} из 3`,detail:`За матч самостоятельно: ${clean} из ${total}.`+note};
    const passed=clean/total>=.8;
    const result={clean,total,passed,reading:match.reading,attempt:++state.attempt};
    state.results[s.start]=result;
    if(passed){state.cursor++;state.attempt=0}
    else state.remedial=[...new Set([...match.errors,...match.ids])].slice(0,5);
    delete state.match;
    const message=passed?(state.cursor===end?'Сезон пройден!':clean/total>=.9?'Отлично!':'Можно идти дальше.'):
      clean/total<.6?'Вспомним правило и попробуем ещё раз.':'Разберём ошибки и сыграем реванш.';
    return {title:`${s.cup?'Кубок':'Матч'} · ${clean} из ${total}`,detail:message+note};
  }
  // Championship interface. The hockey controller owns the puck and the score;
  // the season owns the draw and accepts exactly one event per completed task.
  function openPeriod(state,now,shuffle){
    const s=sections[state.cursor];
    if(s?.phase!=='period'||(s.period>1&&!state.match))return null;
    if(state.match?.active)return state.match.active;
    if(s.period===1&&!s.eligible.every(id=>state.history[id]))return null;
    const matchId=`${pack.id}:${pack.revision}:${s.lesson}`,attempt=state.attempt+1;
    const queue=deal(state,state.cursor,now,shuffle).map(([prompt,key,hint,meta])=>{
      const m={...meta};
      if(m.options){
        m.options=shuffle([...m.options]);
        if(m.kind===4&&m.options.join(' ')===key)m.options.push(m.options.shift());
      }
      return [prompt,key,hint,m];
    });
    return state.match.active={matchId,attempt,period:s.period,key:`${matchId}:${attempt}:${s.period}`,
      group:s.group,cup:s.cup,total:s.size*3,required:Math.ceil(s.size*3*.8),queue,answers:[]};
  }
  function answer(state,event,now){
    const match=state.match,active=match?.active;
    if(!active||event?.key!==active.key||event.index!==active.answers.length)return null;
    const {taskId,wrong,hint,asReading}=event;
    const s=sections[state.cursor],offset=(s.period-1)*s.size;
    if(typeof taskId!=='string'||match.ids[offset+event.index]!==taskId||![wrong,hint,asReading].every(v=>typeof v==='boolean')||
        (asReading&&!cards[taskId][3].spoken))return null;
    const done=active.answers.push({taskId,wrong,hint,asReading});
    if(done<s.size)return {done};
    const misses=new Set();
    const queue=active.answers.map((a,i)=>{
      if(a.wrong||a.hint)misses.add(i);
      const [prompt,key,tip,meta]=cards[a.taskId];
      return [prompt,key,tip,{...meta,asReading:a.asReading}];
    });
    delete match.active;
    const outcome=complete(state,state.cursor,queue,misses,now);
    for(const {taskId,wrong,hint} of active.answers)Object.assign(state.history[taskId],{wrong,hint});
    const result=s.period===3?state.results[s.start]:null;
    // The drill will update history; keep the original reasons for the coach.
    if(result)result.review=match.errors.map(taskId=>{
      const {wrong,hint,asReading}=state.history[taskId];
      return {taskId,wrong,hint,asReading};
    });
    return {done,outcome,result};
  }
  return {initial,deal,complete,openPeriod,answer};
}
if(typeof module!=='undefined')module.exports=learningSeason;
