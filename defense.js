// Workshop: standalone choreography. Never deal a card or write match state.
window.showDefenseDemo=function(cross){
  'use strict';
  const $=id=>document.getElementById(id);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelector('main').classList.add('sceneDemo');
  $('sceneControls').hidden=false;
  $('print').style.visibility='hidden';
  $('title').textContent='Локо • Полярные волки';
  $('disk').style.transition='none';
  visuals.fullRink();
  const scale=.75;
  const actors=['9','4','8','5','1','31'].map((number,i)=>{
    const g=document.createElementNS('http://www.w3.org/2000/svg','g');
    const home=i<2||i===4;
    visuals.player(g,i>=4?'keeper':home?'blue':'red',number,home);
    g.style.transition='none';
    $('figures').append(g);
    return {g,parts:Object.fromEntries(['body','foot','lead','core','head','stick','mitt'].map(k=>[k,g.querySelector('.iw-'+k)]))};
  });
  // t, red forward, red defender, blue interceptor, blue shooter.
  let intercept=true;
  // DEF-02: identical rush, then #4 either steps up or stays near the goal.
  // Hold the sticks on the passing lane until the puck reaches the midpoint.
  const rush=[
    [0, 510,135,253,161,477,88,424,230],
    [2, 426,151,215,154,352,80,330,225],
    [2.5,404,161,228,151,328,80,308,224],
    [3.1,381,172,260,152,326,80,306,224]
  ];
  const takeaway=[...rush,
    [4, 406,209,326,143,337,80,320,232],
    [5, 461,222,388,112,396,71,356,201],
    [7, 577,206,471,103,515,109,461,168]
  ];
  const shot=[...rush.slice(0,2),
    [2.5,404,161,206,144,328,80,308,224],
    [3.1,381,172,198,133,326,80,306,224],
    [3.7,366,177,192,126,322,81,302,222],
    [4.5,349,164,198,121,312,83,263,214],
    [5.1,341,159,202,118,306,85,259,213],
    [7, 322,155,206,125,296,88,249,210]
  ];
  const original=[
    [0,  360,103,260,222,541,156,475,234],
    [2,  533,102,414,227,598,141,509,224],
    [3,  574,112,443,222,552,168,512,244],
    [4,  586,107,395,201,486,149,452,247],
    [5,  527,101,331,175,411,113,384,238],
    [6,  461,106,284,161,352,91,338,231],
    [7.6,383,103,240,143,282,76,268,214],
    [8.2,365,98,219,144,275,78,264,215],
    [9.5,360,94,193,218,293,89,276,202],
    [11, 421,87,276,235,349,144,333,221],
    [13, 545,100,414,215,575,198,489,168]
  ];
  const originalPhases=[[0,'Атака «Локо» →'],[2.5,'Передача в центр'],[3,'Перехват!'],[4,'← Возвращаемся в защиту'],[7.6,'Бросок!'],[8.2,'Сейв!'],[9.5,'Подбор'],[11,'Контратака →']];
  const blend=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);
  function positions(t){
    const keys=cross?(intercept?takeaway:shot):original;
    let j=1;
    while(j<keys.length-1&&keys[j][0]<t)j++;
    const a=keys[j-1],b=keys[j],frame=blend(a,b,(t-a[0])/(b[0]-a[0]));
    const pos=[1,3,5,7].map(i=>frame.slice(i,i+2));
    if(cross){
      const slide=Math.min(1,Math.max(0,(t-2.5)/(intercept?1:1.8)));
      pos.push([153+slide*5,123+slide*(intercept?22:46)],[648,145+(pos[0][1]-140)*.15]);
      return pos;
    }
    // Remain in the crease. The home goalie tracks the pass, then sets for the shot.
    pos.push([150+8*Math.min(1,Math.max(0,(t-3)/3)),t<5?145+(pos[2][1]-140)*.12:141+25*Math.min(1,(t-5)/2.4,Math.max(0,(11-t)/2))]);
    pos.push([647+6*Math.min(1,Math.max(0,t-3)),146+(pos[0][1]-140)*.23]);
    return pos;
  }
  const end=(cross?shot:original).at(-1)[0];
  const passes=[[2.5,3,0,2],[5,6,2,3],[7.6,8.2,3,4],[8.55,9.5,4,1],[11,12,1,0]];
  const stealPasses=[[2.5,3.1,2,1],[5,6,1,0]];
  const shotPasses=[[2.5,3.7,2,3],[4.5,5.1,3,4]];
  const lead=[[0,'Два в одного'],[2.5,'Пас на пятак']];
  const stealPhases=[...lead,[3.1,'Перехват № 4!'],[5,'Контратака →']];
  const shotPhases=[...lead,[3.7,'Пас прошёл'],[4.5,'Бросок!'],[5.1,'Сейв!']];
  // Puck paths are anchored to the actual stick, including during turns.
  function render(t){
    const pos=positions(t);
    actors.forEach(({g,parts},i)=>{
      const [x,y]=pos[i];
      visuals.place(g,x,y,scale);
      const right=i===4 || (i<4&&(cross
        ? (i===1 || (intercept&&t>=3.4))
        : (i<2?t<3.15||t>=8.45:t>=9.5)));
      RinkTurn.faceDefender(g,right);
      if(i>=4){
        const save=i===4&&!(cross&&intercept)?Math.max(0,1-Math.abs(t-(cross?5.2:8.3))/.58):0;
        parts.body.style.transform=`translateY(${save*6}px)`;
        parts.mitt.style.transform=`rotate(${-24*save}deg)`;
        return;
      }
      const p=t*2.7+i, push=Math.sin(p*Math.PI),load=Math.abs(push);
      const pose=visuals.skatePose({side:push>0?1:-1,contact:load,lift:load*.55,crouch:.3*load,dip:4*load,sway:push*.5,lean:.45,rise:.6,turn:0});
      for(const name in pose)parts[name].style.transform=pose[name];
    });
    // Batch transform reads after all joint updates. No layout reads between actors.
    const inverse=$('ice').getCTM().inverse();
    const tips=actors.map(({parts},i)=>{
      if(i>=4)return visuals.contact(...pos[i],15,-5,scale);
      const blade=parts.stick.querySelector('.iw-blade');
      const m=inverse.multiply(blade.getCTM());
      const point=new DOMPoint(36,3).matrixTransform(m);
      return visuals.unproject(point.x,point.y);
    });
    // Start and end a pass while both sticks have a stable facing.
    const path=cross?(intercept?stealPasses:shotPasses):passes;
    const phases=cross?(intercept?stealPhases:shotPhases):originalPhases;
    let disc=tips[path[0][2]];
    for(const [a,b,from,to] of path){
      if(t<a)break;
      disc=blend(tips[from],tips[to],Math.min(1,(t-a)/(b-a)));
    }
    visuals.place($('disk'),...disc,scale);
    const label=phases.filter(([start])=>start<=t).at(-1)[1];
    if($('status').textContent!==label)$('status').textContent=label;
    const counter=`${Math.floor(t)} / ${end} с`;
    if($('count').textContent!==counter)$('count').textContent=counter;
    timeline.value=t;
  }
  const controls=$('sceneControls');
  const pause=document.createElement('button'),timeline=document.createElement('input');
  timeline.type='range';timeline.min=0;timeline.max=end;timeline.step=.01;
  timeline.setAttribute('aria-label','Позиция в розыгрыше');
  timeline.style.cssText='width:100%;height:36px;accent-color:var(--mint)';
  pause.style.minWidth='130px';
  controls.after(timeline);
  $('sceneReplay').before(pause);
  let time=0,frame,last;
  function stop(){cancelAnimationFrame(frame);frame=0;pause.textContent='▶ Смотреть'}
  function tick(now){
    time=Math.min(end,time+Math.max(0,now-last)/1000);last=now;render(time);
    if(time===end)stop();else frame=requestAnimationFrame(tick);
  }
  function play(){stop();if(time===end)time=0;last=performance.now();pause.textContent='Ⅱ Пауза';frame=requestAnimationFrame(tick)}
  pause.onclick=()=>frame?stop():play();
  timeline.oninput=()=>{stop();time=Number(timeline.value);render(time)};
  $('sceneReplay').onclick=()=>{time=0;play()};
  if(cross){
    const compare=document.createElement('button');
    compare.id='comparePass';
    compare.textContent='А если пас пройдёт?';
    compare.onclick=()=>{
      intercept=!intercept;
      compare.textContent=intercept?'А если пас пройдёт?':'Как перехватить пас?';
      stop();time=0;render(time);if(!reduce.matches)play();
    };
    document.querySelector('main .grid').after(compare);
  }
  render(0);stop();if(!reduce.matches)play();
};
