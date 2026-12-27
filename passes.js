window.passes = function ({ step, total, flight, n, player, puck, move, layer }) {
  // Receiver order, including the initial puck carrier. Lane coordinates are
  // the positions at the opening face-off; the whole formation advances.
  const plays = {
    2: { order: [0, 1, 0], lanes: [[145, 212], [284, 92]], advance: 174 },
    3: { order: [0, 1, 2, 1], lanes: [[102, 155], [238, 88], [339, 222]], advance: 106 },
    4: { order: [0, 1, 2, 3, 2], lanes: [[88, 212], [187, 94], [306, 221], [404, 89]], advance: 63 },
    6: { order: [0, 1, 2, 0, 3, 1, 3], lanes: [[86, 159], [203, 86], [258, 229], [374, 146]], advance: 35 }
  };
  const { order, lanes, advance } = plays[total - 1];
  const shot = step === total;
  const turn = Math.min(step, total - 1);
  const owner = order[turn];
  const skate = (id, t) => [lanes[id][0] + advance * t, lanes[id][1]];
  const blade = t => {
    const [x, y] = skate(order[t], t);
    return [x + 36, y + 4];
  };

  for (let id = 0; id < n; id++) {
    player(`blue-${id}`, ...skate(id, turn), 'blue', String(id + 1));
  }
  const [x, y] = blade(turn);
  player('goalie', 701, shot ? 112 : 166 + (y - 155) * 0.22, 'keeper');

  if (step === 0) {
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
    move(95, release);
  }
};
