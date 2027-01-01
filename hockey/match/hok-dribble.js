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
    const {distance,side}=space(players,owner,ty);
    const kind = PuckMoves.choose({pressure,distance,fast:speed>=fastSpeed});
    return {kind,owner,side};
  }

  function space(players,owner,ty) {
    const [x,y]=players[owner];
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
    return {distance,side};
  }

  // One weight transfer across the word, shorter wrist beats on each letter.
  // A new beat starts at the last painted grip, even mid-sweep or on erase.
  function handling(from,target,fraction,count,pressure,now) {
    const owner=from.puck.owner,prev=from.hand;
    const {distance,side}=space(from.players,owner,target[owner][1]);
    const fast=prev && now-prev.at<120;
    const kind=PuckMoves.choose({distance,pressure,fast});
    const shield=kind==='cross',beat=count%2?1:-1;
    // A slight forward load also gives two-letter words a distinct stance.
    const weight=Math.sin(2*Math.PI*fraction)+.3*Math.sin(Math.PI*fraction);
    const roll=fraction ? (shield?side*(7+3*beat):beat*7) : 0;
    const reach=shield?-6:beat*PuckMoves[kind](.5).reach;
    const lane=shield?side*10:beat*3;
    return t=>{
      const u=t*t*(3-2*t);
      // Load the wrists first, then sweep out and back to the launch lane.
      const v=Math.max(0,1-Math.abs(t-.58)/.42);
      const arc=fraction?v*v*(3-2*v):0;
      const move=(key,end)=>(prev?.[key]||0)*(1-u)+end*u;
      const sweep=(key,peak)=>move(key,0)*(1-arc)+peak*arc;
      return {at:now,weight:move('weight',weight),roll:move('roll',roll),
        x:sweep('x',reach),y:sweep('y',lane)};
    };
  }

  function handlePose(parts,hand,strength) {
    const shift=4*hand.weight*strength,dip=Math.abs(shift)*.75;
    const angle=hand.roll*strength;
    parts.body+=` translate(${shift}px,${dip}px)`;
    for(const leg of ['foot','lead'])parts[leg]+=` translate(${-shift}px,${-dip}px)`;
    parts.core+=` rotate(${shift*2}deg)`;
    parts.head+=` rotate(${-shift*1.4}deg)`;
    // Turn both hands around blade contact (36,3), relative to pivot (0,-18).
    const offset=`translate(${hand.x*strength-shift}px,${hand.y*strength-dip}px)`;
    parts.stick=`${offset} translate(36px,21px) rotate(${angle}deg) translate(-36px,-21px) `+parts.stick;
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

  // The puck keeps its original lane and clock. Convert the projected
  // centre and the library's toe offset to the mirrored skater's units.
  function crossGrip(parts,touch,x,y,dir,scale){
    const {t,rubber,side,toe}=touch;
    const [fx,fy]=visuals.project(x,y),[px,py]=visuals.project(rubber.x,rubber.y);
    const unit=scale*visuals.depth(y),ratio=visuals.depth(rubber.y)/visuals.depth(y);
    const ahead=dir*(px-fx)/unit;
    const ramp=u=>PuckMoves.cross(Math.min(1,Math.max(0,u))).stride;
    const tip=PuckMoves.crossTip(side,ramp((t-.28)/.34),ahead/ratio);
    const blend=ramp(t/.23)*ramp((1-t)/.27);
    // Body translation includes the current knee dip and weight shift.
    const body=new DOMMatrix(parts.body);
    const dx=(ahead+tip.x*ratio-body.e-toe)*blend;
    const dy=((py-fy)/unit+tip.y*ratio-body.f+1)*blend;
    // The upper glove (-20,-27) gives by 22% horizontally and 20%
    // vertically. Solve the same affine transform at the toe (toe,-1)
    // for both grip points, sleeves, shaft and blade.
    const a=.78*dx/(toe+20),b=.8*dy/(toe+20);
    parts.stick=`matrix(${1+a},${b},0,1,${dx-toe*a},${dy-toe*b})`;
    return {a:1+a,b};
  }

  // Both endpoints are actual blade contacts in rink space, not actor centres.
  // Return a pose ready for placePuck, including the engine's carry phase.
  function contact(touch,start,end) {
    const puck = PuckEngine.touch(start,end,touch.slide,touch.stride);
    puck.y += touch.lane;
    return puck;
  }
  return Object.freeze({plan,sample,pose,crossGrip,contact,handling,handlePose});
})();
