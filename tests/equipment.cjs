const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const window={};
const context={window,Catalogue:require('../club/core/catalogue.js'),Wardrobe:require('../club/core/wardrobe.js')};
runInNewContext(readFileSync(require.resolve('../graphics/players/equipment.js'),'utf8'),context);
test('completed matches unlock levels at 1, 3, 6, 10 … 190, capped at 20',()=>{
  assert.deepEqual([0,1,2,3,5,6,10,45,105,189,190,500].map(window.Equipment.levelFor),[1,2,2,3,3,4,5,10,15,19,20,20]);
});
const E=window.Equipment;
runInNewContext(readFileSync(require.resolve('../graphics/players/collection.js'),'utf8'),context);
test('star checkout requires only the price for every wearable and adds exactly one unequipped item',()=>{
  const w={...E.empty(),coins:5000};
  let tested=0;
  for(const kind of ['sticks','pucks','gloves','helmets','visors','skates','goalie','practice']){
    const count=kind==='practice'?window.Collection.jerseys.length:E.stock[kind]?.names.length||window.Collection.items[kind].length;
    for(let i=0;i<count;i++){
      const {price}=E.product(kind,i);
      assert.equal(E.purchase(w,price-1,kind,i),null);
      const next=E.purchase(w,price,kind,i);
      assert.equal(next.spentStars,price);assert.equal(next.coins,5000);
      assert.equal(E.inventory(next).length,1);assert.equal(E.inventory(next)[0].equipped,false);
      assert.equal(E.purchase(next,price,kind,i),null);
      const owner=kind==='goalie'?'keeper':'1';
      const equipped=kind==='sticks'?E.issue(next,0,owner):E.wear(next,kind,i,owner);
      assert.ok(E.valid(JSON.parse(JSON.stringify(equipped))));
      assert.equal(E.inventory(equipped)[0].equipped,true);
      const off=kind==='sticks'?E.issue(equipped,-1,owner):E.wear(equipped,kind,i,owner);
      assert.equal(E.inventory(off)[0].equipped,false);assert.equal(off.spentStars,price);
      tested++;
    }
  }
  assert.equal(tested,66);assert.equal(E.inventory(w).length,0);
  for(const k of ['fans','badges','goals','legends','kits','unknown'])assert.equal(E.purchase(w,9999,k,0),null);
});
test('a personal item moves between players; only owned items may be worn',()=>{
  const w=E.purchase(E.empty(),200,'helmets',0);
  const first=E.wear(w,'helmets',0,'2');
  const next=E.wear(first,'helmets',0,'9');
  assert.equal(E.holder(first,'helmets',0),'2');assert.equal(E.holder(next,'helmets',0),'9');
  assert.equal(E.outfit(next,'2').helmets,undefined);
  assert.equal(E.wear(w,'helmets',1,'2'),null);assert.equal(E.wear(w,'helmets',0,'keeper'),null);
  assert.equal(E.wear(w,'pucks',0,'2'),null);assert.equal(next.spentStars,w.spentStars);
  assert.ok(!E.valid({...w,kit:{'2':{helmets:1}}}));
});
test('keeper set covers individual pieces without deleting them',()=>{
  let w=E.empty();
  for(const i of [0,2,3,6])w=E.wear(E.purchase(w,5000,'goalie',i),'goalie',i,'keeper');
  assert.ok(E.outfit(w,'keeper').set.parts);
  w=E.wear(w,'goalie',6,'keeper');
  const fit=E.outfit(w,'keeper');assert.ok(fit.pads&&fit.mask&&fit.mitt&&!fit.set);
});
test('legacy ownership and paid copies survive reload without double charging',()=>{
  const old={coins:123,owned:['sticks:2','sticks:0','pucks:1'],sticks:2,pucks:1};
  assert.equal(E.stickRack(old).length,2);
  for(const id of E.roster)assert.equal(E.stickFor(old,id),id==='1'?2:-1);
  const moved=E.issue(old,1,'keeper');
  assert.equal(moved.coins,123);assert.equal(old.sticks,2);
  assert.equal(E.stickFor(moved,'1'),-1);assert.equal(E.stickFor(moved,'keeper'),2);
  assert.equal(E.issue(moved,2,'1'),null);assert.equal(E.issue(moved,0,'unknown'),null);
  assert.equal(E.stickFor({sticks:3},'1'),3);
  const two=E.purchase(moved,100,'sticks',2);
  assert.equal(two.spentStars,100);assert.equal(E.stickRack(two).length,3);
  assert.equal(E.purchase(two,100,'sticks',2),null);
  const restored=JSON.parse(JSON.stringify(E.issue(two,2,'9')));
  assert.ok(E.valid(restored));assert.equal(E.stickFor(restored,'9'),2);
  assert.equal(E.stickFor(restored,'keeper'),2);assert.equal(restored.spentStars,100);
  assert.ok(!E.valid({...restored,stickRack:[...restored.stickRack,{model:2,player:'9'}]}));
});
test('A visor travels separately from the helmet and never replaces a goalie mask',()=>{
  let w=E.empty();
  for(const k of ['helmets','visors'])w=E.wear(E.purchase(w,2000,k,0),k,0,'1');
  const moved=E.wear(w,'visors',0,'9');
  assert.equal(E.holder(moved,'helmets',0),'1');
  assert.equal(E.holder(moved,'visors',0),'9');
  assert.equal(E.wear(moved,'visors',0,'keeper'),null);
  assert.equal(E.purchase(moved,2000,'visors',0),null);
  assert.equal(moved.spentStars,w.spentStars);
});

