const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const scene={};scene.window=scene;
vm.runInNewContext(require('node:fs').readFileSync(require.resolve('../solo.js'),'utf8'),scene);
test('shootout advances across the rink during answers, not after the last one',()=>{
  for(const total of [5,8,15]){
    let last=0;
    for(let i=0;i<=total*8;i++){
      const [x,y]=scene.soloPosition(i/8,total);
      assert.ok(x>last && y>=100 && y<=220);
      last=x;
    }
    assert.equal(scene.soloPosition(total-1,total)[0],580);
    assert.equal(last,624);
  }
});
