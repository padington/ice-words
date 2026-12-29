// Close-ups are standalone SVG images. Their paint IDs never enter the match DOM.
window.ArenaArt=(()=>{
  function scene(body){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 320" stroke-linecap="round" stroke-linejoin="round"><defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#08152a"/><stop offset="1" stop-color="#275277"/></linearGradient>
<linearGradient id="silver"><stop stop-color="#243852"/><stop offset=".28" stop-color="#e1f7ff"/><stop offset=".5" stop-color="#8eb3c8"/><stop offset="1" stop-color="#1a3354"/></linearGradient>
<linearGradient id="ice" x2="0" y2="1"><stop stop-color="#89cade"/><stop offset=".5" stop-color="#eefdff"/><stop offset="1" stop-color="#a1daee"/></linearGradient>

<pattern id="mesh" width="16" height="12" patternUnits="userSpaceOnUse">
    <path d="M0 0L16 12M16 0L0 12" stroke="#467596" stroke-width="2"/>
    <path d="M0 1L16 13M16 1L0 13" stroke="white" stroke-width="1.4"/></pattern>
<pattern id="led" width="5" height="5" patternUnits="userSpaceOnUse"><circle r="2" cx="2.5" cy="2.5" fill="#143351"/></pattern>
<radialGradient id="shine"><stop stop-color="#fffce9"/><stop offset="1" stop-color="#feecaf" stop-opacity="0"/></radialGradient>
</defs>
    <rect width="720" height="320" fill="url(#sky)"/>${body}</svg>`}
  function stands(stage){
    const ink='#0c1931',cream='#fff0dc',red='url(#red)',blue='url(#blue)';
    let s='';
    for(let k=0;k<4;k++){
     const x=100+k*330;
     s+=`<ellipse cx="${x}" cy="55" rx="180" ry="80" fill="url(#flare)"/>
        <path d="M${x-87} 55l-110 360h400L${x+87} 55Z" fill="#bbecff" opacity=".055"/>`;
     for(let j=0;j<8;j++)s+=`<rect x="${x-86+22*j}" y="40" width="17" height="14" rx="4" fill="#f3ffff"/>`;
    }
    function fan(x,y,scale,i,pose){
     const skin=['#ffc492','#ce865a','#f3a879','#ffcf9c','#a7694b'][i%5],jersey=[red,blue,red,cream,red,red,blue][i%7];
     const trim=jersey===cream?'#d72142':cream;
     const hair=['#321c25','#a74a22','#ffc264','#503337'][i%4];
     const hat=i%4===1?blue:red;
     const arm=side=>{
     const up=pose==='scarf'||(pose==='wave'&&side===1),gx=up?pose==='scarf'?81:54:40,gy=up?pose==='scarf'?-61:-49:55;
     const d=`M34 42Q53 37 ${gx} ${gy}`;
     return `<g transform="scale(${side} 1)">
        <path d="${d}" fill="none" stroke="${ink}" stroke-width="36"/>
        <path d="${d}" fill="none" stroke="${jersey}" stroke-width="27"/>
        <path d="${d}" fill="none" stroke="${trim}" stroke-width="27" stroke-dasharray="9 200" stroke-dashoffset="-21"/><circle cx="${gx}" cy="${gy}" r="13" fill="${skin}" stroke="${ink}" stroke-width="4"/></g>`;
     };
     return `<g transform="translate(${x} ${y}) scale(${scale})">${arm(-1)}${arm(1)}
     <path d="M-45 105L-39 42Q-36 19 0 21Q36 19 39 42L45 105Z" fill="${jersey}" stroke="${ink}" stroke-width="5"/>
     <path d="M-38 87H38" stroke="${trim}" stroke-width="12"/><use href="#shield" transform="translate(0 59) scale(.47)"/>
     <g transform="rotate(${(i%5-2)*4})">
        <rect x="-35" y="-6" width="70" height="18" rx="9" fill="${skin}" stroke="${ink}" stroke-width="4"/>
     <rect x="-28" y="-29" width="56" height="60" rx="24" fill="${skin}" stroke="${ink}" stroke-width="4"/>
     <path d="M-27 2V-11Q-28-38 2-34Q35-36 27 5L20-12Q4-20-7-9L-21-14Z" fill="${hair}"/>
     ${i%4===2?'':`<path d="M-29-14Q-27-46 0-43Q26-45 29-14Z" fill="${hat}" stroke="${ink}" stroke-width="4"/><circle cy="-44" r="9" fill="${cream}"/>
        <rect x="-31" y="-24" width="62" height="14" rx="6" fill="${cream}" stroke="${ink}" stroke-width="3"/>
        <path d="M-27-17H27" stroke="#ef3846" stroke-width="5"/>`}
     <path d="M-11-1V3M11-1V3" stroke="${ink}" stroke-width="5"/>
     ${i%3===0?`<path d="M-10 12Q0 22 10 12" fill="none" stroke="${ink}" stroke-width="4"/>`:`<path d="M-10 10H10Q7 24 0 23Q-8 24-10 10" fill="${ink}"/>
        <path d="M-6 12H6" stroke="white" stroke-width="3"/>`}
     ${i%5===0?'<path d="M-22 9L-16 6M17 9L23 6" stroke="#ed263e" stroke-width="4"/>':''}</g>
     ${pose==='scarf'?'<use href="#scarf" transform="translate(0 -67)"/>':''}</g>`;
    }
    if(stage===3){
    for(let r=0;r<4;r++){
     for(let j=0;j<22;j++)s+=fan(j*(60+7*r)-(r%2)*30,104+r*56,.52+.08*r,j+17*r,j%6===1&&r>0?'wave':'');
    }
    s+='<use href="#flag" transform="translate(36 95) rotate(-7)"/><use href="#flag" transform="translate(943 58) rotate(6)"/>';
    for(let j=0;j<13;j++)s+=fan(j*99+7,345+(j%3)*6,.9,46+j,j%3===0?'wave':'');
    for(const [x,y,z,i,p] of [[27,395,1.3,1,''],[175,414,1.32,15,'scarf'],[301,434,1,4,''],[410,407,1.3,14,'wave'],[536,427,1.12,21,''],[692,399,1.48,5,'scarf'],[832,419,1.12,3,''],[978,385,1.32,9,''],[1137,397,1.4,12,'wave']])s+=fan(x,y,z,i,p);
    }else{
      for(let row=0;row<3;row++)for(let col=0;col<9;col++){
        const x=88+col*128,y=141+row*123;
        s+=`<rect x="${x-58}" y="${y-32}" width="116" height="112" rx="18" fill="#244865" stroke="#0e1e33" stroke-width="8"/>`;
        if(stage===0&&(row!==2||col<2||col>6))continue;
        const pose=stage===2&&row===2&&col%2===1?'scarf':(row+col)%3===0?'wave':'';
        s+=fan(x,y,1.05,col+row*9,pose);
      }
      if(stage===1)s+='<use href="#flag" transform="translate(48 79) rotate(-6)"/>';
    }
    return `<svg viewBox="0 0 1200 620" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">
    <defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#061124"/><stop offset="1" stop-color="#315b80"/></linearGradient>
    <linearGradient id="red" x2=".4" y2="1"><stop stop-color="#ff5c53"/><stop offset=".47" stop-color="#e12641"/><stop offset="1" stop-color="#931338"/></linearGradient>
    <linearGradient id="blue" x2="0" y2="1"><stop stop-color="#4183a8"/><stop offset="1" stop-color="#142e54"/></linearGradient>
    <linearGradient id="metal"><stop stop-color="#64768d"/><stop offset=".23" stop-color="#f1ffff"/><stop offset=".75" stop-color="#96a9be"/><stop offset="1" stop-color="#516482"/></linearGradient>
    <radialGradient id="flare"><stop stop-color="#c3f6ff" stop-opacity=".74"/><stop offset="1" stop-color="#7dd3ff" stop-opacity="0"/></radialGradient>
    <pattern id="net" width="60" height="31" patternUnits="userSpaceOnUse">
        <path d="M0 0L30 30 60 0M0 30H60" fill="none" stroke="#37516e" stroke-width="4"/></pattern>
    <g id="shield">
        <path d="M-28-28H28V1Q28 21 0 33Q-28 21-28 1Z" fill="url(#red)" stroke="#fffbeb" stroke-width="4"/>
        <path d="M-12-19H19L4-4H15L-12 20-4 5H-17Z" fill="#fff9e5"/></g>
    <g id="scarf">
        <path d="M-95 30L-90-10Q0-2 90-10L95 30M-90 2Q0 9 90 2" stroke="#0c1630" stroke-width="25" fill="none"/>
        <path d="M-95 30L-90-10Q0-2 90-10L95 30M-90 2Q0 9 90 2" stroke="#ec3143" stroke-width="19" fill="none"/>
        <path d="M-72-9V2M-58-8V3M72-9V2M58-8V3M-101 23H-88M88 23H101" stroke="#fff3de" stroke-width="7"/><text y="7" text-anchor="middle" fill="white" font-family="Arial" font-size="21" font-weight="900" letter-spacing="4">ЛОКО</text></g>
    <g id="flag">
        <path d="M0 7L-7 235" stroke="#10182b" stroke-width="10"/>
        <path d="M0 7L-7 235" stroke="#e6c791" stroke-width="5"/>
        <path d="M0 0C86-31 129 48 221 10L203 65 219 118C126 145 71 73-4 111Z" fill="url(#red)" stroke="#6e1533" stroke-width="3"/>
        <path d="M0 17C90-9 121 66 215 30M-3 92C75 57 132 134 215 99" stroke="#fff3dd" stroke-width="9" fill="none"/>
        <path d="M53 1Q81 61 60 95L84 102Q108 47 87 8M164 28L132 118 170 123 183 24" fill="#690a28" opacity=".29"/><use href="#shield" transform="translate(108 65) rotate(11) scale(.89)"/></g>
    </defs>
    <rect width="1200" height="620" fill="url(#sky)"/>
        <rect width="1200" height="63" fill="url(#net)"/>
    ${s}
    <g id="front">
    <path d="M0 481H1200V620H0Z" fill="#0b1932"/>
        <path d="M0 484H1200" stroke="#b6d6e8" stroke-width="12"/>
        <path d="M0 491H1200" stroke="#42536a" stroke-width="6"/>
    <path d="M175 480Q564 504 1025 480L1037 591Q612 619 163 591Z" fill="url(#red)" stroke="#681737" stroke-width="4"/>
    <path d="M174 492Q572 519 1025 492M168 577Q594 606 1034 577" stroke="#ffebd7" stroke-width="6" fill="none"/>
    <path d="M211 484L262 598 301 600 270 486M954 483L907 600 943 598 995 482" fill="#831734" opacity=".5"/>
    <use href="#shield" transform="translate(339 543)"/><use href="#shield" transform="translate(861 543)"/>
    <text x="600" y="574" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="80" letter-spacing="24" fill="#fff7e5" transform="translate(12 0)">ЛОКО</text>
    <path d="M0 614H1200" stroke="#91d7eb" stroke-width="12"/>
    </g>
    ${stage===3?`<g transform="translate(1016 455) rotate(-9)">
    <path d="M-79-8V81Q0 125 79 81V-8" fill="url(#red)" stroke="#101932" stroke-width="7"/>
    <path d="M-77 1V74M-49 14V88M-19 17V93M19 17V93M49 14V88M77 1V74M-77 77Q0 117 77 77" stroke="url(#metal)" stroke-width="7" fill="none"/>
    <ellipse cy="-8" rx="82" ry="28" fill="#e2ebec" stroke="#17223d" stroke-width="8"/>
        <ellipse cy="-8" rx="78" ry="24" fill="#fff6da" stroke="#97a7b8" stroke-width="6"/>
    <path d="M-85-70L-23-15M95-62L40-24" stroke="#0b1831" stroke-width="13"/>
        <path d="M-85-70L-23-15M95-62L40-24" stroke="#edb66f" stroke-width="7"/>
    <circle cx="-85" cy="-70" r="15" fill="#ffca92" stroke="#101932" stroke-width="5"/><circle cx="95" cy="-62" r="15" fill="#ffca92" stroke="#101932" stroke-width="5"/><circle cx="-24" cy="-15" r="12" fill="#27446a"/><circle cx="40" cy="-24" r="12" fill="#27446a"/>
    </g>`:''}</svg>`;
      }
  const rig=`<path d="M-50 9L-92 222H95L50 9Z" fill="#c8f6ff" opacity=".12"/>
    <rect x="-59" y="-19" width="118" height="38" rx="9" fill="#162c49" stroke="#6490af" stroke-width="4"/>
    <ellipse rx="110" ry="48" fill="url(#shine)" opacity=".65"/>
    <rect x="-53" y="-10" width="16" height="20" rx="3" fill="#fff7c4"/>
    <rect x="-30" y="-10" width="16" height="20" rx="3" fill="#fff7c4"/>
    <rect x="-7" y="-10" width="16" height="20" rx="3" fill="#fff7c4"/>
    <rect x="16" y="-10" width="16" height="20" rx="3" fill="#fff7c4"/>
    <rect x="39" y="-10" width="16" height="20" rx="3" fill="#fff7c4"/>`;
  function board(stage,balance){
    const screen=`<path d="M232 0V103M487 0V103" stroke="url(#silver)" stroke-width="16"/>
<path d="M186 88L131 141V233L188 270H530L590 233V141L530 88Z" fill="#254360" stroke="#06142c" stroke-width="10"/>
<path d="M130 150L182 110M540 110L590 150M130 215L188 254H530L590 215" fill="none" stroke="#ee3752" stroke-width="6"/>
<rect x="176" y="81" width="368" height="191" rx="17" fill="#13283e" stroke="#ffca66" stroke-width="6"/>
    <rect x="190" y="96" width="340" height="156" rx="6" fill="url(#led)"/>
<path d="M196 139H524" stroke="#66cde8" stroke-width="2"/><text x="360" y="126" fill="#f8fcff" text-anchor="middle" font-family="Arial" font-weight="900" letter-spacing="8" font-size="22">ЛОКО</text>
<path d="M247 155L259 181 288 184 266 203 272 231 247 218 222 231 228 203 206 184 235 181Z" fill="#ffcc58" stroke="#ffefae" stroke-width="3"/><text x="401" y="225" fill="#ffcf60" text-anchor="middle" font-family="monospace" font-weight="900" font-size="${Math.min(83,375/String(balance).length)}">${balance}</text>`;
    const beams=stage>=2?`<g transform="translate(76 87) rotate(-19)">${rig}</g><g transform="translate(644 87) rotate(19)">${rig}</g>`:'';
    const banner=stage===3?`<path d="M316 0H404V93L360 70 316 93Z" stroke="#ffc966" fill="#bb1638" stroke-width="4"/>
    <path d="M332 23L349 34 360 12 371 34 388 23 380 53H340Z" fill="#ffda65"/>`:'';
    const roof=stage===0?`<path d="M-20 247Q360 -138 740 247" fill="none" stroke="#8bb6cd" stroke-width="35"/>
    <path d="M-20 247Q360 -138 740 247" fill="none" stroke="#2f506b" stroke-width="22" stroke-dasharray="24 8"/>${[120,360,600].map(x=>`<g transform="translate(${x} 198)">${rig}</g>`).join('')}`:screen;
    return scene(`<rect width="720" height="320" fill="url(#sky)"/>
    <path d="M0 51H720M0 0L56 51 112 0 168 51 224 0 280 51 336 0 392 51 448 0 504 51 560 0 616 51 672 0 728 51" stroke="#496687" stroke-width="8" fill="none"/>
${roof}${beams}${banner}`);
  }
  function lights(stage){
    const gain=[.22,.42,.68][stage];
    const lens=(color,reach)=>`<ellipse cy="59" rx="115" ry="15" fill="#1b426d" opacity=".3"/>
    <path d="M0 43L${-reach} 138H${-reach/4}L-15 48Z" fill="${color}" opacity="${gain}"/>
    <path d="M0 55L${-reach*.6} 139M0 52L${-reach*.77} 139" stroke="white" stroke-width="4" opacity=".72"/>
    <path d="M-38-1H38L47 36H77V54Q0 74-77 54V36H-47Z" fill="url(#silver)" stroke="#14263c" stroke-width="5"/>
    <path d="M-63-20V-94Q-63-145 0-145T63-94V-20Z" fill="${color}" stroke="#162942" stroke-width="8"/>
    <ellipse cy="-70" rx="126" ry="112" fill="url(#shine)" opacity=".6"/>
    <rect x="-12" y="-127" width="24" height="94" rx="12" fill="white"/>
    <path d="M-49-75Q-52-122-24-128M-43-48V-57" stroke="white" stroke-width="7" fill="none"/>
    <rect x="-70" y="-25" width="140" height="24" rx="5" fill="url(#silver)" stroke="#11203a" stroke-width="5"/>
    <path d="M-42 14H42" stroke="#ffca76" stroke-width="4"/>
    <path d="M-46-60H46" stroke="white" stroke-width="4" opacity=".5"/>`;
    return scene(`<rect width="720" height="320" fill="url(#sky)"/>
    <rect y="193" width="720" height="127" fill="url(#ice)"/>
    <path d="M0 176H720" stroke="#6287a2" stroke-width="30"/>
    <path d="M0 191H720" stroke="#ffbd41" stroke-width="6"/>
      <g transform="translate(222 180)">${lens('#ed164a',[48,185,214][stage])}</g>
      <g transform="translate(498 180) scale(-1 1)">${lens('#1277fb',[48,88,214][stage])}</g>
      ${stage===2?'<path d="M221 107L0 45V108ZM499 107L720 45V108Z" fill="#fff" opacity=".65"/>':''}`);
  }
  function rink(stage){
    if(stage===1)return scene(`<rect width="720" height="320" fill="url(#sky)"/>
    <rect y="55" width="720" height="265" fill="url(#ice)"/>
    <path d="M0 24H720V82H0Z" fill="#dfeaf6"/>
    <path d="M0 20H720" stroke="#ce2648" stroke-width="10"/>
    <path d="M0 83H720" stroke="#ffb345" stroke-width="9"/>
    <path d="M100 92L0 274M179 91L114 320M556 92L618 320" stroke="#c3e2ed" stroke-width="3"/>
    <ellipse cx="330" cy="221" rx="292" ry="62" fill="#6cbfec" stroke="#cd354e" stroke-width="5"/>
    <path d="M0 188L720 256" stroke="#d43550" stroke-width="6"/>
<ellipse cx="372" cy="211" rx="192" ry="36" fill="#163452" opacity=".22"/>
<path d="M185 53L245 41Q261 38 280 41L500 61Q525 64 530 87L560 205Q566 241 507 238L458 235 460 79Z" fill="#b8d6e5"/>
    <path d="M185 53L245 41Q261 38 280 41L500 61Q525 64 530 87L560 205Q566 241 507 238L458 235 460 79Z" fill="url(#mesh)" stroke="#406481" stroke-width="4"/>
<path d="M253 47L221 193L182 202M253 47L499 68L534 224L456 235M221 193L533 224" stroke="#668ca1" stroke-width="7" fill="none"/>
<path d="M256 47L500 68L534 224L221 193Z" fill="url(#mesh)"/>
    <path d="M478 77L521 66M475 87L550 222L478 235" fill="none" stroke="#e5faff" stroke-width="6"/>
<path d="M478 235Q553 249 560 209" fill="none" stroke="#9a1534" stroke-width="9"/>
<path d="M177 205V75Q177 47 206 50L437 71Q467 74 467 103V233" stroke="#7f1432" stroke-width="21" fill="none"/>
    <path d="M177 205V75Q177 47 206 50L437 71Q467 74 467 103V233" stroke="#f3293b" stroke-width="15" fill="none"/>
    <path d="M174 197V75Q174 44 206 47L437 68Q464 70 464 103V222" stroke="#ffada4" stroke-width="4" fill="none"/>
<path d="M164 208H188M453 235H481" stroke="#92243b" stroke-width="8"/>
    <path d="M156 210H184M455 239H482M315 275L385 261M396 257L455 245" stroke="white" stroke-width="4"/>`);
    if(stage===2)return scene(`<rect width="720" height="320" fill="url(#ice)"/><g fill="none" stroke="#1a689e" stroke-width="9">
    <path d="M115 0V320M605 0V320"/>
    <ellipse cx="360" cy="160" rx="162" ry="122"/>
    <ellipse cx="360" cy="160" rx="142" ry="106" stroke-width="4"/>
    <path d="M360 0V320" stroke="#d72342"/></g><circle cx="360" cy="160" r="31" fill="#d72342"/>`);
    const neon=stage===3;
    return scene(`<rect y="180" width="720" height="140" fill="url(#ice)"/>
      <path d="M0 35H720V220H0Z" fill="#74aacb" opacity=".4"/>
    <path d="M0 35H720M120 35V135M360 35V135M600 35V135" stroke="url(#silver)" stroke-width="9"/>
      <path d="M0 115H720V220H0Z" fill="${neon?'#173653':'#bc193c'}" stroke="#f1fbff" stroke-width="9"/>
      <path d="M0 221H720" stroke="${neon?'#4dfcff':'#ffbe3f'}" stroke-width="16"/>
      ${neon?'<path d="M0 249H720" stroke="#00d9ff" opacity=".5" stroke-width="40"/>':''}
      ${[120,360,600].map(x=>`<text x="${x}" y="192" font-size="61" fill="#fff" font-weight="900" text-anchor="middle" font-family="Arial">ЛОКО</text>`).join('')}`);
  }
  return {fans:stands,arena:board,rink,lamps:lights};
})();
