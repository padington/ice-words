const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const window={};
runInNewContext(require('node:fs').readFileSync(require.resolve('../hockey/motion/puck-moves.js'),'utf8'),{window});
const moves=window.PuckMoves;

test('five shootout stages and team choices are situational',()=>{
  assert.deepEqual(Array.from({length:5},(_,step)=>moves.choose({mode:4,step,total:5})),
    ['short','long','long','cross','short']);
  const team={mode:0,step:0,total:3,distance:140,fast:true};
  assert.equal(moves.choose(team),'long');
  for(const flag of [{step:2},{miss:true},{fast:false}])assert.equal(moves.choose({...team,...flag}),'short');
  for(const flag of [{distance:45},{pressure:true}])assert.equal(moves.choose({...team,...flag}),'cross');
});

test('each clip starts at the live position, moves forward, and ends at the next contact',()=>{
  for(const kind of ['short','long','cross']){
    const clip=moves.clip({kind,from:{x:120,y:168},to:{x:178,y:128},puck:{x:186,y:175},side:-1,lane:-9});
    const a=clip.frames[0],b=clip.frames.at(-1);
    assert.deepEqual([a.x,a.y,a.px,a.py],[120,168,186,175]);
    assert.deepEqual([b.x,b.y,b.px,b.py],[178,128,233,123]);
    assert.ok(clip.frames.every((f,i)=>!i||f.px>=clip.frames[i-1].px));
  }
});

test('all joins are continuous; blade changes sides behind a coasting puck',()=>{
  for(const style of ['short','long','cross','combo']){
    const parts=moves.compose(moves.sequence(style));
    let prev;
    for(const part of parts){
      for(const f of part.frames){
        if(prev){
          if(f.t===0)for(const key of ['x','y','px','py'])assert.equal(f[key],prev[key]);
          assert.ok(f.px>=prev.px);
          if(f.py!==prev.py)assert.ok((f.py-prev.py)*(f.grip.tip.y+f.y-f.py)<0);
          if(f.grip.tip && Math.abs(f.grip.tip.y+f.y-f.py)<6)assert.ok(f.x+f.grip.tip.x<f.px-16);
        }
        prev=f;
      }
    }
    assert.equal(prev.x,style==='combo'?402:298);
  }
});
