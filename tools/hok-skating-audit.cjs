'use strict';
// Offline differential only. No reference engine, replay or score override
// is loaded by the game. Run against the unmodified worktree base before QA.
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const {createRequire}=require('node:module'),{resolve}=require('node:path');
const live=require('../hockey/match/hok-flow').hokFlow(),lines=require('../hockey/match/hok-lines');
const n=Number(process.argv[2]||256),rev=process.argv[3]||'ea00c0d';
const exportsAt={};
const file=resolve(__dirname,'../hockey/match/hok-flow.js');
const source=execFileSync('git',['show',rev+':hockey/match/hok-flow.js'],{encoding:'utf8'});
new Function('module','require',source)(exportsAt,createRequire(file));
const base=exportsAt.exports.hokFlow();
const strip=s=>{const {skate,ice,...fields}=s;return {...fields,ice:frame(ice)}};
function frame(f){const {skating,...visible}=f;return visible}
function compare(a,b){
  assert.deepEqual(strip(b.next),a.next);assert.equal(b.goal,a.goal);
  assert.deepEqual(b.frames.map(frame),a.frames);
  for(const [i,f] of b.frames.entries())assert.deepEqual(lines.expand(f).players,lines.expand(a.frames[i]).players);
}
const add=(d,name)=>d[name]=(d[name]||0)+1;
// Euclidean distance to the closed segment, not a lag against the clock.
function visible({nodes}){
  return lines.ids.filter(id=>{
    const row=nodes[id],[x,y]=row[0],[u,v]=row.at(-1),dx=u-x,dy=v-y;
    return row.some(([a,b])=>{
      const t=Math.max(0,Math.min(1,((a-x)*dx+(b-y)*dy)/(dx*dx+dy*dy||1)));
      return Math.hypot(a-x-t*dx,b-y-t*dy)>=10;
    });
  }).length;
}
for(const mode of ['mixed50','wrong','clean']){
  const stats={mode,n,answers:0,losses:0,defence:0,immediate:0,home:0,away:0,starts:{},scale:{},playedScale:{},visibleScale:{},received:0,ends:{},played:0,phaseWidths:{},visiblePlays:0,visibleGames:0,bytes:0};
  for(let seed=1;seed<=n;seed++){
    let shown=false,seen=false,played=false,received=false;
    let a,b,r=seed*27191+998,priorLoss=false;
    const draw=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296);
    for(let period=1;period<=3;period++){
      const last=a,prev=b;
      a=base.open(period,last?.score,seed+period-1);b=live.open(period,prev?.score,seed+period-1);
      if(last){a.recent=last.recent;b.recent=prev.recent}
      for(let index=0;index<20;index++){
        try{
          const wrong=mode==='mixed50'?draw()<.5:mode==='wrong',late=mode==='mixed50'&&draw()<.25;
          assert.equal(base.task(a),live.task(b));assert.ok(live.validRoute(b));
          const before=b.skate;
          if(before){
            if(!b.build){
              add(stats.starts,before.route);add(stats.scale,before.scale);
              if(received)stats.received++;
              seen=false;played=false;
            }
            stats.bytes=Math.max(stats.bytes,Buffer.byteLength(JSON.stringify(b)));
          }
          // Compare eligibility even when this answer was not late.
          const x=base.steal(a),y=live.steal(b);
          assert.equal(!!x,!!y);if(x)compare(x,y);
          if(late&&x){
            a=x.next;b=y.next;stats.losses++;
            if(b.route==='defend')stats.defence++;
            assert.equal(base.task(a),live.task(b));
          }
          const answer={period,index,wrong,hint:false,corrected:true};
          const prior=b.ice;
          const ref=base.complete(a,answer),turn=live.complete(b,answer);
          compare(ref,turn);stats.answers++;
          const ice=turn.next.ice;
          received=ice.possession&&(ice.possession!==prior.possession||ice.kind==='outlet'||prior.puck.anchor==='mitt');
          if(turn.goal)stats[turn.goal]++;
          if(priorLoss&&turn.goal==='home')stats.immediate++;
          priorLoss=late&&!!y;
          if(before){
            if(priorLoss)add(stats.ends,'timer');
            else if(turn.frames[0].skating&&turn.next.skate===before){
              const width=visible(turn.frames[0].skating);
              add(stats.phaseWidths,width);stats.played++;
              if(!played){add(stats.playedScale,before.scale);played=true}
              if(width&&!seen){
                add(stats.visibleScale,before.scale);stats.visiblePlays++;seen=true;shown=true;
              }
            }
            else add(stats.ends,turn.frames[0].kind);
          }
          a=ref.next;b=turn.next;
        }catch(error){console.error({mode,seed,period,index});throw error}
      }
    }
    if(shown)stats.visibleGames++;
  }
  console.log(JSON.stringify(stats));
}
