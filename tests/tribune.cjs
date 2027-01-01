const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const fs=require('node:fs');
const ctx={};
ctx.window=ctx;
for(const file of ['graphics/rink/visuals.js','hockey/modes/passes.js','hockey/motion/puck-moves.js','hockey/motion/solo-sampler.js','hockey/modes/solo.js','hockey/modes/goalie.js']){
  runInNewContext(fs.readFileSync(require.resolve('../'+file),'utf8'),ctx);
}
const {project}=ctx.visuals;
test('central stand: symmetric lines, vertical posts, larger foreground',()=>{
  for(const y of [12,92,140,188,268]){
    assert.equal(project(400,y)[0],400);
    assert.equal(project(229,y)[0]+project(571,y)[0],800);
    assert.equal(project(730,y)[0],project(730,y,29)[0]);
  }
  assert.ok(project(730,188)[0]>project(730,92)[0]);
  assert.ok(project(9,268)[0]>0 && project(791,268)[0]<800);
});
test('the camera round trip preserves puck paths behind the net',()=>{
  for(const x of [90,400,730,820])for(const y of [12,92,140,188,268]){
    const [u,v]=ctx.visuals.unproject(...project(x,y));
    assert.ok(Math.hypot(x-u,y-v)<1e-8);
  }
});
test('passes, shootouts and saves use the projected puck endpoint for the wake',()=>{
  const layer={};
  ctx.document={getElementById:()=>({classList:{add(){},remove(){}}})};
  let pos,trail;
  const wake=ctx.visuals.wake;
  ctx.visuals.wake=(x,y)=>{trail=project(x,y)};
  try {
    const scene={layer,player(){},puck(x,y){pos=project(x,y)},move(ms,fn){fn()},flight:300};
    ctx.passes({...scene,step:1,n:2,rush:ctx.makeRush(2,3),total:3});
    assert.deepEqual(trail,pos);
    ctx.solo({...scene,step:5,total:5});
    assert.deepEqual(trail,pos);
    assert.ok(layer.innerHTML.includes(`cx="${pos[0]}" cy="${pos[1]}"`));
    const scene5={...scene,order:[0,1,2],total:1};
    ctx.goalie({...scene5,step:0});
    assert.ok(layer.innerHTML.includes('M'+pos.join(' ')));
    ctx.goalie({...scene5,step:1});
    assert.ok(layer.innerHTML.includes('L'+pos.join(' ')));
    assert.deepEqual(trail,pos);
  }finally{ctx.visuals.wake=wake}
});
