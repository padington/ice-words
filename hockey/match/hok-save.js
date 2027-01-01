'use strict';

// One sample of the 5×5 save. cup-ice also seeks 1 → 0 before the first paint.
const HokSave = (() => {
  function ramp(t,a,b) {
    const u = Math.max(0,Math.min(1,(t-a)/(b-a)));
    return u*u*(3-2*u);
  }

  function move(joint,x,y,angle) {
    if (joint) joint.style.transform = x || y || angle
      ? `translate(${x}px,${y}px) rotate(${angle}deg)` : '';
  }

  function pose(joints,t,mode) {
    const caught = mode === 'catch';
    const push = ramp(t,0,.22)*(1-ramp(t,.22,.48));
    const shift = ramp(t,.04,.38)*(1-ramp(t,.62,1));
    const reach = ramp(t,.18,.56)*(1-ramp(t,.68,1));
    const drop = ramp(t,.2,.59)*(1-ramp(t,.66,1))*(caught ? .68 : 1);
    const hold = caught ? ramp(t,.24,.65) : 0;

    // The trailing skate plants first. Spread both pads around their own pivots
    // as in defense.js, leaving the blade on the ice, separate from the torso.
    move(joints.body,5*shift,0,0);
    move(joints.foot,-5*push-9*drop,0,12*drop);
    move(joints.lead,4*push+9*drop,-4*push,-12*drop);
    move(joints.core,5*drop,13*drop,12*drop+8*push);
    move(joints.stick,caught ? 0 : 6*reach,0,0);
    for (const side of [-1,1]) {
      move(joints[side<0?'left-pad':'right-pad'],side*(9*drop+4*push),6*drop,-side*(65*drop+22*push));
    }
    // Reach beyond the final pocket, then tuck back to cup-ice's outlet pose.
    if (caught) move(joints.mitt,7*hold+reach,-11*hold-2*reach,-35*hold-18*reach);
    else move(joints.mitt,-7*drop,-12*drop,-30*drop);
  }
  return {pose};
})();
