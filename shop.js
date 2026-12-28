(() => {
  'use strict';
  // Level labels describe the future unlocks; previews are always accessible.
  const sections = [
    ['sticks','Клюшки',1,'Обмотки и клюшки для всего звена','M6 4l12 27h12q5 0 5 5H15L2 6z M22 31v5 M27 31v5'],
    ['pucks','Шайбы',1,'Цветные шайбы и следы на льду','M4 15a16 7 0 1 0 32 0a16 7 0 1 0-32 0v10a16 7 0 0 0 32 0V15 M9 22v5m5-3v5'],
    ['kits','Соперники',null,'У «Локомотива» своя форма. Смотрите, в чём играют соперники. Их форма меняется от матча к матчу','M14 5L6 9 2 23l7 3 3-6v15h16V20l3 6 7-3-4-14-8-4q-6 12-12 0 M12 29h16 M17 17h6l-4 8'],
    ['skates','Коньки',3,'Примерьте коньки на всё звено','M6 5h12l2 10 13 5q3 1 3 6H6z M11 26v7m15-7v7M4 33h28l4-3M15 12h5m-3 5h6'],
    ['helmets','Шлемы',4,'Шлемы и защитные визоры','M4 21Q4 4 20 4t16 15H18v11H9z M19 23h15v11H22l-4-4m9-7v11m-8-6h15M10 14l3-3m4 2 2-2'],
    ['goalie','Вратарь',5,'Маски, ловушки и щитки','M6 10Q20-2 34 10l-3 18-11 9-11-9z M10 13l8 2-1 5-6-2z M30 13l-8 2 1 5 6-2z M15 25l2 2m8-2-2 2m-3 2v2'],
    ['goals','Празднования',6,'Праздники после гола','M4 36l7-21 14 14z M9 22l9 9 M18 17Q14 6 22 5m1 16 10-10m-6 12q8-3 9 2M7 6l2 2m21 23 2 2M28 3v4'],
    ['badges','Символика клуба',8,'Эмблемы на форме и в центре льда','M20 3Q28 8 35 8v10q0 11-15 19Q5 29 5 18V8q7 0 15-5z M20 10l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1z'],
    ['fans','Болельщики',10,'Трибуны и клубные шарфы','M4 6h32v7H4z M9 6v7m22-7v7M15 23a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 36v-5L4 19m24 17v-5l8-12M10 18l5 6m15-6-5 6'],
    ['rink','Ледовая площадка',12,'Борта, ворота и разметка','M12 7h16q9 0 9 9v8q0 9-9 9H12q-9 0-9-9v-8q0-9 9-9z M20 7v26M15 20a5 5 0 1 0 10 0 5 5 0 1 0-10 0M3 16h5v8H3m34-8h-5v8h5'],
    ['arena','Арена',15,'Табло и освещение стадиона','M3 18l17-9 17 9v16H3z M20 9V2l8 2-8 2M8 34V23h24v11m-18 0V23m12 11V23m-9-6h6'],
    ['legends','Легендарная коллекция',20,'Особая форма и космическая шайба','M4 11l9 10 7-16 7 16 9-10-4 21H8z M8 27h24 M20 19v3']
  ];
  const panel=$('profile'), title=$('shopTitle'), grid=$('shopGrid');
  const buildings=[['rink','arena'],['sticks','pucks'],['helmets','goalie'],['kits','skates'],['fans','badges'],['goals','legends']];
  let plaza,celebrate=false;
  function victory(){
    if(panel.open&&!$('shop').hidden&&!$('plaza').hidden)plaza.salute();
    else celebrate=true;
  }
  document.addEventListener('club:victory',victory);
  function square(){
    title.textContent='У арены';
    $('shopCatalog').hidden=$('shopShelf').hidden=true;
    $('plaza').hidden=$('plazaPause').hidden=false;
    plaza??=createPlaza($('plaza'),enter,$('plazaPause'));
    plaza.show();
    if(celebrate){plaza.salute();celebrate=false}
  }
  function enter(i,door){
    plaza.hide();
    $('plaza').hidden=$('plazaPause').hidden=true;
    title.textContent=door.textContent;
    $('shopCatalog').hidden=false;
    grid.hidden=i===1;
    $('equipment').hidden=i!==1;
    if(i===1){
      Equipment.show($('equipment'),Equipment.levelFor(playedGames()),false,{
        read:()=>club.wallet,commit:equipItem
      });
    }
    for(const tile of grid.children)tile.hidden=!buildings[i].includes(tile.dataset.section);
    $('plazaBack').onclick=()=>{square();door.focus()};
    title.focus();
  }
  // Disposable fitting room: no ownership or gameplay state is written.
  const outfit={kits:null,skates:null};
  const mirror=document.createElement('div');
  mirror.id='fitting';
  mirror.hidden=true;
  mirror.innerHTML=`<svg viewBox="0 0 438 113" role="img" aria-label="Слева Локомотив, справа соперник">
    <rect width="438" height="113" rx="16" fill="url(#snow)"/>
    <path d="M219 0V113" stroke="#e38094" stroke-width="4"/>
    <circle cx="219" cy="56" r="35" fill="none" stroke="#79bde2" stroke-width="3"/>
    <g class="lineup"></g></svg>
    <div><strong aria-live="polite"></strong><button type="button">Сбросить</button></div>`;
  $('collection').before(mirror);
  function tryOn(){
    const lineup=mirror.querySelector('.lineup');
    lineup.replaceChildren();
    for(const [n,x] of [49,143,295,389].entries()){
      const g=document.createElementNS('http://www.w3.org/2000/svg','g');
      g.setAttribute('transform',`translate(${x} 91)`);
      lineup.append(g);
      visuals.player(g,n>=2?'red':'blue',[7,12,4,9][n]);
      if(n>=2){
        visuals.fitUniform(g,(outfit.kits||rivalKit).field);
        visuals.glide(g,720,n*60,-1);
        continue;
      }
      visuals.fitUniform(g,null,outfit.skates?.field);
      if(club.wallet.sticks>=0)visuals.fitStick(g,club.wallet.sticks);
      visuals.glide(g,720,n*70,n===1?-1:1);
    }
    mirror.querySelector('strong').textContent='Соперник: '+(outfit.kits||rivalKit).name+' · Наши коньки: '+(outfit.skates?.name||'базовые');
    mirror.querySelector('button').disabled=!outfit.kits&&!outfit.skates;
    for(const button of $('collection').querySelectorAll('button')){
      const active=outfit[button.dataset.kind]?.name===button.dataset.item;
      button.setAttribute('aria-pressed',String(active));
      button.textContent=button.dataset.kind==='kits'?(active?'Вернуть':'Посмотреть'):(active?'Снять':'Примерить');
    }
  }
  mirror.querySelector('button').onclick=()=>{outfit.kits=outfit.skates=null;tryOn()};
  for(const [id,name,level,note,path] of sections){
    const tile=document.createElement('button');
    tile.dataset.section=id;
    tile.innerHTML=`<svg aria-hidden="true" viewBox="0 0 40 40"><path d="${path}"/></svg><span>${name}</span><small>${level?'Уровень '+level:'Галерея формы'}</small>`;
    tile.onclick=()=>{
      const building=title.textContent;
      title.textContent=name;
      $('shopCatalog').hidden=true;
      $('shopShelf').hidden=false;
      const current=Equipment.levelFor(playedGames());
      $('shopNote').textContent=id==='kits'?note+'.':note+'. Ваш уровень: '+current+'. Предпросмотр · цены и уровни предварительные, покупка пока недоступна.';
      mirror.hidden=!Object.hasOwn(outfit,id);
      $('collection').replaceChildren(...Collection.items[id].map(item=>{
        const card=document.createElement('article');
        const locked=item.level!=null&&item.level>current;
        card.innerHTML=`<img alt=""><strong>${item.name}</strong><small>${locked?'🔒 ':''}${Collection.terms(item)}</small>`;
        card.querySelector('img').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(item.art);
        if(id==='kits')card.querySelector('small').remove();
        if(!mirror.hidden){
          const button=document.createElement('button');
          button.type='button';
          button.dataset.kind=id;
          button.dataset.item=item.name;
          button.setAttribute('aria-label',(id==='kits'?'Соперник: ':'Примерка: ')+item.name);
          button.onclick=()=>{outfit[id]=outfit[id]===item?null:item;tryOn()};
          card.append(button);
        }
        return card;
      }));
      if(!mirror.hidden)tryOn();
      $('shopBack').onclick=()=>{
        title.textContent=building;
        $('shopShelf').hidden=true;
        $('shopCatalog').hidden=false;
        tile.focus();
      };
      title.focus();
    };
    grid.append(tile);
  }
  for(const trigger of document.querySelectorAll('[data-shop]')){
    trigger.onclick=()=>{
      $('clubInfo').hidden=true;
      $('shop').hidden=false;
      square();
      openClub();
      panel.scrollTop=0;
      title.focus();
    };
  }
  panel.addEventListener('close',()=>{
    if(panel.open)return;
    plaza?.hide();
    $('shop').hidden=true;
    $('clubInfo').hidden=false;
  });
  if(location.hash==="#shop") document.querySelector("header [data-shop]").click();
})();
