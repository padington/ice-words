'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const createClubActions=require('../club/core/club.js');
const openClubStore=require('../club/core/club-store.js');
const equipment=require('../club/core/wardrobe.js');
const {price}=require('../club/core/catalogue.js').product('helmets',0);
const helmet={kind:'helmets',index:0,player:'1'};

function fixture(stars=price){
  const db={writes:0,data:JSON.stringify({stars,mode:0,topic:0,best:{},records:{},matches:{}}),
    getItem(key){return key==='iceWords.club.v1'?this.data:null},
    setItem(key,data){
      if(this.full)throw Error('quota');
      this.writes++;this.data=data;
    }};
  db.open=()=>createClubActions(openClubStore({storage:()=>db,equipment,modeCount:1,topicCount:1,
    activities:{restoreVocabulary(){}}}));
  return db;
}

test('helmet: one charge, free fitting, detached reads and restored selection',()=>{
  const db=fixture(price*2),club=db.open();
  assert.equal(club.purchase('helmets',0),'');
  assert.ok(club.purchase('helmets',0));
  assert.equal(club.getBalance(),price);
  const inventory=club.getInventory();
  assert.equal(inventory[0].equipped,false);
  inventory[0].equipped=true;inventory.pop();
  assert.equal(club.getInventory()[0].equipped,false);
  const before=club.getEquipment(),preview=club.preview(helmet);
  assert.equal(preview.kit[1].helmets,0);
  preview.kit[1].helmets=7;
  assert.equal(club.getEquipment().kit,undefined);
  assert.equal(db.writes,1);
  assert.equal(club.equip(helmet,before),'');
  assert.ok(club.equip(helmet,before)); // stale confirmation must not toggle off
  const snapshot=club.getEquipment();
  assert.throws(()=>snapshot.owned.push('helmets:7'),TypeError);
  assert.throws(()=>{snapshot.kit[1].helmets=7},TypeError);
  assert.deepEqual(snapshot.owned,['helmets:0']);
  assert.equal(snapshot.kit[1].helmets,0);
  const restored=db.open();
  assert.deepEqual(restored.getEquipment(),snapshot);
  assert.equal(restored.getInventory()[0].player,'1');
  assert.equal(restored.getBalance(),price);
  assert.equal(db.writes,2);
});

test('unaffordable or unowned helmet never writes',()=>{
  const db=fixture(price-1),club=db.open();
  assert.ok(club.purchase('helmets',0));
  assert.ok(club.equip(helmet));
  assert.deepEqual(club.getInventory(),[]);
  assert.equal(club.getBalance(),price-1);
  assert.equal(db.writes,0);
});

for(const action of ['purchase','equip'])test(`${action}: quota or another tab cannot replace the wallet`,()=>{
  for(const conflict of [false,true]){
    const db=fixture(price*3),club=db.open();
    if(action==='equip')assert.equal(club.purchase('helmets',0),'');
    const before=club.getEquipment(),balance=club.getBalance();
    if(conflict)assert.equal(db.open().purchase('helmets',1),'');
    else db.full=true;
    const {data,writes}=db;
    const error=action==='equip'?club.equip(helmet,before):club.purchase('helmets',0);
    assert.match(error,conflict?/другой вкладке/:/Не удалось сохранить/);
    assert.equal(club.getEquipment(),before);
    assert.equal(club.getBalance(),balance);
    assert.equal(db.data,data);assert.equal(db.writes,writes);
  }
});
