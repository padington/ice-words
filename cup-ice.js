'use strict';

// A period has one rink and one playhead. Frames describe destinations only.
function coachIce(initial,onArrival,{fullTeam=false}={}) {
  const expand = frame => fullTeam ? HokLines.expand(frame) : frame;
  initial = expand(initial);
  const $ = id => document.getElementById(id);
  const ice = $('ice'), figures = $('figures'), disk = $('disk');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const scale = (visuals.playerScale ?? 1)*(fullTeam ? .88 : 1), transition = disk.style.transition;
  const mix = (a,b,t) => a + (b-a)*t;
  const blend = (a,b,t) => [mix(a[0],b[0],t),mix(a[1],b[1],t)];
  const smooth = t => t*t*(3-2*t);
  visuals.fullRink();
  disk.style.transition = 'none';
  const actors = new Map();
  for (const id of fullTeam ? HokLines.ids : [1,31,4,5,9,8]) {
    const home = fullTeam ? HokLines.isHome(id) : [1,4,9].includes(id);
    const keeper = id === 1 || id === 31;
    const g = document.createElementNS(ice.namespaceURI,'g');
    visuals.player(g,keeper ? 'keeper' : home ? 'blue' : 'red',String(id),home);
    if (home) {
      g.classList.add('club-skater');
      // Shirt 1 is already on the goalie; 7 wears the first skater’s kit.
      g.dataset.player = keeper ? 'keeper' : id===7 ? '1' : String(id);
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
    if (!keeper) {
      joints.foot.style.transformOrigin = '-14px 1px';
      joints.lead.style.transformOrigin = '15px 4px';
    }
    actors.set(id,{g,keeper,ring,joints,home,y:0});
  }

  function contact(puck) {
    if (puck.owner == null) return [puck.x,puck.y];
    const joint = actors.get(puck.owner).joints[puck.anchor];
    const point = puck.anchor === 'mitt' ? new DOMPoint(31,-15) : new DOMPoint(36,3);
    const hit = point.matrixTransform(ice.getCTM().inverse().multiply(joint.getCTM()));
    return visuals.unproject(hit.x,hit.y);
  }

  const skaters = [];
  // A pending shot is not a goal: the next answer decides save or goal.
  const segments = {goal:'shot',shot:'attempt',save:'block',block:'deflect',outlet:'pass'};
  function placePuck(pose) {
    return PuckEngine.fullRink(pose,skaters,scale);
  }

  // Phase follows distance travelled. Both blades settle at the checkpoint,
  // including after a reload, without a trailing step during the question.
  function stride(a,b,progress,id,home) {
    const distance = Math.hypot(b[0]-a[0],b[1]-a[1]);
    const count = Math.max(1,Math.round(distance/82));
    const phase = progress*count, u = phase%1;
    const side = (Math.floor(phase)+(id===4||id===8?1:0))%2 ? -1 : 1;
    const power = reduced.matches ? 0 : Math.min(1,distance/55);
    const ramp = (a,b) => smooth(Math.min(1,Math.max(0,(u-a)/(b-a))));
    const pulse = (a,b,c,d) => power*ramp(a,b)*(1-ramp(c,d));
    const load = pulse(0,.17,.23,.49), push = pulse(.15,.43,.49,.74);
    const lift = pulse(.44,.59,.63,.83), weight = pulse(.08,.38,.57,.90);
    const dip = 5*load, hips = 2.5*side*weight;
    const parts = visuals.skatePose({side,contact:0,lift:0,crouch:0,dip,
      sway:hips/2,lean:.55*load+.25*push,rise:.5,turn:0});
    const forward = Math.sign(b[0]-a[0])*(home?1:-1);
    for (const [name,leg] of [['foot',1],['lead',-1]]) {
      const drive = side===leg ? push : 0, up = side===leg ? lift : 0;
      parts[name] = `translate(${-hips-forward*13*drive}px,${-dip-9*up}px) rotate(${forward*(12*drive+16*up)}deg) skewX(${-7*load}deg)`;
    }
    return parts;
  }

  // A partial word and its completion sample one arc, never a chord across the net.
  function travel(from,to,id,t){
    const a=from.players[id],b=to.players[id],rim=to.rim;
    if(to.launch || !fullTeam || !rim || !rim.k || to.kind!=='carry' || (id!==8&&id!==9))return blend(a,b,t);
    const offset=from.preview||0;
    return HokWrap.path(from.launch?.[id]||a,b,rim.dir,rim.k,mix(offset,1,t));
  }
  function windup(from,to){
    if(!fullTeam||reduced.matches||from===to||to.launch||!from.puck.owner||from.puck.anchor!=='blade')return false;
    return to.kind==='shot'||(to.kind==='pass'&&to.puck.owner!==from.puck.owner);
  }
  const depthOrder = [...actors.values()];
  function pose(from,to,t,progress) {
    skaters.length = 0;
    for (const [id,actor] of actors) {
      const {g,keeper,ring,joints,home} = actor;
      const a = from.players[id], b = to.players[id];
      const [x,y] = travel(from,to,id,progress);
      actor.y = y;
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
      // All ten skaters screen a moving puck. At rest keep the final contact readable.
      if (!fullTeam || (t>0 && t<1)) skaters.push([x,y]);
      const parts = stride(a,b,progress,id,home);
      if(fullTeam&&to.rim?.k>=2&&to.kind==='carry'&&(id===8||id===9)&&!reduced.matches){
        const bank=Math.sin(Math.PI*progress);
        parts.core+=' rotate('+(-14*bank)+'deg)';
        parts.lead+=' rotate('+(19*bank)+'deg)';
      }
      const blocks = frame => ['block','rebound'].includes(frame.kind) && id === 4;
      const brace = mix(+blocks(from),+blocks(to),smooth(t));
      if (brace) {
        parts.body += ` translateY(${brace*12}px)`;
        parts.foot += ` translateY(${-brace*12}px) rotate(${-brace*48}deg)`;
        parts.lead += ` translateY(${-brace*12}px)`;
        parts.core += ` rotate(${brace*18}deg)`;
        parts.stick += ` translateY(${-brace*12}px)`;
      }
      if(windup(from,to)&&(had||has)){
        HokPassMotion.pose(parts,t,had?'sender':'receiver');
      } else if (had && !has && !reduced.matches) parts.stick += ` rotate(${-12*Math.sin(Math.PI*t)}deg)`;
      for (const key in parts) joints[key].style.transform = parts[key];
    }
    if (fullTeam) {
      depthOrder.sort((a,b)=>a.y-b.y);
      for (let i=1;i<depthOrder.length;i++) {
        const previous = depthOrder[i-1].g, next = depthOrder[i].g;
        if (previous.nextSibling!==next) previous.after(next);
      }
    }
  }

  let current = initial, raf, cancelled = false;
  pose(initial,initial,1,1);
  ice.dataset.play=initial.kind;
  let puck = placePuck(PuckEngine.anchor(contact(initial.puck),initial.kind));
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
    const from = current, source = job.frames[job.index++];
    const to = expand(source), kind = to.kind;
    const short = reduced.matches;
    const tackle = fullTeam && kind==='intercept' && to.challenged;
    const wrapping=fullTeam&&kind==='carry'&&to.rim;
    const swing=windup(from,to);
    const duration = short ? 55 : swing ? (kind==='shot'?435:655) : tackle ? 720 : wrapping ? 740 : timings[kind] || 360;
    const hold = holds[kind] ?? (job.index === job.frames.length ? 160 : 0);
    const pause = short ? Math.min(hold,kind === 'goal' ? 300 : 115) : hold;
    const lamp = kind === 'goal' ? $(to.direction > 0 ? 'awayGoal' : 'homeGoal') : null;
    const start = puck;
    // Sample the receiving pose synchronously and restore before paint. A released
    // puck flies straight to this contact, not after a still-moving receiver.
    const release=.26,arrival=.86;
    let launch=start;
    if(swing){
      pose(from,to,release,0);
      launch=contact(from.puck);
    }
    pose(from,to,swing?arrival:1,1);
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
        const touch = carry && !wrapping && !short ? PuckMoves.long(t) : null;
        const flight=swing?Math.max(0,Math.min(1,(t-release)/(arrival-release))):t;
        const progress = touch ? touch.stride : smooth(flight);
        pose(from,to,t,progress);
        if(swing){
          // The stick winds up away from a stationary puck; the puck is never
          // lifted by that backswing. Give on reception follows the live blade.
          if(t<release)puck=placePuck(PuckEngine.anchor(blend(start,launch,smooth(t/release))));
          else if(t>=arrival&&kind==='pass')puck=placePuck(PuckEngine.anchor(contact(to.puck),'receive'));
          else puck=placePuck(PuckEngine.sample(launch,end,flight,segments[kind]||kind));
        } else if (tackle) {
          // Keep the puck on the moving carrier until the defender reaches it.
          const blade=contact(from.puck),stick=contact(to.puck);
          const reach=smooth(Math.max(0,(t-.92)/.08));
          puck=placePuck(PuckEngine.anchor(blend(blade,stick,reach),kind));
        } else if (kind === 'whistle' || (same && !touch)) {
          puck = placePuck(PuckEngine.anchor(contact(to.puck),kind === 'whistle' ? from.kind : kind));
        } else if (touch) {
          puck = placePuck(PuckEngine.touch(start,end,touch.slide,progress));
        } else {
          const u = ['pickup','intercept','faceoff','draw'].includes(kind) ? progress : t;
          puck = placePuck(PuckEngine.sample(start,end,u,segments[kind] || kind));
        }
        if (t === 1) {
          arrived = true; current = to;
          if (fullTeam) origin = to;
          ice.dataset.play = kind;
          onArrival(source);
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
  // In drills, lean into the move without releasing a pass or awarding a pickup.
  let origin=initial,previewRaf;
  function prepare(to,fraction){
    if(cancelled||busy||reduced.matches)return;
    cancelAnimationFrame(previewRaf);
    to=expand(to);
    const from=current, start=performance.now(), target={};
    for(const id of actors.keys())target[id]=travel(origin,to,id,fraction*.48);
    // For a pass or shot the carrier loads the stick, but retains possession.
    const owner=origin.puck.owner;
    if(owner && owner!==to.puck.owner && ![1,31].includes(owner)){
      const [x,y]=target[owner];
      target[owner]=[x+((fullTeam?HokLines.isHome(owner):[4,9].includes(owner))?-12:12)*fraction,y+4*fraction];
    }
    function tick(now){
      const t=Math.min(1,Math.max(0,(now-start)/140)),players={};
      for(const id of actors.keys())players[id]=blend(from.players[id],target[id],smooth(t));
      const preview=mix(from.preview||0,fraction*.48,smooth(t));
      if(to.kind==='carry'&&to.rim){
        for(const id of [8,9])players[id]=travel(origin,to,id,preview);
      }
      current={...origin,players,launch:origin.players,preview};
      pose(from,current,t,1);
      puck=placePuck(PuckEngine.anchor(contact(current.puck),current.kind));
      if(t<1)previewRaf=requestAnimationFrame(tick);
    }
    previewRaf=requestAnimationFrame(tick);
  }
  function play(frames,done) {
    cancelAnimationFrame(previewRaf);
    if (!fullTeam) origin=frames.at(-1);
    if (cancelled) return;
    queue.push({frames,index:0,done});
    if (!busy) advance();
  }
  function cancel() {
    if (cancelled) return;
    cancelled = true;
    queue.length = 0;
    cancelAnimationFrame(previewRaf);
    cancelAnimationFrame(raf);
    for (const id of ['homeGoal','awayGoal']) visuals.signalAt($(id),-1);
    delete ice.dataset.play;
    disk.style.transition = transition;
    visuals.singleRink();
  }
  return {play,cancel,prepare};
}
