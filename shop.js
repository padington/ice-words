(() => {
  'use strict';
  const names={skates:'Коньки',kits:'Соперники',goalie:'Вратарь',badges:'Символика',legends:'Легенды'};
  const panel=$('profile'), title=$('shopTitle'), grid=$('shopGrid');
  const buildings=[['rink','arena'],['sticks','pucks'],['helmets','goalie'],['skates','kits'],['fans','badges'],['goals','legends']];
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
    const back=()=>{square();door.focus()};
    if(i===1){
      $('shopCatalog').hidden=false;
      $('equipment').hidden=false;
      Equipment.show($('equipment'),Equipment.levelFor(playedGames()),false,{
        read:()=>club.wallet,commit:equipItem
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
      showShelf(buildings[i][0]);
    }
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
    }
  }
  mirror.querySelector('button').onclick=()=>{outfit.kits=outfit.skates=null;tryOn()};
  function showShelf(id){
    for(const button of grid.children)button.setAttribute('aria-pressed',String(button.dataset.section===id));
    const rack=$('collection');
    rack.dataset.kind=id;
    const gallery=id==='kits';
    mirror.hidden=!Object.hasOwn(outfit,id);
    $('shopNote').textContent=gallery?'Форма соперников · Выберите комплект для просмотра':
      (id==='skates'?'Нажмите на пару для примерки. ':'')+'Ваш уровень: '+Equipment.levelFor(playedGames())+' · Цены предварительные, покупка пока недоступна.';
    rack.replaceChildren(...Collection.items[id].map(item=>{
      const slot=document.createElement(mirror.hidden?'article':'button');
      slot.className='displaySlot';
      const art='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(item.art);
      const img=()=>{const image=new Image();image.alt='';image.src=art;return image};
      const product=document.createElement('div');
      product.className='product';
      const beam=document.createElement('i');
      beam.className='beam';
      product.append(beam);
      if(id==='skates')product.append(img());
      product.append(img());
      const tag=document.createElement('div');
      tag.className='shelfTag';
      const label=document.createElement('strong');
      label.textContent=item.name;
      tag.append(label);
      if(!gallery){
        const price=document.createElement('small');
        price.textContent=Collection.terms(item);
        tag.append(price);
      }
      slot.append(product,tag);
      if(!mirror.hidden){
        slot.type='button';
        slot.dataset.kind=id;
        slot.dataset.item=item.name;
        slot.onclick=()=>{outfit[id]=outfit[id]===item?null:item;tryOn()};
      }
      return slot;
    }));
    if(!mirror.hidden)tryOn();
    panel.scrollTop=0;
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
