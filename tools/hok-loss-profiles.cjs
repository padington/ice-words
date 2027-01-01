'use strict';
// Manual model audit for #166. Not part of node --test or the browser suite.
// node tools/hok-loss-profiles.cjs [path/to/worktree]
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const {hokFlow}=require(path.join(root,'hockey/match/hok-flow.js'));
const profiles=[['clean',0,0],['mixed25',.25,.25],['mixed50',.5,.25],['everyTimeout',0,1],['everyWrong',1,0]];

function run(name,errorRate,timeoutRate) {
  const totals={name,matches:0,answers:0,wrong:0,eligible:0,losses:0,
    homeShots:0,awayShots:0,noAwayShot:0,homeWins:0,draws:0,awayWins:0,
    immediate:0,awayContinues:0,loose:0,intercepts:0};
  for(let seed=1;seed<=256;seed++) {
    const flow=hokFlow();
    let r=seed*27191+998;
    const random=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296);
    let state;
    const before=totals.awayShots;
    for(let period=1;period<=3;period++) {
      // hockey/match/hok-match.js carries the score and recent routes, not the previous
      // period's rolled seed. The profile's RNG continues across periods.
      const previous=state;
      state=flow.open(period,previous?.score,(seed+period-1)>>>0);
      if(previous)state.recent=previous.recent;
      for(let index=0;index<20;index++) {
        const label=`${name} seed=${seed} period=${period} card=${index+1}`;
        // Consume both draws even for cards where no timer can run.
        const wrong=random()<errorRate, late=random()<timeoutRate;
        const eligible=state.ice.possession==='home'&&!state.immune;
        if(eligible)totals.eligible++;
        if(wrong)totals.wrong++;
        if(eligible&&late) {
          const loss=flow.steal(state);
          assert.ok(loss,label);
          assert.equal(loss.next.done,index,label);
          assert.equal(loss.next.ice.possession,'away',label);
          assert.deepEqual(loss.next.score,state.score,label);
          state=loss.next;
          totals.losses++;
        }
        const turn=flow.complete(state,{index,period,wrong,hint:false,corrected:true});
        assert.ok(turn,label);
        assert.equal(turn.next.done,index+1,label);
        totals.answers++;
        for(const frame of turn.frames)if(frame.kind==='shot') {
          assert.ok(frame.direction===1||frame.direction===-1,label);
          if(frame.direction===1)totals.homeShots++;
          else totals.awayShots++;
        }
        state=turn.next;
        if(eligible&&late) {
          // Count possession after the answer separately from the animation
          // kind. A loose puck is neither a recovery nor retained possession.
          if(turn.frames[0].kind==='intercept')totals.intercepts++;
          if(state.ice.possession==='home')totals.immediate++;
          else if(state.ice.possession==='away')totals.awayContinues++;
          else totals.loose++;
        }
      }
      assert.equal(state.ice.kind,'whistle',`${name} seed=${seed} period=${period}`);
    }
    totals.matches++;
    if(totals.awayShots===before)totals.noAwayShot++;
    const {home,away}=state.score;
    if(home>away)totals.homeWins++;
    else if(home<away)totals.awayWins++;
    else totals.draws++;
  }
  assert.equal(totals.answers,256*3*20);
  assert.equal(totals.immediate+totals.awayContinues+totals.loose,totals.losses);
  return totals;
}
for(const profile of profiles)console.log(JSON.stringify(run(...profile)));
