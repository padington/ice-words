// The first answers cover the rink. Only the final stick-length is left for the shot.
function soloPosition(step,total){
  const shotX=solo.shotX;
  if(step>=total)return [shotX,155];
  if(step>=total-1)return [shotX-44+44*(step-total+1),155];
  const p=step/Math.max(1,total-1);
  const u=Math.max(0,(p-.6)/.4);
  return [solo.startX+(580-solo.startX)*p-(624-shotX)*u*u*(3-2*u),168-13*p-49*Math.sin(3*Math.PI*p)];
}

window.solo = function ({ step, total, flight, power=0, blocked=false, restoring=false, player, puck, move, layer }) {
  const route=solo.variant&&solo.route(solo.phase(step,total));
  const [x,y]=route?[route.x,route.y]:soloPosition(step,total);
  const actor=player('solo', x, y, 'blue', '9');
  const rival=player('rival',solo.keeperX,solo.keeperY+(route?0:(y-155)*.34),'keeper');
  document.getElementById('disk').classList.add('solo-carry');
  const carry=route&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  puck(carry?route.px:x+55,carry?route.py:y+4,{phase:'carry'});
  if(carry&&restoring&&actor&&rival)visuals.soloTouch(actor,rival,solo.phase(step,total),0,1);

  if (step !== total) return;

  const [tx,ty]=blocked?solo.block:[755,116];
  let catchPuck;
  move(420, () => {
    if(rival)visuals.syncSoloRelease(420);
    document.getElementById('disk').classList.remove('solo-carry');
    if(rival)catchPuck=visuals.releaseSolo(rival,flight,blocked);
    visuals.wake(tx,ty,flight,power);
    puck(tx,ty,{kind:blocked?'block':'shot',ms:flight});
  });
  move(420 + flight, () => {
    if(blocked){
      catchPuck?.();
      puck(620,82,{kind:'rebound',ms:flight});
      return;
    }
    const [px,py]=visuals.project(tx,ty);
    layer.innerHTML = `<circle cx="${px}" cy="${py}" r="8" fill="none" stroke="#ffac19" stroke-width="4" opacity="0">
      <animate attributeName="r" from="8" to="30" dur="${visuals.motionMs(500)}ms"/>
      <animate attributeName="opacity" from="1" to="0" dur="${visuals.motionMs(500)}ms"/>
    </circle>`;
  });
};

// Move the roots, not a temporary offset that snaps back when a word ends.
solo.carry=function(actor,step,total,fraction,ms,rival){
  if(solo.variant){
    PuckEngine.carry();
    return visuals.soloTouch(actor,rival,solo.phase(step+fraction,total),ms,1);
  }
  const [x,y]=soloPosition(step+fraction,total);
  const disk=document.getElementById('disk');
  if(rival)visuals.place(rival,solo.keeperX,solo.keeperY+(y-155)*.34);
  actor.style.transitionDuration=disk.style.transitionDuration=visuals.motionMs(ms)+'ms';
  visuals.place(actor,x,y);
  PuckEngine.place(x+55,y+4,{phase:'carry'});
};

solo.startX=SoloSampler.startX;
solo.shotX=SoloSampler.shotX;
solo.keeperX=718;
solo.keeperY=161;
solo.block=[696,130];
solo.preview=name=>['A','arc','fake','pace','board'].includes(name)?name:null;
// One continuous route. 0..1 covers the approach, 1..2 the last answer.
// Use answer text, not the exercise RNG or mutable progress, as the ticket.
solo.pick=queue=>{
  let key=0;
  for(const c of queue.map(q=>q[1]).join('|'))key=(31*key+c.charCodeAt(0))>>>0;
  return ['arc','pace','fake','board'][key%4];
};
// Before the last letter, leave an entire stride across the rink unspent.
// Both a one-tap choice and a restored long word use the same boundary.
solo.bankStep=SoloSampler.bankStep;
solo.bankMs=860;
solo.bankDuration=(step,total)=>solo.variant==='board'&&step===solo.bankStep(total)&&
  !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?solo.bankMs:0;
solo.phase=(step,total)=>SoloSampler.phase(solo.variant,step,total);
solo.route=p=>SoloSampler.route(solo.variant,p);
solo.frame=p=>SoloSampler.frame(solo.variant,p);
solo.bankPath=SoloSampler.bankPath;
