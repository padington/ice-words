(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const phases = {hold:'Контроль',carry:'Ведение',pass:'Пас',receive:'Приём',shot:'Бросок',rebound:'Отскок',save:'Сейв',goal:'Гол'};
  let source, frames = [], cursor = -1, rate = .5, playing = false, raf, position, previousTime;
  const seconds = t => (t/1000).toFixed(2).replace('.',',')+' с';

  // One SVG mirror per take. Only store reversible edits, not a deep copy per frame.
  function apply([node,key,before,after],forward){
    const value = forward ? after : before;
    if(key === null) node.replaceChildren(...value);
    else if(value === null) node.removeAttribute(key);
    else node.setAttribute(key,value);
  }
  function recorder(ice,win){
    const mirror = new WeakMap(), dirty = new Map();
    function copy(node){
      if(!mirror.has(node)){
        const clone = document.importNode(node,false);
        mirror.set(node,clone);
        for(const child of node.childNodes) clone.appendChild(copy(child));
      }
      return mirror.get(node);
    }
    $('screen').prepend(copy(ice));
    function mark(node,key){
      if(!dirty.has(node)) dirty.set(node,new Set());
      dirty.get(node).add(key);
    }
    const observer = new MutationObserver(records => {
      for(const r of records) mark(r.target,r.attributeName);
    });
    observer.observe(ice,{subtree:true,attributes:true,childList:true});
    let last = new Set();
    function sample(){
      // WAAPI and transitions do not change attributes. Freeze their rendered pose,
      // then restore the underlying style on the first frame after an animation.
      const active = new Set(ice.getAnimations({subtree:true}).map(a=>a.effect?.target).filter(Boolean));
      for(const n of last) mark(n,'style');
      for(const n of active) mark(n,'style');
      last = active;
      const edits = [];
      for(const [node,keys] of dirty){
        if(!ice.contains(node)) continue;
        const dst = copy(node);
        for(const key of keys){
          const old = key===null ? [...dst.childNodes] : dst.getAttribute(key);
          let value = key===null ? Array.from(node.childNodes,copy) : node.getAttribute(key);
          if(key==='style' && active.has(node)){
            const style = win.getComputedStyle(node);
            value = `${value||''};transform:${style.transform};opacity:${style.opacity};transform-origin:${style.transformOrigin}`;
          }
          if(old===value) continue;
          const edit = [dst,key,old,value];
          edits.push(edit);
          apply(edit,true);
        }
      }
      dirty.clear();
      return edits;
    }
    return {sample,stop:()=>observer.disconnect()};
  }

  function measure(ice,win,t){
    const disk = ice.querySelector('#disk'), puck = ice.querySelector('#dribble') || disk;
    const m = ice.getScreenCTM().inverse().multiply(puck.getScreenCTM());
    const snap = win.PuckEngine?.snapshot();
    const engine = Number.isFinite(snap?.x) && Number.isFinite(snap?.y);
    const [x,y] = engine ? [snap.x,snap.y] : win.visuals.unproject(m.e,m.f);
    const z = engine ? snap.z : null;
    const behind = disk.compareDocumentPosition(ice.querySelector('#figures')) & Node.DOCUMENT_POSITION_FOLLOWING;
    const layer = snap?.layer ?? (behind ? 'За игроками' : 'Спереди');
    const prev = frames.at(-1);
    const speed = prev && t>prev.t ? Math.hypot(x-prev.x,y-prev.y,(z??0)-(prev.z??0))*1000/(t-prev.t) : null;
    return {t,x,y,z,px:m.e,py:m.f,layer,speed,phase:snap?.phase};
  }
  function display(){
    const f = frames[cursor];
    $('seek').max = frames.length-1;
    $('seek').value = cursor;
    $('clock').textContent = seconds(f.t)+' / '+seconds(frames.at(-1).t);
    $('frame').textContent = `Кадр ${cursor+1} из ${frames.length}`;
    $('phase').textContent = phases[f.phase] || '—';
    $('contact').textContent = ({hold:'Крюк',carry:'Крюк',receive:'Приём',save:'Вратарь'})[f.phase] || (f.phase?'Нет':'—');
    $('speed').textContent = f.speed===null ? '—' : Math.round(f.speed);
    $('coords').textContent = [f.x,f.y,f.z].map(v=>Number.isFinite(v)?Math.round(v):'—').join(' / ');
    $('depth').textContent = ({front:'Спереди',field:'За игроками',net:'В воротах'})[f.layer] || f.layer;
    $('note').textContent = f.phase ? 'Контакт по фазе движения · Скорость в координатах льда за секунду записи.' : 'Проекция SVG на лёд · Без данных движка фаза, контакт и высота неизвестны.';
    $('trace').setAttribute('viewBox',$('ice').getAttribute('viewBox'));
    $('ring').setAttribute('visibility','visible');
    $('ring').setAttribute('cx',f.px);
    $('ring').setAttribute('cy',f.py);
    $('trail').setAttribute('points',frames.slice(0,cursor+1).map(p=>`${p.px.toFixed(1)},${p.py.toFixed(1)}`).join(' '));
  }
  function seek(index){
    const target = Math.max(0,Math.min(frames.length-1,index));
    while(cursor>target){
      const edits = frames[cursor--].edits;
      for(let i=edits.length-1;i>=0;i--) apply(edits[i],false);
    }
    while(cursor<target) for(const edit of frames[++cursor].edits) apply(edit,true);
    display();
  }
  function pause(){
    playing = false;
    cancelAnimationFrame(raf);
    $('play').textContent = 'Пуск';
  }
  function play(){
    if(cursor===frames.length-1) seek(0);
    playing = true;
    $('play').textContent = 'Пауза';
    position = frames[cursor].t;
    previousTime = performance.now();
    function tick(now){
      position += (now-previousTime)*rate;
      previousTime = now;
      let i = cursor;
      while(frames[i+1]?.t<=position) i++;
      if(i!==cursor) seek(i);
      if(i===frames.length-1) pause();
      else raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
  }
  function equip(){
    source.contentWindow.Equipment.apply({pucks:+$('pucks').value,sticks:+$('sticks').value},$('ice'));
  }
  function controls(enabled){
    for(const id of ['seek','prev','play','next','pucks','sticks']) $(id).disabled = !enabled;
  }
  function record(win){
    const doc = win.document, ice = doc.getElementById('ice');
    for(const kind of ['pucks','sticks']){
      if($(kind).length) continue;
      $(kind).add(new Option('Стандартная','-1'));
      win.Equipment.stock[kind].names.forEach((name,i)=>$(kind).add(new Option(name,i)));
    }
    if(!$('attacks').children.length) win.Attack.plays.forEach(([name],i)=>$('attacks').append(new Option(`${i+1} · ${name}`,i)));
    const scene = $('scene').value, attack = /^\d$/.test(scene);
    if(!attack) doc.getElementById('replay').click();
    const tape = recorder(ice,win);
    $('state').textContent = '● Запись';
    const start = performance.now(), limit = attack ? 18000 : scene==='bullit' ? 5800 : 1950;
    let end = limit, changes = 0;
    function capture(now){
      const t = now-start;
      if(frames.length && t-frames.at(-1).t<15){raf=requestAnimationFrame(capture);return}
      const f = measure(ice,win,t);
      f.edits = tape.sample();
      changes += f.edits.length;
      frames.push(f);
      cursor++;
      display();
      if(attack && doc.getElementById('banner').textContent.includes('ГОЛ')) end=Math.min(end,t+650);
      if(t<end && frames.length<900 && changes<60000){raf=requestAnimationFrame(capture);return}
      tape.stop();
      $('state').textContent = t<end || (attack && end===limit) ? 'Лимит записи' : 'Повтор';
      controls(true);
      seek(0);
      equip();
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)play();
    }
    capture(start);
  }
  const route=new URLSearchParams(location.search).get('bullit');
  function load(){
    pause();
    controls(false);
    frames=[];
    cursor=-1;
    $('ice')?.remove();
    $('trail').removeAttribute('points');
    $('ring').setAttribute('visibility','hidden');
    $('state').textContent = 'Подключение…';
    source?.remove();
    const iframe = source = document.createElement('iframe');
    iframe.id='source';
    iframe.tabIndex=-1;
    iframe.setAttribute('aria-hidden','true');
    const scene = $('scene').value;
    iframe.onload = ()=>{
      if(iframe!==source) return;
      if(!iframe.contentDocument?.getElementById('ice')){
        $('state').textContent='Откройте через HTTP';
        return;
      }
      record(iframe.contentWindow);
    };
    const variant=scene==='bullit'&&route?'&bullit='+encodeURIComponent(route):'';
    iframe.src = /^\d$/.test(scene) ? `index.html#attack-demo=${scene}` : `animations.html?scene=${scene}&speed=1${variant}`;
    document.body.append(iframe);
  }
  $('scene').onchange = $('again').onclick = load;
  $('pucks').onchange = $('sticks').onchange = equip;
  $('play').onclick = ()=>playing ? pause() : play();
  $('seek').oninput = ()=>{pause();seek(+$('seek').value)};
  $('prev').onclick = ()=>{pause();seek(cursor-1)};
  $('next').onclick = ()=>{pause();seek(cursor+1)};
  $('pathToggle').onclick = function(){
    const show = this.getAttribute('aria-pressed')!=='true';
    this.setAttribute('aria-pressed',show);
    $('trace').style.display=show?'':'none';
  };
  for(const button of $('rates').children) button.onclick=()=>{
    rate=+button.dataset.rate;
    for(const item of $('rates').children) item.setAttribute('aria-pressed',item===button);
  };
  if(route)$('scene').value='bullit';
  load();
})();
