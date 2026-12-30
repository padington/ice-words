// A rehearsal rink. No arena.js, storage, scoring or keyboard handlers.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  if(window.Attack?.plays?.length){
    const attacks=$('attacks');
    Attack.plays.forEach(([name],index)=>{
      const link=document.createElement('a');
      link.href='index.html#attack-demo='+index;
      link.textContent=name;
      $('attackLinks').append(link);
    });
    attacks.hidden=false;
    const revealAttacks=()=>{
      if(location.hash!=='#attacks')return;
      if($('motionView').hidden)$('motions').click();
      attacks.open=true;
      attacks.scrollIntoView();
    };
    window.addEventListener('hashchange',revealAttacks);
    revealAttacks();
  }
  const groups={
    'Полевой игрок':[
      ['touches','Толчок шайбы','Четыре шага на одной дистанции. Сравни работу крюка и свободный ход шайбы.'],
      ['letter','Ведение','Шайба скользит вперёд и замедляется. Хоккеист догоняет её перед следующим касанием.'],
      ['teamCarry','Ведение в команде','Приём шайбы, свободный лёд и уход от защитника перед пасом.'],
      ['pass','Пас и приём','Замах, шлейф за шайбой, раскат партнёров и мягкий приём.'],
      ['solo','Обводка','Буллит: смена направления и выход один на один.'],
      ['shot','Бросок','Щелчок от синей линии: замах, перенос веса, удар и реакция вратаря.']
    ],
    'Вратарь':[
      ['defend','Попытка сейва','Крупный план · вратарь садится на щитки и тянется за шайбой.'],
      ['ready','Стойка','Подшагивание по направлению броска и движение ловушки.'],
      ['save','Сейв','Бросок, рывок к шайбе, вспышка, возврат и новая стрелка.'],
      ['fifth','Пятый сейв','Подъём пойманной шайбы, пять звёзд, кубок и затемнение соперников.']
    ],
    'Соперник':[
      ['warning','Угроза','Клюшка зовёт на отбор, вокруг игрока пульсирует предупреждение.'],
      ['steal','Перехват','Два толчка к шайбе, контакт клюшек и уход с шайбой.'],
      ['recover','Возврат шайбы','Отход соперника и возврат шайбы после верной буквы.']
    ],
    'Бросок и праздник':[
      ['goal','Командный гол','Сетка, сигнал за бортом, конфетти, прыжки, салют клюшками и кубок.'],
      ['huddle','Общий прыжок','После длинной серии игроки съезжаются и дважды подпрыгивают.'],
      ['bullit','Гол в буллите','Четыре ответа от старта до ворот. Каждая буква продвигает игрока, последняя — бросок.']
    ],
    'Ошибки · выбери полевого или вратаря':[
      ['hook','Зацеп','Крюк застрял под коньком.'],['trip','Споткнулся','Мах ногой, наклон и восстановление равновесия.'],
      ['snap','Поломка','Вспышка и отлетающий крюк.'],['slip','Падение','Поскользнулся на льду и встал.'],
      ['glove','Крага','Перчатка слетает, отскакивает и возвращается.'],['helmet','Шлем','Шлем слетает и возвращается на голову.']
    ]
  };
  // The alternative kit replaces artwork only. All movements below are shared.
  function polar(base,kind) {
    const color={blue:'#006b78',red:'#b54a06',keeper:'#6e3aa8'}[kind];
    const tint=part=>base[part].replaceAll(/url\(#iw-(blue|red)\)/g,color);
    return {shirt:tint('shirt'),helmet:tint('helmet')+'<path d="M-13 -10L12 -10" stroke="#ffdc72" stroke-width="4"/>',
      stick:tint('stick'),mitt:'<path d="M19 -9Q10 -36 36 -29Q54 -18 39 -6L25 -4Z" fill="#ffdc72"/><path d="M22 -20L40 -10M24 -27L43 -16" stroke="#754921"/>'};
  }
  function setKit(kind,kit){
    visuals.setSkin(kind,kit==='alt'?polar:kit==='classic'&&kind==='keeper'?(_kit,_role,original)=>original:null);
  }
  function changeSkin(){
    const issues=[];
    for(const kind of ['blue','red','keeper']){
      setKit(kind,$('skin').value);
      const g=document.createElementNS($('ice').namespaceURI,'g');
      visuals.player(g,kind,'9');
      for(const joint of visuals.checkRig(g,kind)) issues.push(`${kind}: ${joint}`);
    }
    $('check').textContent=issues.length?`Проверь детали: ${issues.join(', ')}`:'✓ Все подвижные части на месте · 3 фигурки';
    $('check').classList.toggle('bad',!!issues.length);
  }
  let current, timers=[];
  const move=(ms,fn)=>timers.push(setTimeout(fn,visuals.motionMs(ms)));
  const place=visuals.place;
  function rehearse(){
    timers.forEach(clearTimeout);timers=[];
    visuals.reset();Rewards.reset();
    visuals.setRate(+$('speed').value);
    const [key,label,info]=current;
    const variant=solo.preview(new URLSearchParams(location.search).get('bullit'));
    solo.variant=key==='bullit'&&variant!=='A'?variant:null;
    const closeUp=key==='defend';
    const comparing=key==='touches';
    const combo=comparing&&$('touch').value==='combo';
    $('touch').hidden=!comparing;
    $('ice').setAttribute('viewBox',combo?'26 45 492 172':comparing?'30 62 380 133':closeUp?'400 44 400 140':'0 0 800 280');
    const error=groups['Ошибки · выбери полевого или вратаря'].includes(current);
    $('role').hidden=!error;
    $('title').textContent=label;
    $('info').textContent=info+(matchMedia('(prefers-reduced-motion: reduce)').matches?' Включено уменьшение движения.':'');
    $('banner').textContent='';$('figures').replaceChildren();$('layer').replaceChildren();
    $('power').hidden=!['pass','shot','goal','huddle','bullit','defend','save','fifth'].includes(key);
    const power=$('power').hidden ? .42 : +$('power').value;
    const actors={},disk=$('disk'),flight=Math.round(460-240*power);
    disk.style.transition='none';disk.style.opacity='1';
    const puck=PuckEngine.place;
    function player(id,x,y,kind='blue',number=''){
      if(!actors[id]){
        const g=document.createElementNS($('ice').namespaceURI,'g');
        if (kind===(keeper?'keeper':'blue')) g.classList.add('club-skater');
        visuals.player(g,kind,number,g.classList.contains('club-skater'));
        if(g.classList.contains('club-skater') && +$('sticks').value>=0)visuals.fitStick(g,+$('sticks').value);
        $('figures').append(g);actors[id]=g;
      }
      place(actors[id],x,y);
      return actors[id];
    }
    const keeper=['ready','save','fifth'].includes(key)||(error&&$('role').value==='keeper');
    const mode=keeper?5:['letter','solo','bullit','defend'].includes(key)?4:key==='huddle'?3:0;
    const drawMode=keeper?goalie:mode===4?solo:passes;
    const total=[3,4,5,7,4,5][mode], n=mode===3?4:2;
    const rush=makeRush(n,total),order=[2,1,0,1,2];
    const context={mode,total,actors,flight,order,power,slap:key==='shot'};
    const draw=(step,restoring=false)=>{
      $('layer').replaceChildren();
      drawMode({...context,step,n,rush,player,puck,move,layer:$('layer'),restoring});
    };
    const finish=['defend','goal','shot','huddle','bullit','fifth'].includes(key);
    const bullit=key==='bullit',teamCarry=key==='teamCarry';
    const names={short:'А · Короткое касание',long:'Б · Длинный толчок',cross:'В · Перекладывание'};
    const first=finish&&!bullit?total-1:0;
    // Leave the same 440 ms between answers except for the extended bank.
    const bankStep=bullit?solo.bankStep(total):0;
    const bankExtra=bullit?Math.max(0,solo.bankDuration(bankStep,total)+80-440):0;
    const beatAt=i=>300+i*1040+(i>=bankStep?bankExtra:0);
    const lastBeat=bullit?beatAt(total-1)+600:300;
    if(comparing){
      player('solo',90,160,'blue','9');
      visuals.compareTouches(actors.solo,$('touch').value);
      if(combo){
        $('info').textContent='Шесть шагов: два коротких касания, один длинный толчок и два перекладывания.';
        $('title').textContent='А · Короткие касания';
        move(1120,()=>{$('title').textContent='Б · Длинный толчок'});
        move(1940,()=>{$('title').textContent='В · Перекладывание'});
      }
    }else if(error){
      disk.style.opacity='0';player(keeper?'keeper':'blue-0',400,183,keeper?'keeper':'blue','1');
      move(240,()=>visuals.fall({...context,step:0,mishap:key}));
    }else if(['warning','steal','recover'].includes(key)){
      rush[0][0]=[300,170];rush.markers[0]=1;
      const mark=phase=>markForward(rush,0,0,player,phase);
      player('blue-0',300,170,'blue','7');puck(336,174);mark('guard');
      const red=actors['red-0'];
      if(key==='warning') visuals.warn(red);
      if(key==='recover'){
        puck(...mark('carry'));
        move(500,()=>{mark('guard');disk.style.transitionDuration=visuals.motionMs(240)+'ms';puck(336,174)});
      }
      if(key==='steal'){
        move(200,()=>{red.classList.add('charging');red.style.transitionDuration=visuals.motionMs(1300)+'ms';mark('contact');visuals.glide(red,640);visuals.glide(red,640,640,-1)});
        move(1500,()=>{red.classList.remove('charging');red.style.transitionDuration=disk.style.transitionDuration=visuals.motionMs(520)+'ms';puck(...mark('carry'));visuals.glide(red,520)});
      }
    }else{
      draw(keeper?0:first,true);
      if(teamCarry){
        const carrier=actors['blue-0'];
        // Stage fixed lanes so repeated viewings show the same three choices.
        place(carrier,210,200);puck(246,204);
        place(actors['red-0'],222,78);place(actors['red-1'],454,90);
        place(actors['blue-1'],430,195);
        const touch=(i,fast)=>{
          visuals.letter({...context,step:0,count:i,fraction:i/4,fast});
          $('title').textContent=names[carrier.dataset.touch]||label;
        };
        move(300,()=>touch(1,false));move(770,()=>touch(2,true));
        move(1110,()=>place(actors['red-0'],252,165));
        move(1570,()=>touch(3,true));
        move(2050,()=>{visuals.action({...context,step:1});draw(1);$('title').textContent='Пас партнёру'});
      }else if(key==='letter'||key==='ready'){
        for(let i=1;i<=5;i++) move(i*(keeper?275:400),()=>visuals.letter({...context,step:0,count:i,fraction:i/5}));
      }else{
        const act=step=>{visuals.action({...context,step});draw(step)};
        if(bullit){
          for(let i=0;i<total;i++){
            const beat=beatAt(i);
            for(let j=1;j<=3;j++)move(beat+(j-1)*200,()=>{
              $('title').textContent=(i+1)+' / '+total+' · '+names[PuckMoves.choose({mode,step:i,total})];
              visuals.letter({...context,step:i,count:j,fraction:j/4});
            });
            move(beat+600,()=>{disk.style.transitionDuration=visuals.motionMs(flight)+'ms';act(i+1)});
          }
        }else move(300,()=>act(first+1));
        if(key==='solo') for(let i=2;i<total;i++)move(300+500*(i-1),()=>act(i));
        if(keeper||finish)move(lastBeat+flight+(keeper?95:mode===4?420:155),()=>{
          if(closeUp||key==='shot')return;
          $('banner').textContent=keeper?(finish?'5 ИЗ 5!':'СЕЙВ!'):'ГОЛ!';
          if(keeper)visuals.save();else visuals.goal();
          if(finish)Rewards.victory({mode,actors,teamParty:key==='huddle'});
          move(key==='huddle'?2450:finish?1550:660,()=>{$('banner').textContent=''});
        });
      }
    }
    if(!comparing){disk.getBoundingClientRect();disk.style.transition='';disk.style.transitionDuration=visuals.motionMs(flight)+'ms'}
    move(teamCarry?3230:combo?3380:finish?lastBeat+3550:key==='letter'?3000:2600,()=>{if($('loop').checked)rehearse()});
  }
  // Preview the same paints as the game without touching the club wallet.
  function equip(){
    Equipment.apply(Object.fromEntries(Object.keys(Equipment.stock).map(k=>[k,+$(k).value])),$('ice'));
    rehearse();
  }
  for(const [kind,stock] of Object.entries(Equipment.stock)){
    if(!$(kind)){
      const label=document.createElement('label'),input=document.createElement('select');
      input.id=kind;label.append(stock.label+' ',input);$('resetKit').before(label);
    }
    const select=$(kind);
    select.add(new Option('Стандартная','-1'));
    Equipment.stock[kind].names.forEach((name,i)=>select.add(new Option(name,String(i))));
    select.onchange=equip;
  }
  $('resetKit').onclick=()=>{
    for(const kind of Object.keys(Equipment.stock)) $(kind).value='-1';
    $('skin').value='base';changeSkin();equip();
  };
  window.previewKit=kit=>{
    const g=document.createElementNS($('ice').namespaceURI,'g');
    setKit('keeper',kit);
    try {visuals.player(g,'keeper','1');return g}
    finally {setKit('keeper',$('skin').value)}
  };
  Equipment.apply(Equipment.empty(),$("ice"));
  visuals.init();changeSkin();
  const buttons=[];
  for(const [group,items] of Object.entries(groups)){
    const section=document.createElement('section'), title=document.createElement('h2');
    title.textContent=group;section.append(title);$('catalog').append(section);
    for(const scene of items){
      const b=document.createElement('button');b.dataset.scene=scene[0];b.textContent=scene[1];
      b.onclick=()=>{current=scene;for(const item of buttons)item.setAttribute('aria-pressed',String(item===b));rehearse()};
      buttons.push(b);section.append(b);
    }
  }
  $('skin').onchange=()=>{changeSkin();rehearse()};
  $('replay').onclick=$('role').onchange=rehearse;
  $('loop').onchange=()=>{if($('loop').checked)rehearse()};
  const scene=new URLSearchParams(location.search).get('scene')||'pass';
  $('touch').onchange=$('speed').onchange=$('power').onchange=rehearse;
  const params=new URLSearchParams(location.search);
  if([...$('touch').options].some(o=>o.value===params.get('touch')))$('touch').value=params.get('touch');
  if([...$('speed').options].some(o=>o.value===params.get('speed')))$('speed').value=params.get('speed');
  if(params.get('tempo')==='max')$('power').value='1';
  if((params.has('loop')||scene==='defend'||scene==='touches')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)$('loop').checked=true;
  (buttons.find(b=>b.dataset.scene===scene)||buttons[0]).click();
})();
