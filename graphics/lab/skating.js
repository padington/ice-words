// Standalone rehearsal. Every pose is sampled from the playhead, including ice spray.
(() => {
  'use strict';
  const $=id=>document.getElementById(id), clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=x=>{const p=clamp(x);return p*p*(3-2*p)};
  const wave=(x,a,b,c,d)=>smooth((x-a)/(b-a))*(1-smooth((x-c)/(d-c)));
  const end=252, start=28, brake=186, stop=228, pushEnd=174;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let mode='new',focus=false,frame=0,playing=false,last,raf;
  visuals.init();
  // Use the real SVG, gradients and pivots; only the practice surface differs.
  const make=id=>{
    const lane=$(id), actor=lane.querySelector('.actor');
    visuals.player(actor,'blue','9');
    const part=name=>actor.querySelector('.iw-'+name);
    return {lane,actor,camera:lane.querySelector('svg'),foot:part('foot'),lead:part('lead'),core:part('core'),
      body:part('body'),stick:part('stick'),spray:part('spray'),head:part('helmet').parentNode,
      shadow:part('stride').firstElementChild};
  };
  const old=make('old'),skater=make('new');
  // Pause the original glide and sample it directly. Each original push lasts 390 ms.
  visuals.classicGlide(old.actor,390);
  const original=old.actor.getAnimations({subtree:true});
  for(const a of original){a.pause();a.effect.updateTiming({fill:'both'})}
  const chips=Array.from({length:12},(_,i)=>{
    const dot=document.createElementNS($('tracks').namespaceURI,'circle');
    dot.setAttribute('r',.65+i%3*.5);dot.setAttribute('fill',i%3?'white':'#5eb5dd');
    skater.actor.insertBefore(dot,skater.actor.firstChild);return dot;
  });
  const track=Array.from({length:7},()=>{
    const path=document.createElementNS($('tracks').namespaceURI,'path');
    path.setAttribute('fill','none');path.setAttribute('stroke','#fff');path.setAttribute('stroke-width','2.2');
    path.setAttribute('stroke-linecap','round');$('tracks').append(path);return path;
  });
  const place=(r,x)=>{
    r.actor.setAttribute('transform',`translate(${x} 164) scale(1.48)`);
    const left=Math.max(0,Math.min(512,x-144));
    r.camera.setAttribute('viewBox',focus?`${left} 32 288 155`:'0 0 800 220');
  };
  // Same easing as #figures > g in arena.css, evaluated on the longer test lane.
  function classic(t){
    const cubic=(a,b,u)=>3*u*(1-u)*((1-u)*a+u*b)+u*u*u;
    let lo=0,hi=1;
    for(let i=0;i<18;i++){
      const mid=(lo+hi)/2;
      if(cubic(.22,.35,mid)<t)lo=mid;else hi=mid;
    }
    return cubic(.68,1,(lo+hi)/2);
  }
  // Integrate a smooth acceleration ramp, constant coast and smooth braking.
  function position(f){
    const t=clamp((f-start)/(stop-start)),a=+$('ramp').value/100,b=(stop-brake)/(stop-start);
    const integral=u=>u*u*u*(1-u*.5);
    const distance=1-(a+b)*.5;
    const travelled=t<a?a*integral(t/a):t>1-b?distance-b*integral((1-t)/b):t-a*.5;
    return 86+628*travelled/distance;
  }
  function phaseData(){
    const step=(pushEnd-start)/+$('pace').value;
    return [[0,'Стойка','Вес между коньками, руки свободны.'],[9,'Подсед','Колени сгибаются, плечи уходят вперёд.'],
      [start,'Толчок','Один конёк разворачивается и отталкивается от льда.'],[start+.34*step,'Накат','Ноги разгибаются, корпус поднимается. К центру льда стойка становится выше.'],
      [start+.59*step,'Возврат','Свободная нога поднимается и возвращается под корпус.'],[start+.84*step,'Смена опоры','Плечи и таз смещаются к следующему толчку.'],
      [brake,'Торможение','Лезвия разворачиваются, корпус продолжает движение по инерции.'],[stop,'Баланс','Ноги выпрямляются, корпус мягко возвращается в стойку.']];
  }
  function pose(f){
    const count=+$('pace').value,span=(pushEnd-start)/count;
    const cycle=clamp((f-start)/(pushEnd-start))*count;
    const i=Math.min(count-1,Math.floor(cycle)),t=cycle-i,side=i%2===0?1:-1;
    const contact=wave(t,0,.32,.47,.9),lift=wave(t,.35,.6,.63,.92);
    const active=wave(f,9,start-6,pushEnd,brake+10),turn=wave(f,brake-5,brake+14,stop-6,stop+10);
    const sway=side*Math.sin(Math.PI*t)*active,lean=wave(f,12,48,160,stop);
    const depth=+$('depth').value/100;
    // Rise into the glide at mid-ice, independent of cadence and acceleration.
    const x=position(f),rise=smooth((x-230)/175);
    const extension=wave(t,.12,.48,.56,.96);
    const load=active*(1-.72*extension)*(1-.79*rise)*(.83+.17*(1-smooth((f-start)/span)));
    const dip=(3+9*depth)*load+(4+4*depth)*turn+1.5*wave(f,stop,stop+6,stop+8,end);
    const crouch=depth*load;
    place(skater,x);
    const joints=visuals.skatePose({side,contact,lift,crouch,dip,sway,lean,rise,turn});
    skater.foot.style.transformOrigin='-17px 1px';
    skater.lead.style.transformOrigin='12px 4px';
    for(const [name,transform] of Object.entries(joints))skater[name].style.transform=transform;
    skater.shadow.setAttribute('rx',44-4*contact+turn*4);
    skater.shadow.setAttribute('cx',-3+sway*3);
    const spray=wave(t,.12,.24,.29,.53),snow=wave(f,brake+2,brake+14,stop-11,stop+6);
    skater.spray.style.opacity=Math.max(spray*.88,snow);
    chips.forEach((dot,j)=>{
      const braking=f>=brake;
      const progress=braking?(f-brake)/48:(t-.10)/.58;
      const p=clamp(progress-j*.012);
      dot.style.opacity=.92*Math.sin(Math.PI*p)*(braking?1:.7);
      dot.setAttribute('cx',-12-p*(28+(j*17)%42));
      dot.setAttribute('cy',1-4*p*(1-p)*(3+(j*13)%14)*(braking?1.7:.8));
    });
    skater.spray.style.transform=`translate(${-t*15-9*snow}px,1px) scale(${.7+snow*.68},${.8+snow*1.45})`;
    track.forEach((line,j)=>{
      const age=cycle-j;
      line.style.opacity=age>0&&age<1.85?.9*(1-smooth((age-.55)/1.3)):0;
      if(age<=0||age>=1.85)return;
      const from=position(start+j*span)-12,to=position(start+(j+Math.min(age,.95))*span)-12;
      const y=j%2?168:164;
      line.setAttribute('d',`M${from} ${y} Q${(from+to)/2} ${y+(j%2?-8:8)} ${to} ${y}`);
    });
    if(f<9)return 0;if(f<start)return 1;if(f>=stop)return 7;if(f>=brake)return 6;
    return f>=pushEnd?3:t<.34?2:t<.59?3:t<.84?4:5;
  }
  const phaseButtons=phaseData().map(([,name],i)=>{
    const b=document.createElement('button');b.textContent=name;
    b.onclick=()=>{const data=phaseData();seek(i===1?start-3:Math.round((data[i][0]+(data[i+1]?.[0]??end))/2))};
    $('phases').append(b);return b;
  });
  function draw(){
    const f=frame;
    if(mode!=='new'){
      place(old,86+628*classic(clamp((f-start)/(stop-start))));
      for(const a of original)a.currentTime=f<=start||f>=stop?0:((f-start)*1000/60)%390;
    }
    const phase=mode==='old'?-1:pose(f);
    if(phase!==draw.phase){
      phaseButtons.forEach((b,i)=>b.setAttribute('aria-current',String(i===phase)));
      $('caption').textContent=phase<0?'Игровая кривая разгона и исходный шаг на удлинённой дистанции.':phaseData()[phase][2];
      draw.phase=phase;
    }
    $('seek').value=Math.round(f);
    $('clock').textContent=`${(f/60).toFixed(2).replace('.',',')} с · ${Math.round(f)} / ${end}`;
  }
  function tick(now){
    frame+=Math.max(0,Math.min(now-last,80))*.06*+$('speed').value;last=now;
    if(frame>=end){
      if(!$('loop').checked){seek(end);return}
      frame%=end;
    }
    draw();raf=requestAnimationFrame(tick);
  }
  function play(on){
    cancelAnimationFrame(raf);playing=on;
    $('toggle').textContent=on?'Пауза':'Старт';
    if(on){if(frame>=end)frame=0;last=performance.now();raf=requestAnimationFrame(tick)}
  }
  function seek(f){play(false);frame=Math.max(0,Math.min(end,f));draw()}
  function layout(){
    const both=mode==='both',split=both&&focus&&innerWidth>=700,h=focus?430:220;
    $('runway').setAttribute('viewBox',`0 0 ${split?1606:800} ${both&&!split?2*h+6:h}`);
    for(const [id,r] of [['new',skater],['old',old]]){
      r.lane.style.display=both||mode===id?'':'none';
      r.camera.setAttribute('height',h);
      r.lane.setAttribute('transform',`translate(${id==='new'&&split?806:0} ${id==='new'&&both&&!split?h+6:0})`);
    }
    document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    $('focus').setAttribute('aria-pressed',String(focus));
    for(const el of [...phaseButtons,$('depth'),$('ramp'),$('pace')])el.disabled=mode==='old';
    draw();
  }
  window.addEventListener('resize',layout);
  for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;layout()};
  $('focus').onclick=()=>{focus=!focus;layout()};
  $('seek').oninput=()=>seek(+$('seek').value);
  $('toggle').onclick=()=>play(!playing);
  $('restart').onclick=()=>{seek(0);play(true)};
  $('back').onclick=()=>seek(Math.round(frame)-1);$('next').onclick=()=>seek(Math.round(frame)+1);
  $('depth').oninput=$('ramp').oninput=$('pace').oninput=()=>{
    $('depthText').textContent=$('depth').value+'%';
    $('rampText').textContent=(+$('ramp').value/30).toFixed(2).replace('.',',')+' с';
    $('paceText').textContent=(+$('pace').value*60/(pushEnd-start)).toFixed(1).replace('.',',')+' шаг/с';draw();
  };
  document.addEventListener('keydown',e=>{
    if(e.target.matches('input,select')||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();play(!playing)}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();seek(Math.round(frame)+(e.key==='ArrowLeft'?-1:1))}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)});
  reduce.addEventListener('change',()=>{if(reduce.matches)play(false)});
  const params=new URLSearchParams(location.search);
  if(['new','old','both'].includes(params.get('mode')))mode=params.get('mode');
  focus=params.has('zoom');
  $('ramp').oninput();layout();
  if(params.has('dip'))seek(start-3);else play(!reduce.matches);
})();
