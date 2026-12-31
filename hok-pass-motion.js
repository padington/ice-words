// Local joints only: RinkTurn already mirrors the whole stride for the other team.
window.HokPassMotion = (() => {
  'use strict';
  const release=.26,arrival=.86;
  function ramp(phase,a,b){
    const t = Math.min(1,Math.max(0,(phase-a)/(b-a)));
    return t*t*(3-2*t);
  }
  function reception(phase){
    const reach=ramp(phase,.61,.84)*(1-ramp(phase,arrival,.94));
    const give=ramp(phase,arrival,.94)*(1-ramp(phase,.94,1));
    return {sweep:-8*reach+7*give,lean:4*reach-4*give,shift:4*reach-3*give};
  }
  // Once the skates have arrived only the receiving stick moves. Rotate
  // the same (36,3) blade point around its (0,-18) pivot without DOM reads.
  function receivePoint(phase,x,y,dir,scale){
    const {sweep,shift}=reception(phase),a=sweep*Math.PI/180;
    return visuals.contact(x,y,dir*(shift+36*Math.cos(a)-21*Math.sin(a)),
      shift+36*Math.sin(a)+21*Math.cos(a)-18,scale);
  }
  function pose(parts,phase,role) {
    if (!(phase>0 && phase<1)) return;
    const ease=(a,b)=>ramp(phase,a,b);
    let sweep,lean;
    if (role==='sender' && phase<.64) {
      // Load against the rear leg, sweep through contact at .26, then follow through.
      const load = ease(0,.15)*(1-ease(.15,release));
      const drive = ease(.15,.35)*(1-ease(.35,.61));
      sweep = 14*load-19*drive;
      lean = -7*load+9*ease(.13,.31)*(1-ease(.31,.64));
      parts.foot += ` rotate(${6*load-11*drive}deg)`;
      parts.stick += ` translate(${-7*load+4*drive}px,${-6*load+5*drive}px)`;
    } else if (role==='receiver' && phase>.61) {
      // Offer the blade, then yield under the puck after .86 instead of snapping to rest.
      const hand=reception(phase);
      sweep=hand.sweep;lean=hand.lean;
      parts.stick += ` translate(${hand.shift}px,${hand.shift}px)`;
    } else return;
    parts.stick += ` rotate(${sweep}deg)`;
    parts.core += ` rotate(${lean}deg)`;
    parts.head += ` rotate(${-lean*.7}deg)`;
  }
  // Move the whole grip, compensating the rotation about (0,-18) so the
  // contact point (36,3) follows the intended sweep instead of lifting.
  function contest(parts,plan,id,t){
    if(t<=0||t>=1)return;
    const ramp=(a,b)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)};
    const won=id===plan.winner;
    let lean,angle,x,y;
    if(plan.draw){
      if(id!==9&&id!==8)return;
      // Both centres close on the dot before either pulls away.
      const load=ramp(0,.19)*(1-ramp(.19,plan.meet));
      const close=ramp(.15,plan.meet)*(1-ramp(plan.meet,.8));
      const sweep=ramp(plan.meet,.72)*(1-ramp(.72,1));
      lean=8*close+(won?4:-6)*sweep;
      angle=13*load+(won?-14:17)*sweep;
      x=-8*load+plan.dotX*close-(won?9:6)*sweep;
      y=3*load-3*close+(won?-6:7)*sweep;
    }else if(won){
      const reach=ramp(.18,plan.meet)*(1-ramp(plan.meet,1));
      const give=ramp(plan.meet,.87)*(1-ramp(.87,1));
      lean=9*reach-5*give;
      angle=-11*reach+8*give;
      // Bend over a planted leading edge in traffic. The free skate opens
      // behind the hips; counter the dip at the grip to keep the same contact.
      const dip=4*reach;
      parts.body+=` translateY(${dip}px)`;
      parts.lead+=` translateY(${-dip}px)`;
      parts.foot+=` translate(${-7*reach}px,${-dip}px)`;
      x=plan.x*reach;y=plan.y*reach-dip;
    }else if(id===plan.sender){
      if(plan.pass)return pose(parts,t,'sender');
      const lose=ramp(.32,.7)*(1-ramp(.7,1));
      lean=-6*lose;angle=15*lose;x=-7*lose;y=4*lose;
    }else return;
    const a=angle*Math.PI/180,c=1-Math.cos(a),s=Math.sin(a);
    parts.stick+=` translate(${x+36*c+21*s}px,${y+21*c-36*s}px) rotate(${angle}deg)`;
    parts.core+=` rotate(${lean}deg)`;
    parts.head+=` rotate(${-lean*.72}deg)`;
    parts.foot+=` rotate(${-1.3*lean}deg)`;
    parts.lead+=` rotate(${.65*lean}deg)`;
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
  // Attack k=5 strikes immediately. Keep part of the follow-through while
  // the puck is still in flight, even across a goalkeeper card or reload.
  function oneTouch(parts,t,settle=0){
    wrist??=visuals.swingKeys(155,.85,true);
    const ms=t<.26 ? 155*t/.26 : t<.5 ? 155+65*(t-.26)/.24 : 220+34*(t-.5)/.5;
    sample(wrist,ms+136*settle,(joint,x,y,angle)=>{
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
  return Object.freeze({release,arrival,receivePoint,pose,shot,outlet,attempt,contest,oneTouch});
})();
