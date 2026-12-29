(() => {
  'use strict';
  const names={skates:'Коньки',goalie:'Вратарь',badges:'Символика',legends:'Легенды'};
  const panel=$('profile'), title=$('shopTitle'), grid=$('shopGrid');
  const buildings=[['rink','arena'],['sticks','pucks'],['helmets','goalie'],['skates','gloves'],['fans','badges'],['goals','legends']];
  let recipient='1';
  let plaza,celebrate=false;
  function victory(){
    if(panel.open&&!$('shop').hidden&&!$('plaza').hidden)plaza.salute();
    else celebrate=true;
  }
  document.addEventListener('club:victory',victory);
  function square(){
    title.textContent=arriving?'ЛОКО':'У арены';
    $('shopCatalog').hidden=$('shopShelf').hidden=true;
    $('plaza').hidden=$('plazaPause').hidden=false;
    plaza??=createPlaza($('plaza'),enter,$('plazaPause'));
    plaza.arrival(arriving,!!club.matches[recordKey()]);
    plaza.show();
    if(celebrate){plaza.salute();celebrate=false}
  }
  function enter(i,door,section,returnToRoom){
    if(arriving&&i===0){
      const city=$('plaza');
      if(!city.animate||matchMedia('(prefers-reduced-motion: reduce)').matches){panel.close();return}
      if(city.hasAttribute('entering'))return;
      city.setAttribute('entering','');
      city.animate([{transform:'scale(1)'},{transform:'scale(1.18)',opacity:1,offset:.5},
        {transform:'scale(2.4)',opacity:0}],{duration:470,easing:'ease-in'}).onfinish=()=>{
          if(arriving&&panel.open)panel.close();
        };
      return;
    }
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
        read:()=>club.wallet,commit:equipItem,initialKind:section,player:recipient,
        onPlayer(id){recipient=id},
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
      visuals.player(g,'blue',n+1);
      visuals.fitUniform(g,null,outfit.skates?.field,outfit.gloves,outfit.helmets?.field);
      visuals.fitStick(g,Equipment.stickFor(club.wallet,String(n+1)));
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
            keeperChoice(item);
          }else set[key]=active?null:item;
          tryOn();
        };
      }
      return slot;
    }));
    if(!mirror.hidden)tryOn();
    panel.scrollTop=0;
  }
  const room=$('locker');
  let rack='sticks',returnFromRoom;
  function openRoom(from,kind='sticks'){
    returnFromRoom=from;
    const inventory=Equipment.inventory(club.wallet);
    rack=Equipment.stock[kind]&&!inventory.some(item=>item.kind===kind)?inventory[0]?.kind||kind:kind;
    $('clubInfo').hidden=$('shopShelf').hidden=$('shopCatalog').hidden=true;
    $('plaza').hidden=$('plazaPause').hidden=true;
    $('shop').hidden=room.hidden=false;
    title.textContent='Раздевалка';
    selectRack(rack);
    panel.scrollTop=0;
    title.focus();
  }
  $('clubLocker').onclick=()=>openRoom(()=>{
    $('shop').hidden=true;
    $('clubInfo').hidden=false;
    $('clubLocker').focus();
  });
  $('roomBack').onclick=()=>{room.hidden=true;returnFromRoom()};
  $('roomShop').onclick=()=>visitShelf(rack);
  function visitShelf(section){
    room.hidden=true;
    const building=buildings.findIndex(keys=>keys.includes(section));
    const back=returnFromRoom;
    const previous=rack;
    enter(building,null,section,()=>openRoom(back,previous));
  }
  const sections={helmets:'Шлемы',gloves:'Перчатки',skates:'Коньки',sticks:'Клюшки',pucks:'Шайба команды',goalie:'Вратарь'};
  // Shared fitting for the forward line only. Never write it into the match or wallet.
  let practiceShirt=null;
  $('practiceHook').onclick=()=>{
    selectRack('practice');
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      $('roomSamples').animate([{transform:'translateY(-12px)',clipPath:'inset(0 0 96%)'},{transform:'none',clipPath:'inset(0)'}],{duration:270,easing:'ease-out'});
    }
  };
  let lastSkater='1';
  const fittingByPlayer=new Map();
  function selectRack(kind){
    rack=kind;
    if(kind==='goalie')recipient='keeper';
    else if(!Equipment.stock[kind]&&recipient==='keeper')recipient=lastSkater;
    drawRoom();
  }
  function keeperChoice(item){
    const active=visibleKeeper()[item.slot]===item;
    if(item.slot!=='set')goalieFit.set=null;
    goalieFit[item.slot]=active?null:item;
  }
  // These are department signs, never additional items in the player's inventory.
  const plainPuck='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 70"><path fill="#081425" d="M6 30a34 18 0 0 1 68 0v11a34 18 0 0 1-68 0Z"/><ellipse cx="40" cy="29" rx="32" ry="16" fill="#273647" stroke="#7b91a9" stroke-width="2"/></svg>');
  function fillBench(){
    for(const [kind,label] of Object.entries(sections)){
      const button=document.createElement('button');button.dataset.bay=kind;
      const img=new Image();img.alt='';
      const caption=document.createElement('span');caption.textContent=label;
      button.append(img,caption);button.onclick=()=>selectRack(kind);
      $('roomBench').append(button);
    }
  }
  function showSamples(fit){
    const keeper=rack==='goalie';
    const list=$('roomSamples');list.replaceChildren();
    const training=rack==='practice';
    const current=training?practiceShirt?.name:keeper?Object.values(visibleKeeper()).filter(Boolean).map(x=>x.name).join(' · '):fit[rack]?.name;
    $('roomStatus').textContent=training?'Примерка звена · '+(current||'Красная форма «Локо»')+' · В чемпионате — «Локо»':'Примерка без покупки · '+(current||'Базовая экипировка');
    const models=training?Collection.practice:Collection.items[rack];
    for(const [i,item] of models.entries()){
      const b=document.createElement('button');
      const active=training?practiceShirt===item:keeper?visibleKeeper()[item.slot]===item:fit[rack]===item;
      b.setAttribute('aria-pressed',String(active));
      const img=new Image();img.alt='';img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(item.art);
      const name=document.createElement('span');name.textContent=item.name;
      b.append(img,name);
      b.onclick=()=>{
        if(training)practiceShirt=active?null:item;
        else if(keeper)keeperChoice(item);
        else fit[rack]=active?null:item;
        drawRoom();list.children[i].focus({preventScroll:true});
      };
      list.append(b);
    }
  }
  // Keep SVG definitions isolated from the rink and other shelves.
  const thumbnails=new Map();
  function illustration(kind,index){
    const key=kind+':'+index;
    if(!thumbnails.has(key)){
      const template=document.createElement('template');
      template.innerHTML=window.lokoArt[kind];
      const svg=template.content.querySelector('svg');
      const model=svg.querySelector('#item-'+index);
      model.removeAttribute('transform');
      svg.replaceChildren(svg.querySelector('defs'),model);
      // Stand the shop model upright with its blade flat in the tray.
      if(kind==='sticks')model.setAttribute('transform','matrix(.64 .13 -.29 1.25 16 0)');
      svg.setAttribute('viewBox',kind==='sticks'?'-21 -90 68 180':'-82 -80 164 164');
      thumbnails.set(key,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg)));
    }
    return thumbnails.get(key);
  }
  function showSquad(wallet){
    const squad=$('roomSquad');
    squad.replaceChildren();
    for(const id of Equipment.roster){
      const model=Equipment.stickFor(wallet,id);
      const button=document.createElement('button');
      const who=Equipment.playerName(id);
      button.setAttribute('aria-label',who+' · '+(Equipment.stock.sticks.names[model]||'Стандартная'));
      button.title=button.getAttribute('aria-label');
      button.setAttribute('aria-pressed',String(recipient===id));
      button.innerHTML=`<svg viewBox="0 0 50 44" aria-hidden="true">
        <path d="M18 3L6 8 1 26 9 30 13 23V41H37V23L41 30 49 26 44 8 32 3Q25 12 18 3Z" fill="#cf263e" stroke="#061b38" stroke-width="2"/>
        <path d="M14 35H36M4 21L11 24M46 21L39 24" stroke="#f5fcff" stroke-width="3"/>
        <text x="25" y="29" font-size="19" font-weight="900" text-anchor="middle" fill="white">${id==='keeper'?'В':id}</text></svg>`;
      button.onclick=()=>{
        recipient=id;
        if(!Equipment.stock[rack])rack=id==='keeper'?'goalie':rack==='goalie'?'helmets':rack;
        drawRoom();squad.children[Equipment.roster.indexOf(id)].focus({preventScroll:true})};
      squad.append(button);
    }
  }
  function mountSticks(list,items){
    const stand=document.createElement('div');
    stand.className='stickStand';
    stand.setAttribute('role','group');
    stand.setAttribute('aria-label','Стойка клюшек');
    for(let start=0;start<items.length;start+=7){
      const row=document.createElement('div');row.className='stickRail';
      for(const {slot,index,player,name} of items.slice(start,start+7)){
        const button=document.createElement('button');
        const owner=player?Equipment.playerName(player):'Свободна';
        const selected=player===recipient;
        const action=selected?'Вернуть на стойку':(player?'Передать':'Выдать')+' · '+Equipment.playerName(recipient);
        button.title=name+' · '+owner+' · '+action;
        button.setAttribute('aria-label',button.title);
        button.setAttribute('aria-pressed',String(selected));
        button.dataset.slot=slot;
        const img=new Image();img.alt='';img.src=illustration('sticks',index);
        const tag=document.createElement('span');
        tag.textContent=player==='keeper'?'ВР':player?'№'+player:'—';
        button.append(img,tag);
        button.onclick=()=>{
          const commit=()=>{
            const wallet=club.wallet,current=Equipment.stickRack(wallet)[slot];
            if(!current||current.model!==index||current.player!==player)return drawRoom();
            const error=saveEquipment(Equipment.issue(wallet,selected?-1:slot,recipient));
            if(error){$('roomStatus').textContent=error;return}
            rack='sticks';drawRoom();list.querySelector(`[data-slot="${slot}"]`).focus({preventScroll:true});
          };
          if(!player||selected)return commit();
          const status=$('roomStatus');
          status.textContent=name+' · '+owner+' получит стандартную клюшку. ';
          const transfer=document.createElement('button');transfer.textContent=action;
          transfer.onclick=commit;status.append(transfer);transfer.focus();
        };
        row.append(button);
      }
      stand.append(row);
    }
    list.append(stand);
  }
  function drawRoom(){
    const wallet=club.wallet;
    const actor=$('roomPlayer');
    actor.replaceChildren();
    const keeper=recipient==='keeper';
    if(!keeper)lastSkater=recipient;
    if(!fittingByPlayer.has(recipient))fittingByPlayer.set(recipient,{});
    const fit=fittingByPlayer.get(recipient);
    if(!$('roomBench').childElementCount)fillBench();
    for(const button of $('roomBench').children){
      const kind=button.dataset.bay;
      button.setAttribute('aria-pressed',String(kind===rack));
      const item=kind==='goalie'?goalieFit.set||goalieFit.mask:fit[kind];
      const index=kind==='sticks'?Equipment.stickFor(wallet,recipient):wallet.pucks;
      const source=kind==='pucks'&&index<0?plainPuck:Equipment.stock[kind]?illustration(kind,Math.max(0,index)):
        'data:image/svg+xml;charset=utf-8,'+encodeURIComponent((item||Collection.items[kind][kind==='goalie'?3:0]).art);
      if(button.firstChild.getAttribute('src')!==source)button.firstChild.src=source;
    }
    for(const part of $('roomStage').querySelectorAll('[data-part]')){
      const kind=keeper&&!Equipment.stock[part.dataset.part]?'goalie':part.dataset.part;
      part.setAttribute('aria-label','Выбрать: '+sections[kind]);
      part.onclick=()=>selectRack(kind);
    }
    visuals.player(actor,keeper?'keeper':'blue',keeper?'1':recipient);
    if(keeper)dressKeeper(actor);
    else visuals.fitUniform(actor,practiceShirt?.field,fit.skates?.field,fit.gloves,fit.helmets?.field);
    visuals.fitStick(actor,Equipment.stickFor(wallet,recipient));
    const bought=Equipment.inventory(wallet);
    const personal=bought.find(item=>item.kind==='sticks'&&item.player===recipient);
    $('roomKit').textContent=Equipment.playerName(recipient)+' · '+(personal?.name||'Базовая клюшка');
    showSquad(wallet);
    const list=$('roomGear'),status=$('roomStatus');
    list.replaceChildren();
    const preview=!Equipment.stock[rack];
    const training=rack==='practice';
    $('roomSection').textContent=training?'Тренировочная форма':sections[rack];
    $('roomSamples').classList.toggle('trainingRail',training);
    $('roomShop').hidden=training;
    $('practiceHook').setAttribute('aria-pressed',String(training));
    $('roomSamples').hidden=!preview;
    if(preview){showSamples(fit);return}
    const kind=rack;
    const items=bought.filter(item=>item.kind===kind);
    status.textContent='Здесь появятся купленные '+(kind==='sticks'?'клюшки.':'шайбы для всей команды.');
    if(!items.length)return;
    if(kind==='sticks'){
      status.textContent='Бирка — номер игрока, «—» — свободна.';
      mountSticks(list,items);return;
    }
    const group=document.createElement('div');
    group.setAttribute('role','group');
    const label=document.createElement('strong');
    group.className='teamPucks';
    const current=items.find(item=>item.equipped)?.name||'Стандартная';
    status.textContent='Выбор действует для всей команды.';
    label.textContent='На льду: '+current;
    group.setAttribute('aria-label',label.textContent);
    group.append(label);
    for(const {name,index,equipped} of items){
      const button=document.createElement('button');
      button.setAttribute('aria-pressed',String(equipped));
      const img=new Image();
      img.alt='';img.src=illustration(kind,index);
      const caption=document.createElement('span');
      caption.textContent=name;
      button.append(img,caption);
      button.onclick=()=>{
        if(!club.wallet.owned.includes(kind+':'+index))return;
        const error=equipItem(kind,equipped?-1:index);
        if(error){status.textContent=error;return}
        rack=kind;
        const position=[...list.querySelectorAll('button')].indexOf(button);
        drawRoom();
        list.querySelectorAll('button')[position]?.focus({preventScroll:true});
      };
      group.append(button);
    }
    list.append(group);
  }
  function openSquare(){
    $('clubInfo').hidden=true;
    $('shop').hidden=false;
    square();
    openClub();
    panel.scrollTop=0;
    title.focus();
  }
  for(const trigger of document.querySelectorAll('[data-shop]'))trigger.onclick=openSquare;
  panel.addEventListener('close',()=>{
    if(panel.open)return;
    plaza?.hide();
    plaza?.arrival(false);
    room.hidden=true;
    fittingByPlayer.clear();
    practiceShirt=null;
    inspected=null;
    for(const key of Object.keys(goalieFit))goalieFit[key]=null;
    outfit.gloves=outfit.skates=outfit.helmets=null;
    $('shop').hidden=true;
    $('clubInfo').hidden=false;
  });
  if(arriving)openSquare();
  if(location.hash==='#locker'){openClub();$('clubLocker').click()}
  if(location.hash==="#shop") document.querySelector("header [data-shop]").click();
})();
