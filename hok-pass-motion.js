// Local joints only: RinkTurn already mirrors the whole stride for the other team.
window.HokPassMotion = (() => {
  'use strict';
  function pose(parts,phase,role) {
    if (!(phase>0 && phase<1)) return;
    const ramp = (a,b) => {
      const t = Math.min(1,Math.max(0,(phase-a)/(b-a)));
      return t*t*(3-2*t);
    };
    let sweep,lean;
    if (role==='sender' && phase<.64) {
      // Load against the rear leg, sweep through contact at .26, then follow through.
      const load = ramp(0,.15)*(1-ramp(.15,.26));
      const drive = ramp(.15,.35)*(1-ramp(.35,.61));
      sweep = 14*load-19*drive;
      lean = -7*load+9*ramp(.13,.31)*(1-ramp(.31,.64));
      parts.foot += ` rotate(${6*load-11*drive}deg)`;
      parts.stick += ` translate(${-7*load+4*drive}px,${-6*load+5*drive}px)`;
    } else if (role==='receiver' && phase>.61) {
      // Offer the blade, then yield under the puck after .86 instead of snapping to rest.
      const reach = ramp(.61,.84)*(1-ramp(.86,.94));
      const give = ramp(.86,.94)*(1-ramp(.94,1));
      sweep = -8*reach+7*give;
      lean = 4*reach-4*give;
      parts.stick += ` translate(${4*reach-3*give}px,${4*reach-3*give}px)`;
    } else return;
    parts.stick += ` rotate(${sweep}deg)`;
    parts.core += ` rotate(${lean}deg)`;
    parts.head += ` rotate(${-lean*.7}deg)`;
  }
  return Object.freeze({pose});
})();
