const test=require('node:test');
const assert=require('node:assert/strict');
const window={};
const Catalogue=require('../club/core/catalogue.js');
require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../graphics/players/collection.js'),'utf8'),{window,Catalogue});
const {items}=window.Collection;
test('Season preview: issues 3–12, price bands and unique artwork',()=>{
  const expected={visors:[6,10,0],gloves:[6,2,4],skates:[6,3,3],helmets:[8,4,3],goalie:[8,5,3],goals:[6,6,0],fans:[4,10,0],legends:[2,20,0]};
  const art=new Set();
  for(const [kind,[count,start,early]] of Object.entries(expected)){
    const rows=items[kind];
    assert.equal(rows.length,count);
    assert.equal(Math.min(...rows.map(row=>row.priceBand)),start);
    if(window.Collection.byId[kind])assert.equal(rows.find(row=>row.id===0).priceBand,start);
    assert.equal(rows.filter(x=>x.priceBand<=5).length,early);
    for(const {name,priceBand,price,art:svg} of rows){
      assert.ok(name&&priceBand>=start&&priceBand<=20&&Number.isInteger(price)&&price>0);
      assert.doesNotMatch(svg,/undefined|NaN/);
      art.add(svg);
    }
  }
  for(const kind of ['rink','arena'])for(const row of items[kind]){
    assert.equal(row.price,Catalogue.product(kind,row.id).price);
    assert.doesNotMatch(row.art,/undefined|NaN/);
    art.add(row.art);
  }
  assert.equal(art.size,54);
});
test('opponent badges are artwork, not priced club inventory',()=>{
  assert.equal(new Set(items.badges.map(b=>b.art)).size,6);
  for(const badge of items.badges){
    assert.ok(!('price' in badge)&&!('priceBand' in badge));
    assert.equal(window.Collection.terms(badge),'Эмблемы соперников');
  }
});
test('Wearables have distinct rink artwork safe to repeat across the line',()=>{
  for(const models of [items.visors,items.kits,items.skates,items.gloves,items.helmets]){
    assert.equal(new Set(models.map(m=>m.field)).size,models.length);
    for(const {art,field} of models){
      assert.match(art,/viewBox="0 0 120 100"/);
      assert.match(field,/<path /);
      assert.doesNotMatch(field,/undefined|NaN|\bid=|<text|<script|<image|<animate|href=/);
    }
  }
});
test('Opponent uniforms rotate as a team and are never priced or gated',()=>{
  assert.equal(items.kits.length,12);
  for(const kit of items.kits){
    assert.equal(kit.price,undefined);
    assert.equal(kit.priceBand,undefined);
    assert.equal(window.Collection.terms(kit),'Форма соперников');
  }
  for(const mode of [0,1,2,3,5]){
    const cycle=items.kits.map((_,i)=>window.Collection.opponent(mode,i));
    assert.equal(new Set(cycle).size,12);
    assert.equal(window.Collection.opponent(mode,12),cycle[0]);
  }
});
test('Goalie fitting uses shelf artwork in three independent slots and two full sets',()=>{
  const slots=Array.from(items.goalie,({id,slot})=>[id,slot]).sort(([a],[b])=>a-b);
  assert.deepEqual(slots,[[0,'pads'],[1,'pads'],[2,'mitt'],[3,'mask'],[4,'mask'],[5,'mask'],[6,'set'],[7,'set']]);
  for(const item of items.goalie){
    assert.ok(item.art.includes(item.field));
    if(item.slot==='set')for(const part of ['pads','mitt','blocker'])assert.ok(item.art.includes(item.parts[part]));
    assert.doesNotMatch(item.field,/undefined|NaN|\bid=|<script|href=/);
  }
});
test('Keeper shelf finishes stay inside the self-contained SVG, not on the match rig',()=>{
  for(const {art,field,parts} of items.goalie){
    assert.match(art,/fill="url\(#lacquer\)"/);
    for(const [,ref] of art.matchAll(/url\(#([\w-]+)\)/g))assert.ok(art.includes(`id="${ref}"`));
    for(const piece of [field,...Object.values(parts||{})])assert.doesNotMatch(piece,/url\(|<defs/);
  }
});
test('Practice art stays separate from priced jerseys and opponent rotation',()=>{
  const {practice,jerseys,opponent}=window.Collection;
  const prices=[50,50,100,150,250,350,500,700,900,1100,1400,1800];
  assert.equal(practice.length,12);
  assert.equal(jerseys.length,12);
  assert.equal(new Set(practice.map(x=>x.id)).size,12);
  assert.equal(new Set(practice.map(x=>x.art)).size,12);
  assert.equal(new Set(practice.map(x=>x.field)).size,12);
  for(const shirt of practice){
    const jersey=jerseys.find(item=>item.id===shirt.id),rival=opponent(0,shirt.id);
    assert.equal(items.kits.includes(rival),true);
    assert.equal(shirt.name,rival.name);
    assert.equal(shirt.price,undefined);
    assert.equal(jersey.name,shirt.name);
    assert.equal(jersey.field,shirt.field);
    assert.equal(jersey.price,prices[shirt.id]);
    assert.ok(jersey.price>0);
    assert.notEqual(shirt.field,rival.field);
    assert.doesNotMatch(shirt.field,/undefined|NaN|\bid=|<text|<script|<image|href=/);
    assert.doesNotMatch(shirt.art,/undefined|NaN|<script|<image|href=/);
  }
});

test('the gallery illustrates 12 preview cards; the three lamps stay in the home arena',()=>{
  let count=0;
  for(const [kind,rows] of Object.entries(Catalogue.previews)){
    if(kind==='lamps'){
      assert.equal(items[kind],undefined);
      continue;
    }
    assert.equal(window.Collection.byId[kind],undefined);
    const shown=Array.from(items[kind],({art,...row})=>{
      assert.match(art,/^<svg/);
      return row;
    });
    assert.deepEqual(shown,rows);
    count+=shown.length;
  }
  assert.equal(count,12);
});
