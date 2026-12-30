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
  // Sample Attack's linear keyframes on coachIce's clock, including seeks.
  function sample({times,tracks},ms,apply) {
    let i=1;
    while(i<times.length-1 && times[i]<ms)i++;
    const u=Math.min(1,Math.max(0,(ms-times[i-1])/(times[i]-times[i-1])));
    const mix=(a,b)=>a+(b-a)*u;
    for(const [joint,values] of Object.entries(tracks)){
      const a=values[i-1],b=values[i];
      if(Array.isArray(a))apply(joint,mix(a[0],b[0]),mix(a[1],b[1]),mix(a[2],b[2]));
      else apply(joint,0,0,mix(a,b));
    }
  }
  let wrist;
  function shot(parts,t) {
    // Retain the pilot's release (.26) and leave room to settle before the next segment.
    wrist??=visuals.swingKeys(155,.85,true);
    const ms=t<.26 ? 155*t/.26 : 155+435*(t-.26);
    sample(wrist,ms,(joint,x,y,angle)=>{
      parts[joint]+=` rotate(${angle}deg)`;
    });
  }
  function outlet(joints,t) {
    const u=Math.min(1,t/.26),release=u*u*(3-2*u);
    const v=Math.min(1,Math.max(0,(t-.26)/.48)),reach=release*(1-v*v*(3-2*v));
    const hold=1-release;
    joints.core.style.transform=`rotate(${7*reach}deg)`;
    joints.mitt.style.transform=`translate(${7*hold+11*reach}px,${-11*hold+2*reach}px) rotate(${-35*hold+12*reach}deg)`;
  }
  function attempt(joints,duration) {
    // Start only once the shot is already flying. Recover inside the existing goal hold.
    const keys=visuals.defendKeys(duration*.4,duration*.6,false);
    return elapsed=>sample(keys,elapsed,(joint,x,y,r)=>{
      joints[joint].style.transform=x||y||r ? `translate(${x}px,${y}px) rotate(${r}deg)` : '';
    });
  }
  return Object.freeze({pose,shot,outlet,attempt});
})();
