'use strict';

// Drill 18: close the passing lane, leaving the shot to the ordinary threat turn.
const HokTwoOnOne = (() => {
  const ids = [1,2,3,4,5,6,7,8,9,12,14,31];
  function open(ice) {
    const carrier = ice?.puck?.owner;
    if (ice?.possession !== 'away' || (carrier !== 8 && carrier !== 5)) return null;
    const players = {};
    for (const id of ids) {
      const point = ice.players?.[id];
      if (!Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite)) return null;
      players[id] = [...point];
    }
    const [x] = players[carrier];
    if (x < 255 || x > 450) return null;
    return {players, carrier, receiver:carrier === 8 ? 5 : 8, defender:carrier === 8 ? 9 : 4};
  }

  function step(plan, index, clean) {
    if (!plan || index !== 0 || typeof clean !== 'boolean') return null;
    const {carrier,receiver,defender} = plan;
    const side = carrier === 8 ? -1 : 1;
    const cover = defender === 9 ? 4 : 9;
    // Keep the eventual shooter's marker goal-side: hokFlow uses that
    // player's blade for a block. On a completed pass the cover recovers.
    const players = {
      ...plan.players,
      7:[54,70], 2:[16,225], 3:[96,246],
      12:[388,75], 6:[474,75], 14:[388,245],
      [carrier]:[234,146+side*60],
      [receiver]:clean ? [274,146-side*28] : [228,146-side*53],
      [defender]:clean ? [166,144] : [166,146+side*57],
      [cover]:clean ? [212,side < 0 ? 254 : 68] : [160,146-side*32]
    };
    return {kind:clean ? 'carry' : 'pass', players,
      puck:{owner:clean ? carrier : receiver,anchor:'blade'},
      direction:-1, zone:'own', possession:'away'};
  }
  return {open,step};
})();
if (typeof module !== 'undefined') module.exports = HokTwoOnOne;
