// The first answers cover the rink. Only the final stick-length is left for the shot.
function soloPosition(step,total){
  if(step>=total)return [624,155];
  if(step>=total-1)return [580+44*(step-total+1),155];
  const p=step/Math.max(1,total-1);
  return [90+490*p,168-13*p-49*Math.sin(3*Math.PI*p)];
}

window.solo = function ({ step, total, flight, power=0, blocked=false, player, puck, move, layer }) {
  const [x,y]=soloPosition(step,total);
  player('solo', x, y, 'blue', '9');
  player('rival', 718, 161 + (y-155)*.34, 'keeper');
  document.getElementById('disk').classList.add('solo-carry');
  puck(x + 55, y + 4,{phase:'carry'});

  if (step !== total) return;

  const [tx,ty]=blocked?[696,130]:[755,116];
  move(420, () => {
    document.getElementById('disk').classList.remove('solo-carry');
    visuals.wake(tx,ty,flight,power);
    puck(tx,ty,{kind:blocked?'block':'shot',ms:flight});
  });
  move(420 + flight, () => {
    if(blocked){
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
  const [x,y]=soloPosition(step+fraction,total);
  const disk=document.getElementById('disk');
  if(rival)visuals.place(rival,718,161+(y-155)*.34);
  actor.style.transitionDuration=disk.style.transitionDuration=visuals.motionMs(ms)+'ms';
  visuals.place(actor,x,y);
  PuckEngine.place(x+55,y+4,{phase:'carry'});
};
