// IceWords · all coordinates are in the rink's original 800 × 280 space with two extended ends.
(() => {
  'use strict';
  const id = key => document.getElementById(key);
  const group = () => document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // All rink timings use the same nominal milliseconds. Convert only at the
  // browser boundary; never rescale a prompt, score or possession deadline.
  let rate=1;
  const motionMs=ms=>reduced()?ms:ms/rate;
  function setRate(value=.5){
    rate=value;
    id('ice').style.setProperty('--stride-time',motionMs(250)+'ms');
    id('figures').style.setProperty('--skate',motionMs(380)+'ms');
  }
  const animations = new Set();
  let fx, net, team = {};

  function gradient(name, colors) {
    return `<linearGradient id="iw-${name}" x2=".86" y2=".5">${colors.split(' ').map((color,i,a) =>
      `<stop offset="${i/(a.length-1)}" stop-color="#${color}"/>`).join('')}</linearGradient>`;
  }
  // Central stand camera. Game coordinates (including saved rush routes) never
  // change. Depth is a function of y only; vertical posts stay vertical.
  function depth(y) { return .91/(1-(y-140)*.00072); }
  function project(x,y,height=0) {
    const z=depth(y);
    return [400+(x-400)*z,139+((y-140)*.94-height)*z];
  }
  function unproject(px,py){
    const y=140+(py-139)/(.91*.94+.00072*(py-139));
    return [400+(px-400)/depth(y),y];
  }
  // A local SVG point is on the billboard, not the tilted ice surface.
  function contact(x,y,dx,dy,scale){
    const [px,py]=project(x,y),s=depth(y)*scale;
    return unproject(px+s*dx,py+s*dy);
  }
  function projected(x,y,scale=1,height=0){
    const [px,py]=project(x,y,height);
    return point(px,py)+' scale('+depth(y)*scale+')';
  }
  function place(node,x,y,scale=1,height=0){node.style.transform=projected(x,y,scale,height)}
  const pt=(...p)=>project(...p).map(n=>+n.toFixed(2)).join(' ');
  // Extend both ends without moving the goal lines, camera centre or near rail.
  const rinkView='-100 0 1000 280';
  const playerScale=1;
  function rink(ice,preview=false) {
    ice.setAttribute('viewBox',rinkView);
    ice.querySelector('.iw-surface')?.remove();
    const edge=(h=0)=>`M${pt(-91,69,h)}Q${pt(-91,12,h)} ${pt(-27,12,h)}L${pt(827,12,h)}Q${pt(891,12,h)} ${pt(891,69,h)}`;
    const rearTop=edge(22);
    // Stripes can wrap around the corners; the wordmark stays on the straight.
    const [left,top]=project(-27,12,22),[right,bottom]=project(827,12);
    const panels=13;
    const wordmarks=Array.from({length:panels},(_,i)=>{
      const x=left+(right-left)*(i+.5)/panels;
      const nearBear=x>288&&x<380?' class="iw-under-bear"':'';
      return `<text${nearBear} x="${x}" y="${(top+bottom)/2+3.5}">ЛОКО</text>`;
    }).join('');
    const outline=h=>`${edge(h)}L${pt(891,211,h)}Q${pt(891,268,h)} ${pt(827,268,h)}L${pt(-27,268,h)}Q${pt(-91,268,h)} ${pt(-91,211,h)}Z`;
    const surface=group();surface.setAttribute('class','iw-surface');
    surface.innerHTML=`<path d="${outline(-6)}" fill="#386894" stroke="#3e6995" stroke-width="7"/>
      <path d="${outline(0)}" fill="url(#snow)" stroke="#f2faff" stroke-width="8"/>`;
    ice.querySelector('defs').after(surface);
    const print=preview?null:id('print');
    if(print) print.setAttribute('transform',`translate(${pt(400,140)}) scale(.91 .72)`);
    const dots=preview?ice.querySelector('#dots'):id('dots');
    // Project the entire circle, not only its centre, so left and right mirror.
    const ring=(x,y,r,half=false)=>{
      const points=Array.from({length:65},(_,i)=>{
        const angle=Math.PI*(half ? .5+i/64 : i/32);
        return pt(x+r*Math.cos(angle),y+.79*r*Math.sin(angle));
      });
      return `M${points.join('L')}Z`;
    };
    const spot=(x,y,r,color)=>`<path d="${ring(x,y,r)}" stroke="${color}" fill="none" stroke-width="3"/>
      <path d="${ring(x,y,5)}" fill="${color}"/>`;
    const marks=[70,229,400,571,730].map(x=>`<path d="M${pt(x,13)}L${pt(x,267)}" stroke="${x===229||x===571?'#3285c2':'#de4e64'}" stroke-width="${x===70||x===730?3:5}"/>`);
    for(const x of [146,654])for(const y of [80,200])marks.push(spot(x,y,39,'#e77282'));
    dots.innerHTML=`${id('scratches')?`<path d="${outline(0)}" fill="url(#scratches)"/>`:''}
      <g class="iw-reflex" display="none" fill="none" stroke="#48eaff" pointer-events="none">
        <path d="${outline(0)}" stroke-width="23" opacity=".09"/>
        <path d="${outline(0)}" stroke-width="15" opacity=".18"/>
        <path d="${outline(0)}" stroke-width="3" stroke="#e3ffff"/>
      </g>
      <g class="iw-markings" opacity=".56">${marks.join('')}${spot(400,140,59,'#3186c5')}
        <path class="iw-inner-ring" display="none" d="${ring(400,140,50)}" stroke="#21669d" fill="none" stroke-width="2"/>
        <path id="iw-crease" d="${ring(730,140,52,true)}" fill="#66c7fb" stroke="#cc4057" stroke-width="3"/>
        <use href="#iw-crease" transform="translate(800 0) scale(-1 1)"/>
      </g>
      <path d="${rearTop}L${pt(891,69)}Q${pt(891,12)} ${pt(827,12)}L${pt(-27,12)}Q${pt(-91,12)} ${pt(-91,69)}Z" fill="url(#iw-boards)"/>
      <path d="${rearTop}" fill="none" stroke="#4584b5" stroke-width="4"/>
      <path d="${edge()}" fill="none" stroke="#f9bc46" stroke-width="3"/>
      <g class="iw-club-print" display="none" fill="white" text-anchor="middle" font-size="10" font-weight="900" pointer-events="none">
        <rect x="${left}" y="${top+2}" width="${right-left}" height="${bottom-top-3.5}" fill="#b61638"/>
        ${wordmarks}
      </g>
      <radialGradient id="iw-quiet"><stop offset=".74" stop-color="black"/><stop offset="1" stop-color="white"/></radialGradient>
      <mask id="iw-puck-window" maskUnits="userSpaceOnUse" x="-100" y="0" width="1000" height="280">
        <rect x="-100" width="1000" height="280" fill="white"/>
        <circle id="iw-quiet-zone" r="46" fill="url(#iw-quiet)"/>
      </mask>
      <clipPath id="iw-ice-only"><path d="${outline(0)}"/></clipPath>
      <g mask="url(#iw-puck-window)" clip-path="url(#iw-ice-only)" pointer-events="none">
        ${reflection(false)}${reflection(true)}
      </g>`;
  }
  // Reuse the match projection, markings and two goals without touching live actors.
  function rinkPreview(prefix='ha-'){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const defs=document.createElementNS(svg.namespaceURI,'defs');
    for(const key of ['snow','mesh','scratches','iw-boards','iw-metal','iw-glow0','iw-glow1','iw-dome']){
      defs.append(id(key).cloneNode(true));
    }
    const dots=group();dots.id='dots';svg.append(defs,dots);
    rink(svg,true);
    // The shop uses a fixed architectural opening, not the game camera.
    svg.setAttribute('preserveAspectRatio','none');
    const goal=group();goal.innerHTML=goalFrame();addBeacons(goal);
    const home=goal.cloneNode(true);home.setAttribute('transform','translate(800 0) scale(-1 1)');
    svg.append(home,goal);
    // The preview and the match coexist in one document; isolate SVG paint servers.
    for(const node of svg.querySelectorAll('[id]'))node.id=prefix+node.id;
    for(const node of svg.querySelectorAll('[fill],[stroke],[mask],[clip-path],[href]')){
      for(const key of ['fill','stroke','mask','clip-path','href']){
        const value=node.getAttribute(key);
        if(value?.startsWith('url(#')||key==='href'&&value?.startsWith('#'))node.setAttribute(key,value.replace('#','#'+prefix));
      }
    }
    return svg;
  }
  function goalPaths() {
    const pt=(x,y,z)=>project(x,y,z).map(n=>+n.toFixed(2)).join(' ');
    // Share anchors between the steel and mesh. Only the fabric moves on impact.
    const h=29,far=pt(730,92),near=pt(730,188),top=pt(730,92,h),bottom=pt(730,188,h);
    const frame=`M${far}L${top}L${bottom}L${near}`;
    const rim=(x,z)=>`M${pt(730,92,z)}L${pt(x-15,92,z)}Q${pt(x,92,z)} ${pt(x,107,z)}L${pt(x,173,z)}Q${pt(x,188,z)} ${pt(x-15,188,z)}L${pt(730,188,z)}`;
    const roof=rim(764,h),base=rim(778,0);
    const wall=`M${pt(764,107,h)}L${pt(778,107)}L${pt(778,173)}Q${pt(778,188)} ${pt(763,188)}L${near}L${bottom}L${pt(749,188,h)}Q${pt(764,188,h)} ${pt(764,173,h)}Z`;
    return {base,roof,wall,frame,nearRail:`M${pt(763,188)}L${near}`,brace:`M${pt(749,188,h)}L${pt(763,188)}`};
  }
  function goalFrame() {
    const {base,roof,wall,frame,brace}=goalPaths();
    return `<path d="${base}Z" fill="#25558538"/>
      <g class="iw-net" style="transform-origin:695px 139px">
        <path class="iw-fabric" d="${wall}" fill="#aecfe3"/>
        ${hues.map((_,k)=>`<path class="iw-net-glint" d="${wall}" opacity="0" fill="url(#iw-glow${k})"/>`).join('')}
        <path d="${wall}" fill="url(#mesh)"/>
        <path d="${roof}Z" fill="#ffffffcd"/><path d="${roof}Z" fill="url(#mesh)"/>
      </g>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="${base}" stroke="#ad3945" stroke-width="3"/>
        <path d="${roof}${brace}" stroke="white" stroke-width="2.5"/>
        <path d="${frame}" stroke="#8e2839" stroke-width="7"/>
        <path class="iw-post" d="${frame}" stroke="#ee3547" stroke-width="5"/>
        <path class="iw-post-shine" d="${frame}" transform="translate(-1 -1)" stroke="#ff9492" stroke-width="1.5"/>
      </g>`;
  }
  // A stationary luminance mask clips only the flying puck and its wake.
  // The opaque net backing, beacons and players stay in their original order.
  let puckPlane;
  function netScreen(){
    const {nearRail,roof,wall,frame,brace}=goalPaths();
    const screen=`<g class="iw-threads" style="transform-origin:695px 139px">
        <path d="${wall} ${roof}Z" fill="#ccc"/>
        <path d="${wall} ${roof}Z" fill="url(#iw-thread-pattern)"/>
      </g>
      <g fill="none" stroke="black" stroke-linecap="round" stroke-linejoin="round">
        <path d="${nearRail}" stroke-width="3"/>
        <path d="${roof}${brace}" stroke-width="2.5"/>
        <path d="${frame}" stroke-width="7"/>
      </g>`;
    id('iw-screen').innerHTML=`<rect x="-100" y="-100" width="1000" height="480" fill="white"/>
      ${screen}<g transform="translate(800 0) scale(-1 1)">${screen}</g>`;
  }
  function init() {
    const ice = id('ice');
    if (fx?.parentNode === ice) return;
    ice.querySelector('defs').insertAdjacentHTML('beforeend', [
      signalDefs(),
      gradient('blue','234294 227bf2 47c5ff 1364df 102c86'),
      gradient('red','982347 f14437 ff9161 ea3331 9e173b'),
      gradient('ink','0b1731 334e76 152d52 091734'),
      gradient('snow','9cc3de ffffff e6faff 83a7cc'),
      gradient('skin','ce7144 ffb977 ffd69e e88950'),
      gradient('glass','12376a 38cbed b6ffff 247cb4 0f365a'),
      `<radialGradient id="iw-shadow"><stop stop-color="#144265" stop-opacity=".56"/><stop offset="1" stop-color="#174666" stop-opacity="0"/></radialGradient>`,
      `<pattern id="iw-boards" width="56" height="20" patternUnits="userSpaceOnUse"><rect width="56" height="20" fill="#d5ebff"/><path d="M0 0V20M3 0V20" stroke="#76a1c4"/><path d="M16 0L6 20H20L30 0" fill="white" opacity=".7"/>
        <g class="iw-club-print" display="none"><rect width="56" height="20" fill="#b61638"/><path d="M-8 20L4 0M6 20L18 0M20 20L32 0M34 20L46 0M48 20L60 0" stroke="#fff" stroke-width="4"/></g></pattern>`
    ].join(''));
    const disk=id('disk');
    if(disk){
      const threads=ice.querySelector('#mesh').cloneNode(true);
      threads.id='iw-thread-pattern';
      threads.querySelector('path').setAttribute('stroke','black');
      const mask=document.createElementNS(ice.namespaceURI,'mask');
      mask.id='iw-screen';
      ice.querySelector('defs').append(threads,mask);
      netScreen();
      puckPlane=group();
      disk.before(puckPlane);
      puckPlane.append(disk);
    }
    if(id('figures')) rink(ice);
    net = group();
    net.innerHTML = goalFrame();
    id('layer').before(net);
    net.id='awayGoal';
    addBeacons(net);
    const home=net.cloneNode(true);
    home.id='homeGoal';
    home.setAttribute('transform','translate(800 0) scale(-1 1)');
    net.after(home);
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
  // Two opposing lenses per pedestal. The full hardware and its halo stay
  // inside the side gutter. Only the reflected light belongs to the ice.
  const hues=['#ff2446','#137aff'];
  function signalDefs(){
    return gradient('metal','253a55 91b4d0 f2fbff 627d99 213853')+
      gradient('dome','941734 ff354c a30e36 174bad 22acff 0d3265')+
      hues.map((color,k)=>`<radialGradient id="iw-glow${k}">
        <stop stop-color="white"/><stop offset=".3" stop-color="${color}"/>
        <stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`).join('');
  }
  function addBeacons(target){
    const signals=group();
    signals.setAttribute('class','iw-signals');
    signals.setAttribute('pointer-events','none');
    signals.innerHTML=[[875,90,.92],[886,168,.8]].map(([x,y,s])=>`
      <g transform="translate(${x} ${y}) scale(${s})">
        <ellipse cy="24" rx="15" ry="4" fill="#071326" opacity=".65"/>
        <g stroke="#13243b" stroke-width="1.5" fill="url(#iw-metal)">
          <path d="M-14 20Q0 16 14 20V24Q0 29-14 24Z"/>
          <path d="M-7 4H7L9 20Q0 24-9 20Z"/>
          <path d="M-13 2H13V7Q0 11-13 7Z" fill="#17283e" stroke="#7896b1"/>
          <path d="M-12 2V-9Q-12-20 0-20T12-9V2Q0 6-12 2" fill="url(#iw-dome)"/>
        </g>
        <path d="M0-19V4" stroke="#142545" stroke-width="1.5"/>
        <path d="M-6 13Q0 15 6 13" fill="none" stroke="#ffba66" stroke-width="2"/>
        <g class="iw-light" opacity="0">
          ${hues.map((color,k)=>`<g transform="translate(${k?5:-5} -7)">
            <ellipse rx="10" ry="18" fill="url(#iw-glow${k})"/>
            <rect x="-4.5" y="-8" width="9" height="17" rx="4.5" fill="${color}"/>
            <rect x="-2" y="-7" width="4" height="14" rx="2" fill="white"/>
            <path d="M-9 0H9M-5 14H5M-3 26H3M-6 30H5" stroke="${color}" stroke-width="2"/>
          </g>`).join('')}
        </g>
        <path d="M-8-10Q-8-16-2-17M6-15L8-12M-11 2Q0 5 11 2" stroke="white" stroke-width="1.6" fill="none"/>
      </g>`).join('');
    target.append(signals);
  }
  function reflection(home){
    // Scratches are stationary. A short specular highlight slides along them.
    return `<g class="iw-reflection" opacity="0" transform="${home?'translate(700 0) scale(-1 1)':'translate(100 0)'}">
      ${[96,178].map((y,i)=>`<g transform="translate(${i?762:742} ${y})">
        ${hues.map((color,k)=>`<g fill="url(#iw-glow${k})">
          <ellipse rx="51" ry="25"/><ellipse cx="-50" rx="100" ry="19"/>
          <ellipse cx="-32" cy="-5" rx="81" ry="6"/>
          <ellipse cx="-64" cy="6" rx="61" ry="4"/>
          <ellipse cx="-25" rx="41" ry="2" fill="white" opacity=".65"/>
        </g>`).join('')}
        <path d="${Array.from({length:21},(_,j)=>`M${-8-j*37%125} ${j*17%29-14}l${4+j*7%18} -1`).join('')}" stroke="white" opacity=".8"/>
      </g>`).join('')}
    </g>`;
  }
  const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
  // The two-goal workshop scrubs its own clock, including backwards.
  function signalAt(target,ms){
    const home=target.id==='homeGoal';
    if(home&&ms>=0&&ms<1250)protectPuck();
    const reflection=id('dots').querySelectorAll('.iw-reflection')[home?1:0];
    const still=reduced();
    const t=still?(ms>=0&&ms<850?650:0):ms;
    const power=smooth((t-100)/160)*smooth((1550-t)/300);
    const bounce=.68*smooth((t-150)/110)*smooth((1250-t)/400);
    const phase=Math.PI*smooth((t-180)/680);
    const lag=Math.PI*smooth((t-240)/680);
    reflection.setAttribute('opacity',bounce);
    target.querySelectorAll('.iw-light').forEach((lamp,i)=>{
      lamp.setAttribute('opacity',power);
      if(!power&&!bounce)return;
      const patch=reflection.children[i];
      for(let k=0;k<2;k++){
        const sign=i===k?1:-1;
        const lens=lamp.children[k],lobe=patch.children[k];
        lens.setAttribute('opacity',.58+sign*.42*Math.cos(phase));
        lens.querySelector('rect[fill="white"]').setAttribute('x',-2+sign*2.5*Math.sin(phase));
        lobe.setAttribute('opacity',.58+sign*.42*Math.cos(lag));
        lobe.setAttribute('transform',`rotate(${sign*4*Math.sin(lag)}) scale(${.8+sign*.2*Math.cos(lag)} 1)`);
      }
    });
    target.querySelectorAll('.iw-net-glint').forEach((glint,k)=>{
      glint.setAttribute('opacity',.52*bounce*(.5+(k?-.5:.5)*Math.cos(lag)));
    });
  }
  let signalFrame,signalTimer;
  function stopSignal(){
    cancelAnimationFrame(signalFrame);clearTimeout(signalTimer);
    if(net?.querySelector('.iw-light'))signalAt(net,-1);
  }
  function protectPuck(){
    const puck=new DOMMatrix(id('disk').style.transform);
    const zone=id('iw-quiet-zone');
    zone.setAttribute('cx',puck.m41);zone.setAttribute('cy',puck.m42);
  }
  function celebrateGoal(){
    protectPuck();
    stopSignal();
    if(reduced()){
      signalAt(net,0);
      signalTimer=setTimeout(stopSignal,850);
      return;
    }
    const start=performance.now(),duration=motionMs(1550);
    function draw(now){
      const progress=(now-start)/duration;
      signalAt(net,1550*progress);
      if(progress<1)signalFrame=requestAnimationFrame(draw);
    }
    signalFrame=requestAnimationFrame(draw);
  }
  const skins=new Map();
  // Only puck ownership changes. The two cages and their mask never remount.
  function singleRink(){
    signalAt(id('homeGoal'),-1);
    PuckEngine.reset();
  }
  function fullRink(){
    PuckEngine.reset();
    puckPlane.setAttribute('mask','url(#iw-screen)');
  }
  // Skins own only the artwork. Joint names, hierarchy and pivots belong to the rig.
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
      <path d="M-8 -23Q-3 -27 5 -25M-8 -21V-10" fill="none" stroke="#fff" stroke-width="1.1"/>
      <path d="M7 -21H9M7 -17H9M7 -8H10M7 -4H10" stroke="#2b5277" stroke-width="1.1"/>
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
        <path d="M9 -18L20 -12L29 -16V-11L20 -8L9 -13Z" fill="currentColor" stroke="none"/>
        <path fill="none" d="M9 -10V-19Q9 -22 13 -22H26" stroke="white" stroke-width="1.5"/>
        <path fill="none" d="M11 -5H26Q29 -5 29 -9V-18" stroke="#416486" stroke-width="1.5"/>
        <path d="M12 -21H25M12 -7H25" stroke="#486480" stroke-width=".8" stroke-dasharray="1 1.5"/></g>`,
      mitt:`<path d="M17 -9Q12 -18 17 -25Q21 -30 25 -25Q35 -37 45 -26Q54 -13 40 -5L26 -2Z" fill="#f4fbff"/>
        <path d="M20 -19Q23 -29 27 -21Q40 -29 44 -20Q47 -10 32 -7L24 -8Z" fill="#a8582d" stroke-width="1.7"/>
        <path d="M27 -18L37 -8M33 -22L42 -13M25 -12L36 -23M31 -9L42 -20" stroke="#ffd791" stroke-width="1.6"/>
        <path d="M18 -10L25 -5L21 0L13 -5Z" fill="currentColor" stroke-width="1.7"/>
        <path d="M17 -14L18 -22L22 -24M21 -9L27 -6M43 -11L46 -10M45 -15L48 -15" fill="none" stroke="#41678d" stroke-width="1"/>
        <path d="M27 -25L29 -28M34 -26L35 -30M41 -24L44 -26M44 -18L48 -19" stroke="#536c84" stroke-width="1.7"/>`
    };
  }
  // Local three-quarter portraits, facing right. The rig mirrors the whole head.
  // Keep the brow below the shell, the pupils inside the visor and the jaw above the number.
  const portraits={
    1:{skin:'#ffbe8e',hair:'#783529',glint:'#ce6940',iris:'#2267a0',
      cut:'M-14 4Q-20-8-11-13L-14-16Q-6-15-2-19L-1-16Q7-20 13-14L10-13L16-8Q9-7 6-11Q3-6-4-6L-2-10Q-5-7-8-7L-9 2Z',
      lock:'M-12-9Q-8-14-2-14L-5-11Q5-18 10-13Q5-14 0-10L1-12Z',
      brow:'M-3-2.5Q0-4 4-2M9-2Q12-3.6 14-3',mouth:'M2 9.5Q7 13 11 9'},
    2:{skin:'#ffd0a7',hair:'#da872e',glint:'#ffe399',iris:'#347a87',
      cut:'M-14 5Q-17 0-15-8L-12-7L-13-14L-7-12L-6-18L0-15L6-19L7-15L13-16L12-12L16-11L13-7L7-9L4-6L0-9L-7-6L-9 3Z',
      lock:'M-12-4L-11-10L-7-8L-4-14L0-12L4-15L3-11L10-13L6-10L0-11L-5-9L-8-10Z',
      brow:'M-3-3L1-3.6L4-2.5M9-2.3L13-3.6',mouth:'M2 9Q6 15 12 8.5',freckles:true},
    3:{skin:'#ac5f40',hair:'#302031',glint:'#774150',iris:'#78422c',
      cut:'M-14 6Q-19 4-16-2Q-20-6-15-10Q-16-16-9-15Q-7-21 0-17Q6-21 9-15Q16-16 15-10Q18-5 12-6Q9-5 7-8Q3-4 0-8Q-4-5-7-7L-8 1L-10 5Z',
      lock:'M-14-7Q-15-13-9-12Q-6-18-2-14Q3-17 6-13Q1-14 0-11Q-5-14-8-10Q-12-11-14-7Z',
      brow:'M-3-2Q0-4 4-2.2M9-2.1Q12-4 14-2.6',grin:true},
    4:{skin:'#e99c68',hair:'#201f32',glint:'#475170',iris:'#7b432a',
      cut:'M-14 3Q-18-7-11-13Q-7-17 1-16L9-18L7-15L14-15L12-12L16-10Q9-5 3-8L6-10Q0-6-8-7L-9 2Z',
      lock:'M-13-7Q-10-15 1-14L-1-12L9-14Q5-11-7-10ZM-14-4L-8-6L-10-4Z',
      brow:'M-3-3L4-2M9-2L14-3.4',mouth:'M3 10Q7 11 11 9.4',square:true},
    9:{skin:'#ffc298',hair:'#9e4024',glint:'#f39542',iris:'#22776f',
      cut:'M-15 9Q-13 6-16 2Q-19-4-14-11Q-9-19 2-16Q10-19 15-12L13-12L16-7Q10-6 7-11Q4-6-3-5L0-9Q-4-6-8-5L-8 6Q-9 10-13 11L-12 8Z',
      lock:'M-14-5Q-11-15-2-13Q4-17 10-13Q6-14 3-11L4-13Q-5-8-9-10ZM-14 0L-11 6L-13 5Z',
      brow:'M-3-2Q0-4.6 4-2.8M9-2.3L14-3',mouth:'M2 10Q8 12 12 8.5',freckles:true},
    keeper:{skin:'#d88a61',hair:'#482836',glint:'#905242',iris:'#375471',
      cut:'M-14 5Q-18-4-14-11L-11-10L-11-14Q-1-20 9-15L14-14L15-8L9-7L6-9L3-7L-6-8L-9 3Z',
      lock:'M-12-7L-9-12Q0-16 8-13L2-12L4-11L-6-11Z',
      brow:'M-3-2.8L0-3.4L4-2M9-2L13-3.4',mouth:'M3 10Q7 10.6 11 9.6',square:true}
  };
  // Numbers belong to the team, not the side of the ice. Opponents mix
  // different cuts and palettes so a mirrored rival isn't a Loko twin.
  const visitors=[
    {...portraits[4],hair:'#7e4932',glint:'#b97147',skin:'#f6b17f'},
    {...portraits[1],hair:'#332335',glint:'#785254',skin:'#bb785b',iris:'#59352f'},
    {...portraits[2],hair:'#aa5535',glint:'#f1873e',skin:'#f5b488'},
    {...portraits[3],hair:'#563224',glint:'#a4653b',skin:'#cf8254'},
    {...portraits[9],hair:'#513638',glint:'#936552',skin:'#edaa82'}
  ];
  function portraitFor(kind,home,label){
    if(kind==='keeper')return home?portraits.keeper:visitors[1];
    const n=Number(label);
    return home ? portraits[n]||portraits[1] : visitors[n%visitors.length]||visitors[0];
  }
  function portrait(p){
    const eye=(x,width)=>`<g transform="translate(${x} 1) scale(${width} ${p.square ? .81 : p.grin ? .9 : 1})">
      <path fill="#fff9ec" d="M-4 .2Q-3.6-3.6 1-2.9Q4-2.4 4 .3Q4 3.3 .2 3.3Q-3.7 3.3-4 .2"/>
      <ellipse cx=".9" cy=".3" rx="2.7" ry="3" fill="${p.iris}"/>
      <ellipse cx="1.3" cy=".1" rx="1.8" ry="2.35" fill="#101c34"/>
      <circle cx=".55" cy="-1" r=".84" fill="white"/>
      <path d="M-4 .1Q-3.6-3.4 1-2.9Q3.4-2.6 4-.5" fill="none" stroke="#261d30" stroke-width=".85"/></g>`;
    const jaw=p.square?'M-13-4Q-10-17 6-13L15-8L16 4L13 12L8 15H1L-9 10L-13 4Z':
      'M-13-4Q-10-17 6-13L15-8L16 3Q16 13 7 15Q-6 16-13 4Z';
    return `<g stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">
      <path d="${jaw}" fill="${p.skin}"/>
      <path d="M-12-4L-3-7L-8 3Q-3 13 10 13Q4 16-3 13L-12 6Z" fill="#732134" opacity=".29" stroke="none"/>
      <path d="${p.cut}" fill="${p.hair}"/>
      <path d="${p.lock}" fill="${p.glint}" stroke="none"/>
      <path d="M-8 1C-14-4-16 7-8 7" fill="${p.skin}" stroke-width="1.45"/>
      <g stroke="none">
        <path d="M-12 3Q-10 1-9 4L-11 5Z" fill="#9d433c"/>
        <path d="M-6 5Q-4 3 0 5L1 7L-5 7Z" fill="#e34d3e" opacity=".46"/>
        ${p.freckles?'<path d="M-4 5h.2M-2 6.6h.2M0 5.4h.2M13.5 6.6h.2" stroke="#994228" stroke-width="1.25"/>':''}
        ${eye(.9,1)}${eye(11.6,.82)}
        <path d="${p.brow}" fill="none" stroke="#392433" stroke-width="${p.square?2:1.55}"/>
        <path d="M7 2L9 6Q8 7.6 5 6Z" fill="#882736" opacity=".46"/>
        <path d="M6 5L7 4.6" stroke="#ffe0b0" stroke-width="1.15"/>
        ${p.grin?'<path d="M2 9Q6 10 11 9Q7 14 2 9Z" fill="white" stroke="#452033" stroke-width="1"/>':
          `<path d="${p.mouth}" fill="none" stroke="#482338" stroke-width="1.6"/>`}
      </g></g>`;
  }
  function skaterKit(kind){
    const blue=kind==='blue', jersey=blue?'url(#iw-blue)':'url(#iw-red)';
    const trim=blue?'#103687':'#951938', light=blue?'#8eeaff':'#ffbf93';
    const shirt=`<path d="M-16 -18L-15 -26L-23 -23L-29 -34Q-26 -46 -13 -48H12Q25 -47 29 -34L23 -24L15 -27L17 -19Q1 -14 -16 -18Z" fill="${jersey}"/>
      <g stroke="none"><path d="M-27 -36Q-23 -46 -11 -47L-6 -42L-16 -37ZM27 -36Q23 -46 11 -47L7 -42L17 -37Z" fill="${trim}"/>
      <path d="M-17 -37L-10 -27L-14 -19L-15 -32L-23 -25ZM17 -37L10 -27L15 -20L14 -32L23 -26Z" fill="#082756" opacity=".45"/>
      <path d="M-27 -34L-18 -38L-16 -35L-25 -31ZM27 -34L18 -38L16 -35L25 -31ZM-15 -23Q0 -20 15 -24L15 -21Q1 -17 -15 -20Z" fill="url(#iw-snow)"/></g>
      <path d="M-21 -41L-16 -44M-12 -29L-15 -37L-8 -43M13 -30L16 -37L9 -43M-24 -29L-17 -32M24 -29L17 -32" fill="none" stroke="${light}" stroke-width="1.3"/>
      <path d="M-9 -46L0 -38L10 -46" fill="url(#iw-ink)" stroke="#edfaff" stroke-width="2"/>`;
    const helmet=`<path d="M-10 2L-4 13L3 16H8" fill="none" stroke-width="3.5"/>
      <path d="M-3 13L1 15" stroke="#98b5cc" stroke-width="1.6"/>
      <path data-glass="" d="M-8 -6L18 -7L17 4Q13 8 -1 6L-7 3Z" fill="url(#iw-glass)" fill-opacity=".19" stroke="#254d71" stroke-width="1.3"/>
      <path d="M-2 -4L-5 1M7 -4L5 1M16 -3L15 0M1 5.5Q9 7 15 5" stroke="white" opacity=".82" fill="none" stroke-width="1.2"/>
      <path d="M-18 0Q-20 -20 0 -21Q16 -21 18 -10L21 -6L-6 -5L-7 6Q-12 9 -17 5Z" fill="${jersey}"/>
      <path d="M-17 -5L-9 -9L-6 -6L-8 5L-15 5ZM-3 -8L16 -10L19 -7L-6 -6Z" fill="${trim}" stroke="none"/>
      <path d="M-15 -10Q-10 -19 3 -18L-6 -15L-10 -10Z" fill="white" stroke="none"/>
      <path d="M-6 -10L-3 -13M1 -11L4 -14M9 -12L11 -14" stroke-width="2.2"/>
      <path d="M-15 -6L-11 -8M-5 -16Q7 -21 14 -13" fill="none" stroke="${light}" stroke-width="1.4"/>
      <circle cx="-12" cy="0" r="3.5" fill="url(#iw-snow)" stroke-width="1.5"/><circle cx="-12" cy="0" r="1.7" fill="#173258" stroke="none"/>`;
    const glove=`<g transform="translate(-20 -27) rotate(30)">
      <path d="M-6 -2L-5 -8H6L7 -1Z" fill="${jersey}"/><path d="M-4 -5H5" stroke="white" stroke-width="1.8"/>
      <path d="M-7 0Q-7 -4 -2 -3L5 -2Q10 -1 6 5L3 7H-4Q-8 6 -7 0Z" fill="url(#iw-ink)"/>
      <path d="M-4 0L-5 4M0 0L-1 5M4 1L3 4" stroke="#749ac4" stroke-width="2"/>
      <path d="M-7 0Q-6 -5 0 -3L2 -1L0 1Z" fill="${jersey}" stroke-width="1.5"/></g>`;
    // Leave a diagonal channel between the thumb and curled fingers for the shaft.
    const hand=`<g transform="translate(16 -9) rotate(31)" stroke-width="1.8">
      <path d="M-7 -4L-5 -9H5L6 -3Z" fill="${jersey}"/><path d="M-4 -6H4" stroke="white" stroke-width="1.5"/>
      <path d="M-7 -1Q-8 -5 -4 -5H4Q7 -5 6 -1H1L-2 -2Z" fill="url(#iw-ink)"/>
      <path d="M-7 2.6L5 2.6Q6 7 0 7H-4Q-7 7 -7 2Z" fill="url(#iw-ink)"/>
      <path d="M-4 3V5M0 3V5M3 3V4M-4 -3H0" stroke="#8aaccc"/></g>`;
    const legs=`<path d="M-16 -26L13 -27L20 -16L6 -12L0 -18L-7 -13L-22 -17Z" fill="url(#iw-ink)"/>
      <path d="M-16 -23L-20 -17L-16 -16L-11 -22ZM13 -23L18 -16L14 -15L9 -21Z" fill="currentColor" stroke="none"/>
      <path d="M-12 -21L-15 -16M11 -20L14 -15" stroke="#ecfaff" stroke-width="1.6"/>`;
    const skate=(x,y)=>`<g transform="translate(${x} ${y})">
      <path d="M-5 -4V1H8V-4M-7 2H9Q13 2 14 -1" stroke-width="3.3" fill="none"/>
      <path d="M-5 -3V1H8V-3M-7 2H9Q13 2 14 -1" stroke="#d6faff" stroke-width="1.6" fill="none"/>
      <path d="M-8 -21Q-2 -26 7 -21L5 -10L-6 -9Z" fill="url(#iw-snow)"/>
      <path d="M-7 -17Q0 -15 6 -17" stroke="currentColor" stroke-width="4" fill="none"/>
      <path d="M-6 -13Q0 -11 5 -13" fill="none" stroke-width="1.2"/>
      <path d="M-7 -11L4 -10L6 -7Q14 -6 13 -2H-7Z" fill="url(#iw-ink)"/>
      <path d="M-5 -8L-3 -5H0M8 -5L10 -4" fill="none" stroke="#7495b4" stroke-width="1.6"/>
      <path d="M0 -8L4 -9M2 -5L6 -6" stroke="white" stroke-width="1.5"/></g>`;
    const foot=skate(-17,-1), lead=skate(12,2);
    return {shirt,helmet,glove,hand,legs,foot,lead};
  }

  function rinkStick(index) {
    // Along the shaft, x=0 is the butt and x=52.48 is the heel.
    const [base, trim, pattern] = [
      // Красная молния
      ['#fa163f','#fff284',`<path d="M11-3.5H23L21-.7L33-3.4L30-.3L45-2L25 3.5L27 .6L15 3.5L18 .3Z"/><path fill="#fffde4" d="M18 1L30-2L28-.4Z"/>`],
      // Синий лёд
      ['#086aff','#6bffff',`<path d="M11 3.5L19-3.5L27 3.5ZM21-3.5L30 2.6L38-3.5ZM31 3.5L39-2.7L45 3.5Z"/><path fill="white" d="M11 3.5L19-.8L27 3.5ZM21-3.5L30-.4L38-3.5Z"/>`],
      // Кислота
      ['#baff00','#182239',`<path d="M13 3.5L17-3.5H22L18 3.5ZM23 3.5L27-3.5H34L30 0L34 3.5ZM35 3.5L39-3.5H42L38 3.5Z"/>`],
      // Карбон
      ['#282d41','#99b0c4',`<path fill="none" stroke="#a2b6c9" stroke-linecap="butt" stroke-width="3.5" stroke-dasharray="2.7 1.8" d="M14 3L18-3M23 3L27-3M32 3L36-3M41 3L45-3"/><path d="M11-3.5H45V-2H11Z"/>`],
      // Тигр
      ['#ff8217','#1a1421',`<path d="M12 3.5L16-2.6L18 3.5ZM18-3.5L24 2.8L22-3.5ZM25 3.5L29-3L31 3.5ZM31-3.5L37 2.7L35-3.5ZM38 3.5L43-2.7L44 3.5Z"/>`],
      // Полярная
      ['#e5faff','#48bcf7',`<path d="M13 3.5L17-3.5H22L18 3.5ZM35 3.5L39-3.5H42L38 3.5Z"/><path fill="#254584" d="M20 0L28-3.5L36 0L28 3.5Z"/><path d="M24 0L28-1.6L32 0L28 1.6Z"/>`],
      // Огненная
      ['#af1331','#ffab12',`<path d="M46 3.5H23L31 1.4L12-.4L27-2L22-3.5H46Z"/><path fill="#fff492" d="M45 2.6L24-.6L45-2Z"/>`],
      // Электро
      ['#5423cf','#1cffee',`<path stroke="#64fffc" fill="none" stroke-width="1.8" d="M11 2H20L24-2H32L36 2H45"/><circle cx="22" r="2.4"/><circle cx="34" r="2.4"/>`],
      // Северное сияние
      ['#09395d','#49ffb0',`<path d="M11 3.5Q14-3.5 27-1.5T45-3.5L42 1Q37 3.5 27 1.8T11 3.5"/><path fill="#ee64ff" d="M11-3.5Q18 1.7 30-1.8L37-3.5Z"/>`],
      // Золотая
      ['#ed9c18','#fff69a',`<path d="M12 3.5V-3.5L20 3.5ZM22 3.5L14-3.5H19L27 3.5ZM37 3.5L29-3.5H39L45 3.5Z"/><path fill="#9a4315" d="M23 0L28-2.8L33 0L28 2.8Z"/>`]
    ][index] || [];
    if (!base) return {shaft:'',blade:''};

    const shaft = `<g transform="translate(-26 -32) rotate(30.964)">
      <rect x="-2" y="-4.7" width="56.5" height="9.4" rx="2" fill="${base}"/>
      <g stroke="none">
        <g fill="${trim}">${pattern}</g>
        <path fill="#0c1c36" d="M9-3.5H11V3.5H9ZM45-3.5H47V3.5H45Z"/>
        <path fill="#c3d7ea" d="M9-3.5H10V3.5H9ZM46-3.5H47V3.5H46Z"/>
        <path fill="#090d27" opacity=".38" d="M6 2H53V3.5H6Z"/>
        <path fill="white" opacity=".52" d="M6-3.5H53L51-2.5H6Z"/>
        <rect x="-1.8" y="-4.3" width="10.8" height="8.6" rx="1" fill="#fff6e2"/>
        <path fill="none" stroke="#74839c" stroke-width="1.1" opacity=".72" d="M0-3.8L1.7 3.8M3.4-3.8L5.1 3.8M6.8-3.8L8.5 3.8"/>
      </g></g>`;

    const blade = `<g>
      <path fill="${base}" d="M19.5-10.2L30-3.9Q32.4-2.5 35-3L46-5.7Q50-6.5 51-2.7L51.4.3Q51.8 3.2 48 4.1L35 7Q30.5 8 26.5 5.4L14.7-2.2Z"/>
      <g stroke="none">
        <path fill="${base}" d="M17.2-10.15L22.4-7.03L18.8-1.03L13.6-4.15Z"/>
        <path fill="${trim}" d="${index===9 ? 'M26-3L32 1.6L34-1.6L38 1L41-3L42 3L30 5Z' : 'M23-4Q30 0 33-.6L41-2.6L39 1L30 3ZM32 4.6L41 1.4L40 3Z'}"/>
        <path fill="#090d27" opacity=".4" d="M16.3-2.5L17.2-4L28 3Q31 5.3 35 4.3L48 1.4V2.9L35 5.8Q30.7 6.8 27 4.3Z"/>
        <path fill="white" opacity=".6" d="M20-8.5L30-2.6Q32-1.3 35-1.8L44-4V-3L35-.7Q32 0 29-2Z"/>
        <path fill="#fff6e2" d="M41-3.3L46.3-4.6Q49.1-5.1 49.8-2.4L50.2.4Q50.5 2.3 47.7 3L43 4Z"/>
        <path stroke="#74839c" opacity=".72" stroke-width="1.1" d="M42.9-3.2L44.9 3.1M45.5-3.9L47.5 2.6M48-4L49.6 1.5"/>
      </g></g>`;
    return {shaft,blade};
  }

  // Replace only the artwork; the joints keep their pivots and animation tracks.
  function fitUniform(g,shirt,boot,gloves,helmet){
    if(!g.classList.contains('iw-skater'))return;
    if(helmet)g.querySelector('.iw-helmet').innerHTML=helmet;
    if(gloves){
      g.querySelector('.iw-glove > g').innerHTML=gloves.field;
      g.querySelector('.iw-grip > g').innerHTML=gloves.grip;
    }
    if(shirt)g.querySelector('.iw-jersey').innerHTML=shirt;
    if(boot){
      for(const joint of ['foot','lead'])g.querySelector('.iw-'+joint+' > g').innerHTML=boot;
    }
  }
  // Keep the animated joints in place, including a blade mid-swing or mid-break.
  function fitStick(g,index){
    const shaft=g.querySelector('.iw-shaft'),blade=g.querySelector('.iw-blade');
    const model=rinkStick(index);
    for(const [part,markup] of [[shaft,model.shaft],[blade,model.blade]]){
      if(!part)continue;
      const custom=part.querySelector('.iw-custom');
      custom.innerHTML=markup;
      part.querySelector('.iw-standard').style.display=markup?'none':'';
    }
  }
  function artwork(kind,home,person) {
    const blue=!home, keeper=kind==='keeper';
    const jersey = blue?'url(#iw-blue)':'url(#iw-red)';
    const base={
      shirt: `<path d="M-10 -48Q-24 -48 -28 -33L-23 -23L-13 -25L-16 -19Q-2 -15 16 -20L15 -28L22 -23L29 -32Q24 -47 10 -48Z" fill="${jersey}"/>
      <path d="M-22 -38Q-19 -43 -13 -43L0 -37L13 -43Q20 -42 23 -37M-14 -23Q0 -20 14 -24M-25 -30L-18 -33M19 -33L25 -30" stroke="white" stroke-width="3.5" fill="none"/>
      <path d="M-16 -37L-12 -27L-14 -21M15 -37L13 -28" stroke="#09295f" opacity=".5" fill="none"/>
      `,
      face:portrait(person),
      helmet: `<path d="M-6 -5H18L17 4Q6 8 -4 4Z" fill="url(#iw-glass)"/><path d="M3 -2L0 2M10 -2L7 2" stroke="white" stroke-width="2"/>
      <path d="M-18 0Q-20 -20 0 -20Q16 -20 18 -9L21 -5L-6 -4L-7 7Q-18 8 -18 0Z" fill="${jersey}"/>
      <path d="M-14 -8Q-11 -16 1 -16" fill="none" stroke="white" stroke-width="3" opacity=".82"/><path d="M-5 -10H-1M4 -10H8"/>
      <circle cx="-12" cy="0" r="3" fill="#9abbda"/><path d="M-9 4L-3 14L6 16" fill="none" stroke-width="3"/>
      ${keeper?'<path d="M-5 -4L-2 10L5 16H14L19 5V-4ZM-4 2H18M-2 9H17M4 -4L7 15M12 -4V15" fill="none" stroke-width="2" stroke="#254562"/>':''}`,
      stick: `<path d="M-14 -31L-20 -27M16 -26L16 -10" fill="none" stroke-width="12"/><path d="M-14 -31L-20 -27M16 -26L16 -10" fill="none" stroke="${jersey}" stroke-width="8"/><path d="M12 -18H20" stroke="white" stroke-width="3"/>
      `,
      shaft: `<path d="M-26 -32L19 -5" stroke-width="6" fill="none"/><path class="gear-stick" d="M-26 -33L19 -6" stroke="#ffc653" stroke-width="2.5"/>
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
    const kit={...base,...(keeper?goalieKit(base):skaterKit(home?'red':'blue'))};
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
  // Legacy kind controls facing, joints and movement; team controls paint only.
  function player(g,kind,label,home=kind!=='red') {
    const blue=kind==='blue',keeper=kind==='keeper',sign=blue?1:-1;
    const person=portraitFor(kind,home,label);
    const art=artwork(kind,home,person);
    g.innerHTML = `<g class="iw-stride"><ellipse cx="-3" cy="4" rx="44" ry="12" fill="url(#iw-shadow)"/>
      <g transform="scale(${sign} 1)" stroke="#102440" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" color="${home?'#f74235':'#1676ea'}">
      <g class="iw-spray" opacity="0" fill="white" stroke="none"><path d="M-14 2L-63 -5L-42 1L-72 5Z"/><circle cx="-40" cy="-8" r="2"/><circle cx="-53" cy="-11" r="3"/></g>
      <g class="iw-snap" opacity="0" style="transform-origin:20px -6px"><path d="M20 -23L23 -12L35 -17L27 -6L38 0L26 1L23 11L17 1L6 6L12 -5L3 -12L15 -11Z" fill="#ffda31" stroke="#ff7825"/></g>
      <g class="iw-body">
      <g class="iw-foot" style="transform-origin:-8px -21px">${art.foot}</g><g class="iw-lead" style="transform-origin:9px -21px">${art.lead}</g>
      <g class="iw-legs">${art.legs}</g><g class="iw-core" style="transform-origin:0px -18px">
      <g class="iw-jersey">${art.shirt}</g><text class="iw-number" transform="scale(${sign} 1)" y="-24" text-anchor="middle" font-size="17" font-weight="1000" font-family="Arial,sans-serif" fill="white" paint-order="stroke" stroke-width="3"></text>
      <g class="iw-head" transform="translate(6 -55)">
      ${art.face}<g class="iw-helmet" style="transform-origin:0px -7px">
      ${art.helmet}</g></g>
      </g>
      <g class="iw-stick" style="transform-origin:0px -18px">
      ${art.stick}
      <g class="iw-shaft"><g class="iw-standard">${art.shaft}</g><g class="iw-custom"></g></g>
      <g class="iw-blade" style="transform-origin:33px 0px"><g class="iw-standard">${art.blade}</g><g class="iw-custom"></g></g><circle cx="-20" cy="-27" r="4" fill="${person.skin}"/><g class="iw-glove" style="transform-origin:-20px -27px">${art.glove}</g><g class="iw-grip">${art.hand}</g></g>
      ${keeper?`<g class="iw-mitt" style="transform-origin:20px -23px">${art.mitt}</g>`:''}
      </g></g></g>`;
    if(keeper){
      const legs=g.querySelector('.iw-legs');
      if(legs.children.length===2){
        for(const [i,part] of [...legs.children].entries()){
          const pivot=group();pivot.setAttribute('class',i?'iw-right-pad':'iw-left-pad');
          pivot.style.transformOrigin=(i?13:-13)+'px -13px';
          part.replaceWith(pivot);pivot.append(part);
        }
      }
    }
    g.classList.toggle('iw-skater',!keeper);
    g.querySelector('.iw-number').textContent = label || '★';
  }

  // Animate inner joints only: arena.js owns translation of each outer group.
  function animate(node,frames,duration,delay=0) {
    if (!node?.animate || reduced()) return;
    const a = node.animate(frames,{duration:motionMs(duration),delay:motionMs(delay),easing:'linear'});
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
  // One coordinate system for the workshop and the short in-game strides.
  function skatePose({side,contact,lift,crouch,dip,sway,lean,rise,turn}) {
    const hips=sway*2+turn*3-4*crouch;
    const tilt=lean*(10-6*rise)+10*crouch+sway*3-turn*12;
    const move=(x,y,a=0)=>`translate(${x}px,${y}px) rotate(${a}deg)`;
    function knee(rear){
      const drives=rear===(side>0);
      const dx=drives?-contact*(rear?17:10):contact*side*3;
      const dy=drives?-lift*7-contact*(rear?4:6):-contact;
      const angle=drives?contact*(rear?26:18)+turn*13:contact*(side>0?-6:4)-turn*13;
      const bend=(rear?13:7)*crouch;
      return move(dx+(rear?-5:7)*crouch-hips,dy-dip,angle)+` skewX(${-bend}deg)`;
    }
    return {body:move(hips,dip),foot:knee(true),lead:knee(false),core:move(sway*2+turn*2,0,tilt),
      head:move(6,-55,-tilt*.72),stick:move(lean*3-sway*3+5*crouch,-dip*.48,-dip*.7-lean*3+sway*4-turn*9)};
  }
  function glide(g,ms,delay=0,side=1,progress=0){
    if(!g || reduced())return;
    if(g.querySelector('.iw-mitt'))return classicGlide(g,ms,delay,side);
    // Compress the 4.2 s rehearsal to one push, not a whole run per keystroke.
    const rise=Math.min(1,progress*2);
    const frames=[
      // time, contact, lift, load, sway, lean, brake
      [0,0,0,0,0,0,0],[.18,0,0,1,0,.65,0],[.38,.84,.1,.55,.84,1,0],
      [.51,1,.65,.25,1,1,0],[.69,.55,1,.3,.78,.72,0],[.84,0,.15,.15,.3,.32,.34],[1,0,0,0,0,0,0]
    ].map(([offset,contact,lift,load,sway,lean,turn])=>{
      load*=1-.79*rise;
      return {offset,...skatePose({side,contact,lift,crouch:.8*load,dip:10.2*load+4*turn,sway:sway*side,lean,rise,turn})};
    });
    for(const joint of ['body','core','foot','lead','head','stick']){
      const keys=frames.map(f=>({offset:f.offset,transform:f[joint]}));
      if(joint==='foot'||joint==='lead'){
        const origin=joint==='foot'?'-17px 1px':'12px 4px';
        for(const key of keys)key.transformOrigin=origin;
      }
      animate(g.querySelector('.iw-'+joint),keys,ms,delay);
    }
    animate(g.querySelector('.iw-spray'),{opacity:[0,0,.95,.38,0],transform:['translateX(0)','translateX(-24px)']},ms,delay);
    return frames;
  }
  function classicGlide(g,ms,delay=0,side=1) {
    turn(g,'foot',side===1?[0,34,6,0]:[0,5,23,0],ms,delay);
    turn(g,'lead',side===1?[0,-9,16,0]:[0,19,-8,0],ms,delay);
    turn(g,'core',[0,12,5,0],ms,delay);
    animate(g?.querySelector('.iw-spray'),{opacity:[0,1,.6,0],transform:['translateX(0)','translateX(-20px)']},ms,delay);
  }
  // The moving disk owns the wake; it can never outrun the puck or draw ahead of it.
  function wake(x,y,flight,power){
    window.SlapShot?.contact();
    const disk=id('disk');
    disk.querySelector('.iw-wake')?.remove();
    if(reduced()||!disk.animate)return;
    const from=new DOMMatrix(getComputedStyle(disk).transform);
    const [tx,ty]=project(x,y);
    const dx=tx-from.m41,dy=ty-from.m42,length=Math.hypot(dx,dy);
    if(length<30)return;
    const hot=power>=.9,root=group(),tail=group();
    root.setAttribute('class',hot?'iw-wake iw-fire':'iw-wake iw-water');
    root.setAttribute('pointer-events','none');
    root.setAttribute('transform',`rotate(${Math.atan2(dy,dx)*180/Math.PI}) scale(${Math.min(hot?1:.7,length/235)} 1)`);
    if(hot){
      const ink='#e53918',edge='#ffad11';
      tail.innerHTML=`<path fill="${ink}" opacity=".32" d="M-207 0L-27 -18L1 -6V7L-28 17Z"/>
        <path fill="${ink}" d="M-185 -5L-74 -6L-99 -12L-16 -10L2 0L-27 12L-165 7L-96 3Z"/>
        <path fill="${edge}" d="M-174 0L-54 -5L-76 -11L0 -6V6L-43 10L-125 5L-83 1Z"/>
        <path fill="white" d="M-143 0L-47 -3L-62 -7L-4 -4V4L-75 6L-52 2Z"/>
        <path fill="${ink}" d="M-177 -21L-42 -16L-70 -14ZM-124 22L-36 16L-62 16Z"/>
        <path fill="${edge}" d="M-208 12L-104 10L-116 14ZM-138 -26L-57 -21L-74 -20Z"/>`;
    }else{
      tail.innerHTML=`<path fill="#48bdee" opacity=".48" d="M0 -4 Q-56 -9 -151 -17 Q-98 -3 -53 0 Q-102 7 -161 15 Q-65 11 0 4Z"/>
        <path fill="white" opacity=".95" d="M-4 -4 Q-62 -11 -118 -11 Q-64 -7 -12 0 Q-62 8 -144 13 Q-40 11 -4 4Z"/>
        <path fill="#fff" opacity=".74" d="M-9 -2 Q-47 -4 -100 1 L-9 3Z"/>`;
    }
    root.append(tail);disk.prepend(root);
    const life=animate(tail,[{transform:'scaleX(0)',opacity:0},
      {offset:.22,transform:'scaleX(.61)',opacity:1},{offset:.49,transform:'scaleX(1)',opacity:1},
      {offset:.75,transform:'scaleX(.78)',opacity:.93},{transform:'scaleX(.04)',opacity:0}],flight+55);
    if(!life){root.remove();return}
    life.addEventListener('finish',()=>root.remove());
    for(let i=0;i<12;i++){
      const dot=document.createElementNS(root.namespaceURI,'ellipse');
      dot.setAttribute('rx',hot?6:2+i%4);dot.setAttribute('ry',1+i%3*.5);
      dot.setAttribute('fill',hot?(i%2?'#ffde36':'#ff6418'):(i%3?'white':'#50b9eb'));
      dot.setAttribute('opacity','0');tail.append(dot);
      const side=i%2?1:-1;
      animate(dot,{transform:['translate(-12px,0px)',`translate(-${82+i*9}px,${side*(11+i%5*4)}px)`],
        opacity:[0,1,.93,0]},flight*.54,i*flight*.04);
    }
  }
  // The live match samples these same keys without starting a WAAPI clock.
  function swingKeys(wind,power,shot) {
    const strength = (shot?1:.63)*(.72+.28*power);
    const times = [0,wind*.62,wind,wind+65,wind+235];
    const tracks = {};
    for (const [joint,angle] of [['stick',43],['core',12],['foot',-22]]) {
      const v = angle*strength;
      tracks[joint] = [0,v,0,-v*1.28,0];
    }
    return {times,tracks};
  }
  function swing(g,release,power,shot,{track,gripY=0}={}) {
    const delay = Math.max(0,release-180), wind = release-delay;
    const {times,tracks}=swingKeys(wind,power,shot),ms=times.at(-1);
    for (const [joint,angles] of Object.entries(tracks)) {
      const clip=animate(g?.querySelector('.iw-'+joint),angles.map((a,i)=>({
        transform:(joint==='stick'&&gripY?`translateY(${i===2?gripY:0}px) `:'')+`rotate(${a}deg)`,
        offset:times[i]/ms
      })),ms,delay);
      if(clip&&track)track.push(clip);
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
    if(g.dataset.facing==='left')RinkTurn.track(g,motionMs(1350));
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
  const point=(x,y)=>`translate(${x}px,${y}px)`;
  function position(node,local=false){
    const m=new DOMMatrix(getComputedStyle(node).transform);
    const [x,y]=local?[m.m41,m.m42]:unproject(m.m41,m.m42);
    return {x,y};
  }
  // Rotate about the grip (0,-18) and solve for the tip (47,-1) while the
  // knees and hips move. The same joint calculation serves every uniform.
  function gripTransform(grip,frames,u){
    if(!grip.tip)return point(grip.x,grip.y)+` rotate(${grip.angle}deg)`;
    const j=frames.findIndex(f=>f.offset>=u),a=frames[Math.max(0,j-1)],b=frames[j];
    const r=j?(u-a.offset)/(b.offset-a.offset):0;
    const ax=new DOMMatrix(a.body),bx=new DOMMatrix(b.body);
    const tx=grip.tip.x-ax.m41-(bx.m41-ax.m41)*r;
    const ty=grip.tip.y-ax.m42-(bx.m42-ax.m42)*r+18;
    const angle=Math.atan2(ty,tx)-Math.atan2(17,47);
    const dx=tx-47*Math.cos(angle)+17*Math.sin(angle);
    const dy=ty-47*Math.sin(angle)-17*Math.cos(angle);
    const w=grip.tip.blend;
    return point(dx*w+grip.x*(1-w),dy*w+grip.y*(1-w))+` rotate(${angle*w}rad)`;
  }
  // Only one carrier at a time. Interrupt this run, not the net, defender or rewards.
  let carry=null;
  function stopCarry(){
    if(!carry)return;
    for(const a of carry.running)a.cancel();
    carry.stick.style.transform='';
    carry=null;
  }
  function playTouches(g,parts,{ms,delay=0,progress=0,side=1,local=false,origin,preview=false}){
    const facing=local&&g.dataset.facing==='left'?-1:1;
    const actor=local?g.querySelector('.iw-stride'):g;
    const disk=id(local?'dribble':'disk'),stick=g.querySelector('.iw-stick');
    const strides=parts.reduce((n,p)=>n+p.steps,0),beat=ms/strides;
    const before=new Set(animations);
    const poses=Array.from({length:strides},(_,i)=>glide(g,beat,delay+i*beat,
      i%2?-side:side,preview?i/strides:progress));
    const carrier=[],puck=[],blade=[];
    let start=0;
    for(const part of parts){
      for(const {t,x,y,px,py,grip} of part.frames){
        if(start&&t===0)continue;
        const at=start+part.steps*t,offset=at/strides;
        const index=Math.min(strides-1,Math.floor(at));
        carrier.push({offset,transform:local?point(facing*x,y):projected(x,y)});
        puck.push({offset,transform:local?point(facing*(px-origin.x),py-origin.y):projected(px,py)});
        blade.push({offset,transform:gripTransform(grip,poses[index],at-index)});
      }
      start+=part.steps;
    }
    // CSS must not interpolate the destination a second time beneath WAAPI.
    actor.style.transitionProperty=disk.style.transitionProperty='none';
    for(const [node,keys] of [[actor,carrier],[disk,puck],[stick,blade]]){
      const a=animate(node,keys,ms,delay);
      if(a)a.effect.updateTiming({fill:'backwards'});
      node.style.transform=keys.at(-1).transform;
    }
    disk.getBoundingClientRect();
    actor.style.transitionProperty=disk.style.transitionProperty='';
    carry={stick,running:[...animations].filter(a=>!before.has(a))};
    if(facing<0)RinkTurn.track(g,motionMs(ms+delay));
    g.dataset.touch=parts.map(p=>p.kind).join(' ');
  }
  // Joint transforms only. The caller owns the roots, scale and playhead.
  function soloPose({skate,tip,keeper}){
    const pose=skatePose(skate);
    pose.stick=gripTransform({tip,x:0,y:0},[{offset:0,...pose}],0);
    return {...pose,kbody:keeper.body,kfoot:keeper.foot,klead:keeper.lead};
  }
  // Interruptible solo clip: invert the visible, monotone X rather than
  // enqueueing letters. All joints and roots share the same sampled clock.
  function soloTouch(g,rival,end,ms,side,shot=false,bank=false){
    if(reduced())return;
    const disk=id('disk'),from=position(g);
    let lo=0,hi=2;
    for(let i=0;i<17;i++){
      const mid=(lo+hi)/2;
      if(solo.route(mid).x<from.x)lo=mid;else hi=mid;
    }
    const pass=bank?solo.bankPath(lo,end):null;
    if(pass){
      const [x,y]=project(pass.hitX,268);
      saveBurst(x,y,.67,ms/2);
    }
    const nodes={actor:g,disk};
    for(const part of ['foot','lead','body','core','head','stick'])nodes[part]=g.querySelector('.iw-'+part);
    for(const part of ['foot','lead','body'])nodes['k'+part]=rival.querySelector('.iw-'+part);
    const tracks=Object.entries(nodes).map(([key,node])=>{
      let transform=getComputedStyle(node).transform;
      // WebKit can report none for the SVG head mount before the first CSS clip.
      // Capture the actual local pose, never interpolate from the skater's feet.
      if(key==='head'&&transform==='none'){
        const m=node.parentNode.getCTM().inverse().multiply(node.getCTM());
        transform=`matrix(${m.a},${m.b},${m.c},${m.d},${m.e},${m.f})`;
      }
      return {key,node,keys:[{offset:0,transform}]};
    });
    stopCarry();
    const beats=Math.max(1,Math.min(3,Math.round(Math.abs(solo.route(end).x-from.x)/110)));
    for(let i=ms?1:40;i<=40;i++){
      const t=i/40,bankFrame=pass?.sample(t);
      const p=bankFrame?.p??lo+(end-lo)*PuckMoves.long(t).stride;
      const sample=SoloSampler.sample(solo.variant,p,{t,beats,side,shot,bankFrame});
      const pose=soloPose(sample);
      pose.actor=projected(sample.x,sample.y);
      pose.disk=projected(sample.px,sample.py);
      for(const {key,keys} of tracks){
        if(t<.16&&!['actor','disk','stick'].includes(key))continue;
        keys.push({offset:t,transform:pose[key]});
      }
    }
    const running=[];
    for(const {node,keys} of tracks){
      node.style.transitionProperty='none';
      node.style.transform=keys.at(-1).transform;
      const a=ms&&animate(node,keys,ms);
      if(a)running.push(a);
    }
    disk.getBoundingClientRect();
    for(const {node} of tracks)node.style.transitionProperty='';
    carry={stick:nodes.stick,running};
  }
  // A busy compositor can still be showing the wind-up when the game timer
  // fires. Resolve only this shooter's carry and contact, not the follow-through.
  function syncSoloRelease(ms){
    if(!carry)return;
    for(const clip of carry.running){
      if(clip.playState==='running'||clip.playState==='paused')clip.finish();
    }
    for(const clip of carry.swing||[]){
      if(clip.playState==='running'||clip.playState==='paused')clip.currentTime=motionMs(ms);
    }
  }
  // The game clock owns release. Before this point even the mitt follows
  // identical keys for a goal and a block. Convert the ice target to the
  // mirrored keeper's local grip; no second offset for reduced motion.
  function releaseSolo(rival,flight,blocked){
    if(solo.variant&&carry){
      for(const a of carry.running)a.cancel();
      const stick=carry.stick;
      carry=null;
      id('disk').getBoundingClientRect();
      animate(stick,[{transform:stick.style.transform},
        {offset:.27,transform:'translate(1px,-4px) rotate(-24deg)'},{transform:'none'}],260);
    }
    const mitt=rival.querySelector('.iw-mitt');
    const [kx,ky]=project(solo.keeperX,solo.keeperY),[tx,ty]=project(...solo.block);
    const scale=depth(solo.keeperY);
    const pocket=point((kx-tx)/scale-31,(ty-ky)/scale+15);
    if(reduced()){
      mitt.style.transform=blocked?pocket:'';
      return;
    }
    const end=flight+950;
    const reach=blocked?pocket:point(7,-18)+' rotate(-58deg)';
    const catchClip=animate(mitt,[{transform:getComputedStyle(mitt).transform},
      {offset:flight*.62/end,transform:reach},
      {offset:(flight+220)/end,transform:blocked?pocket:point(6,-12)+' rotate(-40deg)'},
      {offset:(flight+540)/end,transform:point(0,5)}, {transform:'none'}],end);
    if(blocked&&catchClip){
      const impact=motionMs(flight);
      return ()=>{
        if(catchClip.currentTime!==null&&catchClip.currentTime<impact)catchClip.currentTime=impact;
      };
    }
  }
  function compareTouches(g,style){
    const parts=PuckMoves.compose(PuckMoves.sequence(style),position(g));
    const {px,py}=parts[0].frames[0];
    PuckEngine.place(px,py,{phase:'carry'});
    if(reduced())return;
    playTouches(g,parts,{ms:410*parts.reduce((n,p)=>n+p.steps,0),delay:300,preview:true});
  }
  function takeTouch(g,{kind,to,ms,side,progress,local=false,finish=false}){
    const from=position(local?g.querySelector('.iw-stride'):g,local);
    const puck=position(id(local?'dribble':'disk'),local);
    // A letter starts at the actual rest contact, including perspective and
    // the reversed grip. Use the destination matrix even during a recovery.
    let origin;
    if(local){
      const rest=new DOMMatrix(g.style.transform).inverse().multiply(new DOMMatrix(id('disk').style.transform));
      origin={x:Math.abs(rest.e),y:rest.f};
      if(g.dataset.facing==='left'){from.x*=-1;puck.x*=-1}
      puck.x+=origin.x;puck.y+=origin.y;
    }
    stopCarry();
    const reach=local?50:55;
    const lane=kind==='cross'&&!finish?side*10:0;
    const direction=Math.sign(lane-(puck.y-from.y-4))||side;
    // A single choice has no intermediate letter: dodge and centre the puck
    // within the same interval so that the next prompt never has to wait.
    if(kind==='cross'&&finish&&Math.abs(puck.y-from.y-4)<1&&to.x-from.x>20){
      const mid={x:(from.x+to.x)/2,y:(from.y+to.y)/2};
      const out=PuckMoves.clip({kind,from,to:mid,puck,reach,side,lane:side*10,nextSide:-side});
      const last=out.frames.at(-1);
      const back=PuckMoves.clip({kind,from:mid,to,puck:{x:last.px,y:last.py},reach,side:-side});
      playTouches(g,[out,back],{ms,side,progress,local,origin});
    }else{
      const part=PuckMoves.clip({kind,from,to,puck,reach,side:direction,lane,
        nextSide:kind==='cross'&&!finish?-direction:0});
      playTouches(g,[part],{ms,side,progress,local,origin});
    }
  }
  // Carry the visible puck position into the pass instead of pulling the
  // inner offset back to zero while the shooter winds up.
  function settleCarry(release,routed){
    const offset=id('dribble'),disk=id('disk');
    if(!offset.style.transform)return;
    const base=new DOMMatrix(getComputedStyle(disk).transform);
    const delta=new DOMMatrix(getComputedStyle(offset).transform);
    // Never start the return at the cancelled touch's invisible destination.
    // Attack moves the puck to the release point during the wind-up. In a
    // stationary pass, freeze the visible pose for clearStride's normal CSS glide.
    let gripY=0;
    const stride=release&&carry?.stick.closest('.iw-stride');
    if(stride){
      const from=getComputedStyle(stride).transform;
      stride.style.transitionProperty='none';
      if(routed){
        stride.style.transform='';
        animate(stride,{transform:[from,'none']},release);
      }else{
        // A cross under pressure can leave the stationary puck below the
        // stick. Retain its lateral reach at impact, not a second puck motion.
        if(delta.m42>0)gripY=Math.max(0,stride.getCTM().inverse().multiply(offset.getCTM()).f-4);
        stopCarry();
        stride.style.transform=from;
      }
    }
    disk.style.transitionProperty=offset.style.transitionProperty='none';
    disk.style.transform=point(base.m41+delta.m41*base.a,base.m42+delta.m42*base.d)+' scale('+base.a+')';
    offset.style.transform='';
    disk.getBoundingClientRect();
    if(stride)stride.style.transitionProperty='';
    offset.style.transitionProperty=disk.style.transitionProperty='';
    return gripY;
  }
  function clearStride(){
    stopCarry();
    for(const el of document.querySelectorAll('.iw-stride,#dribble'))el.style.transform='';
    window.RinkTurn?.settle();
  }
  function letter({mode,step,total,actors,order,fraction,count,fast=false,miss=false,pressure=false}){
    if(mode!==5)window.PuckEngine?.carry();
    if(reduced())return;
    const g=active(mode,step,total,actors);
    if(!g)return;
    const side=count%2?1:-1;
    if(mode===5){
      const dx=4+fraction*6,dy=(order[step]-1)*fraction*22+side*3;
      g.querySelector('.iw-stride').style.transform=point(dx,dy);
      glide(g,250,0,side,Math.max(0,fraction-fraction/count));
      turn(g,'mitt',[0,-36,-10,0],280);
      return;
    }
    if(mode===4){
      if(solo.variant)return soloTouch(g,actors.rival,solo.phase(step+fraction,total),fast?165:240,side);
      const [x,y]=soloPosition(step+fraction,total);
      actors.rival.style.transform=projected(solo.keeperX,solo.keeperY+(y-155)*.34);
      takeTouch(g,{kind:PuckMoves.choose({mode,step,total}),to:{x,y},ms:280,side,
        progress:(step+fraction-fraction/count)/total});
      return;
    }
    const pos=position(g);
    let distance=Infinity;
    for(const [name,other] of Object.entries(actors))if(name.startsWith('red-')){
      const rival=position(other);
      distance=Math.min(distance,Math.hypot(pos.x-rival.x,pos.y-rival.y));
    }
    const kind=PuckMoves.choose({mode,step,total,fast,pressure,distance,miss});
    takeTouch(g,{kind,to:{x:fraction*(step===total-1?16:28),y:side*4},local:true,
      ms:250,side,progress:Math.max(0,fraction-fraction/count)});
  }
  // Opposing keeper is mirrored. Keep his skates on the crease, drop the
  // torso between the pads, then reach for the corner just after release.
  function defendKeys(release,flight,high){
    const hit=release+flight, reach=release+flight*.72, end=hit+950;
    const times=[0,release*.65,release,reach,hit+220,hit+540,end];
    const tracks={},rest=[0,0,0];
    const pose=(name,values)=>{tracks[name]=values};
    pose('core',[rest,[3,5,6],[3,12,8],[6,12,16],[5,12,12],[1,9,-6],rest]);
    pose('stick',[rest,[0,1,-3],[1,2,-4],[4,1,-5],[3,1,-4],rest,rest]);
    if(high)pose('mitt',[rest,[1,4,8],[3,7,15],[3,7,15],[3,7,15],rest,rest]);
    else pose('mitt',[rest,[1,4,8],[3,7,15],[9,10,20],[7,9,15],[0,5,6],rest]);
    for(const side of [-1,1]){
      const pad=side<0?'left-pad':'right-pad';
      pose(pad,[rest,[2*side,1,-12*side],[5*side,5,-46*side],
        [8*side,6,-63*side],[8*side,6,-63*side],[5*side,4,-43*side],rest]);
    }
    return {times,tracks};
  }
  function defend(g,release,flight,high){
    if(!g||reduced())return;
    const {times,tracks}=defendKeys(release,flight,high),end=times.at(-1);
    const joint=name=>g.querySelector('.iw-'+name);
    for(const [name,values] of Object.entries(tracks)){
      animate(joint(name),values.map(([x,y,r],i)=>({offset:times[i]/end,
        transform:`translate(${x}px,${y}px) rotate(${r}deg)`})),end);
    }
    animate(joint('spray'),{opacity:[0,.92,0],transform:['translateX(0)','translateX(-12px)']},245,release*.74);
  }
  // V3: approach with the hips behind the stick. Translate independently
  // of glide's transforms so the receiver keeps skating through the catch.
  const receptionClips=new Set();
  function stopReception(){
    for(const clip of receptionClips)clip.cancel();
    receptionClips.clear();
  }
  function receive(g,dir,power,impact,tail){
    // Do not squeeze a second impulse into a one-touch or slap-shot setup.
    const firm=power>=.7;
    const giveTime=Math.min(184,tail);
    const frames=[];
    for(let ms=-160;ms<=184;ms+=4){
      const pre=Math.min(1,(ms+160)/160),post=Math.max(0,ms/184);
      const lag=ms<0?8*pre*pre*(3-2*pre)+(16*160/184)*pre*pre*(1-pre):8*(1-post)**2;
      const load=ms<0?Math.sin(Math.PI*pre)**2:0;
      const give=dir*(firm?10:4)*Math.sin(Math.PI*post)**2;
      const offset=(160+(ms<0?ms:post*giveTime))/(160+giveTime);
      frames.push({offset,lag,load,give});
    }
    function track(node,sample){
      const clip=animate(node,frames.map(f=>({offset:f.offset,...sample(f)})),160+giveTime,impact-160);
      if(clip){
        receptionClips.add(clip);
        const remove=()=>receptionClips.delete(clip);
        clip.addEventListener('finish',remove);clip.addEventListener('cancel',remove);
      }
    }
    const joint=name=>g.querySelector('.iw-'+name);
    track(joint('stride'),({lag})=>({translate:-lag+'px'}));
    track(joint('stick'),({lag,give,load})=>({translate:
      (lag+give-dir*(firm?6:3)*load)+'px '+(-load*(firm?9:4))+'px'}));
    if(firm)track(joint('core'),({lag,give,load})=>({
      translate:(lag*.4+give*.45)+'px '+Math.abs(give)*.35+'px',
      rotate:dir*(-5*load+Math.abs(give)*.7)+'deg'
    }));
    // The rubber is nested in the projected disk. Only the local give
    // moves it; leave the engine's flight, layer and rest point intact.
    // Both billboards scale with depth. The ratio for the (44,11) blade
    // anchor is constant because depth is linear in projected screen Y.
    const ratio=depth(140)/depth(contact(400,140,44,11,playerScale)[1]);
    track(id('dribble'),({give})=>({translate:give*ratio+'px'}));
  }
  function action({mode,step,total,order,power=.5,actors,reception,slap=false,blocked=false,carryOnly=false,routed=false,flight=Math.round(460-240*power)}) {
    stopReception();
    const shot=step===total,release=shot?155:95;
    const gripY=mode<4?settleCarry(carryOnly?0:release,routed):0;
    if(mode!==4||reduced())clearStride();
    stopReaction();
    team = actors;
    if (!step || reduced() || carryOnly) return;
    if(shot && mode!==5)defend(mode===4?actors.rival:actors.goalie,mode===4?420:155,flight,mode===4);
    if (mode===5) {
      // The active lane is already marked by the puck before draw().
      const y = el => new DOMMatrix(el.style.transform).m42;
      const shooters = Object.keys(actors).filter(k=>k.startsWith('shot')).map(k=>actors[k]);
      const distance = g => Math.abs(y(g)+4-y(id('disk')));
      swing(shooters.sort((a,b)=>distance(a)-distance(b))[0],95,power,true);
      turn(actors.keeper,'mitt',[0,-34,-18,0],flight+95);
      // Three marked lanes, one clock. Keep the existing mitt and puck flight.
      const key=['glove','butterfly','blocker'][order[(step-1)%order.length]];
      const hit=flight+95,end=hit+210;
      const keys=Array.from({length:13},(_,i)=>({
        offset:(i<=8?hit*i/8:hit+210*(i-8)/4)/end,
        pose:DefenseSkating.accent({key,hit:3.9},i<=8?.62*i/8:.62+.38*(i-8)/4,true)
      }));
      for(const part of ['core','left-pad','right-pad']){
        animate(actors.keeper.querySelector('.iw-'+part),keys.map(k=>({offset:k.offset,transform:k.pose[part]})),end);
      }
      return;
    }
    if (mode===4) {
      if(solo.variant){
        const bank=solo.bankDuration(step,total);
        return soloTouch(actors.solo,actors.rival,solo.phase(step,total),shot?375:bank||flight,step%2?1:-1,shot,bank);
      }
      const [x,y]=soloPosition(step,total);
      takeTouch(actors.solo,{kind:PuckMoves.choose({mode,step:step-1,total}),to:{x,y},
        ms:shot?240:flight,side:step%2?1:-1,progress:(step-1)/total,finish:true});
      if(shot){
        carry.swing=[];
        swing(actors.solo,420,power,true,{track:carry.swing});
      }
    } else {
      // Same receiver sequence as passes.js, indexed by number of answers.
      const order = window.passes.carriers[total];
      const at = t => actors['blue-'+order?.[t]];
      const sender = at(step-1);
      if(sender?.dataset.facing==='left')RinkTurn.track(sender,motionMs(release));
      if(shot&&slap&&sender&&window.SlapShot)SlapShot.start(sender,power,release,flight);
      else swing(sender,release,power,shot,{gripY});
      if (!shot) {
        for (const [key,g] of Object.entries(actors)) if (key.startsWith('blue-') && g!==sender&&!g.dataset.wrap) glide(g,Math.min(390,flight),95,step%2?1:-1);
        const receiver = at(step);
        if(!receiver||!sender||receiver.dataset.wrap)return;
        const tail=reception?.tail??184;
        if(!routed||reception?.tail>=120){
          const dx=reception?.dx??(position(receiver).x-position(sender).x);
          receive(receiver,Math.sign(dx)||1,power,release+flight,tail);
          return;
        }
        turn(receiver,'stick',[0,-17,0,10+power*12,0],280,95+flight-140);
        turn(receiver,'core',[0,-9,0],185,95+flight-20);
      }
    }

  }
  function saveBurst(x,y,scale=1,delay=0) {
    if (reduced()) return;
    const cloud = group(); fx.append(cloud);
    const ring = group();
    ring.innerHTML = '<circle r="25" stroke="white" stroke-width="4" fill="none"/><path d="M0 -55L8 -9L45 -30L14 0L56 17L8 12L0 50L-7 10L-47 25L-16 0L-48 -23L-7 -9Z" fill="#fff9aa"/>';
    cloud.append(ring);
    const origin = `translate(${x}px,${y}px)`;
    ring.style.opacity='0';
    animate(ring,{transform:[origin+` scale(${scale*.25})`,origin+` scale(${scale})`],opacity:[1,.9,0]},360*scale,delay);
    // A single lifetime for the whole burst, also cancelled by reset().
    const lifetime = animate(cloud,{opacity:[1,1]},380*scale,delay);
    if (lifetime) lifetime.addEventListener('finish',()=>cloud.remove());
    else cloud.remove();
  }
  function goal() {
    window.PuckEngine?.settle();
    window.SlapShot?.reset();
    celebrateGoal();
    for(const fabric of [net.querySelector('.iw-net'),id('iw-screen').querySelector('.iw-threads')]){
      animate(fabric,{transform:['scale(1)','scaleX(1.05)','scaleX(.97)','scaleX(1.02)','scale(1)']},530);
    }
    for (const [key,g] of Object.entries(team)) if (key==='solo'||key.startsWith('blue-')) {
      animate(g.querySelector('.iw-body'),{transform:['translateY(0)','translateY(-11px)','translateY(0)','translateY(-6px)','translateY(0)']},760);
      turn(g,'stick',[0,-83,-72,-80,0],950);
    }
  }
  function save() {
    window.PuckEngine?.settle();
    turn(team.keeper,'mitt',[0,24,-9,0],265);
    turn(team.keeper,'core',[0,-10,0],240);
    const puck=new DOMMatrix(id('disk').style.transform);
    saveBurst(puck.m41,puck.m42);
  }
  function reset() {
    stopReception();
    const mitt=team.rival?.querySelector('.iw-mitt');
    if(mitt)mitt.style.transform='';
    window.PuckEngine?.reset();
    window.SlapShot?.reset();
    puckPlane?.removeAttribute('mask');
    stopSignal();
    window.RinkTurn?.reset();
    id('disk')?.querySelector('.iw-wake')?.remove();
    id('disk')?.classList.remove('solo-carry');
    stopReaction();
    // The dribble group survives the actors. An outgoing CSS transition
    // must not drag the next mode's first puck away from its opening point.
    const offset=id('dribble');
    offset.style.transitionProperty='none';
    clearStride();
    offset.getBoundingClientRect();
    offset.style.transitionProperty='';
    animations.forEach(a=>a.cancel()); animations.clear();
    fx?.replaceChildren(); team = {};
  }
  if(typeof module!=='undefined')module.exports={depth,project,contact};
  if(typeof window!=='undefined')window.visuals = {rinkView,playerScale,depth,swingKeys,defendKeys,soloPose,soloTouch,syncSoloRelease,releaseSolo,project,unproject,contact,place,rink,rinkPreview,fullRink,singleRink,signalAt,compareTouches,setRate,motionMs,wake,setSkin,fitUniform,fitStick,checkRig,warn,glide,classicGlide,skatePose,init,reset,player,action,goal,save,letter,clearStride,fall};
})();
