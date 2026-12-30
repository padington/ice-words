// One ordinary 5×5 carry, sampled on coachIce's clock. No timers or DOM ownership.
window.HokDribble = (() => {
  'use strict';
  // One full skating step (82 rink units in stride) per half second.
  const fastSpeed = 82/.5;

  // Decide once from the expanded route. A typing preview must not turn a
  // sprint into a short touch just because the last letter came in late.
  function plan(from,to,duration,pressure=false) {
    const owner = from.puck.owner;
    if (to.kind!=='carry' || to.rim || owner==null || owner!==to.puck.owner ||
        from.puck.anchor!=='blade' || to.puck.anchor!=='blade' || !(duration>0)) return null;
    const players = from.launch || from.players;
    const [x,y] = players[owner], [tx,ty] = to.players[owner];
    const speed = Math.hypot(tx-x,ty-y)*1000/duration;
    let distance = Infinity, side = y<140 ? 1 : -1;
    for (const id of HokLines.ids) {
      if (HokLines.isHome(id)===HokLines.isHome(owner)) continue;
      const [rx,ry] = players[id];
      const gap = Math.hypot(rx-x,ry-y);
      if (gap<distance) {
        distance = gap;
        side = Math.sign(y-ry) || (y<140 ? 1 : -1);
      }
    }
    // Keep the lateral touch inside the boards even when pinned on a wing.
    if (Math.min(y,ty)<55) side=1;
    if (Math.max(y,ty)>245) side=-1;
    const kind = PuckMoves.choose({pressure,distance,fast:speed>=fastSpeed});
    return {kind,owner,side};
  }

  function sample(plan,phase) {
    const {kind,owner,side} = plan;
    const t = Math.min(1,Math.max(0,phase));
    // As in visuals.takeTouch: two short opposing sweeps within the same
    // interval. Return to the centre lane for the next pass or checkpoint.
    const cross = kind==='cross', back = cross && t>=.5;
    const u = cross ? 2*t-Number(back) : t;
    const move = PuckMoves[kind](u);
    const progress = v => cross ? (Number(back)+v)/2 : v;
    const lane = cross ? 10*side*PuckMoves.cross(back?1-u:u).stride : 0;
    const sweep = u<1/2.6 ? Math.sin(Math.PI*u*2.6) : 0;
    const reach = move.reach*sweep;
    return {owner,t,stride:progress(move.stride),slide:progress(move.slide),lane,reach};
  }

  // Apply only to the carrier's fresh stride. Keep both gloves and the shaft
  // together; RinkTurn already mirrors x, while lane is rink y for either team.
  function pose(parts,touch) {
    const {t,reach,lane} = touch;
    if (t===0 || t===1) return;
    const lean = .5*reach+.4*lane;
    parts.core += ` rotate(${lean}deg)`;
    parts.head += ` rotate(${-lean*.7}deg)`;
    const angle = .95*lane-1.1*reach;
    parts.stick += ` translate(${reach-3*Math.sin(Math.PI*t)}px,${.4*lane+.5*reach}px) rotate(${angle}deg)`;
  }

  // Both endpoints are actual blade contacts in rink space, not actor centres.
  // Return a pose ready for placePuck, including the engine's carry phase.
  function contact(touch,start,end) {
    const puck = PuckEngine.touch(start,end,touch.slide,touch.stride);
    puck.y += touch.lane;
    return puck;
  }
  return Object.freeze({plan,sample,pose,contact});
})();
