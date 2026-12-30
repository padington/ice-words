// First-floor economy: earned stars buy gear; completed games only measure progress.
window.Equipment = (()=>{
  // The ID in kind:ID also selects the original price, SVG item and rink drawing.
  // Only the order of models on the shelf follows the source rows.
  const prices=[25,25,100,150,250,350,500,700,1100,1600];
  function supplies(kind,label,rows){
    const byId=[];
    const models=rows.map(([id,name])=>{
      if(!Number.isInteger(id)||!prices[id])throw Error('Invalid product ID: '+kind+':'+id);
      if(byId[id])throw Error('Duplicate product ID: '+kind+':'+id);
      const item=Object.freeze({id,name,price:prices[id]});
      byId[id]=item;
      return item;
    });
    // Workshop controls still read names[ID], not shelf positions.
    return {label,models,byId:Object.freeze(byId),names:byId.map(item=>item.name)};
  }
  const stock={
    sticks:supplies('sticks','Клюшки',[
      [0,'Красная молния'],[1,'Синий лёд'],[2,'Кислота'],[3,'Карбон'],[4,'Тигр'],
      [5,'Полярная'],[6,'Огненная'],[7,'Электро'],[8,'Северное сияние'],[9,'Золотая']
    ]),
    pucks:supplies('pucks','Шайбы',[
      [0,'Апельсин'],[1,'Лайм'],[2,'Рубин'],[3,'Снежинка'],[4,'Мишень'],
      [5,'Неон'],[6,'Ледяная'],[7,'Метеорит'],[8,'Молния'],[9,'Галактика']
    ])
  };
  const levelFor=games=>Math.min(20,Math.floor((1+Math.sqrt(1+8*games))/2));
  function clubProgress(count){
    const level=levelFor(count),floor=level*(level-1)/2;
    return {level,done:level===20?level:count-floor,left:level===20?0:floor+level-count};
  }
  const empty=()=>({coins:0,owned:[],sticks:-1,pucks:-1});
  const valid=w=>!!w&&Number.isSafeInteger(w.coins)&&w.coins>=0&&Array.isArray(w.owned)&&
    Number.isSafeInteger(w.spentStars??0)&&(w.spentStars??0)>=0&&
    w.owned.every(key=>typeof key==='string'&&/^[a-z]+:(0|[1-9]\d?)$/.test(key)&&product(key.split(':')[0],Number(key.split(':')[1])))&&validKit(w)&&
    validMascot(w)&&validTerrace(w)&&
    (w.practice===undefined||w.practice===-1||Number.isInteger(w.practice)&&w.owned.includes('practice:'+w.practice))&&
    Object.keys(stock).every(k=>w[k]===-1||Number.isInteger(w[k])&&w.owned.includes(k+':'+w[k]))&&validRack(w);
  // The attack shuffles positions every play. Bind equipment to shirt numbers.
  const roster=['1','2','3','4','9','keeper'];
  const playerName=id=>id==='keeper'?'Вратарь':id==='9'?'Буллит · № 9':'№ '+id;
  function stickRack(w){
    if(w.stickRack)return w.stickRack;
    // Each legacy unlock is one stick, not a free copy for every skater.
    return stock.sticks.byId.flatMap(({id:model})=>w.owned.includes('sticks:'+model)
      ?[{model,player:w.sticks===model?'1':null}]:[]);
  }
  function stickFor(w,id){
    if(!w.owned)return w.sticks; // workshop preview, not a saved club
    return stickRack(w).find(s=>s.player===id)?.model??-1;
  }
  function validRack(w){
    if(w.stickRack===undefined)return true;
    if(!Array.isArray(w.stickRack))return false;
    const players=new Set();
    for(const s of w.stickRack){
      if(!s||!Number.isInteger(s.model)||!w.owned.includes('sticks:'+s.model))return false;
      if(s.player===null)continue;
      if(!roster.includes(s.player)||players.has(s.player))return false;
      players.add(s.player);
    }
    return stickFor(w,'1')===w.sticks&&stock.sticks.byId.every(({id})=>
      !w.owned.includes('sticks:'+id)||w.stickRack.some(s=>s.model===id));
  }
  function validTerrace(w){
    const placed=w.terrace===undefined?[]:w.terrace;
    return Array.isArray(placed)&&new Set(placed).size===placed.length&&
      placed.every(i=>Number.isInteger(i)&&w.owned.includes('terrace:'+i));
  }
  function validMascot(w){
    const worn=w.mascot??[];
    return Array.isArray(worn)&&new Set(worn).size===worn.length&&
      (!w.owned.some(k=>k.startsWith('mascot:'))||w.owned.includes('mascot:0'))&&
      worn.every(i=>Number.isInteger(i)&&w.owned.includes('mascot:'+i))&&!(worn.includes(2)&&worn.includes(3));
  }
  function inventory(w){
    const sticks=stickRack(w).map(({model,player},slot)=>({kind:'sticks',index:model,slot,player,
      name:product('sticks',model).name,equipped:player!==null}));
    const pucks=stock.pucks.byId.flatMap(({name,id:index})=>w.owned.includes('pucks:'+index)
      ?[{kind:'pucks',index,name,equipped:w.pucks===index}]:[]);
    const {byId}=window.Collection;
    const gear=wearable.flatMap(kind=>byId[kind].flatMap(({name,id:index})=>{
      if(!w.owned.includes(kind+':'+index))return [];
      const player=holder(w,kind,index);
      return [{kind,index,name,player,equipped:!!player}];
    }));
    const shirts=byId.practice.flatMap(({name,id:index})=>w.owned.includes('practice:'+index)
      ?[{kind:'practice',index,name,equipped:w.practice===index}]:[]);
    const mascot=byId.mascot.flatMap(({name,id:index})=>w.owned.includes('mascot:'+index)
      ?[{kind:'mascot',name,index,equipped:!!w.mascot?.includes(index)}]:[]);
    const terrace=byId.terrace.flatMap(({name,id:index})=>w.owned.includes('terrace:'+index)
      ?[{kind:'terrace',name,index,equipped:!!w.terrace?.includes(index)}]:[]);
    return [...sticks,...pucks,...gear,...shirts,...mascot,...terrace];
  }
  // A locker action identifies a particular slot. It can never charge the club.
  function issue(w,slot,player){
    if(!valid(w)||!roster.includes(player)||!Number.isInteger(slot))return null;
    const rack=stickRack(w);
    if(slot< -1||slot>=rack.length)return null;
    const next=rack.map((s,n)=>n===slot?{...s,player}:s.player===player?{...s,player:null}:s);
    return {...w,stickRack:next,sticks:next.find(s=>s.player==='1')?.model??-1};
  }
  const wearable=['visors','helmets','gloves','skates','goalie'];
  function product(kind,id){
    if(typeof kind!=='string'||!Number.isInteger(id)||id<0)return null;
    const models=Object.hasOwn(stock,kind)?stock[kind].byId:window.Collection?.byId[kind];
    return models?.[id]||null;
  }
  function validKit(w){
    if(w.kit===undefined)return true;
    if(!w.kit||typeof w.kit!=='object'||Array.isArray(w.kit))return false;
    const assigned=new Set();
    for(const [id,slots] of Object.entries(w.kit)){
      if(!roster.includes(id)||!slots||typeof slots!=='object'||Array.isArray(slots))return false;
      for(const [slot,index] of Object.entries(slots)){
        const kind=id==='keeper'?'goalie':slot;
        const model=product(kind,index),key=kind+':'+index;
        if(!wearable.includes(kind)||!model||(model.slot||kind)!==slot||assigned.has(key)||!w.owned.includes(key))return false;
        assigned.add(key);
      }
    }
    return true;
  }
  function outfit(w,id){
    const result={};
    for(const [slot,index] of Object.entries(w.kit?.[id]||{}))result[slot]=product(id==='keeper'?'goalie':slot,index);
    return result;
  }
  function holder(w,kind,index){
    const slot=product(kind,index)?.slot||kind;
    return roster.find(id=>w.kit?.[id]?.[slot]===index);
  }
  // Purchase only adds inventory. Wearing and transferring are separate free actions.
  function purchase(w,balance,kind,index){
    const item=product(kind,index);
    if(!valid(w)||!item||!Number.isSafeInteger(balance)||balance<item.price)return null;
    const key=kind+':'+index,owned=w.owned.includes(key);
    const next={...w,spentStars:(w.spentStars||0)+item.price,owned:owned?w.owned:[...w.owned,key]};
    if(kind==='sticks'){
      const rack=stickRack(w);
      if(rack.some(s=>s.model===index&&!s.player)||rack.filter(s=>s.model===index).length>=roster.length)return null;
      next.stickRack=[...rack,{model:index,player:null}];
    }else if(owned)return null;
    return valid(next)?next:null;
  }
  function wear(w,kind,index,id){
    if(!valid(w)||!roster.includes(id)||!w.owned.includes(kind+':'+index))return null;
    if(kind==='terrace'){
      const placed=new Set(w.terrace);
      if(!placed.delete(index))placed.add(index);
      return {...w,terrace:[...placed]};
    }
    if(kind==='mascot'){
      const worn=new Set(w.mascot);
      if(!worn.delete(index)){
        if(index===2||index===3)worn.delete(5-index);
        worn.add(index);
        worn.add(0);
      }
      return {...w,mascot:[...worn]};
    }
    if(kind==='practice')return {...w,practice:w.practice===index?-1:index};
    if(kind==='pucks')return {...w,pucks:w.pucks===index?-1:index};
    if(!wearable.includes(kind)||(kind==='goalie')!==(id==='keeper'))return null;
    const slot=product(kind,index).slot||kind,owner=holder(w,kind,index);
    const kit={...w.kit};
    if(owner){kit[owner]={...kit[owner]};delete kit[owner][slot]}
    if(owner!==id){
      kit[id]={...kit[id],[slot]:index};
      if(kind==='goalie'&&slot!=='set')delete kit[id].set;
    }
    return {...w,kit};
  }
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
  return {show,priceTag,inventory,roster,playerName,stickFor,stickRack,issue,levelFor,clubProgress,empty,valid,product,purchase,wear,holder,outfit,dress,star,puckHref,apply,prices,stock};
})();
