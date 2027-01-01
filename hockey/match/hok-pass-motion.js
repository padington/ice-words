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
    return {sweep:-8*reach+7*give,lean:5*reach-6*give,shift:4*reach-3*give};
  }
  // Once the skates have arrived only the receiving stick moves. Rotate
  // the same (36,3) blade point around its (0,-18) pivot without DOM reads.
  function receivePoint(phase,x,y,dir,scale){
    const {sweep,shift}=reception(phase),a=sweep*Math.PI/180;
    return visuals.contact(x,y,dir*(shift+36*Math.cos(a)-21*Math.sin(a)),
      shift+36*Math.sin(a)+21*Math.cos(a)-18,scale);
  }
  function pose(parts,phase,role,returnPass=false) {
    if (!(phase>0 && phase<1)) return;
    const ease=(a,b)=>ramp(phase,a,b);
    let sweep,lean;
    if (role==='sender' && phase<.48) {
      // Wrist flick: halve the sweep window around .26. Same 55% of
      // the drive at release, so the launch point stays on the old lane.
      // Unload the reversed grip earlier so its translation and rotation
      // do not both peak during the flick. Keep the same release pose.
      const peak = returnPass ? .15 : .18;
      const load = ease(returnPass ? .03 : .06,peak)*(1-ease(peak,release));
      const drive = ease(.205,.305)*(1-ease(.305,.48));
      sweep = 14*load-19*drive;
      lean = -7*load+9*ease(.18,.3)*(1-ease(.3,.48));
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
  // A pin has two beats on separate answers. Plant both skates as the
  // gap closes, then spring apart when the puck comes loose. Leave the
  // grip and the puck path alone, including any tackle instead of a pin.
  function pin(parts,from,to,id,t){
    const closing=from.kind==='shield'&&to.kind==='pin';
    if(!closing&&!(from.kind==='pin'&&to.kind==='loose'))return;
    const carrier=from.puck.owner;
    if(t<=0||t>=1||(id!==carrier&&id!==(carrier===9?8:5)))return;
    const press=closing?ramp(t,.26,.64)*(1-ramp(t,.78,1)):0;
    const kick=closing?0:ramp(t,0,.24)*(1-ramp(t,.24,.88));
    const lean=(id===carrier?13:17)*press-14*kick;
    parts.core+=` translateY(${7*press-3*kick}px) rotate(${lean}deg)`;
    parts.head+=` rotate(${-lean*.65}deg)`;
    parts.foot+=` translateX(${-8*press}px) rotate(${-22*press+10*kick}deg)`;
    parts.lead+=` rotate(${12*press-8*kick}deg)`;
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
    // Ease into the loaded key, strike on the original clock, then let
    // the raised stick linger through the flight before settling.
    const peak=release*.62;
    const ms=t<peak ? 155*.62*ramp(t,0,peak) : t<release ? 155*t/release :
      t<release+65/435 ? 155+435*(t-release) : 220+170*ramp(t,.46,.94);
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
  return Object.freeze({release,arrival,receivePoint,pose,shot,outlet,attempt,contest,oneTouch,pin});
})();
