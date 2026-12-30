// A visit to the stands is a local sketch, never a change to the club or match.
window.createHomeArena=function(host,onSection){
  const names={fans:'Трибуны',arena:'Табло и свет',rink:'Лёд',mascot:'Талисман',lamps:'Маяки'};
  const fresh=()=>({fans:-1,arena:-1,lamps:-1,rink:new Set()});
  let look=fresh(),placed=[];
  function decorations(){
    // Keep all six accessories clear of the scoreboard, mascot and crest.
    // The scarf hangs from the roof, separate from scarves held by the crowd.
    const anchors=[[[91,-13,130]],[[0,0,91]],[[268,117,64]],[],[[668,-4,79]],[[228,0,83],[552,2,61]]];
    const rail=placed.includes(3)?`<g data-terrace="3" transform="translate(0 155)">
      <path d="M0 0H307L294 22H0Z" fill="#bf1537" stroke="#ffcd72" stroke-width="2"/>
      <path d="M10 3H23L16 18H3ZM29 3H42L35 18H22ZM192 3H205L198 18H185ZM211 3H224L217 18H204Z" fill="#fff3d5"/>
      <text x="263" y="18" text-anchor="middle" fill="white" font-size="18" font-weight="900">ЛОКО</text></g>`:'';
    return rail+anchors.flatMap((points,i)=>placed.includes(i)?points.map(([x,y,width])=>
      `<image data-terrace="${i}" x="${x}" y="${y}" width="${width}" height="${width*.625}" href="data:image/svg+xml;charset=utf-8,${encodeURIComponent(Equipment.product('terrace',i).art)}"/>`):[]).join('');
  }
  const picture=document.createElement('div');
  picture.className='arenaDrawing';picture.setAttribute('aria-hidden','true');
  host.append(picture);
  for(const [id,name] of Object.entries(names)){
    const b=document.createElement('button');b.type='button';b.dataset.section=id;
    if(id==='mascot'){
      const bear=new Image();bear.alt='';
      b.append(bear);
    }
    const sign=document.createElement('span');sign.textContent=name;b.append(sign);
    b.onclick=()=>onSection(id);host.append(b);
  }
  const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
  // Static lighting studies from lamp-lab: same lenses, different throw and spread.
  const lamps=[
    {name:'Мягкий свет',reach:.44,angle:2,gain:.5},
    {name:'Перекличка',reach:.86,angle:5,gain:.72},
    {name:'Шоу',reach:1.52,angle:18,gain:.96}
  ];
  const lampCards=lamps.map(({name})=>({name}));
  const bear=host.querySelector('[data-section=mascot] img');
  function dress(worn,decor=[]){
    placed=decor;
    const art=worn?.includes(0)?Collection.mascot(worn):Equipment.product('mascot',0).art;
    bear.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(art);
  }
  let baseIce;
  function matchIce(crest){
    baseIce??=visuals.rinkPreview();
    const ice=baseIce.cloneNode(true);
    ice.setAttribute('x','0');ice.setAttribute('y','171');ice.setAttribute('width','900');ice.setAttribute('height','306');
    const {rink,lamps:index}=look;
    const dots=ice.querySelector('#ha-dots');
    if(rink.has(0))ice.querySelector('#ha-iw-boards').innerHTML='<rect width="56" height="20" fill="#bc193c"/><path d="M0 0V20" stroke="white"/><text x="28" y="14" text-anchor="middle" font-size="11" font-weight="900" fill="white">ЛОКО</text>';
    if(rink.has(1))for(const net of ice.querySelectorAll('.iw-net')){
      net.firstElementChild.setAttribute('fill','#668ca1');
      const steel=net.nextElementSibling;
      steel.firstElementChild.setAttribute('stroke-width','5');
      steel.lastElementChild.setAttribute('stroke','#ffe4cf');
      steel.lastElementChild.setAttribute('stroke-width','2.6');
      net.nextElementSibling.querySelector('[stroke="#ee3547"]').setAttribute('stroke','#ff152f');
      net.nextElementSibling.querySelector('[stroke="#8e2839"]').setAttribute('stroke-width','10');
    }
    if(rink.has(2)){
      dots.querySelector('g').setAttribute('opacity','1');
      dots.insertAdjacentHTML('beforeend','<ellipse cx="400" cy="139" rx="66" ry="51" fill="none" stroke="#21669d" stroke-width="2"/>');
    }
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
        <pattern id="haLed" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.4" fill="#193754"/></pattern>
        <radialGradient id="haHalo"><stop stop-color="#fffbe0"/><stop offset="1" stop-color="#fff3c2" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="900" height="480" fill="url(#haSky)"/>
      ${arena>=0?'<rect width="900" height="48" fill="url(#haTruss)"/>':repeat(40,i=>`<circle cx="${(53*i)%900}" cy="${(i*i)%70}" r="1.5" fill="#b6daed"/>`)}
      <path d="M0 67H900V181H0Z" fill="#0b1a31"/>
      <image data-stand="${fans+1}" y="44" width="900" height="136" preserveAspectRatio="none" href="${Supporters.panorama(fans+1,placed.includes(1))}"/>
      ${repeat(2,i=>`<g transform="translate(${i?900:0} 0) scale(${i?-1:1} 1)">
        ${lights?'<path d="M70 35L190 230H430L150 35Z" fill="#fff9bc" opacity=".19"/>':''}
        <g transform="rotate(${lights?-8:0} 137 37)">
        <rect x="48" y="24" width="178" height="27" rx="6" fill="#0a1b34" stroke="#6490af" stroke-width="3"/>
        ${lights?'<ellipse cx="137" cy="37" rx="122" ry="41" fill="url(#haHalo)" opacity=".65"/>':''}
        ${repeat(8,k=>`<rect x="${55+21*k}" y="31" width="16" height="12" rx="3" fill="${lights?'#fffbbb':'#9dd1e8'}"/>`)}
        </g>
        ${full&&!i&&!placed.includes(5)?'<path d="M251 0H307V97L279 78 251 97Z" fill="#bf253c" stroke="#ffc751" stroke-width="3"/><path d="M258 31L271 40 279 21 288 40 300 31 295 55H263Z" fill="#ffd375"/>':''}</g>`)}
      ${decorations()}
      <g transform="translate(450 64) scale(${arena>=1?1.04: .86})">
        <path d="M-74-72V-36M74-72V-36" stroke="#7796ad" stroke-width="8"/>
        ${arena>=1?`<path d="M-102-46L-130-23V29L-102 46H102L130 29V-23L102-46Z" fill="#285274" stroke="#06142c" stroke-width="6"/>
        <path d="M-129-17L-100-38M129-17L100-38M-129 20L-100 37M129 20L100 37" stroke="#f23756" stroke-width="5"/>
        <rect x="-102" y="-49" width="204" height="98" rx="9" fill="#091b30" stroke="#ffca66" stroke-width="4"/>
        <rect x="-98" y="-45" width="196" height="90" rx="7" fill="url(#haLed)"/>
        <path d="M-92-14H92" stroke="#70bfe2" stroke-width="2"/>
        <text y="-21" text-anchor="middle" font-size="22" font-weight="900" fill="white" letter-spacing="6">ЛОКО</text>`:
        '<rect x="-100" y="-38" width="200" height="76" rx="9" fill="#071625" stroke="#72a4be" stroke-width="5"/>'}
        <text fill="#ffda78" font-family="system-ui" font-weight="900" text-anchor="middle" y="${arena>=1?30:13}" font-size="${balance>99999?26:36}">★ ${balance}</text>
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
  return {lampCards,dress,selected,toggle,reset(balance){look=fresh();draw(balance)}};
};
