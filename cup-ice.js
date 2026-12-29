'use strict';

// A period has one rink and one playhead. Frames describe destinations only.
function coachIce(initial,onArrival) {
  const $ = id => document.getElementById(id);
  const ice = $('ice'), figures = $('figures'), disk = $('disk');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const scale = .75, transition = disk.style.transition;
  const mix = (a,b,t) => a + (b-a)*t;
  const blend = (a,b,t) => [mix(a[0],b[0],t),mix(a[1],b[1],t)];
  const smooth = t => t*t*(3-2*t);
  visuals.fullRink();
  disk.style.transition = 'none';
  const actors = new Map();
  for (const id of [1,31,4,5,9,8]) {
    const home = [1,4,9].includes(id), keeper = id === 1 || id === 31;
    const g = document.createElementNS(ice.namespaceURI,'g');
    visuals.player(g,keeper ? 'keeper' : home ? 'blue' : 'red',String(id),home);
    if (home) {
      g.classList.add('club-skater');
      g.dataset.player = keeper ? 'keeper' : String(id);
      Equipment.dress(g,club.wallet,g.dataset.player,false);
    } else if (!keeper) visuals.fitUniform(g,rivalKit.field);
    RinkTurn.faceDefender(g,home);
    g.style.transition = 'none';
    const ring = document.createElementNS(ice.namespaceURI,'ellipse');
    for (const [name,value] of Object.entries({rx:34,ry:10,cy:4,fill:'none',
      stroke:home ? '#ef392e' : '#1665c9','stroke-width':3})) ring.setAttribute(name,value);
    g.prepend(ring);
    figures.append(g);
    const joints = {};
    for (const name of ['body','foot','lead','core','head','stick','blade','mitt']) {
      joints[name] = g.querySelector('.iw-'+name);
    }
    actors.set(id,{g,keeper,ring,joints});
  }

  function contact(puck) {
    if (puck.owner == null) return [puck.x,puck.y];
    const joint = actors.get(puck.owner).joints[puck.anchor];
    const point = puck.anchor === 'mitt' ? new DOMPoint(31,-15) : new DOMPoint(36,3);
    const hit = point.matrixTransform(ice.getCTM().inverse().multiply(joint.getCTM()));
    return visuals.unproject(hit.x,hit.y);
  }

  function pose(from,to,t,progress) {
    for (const [id,{g,keeper,ring,joints}] of actors) {
      const a = from.players[id], b = to.players[id];
      const [x,y] = blend(a,b,progress);
      visuals.place(g,x,y,scale);
      const had = from.puck.owner === id, has = to.puck.owner === id;
      ring.setAttribute('opacity',had && has ? 1 : t === 1 && has ? 1 : 0);
      if (keeper) {
        const catchAmount = mix(+had,+has,smooth(t));
        const miss = to.kind === 'goal' && id === (to.direction > 0 ? 31 : 1);
        const recover = from.kind === 'goal' && id === (from.direction > 0 ? 31 : 1);
        const drop = mix(+recover,+miss,smooth(t));
        joints.body.style.transform = `translateY(${drop*10}px)`;
        joints.mitt.style.transform = `translate(${catchAmount*7}px,${-catchAmount*11}px) rotate(${-catchAmount*35}deg)`;
        continue;
      }
      const distance = Math.hypot(b[0]-a[0],b[1]-a[1]);
      const steps = Math.max(1,Math.round(distance/85));
      const push = reduced.matches ? 0 : Math.sin(Math.PI*t*steps)*Math.min(1,distance/48);
      const load = Math.abs(push);
      const parts = visuals.skatePose({side:push>0 ? 1 : -1,contact:load,lift:load*.6,
        crouch:load*.36,dip:load*4,sway:push*.5,lean:load*.55,rise:.5,turn:0});
      const blocks = frame => ['block','rebound'].includes(frame.kind) && id === 4;
      const brace = mix(+blocks(from),+blocks(to),smooth(t));
      if (brace) {
        parts.body += ` translateY(${brace*12}px)`;
        parts.foot += ` translateY(${-brace*12}px) rotate(${-brace*48}deg)`;
        parts.lead += ` translateY(${-brace*12}px)`;
        parts.core += ` rotate(${brace*18}deg)`;
        parts.stick += ` translateY(${-brace*12}px)`;
      }
      if (had && !has && !reduced.matches) parts.stick += ` rotate(${-12*Math.sin(Math.PI*t)}deg)`;
      for (const key in parts) joints[key].style.transform = parts[key];
    }
  }

  let current = initial, raf, cancelled = false;
  pose(initial,initial,1,1);
  ice.dataset.play=initial.kind;
  let puck = contact(initial.puck);
  visuals.place(disk,...puck,scale);
  const timings = {faceoff:600,draw:220,intercept:420,carry:510,pass:405,outlet:425,
    shot:205,block:245,rebound:240,pickup:295,goal:265,save:275,whistle:110};
  const holds = {goal:960,save:420,block:65,pickup:145,faceoff:140,whistle:300};
  const queue = [];
  let busy = false;
  function advance() {
    if (cancelled) return;
    busy = true;
    const job = queue[0];
    if (!job) { busy = false; return; }
    if (job.index === job.frames.length) {
      queue.shift();
      job.done?.();
      advance();
      return;
    }
    const from = current, to = job.frames[job.index++], kind = to.kind;
    const short = reduced.matches;
    const duration = short ? 55 : timings[kind] || 360;
    const hold = holds[kind] ?? (job.index === job.frames.length ? 160 : 0);
    const pause = short ? Math.min(hold,kind === 'goal' ? 300 : 115) : hold;
    const lamp = kind === 'goal' ? $(to.direction > 0 ? 'awayGoal' : 'homeGoal') : null;
    const start = puck;
    // Sample the receiving pose synchronously and restore before paint. A released
    // puck flies straight to this contact, not after a still-moving receiver.
    pose(from,to,1,1);
    const end = contact(to.puck);
    pose(from,to,0,0);
    const same = from.puck.owner != null && from.puck.owner === to.puck.owner;
    const carry = same && kind === 'carry';
    const started = performance.now();
    let arrived = false;
    function tick(now) {
      if (cancelled) return;
      const elapsed = Math.max(0,now-started);
      const t = Math.min(1,elapsed/duration);
      if (!arrived) {
        const touch = carry && !short ? PuckMoves.long(t) : null;
        const progress = touch ? touch.stride : smooth(t);
        pose(from,to,t,progress);
        if (t === 1 || (same && !touch)) puck = contact(to.puck);
        else if (touch) puck = [mix(start[0],end[0],touch.slide),mix(start[1],end[1],progress)];
        else puck = blend(start,end,['pickup','intercept','faceoff','draw'].includes(kind) ? progress : t);
        visuals.place(disk,...puck,scale);
        if (t === 1) {
          arrived = true; current = to; ice.dataset.play = kind;
          onArrival(to);
        }
      }
      if (lamp && arrived) visuals.signalAt(lamp,(elapsed-duration)*1550/pause);
      if (elapsed < duration+pause) raf = requestAnimationFrame(tick);
      else {
        if (lamp) visuals.signalAt(lamp,-1);
        advance();
      }
    }
    raf = requestAnimationFrame(tick);
  }
  function play(frames,done) {
    if (cancelled) return;
    queue.push({frames,index:0,done});
    if (!busy) advance();
  }
  function cancel() {
    if (cancelled) return;
    cancelled = true;
    queue.length = 0;
    cancelAnimationFrame(raf);
    for (const id of ['homeGoal','awayGoal']) visuals.signalAt($(id),-1);
    delete ice.dataset.play;
    disk.style.transition = transition;
    visuals.singleRink();
  }
  return {play,cancel};
}