test('club progress counts from each level floor and never offers level 21',()=>{
  for(let count=0;count<=203;count++){
    const {level,done,left}=E.clubProgress(count);
    assert.equal(level,E.levelFor(count));
    assert.equal(done+left,level);
    if(level===20){assert.equal(left,0);continue}
    assert.ok(left>0);
    assert.equal(E.levelFor(count+left-1),level);
    assert.equal(E.levelFor(count+left),level+1);
  }
});
test('The one Loko bear owns his accessories, separately from skaters',()=>{
  const buy=(w,i)=>E.purchase(w,E.product('mascot',i).price,'mascot',i);
  assert.equal(buy(E.empty(),1),null);
  let w=E.empty();
  for(let i=0;i<6;i++){
    assert.equal(E.purchase(w,E.product('mascot',i).price-1,'mascot',i),null);
    w=buy(w,i);assert.ok(w);assert.equal(buy(w,i),null);
    w=E.wear(w,'mascot',i,'1');
  }
  assert.equal(w.spentStars,1000);
  assert.deepEqual(Array.from(w.mascot),[0,1,3,4,5]);
  assert.ok(!E.valid({...w,mascot:[0,2,3]}));
  const off=E.wear(w,'mascot',0,'1');assert.ok(!off.mascot.includes(0));
  const back=E.wear(off,'mascot',0,'1');assert.equal(back.spentStars,1000);
  assert.ok(E.valid(JSON.parse(JSON.stringify(back))));
  assert.equal(E.inventory(back).length,6);
});
test('terrace decorations are independently purchased, combined and removed for free',()=>{
  let w=E.empty();
  assert.ok(E.valid(w));
  assert.ok(!E.valid({...w,terrace:[0]}));
  const prices=[2000,3000,4000,5000,7500,10000];
  for(let i=5;i>=0;i--){
    const price=prices[i];
    assert.equal(E.product('terrace',i).price,price);
    assert.equal(E.purchase(w,price-1,'terrace',i),null);
    assert.equal(E.wear(w,'terrace',i,'1'),null);
    w=E.purchase(w,price,'terrace',i);
    assert.equal(E.purchase(w,price,'terrace',i),null);
    assert.ok(!E.inventory(w).find(item=>item.index===i).equipped);
    w=E.wear(w,'terrace',i,'1');
  }
  assert.ok(E.inventory(w).every(item=>item.equipped));
  assert.ok(!E.valid({...w,terrace:[1,1]}));
  assert.equal(E.inventory(w).length,6);
  w=E.wear(w,'terrace',5,'1');
  assert.deepEqual(Array.from(w.terrace),[4,3,2,1,0]);
  assert.equal(w.spentStars,31500);
});

test('both entry points load the data and rules before their adapters and consumers',()=>{
  for(const page of ['index.html','animations.html']){
    const source=readFileSync(require.resolve('../'+page),'utf8');
    const scripts=Array.from(source.matchAll(/<script src="([^"?]+)\.js\?v=dev"/g),m=>m[1]);
    function before(a,b){
      for(const name of [a,b])assert.equal(scripts.filter(s=>s===name).length,1,page+': '+name);
      assert.ok(scripts.indexOf(a)<scripts.indexOf(b),page+': '+a+' before '+b);
    }
    before('club/core/catalogue','club/core/wardrobe');before('club/core/wardrobe','graphics/players/equipment');before('club/core/catalogue','graphics/players/collection');
    before('graphics/players/equipment',page==='index.html'?'app/session/arena':'graphics/lab/animations');
    before('graphics/players/collection',page==='index.html'?'app/session/arena':'graphics/lab/asset-gallery');
    if(page==='index.html'){before('club/core/catalogue','club/arena/home-arena');before('club/arena/home-arena','club/shop/shop')}
  }
});

test('dress resolves the original art for training, matches and keeper layers; unequip restores joints',()=>{
  const nodes=new Map();
  const actor={querySelectorAll(selector){
    if(!nodes.has(selector))nodes.set(selector,{innerHTML:'original'});
    return [nodes.get(selector)];
  }};
  const painted=selector=>nodes.get(selector).innerHTML;
  const sticks=[];
  window.visuals={fitStick:(g,id)=>{assert.equal(g,actor);sticks.push(id)}};
  const w={...E.empty(),owned:['sticks:0','practice:3','helmets:2'],sticks:0,practice:3,kit:{1:{helmets:2}}};
  E.dress(actor,w,'1',true);
  assert.equal(painted('.iw-jersey'),window.Collection.byId.practice[3].field);
  assert.equal(painted('.iw-helmet'),window.Collection.byId.helmets[2].field);
  E.dress(actor,w,'1',false);
  assert.equal(painted('.iw-jersey'),'original');
  const keeper={...E.empty(),owned:['goalie:0','goalie:2','goalie:3','goalie:7'],kit:{keeper:{pads:0,mitt:2,mask:3,set:7}}};
  const kit=window.Collection.byId.goalie;
  E.dress(actor,keeper,'keeper');
  assert.equal(painted('.iw-helmet'),kit[7].field);
  assert.equal(painted('.iw-legs>g>g'),kit[7].parts.pads);
  assert.equal(painted('.iw-mitt'),kit[7].parts.mitt);
  assert.equal(painted('.iw-grip'),kit[7].parts.blocker);
  E.dress(actor,E.wear(keeper,'goalie',7,'keeper'),'keeper');
  assert.equal(painted('.iw-helmet'),kit[3].field);
  assert.equal(painted('.iw-legs>g>g'),kit[0].field);
  assert.equal(painted('.iw-mitt'),kit[2].field);
  assert.equal(painted('.iw-grip'),'original');
  assert.deepEqual(sticks,[0,0,-1,-1]);
});
