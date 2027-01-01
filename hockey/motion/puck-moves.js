// Ice coordinates, not SVG nodes. The player and puck may already be moving
// when the next touch starts. Always interpolate from their visible positions.
const puckMoveLibrary=(()=>{
  'use strict';
  const smooth=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u)};
  const mix=(a,b,t)=>a+(b-a)*t;
  const sequence=style=>style==='combo'?['short','short','long','cross','cross']:
    Array(style==='long'?2:4).fill(style);
  function choose({mode,step,total,pressure=false,distance=Infinity,fast=false,miss=false}){
    if(mode===4){
      if(step===0||step===total-1)return 'short';
      if(step===total-2)return 'cross';
      return 'long';
    }
    if(pressure||distance<70)return 'cross';
    if(miss||step===total-1)return 'short';
    return fast&&distance>100?'long':'short';
  }
  // A and B use a straight sweep. C moves laterally only under blade pressure.
  const short=t=>({stride:smooth(t),slide:.68*t*(2-t)+.32*smooth(t),reach:4});
  const long=t=>({stride:.65*t+.35*smooth(t),slide:t*(2-t),reach:10});
  const cross=t=>({stride:smooth(t),slide:.86*t*(2-t)+.14*smooth(t),reach:6});
  const moves={short,long,cross};
  // Desired toe relative to the rubber. Go behind it during a change of edge.
  function crossTip(side,change,ahead){
    const back=7+17*Math.sin(Math.PI*change)+Math.max(0,ahead-60);
    return {x:-back,y:-side*(1-2*change)*11};
  }
  function clip({kind,from,to,puck,side=1,lane=0,nextSide=0,reach=55,offsetY=4}){
    const steps=kind==='long'?2:1;
    const startLane=puck.y-from.y-offsetY;
    const frames=[];
    for(let i=0;i<=40*steps;i++){
      const t=i/(40*steps),p=moves[kind](t);
      const x=mix(from.x,to.x,p.stride),y=mix(from.y,to.y,p.stride);
      const px=mix(puck.x,to.x+reach,p.slide);
      const py=y+offsetY+mix(startLane,lane,smooth(t/.46));
      const sweep=Math.sin(Math.PI*Math.min(1,t*2.6));
      const grip={x:p.reach*sweep-3*Math.sin(Math.PI*t),y:2*sweep,angle:-p.reach*1.1*sweep};
      if(kind==='cross'||(nextSide&&t>.58)){
        const blend=kind==='cross'?1:smooth((t-.58)/.42);
        const change=nextSide&&kind==='cross'?smooth((t-.48)/.37):0;
        const tip=crossTip(kind==='cross'?side:nextSide,change,px-x);
        grip.tip={x:px-x+tip.x,y:py-y+tip.y,blend};
      }
      frames.push({t,x,y,px,py,grip});
    }
    return {kind,steps,frames};
  }
  function compose(kinds,{x=90,y=160,stride=52}={}){
    let from={x,y},puck={x:x+55,y:y+4+(kinds[0]==='cross'?10:0)};
    return kinds.map((kind,i)=>{
      const side=i%2?1:-1,to={x:from.x+stride*(kind==='long'?2:1),y};
      const part=clip({kind,from,to,puck,side,lane:kind==='cross'?side*10:0,
        nextSide:kinds[i+1]==='cross'?-side:0});
      const last=part.frames.at(-1);
      from=to;puck={x:last.px,y:last.py};
      return part;
    });
  }
  return {short,long,cross,crossTip,clip,compose,sequence,choose};
})();
if(typeof window!=='undefined')window.PuckMoves=puckMoveLibrary;
if(typeof module!=='undefined')module.exports=puckMoveLibrary;
