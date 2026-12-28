// The first answers cover the rink. Only the final stick-length is left for the shot.
function soloPosition(step,total){
  if(step>=total)return [624,155];
  if(step>=total-1)return [580+44*(step-total+1),155];
  const p=step/Math.max(1,total-1);
  return [90+490*p,168-13*p-49*Math.sin(3*Math.PI*p)];
}

window.solo = function ({ step, total, flight, power=0, player, puck, move, layer }) {
  const [x,y]=soloPosition(step,total);
  player('solo', x, y, 'blue', '9');
  player('rival', 718, 161 + (y-155)*.34, 'keeper');
  document.getElementById('disk').classList.add('solo-carry');
  puck(x + 55, y + 4);

  if (step !== total) return;

  move(420, () => {
    document.getElementById('disk').classList.remove('solo-carry');
    visuals.wake(755,116,flight,power);
    puck(755,116);
  });
  move(420 + flight, () => {
    layer.innerHTML = `<circle cx="755" cy="116" r="8" fill="none" stroke="#ffac19" stroke-width="4" opacity="0">
      <animate attributeName="r" from="8" to="30" dur="${visuals.motionMs(500)}ms"/>
      <animate attributeName="opacity" from="1" to="0" dur="${visuals.motionMs(500)}ms"/>
    </circle>`;
  });
};

// Move the roots, not a temporary offset that snaps back when a word ends.
solo.carry=function(actor,step,total,fraction,ms,rival){
  const [x,y]=soloPosition(step+fraction,total);
  const disk=document.getElementById('disk');
  if(rival)rival.style.transform=`translate(718px,${161+(y-155)*.34}px)`;
  actor.style.transitionDuration=disk.style.transitionDuration=visuals.motionMs(ms)+'ms';
  actor.style.transform=`translate(${x}px,${y}px)`;
  disk.style.transform=`translate(${x+55}px,${y+4}px)`;
};
