'use strict';
// Append only: 7 + index is a saved free-practice mode. No coach/friendly state.
const IceDrills=(()=>{
  const first=7, list=[];
  const held=owner=>({owner,anchor:[1,31].includes(owner)?'mitt':'blade'});
  function frame(kind,players,owner,direction=1){
    const puck=Array.isArray(owner)?{owner:null,x:owner[0],y:owner[1]}:held(owner);
    return {kind,players,puck,direction};
  }
  function setup(owner,four,nine,eight,five){
    return frame('ready',{1:[94,140],31:[706,140],4:four,9:nine,8:eight,5:five},owner);
  }
  // One row is one answer. A deflection may travel freely, never to a new owner.
  function add(group,title,initial,...rows){
    let at=initial;
    const steps=rows.map(([task,kind,owner,changes={},bounce])=>{
      at=frame(kind,{...at.players,...changes},owner);
      const frames=[at];
      if(bounce){at=frame('rebound',at.players,bounce);frames.push(at)}
      return {task,frames};
    });
    list.push({group,title,initial,steps});
  }
  const draw=setup([400,140],[276,85],[364,140],[436,140],[521,210]);
  const own=setup(4,[199,200],[338,82],[307,169],[486,112]);
  const middle=setup(9,[318,202],[375,88],[295,117],[535,188]);
  const attack=setup(9,[447,206],[520,88],[376,131],[587,190]);
  const danger=setup(8,[206,146],[381,87],[327,151],[335,224]);
  const wing=setup(8,[246,157],[404,75],[347,201],[497,164]);
  const pass=['Отдай первый пас','outlet',9];
  const enter=['Войди в зону','carry',9,{9:[508,87],4:[421,205],5:[562,182],8:[369,145]}];
  const shoot=['Бросай по воротам','goal',[754,170],{31:[706,117]}];
  const stop=['Блокируй бросок','block',[244,149],{4:[208,146]},[263,209]];
  const collect=['Подбери шайбу','pickup',4,{4:[227,206]}];
  const catchShot=['Поймай шайбу','save',1,{1:[94,163]}];
  const outlet=['Отдай защитнику','outlet',4,{4:[245,211]}];
  add('Начало игры','Вбрасывание',draw,['Выиграй точку','draw',4,{9:[371,140],8:[452,140]}]);
  add('Начало игры','Розыгрыш',own,pass,enter,['Верни пас партнёру','pass',4,{4:[521,218]}]);
  add('Начало игры','Выход из зоны',own,['Уйди от прессинга','carry',4,{4:[260,230],8:[278,156]}],pass);
  add('Начало игры','Вход в зону',middle,enter,['Отдай поперечный пас','pass',4,{4:[515,210]}]);
  add('Атака','Позиционная атака',middle,enter,['Пас на синюю','pass',4],['Откройся под пас','carry',4,{9:[575,98],4:[474,216]}],['Верни шайбу','pass',9],shoot);
  add('Атака','Контратака',own,pass,enter,shoot);
  add('Атака','Атака по флангу',middle,['Ускорься вдоль борта','carry',9,{9:[539,59],4:[438,185]}],['Пас в центр','pass',4,{4:[507,156],5:[555,221]}],shoot);
  add('Атака','Объезд ворот',attack,['Уйди к лицевой','carry',9,{9:[749,62]}],
    ['Заведи шайбу за ворота','carry',9,{9:[823,136]}],['Выкатись к штанге','carry',9,{9:[750,230],5:[508,128]}],
    ['Отдай пас на пятак','pass',4,{4:[586,189]}],shoot);
  add('Атака','Один на один',middle,enter,['Покажи замах','carry',9,{9:[552,128],31:[678,104]}],['Обойди вратаря','carry',9,{9:[580,202],5:[458,175]}],shoot);
  add('Атака','Добивание',attack,['Брось низом','block',[679,153],{31:[706,153]},[572,214]],
    ['Подбери отскок','pickup',4,{4:[536,211],5:[438,118]}],shoot);
  add('Атака','Сейв соперника',attack,['Бросай по воротам','save',31],['Начни прессинг','pass',5,{5:[494,205],4:[422,202],9:[550,127]}]);
  add('Атака','Потеря шайбы',setup(5,[315,210],[504,97],[386,90],[490,199]),
    ['Вернись в оборону','carry',5,{5:[387,210],4:[274,194],9:[460,122]}],['Перехвати передачу','intercept',9,{9:[339,131]}]);
  add('Борьба','Прессинг',wing,['Сократи дистанцию','carry',8,{4:[252,211],8:[360,214]}],
    ['Перекрой выход','carry',8,{4:[267,218],8:[339,218],9:[403,138]}],['Выбей шайбу','block',[303,221],{},[257,161]]);
  add('Борьба','Перехват паса',wing,['Прочитай передачу','carry',8,{4:[324,136],8:[354,211],5:[400,70]}],
    ['Перехвати пас','intercept',4,{4:[346,143]}],['Отдай пас','pass',9,{9:[485,91],5:[350,65]}]);
  add('Борьба','Отбор клюшкой',wing,['Догони нападающего','carry',8,{4:[260,202],8:[335,205]}],
    ['Сблизься','carry',8,{4:[251,202],8:[323,202]}],['Выбей шайбу','block',[287,205],{},[336,143]],
    ['Подбери шайбу','pickup',4,{4:[300,140]}]);
  add('Борьба','У борта',wing,['Догони','carry',8,{4:[248,205],8:[326,217]}],
    ['Прижми к борту','carry',8,{4:[248,228],8:[320,228]}],['Выбей вдоль борта','block',[284,231],{},[206,231]],
    ['Забери шайбу','pickup',4,{4:[170,228]}],pass);
  add('Борьба','Борьба за отскок',setup([316,213],[210,179],[409,91],[417,191],[537,161]),
    ['Опереди соперника','pickup',4,{4:[280,210],8:[386,210]}],['Укрой шайбу','carry',4,{4:[268,148]}],pass);
  add('Защита ворот','Два в одного',danger,['Перекрой пас','carry',8,{4:[224,173],8:[313,144],5:[284,224]}],stop,collect,pass);
  add('Защита ворот','Блокировка',danger,stop,collect,pass);
  add('Защита ворот','Прорыв соперника',setup(8,[357,220],[487,90],[318,136],[463,177]),
    ['Возвращайся к воротам','carry',8,{4:[276,215],8:[255,128]}],catchShot,outlet);
  add('Защита ворот','Вратарь',setup([165,153],[283,219],[394,100],[304,143],[421,202]),catchShot,outlet);

  add('Начало игры','Передача',middle,['Отдай пас партнёру','pass',4,{4:[451,207]}]);
  add('Начало игры','Бросок',attack,shoot);
  add('Начало игры','Подбор',setup([263,209],[208,146],[381,87],[327,151],[335,224]),collect);
  add('Начало игры','Точку взяли волки',setup(8,[276,85],[364,140],[436,140],[521,210]),
    ['Иди в прессинг','carry',8,{9:[361,157],8:[433,157]}],['Выбей шайбу','block',[397,160],{},[385,214]]);
  add('Защита ворот','Решающий бросок',setup([165,153],[283,219],[394,100],[304,143],[421,202]),catchShot);

  const decisiveShot=list.at(-1);

  function open(mode,index){
    const spec=list[mode-first];
    const decisive=spec===decisiveShot;
    const initial=index?spec.steps[index-1].frames.at(-1):spec.initial;
    const rink=coachIce(initial,()=>{});
    function prompt(i){
      const task=spec.steps[i].task;
      $('status').textContent=decisive?'Сейв без подсказок и ошибок':task;
      $('railLabel').textContent=spec.title;
      $('count').textContent=`Шаг ${i+1} из ${spec.steps.length}`;
      $('explain').textContent=decisive?'Самостоятельно — сейв. С подсказкой или ошибкой — гол волков.':spec.steps[i+1]?'Затем: '+spec.steps[i+1].task:'Последнее действие';
      $('progress').innerHTML=spec.steps.map((_,j)=>`<i class="${j<i?'hit':j===i?'current':''}"></i>`).join('');
    }
    function progress(i,fraction){rink.prepare(spec.steps[i].frames[0],fraction)}
    function play(i,done){
      const conceded=decisive&&misses.has(i);
      const frames=conceded?[frame('goal',{...initial.players,1:[94,111]},[46,170],-1)]:spec.steps[i].frames;
      const read=queue[i][3]?.kind===4||$('question').querySelector('.gapMark.solved');
      rink.play(frames,()=>{
        const label={goal:conceded?'ГОЛ ВОЛКОВ!':'ГОЛ!',save:frames.at(-1).puck.owner===1?'СЕЙВ!':'СЕЙВ СОПЕРНИКА',rebound:'ШАЙБА СВОБОДНА',
          draw:'НАША ШАЙБА',pickup:'ПОДБОР!',intercept:'ПЕРЕХВАТ!',outlet:'ПАС!',pass:'ПАС!'}[frames.at(-1).kind];
        $('banner').textContent=label||'';
        move(read?950:label?530:260,()=>{$('banner').textContent='';done()});
      });
    }
    const result=()=>decisive?(misses.has(0)?'Гол волков':'Сейв!'):spec.title+' · готово!';
    return {prompt,progress,play,result,cancel:rink.cancel};
  }
  return {first,list,open};
})();

