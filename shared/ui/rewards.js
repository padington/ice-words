(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const motion = () => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches && !!Element.prototype.animate;
  const running = new Set(), props = new Set();
  let frame, board;

  function reset() {
    byId('banner')?.classList.remove('keeper-finish');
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
    const fill=el.matches('.iw-core,.iw-mitt,.iw-stick,.iw-body')?'none':'backwards';
    const a=el.animate(frames,{duration:visuals.motionMs(duration),delay:visuals.motionMs(delay),fill});
    running.add(a);
    if (temporary) props.add(el);
    a.onfinish=a.oncancel=()=>{
      running.delete(a);
      if (temporary) { el.remove(); props.delete(el); }
    };
    return a;
  }

  // Keep place values anchored on the right. Prepending a hundreds tile must
  // not recreate (or animate) an unchanged tens or units tile.
  function score(node,value,places=0){
    const text=String(value);
    if(node.dataset.score===text)return;
    const flip=node.dataset.score!==undefined&&motion();
    let strip=node.lastElementChild;
    if(!strip){
      strip=document.createElement('span');
      strip.className='score-strip';
      node.replaceChildren(strip);
    }
    node.dataset.score=text;
    strip.style.setProperty('--places',Math.max(4,places,text.length));
    while(strip.children.length>text.length)strip.firstElementChild.remove();
    for(let i=1;i<=text.length;i++){
      let tile=strip.children[strip.children.length-i];
      if(!tile){tile=SplitFlap.create('score-digit');strip.prepend(tile)}
      SplitFlap.set(tile,text.at(-i),flip);
    }
  }

  function gain(points) {
    const burst=[];
    try { flyStars(points,burst); }
    catch (error) {
      // animate() can fail after append, before play() registers cleanup.
      // Discard just this effect, not the rest of the scene.
      for (const {star,animation} of burst) {
        star.remove();props.delete(star);
        if (animation) { animation.cancel();running.delete(animation); }
      }
      throw error;
    }
  }

  function flyStars(points,burst) {
    const counter=byId('points');
    if (!counter) return;
    const lane=counter.parentElement;
    if (!motion() || lane.getBoundingClientRect().bottom<=0) return;
    // Keep every frame inside the header, including after an orientation change.
    const duration=950;
    for (let i=2;i>=0;i--) {
      const star=document.createElement('span');
      star.className=i?'rw-gain rw-trail':'rw-gain';
      star.setAttribute('aria-hidden','true');
      star.textContent=i?'✦':`★ +${points}`;
      const part={star};
      burst.push(part);
      lane.append(star);
      const path=[0,.13,.32,.48,.63,.78,.91,1].map(t=>{
        const p=Math.max(0,(t-.2)/.8)**1.5;
        const scale=i ? .9-i*.15 : t===0?.55:t===.13?1.06:1-.54*p;
        const opacity=i ? (t<.32 || t===1 ? 0 : .8) : t===0 ? 0 : Math.min(1,(1-t)*3);
        const y=i ? (i===1?-14:13) : -4*Math.sin(p*Math.PI);
        return {offset:t,opacity,
          transform:`translate(${(i?31:0)-100*p}%,${y}px) scale(${scale})`};
      });
      part.animation=play(star,path,duration,i*50,true);
    }
    play(counter,{transform:['scale(1)','scale(1.13)','scale(.98)','scale(1)'],color:['#ffdb87','#fff','#99f4de','#ffdb87']},260,duration-45);
  }

  function showPrize(parent,prop,start) {
    parent.append(prop);
    try { start(); }
    catch {
      // The prop's animate() may fail after some children have already started.
      // Remove this prize immediately, without resetting the rest of the scene.
      prop.remove();props.delete(prop);
      for (const a of running) {
        if (prop.contains(a.effect?.target)) { a.cancel();running.delete(a); }
      }
    }
  }

  function celebrateKeeper(rink,keeper) {
    // Carry the puck with the glove, then return it to its resting position.
    const mitt=keeper.querySelector('.iw-mitt');
    const puck=document.createElementNS(rink.namespaceURI,'use');
    puck.setAttribute('href','#matchPuck');
    puck.setAttribute('transform','translate(31 -15) scale(.82)');
    showPrize(mitt,puck,()=>{
      play(puck,{opacity:[1,1]},1260,0,true);
      // Hide the original only if the copy in the glove started successfully.
      play(byId('disk'),{opacity:[0,0]},1260);
    });
    const stars=document.createElementNS(rink.namespaceURI,'g');
    stars.setAttribute('aria-hidden','true');
    stars.setAttribute('transform','translate(400 215)');
    showPrize(rink,stars,()=>{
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
    });
  }

  function teamParty(queue) {
    return motion() && queue.reduce((n,[,answer])=>n+answer.trim().split(/\s+/).length,0)>5;
  }

  function huddle(actors,winners) {
    // Move the inner skating groups, leaving the actual play coordinates intact.
    const duration=2440;
    play(byId('banner'),[{opacity:1},{offset:.31,opacity:1},{offset:.45,opacity:0},{opacity:0}],duration+100);
    for (const [id,g] of Object.entries(actors)) {
      if (id.startsWith('red-')) {
        play(g,[{opacity:1},{offset:.36,opacity:.16},{offset:.84,opacity:.16},{opacity:1}],duration);
      }
    }
    winners.forEach((g,i)=>{
      const pos=new DOMMatrix(g.style.transform);
      const slot=i-(winners.length-1)/2;
      // The parade moves inside each player's scaled group.
      const dx=(400+slot*78-pos.m41)/pos.a, dy=(222-Math.abs(slot)*9-pos.m42)/pos.d;
      const glide=(p,lift=0)=>'translate('+dx*p+'px,'+(dy*p-lift)+'px)';
      play(g.querySelector('.iw-stride'),[
        {transform:glide(0)}, {offset:.22,transform:glide(0),easing:'ease-in-out'},
        {offset:.49,transform:glide(1)}, {offset:.81,transform:glide(1),easing:'ease-in-out'},
        {transform:glide(0)}
      ],duration);
      // Start only after visuals.goal has released the body and stick.
      play(g.querySelector('.iw-body'),[
        {transform:'none',easing:'ease-out'},
        {offset:.24,transform:'translateY(-31px)',easing:'ease-in'},
        {offset:.49,transform:'none',easing:'ease-out'},
        {offset:.73,transform:'translateY(-19px)',easing:'ease-in'},
        {transform:'none'}
      ],750,1200);
      play(g.querySelector('.iw-stick'),{transform:[0,-86,-62,-88,-68,0].map(a=>'rotate('+a+'deg)')},1010,970+i*32);
    });
  }

  function victory({mode,actors,teamParty=false}) {
    const rink=byId('ice');
    if (!rink || !motion()) return;
    if (mode===5) {
      byId('banner')?.classList.add('keeper-finish');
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
    showPrize(rink,trophy,()=>{
      // Let the puck and the two beacons read first. Keep the existing deadline.
      const cue=mode===5?0:850;
      play(trophy,[
        {offset:0,opacity:0,transform:'translateY(15px) scale(.2) rotate(-17deg)'},
        {offset:.21,opacity:1,transform:'scale(1.09) rotate(4deg)'},
        {offset:.32,opacity:1,transform:'scale(1) rotate(0deg)'},
        {offset:.82,opacity:1,transform:'scale(1.02) rotate(0deg)'},
        {offset:1,opacity:0,transform:'translateY(-10px) scale(.65) rotate(0deg)'}
      ],(teamParty?2320:1440)-cue,cue,true);
      play(trophy.querySelector('.rw-wings'),{transform:['scaleX(.1)','scaleX(1.07)','scaleX(1)']},cue?210:380,cue?cue+95:195);
      play(trophy.querySelector('.rw-glint'),{opacity:[0,1,.1,1,0]},cue?320:720,cue?cue+190:305);
    });
    // Salute in a wave; visuals.js owns the initial jump, stick and save.
    const winners=mode===5?[actors.keeper]:Object.keys(actors).filter(k=>k==='solo'||k.startsWith('blue-')).map(k=>actors[k]);
    if (teamParty) huddle(actors,winners);
    winners.forEach((g,i)=>{
      const delay=(mode===5?305:675)+i*85;
      play(g?.querySelector('.iw-core'),{transform:['rotate(0)','rotate(-15deg)','rotate(8deg)','rotate(0)']},480,delay);
      if (mode===5) play(g?.querySelector('.iw-mitt'),{transform:['rotate(0)','rotate(-95deg)','rotate(-59deg)','rotate(-95deg)','rotate(0)']},810,delay);
    });
  }

  function tally(container,stats) {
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
    const rows=Scoring.breakdown(stats).map(([label,value])=>{
      const node=row(label);
      if(value<0)node.className='deduction';
      return [node,value];
    });
    if (stats.timeBonus) rows.at(-1)[0].parentNode.style.color='#ffdb87';
    const clock=row('Активное время');
    const time=seconds=>`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
    const total=row('★ За серию');
    container.replaceChildren(board);
    // One visible point per update, including deductions. Never skip a number
    // to catch up after a dropped frame. Clock and points can run in parallel.
    const steps=rows.reduce((n,[,v])=>n+Math.abs(v),0);
    const places=String(rows.reduce((n,[,v])=>n+Math.max(0,v),0)).length;
    const signed=n=>(n>0?'+':'')+n;
    const animated=motion();
    for(const [node,value] of rows)score(node,animated?0:signed(value),String(Math.abs(value)).length+1);
    score(clock,time(animated?0:stats.seconds),time(stats.seconds).length);
    score(total,animated?0:stats.total,places);
    if(!animated)return;
    // At the standard ×0.5 rate aim for 2.6 s, bounded by one step per frame.
    const beat=visuals.motionMs(Math.max(6,Math.min(16,1300/Math.max(1,steps))));
    board.style.setProperty('--beat',beat+'ms');
    const clockStart=Math.max(0,steps-stats.seconds);
    let next=performance.now()+beat,index=0,amount=0,sum=0,seconds=0,progress=0;
    function tick(now){
      if(!container.contains(total))return;
      if(now>=next){
        next=Math.max(now,next+beat);
        while(index<rows.length&&!rows[index][1])index++;
        if(index<rows.length){
          const [node,value]=rows[index];
          if(!amount)node.parentNode.classList.add('counting');
          amount+=Math.sign(value);
          sum+=Math.sign(value);
          score(node,signed(amount),String(Math.abs(value)).length+1);
          if(amount===value){
            node.parentNode.classList.remove('counting');
            amount=0;index++;
          }
          score(total,progress+1===steps?stats.total:sum,places);
        }
        if(progress>=clockStart&&seconds<stats.seconds)score(clock,time(++seconds),time(stats.seconds).length);
        progress++;
      }
      if(progress<steps||seconds<stats.seconds)frame=requestAnimationFrame(tick);
      else play(total.parentNode,{backgroundColor:['#223c53','#39616a','#223c53']},440);
    }
    frame=requestAnimationFrame(tick);
  }
  window.Rewards={reset,gain,teamParty,victory,tally};
})();
