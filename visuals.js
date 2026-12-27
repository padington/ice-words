// IceWords · all coordinates are in the rink's 800 × 280 viewBox.
(() => {
  'use strict';
  const id = key => document.getElementById(key);
  const group = () => document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const animations = new Set();
  let fx, net, team = {};

  function gradient(name, colors) {
    return `<linearGradient id="iw-${name}" x2=".86" y2=".5">${colors.split(' ').map((color,i,a) =>
      `<stop offset="${i/(a.length-1)}" stop-color="#${color}"/>`).join('')}</linearGradient>`;
  }
  function init() {
    const ice = id('ice');
    if (fx?.parentNode === ice) return;
    const puckBlade = group();
    puckBlade.id = 'iw-puck-blade';
    puckBlade.style.transformOrigin = '-36px -22px';
    const dribble = id('dribble');
    puckBlade.append(...dribble.children);
    dribble.append(puckBlade);
    ice.querySelector('defs').insertAdjacentHTML('beforeend', [
      `<radialGradient id="iw-beacon"><stop stop-color="#fff6b2"/><stop offset=".25" stop-color="#ff3528"/><stop offset="1" stop-color="#ff002e" stop-opacity="0"/></radialGradient>`,
      gradient('blue','234294 227bf2 47c5ff 1364df 102c86'),
      gradient('red','982347 f14437 ff9161 ea3331 9e173b'),
      gradient('ink','0b1731 334e76 152d52 091734'),
      gradient('snow','9cc3de ffffff e6faff 83a7cc'),
      gradient('skin','ce7144 ffb977 ffd69e e88950'),
      gradient('glass','12376a 38cbed b6ffff 247cb4 0f365a'),
      `<radialGradient id="iw-shadow"><stop stop-color="#144265" stop-opacity=".56"/><stop offset="1" stop-color="#174666" stop-opacity="0"/></radialGradient>`,
      `<pattern id="iw-boards" width="56" height="20" patternUnits="userSpaceOnUse"><rect width="56" height="20" fill="#d5ebff"/><path d="M0 0V20M3 0V20" stroke="#76a1c4"/><path d="M16 0L6 20H20L30 0" fill="white" opacity=".7"/></pattern>`
    ].join(''));
    // Tilt only the painted surface. Actor and puck positions stay in world units.
    const dots = id('dots');
    const paint = dots.previousElementSibling;
    for (const el of [paint,dots]) el.setAttribute('transform','matrix(1 0 -.115 .95 16 7)');
    for (const c of ice.querySelectorAll('#dots circle[r="42"], #ice > g > circle[r="67"]')) {
      const y = c.getAttribute('cy');
      c.setAttribute('transform',`translate(0 ${y}) scale(1 .76) translate(0 -${y})`);
    }
    const boards = group();
    boards.innerHTML = `<path d="M6 78Q5 4 72 4H728Q793 4 794 78Q785 22 728 22H72Q16 22 6 78" fill="url(#iw-boards)"/>
      <path d="M7 68Q12 5 72 5H728Q789 5 793 68" fill="none" stroke="#4385b5" stroke-width="6"/>
      <path d="M7 77Q18 22 72 22H728Q782 22 793 77" stroke="#f6bb47" stroke-width="4" fill="none"/>
      <path d="M6 207Q18 258 72 258H728Q786 258 794 207Q790 275 728 275H72Q10 275 6 207" fill="url(#iw-boards)"/>
      <path d="M7 208Q16 261 72 261H728Q784 261 793 208" stroke="white" stroke-width="6" fill="none"/>
      <path d="M7 210Q15 271 72 271H728Q787 271 793 210" stroke="#4183b4" stroke-width="7" fill="none"/>`;
    dots.after(boards);
    // The feet of both posts sit on the slanted goal line. Only the back and sides carry mesh.
    net = group();
    net.innerHTML = `<path d="M734 92L778 101Q790 113 783 174L773 193L721 198Z" fill="#3473a0" opacity=".2"/>
      <g class="iw-net" style="transform-origin:730px 140px" stroke-linejoin="round">
        <path d="M735 92L708 59L751 64Q764 64 772 88L781 109L777 164Q774 186 751 188H724L697 155L749 151L756 74L708 59Z" fill="#6792b2" opacity=".27"/>
        <path d="M708 59L750 64Q764 65 763 80L754 145Q753 155 743 155H697Z" fill="#ffffff9e"/>
        <path d="M708 59L750 64Q764 65 763 80L754 145Q753 155 743 155H697Z M697 155L724 188H754Q778 186 778 165L754 145 M763 80L781 109L778 165L754 145Z" fill="url(#mesh)" stroke="#7292aa" stroke-width="1.5"/>
        <path d="M735 92L768 94Q784 95 782 114L778 164Q777 187 755 187L724 188" fill="none" stroke="#bd4047" stroke-width="3"/>
        <path d="M708 59L750 64Q764 65 763 80L754 145Q753 155 743 155H697M752 153L770 182" stroke="#fff" stroke-width="3" fill="none"/>
      </g>
      <g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="M735 92L708 59L697 155L724 188" stroke="#8e2839" stroke-width="8"/>
      <path d="M735 91L708 58L697 154L724 187" stroke="#ec3543" stroke-width="6"/><path d="M734 89L709 58L698 154L723 185" stroke="#ff9488" stroke-width="1.8"/></g>`;
    id('layer').before(net);
    for (const [x,y] of [[761,37],[759,232]]) {
      const beacon = group();
      beacon.setAttribute('transform',`translate(${x} ${y}) scale(.72)`);
      beacon.innerHTML = `<ellipse cy="13" rx="19" ry="5" fill="#234c76" opacity=".3"/>
        <path d="M-12 8V-2Q-12 -13 0 -13T12 -2V8Z" fill="#9d2337" stroke="#54243e" stroke-width="2"/>
        <path d="M-8 2V-3Q-8 -8 -3 -9" stroke="#ff9987" stroke-width="3" fill="none"/>
        <g class="iw-light" opacity="0">
          <circle r="46" fill="url(#iw-beacon)"/>
          <g class="iw-rays" fill="#ff233b"><path d="M0 0L-65 -12V12ZM0 0L65 -12V12Z" opacity=".5"/><path d="M0 0L-37 -3V3ZM0 0L37 -3V3Z" fill="#fff4b2"/></g>
          <rect x="-10" y="-10" width="20" height="20" rx="8" fill="#ff3728"/>
          <ellipse class="iw-bulb" rx="5" ry="8" fill="#fffac9"/>
        </g><rect x="-15" y="7" width="30" height="7" rx="3" fill="url(#iw-ink)"/><path d="M-11 9H10" stroke="#92afc8" stroke-width="2"/>`;
      net.append(beacon);
    }
    fx = group(); fx.setAttribute('pointer-events','none'); ice.append(fx);
    const style = document.createElement('style');
    style.textContent = `@media(prefers-reduced-motion:no-preference){
      #banner:not(:empty){animation:iw-pop .42s both;box-shadow:0 4px #356294,0 0 24px #ffffffe0;border:2px solid white}
      @keyframes iw-pop{0%{transform:translate(-50%,-50%) rotate(-18deg) scale(.3);opacity:0}62%{transform:translate(-50%,-50%) rotate(-3deg) scale(1.22)}}}`;
    document.head.append(style);
  }

  const glove = (x,y) => `<g transform="translate(${x} ${y})"><rect x="-7" y="-6" width="14" height="13" rx="5" fill="url(#iw-ink)"/><path d="M-5 -2H5M-4 2H4" stroke="#668db2" stroke-width="1.6"/><path d="M-5 -5H4" stroke="#effaff"/></g>`;
  const leg = (x,y) => `<g transform="translate(${x} ${y})">
    <path d="M-4 -8L-4 2H10L13 -1" fill="none" stroke-width="3"/><path d="M-3 1H10" stroke="#d6faff" stroke-width="1.5"/>
    <path d="M-6 -13H4L6 -7Q15 -6 12 -2H-7Z" fill="url(#iw-ink)"/><path d="M1 -9L5 -10M2 -6L6 -7" stroke="white" stroke-width="1.5"/>
    <path d="M-8 -21Q-2 -26 7 -21L5 -10H-6Z" fill="url(#iw-snow)"/><path d="M-6 -16H5" stroke="currentColor" stroke-width="4"/></g>`;
  const pad = x => `<g transform="translate(${x} 0) rotate(${x>0?-9:10})"><rect x="-10" y="-25" width="20" height="29" rx="5" fill="url(#iw-snow)"/><path d="M-7 -19H7M-7 -13H7M-7 -2H7" stroke="#7190ac" stroke-width="1.5"/><path d="M-8 -12L0 -7L8 -12V-7L0 -3L-8 -7" fill="currentColor" stroke="none"/></g>`;
  // Skins own only the artwork. Joint names, hierarchy and pivots belong to the rig.
  const skins=new Map();
  function setSkin(kind,paint) {
    if (paint) skins.set(kind,paint); else skins.delete(kind);
  }
  // A second set of artwork on the same anchors as the original goalkeeper.
  function goalieKit(base) {
    const padShell=side=>`<g transform="translate(${side*13} 0) rotate(${-side*8}) scale(${side} 1)">
      <path d="M-10 -25Q-2 -30 10 -26L12 -5L10 3L-10 4Z" fill="url(#iw-snow)"/>
      <path d="M6 -25L9 -5L7 1H3L4 -25Z" fill="#88acce" stroke="none"/>
      <path d="M-8 -22H5M-8 -18H5M-8 -3H6" stroke="#6789aa" stroke-width="1.4"/>
      <path d="M-9 -16L1 -10L10 -15V-9L0 -5L-9 -10Z" fill="currentColor" stroke="none"/>
      <path d="M-8 -8L0 -4L8 -8" fill="none" stroke="#203e65" stroke-width="1.5"/>
      <path d="M-8 4H9" stroke="#d9f7ff" stroke-width="1.6"/></g>`;
    return {
      legs:padShell(-1)+padShell(1),
      shirt:`<path d="M-30 -30L-31 -42Q-28 -50 -13 -50H13Q30 -50 31 -40L28 -27L17 -25L16 -19Q0 -15 -17 -19L-18 -25Z" fill="#183253"/>${base.shirt}
        <path d="M-27 -40L-18 -45L-11 -43M13 -43L20 -45L27 -40" fill="none" stroke="#ffcd58" stroke-width="3"/>`,
      helmet:`<path d="M-18 1Q-21 -20 0 -21Q19 -21 20 -6L22 -2L17 10L12 18H-2L-10 6L-17 7Z" fill="url(#iw-snow)"/>
        <path d="M-17 -1Q-18 -17 0 -19L11 -17L-3 -13L-11 -1Z" fill="currentColor" stroke="none"/>
        <path d="M-14 -8L-7 -14M-12 -3L-5 -9" stroke="white" stroke-width="1.8"/>
        <path d="M-6 -5Q7 -10 19 -6L18 6L12 12H1L-5 6Z" fill="#11243c"/>
        <path d="M-4 -2L17 -4L15 1L-2 2Z" stroke="none" fill="#77dcfa"/>
        <path d="M-5 2H18M-2 7H16M0 -5L3 11M7 -6L8 11M14 -6L13 10" fill="none" stroke="#dff6ff" stroke-width="1.55"/>
        <path d="M2 14H11" stroke="currentColor" stroke-width="2.5"/>
        <path d="M1 -17L3 -14L7 -14L4 -12L5 -9L1 -11L-2 -9L-1 -12L-4 -14H-1Z" stroke="none" fill="#ffb42d"/>
        <circle cx="-11" cy="2" r="2.6" fill="#304b65" stroke-width="1"/>`,
      hand:`<g transform="rotate(-14 18 -13)"><rect x="7" y="-24" width="24" height="22" rx="5" fill="url(#iw-snow)"/>
        <path d="M9 -20H29M9 -8H29" stroke="#7c98b0" stroke-width="1.3"/>
        <path d="M9 -18L20 -12L29 -16V-11L20 -8L9 -13Z" fill="currentColor" stroke="none"/></g>`,
      mitt:`<path d="M17 -9Q12 -18 17 -25Q21 -30 25 -25Q35 -37 45 -26Q54 -13 40 -5L26 -2Z" fill="#f4fbff"/>
        <path d="M20 -19Q23 -29 27 -21Q40 -29 44 -20Q47 -10 32 -7L24 -8Z" fill="#a8582d" stroke-width="1.7"/>
        <path d="M27 -18L37 -8M33 -22L42 -13M25 -12L36 -23M31 -9L42 -20" stroke="#ffd791" stroke-width="1.6"/>
        <path d="M18 -10L25 -5L21 0L13 -5Z" fill="currentColor" stroke-width="1.7"/>
        <path d="M27 -25L29 -28M34 -26L35 -30M41 -24L44 -26M44 -18L48 -19" stroke="#536c84" stroke-width="1.7"/>`
    };
  }
  function artwork(kind) {
    const blue = kind==='blue', keeper = kind==='keeper';
    const jersey = blue?'url(#iw-blue)':'url(#iw-red)';
    const base={
      shirt: `<path d="M-10 -48Q-24 -48 -28 -33L-23 -23L-13 -25L-16 -19Q-2 -15 16 -20L15 -28L22 -23L29 -32Q24 -47 10 -48Z" fill="${jersey}"/>
      <path d="M-22 -38Q-19 -43 -13 -43L0 -37L13 -43Q20 -42 23 -37M-14 -23Q0 -20 14 -24M-25 -30L-18 -33M19 -33L25 -30" stroke="white" stroke-width="3.5" fill="none"/>
      <path d="M-16 -37L-12 -27L-14 -21M15 -37L13 -28" stroke="#09295f" opacity=".5" fill="none"/>
      `,
      face: `<path d="M-14 -3Q-11 -17 7 -13L16 -7V4Q16 16 4 16Q-9 15 -14 4Z" fill="url(#iw-skin)"/>
      <path d="M4 10Q7 13 11 9" fill="none" stroke-width="1.7"/>
      <path d="M-14 1Q-19 -15 -6 -15L-9 -19Q1 -17 5 -14L13 -15L15 -8L5 -10L-5 -6L-10 2Z" fill="#783e2b"/>
      <path d="M1 0V2M11 0V2" stroke-width="3.5"/>
      `,
      helmet: `<path d="M-6 -5H18L17 4Q6 8 -4 4Z" fill="url(#iw-glass)"/><path d="M3 -2L0 2M10 -2L7 2" stroke="white" stroke-width="2"/>
      <path d="M-18 0Q-20 -20 0 -20Q16 -20 18 -9L21 -5L-6 -4L-7 7Q-18 8 -18 0Z" fill="${jersey}"/>
      <path d="M-14 -8Q-11 -16 1 -16" fill="none" stroke="white" stroke-width="3" opacity=".82"/><path d="M-5 -10H-1M4 -10H8"/>
      <circle cx="-12" cy="0" r="3" fill="#9abbda"/><path d="M-9 4L-3 14L6 16" fill="none" stroke-width="3"/>
      ${keeper?'<path d="M-5 -4L-2 10L5 16H14L19 5V-4ZM-4 2H18M-2 9H17M4 -4L7 15M12 -4V15" fill="none" stroke-width="2" stroke="#254562"/>':''}`,
      stick: `<path d="M-14 -31L-20 -27M16 -26L16 -10" fill="none" stroke-width="12"/><path d="M-14 -31L-20 -27M16 -26L16 -10" fill="none" stroke="${jersey}" stroke-width="8"/><path d="M12 -18H20" stroke="white" stroke-width="3"/>
      <path d="M-26 -32L19 -5" stroke-width="6" fill="none"/><path class="gear-stick" d="M-26 -33L19 -6" stroke="#ffc653" stroke-width="2.5"/>
      `,
      blade: `<path d="M19 -5L30 2Q38 5 47 -1" stroke-width="6" fill="none"/><path class="gear-stick" d="M19 -6L26 -2" stroke="#ffc653" stroke-width="2.5"/><path class="gear-tape" d="M31 1L45 -1" stroke="white" stroke-width="2"/>
      `,
      glove: `${glove(-20,-27)}`,
      hand: `${keeper?'<rect x="10" y="-21" width="20" height="17" rx="5" fill="url(#iw-snow)"/><path d="M14 -16H26" stroke="currentColor" stroke-width="4"/>':glove(16,-9)}`,
      legs: `<path d="M-16 -27H13L20 -17L6 -13L0 -20L-6 -14L-21 -18Z" fill="url(#iw-ink)"/>
      ${keeper?pad(-12)+pad(12):''}
      `,
      foot: `${leg(-17,-1)}`,
      lead: `${leg(12,2)}`,
      mitt: `<path d="M18 -12Q13 -27 24 -22C32 -34 46 -22 42 -11Q35 3 18 -12" fill="url(#iw-snow)"/><path d="M25 -16Q31 -25 38 -17Q36 -6 26 -10Z" fill="#d68942"/><path d="M23 -9L33 -5" stroke="currentColor" stroke-width="4"/>`
    };
    const kit=keeper ? {...base,...goalieKit(base)} : base;
    const paint=skins.get(kind);
    return paint ? {...kit,...paint({...kit},kind,base)} : kit;
  }
  const joints={stride:null,body:'stride',foot:'body',lead:'body',core:'body',helmet:'core',
    stick:'body',blade:'stick',glove:'stick',spray:'stride',snap:'stride',mitt:'body'};
  function checkRig(g,kind) {
    const issues=[];
    for (const [name,parent] of Object.entries(joints)) {
      if (name==='mitt' && kind!=='keeper') continue;
      const nodes=g.querySelectorAll('.iw-'+name);
      if (nodes.length!==1 || !nodes[0].childElementCount || (parent&&!nodes[0].closest('.iw-'+parent))) issues.push(name);
    }
    return issues;
  }
  function player(g,kind,label) {
    const blue=kind==='blue',keeper=kind==='keeper',sign=blue?1:-1;
    const art=artwork(kind);
    g.innerHTML = `<g class="iw-stride"><ellipse cx="-3" cy="4" rx="44" ry="12" fill="url(#iw-shadow)"/>
      <g transform="scale(${sign} 1)" stroke="#102440" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" color="${blue?'#1676ea':'#f74235'}">
      <g class="iw-spray" opacity="0" fill="white" stroke="none"><path d="M-14 2L-63 -5L-42 1L-72 5Z"/><circle cx="-40" cy="-8" r="2"/><circle cx="-53" cy="-11" r="3"/></g>
      <g class="iw-snap" opacity="0" style="transform-origin:20px -6px"><path d="M20 -23L23 -12L35 -17L27 -6L38 0L26 1L23 11L17 1L6 6L12 -5L3 -12L15 -11Z" fill="#ffda31" stroke="#ff7825"/></g>
      <g class="iw-body">
      <g class="iw-foot" style="transform-origin:-8px -21px">${art.foot}</g><g class="iw-lead" style="transform-origin:9px -21px">${art.lead}</g>
      ${art.legs}<g class="iw-core" style="transform-origin:0px -18px">
      ${art.shirt}<text class="iw-number" transform="scale(${sign} 1)" y="-24" text-anchor="middle" font-size="17" font-weight="1000" font-family="Arial,sans-serif" fill="white" paint-order="stroke" stroke-width="3"></text>
      <g transform="translate(6 -55)">
      ${art.face}<g class="iw-helmet" style="transform-origin:0px -7px">
      ${art.helmet}</g></g>
      </g>
      <g class="iw-stick" style="transform-origin:0px -18px">
      ${art.stick}<g class="iw-blade" style="transform-origin:33px 0px">${art.blade}</g><circle cx="-20" cy="-27" r="4" fill="url(#iw-skin)"/><g class="iw-glove" style="transform-origin:-20px -27px">${art.glove}</g>${art.hand}</g>
      ${keeper?`<g class="iw-mitt" style="transform-origin:20px -23px">${art.mitt}</g>`:''}
      </g></g></g>`;
    g.querySelector('.iw-number').textContent = label || '★';
  }

  // Animate inner joints only: arena.js owns translation of each outer group.
  function animate(node,frames,duration,delay=0) {
    if (!node?.animate || reduced()) return;
    const a = node.animate(frames,{duration,delay,easing:'linear'});
    animations.add(a);
    a.onfinish = a.oncancel = () => animations.delete(a);
    return a;
  }
  function turn(g,joint,angles,duration,delay=0) {
    animate(g?.querySelector('.iw-'+joint),angles.map(angle=>({transform:`rotate(${angle}deg)`})),duration,delay);
  }
  function warn(red) {
    red.classList.add('warning');
    red.insertAdjacentHTML('beforeend','<g class="alert"><ellipse cx="0" cy="3" rx="34" ry="11" fill="none" stroke="#ff452d" stroke-width="4"/><circle cx="32" cy="-56" r="14" fill="#cf2437" stroke="white" stroke-width="3"/><path d="M32 -63v8m0 6v.2" stroke="white" stroke-width="5" stroke-linecap="round"/></g>');
  }
  function glide(g,ms,delay=0,side=1) {
    turn(g,'foot',side===1?[0,34,6,0]:[0,5,23,0],ms,delay);
    turn(g,'lead',side===1?[0,-9,16,0]:[0,19,-8,0],ms,delay);
    turn(g,'core',[0,12,5,0],ms,delay);
    animate(g?.querySelector('.iw-spray'),{opacity:[0,1,.6,0],transform:['translateX(0)','translateX(-20px)']},ms,delay);
  }
  function swing(g,release,power,shot) {
    const strength = (shot?1:.63)*(.72+.28*power);
    const delay = Math.max(0,release-180), wind = release-delay;
    for (const [joint,angle] of [['stick',43],['core',12],['foot',-22]]) {
      const v = angle*strength;
      const ms = wind+235;
      animate(g?.querySelector('.iw-'+joint),[0,v,0,-v*1.28,0].map((a,i)=>({
        transform:`rotate(${a}deg)`,offset:[0,wind*.62,wind,wind+65,ms][i]/ms
      })),ms,delay);
    }
  }
  function active(mode,step,total,actors) {
    return mode===5?actors.keeper:mode===4?actors.solo:actors['blue-'+window.passes.carriers[total][step]];
  }
  // Shuffle without replacement, including across the boundary of two bags.
  let mishaps = [], lastMishap;
  const reactions = new Set();
  function stopReaction() {
    for (const a of reactions) a.cancel();
    reactions.clear();
  }
  function nextMishap() {
    if (!mishaps.length) {
      mishaps = ['hook','trip','snap','slip','glove','helmet'];
      for (let i=mishaps.length-1;i>0;i--) {
        const j=Math.floor(Math.random()*(i+1));
        [mishaps[i],mishaps[j]]=[mishaps[j],mishaps[i]];
      }
      if (mishaps.at(-1)===lastMishap) mishaps.unshift(mishaps.pop());
    }
    return lastMishap=mishaps.pop();
  }
  function fall({mode,step,total,actors,mishap}) {
    const g=active(mode,step,total,actors);
    if (!g || reduced() || [...reactions].some(a=>a.playState==='running')) return;
    stopReaction();
    const kind=mishap ?? nextMishap();
    // Coordinates are local to the skater; the keeper is mirrored.
    const side = new DOMMatrix(g.style.transform).m41<88 ? 1 : -1;
    function play(part,frames,ms,delay=0) {
      const a=animate(g.querySelector('.iw-'+part),frames,ms,delay);
      if (a) reactions.add(a);
    }
    // Each key pose: time fraction, horizontal and vertical shift, angle, optional scale.
    function pose(part,ms,keys) {
      play(part,keys.map(([offset,x,y,r,s=1])=>({offset,
        transform:'translate('+x+'px,'+y+'px) rotate('+r+'deg) scale('+s+')'
      })),ms);
    }
    const rest=[0,0,0,0], back=[1,0,0,0];
    function spray(delay) {
      play('spray',{opacity:[0,1,.7,0],transform:['translateX(0)','translateX(-22px)']},340,delay);
    }
    switch (kind) {
      case 'hook':
        // The blade catches under the lead skate; the player tugs it free.
        pose('stick',820,[rest,[.2,-22,0,0],[.38,-22,0,0],[.5,-19,-3,4],[.62,-22,0,0],[.8,2,-5,-36],back]);
        pose('core',820,[rest,[.24,0,5,28],[.6,0,4,21],[.8,0,0,-16],back]);
        pose('lead',820,[rest,[.35,0,0,0],[.65,2,-8,-39],back]);
        spray(485); break;
      case 'trip':
        pose('body',740,[rest,[.18,5,0,-8],[.42,9,-5,48],[.59,13,-8,42],[.83,4,0,-10],back]);
        pose('foot',740,[rest,[.4,-4,-6,61],[.64,0,0,34],back]);
        pose('stick',740,[rest,[.4,0,0,-68],[.65,0,0,-52],back]);
        spray(125); break;
      case 'snap':
        pose('stick',920,[rest,[.15,0,0,-40],[.24,0,0,0],[.38,0,-3,-13],[.77,0,-3,-13],back]);
        pose('blade',920,[rest,[.24,0,0,0],[.43,12,-29,180,1.2],[.68,20,9,368],[.8,22,10,373],back]);
        play('snap',{opacity:[0,1,1,0],transform:['scale(.3)','scale(1.3)']},210,190);
        pose('core',920,[rest,[.24,0,0,16],[.44,0,0,-12],[.74,0,0,12],back]); break;
      case 'slip':
        pose('body',760,[rest,[.12,4,2,-side*9],[.39,9,-8,side*78],[.58,13,-8,side*74],[.9,3,0,-side*5],back]);
        spray(75); break;
      case 'glove':
        pose('glove',980,[rest,[.12,0,0,0],[.32,-16,-28,-115,1.45],[.59,-24,26,-274,1.35],[.68,-26,18,-292,1.35],[.78,-27,26,-313,1.35],back]);
        pose('core',980,[rest,[.22,0,0,9],[.59,0,4,-21],[.79,0,4,-18],back]); break;
      case 'helmet':
        pose('body',1050,[rest,[.1,0,7,0],[.21,0,-3,0],[.38,0,0,0],back]);
        pose('helmet',1050,[rest,[.1,0,0,0],[.27,-19,-10,-63],[.55,-47,49,-190],[.65,-48,38,-222],[.76,-48,49,-255],[.91,-24,-3,-330],[1,0,0,-360]]); break;
    }
  }
  function dribbleTurn(g,angle,ms) {
    const frames = [0,angle,-angle*.25,0].map(a=>({transform:'rotate('+a+'deg)'}));
    animate(g.querySelector('.iw-stick'),frames,ms);
    animate(id('iw-puck-blade'),frames,ms);
  }
  function clearStride(){
    for(const el of document.querySelectorAll('.iw-stride,#dribble'))el.style.transform='';
  }
  function letter({mode,step,total,actors,order,fraction,count}){
    if(reduced())return;
    const defending=mode===5;
    const g=active(mode,step,total,actors);
    if(!g)return;
    const side=count%2?1:-1;
    const shooting=step===total-1;
    const dx=defending?4+fraction*6:mode===4?fraction*42:fraction*(shooting?16:28);
    const dy=defending?(order[step]-1)*fraction*22+side*3:side*5;
    const offset=`translate(${dx}px,${dy}px)`;
    g.querySelector('.iw-stride').style.transform=offset;
    if(!defending)id('dribble').style.transform=offset;
    glide(g,250,0,side);
    if(defending)turn(g,'mitt',[0,-36,-10,0],280);
    else dribbleTurn(g,side*(shooting?19:14),240);
  }
  function action({mode,step,total,power=.5,actors,flight=Math.round(460-240*power)}) {
    clearStride();
    stopReaction();
    for (const a of id('iw-puck-blade').getAnimations()) a.cancel();
    team = actors;
    if (!step || reduced()) return;
    const shot = step===total;
    if (mode===5) {
      // The active lane is already marked by the puck before draw().
      const y = el => new DOMMatrix(el.style.transform).m42;
      const shooters = Object.keys(actors).filter(k=>k.startsWith('shot')).map(k=>actors[k]);
      const distance = g => Math.abs(y(g)+4-y(id('disk')));
      swing(shooters.sort((a,b)=>distance(a)-distance(b))[0],95,power,true);
      turn(actors.keeper,'mitt',[0,-34,-18,0],flight+95);
      return;
    }
    if (mode===4) {
      actors.solo.style.transitionDuration = flight+'ms';
      glide(actors.solo,shot?240:flight,0,step%2?1:-1);
      if (shot) swing(actors.solo,420,power,true);
      else dribbleTurn(actors.solo,step%2?13:-13,flight);
    } else {
      // Same receiver sequence as passes.js, indexed by number of answers.
      const order = window.passes.carriers[total];
      const at = t => actors['blue-'+order?.[t]];
      const sender = at(step-1);
      swing(sender,shot?155:95,power,shot);
      if (!shot) {
        for (const [key,g] of Object.entries(actors)) if (key.startsWith('blue-') && g!==sender) glide(g,Math.min(390,flight),95,step%2?1:-1);
        const receiver = at(step);
        turn(receiver,'stick',[0,-17,0,10+power*12,0],280,95+flight-140);
        turn(receiver,'core',[0,-9,0],185,95+flight-20);
      }
    }
    if (shot) turn(actors.goalie || actors.rival,'core',[0,-20,-12,0],520);
  }
  function burst(x,y,big) {
    if (reduced()) return;
    const cloud = group(); fx.append(cloud);
    const ring = group();
    ring.innerHTML = '<circle r="25" stroke="white" stroke-width="4" fill="none"/><path d="M0 -55L8 -9L45 -30L14 0L56 17L8 12L0 50L-7 10L-47 25L-16 0L-48 -23L-7 -9Z" fill="#fff9aa"/>';
    cloud.append(ring);
    const origin = `translate(${x}px,${y}px)`;
    animate(ring,{transform:[origin+' scale(.25)',origin+` scale(${big?2:1})`],opacity:[1,.9,0]},360);
    if (big) {
      const palette = ['#ff496e','#13cba2','#ffb11b','#6550ea','#1894ff','#fff'];
      for (let i=0;i<94;i++) {
        const piece = group();
        piece.innerHTML = `<rect x="-4" y="-7" width="8" height="14" rx="2" fill="${palette[i%6]}"/>`;
        cloud.append(piece);
        const start = i%2?62:738, dx = (i%2?1:-1)*(50+Math.random()*580);
        const height = 70+Math.random()*20+i%8*22;
        animate(piece,[0,.25,.5,.75,1].map(t=>({
          transform:`translate(${start+t*dx}px,${210-4*t*(1-t)*height+90*t}px) rotate(${i*35+t*680}deg) scaleX(${.3+Math.abs(Math.sin(i+t*9))})`,
          opacity:t===1?0:1
        })),900+Math.random()*360,Math.random()*75);
      }
    }
    // A single lifetime for the whole burst, also cancelled by reset().
    const lifetime = animate(cloud,{opacity:[1,1]},big?1350:380);
    if (lifetime) lifetime.addEventListener('finish',()=>cloud.remove());
    else cloud.remove();
  }
  function goal() {
    for (const light of net.querySelectorAll('.iw-light')) {
      animate(light,{opacity:[0,1,.55,1,.55,1,0]},1350);
      animate(light.querySelector('.iw-rays'),{transform:['rotate(-30deg)','rotate(510deg)']},1350);
      animate(light.querySelector('.iw-bulb'),{transform:[-5,5,-5,5,-5,5,-5].map(x=>`translateX(${x}px)`)},1350);
    }
    animate(net.querySelector('.iw-net'),{transform:['scale(1)','scale(1.11,1.05)','scale(.92,1)','scale(1.07,1)','scale(1)']},530);
    burst(755,team.solo?116:162,true);
    for (const [key,g] of Object.entries(team)) if (key==='solo'||key.startsWith('blue-')) {
      animate(g.querySelector('.iw-body'),{transform:['translateY(0)','translateY(-11px)','translateY(0)','translateY(-6px)','translateY(0)']},760);
      turn(g,'stick',[0,-83,-72,-80,0],950);
    }
  }
  function save() {
    turn(team.keeper,'mitt',[0,24,-9,0],265);
    turn(team.keeper,'core',[0,-10,0],240);
    burst(675,new DOMMatrix(id('disk').style.transform).m42,false);
  }
  function reset() {
    stopReaction();
    clearStride();
    animations.forEach(a=>a.cancel()); animations.clear();
    fx?.replaceChildren(); team = {};
  }
  window.visuals = {setSkin,checkRig,warn,glide,init,reset,player,action,goal,save,letter,clearStride,fall};
})();
