// A visit to the stands is a local sketch, never a change to the club or match.
window.createHomeArena=function(host,onSection){
  const names={fans:'Трибуны',arena:'Табло и свет',rink:'Лёд',mascot:'Талисман'};
  const fresh=()=>({fans:-1,arena:-1,rink:new Set()});
  let look=fresh();
  const picture=document.createElement('div');
  picture.className='arenaDrawing';picture.setAttribute('aria-hidden','true');
  host.append(picture);
  for(const [id,name] of Object.entries(names)){
    const b=document.createElement('button');b.type='button';b.dataset.section=id;
    if(id==='mascot'){
      const bear=new Image();bear.alt='';bear.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(Collection.items.mascot[0].art);
      b.append(bear);
    }
    const sign=document.createElement('span');sign.textContent=name;b.append(sign);
    b.onclick=()=>onSection(id);host.append(b);
  }
  const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
  function seats(stage){
    const colors=['#e74847','#e9f5ff','#3ba7c3','#d62943','#f4ad45','#a21a3e'];
    return repeat(4,row=>repeat(28,col=>{
      const n=col*13+row*7;
      const occupied=stage===3||(stage>=1&&col<10)||(stage===0&&row===3&&col>=2&&col<7);
      const x=29+col*30+Math.floor(col/7)*11,y=90+row*24;
      const fan=`<path d="M-12 9Q-12-4 0-4T12 9Z" fill="${colors[n%6]}"/>
        <circle cy="-8" r="7" fill="${['#edb077','#ffdab4','#b47754'][n%3]}"/>
        <path d="M-8-9q8-16 16 0Z" fill="${colors[(n+1)%6]}"/><path d="M-8-9H8" stroke="white" stroke-width="2"/>
        ${stage>=2&&n%3===1?'<path d="M-13-17H13v5M-13-17v5" stroke="#ff3d54" stroke-width="5"/><path d="M-7-17H7" stroke="white" stroke-width="4"/>':''}`;
      return `<g transform="translate(${x} ${y})"><rect x="-13" y="-8" width="26" height="18" rx="5" fill="#244c70" stroke="#0e2039" stroke-width="2"/>${occupied?fan:''}</g>`;
    }));
  }
  function draw(balance){
    const {fans,arena,rink}=look;
    const crest='<path d="M-35-32H35V4Q30 28 0 42Q-30 28-35 4Z" fill="#d33147" stroke="white" stroke-width="4"/><path d="M-13-23H23L4-4H18L-14 26L-6 5H-22Z" fill="white"/>';
    const full=arena===3,lights=arena>=2;
    const rim=full?'#ffce70':'#72a4be';
    const line=rink.has(2)?'#e32f4f':'#e18896';
    const goal=side=>`<g transform="translate(${450+side*284} 282) scale(${-side} 1)">
      <ellipse rx="47" ry="18" fill="#8bd2e7"/><path d="M-24 12L-36-11L-21-29H9L18 14Z" fill="url(#haNet)" stroke="#678aa5" stroke-width="3"/>
      <path d="M-18 13L-21-26Q-21-30-16-30H8Q13-30 13-25L18 14" fill="none" stroke="${rink.has(1)?'#ee1c38':'#b54959'}" stroke-width="${rink.has(1)?6:4}"/>${rink.has(1)?'<path d="M-33-9L-21-30H11" fill="none" stroke="white" stroke-width="3"/><rect x="-32" y="-38" width="8" height="15" rx="3" fill="#fc3046"/>':''}</g>`;
    picture.innerHTML=`<svg viewBox="0 0 900 400" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="haSky" x2="0" y2="1"><stop stop-color="#071329"/><stop offset="1" stop-color="#377690"/></linearGradient>
        <linearGradient id="haIce" x2="0" y2="1"><stop stop-color="#a7dcea"/><stop offset=".42" stop-color="#ecfbff"/><stop offset="1" stop-color="#b7e1ef"/></linearGradient>
        <pattern id="haNet" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#b5d5df" stroke="white" stroke-width="1.5"/></pattern>
        <pattern id="haTruss" width="100" height="48" patternUnits="userSpaceOnUse"><path d="M0 0L50 46 100 0M0 46H100" fill="none" stroke="${rim}" stroke-width="4"/></pattern>
      </defs>
      <rect width="900" height="400" fill="url(#haSky)"/>
      ${arena>=0?'<rect width="900" height="48" fill="url(#haTruss)"/>':repeat(40,i=>`<circle cx="${(53*i)%900}" cy="${(i*i)%70}" r="1.5" fill="#b6daed"/>`)}
      <path d="M0 67H900V181H0Z" fill="#0b1a31"/>
      ${seats(fans)}
      ${repeat(2,i=>`<g transform="translate(${i?900:0} 0) scale(${i?-1:1} 1)">
        ${lights?'<path d="M70 35L190 230H430L150 35Z" fill="#fff9bc" opacity=".19"/>':''}
        <rect x="48" y="26" width="178" height="23" rx="6" fill="#0a1b34"/>
        ${repeat(8,k=>`<rect x="${55+21*k}" y="31" width="16" height="12" rx="3" fill="${lights?'#fffbbb':'#9dd1e8'}"/>`)}
        ${full?'<path d="M251 0H307V97L279 78 251 97Z" fill="#bf253c" stroke="#ffc751" stroke-width="3"/><path d="M258 31L271 40 279 21 288 40 300 31 295 55H263Z" fill="#ffd375"/>':''}</g>`)}
      <g transform="translate(450 64) scale(${arena>=1?1.16: .88})">
        <path d="M-74-72V-36M74-72V-36" stroke="#7796ad" stroke-width="8"/>
        <rect x="-100" y="-38" width="200" height="76" rx="9" fill="#071625" stroke="${rim}" stroke-width="5"/>
        <text fill="#ffda78" font-family="system-ui" font-weight="900" text-anchor="middle" y="13" font-size="${balance>99999?26:36}">★ ${balance}</text>
      </g>
      <g transform="translate(766 94)"><path d="M-53-66H53V46L0 76-53 46Z" fill="#981f38" stroke="${rim}" stroke-width="5"/><g data-club="loko">${crest}</g></g>
      <path d="M0 177H900V400H0Z" fill="#174363"/>
      <path d="M139 185H761Q810 185 831 220L895 340Q913 389 827 389H73Q-13 389 5 340L69 220Q90 185 139 185Z" fill="url(#haIce)" stroke="${rink.has(3)?'#62ffe8':'#e5f2fe'}" stroke-width="${rink.has(3)?15:9}"/>
      <path d="M76 204Q97 179 132 179H768Q803 179 824 204" fill="none" stroke="${rink.has(0)?'#bd233f':'#406d94'}" stroke-width="23"/>
      ${rink.has(0)?repeat(5,i=>`<text x="${150+i*150}" y="186" fill="white" font-size="18" text-anchor="middle" font-weight="900">ЛОКО</text>`):''}
      <path d="M316 191L271 384M584 191L629 384" stroke="#458dbf" stroke-width="6"/>
      <path d="M450 191V384M170 192L94 381M730 192L806 381" stroke="${line}" stroke-width="4"/>
      ${repeat(4,i=>`<g transform="translate(${i%2?669:231} ${i<2?235:343})"><ellipse rx="43" ry="19" fill="none" stroke="${line}" stroke-width="3"/><circle r="5" fill="${line}"/></g>`)}
      <ellipse cx="450" cy="278" rx="98" ry="46" fill="${rink.has(2)?'#255480':'#ceeaf3'}" stroke="#4795bf" stroke-width="4"/>
      <g transform="translate(450 276) scale(1.36 .94)"><g data-club="loko">${crest}</g></g>${goal(-1)}${goal(1)}
      ${rink.has(3)?'<path d="M9 339Q-4 384 78 384H822Q904 384 891 339" stroke="white" stroke-width="5" fill="none"/>':''}
    </svg>`;
  }
  function selected(kind,i){return kind==='rink'?look.rink.has(i):look[kind]===i}
  function toggle(kind,i,balance){
    if(kind==='rink'){
      if(selected(kind,i))look.rink.delete(i);else look.rink.add(i);
    }else look[kind]=selected(kind,i)?-1:i;
    draw(balance);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      picture.getAnimations().forEach(a=>a.cancel());
      picture.animate([{filter:'brightness(1.25)'},{filter:'none'}],{duration:230});
    }
  }
  return {selected,toggle,reset(balance){look=fresh();draw(balance)}};
};
