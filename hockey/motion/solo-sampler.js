// Pure shootout geometry. p is route phase (0..1 approach, 1..2 finish);
// t is the local stride clock. Neither the answer nor its outcome is an input.
const soloSamplerLibrary=(()=>{
'use strict';
const PuckMoves=typeof module!=='undefined'?require('./puck-moves.js'):window.PuckMoves;
const visuals=typeof module!=='undefined'?require('../../graphics/rink/visuals.js'):window.visuals;
const startX=126,shotX=574;
const bankStep=total=>Math.ceil((total-1)/2);
const point=(x,y)=>`translate(${x}px,${y}px)`;
function phase(variant,step,total){
  if(step>=total-1)return 1+step-(total-1);
  const fraction=step/(total-1);
  if(variant!=='board')return fraction;
  const reserved=272/(shotX-44-startX);
  return fraction*(1-reserved)+(step>=bankStep(total)?reserved:0);
}
function route(variant,p){
  const smooth=(a,b)=>PuckMoves.short((p-a)/(b-a)).stride;
  const wave=(a,b,c)=>smooth(a,b)-smooth(b,c);
  const u=Math.min(p,1),v=p-u;
  const distance=shotX-44-startX;
  let x=startX+distance*u+44*v,y,lane,lean,fake=0,transfer=0;
  switch(variant){
    case 'arc':
      y=193+50*smooth(0,.42)-88*smooth(.45,1)-21*wave(1,1.39,2);
      lean=wave(.34,.76,1.29)-.58*wave(1.27,1.55,2);
      lane=-14*lean;
      break;
    case 'fake':
      y=132+45*smooth(.18,.8)-22*smooth(.8,1)+19*wave(1,1.23,1.48)-20*wave(1.4,1.7,2);
      fake=wave(.97,1.21,1.38);
      transfer=wave(1.31,1.43,1.59);
      lane=16*wave(.68,1,1.48)-21*wave(1.34,1.57,1.96);
      lean=-wave(.88,1.19,1.4)+wave(1.32,1.56,2);
      break;
    case 'pace':
      x=startX+distance*(.52*u+.48*smooth(0,.62))+44*(.35*v+.65*smooth(1.33,1.85));
      y=123+32*smooth(.24,1)+30*wave(1,1.26,1.61)-10*wave(1.53,1.72,2);
      lean=-1.25*wave(.92,1.24,1.45)+wave(1.31,1.57,2);
      lane=-12*lean;
      break;
    case 'board':
      y=129-24*wave(0,.5,1)+26*smooth(1,1.86);
      lean=.55*wave(.26,.73,1.15);
      lane=-12*wave(1,1.45,2);
      break;
    default: throw new RangeError('Unknown shootout variant');
  }
  // Preserve the X574 candidate's release (629,159) exactly.
  const [cx,cy]=visuals.contact(x,y,54-7*Math.abs(lane)/23+8*transfer,3+lane,1);
  const close=smooth(1.7,2);
  return {x,y,px:cx+(x+55-cx)*close,py:cy+(y+4-cy)*close,lean,fake,transfer};
}
// Keep both roots on their marks. A planted skate precedes the shift of
// weight; the keeper commits to a read, never to the exercise outcome.
function frame(variant,p){
  const read=t=>Math.max(-1,Math.min(1,(route(variant,Math.min(t,1.33)).py-155)/38));
  const beat=Math.floor(p*3),t=p*3-beat;
  const a=read(Math.max(0,(beat-1)/3)),b=read(beat/3);
  const push=PuckMoves.short((t-.19)/.77).stride;
  const weight=(a+(b-a)*push)*PuckMoves.short(p/.36).stride*(1-PuckMoves.short((p-1.65)/.35).stride);
  return {...route(variant,p),weight,plant:Math.sin(Math.PI*t)*Math.sign(b-a)};
}

// Same clock as the stride. The first and last eighths stay on the blade;
// the middle 645 ms are two free, straight legs with one edge contact.
function bankPath(from,to){
  const at=t=>from+(to-from)*PuckMoves.long(t).stride;
  const send=1/8,receive=1-send;
  const launch=route('board',at(send)),catchAt=route('board',at(receive));
  const rim=260;
  return {
    hitX:(launch.px+catchAt.px)/2,
    sample(t){
      const u=(t-send)/(receive-send);
      const sweep=PuckMoves.short(t/send).stride-PuckMoves.short((t-receive)/send).stride;
      const free=u>=0&&u<=1;
      const px=launch.px+(catchAt.px-launch.px)*u;
      const py=u<=.5?rim+(launch.py+12-rim)*(1-2*u):rim+(catchAt.py+12-rim)*(2*u-1);
      const follow=PuckMoves.short((t-send)/.12).stride-PuckMoves.short((t-.68)/.17).stride;
      return {p:at(t),free,px,py,sweep,follow};
    }
  };
}

function sample(variant,p,{t=1,beats=1,side=1,shot=false,bankFrame=null}={}){
  const f=frame(variant,p);
  const {x,y,px,py,weight,plant,lean,fake,transfer}=f;
  // Push the puck out, let the wrists follow, then open the blade for
  // the return. The blade never chases the free puck to the boards.
  const {sweep=0,follow=0}=bankFrame||{};
  const reach=sweep-follow;
  const phase=t*beats%1,load=Math.sin(Math.PI*phase),drive=load**2;
  const leg=Math.floor(t*beats)%2?-side:side;
  const skate={side:leg,contact:drive,lift:drive*phase,crouch:.62*load+.35*Math.abs(lean),
    dip:6*load+3*Math.abs(lean),sway:leg*drive+lean,lean:load-fake+.6*reach,rise:.5,turn:lean-.6*reach};
  const [ax,ay]=visuals.project(x,y),[dx,dy]=visuals.project(px,py+12*sweep);
  // Lift for the dummy, hook behind the puck, then close the other edge.
  // Keep the two hands on the shaft and solve its rotation in screen space.
  const wrist=shot?Math.sin(Math.PI*t)**2:0;
  const edge=variant==='fake'?8*(PuckMoves.short((p-1.34)/.19).stride-PuckMoves.short((p-1.62)/.3).stride):0;
  const tip={x:(dx-ax)/visuals.depth(y)-7-12*transfer-4*wrist-6*follow,
    y:(dy-ay)/visuals.depth(y)-3-7*fake+edge+5*wrist-21*follow,blend:1};
  const keeper={
    body:point(3*plant+5*weight,4*Math.abs(plant)+4*weight)+` rotate(${plant*8+weight*9}deg)`,
    foot:point(-8*Math.max(0,plant)-5*weight,-4*Math.abs(plant)-4*weight),
    lead:point(-8*Math.min(0,plant)-5*weight,-4*Math.abs(plant)-4*weight),
  };
  return {...f,skate,tip,keeper,edge,wrist,
    px:bankFrame?.free?bankFrame.px:px,py:bankFrame?.free?bankFrame.py:py+12*sweep};
}
return Object.freeze({startX,shotX,bankStep,phase,route,frame,sample,bankPath});
})();
if(typeof window!=='undefined')window.SoloSampler=soloSamplerLibrary;
if(typeof module!=='undefined')module.exports=soloSamplerLibrary;
