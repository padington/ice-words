// First-floor economy: unlock by completed games, purchase with club coins.
window.Equipment = (()=>{
  const stock={
    sticks:{label:'Клюшки',names:['Красная молния','Синий лёд','Кислота','Карбон','Тигр','Полярная','Огненная','Электро','Северное сияние','Золотая'],levels:[1,1,2,3,5,6,7,8,10,15]},
    pucks:{label:'Шайбы',names:['Апельсин','Лайм','Рубин','Снежинка','Мишень','Неон','Ледяная','Метеорит','Молния','Галактика'],levels:[1,1,2,3,5,6,7,8,12,16]}
  };
  const levelFor=games=>Math.min(20,Math.floor((1+Math.sqrt(1+8*games))/2));
  const prices=[25,25,100,150,250,350,500,700,1100,1600];
  const reward=answers=>10+5*answers;
  const empty=()=>({coins:0,owned:[],sticks:-1,pucks:-1});
  const valid=w=>!!w&&Number.isSafeInteger(w.coins)&&w.coins>=0&&Array.isArray(w.owned)&&
    w.owned.every(key=>/^(sticks|pucks):[0-9]$/.test(key))&&
    Object.keys(stock).every(k=>w[k]===-1||Number.isInteger(w[k])&&w.owned.includes(k+':'+w[k]));
  // Project ownership onto the catalogue, not the currently equipped slots.
  function inventory(wallet){
    const owned=new Set(wallet.owned);
    return Object.entries(stock).flatMap(([kind,{names}])=>names.flatMap((name,index)=>
      owned.has(kind+':'+index)?[{kind,index,name,equipped:wallet[kind]===index}]:[]));
  }
  // Return a new wallet so failed saves can never charge or equip a purchase.
  function select(w,level,kind,i){
    if(!valid(w)||!Object.hasOwn(stock,kind)||!Number.isInteger(i)||i< -1||i>=prices.length)return null;
    if(i===-1)return {...w,[kind]:-1};
    if(!Number.isInteger(level)||level<stock[kind].levels[i])return null;
    const key=kind+':'+i;
    if(w.owned.includes(key))return {...w,[kind]:i};
    if(w.coins<prices[i])return null;
    return {...w,coins:w.coins-prices[i],owned:[...w.owned,key],[kind]:i};
  }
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
    stock.pucks.names.forEach((_,i)=>{
      const item=art.querySelector('#item-'+i);
      item.id='rinkPuck'+i;
      item.setAttribute('transform','translate(0 1) scale(.24 .20)');
      defs.append(item);
    });
  }
  function apply(w,ice){
    for(const player of ice.querySelectorAll('.club-skater'))window.visuals.fitStick(player,w.sticks);
    if(!ice.querySelector('#matchPuck'))initPuck(ice);
    if(w.pucks>=0&&!ice.querySelector('#rinkPuck0'))loadPucks(ice);
    ice.querySelector('#puckSkin').setAttribute('href',w.pucks>=0?'#rinkPuck'+w.pucks:'#plainPuck');
  }
  function show(host,level=1,preview=false,account=null){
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
      .slot[data-locked] span{color:#f1e1c7;background:#17273b}.slot[data-locked]::before{position:absolute;content:'🔒';font-size:clamp(12px,2.5cqw,24px);top:30%;background:#0c203cdd;padding:.15em .3em;border-radius:12px}
      .dim{opacity:.38;filter:saturate(.25) brightness(.62)}
      output{display:block;text-align:center;color:#c9e7fa;padding:10px 2px;min-height:42px}
      @media(max-width:560px){:host{font-size:12px}nav button,select{padding:5px}.slot span{font-size:2cqw;padding:2px}}
      .slot[data-owned] span{color:white;background:#18715d}.slot[data-equipped]{border-color:#95fce3}
      .controls{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;margin-bottom:6px}
      button[disabled]{opacity:.75;cursor:default}.controls button:not([disabled]){color:#132844;background:#a6f8e3}
      .money{color:#ffd776}button[hidden]{display:none}
    </style><nav aria-label="Витрины"><button data-kind="sticks">Клюшки</button><button data-kind="pucks">Шайбы</button><label></label><b class="money"></b></nav><section></section><output aria-live="polite"></output><div class="controls"><button id="buy" hidden></button><button id="reset" hidden>Вернуть стандартную</button></div>`;
    const shelf=root.querySelector('section'),note=root.querySelector('output'),badge=root.querySelector('label');
    const buy=root.getElementById('buy'),reset=root.getElementById('reset');
    let kind=account?.initialKind||'sticks';
    function commit(i){
      const error=account.commit(kind,i);
      if(error){note.textContent=error;buy.hidden=reset.hidden=true;return}
      render();
      if(i!==-1)account.onEquipped?.(kind);
      note.textContent=i===-1?'Стандартная модель снова на льду':stock[kind].names[i]+' · на льду!';
    }
    function render(){
      const {names,levels}=stock[kind];
      const wallet=account?.read();
      buy.hidden=true;
      reset.hidden=!wallet||wallet[kind]===-1;
      reset.onclick=()=>commit(-1);
      if(wallet)root.querySelector('.money').textContent='🪙 '+wallet.coins;
      root.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));
      shelf.innerHTML=window.lokoArt[kind];
      shelf.firstElementChild.setAttribute('aria-hidden','true');
      names.forEach((name,i)=>{
        const locked=levels[i]>level,slot=document.createElement('button');
        slot.className='slot';slot.style.left=`${(112+i%5*184)/9.6}%`;slot.style.top=`${(124+Math.floor(i/5)*200)/4.5}%`;
        slot.toggleAttribute('data-locked',locked);
        root.getElementById('item-'+i).classList.toggle('dim',locked);
        const owned=wallet?.owned.includes(kind+':'+i),equipped=wallet?.[kind]===i;
        slot.toggleAttribute('data-owned',!!owned);slot.toggleAttribute('data-equipped',equipped);
        slot.innerHTML='<span>'+(locked?'Ур. '+levels[i]:equipped?'✓ На льду':owned?'Моя':wallet?prices[i]+' 🪙':name)+'</span>';
        const status=name+' · '+(locked?'откроется на уровне '+levels[i]:equipped?'на льду':owned?'уже в коллекции':prices[i]+' монет');
        slot.setAttribute('aria-label',status);
        slot.onclick=()=>{
          note.textContent=status;
          buy.hidden=!wallet||locked||equipped;
          if(buy.hidden)return;
          const missing=prices[i]-wallet.coins;
          buy.disabled=!owned&&missing>0;
          buy.textContent=owned?'Надеть бесплатно':missing>0?'Не хватает: '+missing+' 🪙':'Купить и надеть · '+prices[i]+' 🪙';
          buy.onclick=()=>commit(i);
        };shelf.append(slot);
      });
      const next=levels.find(n=>n>level);
      note.textContent=next?`Открыто ${levels.filter(n=>n<=level).length} из 10 · Следующая новинка на уровне ${next}`:'Открыты все 10 моделей';
    }
    badge.textContent=preview?'Пример уровня ':'Уровень '+level;
    if(preview){
      const choose=document.createElement('select');for(let i=1;i<=20;i++)choose.add(new Option(i,i));
      choose.value=level;choose.onchange=()=>{level=+choose.value;render()};badge.append(choose);
    }
    root.querySelectorAll('[data-kind]').forEach(tab=>tab.onclick=()=>{kind=tab.dataset.kind;render()});
    render();
  }
  return {show,inventory,levelFor,empty,valid,select,reward,apply,prices,stock};
})();
