'use strict';

// Render-only crease coverage. The sole read is a completed cross-slot pass,
// never the flank, owner or outcome of the shot that follows it.
const HokSlide = (() => {
  const lines = typeof module !== 'undefined' ? require('./hok-lines.js') : HokLines;
  const impact = .62;
  const ease = t => t*t*(3-2*t);
  const mix = (a,b,t) => a+(b-a)*t;

  // Store this sign on the pass and copy it to the immediately following shot.
  // Use the confirmed passer, not a partly typed movement preview.
  function pass(from,to) {
    if (to.kind!=='pass') return 0;
    const a=from.puck.owner, b=to.puck.owner;
    if (a===b || from.puck.anchor!=='blade' || to.puck.anchor!=='blade' ||
        !lines.ids.includes(a) || !lines.ids.includes(b) || lines.isHome(a)!==lines.isHome(b)) return 0;
    const y=from.players[a]?.[1], z=to.players[b]?.[1];
    return (y-140)*(z-140)<0 && Math.abs(z-y)>=44 ? Math.sign(z-y) : 0;
  }

  function keeper(shot) {
    if (shot.kind!=='shot' || Math.abs(shot.direction)!==1 ||
        (shot.slide!==1 && shot.slide!==-1)) return null;
    return shot.direction===1 ? 31 : 1;
  }

  // The mitt is ~38 rink units above the skates at impact. Bias the far
  // pickup down so even a high catch stays between the posts (y=92..188).
  function start(side) { return side>0 ? 118 : 176; }

  // Apply once to the rendered shot, including when restoring a checkpoint.
  function track(frame) {
    const id=keeper(frame);
    if (!id) return frame;
    const [x]=frame.players[id];
    return {...frame,players:{...frame.players,[id]:[x,start(frame.slide)]}};
  }

  // Raw playhead, not eased puck progress. null delegates to ordinary travel.
  // The end pose is sampled at impact before flight; seeks must be reversible.
  function path(from,to,id,t) {
    if (id!==keeper(from) || to.launch || from===to ||
        !['save','goal','miss','post'].includes(to.kind)) return null;
    const [x,y]=from.players[id], side=from.slide;
    const hitY=start(side)+44*side;
    if (t<=impact) {
      const u=t/impact;
      // Push off, coast through centre, brake on the leading pad.
      return [x+from.direction*3*Math.sin(Math.PI*u)**2,mix(y,hitY,ease(u))];
    }
    const [endX,endY]=to.players[id];
    const recover=ease((t-impact)/(1-impact));
    return [mix(x,endX,recover),mix(hitY,endY,recover)];
  }
  return {pass,track,path,impact};
})();
if (typeof module !== 'undefined') module.exports = HokSlide;
