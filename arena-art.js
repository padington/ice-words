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
    const scuffs='<g fill="none" opacity=".56" stroke="white" stroke-width="2"><path d="M-15 142Q111 72 190 13M8 139Q126 73 201 13M124 315Q230 193 369 177M103 309Q254 176 361 171M456 267Q571 211 710 225M505 253Q634 206 740 220M417 5L572 72M279 315L440 231"/></g>';
    if(stage===1)return scene(`<rect width="720" height="320" fill="url(#sky)"/>
    <rect y="55" width="720" height="265" fill="url(#ice)"/>
    <path d="M0 24H720V82H0Z" fill="#dfeaf6"/>
    <path d="M0 20H720" stroke="#ce2648" stroke-width="10"/>
    <path d="M0 83H720" stroke="#ffb345" stroke-width="9"/>
    <path d="M100 92L0 274M179 91L114 320M556 92L618 320" stroke="#c3e2ed" stroke-width="3"/>
    <g transform="translate(0 90) scale(1 .72)">${scuffs}</g>
    <ellipse cx="330" cy="221" rx="292" ry="62" fill="#6cbfec" stroke="#cd354e" stroke-width="5"/>
    <path d="M0 188L720 256" stroke="#d43550" stroke-width="6"/>
<ellipse cx="372" cy="211" rx="192" ry="36" fill="#163452" opacity=".22"/>
<path d="M185 53L245 41Q261 38 280 41L500 61Q525 64 530 87L560 205Q566 241 507 238L458 235 460 79Z" fill="#648eac"/>
    <path d="M185 53L245 41Q261 38 280 41L500 61Q525 64 530 87L560 205Q566 241 507 238L458 235 460 79Z" fill="url(#mesh)" stroke="#406481" stroke-width="4"/>
<path d="M253 47L221 193L182 202M253 47L499 68L534 224L456 235M221 193L533 224" stroke="#668ca1" stroke-width="7" fill="none"/>
<path d="M256 47L500 68L534 224L221 193Z" fill="url(#mesh)"/>
    <path d="M478 77L521 66M475 87L550 222L478 235" fill="none" stroke="#e5faff" stroke-width="6"/>
<path d="M478 235Q553 249 560 209" fill="none" stroke="#9a1534" stroke-width="9"/>
<path d="M177 205V75Q177 47 206 50L437 71Q467 74 467 103V233" stroke="#7f1432" stroke-width="21" fill="none"/>
    <path d="M177 205V75Q177 47 206 50L437 71Q467 74 467 103V233" stroke="#ff1837" stroke-width="15" fill="none"/>
    <path d="M174 197V75Q174 44 206 47L437 68Q464 70 464 103V222" stroke="#fff2d6" stroke-width="4" fill="none"/>
<path d="M185 69L451 92M188 82V180M455 104V218" fill="none" stroke="#f3fbff" stroke-dasharray="3 13" stroke-width="6"/>
    <path d="M171 208L150 273M466 241L482 305" stroke="#951938" opacity=".17" stroke-width="13"/>
    <path d="M164 208H188M453 235H481" stroke="#92243b" stroke-width="8"/>
    <path d="M156 210H184M455 239H482M315 275L385 261M396 257L455 245" stroke="white" stroke-width="4"/>`);
    if(stage===2)return scene(`<rect width="720" height="320" fill="url(#ice)"/>
      <path d="M0 0H274L90 320H0ZM475 0H585L400 320H284Z" fill="white" opacity=".26"/>
      <g fill="none" stroke="#21669d" stroke-width="10">
        <path d="M94 0L42 320M626 0L678 320"/>
        <ellipse cx="360" cy="160" rx="177" ry="128"/>
        <ellipse cx="360" cy="160" rx="151" ry="108" stroke-width="5"/>
        <path d="M360 0V320" stroke="#d72342"/>
      </g>
      <ellipse cx="360" cy="160" rx="26" ry="19" fill="#21669d"/>
      ${scuffs}`);
    const neon=stage===3;
    const panes=[0,240,480].map(x=>`<g transform="translate(${x} 0)">
      <path d="M0 12H240V113H0Z" fill="#6fbbde" opacity=".35"/>
      <path d="M38 12H94L24 110H0V68ZM106 12H124L54 110H36Z" fill="#defaff" opacity=".19"/>
      <path d="M0 12H240" stroke="#c9ebfc" stroke-width="4"/>
      <rect x="-7" y="10" width="14" height="103" fill="url(#silver)"/>
      <path d="M0 42H12V63H0M0 91H12V106H0" fill="#94b4cd" stroke="#273e58" stroke-width="3"/>
      <circle cx="6" cy="51" r="2.5" fill="white"/></g>`).join('');
    const trim=[0,1].map(i=>`<g transform="${i?'translate(720 0) scale(-1 1)':''}">
      <path d="M12 195L50 132H73L35 195ZM54 195L92 132H106L68 195Z" fill="white"/>
      <path d="M130 132V198" stroke="#951938" stroke-width="3"/>
      <path d="M134 132V198" stroke="#ff96a0" stroke-width="2"/>
      </g>`).join('');
    return scene(`<defs>
      <linearGradient id="panel" x2="0" y2="1"><stop stop-color="${neon?'#365d80':'#f74235'}"/><stop offset="1" stop-color="${neon?'#102440':'#951938'}"/></linearGradient>
      <linearGradient id="spill" x2="0" y2="1"><stop stop-color="${neon?'#43efff':'#ac2844'}" stop-opacity="${neon?'.93':'.3'}"/><stop offset="1" stop-color="#8eeaff" stop-opacity="0"/></linearGradient>
    </defs>
    ${panes}
    <rect y="222" width="720" height="98" fill="url(#ice)"/>
    <rect y="224" width="720" height="92" fill="url(#spill)"/>
    <rect y="111" width="720" height="110" fill="url(#panel)"/>
    <path d="M0 113H720M0 212H720" stroke="#102440" stroke-width="15"/>
    <path d="M0 110H720M0 210H720" stroke="#e2f5ff" stroke-width="5"/>
    <path d="M0 222H720" stroke="${neon?'#43efff':'#f9bc46'}" stroke-width="13"/>
    ${neon?`<path d="M0 222H720" stroke="#f3ffff" stroke-width="6"/>
      <path d="M0 187H720" stroke="#8eeaff" stroke-width="7" stroke-dasharray="26 14"/>
      ${[120,360,600].map(x=>`<g transform="translate(${x} 0)">
        <path d="M0 123V200" stroke="#071833" stroke-width="17"/>
        <rect x="-7" y="122" width="14" height="79" rx="3" fill="url(#silver)"/>
        <path d="M-41 220L-64 294H64L41 220" fill="url(#spill)"/>
        <ellipse cy="221" rx="68" ry="18" fill="url(#shine)" opacity=".75"/></g>`).join('')}`:
      trim+`<text x="360" y="195" font-size="88" fill="white" font-weight="900" text-anchor="middle" font-family="system-ui" letter-spacing="6">ЛОКО</text>`}
    <path d="M0 255L94 249M150 288L326 266M191 278L334 257M471 282L696 257M442 305L668 276" stroke="white" opacity=".72" stroke-width="3"/>`);
  }
  return {fans:Supporters.card,arena:board,rink,lamps:lights};
})();
