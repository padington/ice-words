// Original Loko stand artwork. All gradients and the club badge stay inside standalone images.
window.Supporters=(()=>{
  'use strict';
  const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const r=(x,y,w,h,c,b=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${b}" fill="${c}"/>`;
  const o=(x,y,a,c)=>`<circle cx="${x}" cy="${y}" r="${a}" fill="${c}"/>`;
  const p=(d,c)=>`<path d="${d}" fill="${c}"/>`;
  const line=(d,c,w)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
  const txt=(x,y,v,z,c='#fff')=>`<text x="${x}" y="${y}" fill="${c}" text-anchor="middle" font-size="${z}">${v}</text>`;
  const g=(x,y,k,s)=>`<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`;
  const R='#ea2540',W='#f6f4e9',dark='#071729',gold='#ffcc7c';
  const paint=`<linearGradient id="rail" x2="0" y2="1"><stop stop-color="#daeafa"/><stop offset=".32" stop-color="#7395b1"/><stop offset="1" stop-color="#15273e"/></linearGradient><linearGradient id="seat" x2=".2" y2="1"><stop stop-color="#416389"/><stop offset=".48" stop-color="#264568"/><stop offset="1" stop-color="#142c47"/></linearGradient><linearGradient id="red" x2=".2" y2="1"><stop stop-color="#ff5d51"/><stop offset="1" stop-color="#a70a31"/></linearGradient><radialGradient id="glow"><stop stop-color="#d6edff" stop-opacity=".44"/><stop offset="1" stop-color="#78cdff" stop-opacity="0"/></radialGradient>`;
  const navy='#10284a', cream='#fff6df', red='#ea2540';
    const patch=(d,fill,opacity=1)=>`<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
    const seam=(d,color,width,dash='none')=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
    const round='stroke-linejoin="round" stroke-linecap="round"';

    function scarf(){
      const end=patch('M18 -2Q20 -5 22 -3L23 7L19 8L18 2Z','#a31033')+
        patch('M19 4L22.6 3L23 7L19 8Z',navy)+
        seam('M19.4 5.7L22.4 5',cream,.95)+
        seam('M19.5 7L19.3 9.7M21 7L21.4 9.3M22.4 6.7L23 9',red,1.05)+
        seam('M20.3 7.4L20.4 9M21.8 7L22.1 9.6',cream,.55);
      const border=patch('M12 -3L20 -3.9L19.6 4.1L12.6 5Z',navy)+
        seam('M13 -2.7L13.6 4.6M17.6 -3.2L18 4',cream,1.2)+
        patch('M15 -3.3L16 -3.5L16.5 4.3L15.5 4.5Z',red)+
        patch('M19 -3.6L21 -4L19.5 4L16 4.5Q20 1 19 -3.6Z','#430e33',.44)+
        seam('M10 -.5L11 1L10 2.4L9 1Z',cream,.55);
      const both=s=>s+`<g transform="scale(-1 1)">${s}</g>`;
      const wool='M-22 -3Q-22 -4.5 -20 -4Q0 -1.7 20 -4Q22 -4.5 22 -3L21 3.8Q0 7.2 -21 3.8Z';
      return `<g ${round}>`+both(end)+patch(wool,red)+
        patch('M-21 1.7Q0 4.7 21 1.7V3.8Q0 7.2 -21 3.8Z',navy)+both(border)+
        seam(wool,'#481930',.48)+seam('M-20 -3.2Q0 -.9 20 -3.2','#ffad90',.46,'1 .7')+
        seam('M-12 3.7Q0 5.1 12 3.7',cream,.45,'1 .65')+
        `<text x="0" y="2.7" text-anchor="middle" font-family="Arial,sans-serif" font-size="5.6" font-weight="900" fill="${cream}" stroke="#971537" stroke-width=".65" paint-order="stroke" textLength="16" lengthAdjust="spacingAndGlyphs">ЛОКО</text></g>`;
    };

    function flag(x,y,k){
      const cloth='M1 -56C24 -68 36 -44 63 -56Q58 -47 59 -39L63 -24C40 -12 24 -36 1 -24Z';
      const wave='M2 -30C24 -42 40 -18 61 -30';
      const loop=h=>`<g transform="translate(0 ${h})"><circle cx="4" r="1.6" fill="${navy}" stroke="#ffd794" stroke-width=".7"/>`+
        seam('M4 0Q-2 2 -1.3 -1','#58617c',2)+seam('M4 -.3Q-2 1 -1.3 -1',cream,1)+'</g>';
      return `<g transform="translate(${x} ${y}) scale(${k})" ${round}>`+
        seam('M0 0V-58',navy,2.7)+seam('M-.3 -.3V-58','#b6cadc',1.7)+seam('M-.65 -7V-57','#fff',.62)+
        `<circle cy="-58" r="2" fill="#ffcc7c"/><circle cx="-.6" cy="-58.6" r=".8" fill="${cream}"/>`+
        patch(cloth,red)+patch('M1 -56Q10 -60 17 -59L12 -28L1 -24Z','#ab123a')+
        `<g stroke-linecap="butt">${seam(wave,cream,6)}${seam(wave,navy,3.3)}</g>`+
        seam('M3 -52C23 -62 40 -40 60 -51',navy,2.2)+
        seam('M3 -54C23 -64 40 -42 61 -53',cream,.8)+
        patch('M13 -59Q21 -60 29 -57L25 -26Q16 -29 9 -27Z','#fff2c6',.18)+
        patch('M40 -53Q48 -51 55 -53Q49 -38 55 -21L43 -21Q38 -38 40 -53Z','#480d36',.38)+
        patch('M54 -52L62 -55Q57 -45 59 -39L62 -25Q56 -32 54 -52Z','#ffce9b',.32)+
        patch('M3 -29L18 -42L6 -27ZM3 -53L16 -48L4 -49Z',navy,.28)+
        `<use href="#locoBadge" transform="translate(29 -42) scale(.38)"/>`+
        patch('M1 -56L6 -58V-26L1 -24Z',navy)+
        seam('M6 -56V-28M8 -56C25 -63 39 -43 61 -54M7 -28C26 -34 41 -15 61 -25Q55 -42 60 -52','#ffe1b5',.55,'1.3 1.2')+
        seam(cloth,'#471938',.8)+loop(-53)+loop(-28)+'</g>';
    };

  // Seat coordinates: shoulders at y=2, hem at y=12. The stand owns placement and jump.
  function fan(n, level, mood) {
    'use strict';
    const goal = mood === 1, save = mood === 2;
    const up = goal || (level > 2 && n % 5 === 2), wrap = level > 2 && n % 3 === 1;
    const kid = [1, 4, 8].includes(n % 11), style = n % 9;
    const navy = '#102744', ink = '#09172d', red = '#ed2842', snow = '#fff7e8';
    const coat = [red,'#224575','#e0ebfa','#bc1536','#fa4050','#376398','#d71d39'][n % 7];
    const trim = [1,2,5].includes(n % 7) ? red : snow;
    const wool = [red,navy,'#cd1836',snow,'#3473ad'][Math.floor(n/3)%5];
    const band = wool === red || wool === '#cd1836' ? snow : red;
    const skin = ['#f7b487','#b97452','#ffcf9d','#e79e6d','#935138','#ffbf99'][Math.floor(n/2)%6];
    const hair = ['#502937','#d36a2b','#2a2031','#854328','#ffb54c','#553032','#a4b0bd'][Math.floor(n/5)%7];
    const shade = '#10193640', shine = '#ffffff59';
    const shape = (d,fill,stroke='none',w=.8) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
    const pen = (d,c,w=1) => shape(d,'none',c,w);
    const oval = (x,y,a,b,c) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"/>`;
    const group = (t,s) => `<g transform="${t}">${s}</g>`;
    const pair = fn => [-1,1].map(k=>group(`scale(${k} 1)`,fn(k))).join('');

    const parka = n%4 === 1 || n%4 === 2;
    const body = shape('M-12 12Q-14 1-9-2Q0-6 9-2Q14 1 12 12Z',coat,ink,1.2)
      + shape('M-12 11L-9 2L-8 9Q3 11 8 8L9 1L12 12H-12Z',shade)
      + pen('M-11 3Q-10 0-7 0',shine,1.6)
      + (parka ? pen('M-10 4Q0 6 10 4M-10 8Q0 10 10 8',shade,1.3)
        + pen('M0 1V12',navy,1.6)+pen('M-.3 3V6',snow,.9)
        + shape('M3 2H8V5L5.5 7L3 5Z',trim,navy,.6)+pen('M4 3.6H7',navy,.9)
        : shape('M-8-2L0 4L8-2Z',trim)+pen('M-11 9.6H11',trim,2)+pen('M-11 11.4H11',navy,.9)
        + `<text text-anchor="middle" font-size="6.5" font-weight="900" y="8.5" fill="${coat==='#e0ebfa'?navy:snow}">${1+n%9}</text>`);
    const neck = wrap && !up ? shape('M3 1L8 0L9 10L4 11Z',red,ink)+pen('M4 7L8 6',snow,1.8)
      + shape('M-9-2Q0 1 9-2L9 2Q0 5-9 2Z',navy,ink)+pen('M-7 .3Q0 2 7 .3',red,1.7) : '';

    // Local face origin is between the eyes. Keep high-contrast features at compact scale.
    const long = style===3 || style===7 || style===1;
    const beard = !kid && (style===0 || style===5 || n%13===3);
    const glasses = n%8===0 || n%13===2;
    const back = long ? shape('M-8-3Q-10-11 0-10Q10-10 8-2L10 8Q6 10 2 8H-8Q-11 6-8 2Z',hair,ink)
      + pen('M-7-3L-8 5','#ffd4a35e',1.5) : '';
    const face = pair(()=>oval(7,.6,1.9,2.2,skin))
      + shape(kid?'M-7.5-1Q-8-9 0-9Q8-9 7.5-1Q9 7 0 7Q-9 7-7.5-1Z':'M-7.3-2Q-8-9 0-9Q8-9 7.3-2L7 2Q6 7.6 0 7.6Q-6 7.6-7 2Z',skin,'#492439',.7)
      + shape('M-7-3Q-1-6 5-4Q8 5-2 7Q8 8 7-2V-7H-7Z','#83243a38')
      + (beard ? shape('M-7-1L-4 3Q0 1 4 3L7-1L6 5Q0 12-6 5Z',hair) : pair(()=>oval(4.9,2.3,1.5,.9,'#f5555b99')));
    const eyes = pair(side=>pen(save?'M1.6-2.9L4.8-2':goal?'M1.7-2.5Q3-4 5-2.5':'M1.6-2.2Q3-3 4.7-2.2',ink,.92)
      + (goal && n%3!==0 ? pen('M1.5 .8Q3-1.7 4.7 .7',ink,1.35)
        : oval(3,.25,kid?1.35:1.13,save?1.65:1.35,ink)+oval(3-side*.32,-.22,.36,.36,snow)))
      + (glasses ? pen('M-7-1.2H-1Q-.6 2.4-4 2.3Q-6.5 2.3-6.5-1M1-1.2H7L6.5 0Q6 2.5 3 2.3Q1 2 1-1M-1 0H1',navy,.85):'');
    const mouth = goal ? shape('M-3 2.5Q0 3 3 2.5Q2.7 6.6 0 6.6Q-2.7 6.6-3 2.5Z','#52152b',ink,.5)
      + pen('M-2 3.2Q0 3.6 2 3.2',snow,1.05)+oval(0,5.7,1.55,.65,'#ff7080')
      : save ? oval(0,4.2,1.65,1.85,'#40152c')+oval(0,5,.85,.45,'#ff8793')
      : pen(n%3?'M-2.2 3.5Q0 6 2.3 3.2':'M-1.6 4.3Q0 4.8 1.9 3.9',beard?snow:'#522032',1.05);
    function hat(){
      if(style===2 || style===3 || style===5) return shape(style===5?
        'M-8 0Q-11-5-7-7Q-7-11-3-10Q1-14 4-10Q10-10 8-4L7 0L5-5Q2-3 0-5Q-4-3-6-5Z':
        'M-8 0L-9-7L-6-7L-7-11Q-1-9 3-12L2-10Q10-10 7 0L4-6L-2-3L0-6L-6-4Z',hair,ink)
        +pen('M-6-7Q-4-6 0-8',shine,1.35);
      if(style===4) return shape('M-8-3Q-8-12 1-11Q8-11 8-4Z',wool,ink)
        +shape('M-8-5Q6-7 11-3Q7-2-8-3Z',band,ink)+pen('M-3-9L-5-6',shine,1.5);
      if(style===7) return pen('M-8 0Q-9-12 0-10Q9-12 8 0',navy,2.5)
        +shape('M-7-1Q-8-10 0-9Q8-9 7-2L3-6Q-2-3-5-4Z',hair)
        +pair(()=>oval(8,0,2.5,3.7,red)+oval(8,-.4,1.25,2.15,snow));
      const pom = style===0 ? '' : style===8 ? pair(()=>oval(6,-10,3,3,band)) : oval(-1,-12,3.2,3,band)+oval(-2,-13,1.6,1,shine);
      return shape('M-8-4Q-9-11 0-11Q9-11 8-4Z',wool,ink)+pom
        +pen('M-6-7Q-1-9 6-7',band,1.3)+shape('M-8.8-6Q0-7.5 8.8-6V-3Q0-4-8.8-3Z',band,ink,.7)
        +pen('M-6-5.7V-4M-3-6V-4.4M0-6V-4.5M3-6V-4.4M6-5.7V-4',shade,1.05);
    }
    const head = group(`translate(0 ${kid?-8:-9}) scale(${kid?1.1:1})`,back+face+eyes+mouth+hat());
    const arms = pair(k=>{
      const x = up ? (wrap?13:11+n%3) : save ? 2.45 : 9+n%3;
      const y = up ? (wrap?-23:-22+(k===1?n%3:0)) : save ? 2+k*.55 : 7+(n%2);
      const sleeve = `M8 2L${up?13:12} ${up?-7:7}L${x} ${y}`;
      const cuff = up ? `M${x} ${y+4}l.2 1` : save ? 'M6 4l1 .5' : 'M12 7v.5';
      return pen(sleeve,ink,7.3)+pen(sleeve,coat,5.8)+pen(cuff,trim,5.9)
        + group(`translate(${x} ${y})`,shape('M-2 2Q-4 1-2-1Q-2-4 1-3Q4-3 3 1Q2 4-2 2Z',skin,ink,.8)
          +pen('M-2 0L0 .5','#84333e80',.85)+pen('M0-2H1',shine,.9));
    });
    const banner = up && wrap ? group('translate(0 -25) scale(.95)',scarf()) : '';
    return `<g stroke-linejoin="round" stroke-linecap="round" transform="${kid?'translate(0 2.4) scale(.84)':'scale(1)'}">${body+neck+head+arms+banner}</g>`;
  };
  // Panorama: stages 0 (empty) through 4 (sold out).
  function stands(stage,customFlag){

    const sections=[134,400,666], ice='#bceaff', steel='#7395b3';
    const glow=(x,y,a,b)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="url(#glow)"/>`;
    const lamp=many(4,i=>r(-13+i*7,3,5.8,3.4,W,1));
    const roof=sections.map((x,i)=>g(x,0,1,
      p('M-130 0H130L114 23H-114Z','#172e49')+
      many(8,j=>g(-120+30*j,0,1,line('M0 1L15 15L30 1','#2e4965',2)))+
      r(-123,0,246,9,dark,3)+r(-115,1,230,1,steel)+
      [-95,-57,57,95].map(dx=>g(dx,0,1,lamp+glow(0,5,31,14)+
        p('M-13 7H13L36 79H-43Z','#b1eaff0c'))).join('')+
      glow(0,4,132,75)+p('M-34 0H34L29 17L23 20H-23L-29 17Z',dark)+
      p('M-30 1H30L26 15H-26Z','#224361')+r(-19,16,38,2,R,1)+
      txt(0,12,'10'+(i+1),12,W)+line('M-22 8H-16M16 8H22',ice,1.6)
    )).join('');

    // The backrest, shadow below the hinge and rolled cushion have separate edges.
    const chair=r(-13,-13,26,27,dark,5)+
      p('M-11 6L-12 -7Q-12 -12 -7 -12H7Q12 -12 12 -7L11 6Z','url(#seat)')+
      line('M-11 -5Q-11 -11 -6 -11H7Q10 -11 11 -8','#789fc0',1.3)+
      p('M-8 -6Q0 -9 8 -6L6 3H-6Z','#0d26414d')+
      line('M-8 -6L-7 1M8 -6L7 1','#486a8b',.85)+
      r(-11,3,22,9,'#10253e',3)+r(-11,5,22,5,'url(#seat)',2)+
      line('M-9 6Q0 4 9 6','#6188ab',1.4)+
      r(-13,1,3,7,'url(#rail)',1)+r(10,1,3,7,'url(#rail)',1);
    // The arena fits the 800×174 architecture into 900×136. Undo its
    // horizontal stretch on people only; keep the aisles and rail in place.
    const portraitRatio=(136/174)/(900/800);
    const rows=many(3,row=>{
      const y=52+row*44, k=1.18+row*.07;
      const deck=r(0,y+6,800,11,'#182f49')+r(0,y+11,800,6,'#08192e')+
        r(0,y+11,800,1,'#43617e');
      return deck+sections.map((cx,sec)=>{
        let chairs='',people='';
        for(let c=0;c<8;c++){
          const x=cx+(c-3.5)*(28.7-.38*row)+(row%2?2:-2);
          const n=(row*91+sec*41+c*23)%157;
          const occupied=stage===4 || (stage>=2 && (sec===1 || row>0 && (sec===0?c>=4:c<=3))) ||
            (stage===1 && row===1 && sec===0 && c>=1 && c<=5);
          chairs+=g(x,y,1,chair);
          if(occupied) people+=g(x,y,k,`<g data-fan="" transform="scale(${portraitRatio} 1)">${fan(n,stage,0)}</g>`);
        }
        return chairs+people;
      }).join('')+(row<2?r(0,y+11,800,5,'#06162c66'):'');
    });

    const stairs=[267,533].map(x=>g(x,0,1,
      p('M-14 19H14L22 157H-22Z',dark)+
      many(16,j=>{
        const w=11+j*.47;
        return g(0,21+j*8.5,1,r(-w,0,2*w,8,'#263e58')+
          r(-w,0,2*w,3.2,'#536f8a')+r(-w,2.6,2*w,1,'#98b3c8')+
          (j%3===1?r(-4,4.7,8,1.6,gold,.8):''));
      })+
      [-1,1].map(sign=>`<g transform="scale(${sign} 1)">`+
        many(4,j=>g(12+j*2.2,23+j*36,1,r(-1.5,0,3,22,'#25384e')+r(-1,0,1,21,steel)+r(-2,20,5,2,dark)))+
        line('M12 30V23Q12 20 15 23L21 133V150',dark,4.6)+
        line('M12 30V23Q12 20 15 23L21 133V150',steel,2.6)+
        line('M14.5 23L20.5 133V149',ice,1)+
        line('M16 42L16.7 55M19.5 108L20.2 121',W,1.6)+'</g>').join('')
    )).join('');
    const fascia=r(0,157,800,17,dark)+r(0,157,800,4,'url(#rail)')+
      sections.map(x=>g(x,161,1,r(-126,0,252,12,'#203951',2)+
        p('M-98 0H98L90 12H-90Z',stage>=2?'url(#red)':'#37516f')+
        [-1,1].map(sign=>`<g transform="scale(${sign} 1)">`+
          p('M100 1H106L100 11H94ZM110 1H114L108 11H104Z',ice)+o(120,6,1.5,steel)+'</g>').join('')+
        txt(0,10,stage>=2?'Л О К О М О Т И В':'Я Р О С Л А В Л Ь',10))).join('');
    let flags='';
    if(!customFlag&&stage>=2) flags+=flag(185,52,.83)+flag(559,52,.83);
    if(!customFlag&&stage===4) flags+=flag(28,52,.83)+flag(710,52,.83);
    return r(0,0,800,174,'#0b1b30')+roof+flags+rows+stairs+fascia;
  };
  // The panorama and magnifier share a single painting per stage. Keep thousands of
  // paths out of the DOM. The larger images are lazy, only for the fan club.
  const images=new Map();
  function picture(key,view,draw){
    if(!images.has(key)){
      const crest=document.getElementById('plaza').shadowRoot.getElementById('locoBadge').outerHTML;
      images.set(key,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" font-family="system-ui" font-weight="900" stroke-linecap="round" stroke-linejoin="round"><defs>${paint}${crest}</defs>${draw()}</svg>`);
    }
    return images.get(key);
  }
  const url=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  function panorama(stage,customFlag=false){
    return url(picture('wide'+stage+(customFlag?'-club':''),'0 0 800 174',()=>stands(stage,customFlag)));
  }
  function card(index){
    return picture('card'+index,'0 0 280 146',()=>{
      const stage=index+1;
      let scene=r(0,0,280,146,'#0b1b31');
      for(let row=0;row<3;row++){
        const count=row===2?5:7;
        for(let j=0;j<count;j++){
          const x=(j+.5)*280/count,y=33+row*42;
          const n=row===2?[5,19,7,31,14][j]:j*17+row*43;
          if(row===0&&((stage>=2&&j<2)||(stage===4&&j>=5)))continue;
          scene+=r(x-18,y-17,36,35,'url(#seat)',6);
          if(stage===4||row===2&&(stage>1||j===1||j===2||j===3)||stage>=2&&row===1)
            scene+=g(x,y,row===2?1.48:1.1,fan(n,stage,stage===3&&row===2?1:0));
        }
      }
      if(stage===2||stage===4)scene+=flag(3,65,1.02);
      if(stage===4)scene+=flag(202,65,1.02);
      return scene+r(0,134,280,12,'url(#rail)');
    });
  }
  return {panorama,card};
})();
