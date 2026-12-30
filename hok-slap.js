// Blue-line shot on the existing 5×5 rig. The caller owns the clock and puck.
window.HokSlap = (() => {
  'use strict';
  const release = .48;
  function smooth(t) {
    const x = Math.max(0,Math.min(1,t));
    return x*x*(3-2*x);
  }
  const move = (x,y) => `translate(${x}px,${y}px) `;

  // Compose over a fresh stride, in the skater's local (right-facing) frame.
  function pose(parts,t,role) {
    if (role !== 'sender' || t <= 0 || t >= 1) return;
    // SlapShot study 05: load, accelerate into contact, coast and settle.
    const load = smooth(t/.32);
    const strike = Math.max(0,Math.min(1,(t-.32)/(release-.32)));
    const wind = load*(1-strike**1.65);
    const finish = Math.max(0,Math.min(1,(t-release)/.15));
    const hold = 1-smooth((t-.63)/.37);
    const follow = (1-(1-finish)**2)*hold;
    const push = smooth((t-.29)/.19)*hold;
    const lift = smooth((t-.44)/.13)*(1-smooth((t-.66)/.24));
    const hips = -7*wind+6*push, dip = 7*wind+3*push-2*lift;
    const tilt = -19*wind+21*push;
    parts.body = move(hips,dip)+parts.body;
    parts.core += ` rotate(${tilt}deg)`;
    parts.head += ` rotate(${-tilt*.84}deg)`;
    parts.foot = move(-hips-4*lift,-dip-6*lift)+parts.foot+` rotate(${14*lift}deg)`;
    parts.lead = move(-hips,-dip)+parts.lead;

    // Rotate the whole grip, never the blade alone. Foreshorten the sweep
    // towards camera so the hook skims the ice instead of digging below it.
    // At release the hip offset cancels exactly, preserving stride contact.
    const angle = 155*wind-43*follow;
    const sweep = Math.sin(Math.PI*wind);
    parts.stick = move(-hips-5*wind+10*follow,-dip-6*wind-sweep*(4+16*(1-wind)**4))
      + `scaleY(${1-.45*sweep}) rotate(${angle}deg) `+parts.stick;
  }
  return {pose,release};
})();
