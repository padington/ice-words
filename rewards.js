(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const motion = () => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches && !!Element.prototype.animate;
  const running = new Set(), props = new Set();
  let frame, board, pendingGain;

  function reset() {
    pendingGain=null;
    cancelAnimationFrame(frame);
    for (const a of running) a.cancel();
    running.clear();
    for (const el of props) el.remove();
    props.clear();
    board?.remove();
    board = null;
  }
  function play(el,frames,duration,delay=0,temporary=false) {
    if (!el) return;
    // A delayed salute must not override the initial save or swing.
    const fill=el.matches('.iw-core,.iw-mitt')?'none':'backwards';
    const a=el.animate(frames,{duration,delay,fill});
    running.add(a);
    if (temporary) props.add(el);
    a.onfinish=a.oncancel=()=>{
      running.delete(a);
      if (temporary) { el.remove(); props.delete(el); }
    };
    return a;
  }

  function gain(points,total) {
    const counter=byId('points'), source=byId('answer');
    if (!counter) return;
    pendingGain?.();
    const show=()=>{counter.textContent=`★ ${total}`;pendingGain=null;};
    if (!source || !motion()) return show();
    const from=source.getBoundingClientRect(), to=counter.getBoundingClientRect();
    if (to.bottom<0 || !from.width || !to.width) return show();
    pendingGain=show;
    const x=from.left+from.width*.5, y=from.top-12;
    const dx=to.left+to.width*.5-x, dy=to.top+to.height*.5-y;
    const bend=(dx>0?-1:1)*Math.min(58,Math.abs(dy)*.2);
    // A brief trail follows the same arc, independent of both panels' layout.
    for (let i=2;i>=0;i--) {
      const star=document.createElement('div');
      star.setAttribute('aria-hidden','true');
      star.style.cssText=`position:fixed;top:${y}px;left:${x}px;pointer-events:none;user-select:none;z-index:10;white-space:nowrap;font:900 18px/1 system-ui;color:#ffdc72;`;
      if (!i) star.style.cssText+='padding:6px 11px;border-radius:18px;background:#102b47;border:2px solid #ffd36a;box-shadow:0 2px 9px #16364c77';
      star.textContent=i?'✦':`★ +${points}`;
      document.body.append(star);
      const path=[0,.17,.31,.47,.62,.76,.88,1].map(t=>{
        const p=Math.max(0,(t-.17)/.83)**1.65;
        const scale=i ? .95-i*.2 : t===0?.4:t===.17?1.12:1-.46*p;
        return {offset:t,opacity:t===0||t===1?0:1,transform:`translate(-50%,-50%) translate(${dx*p+bend*Math.sin(p*Math.PI)}px,${dy*p}px) scale(${scale})`};
      });
      const flight=play(star,path,480,i*32,true);
      if (!i) flight.addEventListener('finish',()=>{
        if (pendingGain===show) show();
      });
    }
    play(counter,{transform:['scale(1)','scale(1.24)','scale(.97)','scale(1)'],color:['#ffdb87','#fff','#99f4de','#ffdb87']},245,455);
  }

  function celebrateKeeper(rink,keeper) {
    // Carry the puck with the glove, then return it to its resting position.
    const mitt=keeper.querySelector('.iw-mitt');
    const puck=document.createElementNS(rink.namespaceURI,'ellipse');
    for (const [key,value] of Object.entries({cx:31,cy:-15,rx:12,ry:7,fill:'#16253e',stroke:'#fff','stroke-width':1.5})) puck.setAttribute(key,value);
    mitt.append(puck);
    play(puck,{opacity:[1,1]},1260,0,true);
    play(byId('disk'),{opacity:[0,0]},1260);
    const stars=document.createElementNS(rink.namespaceURI,'g');
    stars.setAttribute('aria-hidden','true');
    stars.setAttribute('transform','translate(400 215)');
    rink.append(stars);
    for (let i=-2;i<=2;i++) {
      const star=document.createElementNS(rink.namespaceURI,'path');
      star.setAttribute('d','M0 -22L6 -7L22 -6L10 5L14 21L0 12L-14 21L-10 5L-22 -6L-6 -7Z');
      star.setAttribute('fill','#ffda58');star.setAttribute('stroke','#79420b');
      star.setAttribute('stroke-width',3);star.setAttribute('stroke-linejoin','round');
      stars.append(star);
      const pos=`translate(${i*52}px,${-3*i*i}px)`;
      play(star,{transform:[`${pos} scale(0)`,`${pos} scale(1.18)`,`${pos} scale(1)`]},300,170+(i+2)*115);
      star.style.transform=pos;
    }
    play(stars,[{opacity:1},{offset:.86,opacity:1},{opacity:0}],1430,0,true);
  }

  function victory({mode,actors}) {
    const rink=byId('ice');
    if (!rink || !motion()) return;
    if (mode===5) {
      celebrateKeeper(rink,actors.keeper);
      for (const [id,actor] of Object.entries(actors)) {
        if (id.startsWith('shot')) play(actor,[{opacity:1},{offset:.15,opacity:.18},{offset:.88,opacity:.18},{opacity:1}],1440);
      }
    }
    // Keep the trophy above the existing GOAL/SAVE banner, away from the net.
    const trophy=document.createElementNS('http://www.w3.org/2000/svg','g');
    trophy.setAttribute('aria-hidden','true');
    trophy.style.cssText='pointer-events:none;transform-origin:400px 46px';
    trophy.innerHTML=`<g transform="translate(400 46)" stroke-linejoin="round">
      <g class="rw-wings" fill="#153453" stroke="#87f7de" stroke-width="2">
        <path d="M-33 -12H-74L-62 0H-47L-43 5H-61L-49 15H-27Z"/>
        <path d="M33 -12H74L62 0H47L43 5H61L49 15H27Z"/>
      </g>
      <path d="M0 -41L42 -16L34 21L0 42L-34 21L-42 -16Z" fill="#12365c" stroke="#fff" stroke-width="3"/>
      <path d="M0 -36L36 -14L28 18L0 36L-28 18L-36 -14Z" fill="#0b2543" stroke="#65ebd6" stroke-width="2"/>
      <path d="M-16 -17H-29Q-29 3 -11 3M16 -17H29Q29 3 11 3" stroke="#ffc13d" stroke-width="5" fill="none"/>
      <path d="M-20 -22H20Q20 4 4 9V17L14 20V24H-14V20L-4 17V9Q-20 4 -20 -22Z" fill="#ffd456" stroke="#fb9a2c" stroke-width="2"/>
      <path d="M-19 -21H19M-14 -16Q-14 -6 -9 -2M-10 21H9" stroke="#fff6c6" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M0 -16L3 -10L10 -9L5 -4L6 3L0 0L-6 3L-5 -4L-10 -9L-3 -10Z" fill="#ac5411"/>
      <path class="rw-glint" transform="translate(20 -19)" d="M0 -16L3 -3L16 0L3 3L0 16L-3 3L-16 0L-3 -3Z" fill="white"/>
    </g>`;
    rink.append(trophy);
    play(trophy,[
      {offset:0,opacity:0,transform:'translateY(15px) scale(.2) rotate(-17deg)'},
      {offset:.21,opacity:1,transform:'scale(1.09) rotate(4deg)'},
      {offset:.32,opacity:1,transform:'scale(1) rotate(0deg)'},
      {offset:.82,opacity:1,transform:'scale(1.02) rotate(0deg)'},
      {offset:1,opacity:0,transform:'translateY(-10px) scale(.65) rotate(0deg)'}
    ],1440,0,true);
    play(trophy.querySelector('.rw-wings'),{transform:['scaleX(.1)','scaleX(1.07)','scaleX(1)']},380,195);
    play(trophy.querySelector('.rw-glint'),{opacity:[0,1,.1,1,0]},720,305);
    // Salute in a wave; visuals.js owns the initial jump, stick and save.
    const winners=mode===5?[actors.keeper]:Object.keys(actors).filter(k=>k==='solo'||k.startsWith('blue-')).map(k=>actors[k]);
    winners.forEach((g,i)=>{
      const delay=(mode===5?305:675)+i*85;
      play(g?.querySelector('.iw-core'),{transform:['rotate(0)','rotate(-15deg)','rotate(8deg)','rotate(0)']},480,delay);
      if (mode===5) play(g?.querySelector('.iw-mitt'),{transform:['rotate(0)','rotate(-95deg)','rotate(-59deg)','rotate(-95deg)','rotate(0)']},810,delay);
    });
  }

  function tally(container,stats) {
    pendingGain?.();
    const counter=byId('points');
    counter.textContent='Раунд окончен';
    cancelAnimationFrame(frame);
    if (!byId('rw-styles')) {
      const style=document.createElement('style');
      style.id='rw-styles';
      style.textContent=`.rw-score{display:grid;gap:2px;max-width:420px;margin:3px auto;text-align:left;font:14px/1.24 system-ui;font-variant-numeric:tabular-nums;color:#dfedff}
        .rw-score>div{display:flex;justify-content:space-between;align-items:baseline;gap:6px;padding:0 6px;border-radius:5px}
        .rw-score b{white-space:nowrap;color:#99f4de}
        .rw-score>div:nth-last-child(2){color:#a8c7df}.rw-score>div:nth-last-child(2) b{color:inherit}
        .rw-score>div:last-child{margin-top:2px;background:#223c53;border:1px solid #57728b;padding:3px 6px;font-size:17px;font-weight:850}
        .rw-score>div:last-child b{color:#ffdb87}
        @media(max-height:740px),(max-width:420px){.rw-score{font-size:13px;gap:1px}}`;
      document.head.append(style);
    }
    board=document.createElement('div'); board.className='rw-score';
    const row=label=>{
      const line=document.createElement('div'), value=document.createElement('b');
      line.append(label,value);board.append(line);return value;
    };
    // Use the scorer's awarded amounts, including the end-of-round time bonus.
    const rows=[
      [row(`Ответы: ${stats.answers} × 10`),stats.base],
      [row(`Длина: ${stats.letters-stats.answers} × 2 · пробелы: ${stats.spaces} × 5`),stats.difficulty],
      [row(`Без ошибок: ${stats.clean} × 5`),stats.accuracy],
      [row(`Без подсказок: ${stats.independent} × 5`),stats.autonomy],
      [row('За быстрый набор'),stats.speed],
      [row(stats.timeBonus ? `Успели за ${stats.limit} с! Бонус: ${stats.answers} × 2` : `Бонус за раунд до ${stats.limit} с`),stats.timeBonus]
    ];
    if (stats.timeBonus) rows.at(-1)[0].parentNode.style.color='#ffdb87';
    row('Активное время').textContent=`${Math.floor(stats.seconds/60)}:${String(stats.seconds%60).padStart(2,'0')}`;
    const total=row('★ Всего очков');
    container.replaceChildren(board);
    const interval=225, duration=rows.length*interval;
    const draw=elapsed=>{
      let sum=0;
      rows.forEach(([node,value],i)=>{
        const n=Math.round(value*Math.max(0,Math.min(1,elapsed/interval-i)));
        node.textContent='+'+n; sum+=n;
      });
      total.textContent=String(elapsed>=duration?stats.total:sum);
      if (elapsed>=duration) counter.textContent=`★ ${stats.total}`;
    };
    if (!motion()) { draw(duration); return; }
    rows.forEach(([node],i)=>play(node.parentNode,{
      opacity:[.35,1,1],transform:['translateX(-7px)','translateX(0)','translateX(0)'],
      backgroundColor:['#20516900','#205169','#20516900']
    },335,i*interval));
    play(total.parentNode,{transform:['scale(1)','scale(1.035)','scale(1)'],backgroundColor:['#223c53','#39616a','#223c53']},440,duration);
    const start=performance.now();
    function tick(now) {
      if (!container.contains(total)) return;
      draw(now-start);
      if (now-start<duration) frame=requestAnimationFrame(tick);
    }
    tick(start);
  }
  window.Rewards={reset,gain,victory,tally};
})();
