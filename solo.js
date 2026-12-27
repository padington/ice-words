window.solo = function ({ step, total, flight, player, puck, move, layer }) {
  const route = [[90, 168], [204, 104], [322, 214], [440, 104], [554, 207], [624, 155]];
  const [x, y] = total === 5 ? route[step] : [90 + 534 * step / total, step === total ? 155 : step === 0 ? 168 : step % 2 ? 104 : 214];
  player('solo', x, y, 'blue', '9');
  player('rival', 704, step === total ? 194 : 155 + (y-155)*.25, 'keeper');
  puck(x + 36, y + 5);

  if (step !== total) return;

  move(420, () => {
    puck(755, 116);
    layer.innerHTML = `<path d="M660 160 L755 116" stroke="#1486bf" stroke-width="3" stroke-linecap="round" opacity="0">
      <animate attributeName="opacity" values="0;.55;0" dur=".5s"/>
    </path>`;
  });
  move(420 + flight, () => {
    layer.innerHTML = `<circle cx="755" cy="116" r="8" fill="none" stroke="#ffac19" stroke-width="4" opacity="0">
      <animate attributeName="r" from="8" to="30" dur=".5s"/>
      <animate attributeName="opacity" from="1" to="0" dur=".5s"/>
    </circle>`;
  });
};
