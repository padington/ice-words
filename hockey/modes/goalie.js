window.goalie = function ({ step, total = 5, flight, power=0, conceded=false, restoring, order, player, puck, move, layer, onAim }) {
  const lanes = [
    { x: 310, y: 78, target: 108, number: '7' },
    { x: 170, y: 140, target: 140, number: '10' },
    { x: 310, y: 226, target: 172, number: '9' }
  ];

  const lane = i => lanes[order[i % order.length]];
  const keeper = y => player('keeper', 705, y + 12, 'keeper', '1');

  function prepare(shot) {
    const x = shot.x + 34;
    const y = shot.y + 4;
    const [sx,sy]=visuals.project(x,y), [tx,ty]=visuals.project(675,shot.target);
    const angle = Math.atan2(ty-sy, tx-sx) * 180 / Math.PI;
    puck(x, y);
    onAim?.(order[step]);
    layer.innerHTML = `
      <g fill="none" stroke="#1478bd" stroke-width="4" stroke-linecap="round">
        <path d="M${sx} ${sy} L${tx} ${ty}" stroke-dasharray="9 11" opacity=".65"/>
        <path transform="translate(${tx} ${ty}) rotate(${angle})" d="M-16 -9 L0 0 -16 9" stroke-linejoin="round"/>
      </g>`;
  }

  if (step === 0 || restoring) {
    lanes.forEach(({ x, y, number }) => player('shot' + number, x, y, 'blue', number));
    keeper(140);
    prepare(lane(step));
    return;
  }

  const { target } = lane(step - 1);
  keeper(conceded ? (target>140?108:172) : target);
  const endX=conceded?755:675;
  move(95, () => {
    visuals.wake(endX,target,flight,power);
    puck(endX,target,{kind:conceded?'shot':'block',ms:flight});
  });

  if (step < total) move(95 + flight + 260, () => {
    keeper(140);
    prepare(lane(step));
  });
};
