'use strict';

// One session per tab. Access to localStorage itself can throw, so resolve it
// inside the same guard as getItem/setItem. Opening a club never writes it.
function openClubStore({storage,equipment,activities,course,modeCount,topicCount,nextPractice}){
  const saveKey=course?.saveKey||'iceWords.club.v1';
  const store={saveKey,revision:null,storageProblem:'',persist,saveMatch,restart,starBalance,playedGames};
  const indexMap=value=>value&&typeof value==='object'&&!Array.isArray(value);
  let club={stars:0,best:{},matches:{},records:{},mode:0,topic:course?0:topicCount-1};
  if(!course)try{
    const legacy=JSON.parse(storage().getItem('iceSeason2'));
    if(indexMap(legacy))club.records=legacy;
  }catch{} // A damaged legacy counter does not invalidate the current club.
  try{
    store.revision=storage().getItem(saveKey);
    if(store.revision!==null){
      const saved=JSON.parse(store.revision);
      if(!indexMap(saved?.matches)||!indexMap(saved.best)||!indexMap(saved.records)||!Number.isSafeInteger(saved.stars))throw Error('Invalid save');
      if(!Number.isInteger(saved.mode)||saved.mode<0||saved.mode>=modeCount||
         !Number.isInteger(saved.topic)||saved.topic<0||saved.topic>=topicCount){
        saved.mode=club.mode;saved.topic=club.topic;
      }
      if(!course)activities.restoreVocabulary(saved);
      club=saved;
    }
  }catch{store.storageProblem='Сохранение недоступно. Проверь настройки браузера.'}
  if(club.wallet===undefined)club.wallet=equipment.empty();
  if(!equipment.valid(club.wallet)){
    store.storageProblem='Кошелёк недоступен. Сохранение не изменено.';
    club.wallet=equipment.empty();
  }
  store.club=club;

  // The exact last successful JSON also lets the coach roll back its own period.
  function persist(state){
    if(store.storageProblem)return false;
    try{
      const target=storage();
      if(target.getItem(saveKey)!==store.revision){
        store.storageProblem='Прогресс изменился в другой вкладке. Обнови страницу перед игрой.';
        return false;
      }
      const data=JSON.stringify(state);
      target.setItem(saveKey,data);
      store.revision=data;
    }catch{
      store.storageProblem='Не удалось сохранить. Проверь свободное место и настройки браузера.';
      return false;
    }
    Object.assign(club,state);
    return true;
  }
  function playedGames(){
    return course?.clubGames?.(club.records)??Object.values(club.records).reduce((sum,n)=>sum+n,0);
  }
  function matchStars(match){
    const value=match?.score?.stats?.total;
    return Number.isSafeInteger(value)&&value>0?value:0;
  }
  let provisional=null,replacing=null;
  // Resume from the same in-tab hand that contributes to the displayed balance.
  // After a failed restart the persisted hand's points are already banked here.
  store.matches=()=>(provisional??club).matches;
  function starBalance(){
    const {matches,stars,wallet}=provisional??club;
    const earned=Object.values(matches).reduce((sum,m)=>sum+matchStars(m),stars);
    return earned-(wallet.spentStars||0);
  }
  // Omit the replaced hand from the deal, but bank its answers only together
  // with the first new draft. A restart is not a completion or a bonus.
  function restart(key){
    replacing=key;
    const matches={...store.matches()};
    delete matches[key];
    return matches;
  }
  function saveMatch({key,mode,topic,career,queue,defenseSeed,current,typed,step,misses,scoring,attack,rush,next=false}){
    const previous=provisional??club;
    const match=previous.matches[key];
    const completed=next&&current+1===queue.length;
    if(next&&(!match||match.current!==current))return {saved:false,completed:false};
    const state={...previous,matches:{...previous.matches}};
    if(replacing===key)state.stars+=matchStars(match);
    replacing=null;
    const training=career?.training;
    if(!training){state.mode=mode;state.topic=topic}
    if(next&&!training&&!course){
      const assisted=misses.has(current),card=queue[current];
      state.wordReview=activities.updateReview(state.wordReview,card,assisted,playedGames());
      state.practicedWords=activities.practicedWords(state.practicedWords,card,assisted);
    }
    let priorSeason;
    if(completed){
      const earned=scoring.summary().total;
      state.stars+=earned;
      state.best={...club.best,[key]:Math.max(earned,club.best[key]||0)};
      state.records={...club.records,[key]:(club.records[key]||0)+1};
      delete state.matches[key];
      if(training){
        state.junior=career.completed(match.runId);
        if(!state.junior){
          store.storageProblem||='Серия уже изменилась. Обнови страницу.';
          return {saved:false,completed:false};
        }
      }else if(course){
        // The local season player holds this object by reference and advances it in place.
        if(club.season)priorSeason=structuredClone(club.season);
        state.topic=course.completed?.()??Math.min(topic+1,topicCount-1);
      }else state.topic=nextPractice();
    }else{
      state.matches[key]={queue,defenseSeed,current:current+Number(next),typed:next?'':typed,step,
        misses:[...misses],score:scoring.snapshot(),attack:attack?.ticket,rush:attack?undefined:rush,markers:rush?.markers};
      if(training)state.matches[key].runId=career.runId;
    }
    const saved=persist(state);
    // Keep intermediate points visible with the warning, but never confirm a
    // failed final, advance the course or overwrite the last committed club.
    if(!saved&&!completed)provisional=state;
    if(!saved&&priorSeason){
      for(const name of Object.keys(club.season))delete club.season[name];
      Object.assign(club.season,priorSeason);
    }
    return {saved,completed:saved&&completed};
  }
  return store;
}
if(typeof module!=='undefined')module.exports=openClubStore;
