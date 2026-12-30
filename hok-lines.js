'use strict';

// Render-only line changes. Each shirt keeps its flank even after a turnover.
const HokLines = (() => {
  const home = [1,4,9,2,3,7];
  const support = [7,12,6,2,3,14];
  const ids = [...support,1,31,4,5,9,8];
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));

  // Look for an open pocket on the same wing, favouring a short lateral
  // adjustment over leaving the boards. Never move the six authored players.
  function pocket(x,y,occupied) {
    const back = y < 140;
    let best, cost = Infinity;
    for (const dy of [0,-12,12,-24,24,-42,42]) {
      const py = y+dy;
      if (py<68 || py>254 || (back ? py>120 : py<172)) continue;
      for (let i=0; i<=34; i++) {
        const dx = (i%2 ? -1 : 1)*Math.ceil(i/2)*10;
        const px = x+dx, travel = dx*dx+3*dy*dy;
        if (travel>=cost) break;
        if (px< -50 || px>850) continue;
        let penalty = 0;
        for (const [ox,oy] of occupied) {
          const gap = ((px-ox)/74)**2+((py-oy)/94)**2;
          penalty += Math.max(0,1-gap)*100000;
        }
        if (travel+penalty<cost) {
          best=[px,py]; cost=travel+penalty;
        }
      }
    }
    return best;
  }

  function expand(frame) {
    // A passing option becomes a real receiver. Keep the exact coordinates
    // selected at release, even if possession/zone changes on reception.
    if (ids.every(id=>frame.players[id])) return frame;
    const {puck,zone,possession} = frame;
    const players = {...frame.players};
    // Some checkpoints still have the two centres directly over the wings.
    // Preserve the spacing through a first-touch steal as well as the draw.
    if (players[9][1]===140 && players[8][1]===140) {
      for (const [wing,centre] of [[4,9],[5,8]]) {
        const [wx,wy] = players[wing];
        if (Math.abs(wx-players[centre][0])<50 && wy<225) players[wing]=[wx,225];
      }
    }
    const occupied = [1,31,4,5,9,8].map(id=>players[id]);
    const [x,y] = puck.owner == null ? [puck.x,puck.y] : players[puck.owner];
    // Reserve space around the blade and above the puck in projection. Actual
    // contacts are still measured by coachIce, only for the current owner.
    const side = possession==='home' ? 1 : possession==='away' ? -1 : 0;
    if (x>130 && x<670) occupied.push([x+side*32,y+34]);
    const centre = occupied.slice(2,6).reduce((sum,p)=>sum+p[0],0)/4;
    // Stay on the same side of the moving pack even on a long pass. The
    // outermost defender can retreat past the goal line along the boards.
    const zoneShift = zone==='own' ? -9 : zone==='rival' ? 9 : 0;
    const shift = .6*(centre-400)+.08*(x-400)+zoneShift+side*8;
    const tilt = clamp((y-140)*.09,-7,7);
    const left = clamp(Math.min(centre-103,274+shift),90,480);
    const right = clamp(Math.max(centre+103,526+shift),320,710);
    for (const [id,base,depth] of [
      [7,left,75],[14,right,245],
      [3,left-4,246],[12,right+4,75],
      [2,left-86,226],[6,right+86,75]
    ]) {
      const target = pocket(base,depth+tilt,occupied);
      players[id] = target;
      occupied.push(target);
    }
    // Preserve the line order when two players target the same pocket.
    for (const row of [[7,12,6],[2,3,14]]) {
      const points = row.map(id=>players[id]).sort((a,b)=>a[0]-b[0]);
      row.forEach((id,i)=>{ players[id]=points[i]; });
    }
    return {...frame,players};
  }
  return {ids,expand,isHome:id=>home.includes(id),isSupport:id=>support.includes(id)};
})();
if (typeof module !== 'undefined') module.exports = HokLines;
