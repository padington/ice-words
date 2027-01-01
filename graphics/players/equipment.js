// Shop and rink adapter. Shelves can move; neither the ID index nor the wallet moves with them.
window.Equipment = (()=>{
  const {stickFor}=Wardrobe;
  function supplies(kind,label){
    const byId=Catalogue.byId[kind];
    // Workshop controls read names[ID], not shelf positions.
    return {label,models:Catalogue.shelves[kind].slice(),byId,names:byId.map(item=>item.name)};
  }
  const stock={sticks:supplies('sticks','Клюшки'),pucks:supplies('pucks','Шайбы')};
  function product(kind,id){
    const model=Catalogue.product(kind,id);
    return model&&(window.Collection?.byId[kind]?.[id]||model);
  }
  const outfit=(w,id)=>Wardrobe.outfit(w,id,product);
  // Preserve each live joint (and its animation) when swapping artwork mid-training.
  const original=new WeakMap();
  function dress(g,w,id,training=false){
    const fit=outfit(w,id);
    function paint(selector,art){
      for(const node of g.querySelectorAll(selector)){
        if(!original.has(node))original.set(node,node.innerHTML);
        node.innerHTML=art||original.get(node);
      }
    }
    if(id==='keeper'){
      const {set,mask,mitt,pads}=fit;
      paint('.iw-legs>g>g',set?.parts?.pads||pads?.field);
      paint('.iw-mitt',set?.parts?.mitt||mitt?.field);
      paint('.iw-helmet',(set||mask)?.field);
      paint('.iw-grip',set?.parts?.blocker);
    }else{
      paint('.iw-jersey',training&&product('practice',w.practice)?.field);
      paint('.iw-helmet',fit.helmets?.field);
      if(fit.visors){
        const glass=g.querySelector('.iw-helmet [data-glass]');
        if(glass)glass.outerHTML=fit.visors.field;
      }
      paint('.iw-glove > g',fit.gloves?.field);
      paint('.iw-grip > g',fit.gloves?.grip);
      paint('.iw-foot > g,.iw-lead > g',fit.skates?.field);
    }
    window.visuals.fitStick(g,stickFor(w,id));
  }
  const star=`<svg class="goldStar" viewBox="0 0 32 32" width="21" height="21" role="img" aria-label="звёзд" style="vertical-align:middle;filter:drop-shadow(0 2px 1px #6d360e80)"><path d="M16 2L20 11 30 12 23 19 25 29 16 24 7 29 9 19 2 12 12 11Z" fill="#ffb517" stroke="#fff0a2" stroke-width="2" stroke-linejoin="round"/><path fill="#fff3a0" d="M16 3V16L4 13 13 12Z"/><path fill="#ec8218" d="M16 16L28 13 22 19 24 27Z"/></svg>`;
  // The rink and the keeper reference the same puck, without duplicating its ice shadow.
  function initPuck(ice){
    ice.querySelector('defs').insertAdjacentHTML('beforeend',`<radialGradient id="rubberTop" cx=".32" cy=".18" r=".87">
  <stop stop-color="#465368"/><stop offset=".54" stop-color="#202939"/><stop offset="1" stop-color="#0a101e"/>
</radialGradient>
<linearGradient id="rubberWall">
  <stop stop-color="#080d16"/><stop offset=".19" stop-color="#344152"/><stop offset=".45" stop-color="#141b26"/><stop offset=".86" stop-color="#040710"/><stop offset="1" stop-color="#212737"/>
</linearGradient>
<pattern id="puckKnurl" width="2.6" height="2.6" patternUnits="userSpaceOnUse">
  <path d="M0 0L2.6 2.6M0 2.6L2.6 0" stroke="#afc9db" stroke-opacity=".29" stroke-width=".42"/>
</pattern>
<radialGradient id="puckContact"><stop stop-color="#071733" stop-opacity=".8"/><stop offset="1" stop-color="#245880" stop-opacity="0"/></radialGradient>
<g id="plainPuck"><path d="M-15 -2V4A15 6.7 0 0 0 15 4V-2" fill="url(#rubberWall)" stroke="#080d18" stroke-width="1.2"/>
    <path d="M-14.7 -2V4A14.7 6 0 0 0 14.7 4V-2" fill="url(#puckKnurl)"/>
    <ellipse cy="-2" rx="15" ry="7.2" fill="url(#rubberTop)" stroke="#080d18" stroke-width="1.2"/>
    <path d="M-13.5 -3Q-11 -8 1 -8.2" stroke="#daefff" opacity=".8" stroke-width=".85" stroke-linecap="round" fill="none"/>
  </g>
<g id="matchPuck"><use id="puckSkin" href="#plainPuck"/></g>`);
    ice.querySelector('#dribble').innerHTML=`<ellipse cx="2" cy="8" rx="21" ry="7" fill="url(#puckContact)"/>
  <ellipse cy="7" rx="14" ry="4.8" fill="#082442" opacity=".38"/>
  <use href="#matchPuck"/>`;
  }
  // Reuse the actual shop illustrations, minus the shelf and slot positions.
  function loadPucks(ice){
    const template=document.createElement('template');
    template.innerHTML=window.lokoArt.pucks;
    const art=template.content.querySelector('svg'),defs=ice.querySelector('defs');
    for(const id of ['p_side','p_body','p_slice','p_ice','p_star'])defs.append(art.querySelector('#'+id));
    stock.pucks.byId.forEach(({id:i})=>{
      const item=art.querySelector('#item-'+i);
      item.id='rinkPuck'+i;
      item.setAttribute('transform','translate(0 1) scale(.24 .20)');
      defs.append(item);
    });
  }
  // Reserve the straight part of the far board (y < 38). The mascot owns x=311…357.
  // The layer is a sibling of #dots: changing rink width rebuilds #dots, not club art.
  function dressTerrace(w,ice){
    const rail=ice.querySelector('#clubTerrace');
    if(!rail)return;
    const placed=new Set(w.terrace);
    const art=[];
    function hang(index,x,y,width,height){
      if(!placed.has(index)||!w.owned?.includes('terrace:'+index))return;
      const image=document.createElementNS(ice.namespaceURI,'image');
      image.dataset.terrace=index;
      for(const [key,value] of Object.entries({x,y,width,height}))image.setAttribute(key,value);
      image.setAttribute('href','data:image/svg+xml;charset=utf-8,'+encodeURIComponent(product('terrace',index).art));
      art.push(image);
    }
    for(const mirror of [false,true]){
      hang(1,mirror?661:83,1,56,35);
      hang(4,mirror?596:140,1,64,36);
      hang(0,mirror?536:206,0,58,36);
      hang(2,mirror?489:265,5,46,30);
    }
    hang(3,371,1,56,35);
    hang(5,437,0,52,35);
    rail.replaceChildren(...art);
  }
  function apply(w,ice,training=false){
    dressTerrace(w,ice);
    // All match controllers own the same live text. Only paint its frame.
    const score=ice.ownerDocument?.getElementById('cupScore');
    if(score){
      if(w.arena>=0&&w.owned?.includes('arena:'+w.arena)){
        score.dataset.stadium=w.arena;
        score.style.backgroundImage='url("data:image/svg+xml;charset=utf-8,'+encodeURIComponent(StadiumArt.match(w.arena))+'")';
      }else{
        delete score.dataset.stadium;
        score.style.removeProperty('background-image');
      }
    }
    // Only confirmed selections reach the live rink. Rebuilding goals cannot lose the skin.
    ice.setAttribute('data-rink',(w.rink||[]).join(' '));
    const mascot=ice.querySelector('#clubMascot');
    if(mascot){
      if(w.mascot?.includes(0))mascot.setAttribute('href','data:image/svg+xml;charset=utf-8,'+encodeURIComponent(window.Collection.mascot(w.mascot)));
      else mascot.removeAttribute('href');
    }
    for(const player of ice.querySelectorAll('.club-skater')){
      if(w.owned)dress(player,w,player.dataset.player,training);
      else window.visuals.fitStick(player,w.sticks);
    }
    if(!ice.querySelector('#matchPuck'))initPuck(ice);
    ice.querySelector('#puckSkin').setAttribute('href',puckHref(w,ice));
  }
  function puckHref(w,ice){
    if(w.pucks>=0&&!ice.querySelector('#rinkPuck0'))loadPucks(ice);
    return w.pucks>=0?'#rinkPuck'+w.pucks:'#plainPuck';
  }
  function starCount(n){
    const unit=n%10,teen=n%100>=11&&n%100<=14;
    return n+' '+(teen?'звёзд':unit===1?'звезда':unit>=2&&unit<=4?'звезды':'звёзд');
  }
  // Both the SVG counter and the wooden shelves use the same receipt.
  function priceTag(button,tag,item,owned,balance){
    const missing=owned?0:Math.max(0,item.price-balance);
    tag.innerHTML=owned?'✓ Куплено':item.price+' '+star;
    if(missing){
      const extra=document.createElement('b');extra.className='shortfall';
      extra.innerHTML='Ещё '+missing+' '+star;
      tag.append(extra);
    }
    const text=item.name+' · '+(owned?'Куплено':item.price+' ★'+(missing?' · Ещё '+missing+' ★':''));
    button.setAttribute('aria-label',text.replace(/(\d+) ★/g,(_,n)=>starCount(Number(n))));
    return text;
  }
  function show(host,account=null){
    const root=host.shadowRoot||host.attachShadow({mode:'open'});
    root.innerHTML=`<style>
      :host{display:block;max-width:960px;margin:auto;color:white;font:600 15px system-ui}
      *{box-sizing:border-box}nav{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:8px 0 12px}
      button,select{cursor:pointer;font:inherit;color:white;background:#173557;border:1px solid #416380;border-radius:10px;min-height:44px;padding:5px 12px;touch-action:manipulation}
      button[aria-pressed=true]{background:#a6f8e3;color:#112941}label{margin-left:auto;color:#ffe49d}select{padding:3px}
      section{position:relative;container-type:inline-size;isolation:isolate;border-radius:12px;overflow:hidden}
      section>svg{display:block;width:100%;height:auto}
      .slot{position:absolute;width:18.75%;height:42%;transform:translate(-50%,-38%);background:none;border:2px solid transparent;border-radius:12px;padding:0;display:flex;justify-content:center;align-items:flex-end;min-height:0}
      .slot:is(:focus-visible,:hover){border-color:#ffe399}.slot span{background:#0b243d;color:#affeea;padding:.29em .65em;border-radius:1em;font-size:clamp(9px,1.72cqw,17px);white-space:nowrap}
      output{display:block;text-align:center;color:#c9e7fa;padding:10px 2px;min-height:42px}
      @media(max-width:560px){:host{font-size:12px}nav button,select{padding:5px}.slot span{font-size:2cqw;padding:2px}}
      .slot span{padding:2px 5px;border-radius:6px;line-height:1.2;text-align:center}
      .shortfall{display:block;margin:2px -4px -1px;padding:1px 3px;border-radius:4px;background:linear-gradient(#ffe2a0,#ffb647);color:#472300;font-size:.94em}
      @media(max-width:560px){.slot span{font-size:clamp(9px,2.55cqw,13px)}.shortfall{font-size:inherit}.slot .goldStar{width:1em;height:1em}}
      .slot[data-owned] span{color:white;background:#18715d}.slot[data-equipped]{border-color:#95fce3}
      .controls{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;margin-bottom:6px}
      button[disabled]{opacity:.75;cursor:default}.controls button:not([disabled]){color:#132844;background:#a6f8e3}
      .goldStar{width:1.25em;height:1.25em}button[hidden]{display:none}
    </style><nav aria-label="Витрины"><button data-kind="sticks">Клюшки</button><button data-kind="pucks">Шайбы</button></nav><section></section><output aria-live="polite"></output>`;
    const shelf=root.querySelector('section'),note=root.querySelector('output');
    const departments=account?.grid||root.querySelector('nav');
    if(account?.grid)root.querySelector('nav').remove();
    let kind=account?.initialKind||'sticks';
    function render(){
      const {models}=stock[kind];
      const wallet=account?.read();
      account?.clear();
      departments.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));
      shelf.innerHTML=window.lokoArt[kind];
      shelf.firstElementChild.setAttribute('aria-hidden','true');
      models.forEach((item,i)=>{
        const {id,name}=item,x=112+i%5*184,y=124+Math.floor(i/5)*200;
        shelf.querySelector('#item-'+id).setAttribute('transform',`translate(${x} ${y})`);
        const slot=document.createElement('button');
        slot.className='slot';slot.style.left=`${x/9.6}%`;slot.style.top=`${y/4.5}%`;
        const owned=wallet?.owned.includes(kind+':'+id);
        slot.toggleAttribute('data-owned',!!owned);
        const tag=document.createElement('span');slot.append(tag);
        tag.textContent=name;
        const status=wallet?priceTag(slot,tag,item,owned,account.balance()):name;
        slot.onclick=()=>{
          note.textContent=status;
          for(const b of shelf.querySelectorAll('.slot'))b.toggleAttribute('data-equipped',b===slot);
          account?.offer(kind,id);
        };
        shelf.append(slot);
      });
      account?.revealShelf?.(shelf);
      note.textContent='Выберите вещь. Покупка отправится в раздевалку.';
    }
    departments.querySelectorAll('[data-kind]').forEach(tab=>tab.onclick=()=>{kind=tab.dataset.kind;render()});
    render();
  }
  return {...Wardrobe,show,priceTag,product,outfit,dress,star,puckHref,apply,prices:Catalogue.prices,stock};
})();
