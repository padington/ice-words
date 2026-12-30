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

solo.startX=126;
solo.shotX=574;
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
solo.bankStep=total=>Math.ceil((total-1)/2);
solo.bankMs=860;
solo.bankDuration=(step,total)=>solo.variant==='board'&&step===solo.bankStep(total)&&
  !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?solo.bankMs:0;
solo.phase=(step,total)=>{
  if(step>=total-1)return 1+step-(total-1);
  const fraction=step/(total-1);
  if(solo.variant!=='board')return fraction;
  const reserved=272/(solo.shotX-44-solo.startX);
  return fraction*(1-reserved)+(step>=solo.bankStep(total)?reserved:0);
};
solo.route=function(p){
  const smooth=(a,b)=>PuckMoves.short((p-a)/(b-a)).stride;
  const wave=(a,b,c)=>smooth(a,b)-smooth(b,c);
  const u=Math.min(p,1),v=p-u;
  const distance=solo.shotX-44-solo.startX;
  let x=solo.startX+distance*u+44*v,y,lane,lean,fake=0,transfer=0;
  switch(solo.variant){
    case 'arc':
      y=193+50*smooth(0,.42)-88*smooth(.45,1)-21*wave(1,1.39,2);
      lean=wave(.34,.76,1.29)-.58*wave(1.27,1.55,2);
      lane=-14*lean;
      break;
    case 'fake':
      y=132+45*smooth(.18,.8)-22*smooth(.8,1)+19*wave(1,1.23,1.48)-20*wave(1.4,1.7,2);
      fake=wave(.97,1.21,1.38);
      transfer=wave(1.31,1.43,1.59);
      lane=16*wave(.68,1,1.48)-21*wave(1.34,1.57,1.96);
      lean=-wave(.88,1.19,1.4)+wave(1.32,1.56,2);
      break;
    case 'pace':
      x=solo.startX+distance*(.52*u+.48*smooth(0,.62))+44*(.35*v+.65*smooth(1.33,1.85));
      y=123+32*smooth(.24,1)+30*wave(1,1.26,1.61)-10*wave(1.53,1.72,2);
      lean=-1.25*wave(.92,1.24,1.45)+wave(1.31,1.57,2);
      lane=-12*lean;
      break;
    case 'board':
      y=129-24*wave(0,.5,1)+26*smooth(1,1.86);
      lean=.55*wave(.26,.73,1.15);
      lane=-12*wave(1,1.45,2);
      break;
  }
  // Preserve the X574 candidate's release (629,159) exactly.
  const [cx,cy]=visuals.contact(x,y,54-7*Math.abs(lane)/23+8*transfer,3+lane,1);
  const close=smooth(1.7,2);
  return {x,y,px:cx+(x+55-cx)*close,py:cy+(y+4-cy)*close,lean,fake,transfer};
};
// Keep both roots on their marks. A planted skate precedes the shift of
// weight; the keeper commits to a read, never to the exercise outcome.
solo.frame=function(p){
  const read=t=>Math.max(-1,Math.min(1,(solo.route(Math.min(t,1.33)).py-155)/38));
  const beat=Math.floor(p*3),t=p*3-beat;
  const a=read(Math.max(0,(beat-1)/3)),b=read(beat/3);
  const push=PuckMoves.short((t-.19)/.77).stride;
  const weight=(a+(b-a)*push)*PuckMoves.short(p/.36).stride*(1-PuckMoves.short((p-1.65)/.35).stride);
  return {...solo.route(p),weight,plant:Math.sin(Math.PI*t)*Math.sign(b-a)};
};

// Same clock as the stride. The first and last eighths stay on the blade;
// the middle 645 ms are two free, straight legs with one edge contact.
solo.bankPath=function(from,to){
  const at=t=>from+(to-from)*PuckMoves.long(t).stride;
  const send=1/8,receive=1-send;
  const launch=solo.route(at(send)),catchAt=solo.route(at(receive));
  const rim=260;
  return {
    hitX:(launch.px+catchAt.px)/2,
    sample(t){
      const u=(t-send)/(receive-send);
      const sweep=PuckMoves.short(t/send).stride-PuckMoves.short((t-receive)/send).stride;
      const free=u>=0&&u<=1;
      const px=launch.px+(catchAt.px-launch.px)*u;
      const py=u<=.5?rim+(launch.py+12-rim)*(1-2*u):rim+(catchAt.py+12-rim)*(2*u-1);
      const follow=PuckMoves.short((t-send)/.12).stride-PuckMoves.short((t-.68)/.17).stride;
      return {p:at(t),free,px,py,sweep,follow};
    }
  };
};
