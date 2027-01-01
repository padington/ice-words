'use strict';
// Кубок полярной ночи. The ordered log is the only source of standings;
// a parallel game is a fixed part of its round, never a separate write.
(() => {
  const periodLength=20;
  const pairs = [[[0,1],[2,3]], [[0,2],[3,1]], [[0,3],[1,2]]];
  const parallel = [[2,1],[1,2],[3,1]];
  const points = g => g.x > g.y ? (g.shots ? 2 : 3) : (g.shots ? 1 : 0);
  function table(s) {
    const list = [0,1,2,3].map(id => ({id,n:0,f:0,a:0,p:0}));
    for (const g of s.rounds.flat()) {
      const a=list[g.a], b=list[g.b];
      a.n++; b.n++; a.f+=g.x; a.a+=g.y; b.f+=g.y; b.a+=g.x;
      a.p+=points(g); b.p+=3-points(g);
    }
    return list.sort((a,b) => b.p-a.p || (b.f-b.a)-(a.f-a.a) || b.f-a.f || a.id-b.id);
  }
  function next(s) {
    if (s.rounds.length < 3) return pairs[s.rounds.length][0];
    const ids=table(s).slice(0,2).map(t=>t.id);
    return ids[1]===0 ? ids.reverse() : ids;
  }
  function finish(s,[x,y],shots=false) {
    if (s.final || x===y) return s;
    const [a,b]=next(s), game={a,b,x,y,shots}, r=s.rounds.length;
    if (r===3) return {...s,m:null,final:game};
    const [u,v]=pairs[r][1], [p,q]=parallel[r];
    const other={a:u,b:v,x:p,y:q,shots:false};
    return {...s,m:null,rounds:[...s.rounds,[game,other]]};
  }
  function periodEnd(s,faults,{home,away}) {
    const past=[...s.m.past,faults];
    if (past.length===3 && home!==away) return finish(s,[home,away]);
    const m={past,done:0,faults:[]};
    if (past.length===3) m.duel={n:0,x:0,y:0,level:home};
    return {...s,m};
  }
  // Only the current fixture can commit. The third whistle and both results
  // share one revision, even if the page closes during the goal animation.
  function checkpoint(s,m) {
    if (s.final || s.m?.duel || m.fixture!==s.rounds.length || next(s)[0]) return s;
    const {period,done,score:{home,away}}=m.state;
    if (period===3 && done===m.length) {
      if (home!==away) return finish(s,[home,away]);
      m={...m,duel:{n:0,x:0,y:0,level:home}};
    }
    return {...s,m};
  }
  function shot(s,ok) {
    const d=s.m?.duel;
    if (!d) return s;
    const n=d.n+1, attack=n%2===1;
    const x=d.x+Number(attack&&ok), y=d.y+Number(!attack&&!ok);
    if (!attack && Math.abs(x-y)>Math.max(0,3-n/2)) {
      return finish(s,[d.level+Number(x>y),d.level+Number(x<y)],true);
    }
    return {...s,m:{...s.m,duel:{...d,n,x,y,ok}}};
  }
  function valid(s,size,rules) {
    if (!Array.isArray(s?.rounds) || s.rounds.length>3) return false;
    let check={rounds:[]};
    for (const round of [...s.rounds,...(s.final ? [[s.final]] : [])]) {
      const g=round?.[0];
      if (!g || check.final || ![g.x,g.y].every(x=>Number.isInteger(x)&&x>=0&&x<=60) ||
          g.x===g.y || (g.shots && Math.abs(g.x-g.y)!==1)) return false;
      check=finish(check,[g.x,g.y],!!g.shots);
    }
    if (JSON.stringify(check.rounds)!==JSON.stringify(s.rounds) ||
        JSON.stringify(check.final)!==JSON.stringify(s.final)) return false;
    const ids=s.deck?.ids;
    if (s.deck && (!Array.isArray(ids) || ![15,60].includes(ids.length) ||
        new Set(ids).size!==ids.length || !ids.every(i=>Number.isInteger(i)&&i>=0&&i<size))) return false;
    if (!s.m) return true;
    const {past,done,duel}=s.m;
    if (s.final || next(s)[0]!==0 || !s.deck) return false;
    if (s.m.state) {
      const {length,fixture,state}=s.m;
      if (fixture!==s.rounds.length || length!==ids.length/3 || !rules.validMatch(s.m,ids)) return false;
      if (state.period!==3 || state.done!==length) return !duel;
      return state.score.home===state.score.away && validDuel(duel,state.score.home);
    }
    if (!Array.isArray(past) || ids.length!==15 || done>=5 ||
        !rules.validCup({...s.m,ids:s.deck.ids,past:past.slice(0,2)},size)) return false;
    if (!duel) return past.length<=2;
    if (past.length!==3 || !rules.validCup({ids:s.deck.ids,done:0,faults:[],past:past.slice(2)},size)) return false;
    const {home,away}=rules.friendlyPrior(past);
    return home===away && validDuel(duel,home);
  }
  function validDuel(duel,home) {
    return home===duel?.level && [duel.n,duel.x,duel.y].every(i=>Number.isSafeInteger(i)&&i>=0)
      && duel.x<=Math.ceil(duel.n/2) && duel.y<=Math.floor(duel.n/2);
  }
  // Reset standings, not vocabulary. A new tournament continues the
  // unspent deck, even when the final was played by two other teams.
  function newSeason(previous){
    return previous.deck?{rounds:[],deck:previous.deck}:{rounds:[]};
  }
  if (typeof module!=='undefined') {
    module.exports={table,next,finish,periodEnd,checkpoint,shot,valid,newSeason};
    return;
  }
  if (window.courseRun) return;
  const key='iceWords.league.v1', pool=friendlyPool(topics);
  let s,back,dialog,revision,warning='',active=false,conflict=false;
  const css=`
#league{box-sizing:border-box;width:min(1180px,98vw);max-width:98vw;max-height:96vh;max-height:96dvh;padding:14px;border:1px solid #365368;border-radius:18px;background:#081729 radial-gradient(ellipse at 25% 0,#184968,transparent 70%);color:#edf8ff;font:16px/1.35 system-ui,sans-serif;overscroll-behavior:contain}
#league::backdrop{background:#071424ed}
#league *{box-sizing:border-box}
#league .heading,#league .row,#league .teams,#league .pair{display:flex;align-items:center;justify-content:space-between;gap:8px}
#league .heading{margin-bottom:12px;flex-wrap:wrap}
#league h1,#league h2,#league p{margin:0}
#league h1{font-size:clamp(19px,3vw,29px);font-style:italic}
#league strong{color:#ffdc74;font-size:16px;letter-spacing:normal}
#league .sheet b,#league .sheet span{color:inherit;font-size:inherit}
#league .tag{font-weight:800;text-transform:uppercase;letter-spacing:1px;font-size:13px;color:#84efe0}
#league .layout{display:grid;grid-template-columns:1.2fr 1fr;gap:14px;align-items:start}
#league .stage,#league .sheet{border-radius:20px;padding:15px;min-width:0}
#league .stage{text-align:center;background:linear-gradient(145deg,#163754,#0b213b);border:1px solid #49738b}
#league .sheet{background:#eff8fa;color:#12304a}
#league button{background:#234562;color:inherit;font:inherit;font-weight:700;min-height:44px;border:1px solid #52758b;border-radius:12px;padding:8px;cursor:pointer;touch-action:manipulation}
#league button.go{background:#ffda68;color:#14263a;box-shadow:0 4px #ce8934;width:100%;font-size:19px;margin:10px 0}
#league .teams{margin:12px 0;font-size:clamp(14px,1.7vw,20px);font-weight:850;line-height:1.1}
#league .teams>div{flex:1}
#league .teams svg{display:block;margin:0 auto 5px;width:68px}
#league .ice,#league .cup{animation:leagueReveal .32s ease-out}
@keyframes leagueReveal{from{clip-path:inset(0 48%);transform:scale(.85)}to{clip-path:inset(0);transform:none}}
#league .score{font:bold clamp(27px,4vw,46px) monospace;background:#061729;padding:7px 12px;border:1px solid #365368;box-shadow:inset 0 4px 8px #0005;border-radius:10px;color:#ffdc74;white-space:nowrap}
#league .ice{display:block;width:100%;margin:10px auto 14px;filter:drop-shadow(0 5px #5886a0)}
@media(prefers-reduced-motion:reduce){#league *{animation:none!important}
}
#league .goal{font-weight:650;font-size:18px}
#league .coach{background:#081e35;border-radius:14px;padding:12px;margin:10px 0 4px}
#league .coach p{margin-top:5px}
#league .choices{display:flex;gap:7px;margin:12px 0}
#league .choices button{flex:1;min-width:0;overflow-wrap:anywhere;background:#effaff;color:#113450;font-size:19px}
#league h2{font-size:20px}
#league .rank{background:#123855;color:white;border-radius:16px;padding:6px 11px;font-size:14px;font-weight:800}
#league table{font-size:14px;border-spacing:0;width:100%;text-align:center;font-variant-numeric:tabular-nums;margin:9px 0}
#league th{font-size:12px;color:#46637b}
#league td{padding:4px}
#league td:nth-child(2){text-align:left;font-weight:700}
#league td:last-child{font-weight:900;font-size:17px}
#league .badge{width:29px;vertical-align:middle;margin-right:4px}
#league .ours{background:#ffdedc;color:#972331}
#league .top td:first-child{background:#a0f0dc;color:#0a4741;font-weight:900}
#league tbody tr:nth-child(2) td{border-bottom:2px dashed #639199}
#league details{font-size:13px;color:#375b70;margin-bottom:12px}
#league summary{cursor:pointer;padding:7px 0;font-weight:700}
#league .fixture{display:grid;grid-template-columns:61px 1fr;gap:8px;align-items:center;border-top:1px solid #c8dce5;padding:7px;font-size:14px}
#league .fixture.now{background:#fff1bc;border:2px solid #dbac39;border-radius:10px}
#league .fixture>b{font-size:13px;text-align:center}
#league .pair+.pair{color:#47657b;font-size:13px}
#league .pair b{white-space:nowrap}
#league .fixtures h2{margin-bottom:7px}
#league .final{font-size:27px;font-weight:900;color:#ffda68}
#league .cup{width:105px;display:block;margin:8px auto}
#league .muted{font-size:13px;color:#416278}

@media(max-width:920px){#league{padding:10px}
#league .layout{gap:10px;grid-template-columns:1.07fr 1fr}
#league .stage,#league .sheet{padding:11px}
#league .fixture,#league td{font-size:13px}
#league .fixture{grid-template-columns:47px 1fr;padding:6px 3px}
#league .badge{width:23px}
#league .teams svg{width:59px}
#league .choices button{padding:7px}
#league .goal{font-size:16px}
}

@media(max-width:730px){#league .layout{display:block}
#league .sheet{margin-top:12px}
#league .heading{display:block}
#league .heading small{display:block;margin-top:5px}
#league .teams{font-size:15px}
#league .choices button{font-size:16px}
#league td{padding:4px 2px}
#league .row{flex-wrap:wrap}
#league .tag{font-size:11px}
}


@media(max-width:470px){#league{padding:6px}#league .teams{font-size:13px}#league .teams svg{width:45px}#league .score{font-size:21px;padding:7px 3px}#league .badge{display:none}}
`;
  const clubs=['Локомотив','Полярные волки','Красные лисы','Северные тигры'],short=['Локо','Волки','Лисы','Тигры'];
  const colors=['#c72240','#2451a5','#b8440b','#00695e'];
  const marks=[`<path d="M8 29h19l5-11h12L33 44H21l4-9H14zM13 21h14l-2 5H10z"/>`,`<path d="M11 12l13 9 8-4 8 4 13-9-4 25-17 17-17-17z"/><path fill="#2451a5" d="M17 25l12 7-3 4zM47 25l-12 7 3 4zM27 42h10l-5 6z"/>`,`<path d="M9 11l17 16h12l17-16-7 22 5 4-21 15-21-15 5-4z"/><path fill="#b8440b" d="M17 31l15 6 15-6-15 17z"/>`,`<circle cx="17" cy="21" r="7"/><circle cx="47" cy="21" r="7"/><path d="M14 24l18-7 18 7-2 18-16 10-16-10z"/><path fill="#00695e" d="M26 18h12l-6 13zM12 27l15 6-13 1zM52 27l-15 6 13 1zM24 38h16l-8 8z"/>`];
  function crest(i,cls=''){return `<svg class="${cls}" aria-hidden="true" viewBox="0 0 64 64" fill="white"><path stroke="white" stroke-width="2" fill="${colors[i]}" d="M3 9L32 2l29 7v22Q60 51 32 62 4 51 3 31Z"/>${marks[i]}</svg>`}
  function skater(i,x,y,d,num){return `<g transform="translate(${x} ${y})"><ellipse cy="17" rx="21" ry="5" fill="#407994" opacity=".25"/><g transform="scale(${d} 1)"><path d="M-8 6l-6 10h9M6 5l6 11h8M8 -6l21 23h11" fill="none" stroke="#15283b" stroke-width="4" stroke-linecap="round"/><path d="M-20 2l7-19h23L21-1l-6 4-5-6v14h-21V-3l-3 9z" fill="${colors[i]}" stroke="#132b46" stroke-width="2"/><path d="M-11 7h21" stroke="white" stroke-width="3" stroke-dasharray="${['22','4 2','9 3','2 2'][i]}"/><circle cy="-22" r="10" fill="#ffcc98"/><path d="M-12-19q0-19 16-14 8 2 9 13z" fill="${colors[i]}" stroke="#14283d" stroke-width="2"/><circle cx="6" cy="-18" r="1.7"/></g><text text-anchor="middle" y="3" fill="white" font-size="12" font-weight="900">${num}</text></g>`}
  function rink(a,b,def=false){
   const dy=[0,0,14,-12][b];
   return `<svg class="ice" viewBox="0 0 540 155" role="img" aria-label="${def?'Защита слева':'Атака направо'}"><defs><linearGradient id="leagueIce" x2="0" y2="1"><stop stop-color="#afe1f1"/><stop offset="1" stop-color="#f6feff"/></linearGradient></defs><rect x="4" y="5" width="532" height="146" rx="56" fill="url(#leagueIce)" stroke="#fff" stroke-width="7"/><g stroke-width="3" fill="none" opacity=".48"><path d="M270 7v140" stroke="#f44755"/><path d="M174 8v140M366 8v140" stroke="#438dcb"/><circle cx="270" cy="78" r="44" stroke="#438dcb"/><g stroke="#f44755">${[100,440].map(x=>[46,110].map(y=>`<circle cx="${x}" cy="${y}" r="24"/>`).join('')).join('')}</g></g><path d="M39 53H17v52h22zM501 53h22v52h-22z" stroke="#d53b48" stroke-width="5" fill="#fff"/><path d="${def?'M185 90 Q110 145 57 91':'M224 115 Q337 53 492 75'}" fill="none" stroke="#244666" stroke-width="3" stroke-dasharray="6 6"/>${skater(a,55,81,1,1)+skater(a,132,55,1,7)+skater(a,189,96,1,9)+skater(b,490,80,-1,1)+skater(b,389,55+dy,-1,8)+skater(b,335,104-dy,-1,5)}<ellipse fill="#091928" cx="${def?300:227}" cy="${def?121-dy:115}" rx="8" ry="5"/></svg>`;
  }
  const trophy=`<svg class="cup" viewBox="0 0 100 96" fill="#ffdc74"><path d="M28 15H7Q9 51 41 49M72 15h21Q91 51 59 49" stroke="#e6a53b" stroke-width="7" fill="none"/><path d="M22 5h56Q76 52 55 58v14h15v10H30V72h15V58Q24 52 22 5"/><path d="M50 14l4 10 11 1-9 7 3 11-9-6-9 6 3-11-9-7 11-1z" fill="#b67725"/><rect x="21" y="82" width="58" height="10" rx="3" fill="#b67725"/></svg>`;
  const line=g=>`${g.x}:${g.y}${g.shots?' Б':''}`;
  const team=i=>`<div>${crest(i)}${clubs[i]}</div>`;
  const teams=(a,b,v)=>`<div class="teams">${team(a)}<div class="score">${v}</div>${team(b)}</div>`;
  function calendar(list,rank,r){
   const pair=([a,b],g)=>`<div class="pair"><span>${short[a]} — ${short[b]}</span><b>${g?line(g):'—'}</b></div>`;
   return `<div class="row"><h2>Группа</h2><div class="rank">Локо · ${r?rank+'-е место':'на старте'}</div></div>
   <table><thead><tr><th>№</th><th>Клуб</th><th>Игры</th><th>Шайбы</th><th>Очки</th></tr></thead><tbody>${list.map((t,i)=>`<tr class="${!t.id?'ours ':''}${r>0&&i<2?'top':''}"><td>${i+1}</td><td>${crest(t.id,'badge')}${clubs[t.id]}</td><td>${t.n}</td><td>${t.f}:${t.a}</td><td>${t.p}</td></tr>`).join('')}</tbody></table>
   <p class="muted">${r===3?'Финалисты: '+list.slice(0,2).map(t=>short[t.id]).join(' и '):'Выше линии — два места в финале.'} Победа +3, поражение +0.</p>
   <details><summary>Буллиты и равенство очков</summary>Б — по буллитам: победителю 2 очка, второму 1. В счёте одна решающая шайба. При равенстве очков сравниваем разницу шайб, затем забитые. Жребий до старта: Локо → Волки → Лисы → Тигры. Очки не тратятся в магазине.</details>
   <div class="fixtures"><h2>Календарь</h2>${pairs.map((games,i)=>`<div class="fixture ${i===r?'now':''}"><b>Тур ${i+1}</b><div>${games.map((p,j)=>pair(p,s.rounds[i]?.[j])).join('')}</div></div>`).join('')}
   <div class="fixture ${r===3&&!s.final?'now':''}"><b>Финал</b><div>${r===3?pair(next(s),s.final):'1-е место — 2-е место'}<div class="muted">Плей-офф · одна игра за кубок</div></div></div>`;
  }
  function objective(r,rank){
   if(!r)return 'Сыграй три тура. Попади в двойку лучших, чтобы побороться за кубок.';
   if(r===3)return rank>2?'Локо на '+rank+'-м месте. Узнай, кто возьмёт кубок!':'Мы в финале! Одна победа до кубка. Очки группы уже не важны.';
   if(r===1)return rank<=2?'Мы в двойке! Победи, чтобы удержаться над чертой.':'Догони лидеров. Победа в основное время даст три очка!';
   const qualifies=score=>table(finish(s,score)).slice(0,2).some(t=>!t.id);
   return qualifies([0,3*periodLength])?'Мы уже в финале! Сыграй за лучшее место в группе.':qualifies([1,0])?'Выиграй в основное время — и мы в финале!':qualifies([3,0])?'Бей точно! Победа 3:0 выводит Локо в финал.':'Последний тур! Борись за место повыше — важна каждая шайба.';
  }
  function save(state) {
    if (conflict) return;
    try {
      if (localStorage.getItem(key)!==revision) {
        conflict=true;
        warning='Кубок изменился в другой вкладке. Обнови страницу перед игрой.';
        return;
      }
      const data=JSON.stringify(state);
      localStorage.setItem(key,data);
      revision=data;
      warning='';
    } catch { warning='Кубок не сохранён. Не закрывай страницу.'; }
    s=state;
    if (cup) $('cupSave').textContent=warning;
  }
  function deal(ids) {
    return ids.map(taskId=>{
      const [prompt,answer,hint]=pool[taskId];
      return [prompt,answer,hint,{kind:0,taskId}];
    });
  }
  function validMatch(m,ids) {
    return validHokMatch(m,hokFlow(m.length),m.length,deal(ids));
  }
  function playFullTeam(opponent,leave) {
    const {length}=s.m, flow=hokFlow(length);
    const main=document.querySelector('main'), help=$('help');
    const rival=$('cupScore').parentNode.lastChild;
    const defaults={name:rival.nodeValue,help:help.textContent,label:help.getAttribute('aria-label'),
      stars:$('cupStars').textContent,kit:rivalKit};
    function exit(){
      if(!active)return;
      cup?.close();
      main.classList.remove('inCup','hokPilot');$('cupBar').hidden=true;
      $('cupExit').onclick=null;
      rival.nodeValue=defaults.name;rivalKit=defaults.kit;
      help.textContent=defaults.help;help.setAttribute('aria-label',defaults.label);
      $('cupStars').textContent=defaults.stars;
      leave();
    }
    function pause(){
      if(!busy)saveMatch();
      exit();
    }
    main.classList.add('inCup','hokPilot');
    $('cupBar').hidden=false;$('cupReplay').hidden=true;
    $('cupExit').onclick=pause;
    $('cupStars').textContent='5 на 5';$('cupSave').textContent=warning;
    rival.nodeValue=' '+opponent.name;
    help.textContent='Подсказка';help.setAttribute('aria-label','Подсказка — ответ не будет самостоятельным');
    const game=s.m.state.done===length?nextHokPeriod(s.m,flow):s.m;
    playHokPeriod({game,flow,length,cards:deal(s.deck.ids),opponent,onBreak:exit,onPause:pause,
      checkpoint(m){
        if(!active)return false;
        const updated=checkpoint(s,m);
        if(updated!==s){
          save(updated);
          if(!conflict)return true;
        }
        queueMicrotask(exit);
        return false;
      }
    });
  }
  function play() {
    if (active || s.final || next(s)[0] || s.m?.duel) return;
    dialog.close();
    if (!s.m) {
      const practiced=new Map((Array.isArray(club.practicedWords)?club.practicedWords:[]).map((word,i)=>[word,i]));
      const priority=pool.map((_,i)=>i).filter(i=>practiced.has(pool[i][1]))
        .sort((a,b)=>practiced.get(pool[a][1])-practiced.get(pool[b][1]));
      priority.push(...shuffle(pool.flatMap(([,word],i)=>word.length<=4?[i]:[])));
      const deck=friendlyDraw(pool.length,s.deck,shuffle,priority,3*periodLength);
      const seed=crypto.getRandomValues(new Uint32Array(1))[0]||1;
      const state=hokFlow(periodLength).open(1,undefined,seed);
      save({...s,deck,m:{fixture:s.rounds.length,length:periodLength,seed,state,
        answers:[],draft:freshHokDraft(),losses:0}});
    }
    if (conflict) return render();
    const saved=s.m, id=next(s)[1];
    const opponent={name:clubs[id],kit:Collection.items.kits[[0,1,4,2][id]]};
    const exitLabel=$('cupExit').textContent;
    $('cupExit').textContent='← К календарю';
    active=true;
    function leave() {
      if (!active) return;
      active=false;
      cup?.close();
      resetArena(0,true);
      Activities.clear();
      $('cupExit').textContent=exitLabel;
      render();
    }
    if(saved.state)return playFullTeam({...opponent,short:short[id],genitive:['','волков','лис','тигров'][id]},leave);
    // Finish previously started three-attack/two-save fixtures without migration.
    const offset=saved.past.length*5, cards=deal(s.deck.ids.slice(offset,offset+5));
    playCupPeriod({cards,saved,opponent,period:saved.past.length+1,prior:friendlyPrior(saved.past),
      exit:leave,onBreak:leave,
      checkpoint(snapshot,score) {
        if (!active || s.m!==saved || snapshot.done<saved.done) return;
        if (snapshot.done===5) save(periodEnd(s,snapshot.faults,score));
        else {
          Object.assign(saved,snapshot);
          save(s);
        }
        // Let the rink finish this synchronous input before cancelling its timers.
        if (conflict) queueMicrotask(leave);
      }
    });
  }
  const button=(action,label)=>`<button class="go" data-action="${action}">${label}</button>`;
  function shootout(d,b) {
    const defense=d.n%2===1;
    const cards=s.deck.ids.map(i=>pool[i]);
    const [prompt,answer]=cards[d.n%cards.length];
    const other=[...new Set(cards.map(c=>c[1]).filter(w=>w!==answer))];
    const options=[other[d.n%other.length],other[(d.n+1)%other.length]];
    options.splice((s.deck.ids[d.n%cards.length]+d.n)%3,0,answer);
    const last=!d.n?'После трёх периодов — ничья':defense?(d.ok?'Гол Локо!':'Мимо!'):(d.ok?'Сейв!':'Соперник забил');
    return `<div class="tag">Буллиты · пара ${1+Math.floor(d.n/2)} · серия ${d.x}:${d.y}</div>
      ${teams(0,b,`${d.level}:${d.level}`)}${rink(0,b,defense)}<strong>${last}</strong>
      <div class="coach">${defense?'Ответный сейв':'Буллит Локо'}<h2>${prompt}</h2>
      <div class="choices">${options.map(w=>`<button data-word="${w}">${w}</button>`).join('')}</div>
      Выбери перевод. Три пары бросков, при равенстве — до перевеса.</div>`;
  }
  function stage(r,rank) {
    const [a,b]=next(s), {m,final}=s;
    if (final) {
      const winner=final.x>final.y?a:b;
      const note=!winner?'Кубок наш!':rank<=2?'У Локо серебро!':`Локо — ${rank}-е место.`;
      return `<div class="tag">Кубок разыгран · финал</div>${teams(a,b,line(final))}${trophy}
        <div class="final">${clubs[winner]} — чемпион!</div><p>${note}</p>${button('new','Новый кубок →')}`;
    }
    if (m?.duel) return shootout(m.duel,b);
    const g=s.rounds.at(-1)?.[0];
    let label=a?'Узнать итог финала':`На лёд · Локо — ${short[b]} →`;
    let info=g?`Тур ${r} · Локо ${line(g)} ${short[g.b]} · +${points(g)} в таблицу`:`Локо в красном · 3 периода по ${periodLength} заданий`;
    let score='VS';
    if (m?.state) {
      const {period,done,score:result}=m.state, pause=done===m.length;
      score=`${result.home}:${result.away}`;
      label=pause?`Начать ${period+1}-й период →`:'Продолжить матч →';
      info=pause?`Перерыв после ${period}-го периода`:`Период ${period} · задание ${done+1} из ${m.length}`;
    } else if (m) {
      const prior=friendlyPrior(m.past), part=cupScore(m.done,new Set(m.faults));
      score=`${prior.home+part.home}:${prior.away+part.away}`;
      const period=m.past.length+1, pause=m.past.length&&!m.done&&!m.ticket;
      label=pause?`Начать ${period}-й период →`:'Продолжить матч →';
      info=pause?`Перерыв после ${period-1}-го периода`:`Период ${period} · задание ${m.done+1} из 5`;
    }
    return `<div class="tag">${r===3?'Плей-офф · финал':`Группа · тур ${r+1} из 3`}</div>
      ${teams(a,b,score)}${rink(a,b)}<div class="goal">${objective(r,rank)}</div>
      <div class="coach"><strong>${info}</strong><p>${a?'Финал без Локо':
        m&&!m.state?'Два чистых ответа из трёх — гол. Затем отбей два броска!':'5 на 5 · Продвигайся в ответе, чтобы не потерять шайбу за 5 секунд.'}</p></div>
      ${button(a?'watch':'play',label)}`;
  }
  function render() {
    if (conflict) {
      dialog.innerHTML=`<p role="alert">${warning}</p><button data-action="back">← ${returnLabel}</button>`;
      if (!dialog.open) dialog.showModal();
      return;
    }
    const list=table(s), rank=list.findIndex(t=>!t.id)+1, r=s.rounds.length;
    dialog.innerHTML=`<div class="heading"><h1 id="leagueTitle">Кубок полярной ночи</h1>
      <button data-action="back">← ${returnLabel}</button></div><strong role="status">${warning}</strong>
      <div class="layout"><div class="stage" aria-live="polite">${stage(r,rank)}</div>
      <div class="sheet">${calendar(list,rank,r)}</div></div>`;
    if (!dialog.open) dialog.showModal();
    else dialog.querySelector('button').focus({preventScroll:true});
    dialog.scrollTop=0;
  }
  function close() {
    dialog.close();
    back();
  }
  function click(e) {
    const el=e.target.closest('button');
    if (!dialog.open || !el || !dialog.contains(el)) return;
    const {action,word}=el.dataset;
    if (action==='back') return close();
    if (action==='play') return play();
    if (action==='watch' && next(s)[0] && !s.final) save(finish(s,[2,1]));
    else if (action==='new' && s.final) save(newSeason(s));
    else if (word && s.m?.duel) save(shot(s,pool[s.deck.ids[s.m.duel.n%s.deck.ids.length]][1]===word));
    else return;
    render();
  }
  // Club records advance only on the last answer, never for a preview or a draft.
  function unlocked(){
    return playedGames()>0 || club.junior?.step>0 || club.junior?.unit>0;
  }
  let returnLabel='К тренеру';
  function open(callback,fromSquare=false) {
    if (!unlocked() || active || dialog?.open) return;
    returnLabel=fromSquare?'К матчам':'К тренеру';
    back=callback;
    if (!dialog) {
      const style=document.createElement('style');
      style.textContent=css;
      document.head.append(style);
      dialog=document.createElement('dialog');
      dialog.id='league';
      dialog.setAttribute('aria-labelledby','leagueTitle');
      document.body.append(dialog);
      dialog.onclick=click;
      dialog.oncancel=e=>{e.preventDefault();close()};
      dialog.onkeydown=e=>e.stopPropagation();
      s={rounds:[]};
      try {
        revision=localStorage.getItem(key);
        const data=JSON.parse(revision);
        if (valid(data,pool.length,{validCup,friendlyPrior,validMatch})) s=data;
        else if (data) warning='Не удалось восстановить кубок.';
      } catch { warning='Не удалось прочитать сохранение кубка.'; }
    }
    render();
  }
  window.LokoLeague={open,unlocked};
})();
