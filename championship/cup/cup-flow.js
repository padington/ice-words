'use strict';

// Coach only. No dependency on friendly scoring or animation timing.
function coachFlow(size=5) {
  if (size!==5 && size!==7) throw new RangeError('Invalid period size');
  const homeLine = 70, awayLine = 730;
  const homeKeeper = homeLine+24, awayKeeper = awayLine-24;
  const home = id => [1, 4, 9].includes(id);
  const side = id => home(id) ? 'home' : 'away';
  const held = owner => ({owner, anchor: owner === 1 || owner === 31 ? 'mitt' : 'blade'});
  const loose = (x, y) => ({owner:null, x, y});
  // Feet in fullRink space. Anchors are resolved by the animated rig, not
  // guessed by adding a screen-space offset to the skater's coordinates.
  function frame(kind, players, puck, direction) {
    const x = puck.owner === null ? puck.x : players[puck.owner][0];
    const zone = x < 300 ? 'own' : x > 500 ? 'rival' : 'middle';
    return {kind, players, puck, zone, possession:puck.owner === null ? null : side(puck.owner), direction};
  }
  function faceoff() {
    return frame('faceoff', {1:[homeKeeper,140], 4:[240,88], 9:[364,140],
      8:[436,140], 5:[560,218], 31:[awayKeeper,140]}, loose(400,140), 0);
  }
  function draw(winner) {
    const start = faceoff();
    return [start, frame('draw', start.players, held(winner), home(winner) ? 1 : -1)];
  }

  // Rules see the ice, never the card number. A shot in flight suspends
  // possession until the goalkeeper's answer; it is not yet a goal.
  function decision(ice, clean) {
    if (ice.kind === 'shot') return clean ? 'save' : 'away';
    if (!clean) return {rival:'loss', middle:'danger', own:'shot'}[ice.zone];
    if (ice.possession === 'home') return ice.zone === 'rival' ? 'home' : 'advance';
    return ice.zone === 'own' ? 'block' : 'recover';
  }

  function sequence(start, action, last) {
    const frames = [];
    let at = start;
    function push(kind, changes, puck, direction) {
      at = frame(kind, {...at.players, ...changes}, puck, direction);
      frames.push(at);
    }
    switch (action) {
      case 'advance': {
        const receiver = at.puck.owner === 9 ? 4 : 9;
        const support = receiver === 4 ? 9 : 4;
        push('pass', {[receiver]:[565,101], [support]:[439,209], 8:[370,135],
          5:[610,216],31:[awayKeeper,126]}, held(receiver), 1);
        break;
      }
      case 'loss':
        if (at.possession === 'home') {
          push('intercept', {5:[628,156],31:[awayKeeper,133]}, held(5), -1);
        } else {
          push('carry', {5:[432,183],8:[354,93],4:[321,186],9:[497,90]}, held(5), -1);
        }
        break;
      case 'recover':
        if (at.zone === 'rival') {
          push('intercept', {9:[548,153],4:[437,98],5:[618,222]}, held(9), 1);
        } else {
          push('intercept', {4:[356,98],9:[409,210],8:[457,119],5:[519,195]}, held(4), 1);
        }
        break;
      case 'danger':
        if (at.possession === 'home') {
          push('intercept', {8:[448,151],9:[412,228]}, held(8), -1);
        }
        push(at.puck.owner === 8 ? 'carry' : 'pass',
          {8:[256,136],4:[174,153],5:[402,212],9:[370,85],1:[homeKeeper,145]}, held(8), -1);
        break;
      case 'block':
        push('block', {}, loose(190,149), -1);
        push('rebound', {}, loose(214,226), 1);
        push('pickup', {4:[178,223]}, held(4), 1);
        push('outlet', {9:[371,100],8:[319,184],5:[472,217]}, held(9), 1);
        push('carry', {9:[566,108],4:[403,211],8:[357,140],5:[610,216],31:[awayKeeper,129]}, held(9), 1);
        break;
      case 'shot':
        push('shot', {4:[192,211],1:[homeKeeper,130]}, loose(164,156), -1);
        break;
      case 'save':
        push('save', {1:[homeKeeper,163]}, held(1), 1);
        push('outlet', {4:[218,214],8:[306,136]}, held(4), 1);
        push('carry', {4:[340,194],9:[461,84],8:[300,111],5:[515,197]}, held(4), 1);
        break;
      case 'home':
      case 'away': {
        const right = action === 'home';
        push('goal', {}, loose(right ? awayLine+24 : homeLine-24,170), right ? 1 : -1);
        if (!last) frames.push(...draw(right ? 8 : 9));
        break;
      }
    }
    if (last) push('whistle', {}, at.puck, 0);
    return frames;
  }

  function settle(period, prior, done, faults, score, ice) {
    const prompt = done === size ? null : ice.possession === 'home' ? 'attack' : 'defend';
    return {period, prior, done, faults, score, ice, prompt};
  }
  function complete(state, {period, index, wrong, hint}) {
    if (period !== state.period || index !== state.done || index >= size ||
        typeof wrong !== 'boolean' || typeof hint !== 'boolean') return null;
    const faults = wrong || hint ? [...state.faults,index] : state.faults;
    const result = decision(state.ice, !wrong && !hint);
    const goal = result === 'home' || result === 'away' ? result : null;
    const score = {...state.score};
    if (goal) score[goal]++;
    const frames = sequence(state.ice, result, index === size-1);
    const next = settle(period,state.prior,index+1,faults,score,frames.at(-1));
    return {next, frames, goal};
  }
  function open(period, prior = {home:0,away:0}, saved = {done:0,faults:[]}) {
    const {done, faults} = saved || {};
    if (!Number.isInteger(period) || period < 1 || period > 3 ||
        ![prior?.home,prior?.away].every(n => Number.isSafeInteger(n) && n >= 0) ||
        !Number.isInteger(done) || done < 0 || done > size || !Array.isArray(faults) ||
        !Array.from(faults).every(n => Number.isInteger(n) && n >= 0 && n <= done && n < size)) {
      throw new RangeError('Invalid coach checkpoint');
    }
    const frames = draw(9);
    let state = settle(period,prior,0,[],prior,frames.at(-1));
    // Replay committed cards only, including on old saves with a dirty draft.
    for (let index=0; index<done; index++) {
      state = complete(state,{period,index,wrong:faults.includes(index),hint:false}).next;
    }
    return {state, frames:done ? [] : frames};
  }
  return {open, complete};
}
if (typeof module !== 'undefined') module.exports = {coachFlow};
