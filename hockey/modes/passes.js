// Leave room for the left-facing marker's blade in front of the home net.
const practiceStartX = 170;

// Sample the entire play once. Each frame is ordered left to right, so
// interpolating two frames preserves the safe horizontal gap between skaters.
function makeRush(n,total) {
  const random = (lo,hi) => lo+Math.random()*(hi-lo);
  const flip = Math.random()<.5 ? -1 : 1;
  const start = random(practiceStartX,practiceStartX+16), finish = random(574,609);
  const waves = Array.from({length:n},(_,i)=>({
    side:flip*(i%2?1:-1), phase:random(0,Math.PI*2), speed:random(1,2),
    amplitude:random(20,38), lane:random(29,44)
  }));
  const frames = Array.from({length:total},(_,t)=>{
    const progress = t/(total-1);
    const base = start+(finish-start-123*(n-1))*progress;
    let x = base;
    return waves.map(({side,phase,speed,amplitude,lane},i)=>{
      if(i) x+=random(111,123);
      const y=161+side*lane+amplitude*Math.sin(phase+t*speed);
      return [Math.round(x),Math.round(Math.max(92,Math.min(233,y)))];
    });
  });
  // Keep each marker in the opposite lane, even when its forward cuts inside.
  frames.markers = waves.map(({side}) => side);
  return frames;
}

function markForward(rush, turn, id, player, phase = 'guard') {
  const [x,y] = rush[turn][id];
  const side = rush.markers[id];
  // Meet blade to blade, then carry the puck back into the open lane.
  const contact = phase === 'contact';
  const carry = phase === 'carry';
  const rx = Math.min(646, x + (contact ? 72 : carry ? 48 : 12));
  const ry = contact ? y : carry ? Math.max(82, Math.min(246, y - side * 105)) : 164 - side * 82;
  player('red-' + id, rx, ry, 'red', String(id + 5));
  return passes.contact([rx,ry],-1);
}

window.passes = function ({ step, total, flight, power=0, blocked=false, restoring, n, rush, player, puck, move }) {
  // Legacy saves started at X64–100. Move each line together, tapering to
  // zero at the shot. Recovery reads these same coordinates from rush.
  if (restoring && rush[0][0][0] < practiceStartX) {
    const shift = practiceStartX - rush[0][0][0];
    rush.forEach((line,t) => {
      const dx = Math.round(shift * (1 - t/(rush.length-1)));
      for (const point of line) point[0] += dx;
    });
  }
  const order = passes.carriers[total];
  const shot = step === total;
  const turn = Math.min(step, total - 1);
  const owner = order[turn];
  const skate = (id, t) => rush[t][id];
  const [x,y] = skate(owner,turn);

  const skateTeam = () => {
    for (let id = 0; id < n; id++) {
      markForward(rush, turn, id, player);
      player(`blue-${id}`, ...skate(id, turn), 'blue', String(id + 1));
    }
  };
  if (!step || shot || restoring) skateTeam();
  const contact = passes.contact([x,y]);
  player('goalie', 701, shot ? (blocked ? 174 : 112) : 166 + (y + 4 - 155) * 0.22, 'keeper');

  if (step === 0 || restoring) {
    puck(...contact);
    return;
  }

  const [toX, toY] = shot ? [blocked ? 675 : 755, 162] : contact;
  const release = () => {
    visuals.wake(toX,toY,flight,power);
    puck(toX,toY,{kind:shot?(blocked?'block':'shot'):'pass',ms:flight});
  };
  if (shot) {
    // The defender stays on the shooting line through release.
    move(155, () => {
      player(`blue-${owner}`, x + 12, y, 'blue', String(owner + 1));
      release();
    });
  } else {
    // Start skating only when the blade releases the puck.
    move(95, () => { skateTeam(); release(); });
  }
};

window.passes.contact = ([x,y],side=1) => visuals.contact(x,y,44*side,11,visuals.playerScale ?? 1);
window.passes.carriers = {
  3:[0,1,0], 4:[0,1,2,1], 5:[0,1,2,3,2], 6:[0,1,2,3,2,1],
  7:[0,1,2,0,3,1,3], 8:[0,1,2,0,3,1,3,2]
};
