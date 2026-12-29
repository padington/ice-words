(() => {
  'use strict';
  const names={skates:'Коньки',goalie:'Вратарь',badges:'Символика',legends:'Легенды'};
  const panel=$('profile'), title=$('shopTitle'), grid=$('shopGrid');
  const buildings=[['rink','arena'],['sticks','pucks'],['helmets','goalie'],['skates','gloves'],['fans','badges'],['goals','legends']];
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
  function enter(i,door,section,returnToRoom){
    plaza?.hide();
    $('shopCatalog').hidden=$('shopShelf').hidden=true;
    panel.scrollTop=0;
    $('plaza').hidden=$('plazaPause').hidden=true;
    title.textContent=door?.textContent||'Магазин';
    const back=returnToRoom||(()=>{square();door.focus()});
    $(i===1?'plazaBack':'shopBack').textContent=returnToRoom?'← В раздевалку':'← К арене';
    if(i===1){
      $('shopCatalog').hidden=false;
      $('equipment').hidden=false;
      $('purchaseLocker').hidden=true;
      Equipment.show($('equipment'),Equipment.levelFor(playedGames()),false,{
        read:()=>club.wallet,commit:equipItem,initialKind:section,
        onEquipped(kind){
          $('purchaseLocker').hidden=false;
          $('purchaseLocker').onclick=()=>openRoom(returnToRoom?returnFromRoom:()=>enter(i,door,kind),kind);
        }
      });
      $('plazaBack').onclick=back;
    }else{
      $('shopShelf').hidden=false;
      $('shopBack').onclick=back;
      grid.replaceChildren(...buildings[i].map(id=>{
        const button=document.createElement('button');
        button.dataset.section=id;
        button.textContent=names[id]||Collection.items[id][0].label;
        button.onclick=()=>showShelf(id);
        return button;
      }));
      $('arenaLocker').hidden=i!==0;
      $('arenaLocker').onclick=()=>openRoom(()=>enter(i,door,$('collection').dataset.kind));
      showShelf(section||buildings[i][0]);
    }
    title.focus();
  }
  // Disposable fitting room: no ownership or gameplay state is written.
  const outfit={gloves:null,skates:null,helmets:null};
  const mirror=document.createElement('div');
  mirror.id='fitting';
  mirror.hidden=true;
  mirror.innerHTML=`<svg viewBox="0 0 438 113" role="img" aria-label="Примерка на звене Локомотива">
    <rect width="438" height="113" rx="16" fill="url(#snow)"/>
    <path d="M219 0V113" stroke="#e38094" stroke-width="4"/>
    <circle cx="219" cy="56" r="35" fill="none" stroke="#79bde2" stroke-width="3"/>
    <g class="lineup"></g></svg>
    <div><strong aria-live="polite"></strong><button type="button">Сбросить</button></div>`;
  $('collection').before(mirror);
  const detail=new Image();
  detail.className='keeper-detail';
  const loupe=document.createElement('button');
  loupe.type='button';loupe.className='keeper-loupe';loupe.hidden=true;
  loupe.append(detail);mirror.append(loupe);
  function enlarge(on){
    mirror.classList.toggle('magnified',on);
    loupe.setAttribute('aria-expanded',String(on));
    loupe.setAttribute('aria-label',(on?'Уменьшить: ':'Увеличить: ')+detail.alt);
  }
  loupe.onclick=()=>enlarge(!mirror.classList.contains('magnified'));
  let inspected=null;
  const goalieFit={pads:null,mitt:null,mask:null,set:null};
  // A full kit temporarily covers the separate choices, without losing them.
  const visibleKeeper=()=>goalieFit.set?{set:goalieFit.set}:goalieFit;
  function dressKeeper(player){
    const {pads,mask,mitt,set}=goalieFit;
    const parts=set?.parts;
    const apply=(selector,art)=>{
      if(art)for(const node of player.querySelectorAll(selector))node.innerHTML=art;
    };
    apply('.iw-legs>g>g',parts?.pads||pads?.field);
    apply('.iw-mitt',parts?.mitt||mitt?.field);
    apply('.iw-helmet',(set||mask)?.field);
    apply('.iw-grip',parts?.blocker);
  }
  const save=document.createElement('button');
  save.type='button';save.textContent='Проверить сейв';
  mirror.querySelector('div').append(save);
  const ice=mirror.querySelector('svg');
  const skaterIce=ice.innerHTML;
  let lane=0;
  function previewKeeper(lineup){
    lineup.innerHTML=`<g transform="translate(310 91)"></g>`;
    const player=lineup.firstChild;
    visuals.player(player,'keeper','1');
    dressKeeper(player);
    const mitt=player.querySelector('.iw-mitt');
    save.onclick=()=>{
      enlarge(false);
      const y=[20,62,99][lane++%3];
      const puck=ice.querySelector('.fit-puck');
      ice.querySelector('.fit-lane').setAttribute('d','M43 '+y+'L260 74');
      puck.setAttribute('transform','translate(276 74)');
      for(const node of [mitt,puck])for(const a of node.getAnimations())a.cancel();
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      puck.animate([{transform:'translate(43px,'+y+'px)'},{transform:'translate(276px,74px)'}],{duration:480});
      mitt.animate([{transform:'rotate(0deg)'},{transform:'rotate(24deg)'},{transform:'rotate(-9deg)'},{transform:'rotate(0deg)'}],{delay:415,duration:265});
    };
  }
  function tryOn(){
    const keeper=$('collection').dataset.kind==='goalie';
    const selected=keeper?visibleKeeper():outfit;
    mirror.classList.toggle('keeper-fit',keeper);
    loupe.hidden=!keeper;
    if(!keeper)enlarge(false);
    if(keeper){
      const model=inspected||Collection.items.goalie[3];
      detail.alt=model.name;
      enlarge(false);
      detail.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(model.art);
    }
    save.hidden=!keeper;
    ice.setAttribute('aria-label',keeper?'Вратарь на примерке':'Примерка на звене Локомотива');
    ice.innerHTML=keeper?`<rect width="438" height="113" rx="16" fill="url(#snow)"/>
      <defs><pattern id="fit-net" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 0L10 10M10 0L0 10" stroke="#8faaba" fill="none"/></pattern></defs>
      <ellipse cx="311" cy="94" rx="106" ry="18" fill="#85cff7"/>
      <path d="M243 92V19Q243 10 252 10H368Q377 10 377 19V92Z" fill="url(#fit-net)" stroke="#cf3447" stroke-width="5"/>
      <path class="fit-lane" stroke="#1977b5" stroke-width="3" stroke-dasharray="8 7" fill="none" d="M43 62L260 74"/>
      <g class="lineup"></g><g class="fit-puck" transform="translate(43 62)"><ellipse rx="8" ry="5" fill="#081124" stroke="#e1f6ff" stroke-width="1.1"/><ellipse cy="-2" rx="7" ry="3" fill="#344151"/></g>` : skaterIce;
    const lineup=mirror.querySelector('.lineup');
    if(keeper)previewKeeper(lineup);
    else for(const [n,x] of [73,219,365].entries()){
      const g=document.createElementNS('http://www.w3.org/2000/svg','g');
      g.setAttribute('transform',`translate(${x} 91)`);
      lineup.append(g);
      visuals.player(g,'blue',[7,12,4][n]);
      visuals.fitUniform(g,null,outfit.skates?.field,outfit.gloves,outfit.helmets?.field);
      if(club.wallet.sticks>=0)visuals.fitStick(g,club.wallet.sticks);
      visuals.glide(g,720,n*70,n===1?-1:1);
    }
    mirror.querySelector('strong').textContent=Object.values(selected).filter(Boolean).map(item=>item.name).join(' · ')||'Базовая экипировка';
    mirror.querySelector('button').disabled=!Object.values(selected).some(Boolean);
    for(const button of $('collection').querySelectorAll('button')){
      const active=selected[button.dataset.kind]?.name===button.dataset.item;
      button.setAttribute('aria-pressed',String(active));
    }
  }
  mirror.querySelector('button').onclick=()=>{
    const keeper=$('collection').dataset.kind==='goalie';
    if(keeper)inspected=null;
    const set=keeper?goalieFit:outfit;
    for(const key of Object.keys(set))set[key]=null;
    tryOn();
  };
  function showShelf(id){
    for(const button of grid.children)button.setAttribute('aria-pressed',String(button.dataset.section===id));
    const rack=$('collection');
    rack.dataset.kind=id;
    mirror.hidden=id!=='goalie'&&!Object.hasOwn(outfit,id);
    $('shopNote').textContent=(mirror.hidden?'':'Нажмите на модель для примерки. ')+'Ваш уровень: '+Equipment.levelFor(playedGames())+' · Цены предварительные, покупка пока недоступна.';
    rack.replaceChildren(...Collection.items[id].map(item=>{
      const enabled=!mirror.hidden;
      const slot=document.createElement(!enabled?'article':'button');
      slot.className='displaySlot';
      const art='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(item.art);
      const img=()=>{const image=new Image();image.alt='';image.src=art;return image};
      const product=document.createElement('div');
      product.className='product';
      const beam=document.createElement('i');
      beam.className='beam';
      product.append(beam);
      if(id==='skates'||id==='gloves')product.append(img());
      product.append(img());
      const tag=document.createElement('div');
      tag.className='shelfTag';
      const label=document.createElement('strong');
      label.textContent=item.name;
      tag.append(label);
      const price=document.createElement('small');
      price.textContent=Collection.terms(item);
      tag.append(price);
      slot.append(product,tag);
      if(enabled){
        slot.type='button';
        const set=id==='goalie'?goalieFit:outfit;
        const key=item.slot||id;
        slot.dataset.kind=key;
        slot.dataset.item=item.name;
        slot.onclick=()=>{
          const active=slot.getAttribute('aria-pressed')==='true';
          if(id==='goalie'){
            inspected=item;
            if(key!=='set')goalieFit.set=null;
          }
          set[key]=active?null:item;
          tryOn();
        };
      }
      return slot;
    }));
    if(!mirror.hidden)tryOn();
    panel.scrollTop=0;
  }
  const room=$('locker');
  const racks=[...room.querySelectorAll('[data-rack]')];
  let rack='sticks',returnFromRoom;
  function openRoom(from,kind='sticks'){
    returnFromRoom=from;
    rack=kind;
    $('clubInfo').hidden=$('shopShelf').hidden=$('shopCatalog').hidden=true;
    $('plaza').hidden=$('plazaPause').hidden=true;
    $('shop').hidden=room.hidden=false;
    title.textContent='Раздевалка';
    drawRoom();
    panel.scrollTop=0;
    title.focus();
  }
  $('clubLocker').onclick=()=>openRoom(()=>{
    $('shop').hidden=true;
    $('clubInfo').hidden=false;
    $('clubLocker').focus();
  });
  $('roomBack').onclick=()=>{room.hidden=true;returnFromRoom()};
  $('roomShop').onclick=()=>{
    room.hidden=true;
    const building=buildings.findIndex(keys=>keys.includes(rack));
    const back=returnFromRoom;
    enter(building,null,rack,()=>openRoom(back,rack));
  };
  for(const tab of racks)tab.onclick=()=>{rack=tab.dataset.rack;drawRoom()};
  function drawRoom(){
    const wallet=club.wallet,keeper=rack==='goalie';
    const actor=$('roomPlayer');
    actor.replaceChildren();
    visuals.player(actor,keeper?'keeper':'blue',keeper?'1':'7');
    if(keeper)dressKeeper(actor);
    else{
      visuals.fitUniform(actor,null,outfit.skates?.field,outfit.gloves,outfit.helmets?.field);
      visuals.fitStick(actor,wallet.sticks);
    }
    const worn=key=>Equipment.stock[key].names[wallet[key]]||'Стандартная';
    const fitting=Object.values(keeper?visibleKeeper():outfit).filter(Boolean).map(item=>item.name);
    $('roomKit').textContent=(keeper?'Вратарь · № 1':`Клюшка: ${worn('sticks')} · Шайба: ${worn('pucks')}`)+
      (fitting.length?' · Примерка: '+fitting.join(', '):'');
    for(const tab of racks)tab.setAttribute('aria-pressed',String(tab.dataset.rack===rack));
    const list=$('roomGear'),status=$('roomStatus');
    list.replaceChildren();
    $('roomShop').hidden=rack==='jersey';
    function option(name,active,select,art){
      const button=document.createElement('button');
      button.setAttribute('aria-pressed',String(active));
      if(art){
        const img=new Image();img.alt='';img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(art);
        button.append(img);
      }
      button.append(name);
      button.onclick=()=>{
        if(active)return;
        const error=select();
        if(error){status.textContent=error;return}
        const index=[...list.children].indexOf(button);
        drawRoom();list.children[index]?.focus({preventScroll:true});
      };
      list.append(button);
    }
    if(Object.hasOwn(Equipment.stock,rack)){
      const stock=Equipment.stock[rack];
      const owned=i=>wallet.owned.includes(rack+':'+i);
      const choose=i=>{
        // The locker can only re-equip inventory, never initiate a purchase.
        if(i!==-1&&!club.wallet.owned.includes(rack+':'+i))return 'Сначала купите модель в магазине.';
        return equipItem(rack,i);
      };
      option('Стандартная',wallet[rack]===-1,()=>choose(-1));
      stock.names.forEach((name,i)=>{if(owned(i))option(name,wallet[rack]===i,()=>choose(i))});
      status.textContent=list.children.length===1?'Пока только стандартная модель. Другие есть в магазине.':'Выберите модель — она сразу появится на льду. Смена бесплатна.';
    }else if(Object.hasOwn(outfit,rack)){
      status.textContent='Примерка без покупки. На лёд выйдете в клубной экипировке.';
      const fit=item=>()=>{outfit[rack]=item};
      option('Стандарт',!outfit[rack],fit(null));
      for(const item of Collection.items[rack])option(item.name,item===outfit[rack],fit(item),item.art);
    }else{
      status.textContent={jersey:'Форма клуба постоянная. Сменные комплекты предназначены для соперников.',
        goals:'После гола — стандартное празднование. Другие варианты можно посмотреть в магазине.',
        goalie:'Примерьте маски, щитки, ловушку или полный комплект в магазине. В матче остаётся базовая экипировка.'}[rack];
    }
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
    room.hidden=true;
    inspected=null;
    for(const key of Object.keys(goalieFit))goalieFit[key]=null;
    outfit.gloves=outfit.skates=outfit.helmets=null;
    $('shop').hidden=true;
    $('clubInfo').hidden=false;
  });
  if(location.hash==='#locker'){openClub();$('clubLocker').click()}
  if(location.hash==="#shop") document.querySelector("header [data-shop]").click();
})();
