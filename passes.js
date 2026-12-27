// Sample the entire play once. Each frame is ordered left to right, so
// interpolating two frames preserves the safe horizontal gap between skaters.
function makeRush(n,total) {
  const random = (lo,hi) => lo+Math.random()*(hi-lo);
  const flip = Math.random()<.5 ? -1 : 1;
  const start = random(64,100), finish = random(574,609);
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
  return [rx - 36, ry + 4];
}

window.passes = function ({ step, total, flight, restoring, n, rush, player, puck, move, layer }) {
  const order = passes.carriers[total];
  const shot = step === total;
  const turn = Math.min(step, total - 1);
  const owner = order[turn];
  const skate = (id, t) => rush[t][id];
  const blade = t => {
    const [x, y] = skate(order[t], t);
    return [x + 36, y + 4];
  };

  const skateTeam = () => {
    for (let id = 0; id < n; id++) {
      markForward(rush, turn, id, player);
      player(`blue-${id}`, ...skate(id, turn), 'blue', String(id + 1));
    }
  };
  if (!step || shot || restoring) skateTeam();
  const [x, y] = blade(turn);
  player('goalie', 701, shot ? 112 : 166 + (y - 155) * 0.22, 'keeper');

  if (step === 0 || restoring) {
    puck(x, y);
    return;
  }

  const [fromX, fromY] = blade(shot ? turn : turn - 1);
  const [toX, toY] = shot ? [755, 162] : [x, y];
  const release = () => {
    const trail = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    trail.setAttribute('d', `M${fromX} ${fromY} L${toX} ${toY}`);
    trail.setAttribute('stroke', shot ? '#ed9324' : '#2683bd');
    trail.setAttribute('stroke-width', shot ? '5' : '3');
    trail.setAttribute('stroke-linecap', 'round');
    if (!shot) trail.setAttribute('stroke-dasharray', '6 9');
    trail.setAttribute('opacity', '0.55');
    layer.appendChild(trail);
    puck(toX, toY);
    move(flight + 20, () => trail.remove());
  };
  if (shot) {
    // Let the keeper commit high before shooting low.
    move(155, () => {
      player(`blue-${owner}`, x - 24, y - 4, 'blue', String(owner + 1));
      release();
    });
  } else {
    // Start skating only when the blade releases the puck.
    move(95, () => { skateTeam(); release(); });
  }
};

window.passes.carriers = {3:[0,1,0],4:[0,1,2,1],5:[0,1,2,3,2],7:[0,1,2,0,3,1,3]};
