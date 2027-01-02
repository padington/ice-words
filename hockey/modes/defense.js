// Shared playhead: the workshop owns its timeline, the game owns its answers.
window.showDefenseDemo=function(scene,live){
  'use strict';
  const $=id=>document.getElementById(id);
  const cross=scene==='#cross-pass',block=scene==='#block-shot';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  if(!live){
    document.querySelector('main').classList.add('sceneDemo');
    $('sceneControls').hidden=false;
    $('print').style.visibility='hidden';
    $('title').textContent='Локо • Полярные волки';
  }
  $('disk').style.transition='none';
  visuals.fullRink();
  const scale=visuals.playerScale??1;
  const homeLine=70,awayLine=730,goalX=homeLine-24;
  // Open the passing lanes in proportion to the longer sticks. Ease off
  // in the far zone so the winger stays clear of the visiting keeper.
  const lane=x=>x+(Math.min(x,520)-340)/3;
  const {anchor,sample}=PuckEngine;
  // The play supplies the release/arrival times and the rig's exact tips.
  // A held stick before release isn't an airborne shot.
  function flight(a,b,u,kind='pass'){
    return u<=0?anchor(a):sample(a,b,u,kind);
  }
  const actors=['9','4','8','5','1','31'].map((number,i)=>{
    const g=document.createElementNS('http://www.w3.org/2000/svg','g');
    const home=i<2||i===4;
    visuals.player(g,i>=4?'keeper':home?'blue':'red',number,home);
    if(live)live.dress(g,number,home,i>=4);
    RinkTurn.faceDefender(g,i<=4);
    if(i<4){
      g.querySelector('.iw-foot').style.transformOrigin='-14px 1px';
      g.querySelector('.iw-lead').style.transformOrigin='15px 4px';
    }
    g.style.transition='none';
    $('figures').append(g);
    return {g,parts:Object.fromEntries(['body','foot','lead','core','head','stick','mitt','grip','left-pad','right-pad','blade'].map(k=>[k,g.querySelector('.iw-'+k)]))};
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
  // DEF-05. Same rush and passing lane. #4 takes away the pass, #1 the near post.
  // #9 can recover from behind if the first line is beaten.
  const twoOnOne=scene==='#two-on-one';
  // The backchecker skates closest to the near boards, in front of the shooter.
  if(twoOnOne)$('figures').append(actors[0].g);
  const approach=[
    [0,  625,232,354,143,501,91,473,233],
    [1.8,489,237,275,141,398,88,384,229],
    [3.4,386,243,218,133,324,92,313,223]
  ];
  // On all three breakouts #8 leads on the far wing, #5 trails below #4.
  // Only off-puck routes change: keep both ends of the outlet pass fixed.
  const exit=[
    [7.6,412,224,315,129,383,78,297,231],
    [8.5,484,212,371,119,438,74,362,224],
    [10, 574,184,468,108,535,82,462,215]
  ];
  const cutLane=[...approach,
    [4,  377,244,255,158,319,93,307,221],
    [5.5,371,230,304,145,367,82,251,226],...exit];
  const through=[...approach,
    [4,  372,246,206,127,319,93,307,221],
    [4.6,346,248,199,123,308,92,291,220]];
  const backcheck=[...through,
    [5.3,278.6,246,197,123,297,91,249,216],
    [6.3,310,247,200,128,291,86,225,222],...exit];
  const rescue=[...through,
    [5.3,340,242,197,123,297,91,249,216],
    [5.9,332,234,193,120,282,87,235,213],
    [6.6,337,231,201,133,293,78,248,225],...exit];
  const rushTracks={cut:cutLane,chase:backcheck,save:rescue};
  const rushEvents={
    cut:[[4,'Перехват № 4!']],
    chase:[[4.6,'№ 9 догоняет'],[5.3,'Сорвал бросок!'],[6.3,'Подбор № 4']],
    save:[[4.6,'Пас прошёл'],[5.3,'Бросок!'],[5.9,'Сейв!'],[6.6,'Подбор № 4']]
  };
  function rushPlay(t,tips){
    const events=[[0,'Два в одного'],[3.4,'Пас на дальнюю'],...rushEvents[outcome],
      [7.6,'Первый пас →'],[8.5,'Контратака →']];
    const label=events.filter(([start])=>start<=t).at(-1)[1];
    let disc;
    if(t<4 || (outcome!=='cut'&&t<4.6)){
      // Same pass speed up to the interception point on every replay.
      disc=flight(tips[2],tips[3],ramp(t,3.4,4.6));
    }else if(outcome==='chase'&&t<6.3){
      const loose=[lane(192),174];
      disc=t<5.75?flight(tips[3],loose,ramp(t,5.3,5.75),'rebound'):flight(loose,tips[1],ramp(t,5.75,6.3));
    }else if(outcome==='save'&&t<6.6){
      disc=t<=5.9?flight(tips[3],tips[4],ramp(t,5.3,5.9),'block')
        :flight(tips[4],tips[1],ramp(t,5.9,6.6));
    }else disc=flight(tips[1],tips[0],ramp(t,7.6,8.5));
    return {disc,label};
  }
  // DEF-06. Equipment targets are points on the moving rig, not fixed ice marks.
  const saves=scene==='#keeper-saves';
  const techniques={
    glove: ['Ловушка','Верхний угол','Поймал!','mitt',33,-16],
    blocker: ['Блин','Бросок в сторону блина','Отбил блином!','grip',19,-13],
    butterfly: ['Бабочка','Бросок низом','Щиток!','right-pad',12,-5],
    slide: ['От штанги к штанге','Поперечный пас','Успел к штанге!','right-pad',12,-5],
    challenge: ['Один на один','Выход навстречу','Закрыл угол!','blade',32,1]
  };
  const requested=new URLSearchParams(location.search).get('save');
  const saveId=Object.hasOwn(techniques,requested)?requested:'glove';
  const saveTrack=[
    [0,  492,115,287,207,448,93,397,239],
    [2,  399,108,235,216,344,89,336,233],
    [3.2,358,98,206,216,290,99,294,226],
    [3.9,344,97,202,214,283,100,287,226],
    [5.1,363,96,206,221,278,103,304,207],
    [6,  403,91,280,225,324,146,353,212],
    [7,  480,95,369,217,398,146,434,217],
    [8,  569,109,447,201,488,159,504,230]
  ];
  function keeperPositions(t,pos){
    const attack=ramp(t,0,3.2),reset=ramp(t,3.9,5.4);
    const low=outcome==='blocker'||outcome==='butterfly';
    let x=homeLine+25,y=141;
    if(outcome==='slide'){
      y=114+56*ramp(t,2.2,3.75);
      pos[1][1]-=108*ramp(t,0,2)*(1-ramp(t,3.95,5.1));
    }else if(outcome==='challenge'){
      x+=51*ramp(t,1.4,3.55);
      pos[2]=blend(pos[2],[lane(268),142],attack*(1-reset));
    }else{
      pos[2][1]+=low?62*attack*(1-reset):0;
      y+=low?17*attack:-17*attack;
    }
    // Leave the shooter and the returning winger in separate lanes.
    pos[0][0]+=48*attack*(1-reset);
    pos.push(blend([x,y],[homeLine+25,143],reset),[awayLine-24,143+(pos[0][1]-140)*.18]);
  }
  function keeperPose(t,parts){
    const reach=ramp(t,3.2,3.84)*(1-ramp(t,4.2,5.05));
    const drop=['butterfly','slide','challenge'].includes(outcome)?reach:0;
    const high=outcome==='glove'?reach:0;
    const block=outcome==='blocker'?reach:0;
    const push=outcome==='slide'?Math.sin(Math.PI*ramp(t,2.2,3.75)):0;
    const pose=(joint,x,y,a)=>parts[joint].style.transform=`translate(${x}px,${y}px) rotate(${a}deg)`;
    pose('core',5*drop,13*drop,12*drop+8*push+5*high);
    pose('mitt',8*high-24*block-7*drop,-12*drop-13*high-19*block,-53*high-20*block-30*drop);
    pose('stick',14*block,-6*block,4*drop-9*block);
    for(const side of [-1,1]){
      pose(side<0?'left-pad':'right-pad',side*(9*drop+4*push),6*drop,-side*(65*drop+22*push));
    }
  }
  function keeperPlay(t,tips,inverse){
    const [,before,after,joint,x,y]=techniques[outcome];
    const target=actors[4].parts[joint];
    const hit=new DOMPoint(x,y).matrixTransform(inverse.multiply(target.getCTM()));
    const contact=visuals.unproject(hit.x,hit.y);
    const slide=outcome==='slide',hold=outcome==='glove'?4.55:3.96;
    const shooter=slide?tips[3]:tips[2];
    let disc;
    if(t<3.2)disc=slide?flight(tips[2],tips[3],ramp(t,2,2.95)):anchor(shooter);
    else if(t<3.9)disc=flight(shooter,contact,ramp(t,3.2,3.9),'block');
    else if(t<hold)disc=anchor(contact,'save');
    else if(t<5.1)disc=flight(contact,tips[1],ramp(t,hold,5.1));
    else disc=flight(tips[1],tips[0],ramp(t,6,7));
    const label=t<3.2?before:t<3.9?'Бросок!':t<5.1?after:t<6?'Подбор № 4':t<7?'Первый пас →':'Контратака →';
    return {disc,label};
  }
  let outcome=live?.variant??(saves?saveId:twoOnOne?'cut':'block');
  // DEF-03: the puck is loose after the block. No possession until #4 recovers.
  const windup=[
    [0,369,105,199,111,365,194,270,78],
    [1.5,336,126,196,118,302,173,261,78]
  ];
  const recovery=[...windup,
    [2.5,321,123,198,150,268,160,255,77],
    [3.2,315,120,198,150,269,159,253,78],
    [4,341,110,206,187,290,155,263,76],
    [4.7,370,109,219,224,322,157,275,76],
    [6,421,100,311,229,375,163,340,74],
    [7,478,93,365,221,420,173,391,76],
    [9,588,109,465,215,528,190,483,80]
  ];
  const unblocked=[...windup,
    [2.5,321,123,188,103,268,160,255,77],
    [3.2,315,120,188,103,269,159,253,78],
    [5,347,135,193,107,273,166,274,84]
  ];
  const blockPhases=[[0,'Бросок от синей'],[2.9,'Блок № 4!'],[3.3,'Шайба свободна'],[4.7,'Подбор № 4'],[6,'Первый пас →'],[7,'Контратака →']];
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
  // DEF-04. Keep both blades together at 2.8 s, not the skaters' centres.
  // The two routes differ before contact and during recovery, not just in y.
  const duel=scene==='#poke-check'||scene==='#board-battle';
  const boards=scene==='#board-battle';
  const duelKeys=boards?[
    [0, 424,101,303,138,473,171,382,74],
    [1.5,386,95,270,173,361,213,319,76],
    [2.4,369,94,254,212,321,238,293,82],
    [2.8,365,95,251,225,306,242,283,85],
    [3.3,370,101,239,229,295,241,281,87],
    [4.2,403,110,216,238,310,208,306,91],
    [5.5,456,121,324,238,365,168,353,78],
    [6.5,515,118,395,208,420,145,392,72],
    [8,591,104,485,183,529,150,463,78]
  ]:[
    [0, 398,223,218,133,492,104,405,74],
    [1.5,352,222,238,146,391,126,335,75],
    [2.4,332,221,253,153,347,146,292,80],
    [2.8,329,217,260,154,328,153,278,81],
    [3.3,340,217,270,167,330,144,270,82],
    [4.2,394,225,316,191,344,118,281,73],
    [5.5,473,215,390,146,406,85,344,79],
    [6.5,530,203,439,126,466,96,393,81],
    [8,597,164,493,108,542,88,453,76]
  ];
  const duelPhases=[
    [0,boards?'К борту!':'Выход один в один'],
    [2.8,boards?'Борьба у борта':'Выбил шайбу!'],
    [3.4,boards?'Вдоль борта':'Шайба свободна'],
    [4.2,'Подбор № 4'],[5.5,'Первый пас →'],[6.5,'Контратака →']
  ];
  function duelPose(pose,t,i){
    const reach=ramp(t,2.15,2.8)*(1-ramp(t,2.8,3.55));
    if(i===1){
      pose.core+=` rotate(${reach*(boards?17:23)}deg)`;
      pose.body+=` translateX(${reach*(boards?1:6)}px)`;
      // Extend in blade space after the turn, so both tips meet at the poke.
      pose.stick+=` translateX(${reach*(boards?2:6)}px) rotate(${boards?reach*20:0}deg) translate(${reach*(boards?6.4:5.2)}px,${reach*(boards?4.6:-1.3)}px)`;
    }else if(i===2){
      const recoil=ramp(t,2.8,3.05)*(1-ramp(t,3.05,3.8));
      pose.core+=` rotate(${-14*recoil}deg)`;
      pose.stick+=` rotate(${-23*recoil}deg)`;
    }
  }
  function duelPuck(t,tips){
    if(t<=2.8)return anchor(tips[2]);
    // A short loose puck along the yellow line, or a diagonal poke into space.
    // Release at the 2.8 s tip, independent of the subsequent recoil.
    const start=boards?[258.19,244.95]:[287.46,156.15];
    const loose=boards?[lane(246),246]:[lane(350),194];
    if(t<3.8)return flight(start,loose,1-(3.8-t)**2,'rebound');
    if(t<4.2)return flight(loose,tips[1],ramp(t,3.8,4.2));
    return flight(tips[1],tips[0],ramp(t,5.5,6.5));
  }
  const track=()=>{
    if(saves)return saveTrack;
    if(twoOnOne)return rushTracks[outcome];
    if(duel)return duelKeys;
    if(block)return outcome==='block'?recovery:unblocked;
    if(cross)return intercept?takeaway:shot;
    return original;
  };
  const ramp=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
  function positions(t){
    const keys=track();
    let j=1;
    while(j<keys.length-1&&keys[j][0]<t)j++;
    const a=keys[j-1],b=keys[j],u=(t-a[0])/(b[0]-a[0]);
    const pos=[1,3,5,7].map(i=>blend([lane(a[i]),a[i+1]],[lane(b[i]),b[i+1]],u));
    if(saves){keeperPositions(t,pos);return pos}
    if(twoOnOne){
      const slide=ramp(t,3.4,outcome==='cut'?4.4:5.4);
      const y=121+slide*(outcome==='cut'?22:48)-23*ramp(t,6,8);
      pos.push([homeLine+25,y],[awayLine-24,141+(pos[0][1]-140)*.15]);
      return pos;
    }
    if(duel){
      const watch=blend(pos[2],pos[1],ramp(t,2.8,4.2));
      pos.push([homeLine+26,144+(watch[1]-140)*.21],[awayLine-24,144+(pos[0][1]-140)*.19]);
      return pos;
    }
    if(block){
      const slide=ramp(t,2.5,3.2);
      const y=outcome==='goal'?128-9*slide:136+24*slide-14*ramp(t,5,8);
      pos.push([homeLine+22,y],[awayLine-24,145+(pos[0][1]-140)*.17]);
      return pos;
    }
    if(cross){
      const slide=Math.min(1,Math.max(0,(t-2.5)/(intercept?1:1.8)));
      pos.push([homeLine+25+slide*5,123+slide*(intercept?22:46)],[awayLine-24,145+(pos[0][1]-140)*.15]);
      return pos;
    }
    // Remain in the crease. The home goalie tracks the pass, then sets for the shot.
    pos.push([homeLine+22+8*Math.min(1,Math.max(0,(t-3)/3)),t<5?145+(pos[2][1]-140)*.12:141+25*Math.min(1,(t-5)/2.4,Math.max(0,(11-t)/2))]);
    pos.push([awayLine-25+6*Math.min(1,Math.max(0,t-3)),146+(pos[0][1]-140)*.23]);
    return pos;
  }
  let end=track().at(-1)[0];
  const skating=live?.win ? DefenseSkating.create(live.win,positions,end) : null;
  // Additive joint poses must start from the rig, never the previous frame.
  const keeperBase=skating?.keeper ? Object.values(actors[4].parts).filter(Boolean).map(p=>[p,p.style.transform]) : [];
  const passes=[[2.5,3,0,2],[5,6,2,3],[7.6,8.2,3,4],[8.55,9.5,4,1],[11,12,1,0]];
  const stealPasses=[[2.5,3.1,2,1],[5,6,1,0]];
  const shotPasses=[[2.5,3.7,2,3],[4.5,5.1,3,4]];
  const lead=[[0,'Два в одного'],[2.5,'Пас на пятак']];
  const stealPhases=[...lead,[3.1,'Перехват № 4!'],[5,'Контратака →']];
  const shotPhases=[...lead,[3.7,'Пас прошёл'],[4.5,'Бросок!'],[5.1,'Сейв!']];
  function blockPuck(t,tips,pos){
    if(outcome!=='block'){
      const target=outcome==='goal'?[goalX,170]:tips[4];
      return flight(tips[2],target,ramp(t,2.5,3.25),outcome==='goal'?'shot':'block');
    }
    const shin=visuals.contact(...pos[1],16,-5,scale);
    if(t<=2.9)return flight(tips[2],shin,ramp(t,2.5,2.9),'deflect');
    const bounce=[lane(251),226];
    if(t<4.1)return sample(shin,bounce,1-(1-ramp(t,2.9,4.1))**2,'rebound');
    if(t<4.7)return flight(bounce,tips[1],ramp(t,4.1,4.7));
    return flight(tips[1],tips[0],ramp(t,6,7));
  }
  const homeGoal=$('homeGoal');
  // Turn cues belong to the play, not the sign of dx (backchecking is often
  // backwards). Keep the jersey and number front-facing throughout the pivot.
  const ease=u=>u*u*(3-2*u);
  function heading(i,t){
    const pivot=at=>2*ease(ramp(t,at-.24,at+.24))-1;
    if(!saves&&!twoOnOne&&!duel&&!block&&!cross){
      if(i>=2)return pivot(9.5);
      return t<6?-pivot(3.15):pivot(8.45);
    }
    if(i===1)return 1;
    if(saves)return pivot(5.2);
    if(twoOnOne)return pivot(outcome==='cut'?4.4:outcome==='chase'?6.35:6.7);
    if(duel)return pivot([3.1,0,3.9,3.6][i]);
    if(block)return outcome==='block'?pivot(i===0?3.5:4.1):-1;
    return intercept?pivot(3.4):-1;
  }
  // Integrate arc length from the keys, never from the last rendered frame.
  // A seek, a restored answer and an interrupted keystroke get the same pose.
  function distance(keys,i,t){
    const x=1+2*i,y=x+1;
    let d=0;
    for(let j=1;j<keys.length;j++){
      const a=keys[j-1],b=keys[j];
      d+=Math.hypot(lane(b[x])-lane(a[x]),b[y]-a[y])*ramp(t,a[0],b[0]);
      if(t<=b[0])break;
    }
    return d;
  }
  function skate(i,t,yaw,drop){
    const keys=track(),stride=skating?.stride(i,t);
    const phase=stride?.phase??(distance(keys,i,t)/22+i*.5),step=Math.floor(phase),u=stride?.u??(phase-step);
    const side=step%2?-1:1,edge=1-yaw*yaw;
    const travel=stride?.travel??(distance(keys,i,t+.11)-distance(keys,i,t-.11));
    const power=reduce.matches?0:ease(ramp(travel,1,11))*(1-drop)*(1-.65*edge)*(stride?.power??1);
    const pulse=(a,b,c,e)=>power*ease(ramp(u,a,b))*(1-ease(ramp(u,c,e)));
    const load=pulse(0,.18,.23,.48),push=pulse(.16,.44,.48,.76);
    const lift=pulse(.42,.57,.62,.82),weight=pulse(.08,.42,.63,.91);
    const dip=6*load+2*edge,hips=side*weight*2.5-2*load*yaw;
    const pose=visuals.skatePose({side,contact:0,lift:0,crouch:0,dip,sway:hips/2,
      lean:yaw*(.32+.6*load+.24*push),rise:.5,turn:0});
    // The support blade stays down. Only the unloaded foot recovers, then
    // both glide. Skating backwards reverses extension but not the gaze.
    const x=1+2*i;
    const dx=keys.reduce((v,b,j)=>{
      if(!j)return v;
      const a=keys[j-1];
      return v+(lane(b[x])-lane(a[x]))*(ramp(t+.1,a[0],b[0])-ramp(t-.1,a[0],b[0]));
    },0);
    const forward=Math.max(-1,Math.min(1,dx/7));
    for(const [name,k] of [['foot',1],['lead',-1]]){
      const drive=side===k,reach=drive?push:0,h=drive?lift:0;
      const angle=forward*(reach*12+h*18)+k*edge*12;
      const px=k===1?-14:15,py=k===1?1:4;
      pose[name]=`translate(${-hips-10*forward*reach-k*edge*3}px,${-dip-10*h}px) rotate(${angle}deg) skewX(${-8*load}deg)`;
    }
    pose.head=`translate(${6*yaw}px,-55px) rotate(${-yaw*(3+6*load)}deg) scaleX(${(yaw<0?-1:1)*(1-.24*edge)})`;
    // The whole stick, including both gloves, turns in one plane. Keep a
    // thin edge even at the apex, correcting its width about the contact.
    const plane=(yaw<0?-1:1)*Math.max(.08,Math.abs(yaw));
    pose.stick=`translate(${36*(yaw-plane)-hips+.8*yaw}px,${4*edge-dip}px) scaleX(${plane})`;
    return pose;
  }
  // A low fan of ice at the loaded edge. The origin belongs to the instant
  // the skate bit into the ice, not to the athlete's current position.
  const shavings=[];
  if(skating && !reduce.matches){
    const {contact,exit,player}=live.win;
    const plants=[[contact-.13,player,player===4?1:-1]];
    if(exit-contact>.85)plants.push([exit-.22,1,1]);
    for(const [at,index,sign] of plants){
      const a=skating.positions(at)[index];
      const [x,y]=visuals.project(a[0],a[1]);
      const group=document.createElementNS('http://www.w3.org/2000/svg','g');
      group.setAttribute('class','defense-spray');group.setAttribute('aria-hidden','true');group.style.pointerEvents='none';
      group.setAttribute('transform',`translate(${x+sign*11} ${y+2}) scale(${sign} 1)`);
      const chips=Array.from({length:14},(_,k)=>{
        const p=document.createElementNS(group.namespaceURI,'path');
        p.setAttribute('d',`M0 0l${1.4+k%3} -1`);p.setAttribute('stroke',k%3?'#fff':'#5eb1d5');
        p.setAttribute('stroke-width',k%2?1.8:1.25);p.setAttribute('stroke-linecap','round');group.append(p);return p;
      });
      $('figures').before(group);shavings.push({at,group,chips});
    }
  }
  function iceSpray(t){for(const {at,group,chips} of shavings){
    const elapsed=t-at;
    if(reduce.matches||elapsed<0||elapsed>.57){group.style.display='none';continue}
    group.style.display='';
    chips.forEach((p,k)=>{
      const u=ramp(elapsed-.014*(k%6),0,.28+.06*(k%4));
      p.setAttribute('opacity',Math.sin(Math.PI*u)*.95);
      const x=(15+(k*13)%37)*u,y=5*Math.sin(k*2)*u-(16+(k*11)%36)*u*(1-u);
      p.setAttribute('transform',`translate(${x} ${y}) rotate(${k*19+40*u})`);
    });
  }}

  // A ripple under the winning skates and a shield on the empty far wing.
  // Both follow the scene clock, never a timer that can outlive the play.
  let pulse;
  function celebrate(t,pos){
    const {contact,player,label}=live.win;
    const age=t-contact;
    if(age<0||age>=1.05||reduce.matches){pulse?.remove();pulse=null;return}
    if(!pulse){
      pulse=document.createElementNS('http://www.w3.org/2000/svg','g');
      pulse.setAttribute('class','defense-win');
      pulse.setAttribute('aria-hidden','true');
      pulse.setAttribute('pointer-events','none');
      pulse.innerHTML=`<ellipse fill="#37ebbe" fill-opacity=".28" stroke="#008d83" stroke-width="4"/>
        <g><rect x="-107" y="-23" width="214" height="46" rx="22" fill="#103251" stroke="#70f5d2" stroke-width="3"/>
        <path d="M-87 -12 L-72 -17 -57 -12 V-1 Q-58 11 -72 17 Q-86 11 -87 -1Z" fill="#70f5d2"/>
        <path d="M-79 -1 l5 5 10 -10" fill="none" stroke="#103251" stroke-width="4" stroke-linecap="round"/>
        <text x="20" y="8" fill="white" text-anchor="middle" style="font:bold 23px system-ui"></text></g>`;
      pulse.querySelector('text').textContent=label;
      $('layer').append(pulse);
      $('feedback').textContent=label;
    }
    const [ring,badge]=pulse.children;
    const [x,y]=visuals.project(...pos[player]);
    const spread=ease(ramp(age,0,.65));
    ring.setAttribute('transform',`translate(${x} ${y})`);
    ring.setAttribute('rx',23+43*spread);ring.setAttribute('ry',7+16*spread);
    ring.setAttribute('opacity',1-spread);
    const pop=ease(ramp(age,0,.18));
    badge.setAttribute('transform',`translate(640 ${64-12*pop}) scale(${.75+.25*pop})`);
    badge.setAttribute('opacity',pop*(1-ease(ramp(age,.8,1.05))));
  }
  const counterShot=live?.shooting && DefenseShot.create(live.win.key,skating,end);
  const awayGoal=$('awayGoal');
  let releaseTip;
  function layout(time){
    const finale=counterShot&&time>end ? counterShot.frame(time) : null;
    const t=Math.min(time,end);
    const pos=finale?.pos??(skating?skating.positions(t):positions(t));
    for(const [part,base] of keeperBase)part.style.transform=base;
    actors.forEach(({g,parts},i)=>{
      const [x,y]=pos[i];
      visuals.place(g,x,y,scale);
      if(i>=4){
        if(counterShot&&i===5){(finale??counterShot.frame(end)).keeper(parts);return}
        if(saves&&i===4){keeperPose(t,parts);skating?.keeper?.(t,parts);return}
        const saveTime=twoOnOne?5.9:block?3.25:cross?5.2:8.3;
        const saving=block||twoOnOne?outcome==='save':!(cross&&intercept);
        const save=!duel&&i===4&&saving?Math.max(0,1-Math.abs(t-saveTime)/.58):0;
        parts.body.style.transform=`translateY(${save*6}px)`;
        parts.mitt.style.transform=`rotate(${-24*save}deg)`;
        if(i===4)skating?.keeper?.(t,parts);
        return;
      }
      const drop=block&&i===1&&outcome==='block'?ramp(t,2,2.63)*(1-ramp(t,3.2,4)):0;
      const pose=skate(i,t,heading(i,t),drop);
      if(twoOnOne&&outcome==='cut'&&i===1){
        // Meet the same passing lane as the two branches without an interception.
        const reach=ease(ramp(t,3.4,4))*(1-ease(ramp(t,4,4.6)));
        pose.stick+=` translate(${3.4*reach}px,${-reach}px)`;
      }
      if(twoOnOne&&outcome==='chase'&&i===0){
        const reach=ramp(t,4.7,5.3)*(1-ramp(t,5.3,5.85));
        pose.core+=` rotate(${reach*16}deg)`;
        pose.stick+=` translate(${reach*3.6}px,${reach*11}px) rotate(${-reach*34}deg) scaleX(${1+reach*.85})`;
      }
      if(duel)duelPose(pose,t,i);
      if(drop){
        pose.body+=` translateY(${14*drop}px)`;
        pose.foot+=` translate(${-11*drop}px,${-12*drop}px) rotate(${-67*drop}deg)`;
        pose.lead+=` translate(${7*drop}px,${-14*drop}px) rotate(${-12*drop}deg)`;
        pose.core+=` rotate(${21*drop}deg)`;
        pose.stick+=` translateY(${-14*drop}px) rotate(${-8*drop}deg)`;
      }
      skating?.pose(t,i,pose);
      finale?.pose(i,pose);
      for(const name in pose)parts[name].style.transform=pose[name];
    });
    if(skating){iceSpray(t);celebrate(t,pos)}
    if(live?.order)live.order(new Map(actors.map(({g},i)=>[g,pos[i][1]])));
    // Batch transform reads after all joint updates. No layout reads between actors.
    const inverse=$('ice').getCTM().inverse();
    const tips=actors.map(({parts},i)=>{
      if(i>=4)return visuals.contact(...pos[i],15,-5,scale);
      const blade=parts.stick.querySelector('.iw-blade');
      const m=inverse.multiply(blade.getCTM());
      const point=new DOMPoint(36,3).matrixTransform(m);
      return visuals.unproject(point.x,point.y);
    });
    return {pos,tips,inverse};
  }
  function render(t,goal=0){
    // Sample the actual dressed blade at release, even on a seek straight to goal.
    if(counterShot&&t>counterShot.release&&!releaseTip)releaseTip=layout(counterShot.release).tips[0];
    const {pos,tips,inverse}=layout(t);
    // Start and end a pass while both sticks have a stable facing.
    let disc,label;
    if(counterShot&&t>end){
      disc=counterShot.puck(t,t<=counterShot.release?tips[0]:releaseTip);
      label=t>=counterShot.hit?'Гол!':t>=counterShot.release?'Бросок!':'Контратака';
      if(t>=counterShot.hit)$('feedback').textContent='Гол в контратаке!';
    }else if(saves){
      ({disc,label}=keeperPlay(t,tips,inverse));
    }else if(twoOnOne){
      ({disc,label}=rushPlay(t,tips));
    }else if(duel){
      disc=duelPuck(t,tips);
      label=duelPhases.filter(([start])=>start<=t).at(-1)[1];
    }else if(!block){
      const path=cross?(intercept?stealPasses:shotPasses):passes;
      const phases=cross?(intercept?stealPhases:shotPhases):originalPhases;
      disc=anchor(tips[path[0][2]]);
      for(const [a,b,from,to] of path){
        if(t<a)break;
        disc=flight(tips[from],tips[to],(t-a)/(b-a),to===4?'block':'pass');
      }
      label=phases.filter(([start])=>start<=t).at(-1)[1];
    }else{
      disc=blockPuck(t,tips,pos);
      label=blockPhases.filter(([start])=>start<=t).at(-1)[1];
      if(outcome!=='block')label=t<2.5?'Бросок от синей':t<3.25?'Бросок прошёл':outcome==='goal'?'Гол соперника · 0:1':'Сейв!';
      visuals.signalAt(homeGoal,outcome==='goal'?(t-3.25)*1000:-1);
    }
    if(counterShot)visuals.signalAt(awayGoal,(t-counterShot.hit)*1600);
    if(goal){
      const near=pos[4][1]<145;
      disc=sample([disc.x,disc.y],[goalX,near?171:109],goal,'shot');
    }
    PuckEngine.fullRink(disc,pos.slice(0,4),scale);
    if(goal===1)visuals.signalAt(homeGoal,650);
    if(live){if(goal===1)$('status').textContent='Гол соперника';else if(t>0)$('status').textContent=label;return}
    if($('status').textContent!==label)$('status').textContent=label;
    const counter=`${Math.floor(t)} / ${end} с`;
    if($('count').textContent!==counter)$('count').textContent=counter;
    timeline.value=t;
  }
  if(live)return {
    render,breakout:end,end:counterShot?.end??end,tempo:counterShot?()=>1:skating?.tempo,players:actors.map(a=>a.g),
    clear(){if(counterShot)visuals.signalAt(awayGoal,-1);pulse?.remove();shavings.forEach(s=>s.group.remove())}
  };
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
  if(block||twoOnOne||saves){
    const variants=saves?Object.entries(techniques).map(([id,[title]])=>[id,title]):twoOnOne?[['cut','Перехват'],['chase','Погоня'],['save','Сейв']]:
      [['block','Блок и выход'],['save','Сейв'],['goal','Ошибка и гол']];
    const choices=document.createElement('div');
    choices.style.cssText='display:flex;gap:6px;flex-wrap:wrap';
    for(const [id,title] of variants){
      const button=document.createElement('button');
      button.textContent=title;
      button.dataset.outcome=id;
      button.disabled=id===outcome;
      button.onclick=()=>{
        stop();outcome=id;
        for(const other of choices.children)other.disabled=other===button;
        end=track().at(-1)[0];timeline.max=end;
        time=0;render(0);if(!reduce.matches)play();
      };
      choices.append(button);
    }
    document.querySelector('main .grid').after(choices);
  }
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

// Both free-play questions use the same episode index. The seed belongs to the existing checkpoint;
// replaying a card never deals new English or advances the hockey schedule.
window.Defense=(()=>{
  const plays=[
    ['cross-pass','Перехвати пас',2.45],
    ['keeper-saves','Поймай ловушкой',3,'glove'],
    ['poke-check','Выбей шайбу',2.25],
    ['two-on-one','Догони нападающего',4.4,'chase'],
    ['block-shot','Заблокируй бросок',2.3,'block'],
    ['keeper-saves','Закрой низ',3,'butterfly'],
    ['board-battle','Отбор у борта',2.2],
    ['two-on-one','Перекрой пас',3.3,'cut'],
    ['keeper-saves','Сместись к штанге',2.9,'slide'],
    ['defense-demo','Верни шайбу',7.3],
    ['keeper-saves','Отбей блином',3,'blocker'],
    ['two-on-one','Спаси ворота',4.5,'save'],
    ['keeper-saves','Выйди навстречу',3,'challenge']
  ];
  // Contact, winning actor, feedback, start of the breakout after recovery.
  const wins={
    'cross-pass':[3.1,1,'Перехват!',3.1],cut:[4,1,'Перехват!',4],
    chase:[5.3,0,'Отбор!',6.3],save:[5.9,4,'Сейв!',6.6],
    'poke-check':[2.8,1,'Отбор!',4.2],'board-battle':[4.2,1,'Отбор!',4.2],
    block:[2.9,1,'Блок!',4.7],'defense-demo':[8.2,4,'Сейв!',9.5],
    'keeper-saves':[3.9,4,'Сейв!',5.1]
  };
  function open(seed,index,dress,{free=false,order,shooting=false}={}){
    const [scene,title,limit,variant]=plays[(seed+index)%plays.length];
    const [contact,player,label,exit]=wins[scene==='keeper-saves'?scene:variant||scene];
    const win={key:variant||scene,contact,player,label,exit};
    const view=window.showDefenseDemo('#'+scene,{variant,dress,order,win,shooting});
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    const ice=document.getElementById('ice');
    visuals.signalAt(document.getElementById('homeGoal'),-1);
    ice.dataset.defense=variant||scene;
    // The long workshop sequence opens in attack. In defence begin at the turnover.
    const startTime=scene==='defense-demo'?3:0;
    let raf,time=startTime;
    // The attack and the counter run on the same clock. Only the decision
    // freezes the scene; neither typing speed nor a delayed paint skips a pass.
    function playTo(target,done){
      let last=performance.now();
      function tick(now){
        const dt=Math.max(0,Math.min(.05,(now-last)/1000));
        last=Math.max(now,last);
        // Exit routes cover much more ice per key than the approach. Slow
        // the entire unit (including the puck) over the first half second.
        const blend=Math.min(1,Math.max(0,(time-exit)/.5));
        time=Math.min(target,time+dt*(free?1.3:1)*(1-.4*blend)*(view.tempo?.(time)??1));
        view.render(time);
        if(time<target)raf=requestAnimationFrame(tick);
        else done();
      }
      raf=requestAnimationFrame(tick);
    }
    // Stop before the named move, not after the goalie has already slid or
    // left the crease. For an interception, show the pass leaving the blade.
    const cue=({'cross-pass':2.65,cut:3.55,slide:2.15,challenge:1.4,save:5.2})[variant||scene]??limit;
    function approach(resume,done){
      cancelAnimationFrame(raf);
      time=shooting?view.breakout:resume||reduce.matches?cue:startTime;
      view.render(time);
      if(shooting||time===cue)done();
      else playTo(cue,done);
    }
    function progress(fraction,instant=false){
      cancelAnimationFrame(raf);
      const next=startTime+(limit-startTime)*fraction;
      if(instant||reduce.matches){time=next;view.render(time);return}
      const from=time,start=performance.now();
      function slide(now){
        const u=Math.min(1,Math.max(0,(now-start)/145));
        time=from+(next-from)*u;view.render(time);
        if(u<1)raf=requestAnimationFrame(slide);
      }
      raf=requestAnimationFrame(slide);
    }
    function finish(conceded,done){
      cancelAnimationFrame(raf);
      if(!conceded&&!reduce.matches)return playTo(view.end,done);
      const from=time,start=performance.now();
      const duration=reduce.matches?0:1050;
      function frame(now){
        const u=duration?Math.min(1,Math.max(0,(now-start)/duration)):1;
        if(conceded){
          // The final sample must be exactly 1 for the goal phase and lamps.
          const release=.33;
          view.render(from+(limit-from)*Math.min(1,u*3),Math.max(0,(u-release)/(1-release)));
        }else view.render(from+(view.end-from)*u);
        if(u<1)raf=requestAnimationFrame(frame);else done();
      }
      frame(start);
    }
    function cancel(){cancelAnimationFrame(raf);view.clear?.();delete ice.dataset.defense}
    function result(conceded){view.render(conceded?limit:view.end,conceded?1:0)}
    return {title:shooting?'Брось по воротам':title,label:shooting?'Гол в контратаке!':label,approach:free?approach:null,progress,finish,cancel,result,players:view.players};
  }
  return {open};
})();
