// No window, artwork, fake catalogue or shop. These are the game's actual rules and rows.
const test=require('node:test');
const assert=require('node:assert/strict');
const {shelves,byId,product,previews}=require('../club/core/catalogue.js');
const W=require('../club/core/wardrobe.js');
const counts=groups=>Object.fromEntries(Object.entries(groups).map(([kind,rows])=>[kind,rows.length]));
const entry=(wallet,kind,id)=>W.inventory(wallet).find(item=>item.kind===kind&&item.index===id);
const reload=w=>JSON.parse(JSON.stringify(w));

test('one of each model: 86 separate purchases, 86 750 stars, no automatic fitting',()=>{
  assert.deepEqual(counts(shelves),{sticks:10,pucks:10,helmets:8,visors:6,goalie:8,skates:6,gloves:6,practice:12,mascot:6,terrace:6,rink:4,arena:4});
  let wallet={...W.empty(),coins:90000},spent=0;
  // Visit by permanent ID so the bear is bought before accessories even after a shelf swap.
  for(const [kind,models] of Object.entries(byId))for(const model of models){
    const {id,price}=model,key=kind+':'+id;
    assert.equal(product(kind,id),model,key);
    assert.ok(shelves[kind].includes(model),key);
    assert.ok(Object.isFrozen(model));
    for(const attr of ['art','field','parts','grip'])assert.ok(!(attr in model),key);
    const before=reload(wallet);
    assert.equal(W.purchase(wallet,0,kind,id),null,key);
    assert.equal(W.purchase(wallet,price-1,kind,id),null,key);
    const next=W.purchase(wallet,price,kind,id);
    assert.deepEqual(wallet,before,key);
    assert.deepEqual(next.owned,[...wallet.owned,key]);
    spent+=price;
    assert.equal(next.spentStars,spent);
    assert.equal(next.coins,90000);
    assert.equal(W.purchase(next,price,kind,id),null,key);
    wallet=reload(next);
    assert.ok(W.valid(wallet),key);
    assert.equal(entry(wallet,kind,id).equipped,false,key);
  }
  assert.equal(spent,86750);
  assert.equal(new Set(wallet.owned).size,86);
  assert.equal(W.inventory(wallet).length,86);
  assert.ok(W.inventory(wallet).every(x=>!x.equipped));
});

test('15 previews, including all three home lights, have no purchase or inventory key',()=>{
  assert.deepEqual(counts(previews),{fans:4,lamps:3,goals:6,legends:2});
  assert.deepEqual(previews.lamps.map(x=>x.name),['Мягкий свет','Перекличка','Шоу']);
  const w=W.empty();
  for(const [kind,rows] of Object.entries(previews))for(const [i,row] of rows.entries()){
    assert.ok(row.name&&!('id' in row)&&!('art' in row));
    assert.equal(product(kind,i),null);
    assert.equal(W.purchase(w,100000,kind,i),null);
    assert.equal(W.wear(w,kind,i,'1'),null);
    assert.equal(W.valid({...w,owned:[kind+':'+i]}),false);
  }
  for(const kind of ['kits','badges','unknown','constructor','__proto__'])assert.equal(product(kind,0),null);
  assert.deepEqual(W.inventory(w),[]);
});

test('each of 86 legacy unlocks can be tried, discarded or saved without a charge or mutation',()=>{
  const owned=Object.entries(shelves).flatMap(([kind,rows])=>rows.map(({id})=>kind+':'+id));
  const old=Object.freeze({coins:123,owned:Object.freeze(owned),sticks:-1,pucks:-1});
  assert.ok(W.valid(old));
  const inventory=W.inventory(old);
  assert.equal(inventory.length,86);
  for(const {kind,index:id,slot} of inventory){
    const player=kind==='goalie'?'keeper':'9',key=kind+':'+id;
    const fit=kind==='sticks'?W.issue(old,slot,player):W.wear(old,kind,id,player);
    assert.notEqual(fit,old,key);
    assert.equal(fit.coins,123);
    assert.equal(fit.spentStars,undefined);
    assert.deepEqual(fit.owned,owned);
    assert.equal(entry(old,kind,id).equipped,false,key);
    const saved=reload(fit);
    assert.ok(W.valid(saved),key);
    assert.equal(entry(saved,kind,id).equipped,true,key);
    if(saved.kit){
      const model=product(kind,id);
      assert.equal(W.outfit(saved,player)[model.slot||kind],model,key);
      assert.equal(W.wear(saved,kind,id,player==='keeper'?'1':'keeper'),null,key);
      if(player!=='keeper'){
        const transferred=W.wear(saved,kind,id,'2');
        assert.equal(W.holder(transferred,kind,id),'2');
        assert.equal(W.holder(saved,kind,id),'9');
      }
    }
    const off=kind==='sticks'?W.issue(saved,-1,player):W.wear(saved,kind,id,player);
    assert.equal(entry(off,kind,id).equipped,false,key);
    assert.equal(off.spentStars,undefined);
    assert.deepEqual(saved,fit,key);
  }
});

