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
    ice.querySelector('defs').insertAdjacentHTML('beforeend', [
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
    const oldNet = ice.querySelector('path[fill="url(#mesh)"]');
    net = group();
    net.innerHTML = `<ellipse cx="755" cy="146" rx="40" ry="66" fill="url(#iw-shadow)"/>
      <g class="iw-net" style="transform-origin:729px 140px">
      <path d="M730 86L770 94Q786 98 786 115V166Q786 184 766 188L730 194Z" fill="#eafaff" stroke="#a72441" stroke-width="5"/>
      <path d="M730 86L770 94Q786 98 786 115V166Q786 184 766 188L730 194Z" fill="url(#mesh)"/>
      <path d="M730 86L770 94L782 106L745 101V180L779 182L730 194Z" fill="#5282ac" opacity=".3"/>
      <path d="M730 86L745 101V180L730 194M745 101L783 107M745 180H778" stroke="#b1304d" stroke-width="3" fill="none"/></g>
      <path d="M741 100L729 86V194L742 180" fill="none" stroke="#ee3446" stroke-linejoin="round" stroke-width="7"/><path d="M727 86V191" stroke="#ffb5a8" stroke-width="2"/>`;
    if (oldNet) {
      oldNet.nextElementSibling?.matches('path') && oldNet.nextElementSibling.remove();
      oldNet.replaceWith(net);
    } else id('layer').before(net);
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
  function player(g,kind,label) {
    const blue = kind==='blue', keeper = kind==='keeper';
    const jersey = blue?'url(#iw-blue)':'url(#iw-red)';
    const sign = blue?1:-1;
    g.innerHTML = `<ellipse cx="-3" cy="4" rx="44" ry="12" fill="url(#iw-shadow)"/>
      <g transform="scale(${sign} 1)" stroke="#102440" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" color="${blue?'#1676ea':'#f74235'}">
      <g class="iw-spray" opacity="0" fill="white" stroke="none"><path d="M-14 2L-63 -5L-42 1L-72 5Z"/><circle cx="-40" cy="-8" r="2"/><circle cx="-53" cy="-11" r="3"/></g>
      <g class="iw-body">
      <g class="iw-foot" style="transform-origin:-8px -21px">${leg(-17,-1)}</g>${leg(12,2)}
      <path d="M-16 -27H13L20 -17L6 -13L0 -20L-6 -14L-21 -18Z" fill="url(#iw-ink)"/>
      ${keeper?pad(-12)+pad(12):''}
      <g class="iw-core" style="transform-origin:0px -18px">
      <path d="M-10 -48Q-24 -48 -28 -33L-23 -23L-13 -25L-16 -19Q-2 -15 16 -20L15 -28L22 -23L29 -32Q24 -47 10 -48Z" fill="${jersey}"/>
      <path d="M-22 -38Q-19 -43 -13 -43L0 -37L13 -43Q20 -42 23 -37M-14 -23Q0 -20 14 -24M-25 -30L-18 -33M19 -33L25 -30" stroke="white" stroke-width="3.5" fill="none"/>
      <path d="M-16 -37L-12 -27L-14 -21M15 -37L13 -28" stroke="#09295f" opacity=".5" fill="none"/>
      <text transform="scale(${sign} 1)" y="-24" text-anchor="middle" font-size="17" font-weight="1000" font-family="Arial,sans-serif" fill="white" paint-order="stroke" stroke-width="3"></text>
      <g transform="translate(6 -55)">
      <path d="M-14 -3Q-11 -17 7 -13L16 -7V4Q16 16 4 16Q-9 15 -14 4Z" fill="url(#iw-skin)"/>
      <path d="M4 10Q7 13 11 9" fill="none" stroke-width="1.7"/>
      <path d="M-6 -5H18L17 4Q6 8 -4 4Z" fill="url(#iw-glass)"/><path d="M3 -2L0 2M10 -2L7 2" stroke="white" stroke-width="2"/>
      <path d="M-18 0Q-20 -20 0 -20Q16 -20 18 -9L21 -5L-6 -4L-7 7Q-18 8 -18 0Z" fill="${jersey}"/>
      <path d="M-14 -8Q-11 -16 1 -16" fill="none" stroke="white" stroke-width="3" opacity=".82"/><path d="M-5 -10H-1M4 -10H8"/>
      <circle cx="-12" cy="0" r="3" fill="#9abbda"/><path d="M-9 4L-3 14L6 16" fill="none" stroke-width="3"/>
      ${keeper?'<path d="M-5 -4L-2 10L5 16H14L19 5V-4ZM-4 2H18M-2 9H17M4 -4L7 15M12 -4V15" fill="none" stroke-width="2" stroke="#254562"/>':''}</g>
      </g>
      <g class="iw-stick" style="transform-origin:0px -18px">
      <path d="M-14 -31L-20 -27M16 -26L16 -10" fill="none" stroke-width="12"/><path d="M-14 -31L-20 -27M16 -26L16 -10" fill="none" stroke="${jersey}" stroke-width="8"/><path d="M12 -18H20" stroke="white" stroke-width="3"/>
      <path d="M-26 -32L30 2Q38 5 47 -1" stroke-width="6" fill="none"/><path d="M-26 -33L26 -2" stroke="#ffc653" stroke-width="2.5"/><path d="M31 1L45 -1" stroke="white" stroke-width="2"/>
      ${glove(-20,-27)}${keeper?'<rect x="10" y="-21" width="20" height="17" rx="5" fill="url(#iw-snow)"/><path d="M14 -16H26" stroke="currentColor" stroke-width="4"/>':glove(16,-9)}</g>
      ${keeper?'<g class="iw-mitt" style="transform-origin:20px -23px"><path d="M18 -12Q13 -27 24 -22C32 -34 46 -22 42 -11Q35 3 18 -12" fill="url(#iw-snow)"/><path d="M25 -16Q31 -25 38 -17Q36 -6 26 -10Z" fill="#d68942"/><path d="M23 -9L33 -5" stroke="currentColor" stroke-width="4"/></g>':''}
      </g></g>`;
    g.querySelector('text').textContent = label || '★';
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
  function glide(g,ms) {
    turn(g,'foot',[0,33,-5,0],ms);
    turn(g,'core',[0,12,5,0],ms);
    animate(g?.querySelector('.iw-spray'),{opacity:[0,1,.6,0],transform:['translateX(0)','translateX(-20px)']},ms);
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
  function action({mode,step,total,power=.5,actors,flight=Math.round(460-240*power)}) {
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
      glide(actors.solo,shot?250:380);
      if (shot) swing(actors.solo,420,power,true);
      else turn(actors.solo,'stick',[0,15,-12,0],380);
    } else {
      // Same receiver sequence as passes.js, indexed by number of answers.
      const order = {3:'010',4:'0121',5:'01232',7:'0120313'}[total];
      const at = t => actors['blue-'+order?.[t]];
      const sender = at(step-1);
      swing(sender,shot?155:95,power,shot);
      if (!shot) {
        for (const [key,g] of Object.entries(actors)) if (key.startsWith('blue-') && g!==sender) glide(g,380);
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
    animate(net.querySelector('.iw-net'),{transform:['scale(1)','scale(1.17,1.1)','scale(.92,1)','scale(1.07,1)','scale(1)']},530);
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
    animations.forEach(a=>a.cancel()); animations.clear();
    fx?.replaceChildren(); team = {};
  }
  window.visuals = {init,reset,player,action,goal,save};
})();
