const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const window={};
runInNewContext(readFileSync(require.resolve('../equipment.js'),'utf8'),{window});
test('completed matches unlock levels at 1, 3, 6, 10 … 190, capped at 20',()=>{
  assert.deepEqual([0,1,2,3,5,6,10,45,105,189,190,500].map(window.Equipment.levelFor),[1,2,2,3,3,4,5,10,15,19,20,20]);
});
const E=window.Equipment;
test('first match affords any one starter, not two; one full pass cannot empty the store',()=>{
  const payouts=[3,4,5,7,5,5].map(E.reward);
  const total=E.prices.reduce((sum,n)=>sum+n,0)*2;
  assert.equal(total,9600);
  assert.equal(payouts.reduce((sum,n)=>sum+n,0),205);
  assert.ok(16*205<total);
  assert.ok(190*Math.max(...payouts)<total);
  for(const coins of payouts){
    for(const kind of ['sticks','pucks'])for(const i of [0,1]){
      const w=E.select({...E.empty(),coins},2,kind,i);
      assert.ok(w);assert.equal(E.select(w,2,kind,1-i),null);
    }
  }
});
test('buy once, restore default and re-equip for free; cannot overspend or buy early',()=>{
  const w={...E.empty(),coins:25};
  assert.equal(E.select({...w,coins:9999},1,'pucks',2),null);
  assert.equal(E.select(w,20,'pucks',2),null);
  const first=E.select(w,1,'sticks',0);
  assert.equal(w.coins,25);assert.equal(first.coins,0);assert.equal(first.sticks,0);
  const off=E.select(first,1,'sticks',-1);
  assert.equal(off.sticks,-1);assert.equal(E.select(off,1,'sticks',0).coins,0);
  const both=E.select({...first,coins:25},1,'pucks',1);
  assert.equal(both.owned.length,2);assert.equal(both.pucks,1);assert.equal(both.sticks,0);
  assert.equal(E.select(both,20,'pucks',10),null);
  assert.equal(E.valid({...both,coins:-2}),false);
});
test('locker: changing either slot at zero balance preserves the other after reload',()=>{
  let wallet={...E.empty(),coins:100};
  for(const kind of ['sticks','pucks'])for(const i of [0,1])wallet=E.select(wallet,1,kind,i);
  const owned=[...wallet.owned];
  for(const kind of ['sticks','pucks']){
    const other=kind==='sticks'?'pucks':'sticks';
    for(const i of [-1,0,1]){
      wallet=JSON.parse(JSON.stringify(E.select(wallet,1,kind,i)));
      assert.ok(E.valid(wallet));
      assert.equal(wallet.coins,0);
      assert.equal(wallet[kind],i);
      assert.equal(wallet[other],1);
      assert.deepEqual(wallet.owned,owned);
    }
  }
});
test('locker counts only distinct purchases, regardless of what is worn',()=>{
  let w={...E.empty(),coins:75};
  assert.equal(E.inventory(w).length,0);
  for(const [kind,i] of [['sticks',0],['sticks',1],['pucks',1]])w=E.select(w,1,kind,i);
  w=E.select(w,1,'sticks',-1);
  const inventory=E.inventory({...w,owned:[...w.owned,'sticks:0']});
  assert.equal(inventory.length,3);
  assert.equal(inventory.filter(x=>x.kind==='sticks').length,2);
  assert.equal(inventory.filter(x=>x.equipped).length,1);
  assert.equal(E.inventory(E.select(w,1,'sticks',0)).length,3);
});
test('one slot per stick; old team selection goes to shirt 1 only',()=>{
  const old={coins:123,owned:['sticks:2','sticks:0','pucks:1'],sticks:2,pucks:1};
  assert.equal(E.stickRack(old).length,2);
  for(const id of E.roster)assert.equal(E.stickFor(old,id),id==='1'?2:-1);
  const moved=E.issue(old,1,'keeper');
  assert.equal(moved.coins,123);
  assert.equal(E.stickFor(moved,'1'),-1);
  assert.equal(E.stickFor(moved,'keeper'),2);
  assert.equal(old.sticks,2);
  assert.equal(E.issue(moved,2,'1'),null);
  assert.equal(E.issue(moved,0,'unknown'),null);
  assert.equal(E.stickFor({sticks:3},'1'),3); // workshop
});
test('each paid copy can be issued once; swapping or returning never charges',()=>{
  const one=E.select({...E.empty(),coins:75},1,'sticks',0,'2');
  assert.equal(E.select(one,1,'sticks',0,'3'),null);
  assert.equal(E.select({...one,coins:0},1,'sticks',0,'3',true),null);
  const two=E.select(one,1,'sticks',0,'3',true);
  assert.equal(two.coins,25);
  assert.equal(E.inventory(two).length,2);
  const three=E.select(two,1,'sticks',1,'2');
  assert.equal(three.coins,0);
  const restored=JSON.parse(JSON.stringify(three));
  assert.ok(E.valid(restored));
  assert.equal(E.stickFor(restored,'2'),1);
  assert.equal(E.stickFor(restored,'3'),0);
  const reused=E.select(restored,1,'sticks',0,'9');
  assert.equal(E.stickFor(reused,'9'),0);
  assert.equal(E.stickRack(reused).length,3);
  assert.equal(E.stickFor(E.issue(reused,-1,'9'),'9'),-1);
  assert.ok(!E.valid({...reused,stickRack:[...reused.stickRack,{model:1,player:'2'}]}));
});
