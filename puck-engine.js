// Rink coordinates, not pixels. The result comes from the lesson; sampling
// never changes the result, consumes randomness or starts another timer.
window.PuckEngine=(()=>{
  'use strict';
  const clamp=u=>Math.max(0,Math.min(1,u));
  const byId=id=>document.getElementById(id);
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const terminal={pass:'receive',shot:'goal',block:'save',rebound:'receive'};
  function sample(from,to,u,kind,lift=kind==='shot'&&to[1]<135?5:0){
    u=clamp(u);
    const phase=u===1?terminal[kind]:kind==='block'?'shot':kind;
    const x=from[0]+(to[0]-from[0])*u,y=from[1]+(to[1]-from[1])*u;
    const z=4*lift*u*(1-u);
    // A pass stays screened through reception. Only a save comes back in
    // front of the keeper. Never infer a goal from x: a wrap crosses it too.
    const net=kind==='shot'&&(x>=730||u===1);
    const layer=net?'net':phase==='save'||u===0?'front':'field';
    // Screen the leading rim through the stationary frame before the centre
    // crosses the line. A projected overlap is not yet a goal.
    return {phase,x,y,z,layer,screen:kind==='shot'};
  }
  let state,frame,finish,cleanup;
  function layer(name,screen=false){
    const plane=byId('disk').parentNode,figures=byId('figures');
    const behind=!!(plane.compareDocumentPosition(figures)&Node.DOCUMENT_POSITION_FOLLOWING);
    if(name==='front'&&behind)figures.after(plane);
    if(name!=='front'&&!behind)figures.before(plane);
    const masked=screen||name==='net';
    if(masked&&!plane.hasAttribute('mask'))plane.setAttribute('mask','url(#iw-screen)');
    if(!masked&&plane.hasAttribute('mask'))plane.removeAttribute('mask');
  }
  function render(next,scale){
    state=next;
    layer(next.layer,next.screen);
    visuals.place(byId('disk'),next.x,next.y,scale,next.z);
  }
  function stop(){
    cancelAnimationFrame(frame);
    cleanup?.();frame=finish=cleanup=undefined;
  }
  function reset(){
    stop();state=undefined;
    layer('front');
  }
  function position(){
    // The dribble node includes the last touch, which may still be moving.
    const disk=byId('disk'),m=new DOMMatrix(getComputedStyle(disk).transform);
    const local=new DOMMatrix(getComputedStyle(byId('dribble')).transform);
    const p=m.multiply(local);
    return visuals.unproject(p.e,p.f);
  }
  function snapshot(){
    const s=state||{phase:'hold',z:0,layer:'front'};
    if(s.phase!=='hold'&&s.phase!=='carry')return {...s};
    const [x,y]=position();return {...s,x,y};
  }
  // Generated plays drive this same sampler from their existing route clock.
  // Standalone shots/passes need one cancellable clock, never CSS easing or a
  // trail's lifetime. Restore the old transition before skating resumes.
  function play(x,y,{kind,ms,lift}){
    finish?.();
    const disk=byId('disk'),from=position(),to=[x,y];
    const duration=visuals.motionMs(ms),start=performance.now();
    const previous=disk.style.transitionProperty;
    disk.style.transitionProperty='none';
    function draw(u){
      const next=sample(from,to,u,kind,lift);
      render(next,1);
    }
    cleanup=()=>{
      disk.getBoundingClientRect();disk.style.transitionProperty=previous;
    };
    finish=()=>{draw(1);stop()};
    function tick(now){
      if(now-start>=duration){finish();return}
      draw((now-start)/duration);frame=requestAnimationFrame(tick);
    }
    if(reduced()||!duration){finish();return}
    draw(0);frame=requestAnimationFrame(tick);
  }
  function place(x,y,request,scale=1){
    if(request?.kind)return play(x,y,request);
    finish?.();
    render({phase:'hold',z:0,layer:'front',...request,x,y},scale);
  }
  // A new prompt takes possession only after the receiver has arrived.
  function ready(){
    finish?.();
    if(state?.phase==='receive'||state?.phase==='carry'){
      state={phase:'hold',layer:'front',z:0};layer('front');
    }
  }
  function carry(){
    if(finish)return;
    state={phase:'carry',layer:'front',z:0};layer('front');
  }
  return {sample,place,carry,ready,reset,snapshot,settle:()=>finish?.()};
})();
