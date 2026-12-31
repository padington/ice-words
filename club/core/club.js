'use strict';

// One wallet per store. The browser wraps persist to keep the coach's revision in sync.
function createClubActions(store,persist=store.persist){
  const wardrobe=typeof module==='undefined'?Wardrobe:require('./wardrobe.js');
  const {club,starBalance:getBalance}=store;
  let source,snapshot;
  function freeze(value){
    if(value&&typeof value==='object'){
      for(const child of Object.values(value))freeze(child);
      Object.freeze(value);
    }
    return value;
  }
  // Wallet commands replace rather than mutate. Keep a stable, detached view
  // for the shelf and for checking that a fitting is still current.
  function getEquipment(){
    if(source!==club.wallet){
      snapshot=freeze(structuredClone(club.wallet));
      source=club.wallet;
    }
    return snapshot;
  }
  function getInventory(){return wardrobe.inventory(club.wallet)}
  function commit(wallet){
    return persist({...club,wallet})?'':store.storageProblem;
  }
  function purchase(kind,index){
    const next=wardrobe.purchase(club.wallet,getBalance(),kind,index);
    return next?commit(next):'Проверь баланс и покупки.';
  }
  function fit(wallet,{kind,index,slot,player}){
    return kind==='sticks'?wardrobe.issue(wallet,slot,player):wardrobe.wear(wallet,kind,index,player);
  }
  function preview(selection){return fit(getEquipment(),selection)}
  // Never accept a wallet from the UI. Recompute the selection on confirmation.
  function equip(selection,expected=getEquipment()){
    const next=expected===getEquipment()&&fit(club.wallet,selection);
    return next?commit(next):'Проверь уровень клуба и баланс.';
  }
  return Object.freeze({getBalance,getInventory,getEquipment,purchase,preview,equip});
}
if(typeof module!=='undefined')module.exports=createClubActions;
