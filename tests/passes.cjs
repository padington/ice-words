const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const fs=require('node:fs');
const ctx={Math:Object.create(Math)};
ctx.window=ctx;
for(const name of ['graphics/rink/visuals','hockey/modes/passes']){
  runInNewContext(fs.readFileSync(require.resolve('../'+name+'.js'),'utf8'),ctx);
}
const {project}=ctx.visuals;
const post=project(70,92)[0];
function checkBlade([x,y],side,puck){
  const [px,py]=project(...puck),[sx,sy]=project(x,y);
  const scale=project(x+1,y)[0]-sx;
  assert.ok(px>post+12,'puck clears the home post');
  assert.ok(Math.hypot(px-sx-44*side*scale,py-sy-11*scale)<1e-8);
}
for(const [n,total] of [[2,3],[3,4],[4,5],[4,6],[4,7],[4,8]]){
  test(`practice ${total} steps: both blades clear the home net, including legacy restores`,()=>{
    for(const value of [0,.499,.999])for(const legacy of [false,true]){
      ctx.Math.random=()=>value;
      const rush=ctx.makeRush(n,total);
      if(legacy){
        const offset=rush[0][0][0]-64;
        rush.forEach((line,t)=>line.forEach(p=>p[0]-=Math.round(offset*(1-t/(total-1)))));
      }
      const finish=JSON.stringify(rush.at(-1));
      const positions={};
      const player=(id,x,y)=>positions[id]=[x,y];
      for(let step=0;step<total;step++){
        let puck;
        ctx.passes({step,n,total,rush,player,restoring:legacy||step>0,puck:(x,y)=>puck=[x,y]});
        checkBlade(positions['blue-'+ctx.passes.carriers[total][step]],1,puck);
        for(let i=0;i<n;i++){
          const [x]=rush[step][i];
          assert.ok(x>=170&&x<=609);
          if(i)assert.ok(x-rush[step][i-1][0]>=111);
          for(const phase of ['guard','contact','carry']){
            const blade=ctx.markForward(rush,step,i,player,phase);
            checkBlade(positions['red-'+i],-1,blade);
          }
        }
      }
      assert.equal(JSON.stringify(rush.at(-1)),finish);
    }
  });
}
