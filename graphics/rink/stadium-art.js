// Artwork only. The caller owns the selection, balance, score and mounting.
// A card and a match plate are standalone images. Panorama fragments share one SVG.
window.StadiumArt=(()=>{
  'use strict';
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const mirror=(width,art)=>art+`<g transform="translate(${width} 0) scale(-1 1)">${art}</g>`;
  const group=(x,y,s,body)=>`<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
  const path=(d,fill,stroke='none',w=1)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const line=(d,c,w)=>path(d,'none',c,w);
  const rect=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const ink='#07162f',ice='#c5f8ff',red='#ed2348',gold='#ffd268';
  const paint=id=>'url(#st11-'+id+')';
  const steel=paint('steel'),brass=paint('brass'),glass=paint('glass'),halo=paint('halo');
  function gradient(id,colors,x=0,y=1){
    return `<linearGradient id="st11-${id}" x2="${x}" y2="${y}">`+
      colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')+'</linearGradient>';
  }
  const defs=`<defs>
    ${gradient('steel',['#537599','#f1ffff','#80b1d2','#203b61','#b5e6ff'],.16)}
    ${gradient('brass',['#fff7b0','#eba03a','#fff6af','#bd5920','#ffd672'],.22)}
    ${gradient('glass',['#84eaff','#317ba6','#18385a','#0b1835'])}
    ${gradient('vault',['#06142c','#1b4270','#599ec3'])}
    ${gradient('floor',['#1f4f78','#b4f7ff','#5586ae'])}
    <radialGradient id="st11-halo"><stop stop-color="white"/><stop offset=".3" stop-color="#a8faff" stop-opacity=".72"/><stop offset="1" stop-color="#60dfff" stop-opacity="0"/></radialGradient>
    <pattern id="st11-led" width="5" height="5" patternUnits="userSpaceOnUse">
      <circle cx="2.5" cy="2.5" r="1.55" fill="#1a3b58"/>
    </pattern>
  </defs>`;
  const wrap=(w,h,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="none" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">${body}</svg>`;
  const amount=n=>Number.isSafeInteger(n)&&n>=0?String(n):'—';
  const crown=path('M-39-14L-16-3L0-25L16-3L39-14L30 13H-30Z',brass,ink,3)+
    line('M-28 18H28','#fff2a8',4)+path('M-6-1L0-10L6-1L0 6Z',red);

  // Trussed barrel vault: side bays recede towards the ridge.
  function vault(champion){
    const rim=champion?brass:steel;
    return rect(0,0,900,44,paint('vault'))+
      mirror(900,repeat(9,i=>{
        const x=i*50;
        return path(`M${x} 0l${(450-x)*.14} 44h42L${x+48} 0Z`,i%2?'#20446b':'#24567d')+
          line(`M${x} 0l${(450-x)*.14} 44`,'#82b3ce',2);
      })+line('M0 36Q177 3 450 6',ink,11)+line('M0 35Q177 3 450 6',rim,6)+
      (champion?path('M0 1H450V10Q170 3 0 34Z','#b0183c')+
        line('M0 26Q128 5 322 5',gold,3):'')+
      line('M0 42H450',champion?gold:ice,3)+
      repeat(7,i=>line(`M${i*62} 42l32 -${10+i*4} 30 ${10+i*4}`,'#86adcb',3)));
  }

  // The same hanging cabinet is used on the shelf and above the stands.
  function cabinet(balance,champion,drop,royal=champion){
    const rim=champion?brass:steel;
    const digits=amount(balance);
    const size=Math.min(81,396/(digits.length+.95));
    return mirror(0,rect(-145,-drop,16,drop-78,ink)+rect(-141,-drop,8,drop-78,rim)+
      path('M-168-77L-207-47V47L-168 77Z','#193657',ink,6)+
      line('M-202-38L-173-58M-202 38L-173 58',champion?gold:red,7)+
      repeat(5,i=>line(`M-198 ${i*10-18}l18 -4`,'#80b3d1',3)))+
      rect(-175,-87,350,174,ink,17)+rect(-170,-82,340,164,rim,14)+
      rect(-161,-73,322,146,'#040f23',10)+rect(-156,-69,312,138,paint('led'),8)+
      line('M-143-26H143',champion?gold:'#54cafd',3)+
      mirror(0,line('M-143-48H-95',champion?gold:red,9)+
        repeat(3,i=>dot(-144+i*10,61,2.2,ice)))+
      (royal?group(0,-50,.82,crown):
        '<text y="-37" font-family="system-ui,sans-serif" font-size="34" letter-spacing="6" font-weight="900" text-anchor="middle" fill="white">ЛОКО</text>')+
      `<text y="${20+size*.35}" font-size="${size}" font-family="system-ui,sans-serif" font-weight="900" text-anchor="middle" fill="#ffe38a">★ ${digits}</text>`;
  }

  // Six glass lenses with individual bezels, mounted on a perforated yoke.
  function flood(champion){
    return path('M-95-24V-75H95V-24',ink,champion?brass:steel,9)+
      rect(-102,-56,204,112,ink,17)+rect(-96,-50,192,100,champion?brass:steel,13)+
      rect(-90,-45,180,90,'#16304d',10)+
      mirror(0,repeat(4,i=>dot(-83,-28+18*i,3,ink)))+
      repeat(6,i=>group((i%3-1)*51,i<3?-21:21,1,
        dot(0,0,21,ink)+dot(0,0,19,steel)+dot(0,0,16,'#6ad8ff')+
        dot(0,0,13,'#fffee2')+dot(-3,-4,7,'white')+dot(0,0,39,halo)))+
      line('M-74 50H74',champion?gold:'#88faff',3);
  }
  function wings(){
    return mirror(0,path('M-298-85L-195-49V66L-265 34Z','#9a1736',ink,6)+
      path('M-294-78L-207-47L-259 26Z',red)+
      line('M-289-69L-212-41M-268 21L-213 47',brass,8)+
      repeat(3,i=>line(`M${-272+i*6} ${-44+i*20}l49 19`,gold,5)));
  }
  function plate(balance){
    const digits=amount(balance);
    return mirror(0,rect(-64,-60,7,34,steel))+
      rect(-87,-32,174,65,ink,9)+line('M-80-30H80',ice,4)+
      `<text y="13" font-family="system-ui,sans-serif" text-anchor="middle" font-weight="900" font-size="${Math.min(35,202/(digits.length+1))}" fill="#ffe38a">★ ${digits}</text>`;
  }
  function rinkHall(balance){
    return path('M18 246V156Q360-116 702 156V246Z',glass,ink,8)+
      mirror(720,repeat(7,i=>{
        const x=42+46*i,y=156-32*i+2.45*i*i;
        return line(`M${x} ${y}V246`,'#183755',8)+line(`M${x+3} ${y}V240`,'#90cede',2)+
          rect(x+6,188,35,42,i%3===0?'#ffb666':'#ffda84',2)+rect(x+21,188,4,42,'#5b4351');
      })+path('M48 156L107 119L54 218ZM126 120L153 108L107 201Z','#c9fcff55'))+
      line('M14 156Q360-114 706 156',ink,36)+line('M14 156Q360-114 706 156',steel,25)+
      '<path d="M14 156Q360-114 706 156" fill="none" stroke="#264a70" stroke-width="15" stroke-dasharray="21 6"/>'+
      line('M14 141Q360-130 706 141','#eafaff',8)+
      mirror(720,repeat(6,i=>{
        const x=60+43*i,y=141-28*i+1.8*i*i;
        return dot(x,y,13,ink)+dot(x,y,8,steel)+dot(x,y,4,ice)+dot(x,y,30,halo);
      }))+
      group(360,91,1.09,plate(balance))+
      line('M42 177Q360 119 678 177',ink,21)+line('M42 174Q360 117 678 174',red,12)+
      path('M7 246Q360 182 713 246V320H7Z',paint('floor'),ice,6)+
      mirror(720,line('M180 230L99 320','#3080b5',8)+
        line('M13 177L145 210M13 192L114 218',steel,7))+
      mirror(720,repeat(6,i=>path(`M${47+i*46} ${243-i*3}l10 -1 -16 37Z`,'#fff7c077'))+
        line('M18 301L45 293M36 304L66 294M197 276L232 270','#cbf7ff',2))+
      line('M360 218V320','#bb4265',7)+
      '<ellipse cx="360" cy="258" rx="84" ry="29" stroke="#3276a5" stroke-width="5"/>';
  }
  function card(stage,balance){
    if(stage===-1)return wrap(720,320,rect(110,68,500,184,ink,24,'#72a4be',12)+
      `<text x="360" y="188" font-size="${Math.min(88,690/(amount(balance).length+2))}" font-family="system-ui" font-weight="900" text-anchor="middle" fill="#ffda78">★ ${amount(balance)}</text>`);
    if(stage===0)return wrap(720,320,defs+rect(0,0,720,320,paint('vault'))+rinkHall(balance));
    const lit=stage>=2,champion=stage===3;
    const size=champion ? .96 : lit ? .78 : 1.38;
    const side=mirror(720,
      path('M0 56L254 116V265H0Z','#122945')+
      repeat(6,i=>rect(7+36*i,151,28,91,glass,3))+
      line('M0 248L222 232',champion?gold:'#70ddff',5));
    return wrap(720,320,defs+rect(0,0,720,320,paint('vault'))+side+
      group(0,0,.8,vault(champion))+rect(0,269,720,51,paint('floor'))+
      mirror(720,path('M0 274L225 260L312 320H0Z','#0d2e53')+
        line('M0 280L220 266',champion?gold:red,7))+
      (lit?mirror(720,path('M27 113L174 81L355 320H82Z','#9ffaff33')+
        path('M42 117L95 98L227 320H154Z','#eaffff38')+
        dot(108,99,144,halo)+
        `<g transform="translate(110 102) rotate(-17) scale(${champion ? .76 : .94})">${flood(champion)}</g>`):'')+
      (champion?group(360,192,1,wings())+group(360,59,1.35,crown):'')+
      group(360,lit?188:168,size,cabinet(balance,champion,lit?Math.ceil(165/size):121,false)));
  }

  function panorama(stage,balance,{cups=false}={}){
    const champion=stage===3;
    const back=defs+'<clipPath id="st11-cap"><rect width="900" height="177"/></clipPath>'+
      '<g clip-path="url(#st11-cap)">'+vault(champion)+'</g>';
    // x=311…552 is free between the terrace trophies. Keep the bottom
    // of the display above the touch label even on a 390 px handset.
    const center=cups?432:450;
    const board=stage===0?group(450,48,1,plate(balance)):
      group(center,50,.51,cabinet(balance,champion,98)+
        (champion?mirror(0,path('M-202 1L-176 8V72L-202 47Z',red)+
          line('M-199 13L-180 20M-199 27L-180 34',gold,5)):''));
    const lights=stage>=2?mirror(center*2,
      `<g transform="translate(${center-79} 24) rotate(-12) scale(.32)">${flood(champion)}</g>`):'';
    return {back,front:`<g clip-path="url(#st11-cap)" fill="none" stroke="none" stroke-linecap="round" stroke-linejoin="round" font-family="system-ui,sans-serif">${board+lights}</g>`};
  }

  // Omit score in the live game: its accessible native text sits over the frame.
  function match(stage,score){
    const champion=stage===3,lit=stage>=2;
    const rim=champion?gold:lit?'#56ecff':'#92b9d6';
    const left=amount(score?.home),right=amount(score?.away);
    const size=Math.min(30,60/Math.max(left.length,right.length));
    const frame=stage===0?
      path('M2 37V14Q48-10 94 14V37Z','#102f50',rim,2):
      path('M2 10L10 2H86L94 10V30L86 38H10L2 30Z',ink,rim,2);
    return wrap(96,40,frame+mirror(96,
      (stage===1?line('M5 13L11 6H29',red,3):'')+
      (lit?repeat(3,i=>dot(6,13+i*7,2,champion?gold:ice)):'')+
      (champion?path('M8 5H33L27 9H5Z',red):''))+
      rect(10,7,76,28,'#041127',4)+
      (score?`<text x="48" y="${21+size*.34}" fill="${champion?'#ffe48b':'#fff'}" text-anchor="middle" font-family="monospace" font-weight="900" font-size="${size}" textLength="${left.length+right.length>2?74:54}" lengthAdjust="spacingAndGlyphs">${left}:${right}</text>`:''));
  }
  return Object.freeze({card,panorama,match});
})();