test('stick duplicates are paid physical copies, only after issue and at most one per player',()=>{
  const legacy={coins:123,owned:['sticks:0'],sticks:0,pucks:-1};
  assert.deepEqual(W.stickRack(legacy),[{model:0,player:'1'}]);
  let w=legacy;
  for(const player of ['2','3','4','9','keeper']){
    const bought=W.purchase(w,25,'sticks',0);
    assert.equal(W.purchase(bought,25,'sticks',0),null);
    w=W.issue(bought,bought.stickRack.length-1,player);
    assert.deepEqual(w.owned,['sticks:0']);
    assert.ok(W.valid(reload(w)));
  }
  assert.equal(w.spentStars,125);
  assert.equal(W.inventory(w).length,6);
  assert.equal(W.purchase(w,25,'sticks',0),null);
  const moved=W.issue(w,0,'keeper');
  assert.equal(moved.sticks,-1);
  assert.equal(moved.stickRack[5].player,null);
  assert.equal(W.stickFor(w,'1'),0);
  assert.equal(W.issue(moved,6,'1'),null);
  assert.equal(W.issue(moved,0,'5'),null);
  assert.equal(W.valid({...w,stickRack:[...w.stickRack,{model:0,player:'1'}]}),false);
});

test('bear prerequisite, exclusive accessories and keeper slots are rules, not artwork',()=>{
  for(let i=1;i<=5;i++)assert.equal(W.purchase(W.empty(),1000,'mascot',i),null);
  const old={...W.empty(),owned:['mascot:0','mascot:2','mascot:3','goalie:0','goalie:2','goalie:3','goalie:6']};
  const scarf=W.wear(old,'mascot',2,'1');
  assert.deepEqual(W.wear(scarf,'mascot',3,'1').mascot,[0,3]);
  assert.deepEqual(scarf.mascot,[2,0]);
  assert.ok(!W.valid({...old,mascot:[0,2,3]}));
  const set=[0,2,3,6].reduce((w,id)=>W.wear(w,'goalie',id,'keeper'),old);
  assert.deepEqual(set.kit.keeper,{pads:0,mitt:2,mask:3,set:6});
  assert.deepEqual(W.wear(set,'goalie',6,'keeper').kit.keeper,{pads:0,mitt:2,mask:3});
  assert.ok(!W.valid({...old,kit:{keeper:{mask:6}}}));
});

test('checkout and fittings reject bad IDs, invalid balances, missing ownership and double assignment',()=>{
  const w={...W.empty(),owned:['helmets:0']};
  for(const id of ['0',-1,0.5,8,NaN,undefined]){
    assert.equal(product('helmets',id),null);
    assert.equal(W.wear(w,'helmets',id,'1'),null);
    assert.equal(W.purchase(w,5000,'helmets',id),null);
  }
  for(const n of [25.5,'25',NaN,Infinity,Number.MAX_SAFE_INTEGER+1])assert.equal(W.purchase(w,n,'pucks',0),null);
  assert.equal(W.purchase({...w,spentStars:Number.MAX_SAFE_INTEGER},25,'pucks',0),null);
  assert.equal(W.wear(w,'helmets',1,'1'),null);
  for(const invalid of [{kit:{1:{helmets:0},2:{helmets:0}}},{owned:['helmets:00']},{owned:['mascot:1']},
    {terrace:[0]},{practice:0},{sticks:1},{coins:-1},{spentStars:-1}]){
    const broken={...w,...invalid};
    assert.equal(W.valid(broken),false);
    assert.equal(W.purchase(broken,25,'pucks',0),null);
    assert.equal(W.wear(broken,'helmets',0,'1'),null);
  }
});

test('rink placements require distinct purchased ids',()=>{
  const w=W.purchase(W.empty(),500,'rink',0);
  for(const rink of [null,0,{},[1],['0'],[0,0],[4],[-1]])assert.equal(W.valid({...w,rink}),false);
  assert.ok(W.valid({...w,rink:[0]}));
});

test('stadium: champion first, free exclusive switching, invalid saves rejected',()=>{
  const first=W.purchase(W.empty(),5000,'arena',3);
  assert.equal(first.arena,undefined);
  for(const arena of [null,'3',0,4,-2,[3]])assert.equal(W.valid({...first,arena}),false);
  const champ=W.wear(first,'arena',3,'1');
  const both=W.purchase(champ,1500,'arena',0);
  assert.equal(both.arena,3);
  const hall=W.wear(both,'arena',0,'1');
  assert.equal(entry(hall,'arena',3).equipped,false);
  assert.equal(entry(hall,'arena',0).equipped,true);
  assert.equal(W.wear(hall,'arena',0,'1').arena,-1);
  assert.deepEqual(W.wear(hall,'arena',3,'1'),both);
});