if(typeof module!=='undefined')module.exports=IceDrills;

function mountDrillBoard(){
  const board=document.createElement('dialog');
  board.id='drillBoard';board.setAttribute('aria-labelledby','drillHeading');
  board.innerHTML=`<form method="dialog"><button>← На лёд</button><h2 id="drillHeading">Эпизоды</h2></form>
    <p>Один ответ — одно действие. Цифра справа — сколько шагов.</p><a id="hokTicket" href="?play&debug&hok"><svg viewBox="0 0 100 44" aria-hidden="true"><rect x="2" y="2" width="96" height="40" rx="14" fill="#dbf5ff"/><path d="M50 2v40M10 14v16M90 14v16" stroke="#c34959" stroke-width="2"/><g fill="#c54247"><circle cx="27" cy="13" r="5"/><circle cx="27" cy="31" r="5"/><circle cx="42" cy="22" r="5"/></g><g fill="#1663aa"><circle cx="73" cy="13" r="5"/><circle cx="73" cy="31" r="5"/><circle cx="58" cy="22" r="5"/></g></svg>Пробный матч 5 на 5 · 3 × 20 →</a><div class="drillSheet"></div>`;
  document.body.append(board);
  const entry=document.createElement('button');
  entry.id='drillEntry';entry.innerHTML='<svg viewBox="0 0 40 26" width="30" aria-hidden="true"><rect x="1" y="1" width="38" height="24" rx="7" stroke="currentColor" fill="none"/><path d="M20 1v24M8 18L30 8l-3 6m3-6-7-2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="18" r="3" fill="currentColor"/></svg> Эпизоды';
  $('modes').append(entry);
  entry.onclick=()=>{
    const sheet=board.querySelector('.drillSheet');sheet.replaceChildren();
    const matches=clubStore.matches();
    const zones=new Map();
    IceDrills.list.forEach(({group:name,title,steps,initial},i)=>{
      let zone=zones.get(name);
      if(!zone){
        zone=document.createElement('div');zones.set(name,zone);
        const h=document.createElement('h3');h.textContent=name;zone.append(h);sheet.append(zone);
      }
      const id=IceDrills.first+i,key=id+':'+topic;
      const point=f=>f.puck.owner?f.players[f.puck.owner]:[f.puck.x,f.puck.y];
      const path=[initial,...steps.flatMap(s=>s.frames)].map(f=>point(f).join(',')).join(' ');
      const count=matches[key]?`${matches[key].current+1}/${steps.length}`:(records[key]?'✓ ':'')+steps.length;
      const button=document.createElement('button');
      button.innerHTML=`<svg viewBox="-100 0 1000 280" aria-hidden="true"><rect x="-95" y="5" width="990" height="270" rx="95" fill="#ecfbff"/><path d="M400 0v280 M70 96v88 M730 96v88" stroke="#cc5e64" stroke-width="14"/><polyline points="${path}" stroke="#1264ac" stroke-width="22" fill="none"/><circle cx="${point(initial)[0]}" cy="${point(initial)[1]}" r="35" fill="#112640"/></svg>
        <span>${title}</span><small>${count}</small>`;
      button.onclick=()=>{board.close();start(id)};zone.append(button);
    });
    board.showModal();board.scrollTop=0;
  };
}
