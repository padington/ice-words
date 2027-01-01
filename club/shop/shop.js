(() => {
  'use strict';
  const {getBalance,getInventory,getEquipment,purchase,equip}=clubActions;
  const names={skates:'Коньки',goalie:'Вратарь',legends:'Легенды'};
  const panel=$('profile'), title=$('shopTitle'), grid=$('shopGrid');
  const buildings=[['rink','arena'],['sticks','pucks'],['helmets','visors','goalie'],['skates','gloves','practice'],['fans','mascot','terrace'],['goals','legends']];
  const panorama=$('homeView');
  const home=createHomeArena(panorama,showShelf);
  $('homeReset').onclick=()=>{home.reset(getBalance());showShelf($('collection').dataset.kind)};
  const detail=$('arenaDetail'),zoom=$('homeZoom');
  detail.querySelector('button').onclick=()=>detail.close();
  panel.addEventListener('close',()=>detail.close());
  function magnify(name,src){
    zoom.setAttribute('aria-label','Рассмотреть крупно: '+name);
    zoom.onclick=()=>{
      $('detailTitle').textContent=name;
      detail.querySelector('img').src=src;
      detail.showModal();
    };
  }
  let recipient='1';
  let plaza,celebrate=false,entrance=null;
  function ensurePlaza(){
    plaza??=createPlaza($('plaza'),visit,$('plazaPause'));
  }
  function victory(){
    if(panel.open&&!$('shop').hidden&&!$('plaza').hidden)plaza.salute();
    else celebrate=true;
  }
  document.addEventListener('club:victory',victory);
  function square(){
    $('plazaBack').hidden=$('shopBack').hidden=true;
    title.textContent=arriving?'ЛОКО':'У арены';
    $('shopCatalog').hidden=$('shopShelf').hidden=true;
    $('plaza').hidden=$('plazaPause').hidden=false;
    ensurePlaza();
    plaza.arrival(arriving,!!(club.matches[recordKey()]||club.junior?.step||club.junior?.unit||club.matches['junior:0:0']));
    plaza.show();
    if(celebrate){plaza.salute();celebrate=false}
  }
  // One continuous display case. Each object opens the shelf directly below it.
  function displayCase(floor){
    const first=floor===1;
    $(first?'shopCatalog':'shopShelf').prepend(grid);
    grid.replaceChildren(...buildings[floor].map(id=>{
      const button=document.createElement('button');
      const art=new Image();art.alt='';
      const label=document.createElement('span');
      button.type='button';
      if(first){
        button.dataset.kind=id;
        art.src=illustration(id,0);
        label.textContent=Equipment.stock[id].label;
      }else{
        button.dataset.section=id;
        const item=Equipment.product(id,0)||Collection.items[id][0];
        art.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(item.art);
        label.textContent=id==='practice'?'Форма':names[id]||item.label;
        if(id==='practice')button.setAttribute('aria-label','Тренировочная форма');
        button.onclick=()=>{
          // Only a direct hop from the helmet shelf carries a sample, never a purchase.
          const shell=id==='visors'&&$('collection').querySelector('[data-kind=helmets][aria-pressed=true]');
          showShelf(id,shell?Number(shell.dataset.model):undefined);
        };
      }
      button.append(art,label);
      return button;
    }));
  }
  function revealShelf(shelf){
    if(!shelf.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const selected=(panorama.hidden?grid:panorama).querySelector('[aria-pressed=true]');
    const x=selected.getBoundingClientRect().left+selected.offsetWidth/2-shelf.getBoundingClientRect().left;
    shelf.getAnimations().filter(a=>a.id==='openShelf').forEach(a=>a.cancel());
    shelf.animate([{clipPath:'circle(0px at '+x+'px 0)',filter:'brightness(1.45)'},
      {clipPath:'circle(155% at '+x+'px 0)',filter:'brightness(1)'}],
      {id:'openShelf',duration:320,easing:'ease-out'});
  }
  function clearEntrance(){
    if(!entrance)return;
    entrance.onfinish=null;
    entrance.cancel();entrance=null;
    $('shop').inert=false;
    $('plaza').removeAttribute('entering');
    $('plaza').style.removeProperty('transform-origin');
  }
  // Only travel from the square. Returning from a shelf or the locker
  // goes straight to the selected department, without replaying the trip.
  function visit(i,door){
    const city=$('plaza');
    if(entrance||city.hidden||!panel.open)return;
    function arrive(){
      clearEntrance();
      if(!panel.open)return;
      if(arriving&&[0,6,7].includes(i)){
        panel.dataset.destination=String(i);
        panel.close();showArrival();
      }else enter(i,door);
    }
    if(!city.animate||matchMedia('(prefers-reduced-motion: reduce)').matches){arrive();return}
    // Freeze the square before measuring the selected storefront. Keep the
    // pivot inside the picture so panning never exposes a blank edge.
    plaza.hide();
    const sport=i===6||i===7;
    const scale=i===0||sport?2:3.35;
    if(sport)city.style.transformOrigin=i===6?'39.5% 66%':'60.5% 66%';
    else if(i!==0){
      const scene=city.getBoundingClientRect(),target=door.getBoundingClientRect();
      const pivot=t=>100*Math.max(0,Math.min(1,(scale*t-.5)/(scale-1)))+'%';
      const x=(target.left+target.width/2-scene.left)/scene.width;
      const y=(target.top+target.height/2-scene.top)/scene.height;
      city.style.transformOrigin=pivot(x)+' '+pivot(y);
    }
    $('shop').inert=true;
    city.setAttribute('entering',i);
    entrance=city.animate([
      {transform:'scale(1)',opacity:1},
      {transform:'scale('+(1+.82*(scale-1))+')',opacity:1,offset:.82},
      {transform:'scale('+scale+')',opacity:.18}
    ],{duration:960,easing:'cubic-bezier(.42,0,.46,1)',fill:'forwards'});
    entrance.onfinish=arrive;
  }
  function enter(i,door,section,returnToRoom){
    plaza?.hide();
    $('shopCatalog').hidden=$('shopShelf').hidden=true;
    panel.scrollTop=0;
    $('plaza').hidden=$('plazaPause').hidden=true;
    const inArena=i===0||i===4;
    title.textContent=inArena?'Домашняя арена':door?.textContent||'Магазин';
    $('plazaBack').hidden=i!==1;
    $('shopBack').hidden=i===1;
    const back=$(i===1?'plazaBack':'shopBack');
    back.textContent=returnToRoom?'← В раздевалку':inArena?'← На площадь':'← К арене';
    back.onclick=returnToRoom?()=>returnToRoom():()=>{square();door.focus()};
    // Capture the section on leaving, not after another shop has reused #collection.
    const openFromShelf=kind=>openRoom(()=>enter(i,door,kind,returnToRoom),kind);
    roomForItem=returnToRoom||openFromShelf;
    panorama.hidden=$('homeReset').hidden=!inArena;
    $('shopShelf').classList.toggle('homeArena',inArena);
    if(inArena){
      // A direct #locker visit also needs the facade badge, but must not show the square.
      ensurePlaza();
      grid.replaceChildren();
      const {mascot,terrace,rink,arena}=getEquipment();
      home.dress(mascot,terrace,rink,arena);
      home.reset(getBalance());
    }else displayCase(i);
    if(i===1){
      $('shopCatalog').hidden=false;
      $('equipment').hidden=false;
      setCounter($('equipment'),true);
      Equipment.show($('equipment'),{
        grid,revealShelf,balance:getBalance,read:getEquipment,initialKind:section,clear:()=>{checkout.hidden=true},offer
      });
    }else{
      $('shopShelf').hidden=false;
      $('arenaLocker').hidden=!inArena||!getEquipment().owned.length;
      $('arenaLocker').onclick=()=>openFromShelf($('collection').dataset.kind);
      showShelf(section||buildings[i][0]);
    }
    title.focus();
  }
  const checkout=$('checkout'),counter=document.createElement('div'),hint=document.createElement('span');
  counter.id='shopCounter';
  hint.textContent='Звёзды спишутся только после нажатия «Купить».';
  // Reserve the same strip before the first tap, including the shadow-DOM catalogue.
  // The visor bench already has its own dedicated space for the order.
  function setCounter(rack,active){
    checkout.hidden=true;
    const note=$('shopNote');
    if(counter.contains(note))$('collection').before(note);
    if(!active){counter.remove();rack.after(checkout);return}
    const useNote=rack===$('collection')&&!note.querySelector('button');
    counter.replaceChildren(useNote?note:hint,checkout);
    rack.before(counter);
  }
  let roomForItem;
  function offer(kind,index,cancel){
    const item=Equipment.product(kind,index);
    const {name,price}=item;

    const owned=getEquipment().owned.includes(kind+':'+index);
    const copies=kind==='sticks'?Equipment.stickRack(getEquipment()).filter(s=>s.model===index):[];
    const canRepeat=copies.length&&copies.length<Equipment.roster.length&&copies.every(s=>s.player);
    const open=roomForItem.bind(null,kind);
    checkout.replaceChildren();checkout.hidden=false;
    const label=document.createElement('strong');label.textContent=name;
    checkout.append(label);
    if(owned){
      const visit=document.createElement('button');visit.textContent='В раздевалку';visit.onclick=open;
      checkout.append(visit);
    }
    if(kind==='mascot'&&index&&!getEquipment().owned.includes('mascot:0')){
      const first=document.createElement('button');first.className='needBear';first.textContent='Сначала нужен медведь';
      first.onclick=()=>$('collection').querySelector('[data-model="0"]').click();checkout.append(first);
    }else if(!owned||(canRepeat&&getBalance()>=price)){
      const buy=document.createElement('button');buy.id='buy';
      const missing=price-getBalance();
      buy.disabled=missing>0;
      buy.innerHTML=missing>0?'Не хватает '+missing+' '+Equipment.star:
        (owned?'Купить ещё одну':'Купить')+' · '+price+' '+Equipment.star;
      if(missing>0)buy.setAttribute('aria-label','Не хватает '+missing+(missing%10===1&&missing%100!==11?' звезды':' звёзд'));
      buy.onclick=()=>{
        buy.disabled=true;
        if(!checkout.contains(buy)||checkout.hidden)return;
        const error=purchase(kind,index);
        showClub();
        if(error){label.textContent=error;return}
        open();
        const selector=kind==='sticks'?`[data-slot="${Equipment.stickRack(getEquipment()).length-1}"]`:`[data-model="${index}"]`;
        const target=room.querySelector(selector);
        $('roomStatus').textContent=kind==='mascot'&&!index?'Медведь в клубе! Нажмите на него, чтобы позвать на трибуну.':name+' · Доставлено! Нажмите на вещь, чтобы примерить.';
        if(target){
          target.scrollIntoView({block:'nearest'});
          target.focus({preventScroll:true});deliver(target);
        }
      };
      checkout.append(buy);
    }
    if(cancel){
      const back=document.createElement('button');back.type='button';back.id='visorCancel';
      back.textContent='Отмена';back.onclick=cancel;
      checkout.append(back);
    }
  }
  function deliver(target){
    target.classList.add('delivered');
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const img=target.querySelector('img');
    const box=img.getBoundingClientRect();
    const x=innerWidth/2-box.left-box.width/2,y=innerHeight*.39-box.top-box.height/2;
    const flight=img.cloneNode();
    flight.className='deliveryFlight';
    Object.assign(flight.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});
    panel.append(flight);
    const journey=flight.animate([
      {transform:`translate(${x}px,${y+40}px) rotate(-24deg) scale(.4)`,opacity:0},
      {transform:`translate(${x}px,${y}px) rotate(8deg) scale(1.45)`,opacity:1,offset:.35},
      {transform:`translate(${x*.55}px,${Math.min(y,0)-46}px) rotate(-10deg) scale(1.15)`,offset:.65},
      {transform:'translate(0,0) rotate(0) scale(1)'}
    ],{duration:820,easing:'ease-in-out'});
    img.animate([{opacity:0},{opacity:0,offset:.85},{opacity:1}],{duration:820});
    journey.finished.then(()=>flight.remove(),()=>flight.remove());
    for(let i=0;i<8;i++){
      const spark=document.createElement('i');spark.className='deliveryFlight';spark.innerHTML=Equipment.star;
      const angle=i*Math.PI/4;
      Object.assign(spark.style,{left:box.left+box.width/2-10+'px',top:box.top+box.height/2-10+'px'});
      panel.append(spark);
      spark.animate([{opacity:0,transform:'scale(.1)'},{opacity:1,offset:.3},
        {opacity:0,transform:`translate(${68*Math.cos(angle)}px,${68*Math.sin(angle)}px) rotate(110deg) scale(.6)`}],
        {duration:540,delay:680,fill:'both'}).finished.then(()=>spark.remove(),()=>spark.remove());
    }
  }
  function dressPlayer(actor,wallet,id,training=false){
    Equipment.dress(actor,wallet,id,training);
    // From the opening square the rink is display:none. WebKit cannot paint
    // its SVG gradients here, so keep local copies with distinct IDs.
    if(!arriving)return;
    const defs=actor.ownerSVGElement.querySelector('defs');
    for(const attr of ['fill','stroke']){
      for(const part of actor.querySelectorAll(`[${attr}^="url(#iw-"]`)){
        const source=part.getAttribute(attr).slice(5,-1);
        const local=actor.id+'-'+source;
        if(!$(local)){
          const paint=$(source).cloneNode(true);paint.id=local;defs.append(paint);
        }
        part.setAttribute(attr,`url(#${local})`);
      }
    }
  }
  function reflectHead(actor,lens){
    const head=actor.querySelector('.iw-head').cloneNode(true);
    head.removeAttribute('transform');
    lens.replaceChildren(head);
  }
  // The two mirrors are crops of the match player. Only the drawing sees
  // the sample IDs: no purchase, transfer, live skater or saved kit is touched.
  function visorBench(helmet){
    const id=lastSkater;
    const {visors:worn,...kit}=getEquipment().kit?.[id]||{};
    if(helmet!==undefined)kit.helmets=helmet;
    const shell=Equipment.product('helmets',kit.helmets)?.name||'Локо';
    $('shopNote').innerHTML=`
      <span class="visorCaption"></span>
      <span id="visorViews" role="group" aria-label="Примерка визора" aria-live="polite" aria-atomic="true">
        <span><svg viewBox="-48 -87 104 104" aria-hidden="true"><defs></defs><g id="visorPlayer"></g></svg><span></span></span>
        <span><svg viewBox="-26 -29 52 52" aria-hidden="true"></svg><span>Штатный</span></span>
        <span><svg viewBox="-26 -29 52 52" aria-hidden="true"></svg><span></span></span>
      </span>
      <span id="visorPrompt">Коснитесь визора для бесплатной примерки.</span>`;
    $('shopNote').querySelector('.visorCaption').textContent='Шлем «'+shell+'». Выбрать другой можно на полке «Шлемы». Цена за один визор.';
    const [player,clear,tone]=$('visorViews').querySelectorAll('svg');
    const actor=$('visorPlayer');
    player.nextElementSibling.textContent=Equipment.playerName(id);
    visuals.player(actor,'blue',id);
    function dress(slots){
      dressPlayer(actor,{...getEquipment(),kit:{[id]:slots}},id);
    }
    dress(kit);
    reflectHead(actor,clear);
    function compare(item){
      const tint=item||Equipment.product('visors',worn);
      dress(tint?{...kit,visors:tint.id}:kit);
      tone.parentElement.hidden=!tint;
      if(tint)reflectHead(actor,tone);
      else tone.replaceChildren();
      tone.nextElementSibling.textContent=tint?.name||'';
      $('visorPrompt').hidden=!!item;
    }
    compare();
    return (item,slot)=>{
      compare(item);
      offer('visors',item.id,()=>{
        checkout.hidden=true;checkout.replaceChildren();
        slot.setAttribute('aria-pressed','false');
        compare();slot.focus();
      });
    };
  }
  panel.addEventListener('cancel',event=>{
    const cancel=$('visorCancel');
    if(cancel?.getClientRects().length){event.preventDefault();cancel.click()}
  });
  function showShelf(id,helmet){
    const terrace=id==='terrace';
    const sketch=!panorama.hidden&&id!=='mascot'&&!terrace;
    $('homeReset').hidden=!sketch;
    for(const button of (panorama.hidden?grid:panorama).querySelectorAll('[data-section]'))button.setAttribute('aria-pressed',String(button.dataset.section===(terrace?'fans':id)));
    const rack=$('collection');
    rack.dataset.kind=id;
    const models=id==='lamps'?home.lampCards:id==='practice'?Collection.jerseys:Collection.items[id];
    if(terrace)magnify('Чемпионская фан-зона','data:image/svg+xml;charset=utf-8,'+encodeURIComponent(Equipment.product('terrace',5).art));
    if(id==='mascot')magnify('Талисман «Локо»',panorama.querySelector('img').src);
    // Show the current choice, or a representative close-up before choosing.
    const focus=sketch?models.findLastIndex((item,i)=>home.selected(id,item.id??i)):-1;
    const featured=focus>=0?focus:({fans:3,arena:2,rink:1,lamps:1})[id];
    const enabled=!!Equipment.product(id,0);
    checkout.hidden=true;
    $('shopNote').textContent=id==='mascot'?(getEquipment().owned.includes('mascot:0')?'Шарф и медаль носят по очереди.':'Сначала пригласите медведя «Локо», затем выберите аксессуары.'):id==='practice'?'Форма звена только для тренировок. В матче — красный «Локо».':
      enabled?'Осмотрите вещь. Примерка — в раздевалке после покупки.':'Коллекция для просмотра';
    if(id==='helmets')$('shopNote').textContent='Выберите шлем и откройте «Визоры», чтобы бесплатно примерить стекло.';
    if(sketch)$('shopNote').textContent=id==='lamps'?'Сравните свет маяков у ворот и отражения на льду. Только просмотр.':'Эскиз не сохраняется. '+(id==='rink'?'Совмещайте улучшения без ограничения уровня.':'Выберите вариант.')+' Нажмите ещё раз, чтобы снять.';
    if(id==='arena')$('shopNote').textContent='Выберите любой вариант. На арене видны звёзды, в матче — счёт.';
    if(id==='fans'||terrace){
      const note=$('shopNote'),link=document.createElement('button');
      link.id='fanStand';link.type='button';
      const scarf=new Image();scarf.alt='';
      scarf.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(Equipment.product('terrace',0).art);
      link.append(scarf,terrace?'← Трибуны':'Магазин фан-зоны');
      link.onclick=()=>{showShelf(terrace?'fans':'terrace');$('fanStand').focus({preventScroll:true})};
      note.replaceChildren(link,terrace?'Украшения для домашней арены.':'Зрители · бесплатный эскиз');
    }
    const inspectVisor=id==='visors'?visorBench(helmet):null;
    setCounter(rack,enabled&&!inspectVisor);
    rack.replaceChildren(...models.map((item,index)=>{
      const slot=document.createElement(!enabled&&!sketch?'article':'button');
      slot.className='displaySlot';
      const key=item.id??index;
      const art='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sketch?ArenaArt[id](key,getBalance()):item.art);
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
      if(!sketch||enabled){
        const price=document.createElement('small');
        if(!enabled)price.textContent='Скоро';
        else Equipment.priceTag(slot,price,item,getEquipment().owned.includes(id+':'+item.id),getBalance());
        tag.append(price);
      }
      slot.append(product,tag);
      if(enabled){slot.dataset.kind=id;slot.dataset.model=item.id}
      if(sketch){
        if(index===featured)magnify(item.name,art);
        slot.type='button';
        slot.setAttribute('aria-pressed',String(home.selected(id,key)));
        slot.onclick=()=>{
          home.toggle(id,key,getBalance());
          if(enabled){
            if(home.selected(id,key)||getEquipment().owned.includes(id+':'+key))offer(id,key);
            else checkout.hidden=true;
          }
          magnify(item.name,art);
          [...rack.children].forEach((card,i)=>card.setAttribute('aria-pressed',String(home.selected(id,models[i].id??i))));
        };
      }else if(enabled){
        slot.type='button';
        slot.onclick=()=>{
          for(const card of rack.children)card.setAttribute('aria-pressed',String(card===slot));
          if(terrace)magnify(item.name,art);
          if(inspectVisor)inspectVisor(item,slot);
          else offer(id,item.id);
        };
      }
      return slot;
    }));
    panel.scrollTop=0;
    revealShelf(rack);
  }
  const room=$('locker');
  let rack='sticks',returnFromRoom;
  function openRoom(from,kind='sticks'){
    if(!getEquipment().owned.length){$('clubInfo').querySelector('[data-shop]').click();return}
    returnFromRoom=from;
    checkout.hidden=true;
    const inventory=getInventory();
    rack=!inventory.some(item=>item.kind===kind)?inventory[0]?.kind||kind:kind;
    $('clubInfo').hidden=$('shopShelf').hidden=$('shopCatalog').hidden=true;
    $('plaza').hidden=$('plazaPause').hidden=true;
    $('shop').hidden=room.hidden=false;
    $('plazaBack').hidden=$('shopBack').hidden=true;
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
    // Back restores the original bay; a delivery opens the bay of the chosen item.
    enter(building,null,section,(kind=section)=>openRoom(back,kind));
  }
  const sections={rink:'Лёд',arena:'Табло и свет',terrace:'Фан-зона',mascot:'Талисман',helmets:'Шлемы',visors:'Визоры',gloves:'Перчатки',skates:'Коньки',sticks:'Клюшки',pucks:'Шайба команды',goalie:'Вратарь'};

  $('practiceHook').onclick=()=>{
    selectRack('practice');

    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      $('roomSamples').animate([{transform:'translateY(-12px)',clipPath:'inset(0 0 96%)'},{transform:'none',clipPath:'inset(0)'}],{duration:270,easing:'ease-out'});
    }
  };
  let lastSkater='1';

  function selectRack(kind){
    preview=null;
    if(!getInventory().some(x=>x.kind===kind))return;
    rack=kind;
    if(kind==='goalie')recipient='keeper';
    else if(!Equipment.stock[kind]&&recipient==='keeper')recipient=lastSkater;
    drawRoom();
  }
  function fillBench(){
    for(const [kind,label] of Object.entries(sections)){
      const button=document.createElement('button');button.dataset.bay=kind;
      const img=new Image();img.alt='';
      const caption=document.createElement('span');caption.textContent=label;
      button.append(img,caption);button.onclick=()=>selectRack(kind);
      $('roomBench').append(button);
    }
  }
  let preview=null;
  function isSelected(item){
    return ['practice','pucks','mascot','terrace','rink','arena'].includes(item.kind)?item.equipped:item.player===recipient;
  }
  function tryItem(item){
    const {kind,index,name,slot,player}=item;
    const wallet=getEquipment();
    const takingOff=isSelected(item);
    const selection={kind,index,slot:takingOff?-1:slot,player:recipient};
    const next=clubActions.preview(selection);
    if(!next)return;
    preview=next;
    drawRoom();
    const status=$('roomStatus');
    status.textContent='Примерка · '+name+' ';
    const accept=document.createElement('button');accept.id='wear';
    if(kind==='arena')accept.textContent=takingOff?'Снять':'Установить';
    else accept.textContent=kind==='rink'?(takingOff?'Снять со льда':'Установить'):kind==='terrace'?(takingOff?'Снять с трибуны':'На трибуну'):kind==='mascot'&&!index?(takingOff?'Убрать с трибуны':'На трибуну'):takingOff?'Снять':player?'Передать от '+Equipment.playerName(player):kind==='pucks'?'Выбрать для команды':'Надеть';
    const cancel=document.createElement('button');cancel.textContent='Отмена';
    const restore=()=>{
      preview=null;drawRoom();
      const selector=kind==='sticks'?`[data-slot="${slot}"]`:`[data-model="${index}"]`;
      room.querySelector(selector)?.focus({preventScroll:true});
    };
    cancel.onclick=restore;
    accept.onclick=()=>{
      if(preview!==next||getEquipment()!==wallet)return;
      const error=equip(selection,wallet);
      if(!error)Equipment.apply(getEquipment(),$('ice'),!cup);
      showClub();
      restore();
      if(error){status.textContent=error;return}
      if(kind==='arena')status.textContent=takingOff?'Вернули обычное табло':'Установлено: '+name;
      else status.textContent=(kind==='terrace'?(takingOff?'Снято: ':'На трибуне: ')+name:kind==='mascot'?'На трибуне: '+(next.mascot.includes(0)?'медведь «Локо»':'без талисмана'):(takingOff?'Снято: ':kind==='practice'?'На тренировке: ':'На льду: ')+name);
    };
    status.append(accept,cancel);accept.focus({preventScroll:true});
  }
  function showPurchased(items){
    const list=$('roomSamples');
    for(const item of items){
      const {kind,index,name,player}=item;
      const model=Equipment.product(kind,index);
      const b=document.createElement('button');b.dataset.model=index;
      b.setAttribute('aria-pressed',String(isSelected(item)));
      const img=new Image();img.alt='';img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(model.art);
      const label=document.createElement('span');
      const goal=kind==='rink'&&index===1;
      const short=kind==='arena'?['Крытый каток','Табло','Прожекторы','Арена чемпионов'][index]:goal?'Ворота':name;
      if(short!==name)b.setAttribute('aria-label',name);
      label.textContent=short+(player&&player!==recipient?' · '+Equipment.playerName(player):'');
      b.append(img,label);
      b.onclick=()=>tryItem(item);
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
  function showSquad(wallet,bought){
    const squad=$('roomSquad');
    squad.replaceChildren();
    for(const id of Equipment.roster){
      const model=Equipment.stickFor(wallet,id);
      const button=document.createElement('button');
      const who=Equipment.playerName(id);
      button.setAttribute('aria-label',who+' · '+(Equipment.product('sticks',model)?.name||'Стандартная'));
      button.disabled=!bought.some(x=>Equipment.stock[x.kind]||(x.kind==='goalie')===(id==='keeper'));
      button.title=button.getAttribute('aria-label');
      button.setAttribute('aria-pressed',String(recipient===id));
      button.innerHTML=`<svg viewBox="0 0 50 44" aria-hidden="true">
        <path d="M18 3L6 8 1 26 9 30 13 23V41H37V23L41 30 49 26 44 8 32 3Q25 12 18 3Z" fill="#cf263e" stroke="#061b38" stroke-width="2"/>
        <path d="M14 35H36M4 21L11 24M46 21L39 24" stroke="#f5fcff" stroke-width="3"/>
        <text x="25" y="29" font-size="19" font-weight="900" text-anchor="middle" fill="white">${id==='keeper'?'В':id}</text></svg>`;
      button.onclick=()=>{
        preview=null;recipient=id;
        if(!Equipment.stock[rack]&&(id==='keeper'||rack==='goalie')){
          const available=bought.find(x=>Equipment.stock[x.kind]||(x.kind==='goalie')===(id==='keeper'));
          if(available)rack=available.kind;
        }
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
      for(const item of items.slice(start,start+7)){
        const {slot,index,player,name}=item;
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
        button.onclick=()=>tryItem(item);
        row.append(button);
      }
      stand.append(row);
    }
    list.append(stand);
  }
  function drawRoom(){
    const wallet=getEquipment();
    const actor=$('roomPlayer');
    actor.replaceChildren();
    const keeper=recipient==='keeper';
    if(!keeper)lastSkater=recipient;

    const shown=preview||wallet;
    const bought=getInventory();
    if(!$('roomBench').childElementCount)fillBench();
    for(const button of $('roomBench').children){
      const kind=button.dataset.bay;
      button.setAttribute('aria-pressed',String(kind===rack));
      const owned=bought.filter(x=>x.kind===kind);
      button.hidden=!owned.length;
      const model=owned.find(x=>kind==='pucks'?x.index===shown.pucks:x.player===recipient)||owned[0];
      const img=button.firstChild;
      img.hidden=!model;
      button.classList.toggle('unfilled',!model);
      if(!model){img.removeAttribute('src');continue}
      const source=Equipment.stock[kind]?illustration(kind,model.index):
        'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(Equipment.product(kind,model.index).art);
      if(img.getAttribute('src')!==source)img.src=source;
    }
    const bear=rack==='mascot',terrace=rack==='terrace',rink=rack==='rink',stadium=rack==='arena';
    const teamBay=bear||terrace||rink||stadium;
    $('roomSquad').hidden=teamBay;
    $('roomStage').classList.toggle('bearRoom',teamBay);
    $('roomStage').querySelector('svg').setAttribute('aria-label',stadium?'Примерка табло и света':rink?'Примерка на льду':terrace?'Украшения трибуны':bear?'Талисман':'Игрок в раздевалке');
    if(stadium){
      const image=document.createElementNS(actor.namespaceURI,'image');
      const card=StadiumArt.card(shown.arena??-1,getBalance());
      image.setAttribute('href','data:image/svg+xml;charset=utf-8,'+encodeURIComponent(card));
      image.setAttribute('x',-88);image.setAttribute('y',-81);
      image.setAttribute('width',188);image.setAttribute('height',84);
      actor.append(image);
    }
    if(rink){
      const model=visuals.rinkPreview('locker-');
      model.setAttribute('data-rink',(shown.rink||[]).join(' '));
      model.setAttribute('x',-94);model.setAttribute('y',-76);
      model.setAttribute('width',200);model.setAttribute('height',68);
      actor.append(model);
    }
    if(terrace){
      for(const i of shown.terrace||[]){
        const item=document.createElementNS('http://www.w3.org/2000/svg','image');
        item.setAttribute('href','data:image/svg+xml;charset=utf-8,'+encodeURIComponent(Equipment.product('terrace',i).art));
        item.setAttribute('x',-78+(i%3)*55);item.setAttribute('y',-78+Math.floor(i/3)*46);
        item.setAttribute('width',54);item.setAttribute('height',34);actor.append(item);
      }
    }
    if(bear){
      const mascot=document.createElementNS('http://www.w3.org/2000/svg','image');
      mascot.setAttribute('href','data:image/svg+xml;charset=utf-8,'+encodeURIComponent(Collection.mascot(shown.mascot)));
      mascot.setAttribute('x',-48);mascot.setAttribute('y',-94);
      mascot.setAttribute('width',96);mascot.setAttribute('height',106);actor.append(mascot);
    }
    for(const part of $('roomStage').querySelectorAll('[data-part]')){
      const kind=keeper&&!Equipment.stock[part.dataset.part]?'goalie':part.dataset.part;
      part.hidden=teamBay||!bought.some(x=>x.kind===kind);
      part.setAttribute('aria-label','Выбрать: '+sections[kind]);
      part.onclick=()=>selectRack(kind);
    }
    if(!teamBay){
      visuals.player(actor,keeper?'keeper':'blue',keeper?'1':recipient);
      dressPlayer(actor,shown,recipient,true);
      // The stock shell stays on the rack between fittings, never off on the ice.
      const fit=Equipment.outfit(shown,recipient);
      const protectedHead=keeper ? rack==='goalie'||fit.mask||fit.set :
        rack==='helmets'||rack==='visors'||fit.helmets||fit.visors;
      if(!protectedHead)actor.querySelector('.iw-helmet').setAttribute('display','none');
    }
    const lens=$('visorMirror');
    lens.toggleAttribute('hidden',rack!=='visors'||keeper);
    lens.replaceChildren();
    if(!lens.hasAttribute('hidden')){
      reflectHead(actor,lens);
      lens.setAttribute('aria-label','Крупный план: '+(Equipment.outfit(shown,recipient).visors?.name||'Штатное стекло'));
    }
    $('practiceHook').hidden=!bought.some(x=>x.kind==='practice');
    $('lockerPuck').setAttribute('href',Equipment.puckHref(shown,$('ice')));
    const personal=Equipment.product('sticks',Equipment.stickFor(shown,recipient))?.name;
    if(stadium)$('roomKit').textContent=(preview?'В эскизе: ':'Арена: ')+(Equipment.product('arena',shown.arena)?.name||'Обычное табло');
    else $('roomKit').textContent=rink?(preview?'Лёд · В эскизе: ':'Лёд · Установлено: ')+(shown.rink?.length||0):terrace?'Фан-зона · На трибуне: '+(shown.terrace?.length||0):bear?(shown.mascot?.includes(0)?'Медведь · На трибуне':'Медведь · В раздевалке'):Equipment.playerName(recipient)+' · '+(personal||'Базовая клюшка');
    if(!teamBay)showSquad(wallet,bought);
    const list=$('roomGear'),status=$('roomStatus');
    list.replaceChildren();
    const kind=rack;
    const items=bought.filter(item=>item.kind===kind);
    const training=kind==='practice';
    $('roomSection').textContent=training?'Форма звена · Только тренировки':sections[kind];
    $('practiceHook').setAttribute('aria-pressed',String(training));
    $('roomSamples').classList.toggle('trainingRail',training);
    $('roomSamples').replaceChildren();
    $('roomSamples').hidden=!!Equipment.stock[kind]||!items.length;
    status.textContent='Пока нет покупок в этом разделе.';
    if(!items.length)return;
    if(!Equipment.stock[kind]){
      status.textContent=stadium?'Выберите одно оформление. Повторная установка бесплатна.':rink?'Выберите улучшение, чтобы установить или снять.':terrace?'Выберите украшение для трибуны.':bear?'Выберите медведя или его аксессуар.':kind==='visors'?'Нажмите на визор для примерки. На надетый — чтобы снять.':'Выберите вещь для примерки.';
      showPurchased(items);return;
    }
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
    for(const item of items){
      const {name,index,equipped}=item;
      const button=document.createElement('button');
      button.setAttribute('aria-pressed',String(equipped));
      const img=new Image();
      img.alt='';img.src=illustration(kind,index);
      const caption=document.createElement('span');
      caption.textContent=name;
      button.append(img,caption);
      button.dataset.model=index;
      button.onclick=()=>tryItem(item);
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
    clearEntrance();
    plaza?.arrival(false);
    room.hidden=true;
    preview=null;
    panel.querySelectorAll('.deliveryFlight').forEach(el=>el.remove());

    $('shop').hidden=true;
    $('clubInfo').hidden=false;
  });
  document.addEventListener('ice:square',event=>{
    arriving=true;
    document.querySelector('main').hidden=true;
    try{history.replaceState({...history.state,onIce:false,junior:false},'')}catch{}
    openSquare();
    $('plaza').shadowRoot.querySelector('[data-id="'+event.detail+'"]').focus({preventScroll:true});
  });
  if(arriving)openSquare();
  if(location.hash==='#locker'){openClub();$('clubLocker').click()}
  if(location.hash==="#shop") document.querySelector("header [data-shop]").click();
})();
