const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const scene={};scene.window=scene;
vm.runInNewContext(require('node:fs').readFileSync(require.resolve('../solo.js'),'utf8'),scene);
test('shootout advances across the rink during answers, not after the last one',()=>{
  for(const total of [2,3,4]){
    let last=0;
    for(let i=0;i<=total*8;i++){
      const [x,y]=scene.soloPosition(i/8,total);
      assert.ok(x>last && y>=100 && y<=220);
      last=x;
    }
    assert.equal(scene.soloPosition(total-1,total)[0],530);
    assert.equal(last,574);
  }
});

for(const file of ['puck-moves','visuals']){
  vm.runInNewContext(require('node:fs').readFileSync(require.resolve(`../${file}.js`),'utf8'),scene);
}
const {solo}=scene;
test('all routes are invertible and finish at the same stick length and release',()=>{
  for(const variant of ['arc','fake','pace','board']){
    solo.variant=variant;
    for(const n of [2,3,4]){
      let last=0;
      for(let i=0;i<=100*n;i++){
        const {x,y,px,py}=solo.frame(solo.phase(i/100,n));
        assert.ok(x>last&&y>80&&y<250&&px>x&&py<260);
        if(i===100*(n-1))assert.equal(x,530);
        if(i===100*n)assert.deepEqual([x,y,px,py],[574,155,629,159]);
        last=x;
      }
    }
  }
  solo.variant=null;
});
test('both outcomes keep the same deadline and Puck Engine requests',()=>{
  const {wake}=scene.visuals;
  scene.visuals.wake=()=>{};
  scene.document={getElementById:()=>({classList:{add(){},remove(){}}})};
  try{
    for(const variant of ['arc','fake','pace','board',null])for(const blocked of [false,true]){
      solo.variant=variant;
      const events=[],points=[];
      solo({step:2,total:2,blocked,flight:275,layer:{},player(){},puck(x,y,{kind,phase,ms}){points.push([x,y,kind||phase,ms])},move(ms,fn){events.push(ms);fn()}});
      assert.deepEqual(events,[420,695]);
      assert.deepEqual(points[0],[629,159,'carry',undefined]);
      assert.deepEqual(points.slice(1),blocked?[[696,130,'block',275],[620,82,'rebound',275]]:[[755,116,'shot',275]]);
    }
  }finally{scene.visuals.wake=wake;solo.variant=null}
});
test('normal shootouts rotate all four routes and replay from saved answers',()=>{
  for(const total of [2,3,4]){
    const seen=new Set();
    for(const word of ['ice','play','shot','goal','puck','mask','net','pass','stick','skate']){
      const cards=['red','blue','team'].slice(0,total-1).concat(word).map(w=>['',w]);
      const route=solo.pick(cards);
      seen.add(route);
      assert.equal(solo.pick(JSON.parse(JSON.stringify(cards))),route);
      assert.equal(solo.preview(route),route);
    }
    assert.deepEqual([...seen].sort(),['arc','board','fake','pace']);
  }
});

test('a long word reserves the entire bank, even when the last letter is delayed',()=>{
  solo.variant='board';
  try{
    for(const n of [2,3,4]){
      const beat=solo.bankStep(n);
      assert.equal(solo.bankDuration(n,n),0);
      assert.equal(solo.bankDuration(beat,n),860);
      for(const letters of [1,4,20,1000]){
        const start=solo.phase(beat-1/letters,n),end=solo.phase(beat,n);
        assert.ok(solo.route(end).x-solo.route(start).x>=272);
        const path=solo.bankPath(start,end);
        const [send,hit,catchAt]=[.125,.5,.875].map(t=>path.sample(t));
        assert.equal(hit.py,260);assert.ok(Math.abs(hit.px-path.hitX)<1e-6);
        assert.ok(catchAt.px-send.px>215);
        for(const item of [send,catchAt]){
          const player=solo.route(item.p);
          assert.ok(Math.abs(item.px-player.px)<1e-6);assert.ok(Math.abs(item.py-player.py-12)<1e-6);
          assert.ok(hit.py-item.py>105);
        }
        const samples=Array.from({length:41},(_,i)=>path.sample(i/40));
        assert.equal(samples.filter(f=>f.free).length,31);
        assert.equal(samples.filter(f=>f.free&&f.py===260).length,1);
        assert.ok(Math.abs(samples.at(-1).p-end)<1e-6);
      }
    }
  }finally{solo.variant=null}
});
