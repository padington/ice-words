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
  const goalieFit={pads:null,mitt:null};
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
    if(goalieFit.pads)for(const pad of player.querySelectorAll('.iw-legs>g>g'))pad.innerHTML=goalieFit.pads.field;
    const mitt=player.querySelector('.iw-mitt');
    if(goalieFit.mitt)mitt.innerHTML=goalieFit.mitt.field;
    save.onclick=()=>{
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
    const selected=keeper?goalieFit:outfit;
    mirror.classList.toggle('keeper-fit',keeper);
    save.hidden=!keeper;
    ice.setAttribute('aria-label',keeper?'Вратарь на примерке':'Примерка на звене Локомотива');
    ice.innerHTML=keeper?`<rect width="438" height="113" rx="16" fill="url(#snow)"/>
      <defs><pattern id="fit-net" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 0L10 10M10 0L0 10" stroke="#8faaba" fill="none"/></pattern></defs>
      <ellipse cx="311" cy="94" rx="106" ry="18" fill="#85cff7"/>
      <path d="M243 92V19Q243 10 252 10H368Q377 10 377 19V92Z" fill="url(#fit-net)" stroke="#cf3447" stroke-width="5"/>
      <path class="fit-lane" stroke="#1977b5" stroke-width="3" stroke-dasharray="8 7" fill="none" d="M43 62L260 74"/>
      <g class="lineup"></g><g class="fit-puck" transform="translate(43 62)"><ellipse rx="8" ry="5" fill="#081124"/><ellipse cy="-2" rx="7" ry="3" fill="#344151"/></g>` : skaterIce;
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
  mirror.querySelector('button').onclick=()=>{const set=$('collection').dataset.kind==='goalie'?goalieFit:outfit;for(const key of Object.keys(set))set[key]=null;tryOn()};
  function showShelf(id){
    for(const button of grid.children)button.setAttribute('aria-pressed',String(button.dataset.section===id));
    const rack=$('collection');
    rack.dataset.kind=id;
    mirror.hidden=id!=='goalie'&&!Object.hasOwn(outfit,id);
    $('shopNote').textContent=(mirror.hidden?'':'Нажмите на модель для примерки. ')+'Ваш уровень: '+Equipment.levelFor(playedGames())+' · Цены предварительные, покупка пока недоступна.';
    rack.replaceChildren(...Collection.items[id].map(item=>{
      const enabled=!mirror.hidden&&(id!=='goalie'||item.slot);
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
      label.textContent=item.name+(id==='goalie'&&!enabled?' · Эскиз':'');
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
        slot.onclick=()=>{set[key]=set[key]===item?null:item;tryOn()};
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
