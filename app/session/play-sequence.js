'use strict';

// One clock per arena, shared by the mode's release, the result and the next
// prompt. Match controllers can launch a turn without scheduling practice UI.
function createPlaySequence({clock=globalThis,timers=[],visuals,rewards,prepare,render,started,impact,ready}){
  let generation=0;
  function move(ms,fn){
    const owner=generation;
    const id=clock.setTimeout(()=>{
      // A queued callback must not touch a new round, even if its ID was reused.
      if(owner!==generation)return;
      const index=timers.indexOf(id);
      if(index<0)return;
      timers.splice(index,1);
      fn();
    },ms);
    timers.push(id);
  }
  const rinkMove=(ms,fn)=>move(visuals.motionMs(ms),fn);
  function cancel(){
    generation++;
    for(const id of timers)clock.clearTimeout(id);
    timers.length=0;
  }

  function launch({mode,step,total,actors,order,attack,power,carryMs},outcome){
    // A whole-answer self-pass owns the rink clock in both practice and cup.
    const flight=carryMs||Math.round(460-240*power);
    prepare(flight,attack?0:visuals.motionMs(flight),visuals.motionMs(Math.min(390,flight)));
    const event=attack?.turns[step-1],carryOnly=event?.carry;
    if(!carryOnly||attack.wrap){
      const action={mode,step,total,power,actors,order,flight,carryOnly,routed:!!attack,slap:attack?.k===3};
      if(event?.to!=null&&!event.shot&&!carryOnly){
        action.reception={dx:event.q[0]-event.p[0],tail:(attack.holds[step]-event.b)*1000/visuals.motionMs(1)};
      }else if(!attack&&mode<4&&step<total&&visuals.motionMs(1)>1){
        // The old combination may reopen input at impact. Bound the tail
        // in real time; the workshop has no prompt and keeps the full clip.
        action.reception={tail:144/visuals.motionMs(1)};
      }
      visuals.action(action);
    }
    // Attack owns the entire route (including a carry or rebound). Other modes
    // schedule the blade release from render, before any result at the same time.
    const routeMs=render(power,outcome);
    return {flight,routeMs};
  }

  function play(turn,{queue,read,delay=0}){
    function begin(){
      const owner=generation;
      const {mode,step,total,actors,attack}=turn;
      const {flight,routeMs}=launch(turn);
      if(owner!==generation)return;
      const final=step===total,keeper=mode===5;
      started(final);
      if(owner!==generation)return;
      const teamParty=final&&mode<4&&rewards.teamParty(queue);
      const release=mode===4?(final?420:0):(keeper||!final?95:155);
      const contact=attack?routeMs:flight+release;
      if(keeper||final)rinkMove(contact,()=>{
        impact(final);
        if(owner!==generation)return;
        if(keeper)visuals.save();else visuals.goal();
        if(final&&owner===generation)rewards.victory({mode,actors,teamParty});
      });
      // Only rink durations scale. Keep the real-time reading minimum and
      // never time the next prompt before a slow pass reaches its receiver.
      let wait;
      if(final)wait=visuals.motionMs(contact+(teamParty?2450:1550));
      else if(keeper)wait=visuals.motionMs(contact+flight+300);
      else if(attack)wait=visuals.motionMs(contact+80);
      else if(turn.carryMs)wait=visuals.motionMs(contact);
      else wait=Math.max(flight+290,visuals.motionMs(contact));
      move(Math.max(wait,read?950:0),()=>ready(final));
    }
    // A last-letter recovery has already been scored. Delay only the launch.
    if(delay>0)move(delay,begin);else begin();
  }
  return {move,rinkMove,cancel,launch,play};
}
if(typeof module!=='undefined')module.exports={createPlaySequence};
