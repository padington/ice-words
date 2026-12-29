// A visit to the stands is a local sketch, never a change to the club or match.
window.createHomeArena=function(host,onSection){
  const names={fans:'Трибуны',arena:'Табло и свет',rink:'Лёд',mascot:'Талисман',lamps:'Маяки'};
  const fresh=()=>({fans:-1,arena:-1,lamps:-1,rink:new Set()});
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
      const occupied=stage===3||(stage>=1&&col<10)||(stage===0&&row===1&&col>=2&&col<7);
      const x=29+col*30+Math.floor(col/7)*11,y=90+row*24;
      const scarf=stage>=2&&n%4===1;
      const fan=`<g transform="translate(0 ${n%3-1}) rotate(${n%13-6})">
        <path d="M-12 10Q-12-5 0-5T12 10Z" fill="${colors[n%6]}" stroke="#101c34" stroke-width="1.5"/>
        <path d="M-8 6H8" stroke="${n%6===1?'#e9324c':'white'}" stroke-width="2"/>
        <circle cy="-8" r="8" fill="${['#edb077','#ffdab4','#b47754'][n%3]}" stroke="#111d37" stroke-width="1.4"/>
        <path d="M-8-10q8-16 16 0Z" fill="${n%3?'#df2646':'#1f5886'}"/><path d="M-8-10H8" stroke="white" stroke-width="2"/>
        <path d="M-3-8v1M3-8v1M-2-5q2 2 4 0" stroke="#321824" stroke-width="1.5"/>
        ${scarf?'<path d="M-7 2L-14-17H14L7 2" stroke="#e8c892" stroke-width="4"/><path d="M-17-15V-20H17V-15" stroke="#ee2041" stroke-width="6"/><path d="M-10-23V-17M10-23V-17M-5-20H5" stroke="white" stroke-width="3"/>':''}</g>`;
      return `<g transform="translate(${x} ${y})"><rect x="-13" y="-8" width="26" height="18" rx="5" fill="#244c70" stroke="#0e2039" stroke-width="2"/>${occupied?fan:''}</g>`;
    }));
  }
  // Static lighting studies from lamp-lab: same lenses, different throw and spread.
  const lamps=[
    {name:'Мягкий свет',reach:.44,angle:2,gain:.5},
    {name:'Перекличка',reach:.86,angle:5,gain:.72},
    {name:'Шоу',reach:1.52,angle:18,gain:.96}
  ];
  const lampCards=lamps.map(({name,reach,angle,gain})=>({name,art:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 96">
    <defs><linearGradient id="steel"><stop stop-color="#294364"/><stop offset=".4" stop-color="white"/><stop offset="1" stop-color="#32516d"/></linearGradient>
    ${['#ff2242','#10baff'].map((c,i)=>`<radialGradient id="glow${i}"><stop stop-color="white"/><stop offset=".32" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}</defs>
    ${[0,1].map(i=>`<g transform="translate(${i?115:45} 52)">
    <ellipse cy="28" rx="35" ry="11" fill="url(#glow${i})" opacity="${gain}"/>
    <path d="M-11 0H11L13 20H21V28H-21V20H-13Z" fill="url(#steel)" stroke="#122640" stroke-width="3"/>
    <path d="M-20 0V-19Q-20-40 0-40T20-19V0Z" fill="${i?'#1062cb':'#ce1230'}" stroke="#142547" stroke-width="3"/>
    <ellipse cy="-18" rx="${28*reach+8}" ry="30" fill="url(#glow${i})" opacity="${gain}"/>
    <path d="M-14-21Q-14-33-4-33" stroke="white" stroke-width="4" fill="none"/>
    <path d="M-23-1H23" stroke="#152c46" stroke-width="8"/>
    <ellipse cy="-18" rx="${30*reach}" ry="4" transform="rotate(${i?angle:-angle})" fill="white" opacity="${gain}"/></g>`).join('')}</svg>`}));
  let baseIce;
  function matchIce(crest){
    baseIce??=visuals.rinkPreview();
    const ice=baseIce.cloneNode(true);
    ice.setAttribute('x','0');ice.setAttribute('y','171');ice.setAttribute('width','900');ice.setAttribute('height','306');
    const {rink,lamps:index}=look;
    const dots=ice.querySelector('#ha-dots');
    if(rink.has(0))ice.querySelector('#ha-iw-boards').innerHTML='<rect width="56" height="20" fill="#bc193c"/><path d="M0 0V20" stroke="white"/><text x="28" y="14" text-anchor="middle" font-size="11" font-weight="900" fill="white">ЛОКО</text>';
    if(rink.has(1))for(const net of ice.querySelectorAll('.iw-net')){
      net.firstElementChild.setAttribute('fill','#637c9e');
      net.nextElementSibling.querySelector('[stroke="#ee3547"]').setAttribute('stroke','#ff152f');
      net.nextElementSibling.querySelector('[stroke="#8e2839"]').setAttribute('stroke-width','10');
    }
    if(rink.has(2))dots.querySelector('g').setAttribute('opacity','1');
    if(rink.has(3)){
      const edge=ice.querySelector('.iw-surface').lastElementChild;
      edge.setAttribute('stroke','#43efff');edge.setAttribute('stroke-width','13');
    }
    dots.insertAdjacentHTML('beforeend',`<g data-club="loko" transform="translate(400 139) scale(1 .77)">${crest}</g>`);
    if(index>=0){
      const {reach,angle,gain}=lamps[index];
      for(const lamp of ice.querySelectorAll('.iw-light'))lamp.setAttribute('opacity','1');
      for(const layer of ice.querySelectorAll('.iw-reflection')){
        layer.setAttribute('opacity',gain);
        [...layer.children].forEach((pair,i)=>{
          for(let k=0;k<2;k++){
            const beam=pair.children[k];
            beam.setAttribute('transform',`rotate(${k?angle:-angle}) scale(${reach} 1)`);
            beam.setAttribute('opacity',k===i?1:.28);
          }
        });
      }
    }
    return ice;
  }
  function draw(balance){
    const {fans,arena}=look;
    const badge=document.getElementById('plaza').shadowRoot.getElementById('locoBadge').cloneNode(true);
    badge.removeAttribute('id');
    const crest=badge.outerHTML;
    const full=arena===3,lights=arena>=2;
    const rim=full?'#ffce70':'#72a4be';
    picture.innerHTML=`<svg viewBox="0 0 900 480" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="haSky" x2="0" y2="1"><stop stop-color="#071329"/><stop offset="1" stop-color="#377690"/></linearGradient>
          <pattern id="haTruss" width="100" height="48" patternUnits="userSpaceOnUse"><path d="M0 0L50 46 100 0M0 46H100" fill="none" stroke="${rim}" stroke-width="4"/></pattern>
      </defs>
      <rect width="900" height="480" fill="url(#haSky)"/>
      ${arena>=0?'<rect width="900" height="48" fill="url(#haTruss)"/>':repeat(40,i=>`<circle cx="${(53*i)%900}" cy="${(i*i)%70}" r="1.5" fill="#b6daed"/>`)}
      <path d="M0 67H900V181H0Z" fill="#0b1a31"/>
      ${seats(fans)}
      ${repeat(2,i=>`<g transform="translate(${i?900:0} 0) scale(${i?-1:1} 1)">
        ${lights?'<path d="M70 35L190 230H430L150 35Z" fill="#fff9bc" opacity=".19"/>':''}
        <rect x="48" y="26" width="178" height="23" rx="6" fill="#0a1b34"/>
        ${repeat(8,k=>`<rect x="${55+21*k}" y="31" width="16" height="12" rx="3" fill="${lights?'#fffbbb':'#9dd1e8'}"/>`)}
        ${full&&!i?'<path d="M251 0H307V97L279 78 251 97Z" fill="#bf253c" stroke="#ffc751" stroke-width="3"/><path d="M258 31L271 40 279 21 288 40 300 31 295 55H263Z" fill="#ffd375"/>':''}</g>`)}
      <g transform="translate(450 64) scale(${arena>=1?1.16: .88})">
        <path d="M-74-72V-36M74-72V-36" stroke="#7796ad" stroke-width="8"/>
        <rect x="-100" y="-38" width="200" height="76" rx="9" fill="#071625" stroke="${rim}" stroke-width="5"/>
        <text fill="#ffda78" font-family="system-ui" font-weight="900" text-anchor="middle" y="13" font-size="${balance>99999?26:36}">★ ${balance}</text>
      </g>
      <g transform="translate(808 94)"><path d="M-53-66H53V46L0 76-53 46Z" fill="#981f38" stroke="${rim}" stroke-width="5"/><g data-club="loko">${crest}</g></g>
      <path d="M0 177H900V480H0Z" fill="#174363"/>
    </svg>`;
    picture.firstElementChild.append(matchIce(crest));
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
  return {lampCards,selected,toggle,reset(balance){look=fresh();draw(balance)}};
};
