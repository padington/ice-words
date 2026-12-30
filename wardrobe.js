// Star purchases and free fittings return candidate wallets. Only the caller can save one.
const Wardrobe=(()=>{
  'use strict';
  const {byId,product}=typeof module==='undefined'?Catalogue:require('./catalogue.js');
  const levelFor=games=>Math.min(20,Math.floor((1+Math.sqrt(1+8*games))/2));
  function clubProgress(count){
    const level=levelFor(count),floor=level*(level-1)/2;
    return {level,done:level===20?level:count-floor,left:level===20?0:floor+level-count};
  }
  const empty=()=>({coins:0,owned:[],sticks:-1,pucks:-1});
  function knownKey(key){
    const match=typeof key==='string'&&/^([a-z]+):(0|[1-9]\d?)$/.exec(key);
    return match&&product(match[1],Number(match[2]));
  }
  const valid=w=>!!w&&Number.isSafeInteger(w.coins)&&w.coins>=0&&Array.isArray(w.owned)&&
    Number.isSafeInteger(w.spentStars??0)&&(w.spentStars??0)>=0&&
    w.owned.every(knownKey)&&validKit(w)&&validMascot(w)&&validSet(w,'terrace')&&validSet(w,'rink')&&
    (w.practice===undefined||w.practice===-1||Number.isInteger(w.practice)&&w.owned.includes('practice:'+w.practice))&&
    ['sticks','pucks'].every(k=>w[k]===-1||Number.isInteger(w[k])&&w.owned.includes(k+':'+w[k]))&&validRack(w);
  // The attack shuffles positions every play. Bind equipment to shirt numbers.
  const roster=Object.freeze(['1','2','3','4','9','keeper']);
  const playerName=id=>id==='keeper'?'Вратарь':id==='9'?'Буллит · № 9':'№ '+id;
  function stickRack(w){
    if(w.stickRack)return w.stickRack;
    // Each legacy unlock is one stick, not a free copy for every skater.
    return byId.sticks.flatMap(({id:model})=>w.owned.includes('sticks:'+model)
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
    return stickFor(w,'1')===w.sticks&&byId.sticks.every(({id})=>
      !w.owned.includes('sticks:'+id)||w.stickRack.some(s=>s.model===id));
  }
  function validSet(w,kind){
    const placed=w[kind]===undefined?[]:w[kind];
    return Array.isArray(placed)&&new Set(placed).size===placed.length&&
      placed.every(i=>Number.isInteger(i)&&w.owned.includes(kind+':'+i));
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
    const pucks=byId.pucks.flatMap(({name,id:index})=>w.owned.includes('pucks:'+index)
      ?[{kind:'pucks',index,name,equipped:w.pucks===index}]:[]);
    const gear=wearable.flatMap(kind=>byId[kind].flatMap(({name,id:index})=>{
      if(!w.owned.includes(kind+':'+index))return [];
      const player=holder(w,kind,index);
      return [{kind,index,name,player,equipped:!!player}];
    }));
    const shirts=byId.practice.flatMap(({name,id:index})=>w.owned.includes('practice:'+index)
      ?[{kind:'practice',index,name,equipped:w.practice===index}]:[]);
    const mascot=byId.mascot.flatMap(({name,id:index})=>w.owned.includes('mascot:'+index)
      ?[{kind:'mascot',name,index,equipped:!!w.mascot?.includes(index)}]:[]);
    const upgrades=['terrace','rink'].flatMap(kind=>byId[kind].flatMap(({name,id:index})=>w.owned.includes(kind+':'+index)
      ?[{kind,name,index,equipped:!!w[kind]?.includes(index)}]:[]));
    return [...sticks,...pucks,...gear,...shirts,...mascot,...upgrades];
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
  // The rink resolves these same IDs to illustrated models; the ledger uses metadata only.
  function outfit(w,id,lookup=product){
    const result={};
    for(const [slot,index] of Object.entries(w.kit?.[id]||{}))result[slot]=lookup(id==='keeper'?'goalie':slot,index);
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
    const item=product(kind,index);
    if(!valid(w)||!roster.includes(id)||!item||!w.owned.includes(kind+':'+index))return null;
    if(kind==='terrace'||kind==='rink'){
      const placed=new Set(w[kind]);
      if(!placed.delete(index))placed.add(index);
      return {...w,[kind]:[...placed]};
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
    const slot=item.slot||kind,owner=holder(w,kind,index);
    const kit={...w.kit};
    if(owner){kit[owner]={...kit[owner]};delete kit[owner][slot]}
    if(owner!==id){
      kit[id]={...kit[id],[slot]:index};
      if(kind==='goalie'&&slot!=='set')delete kit[id].set;
    }
    return {...w,kit};
  }
  return Object.freeze({inventory,roster,playerName,stickFor,stickRack,issue,levelFor,clubProgress,
    empty,valid,purchase,wear,holder,outfit});
})();
if(typeof module!=='undefined')module.exports=Wardrobe;
