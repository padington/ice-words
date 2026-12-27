const test=require('node:test');
const assert=require('node:assert/strict');
const window={};
require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../collection.js'),'utf8'),{window});
const {items}=window.Collection;
test('Season preview: issues 3–12, unlocks and unique artwork',()=>{
  const expected={kits:[12,2,5],skates:[6,3,3],helmets:[8,4,3],goalie:[8,5,3],goals:[6,6,0],badges:[6,8,0],fans:[4,10,0],rink:[4,12,0],arena:[4,15,0],legends:[2,20,0]};
  const art=new Set();
  for(const [kind,[count,start,early]] of Object.entries(expected)){
    const rows=items[kind];
    assert.equal(rows.length,count);
    assert.equal(rows[0].level,start);
    assert.equal(rows.filter(x=>x.level<=5).length,early);
    for(const {name,level,price,art:svg} of rows){
      assert.ok(name&&level>=start&&level<=20&&Number.isInteger(price)&&price>0);
      assert.doesNotMatch(svg,/undefined|NaN/);
      art.add(svg);
    }
  }
  assert.equal(art.size,60);
});
