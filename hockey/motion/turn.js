// A route turn owns the skater's local joints only between reception and the
// next prompt. Hand them back in the new facing for letter strokes and falls.
window.RinkTurn=(()=>{
  'use strict';
  const clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=x=>{const u=clamp(x);return u*u*(3-2*u)};
  const wave=(t,a,b,c,d)=>smooth((t-a)/(b-a))*smooth((d-t)/(d-c));
  const svg=name=>document.createElementNS('http://www.w3.org/2000/svg',name);
  const set=(node,value)=>node.setAttribute('transform',value);
  const move=(x,y)=>`translate(${x} ${y})`;
  const angle=m=>Math.atan2(m.b,m.a)*180/Math.PI;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let rig,front,watch;

  // Echo only the existing blade above the game puck. Its original remains
  // on the stick, so the rest of the rink never changes its paint order.
  function release(){
    cancelAnimationFrame(watch);
    front?.remove();front=null;
  }
  function cover(alpha){
    if(!alpha){release();return}
    if(!front){
      front=svg('use');
      front.setAttribute('href','#iw-turn-hook');
      front.setAttribute('stroke','#102440');
      front.setAttribute('stroke-width','2.4');
      front.setAttribute('stroke-linecap','round');
      front.setAttribute('stroke-linejoin','round');
      front.setAttribute('pointer-events','none');
      document.getElementById('disk').after(front);
    }
    front.setAttribute('opacity',alpha);
    follow();
  }
  function follow(){
    if(!front)return;
    const stick=rig.stick.getCTM(),ice=front.parentNode.getCTM();
    if(!stick||!ice)return;
    const m=ice.inverse().multiply(stick);
    set(front,`matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`);
  }
  // During a typed touch WAAPI moves the parent joints without route ticks.
  function track(g,ms){
    if(!front||rig.actor!==g)return;
    cancelAnimationFrame(watch);
    const end=performance.now()+ms;
    function update(now){
      follow();
      if(front&&now<end)watch=requestAnimationFrame(update);
    }
    watch=requestAnimationFrame(update);
  }
  function settle(){
    if(front)track(rig.actor,visuals.motionMs(280));
  }
  function faceDefender(g,forward){
    const scale=`scale(${forward?1:-1} 1)`;
    set(g.querySelector('.iw-body').parentNode,scale);
    set(g.querySelector('.iw-number'),scale);
  }
  // A live team skater keeps its own mirrored body and stick translation.
  // Foreshorten the entire stick about the contact, not the whole actor.
  // Like stickPose, use one matrix for shaft, blade, both hands and edge.
  function bindCarry(actor){
    const stick=actor.querySelector('.iw-stick');
    const [blade,shaft,glove,grip]=['blade','shaft','glove','grip'].map(k=>stick.querySelector('.iw-'+k));
    const hidden=[...stick.querySelectorAll(':scope > path,:scope > circle')];
    const saved=[blade,shaft,glove,grip,...hidden].map(n=>[n,n.getAttribute('transform'),n.getAttribute('style')]);
    const arms=svg('g'),edge=svg('g');
    for(const node of [blade,shaft,glove,grip])node.style.transformOrigin='0 0';
    for(const node of hidden)node.style.display='none';
    const kit=shaft.querySelector('.iw-custom rect');
    const colour=hidden[1]?.getAttribute('stroke')||'currentColor';
    for(const [group,width,paint] of [[arms,12,colour],[edge,kit?9:6,kit?.getAttribute('fill')||'#ffc653']]){
      for(const size of [width,width-3]){
        const path=svg('path');path.setAttribute('fill','none');path.setAttribute('stroke-width',size);
        if(size!==width)path.setAttribute('stroke',paint);
        group.append(path);
      }
    }
    stick.prepend(arms,edge);
    function sample(z,lift){
      // Nonzero at edge-on so screen-to-local coordinates remain invertible.
      const w=Math.max(.002,z),x=36*(1-w),slope=lift/56;
      const m=`matrix(${w} ${slope} 0 1 ${x} ${-36*slope})`;
      set(blade,m);set(shaft,m);
      const point=(a,b)=>[x+a*w,b+(a-36)*slope];
      const high=point(-20,-27),low=point(16,-9);
      set(glove,move(high[0]+20,high[1]+27));set(grip,move(low[0]-16,low[1]+9));
      const reach=1-z;
      const sleeves=`M${x-14*z} ${-31-lift}Q${x-17*z-12*reach} ${-29-lift} ${high}
        M${x+16*z} ${-26-lift}Q${x+16*z+10*reach} ${-18-lift} ${low}`;
      for(const line of arms.children)line.setAttribute('d',sleeves);
      edge.setAttribute('opacity',Math.min(1,reach*2));
      for(const line of edge.children)line.setAttribute('d',`M${point(-26,-32)}L${point(19,-5)}L${point(30,2)}Q${point(38,5)} ${point(47,-1)}`);
    }
    function restore(){
      arms.remove();edge.remove();
      for(const [node,transform,style] of saved){
        if(transform===null)node.removeAttribute('transform');else set(node,transform);
        if(style===null)node.removeAttribute('style');else node.setAttribute('style',style);
      }
    }
    return {sample,restore};
  }
  function reset(){
    release();
    if(!rig)return;
    restore(1);rig.blade.removeAttribute('id');delete rig.actor.dataset.wrap;rig=null;
  }
  function bind(actor){
    if(rig?.actor===actor)return;
    reset();
    const r={actor};
    for(const key of ['body','core','head','number','foot','lead','legs','shaft','blade','glove','grip','stick','spray']){
      r[key]=actor.querySelector('.iw-'+key);
    }
    r.blade.id='iw-turn-hook';
    rig=r;
  }
  function restore(side){
    const r=rig;
    if(r.saved){
      for(const [node,transform,origin] of r.saved){
        if(transform===null)node.removeAttribute('transform');else set(node,transform);
        node.style.transformOrigin=origin;
      }
      for(const n of r.hidden)n.style.display='';
      r.edge.remove();r.arms.remove();r.snow?.remove();r.saved=null;
    }
    set(r.body.parentNode,`scale(${side} 1)`);
    set(r.number,`scale(${side} 1)`);
    if(side===-1)r.actor.dataset.facing='left';else delete r.actor.dataset.facing;
  }
  function prepare(still){
    const r=rig;
    if(r.saved&&r.still===still)return;
    restore(1);
    r.still=still;
    r.saved=[r.core,r.head,r.number,r.foot,r.lead,r.legs,r.shaft,r.blade,r.glove,r.grip].map(n=>{
      const original=[n,n.getAttribute('transform'),n.style.transformOrigin];
      n.style.transformOrigin='0 0';return original;
    });
    r.hidden=Array.from(r.stick.querySelectorAll(':scope > path,:scope > circle'));
    for(const n of r.hidden)n.style.display='none';
    r.arms=svg('g');r.core.before(r.arms);
    r.arms.innerHTML='<path fill="none" stroke-width="12"/><path fill="none" stroke="currentColor" stroke-width="8"/>';
    r.edge=svg('g');r.stick.prepend(r.edge);
    r.edge.innerHTML='<path fill="none" stroke-width="6"/><path fill="none" stroke-width="2.5"/>';
    if(still){r.snow=null;return}
    r.snow=svg('g');r.spray.after(r.snow);
    r.snow.setAttribute('fill','white');r.snow.setAttribute('stroke','#72b8df');r.snow.setAttribute('stroke-width','.5');
    r.snow.innerHTML='<path d="M0 0Q15 -1 33 -15L24 -5L44 -10L27 0L42 3Q18 6 0 0Z"/>';
    r.chips=Array.from({length:26},(_,i)=>{
      const c=svg('circle');c.setAttribute('r',.65+i%4*.3);r.snow.append(c);return c;
    });
  }
  function spray(elapsed){
    const age=elapsed/.46,{snow,chips}=rig;
    snow.setAttribute('opacity',smooth(age/.18)*smooth((1-age)/.49));
    if(age<=0||age>=1)return;
    set(snow,move(21,4));
    set(snow.firstChild,`scale(${.22+.93*age} ${Math.sin(Math.PI*age)})`);
    chips.forEach((c,i)=>{
      const f=Math.max(0,(age-.012*(i%9))*1.24);
      set(c,move((29+(i*i*7+i*3)%41)*f,(i%5-2)*3*f-(8+(i*i*17+i*9)%23)*4*f*(1-f)));
    });
  }

  // The contact, lift and extension waves are the phases in skating.js.
  // Reach full extension on the first push, then rise onto the other edge.
  function stride(dt,elapsed,step,bank,edge,weight){
    const exit=dt>0,cycle=exit?(dt-.23)/step:3+elapsed/.52;
    const count=exit?2:3,i=Math.min(count-1,Math.max(0,Math.floor(cycle)));
    const u=clamp(cycle-i),side=i%2?-1:1;
    const active=weight*(exit?smooth(dt/.18):smooth((.1-elapsed)/.22));
    const rise=exit?.48*smooth((dt-.3)/.82):.59;
    const extension=wave(u,.12,.48,.56,.96);
    const load=active*(1-.72*extension)*(1-.79*rise)*(.83+.17*(1-smooth(cycle)));
    const apex=bank*(1-active),coast=smooth((elapsed-.28)/.27)*smooth(-dt/.42);
    const pose=visuals.skatePose({side,rise,turn:.91*edge,
      contact:active*wave(u,0,.32,.47,.9),lift:active*wave(u,.35,.6,.63,.92),
      sway:side*Math.sin(Math.PI*u)*active,lean:active*smooth((cycle+.22)/.5),
      dip:11.82*load+7.3*apex+9.6*edge+2.8*coast,
      crouch:.98*load+.38*apex+.58*edge+.22*coast});
    for(const key in pose)pose[key]=new DOMMatrix(pose[key]);
    return {pose,apex,coast};
  }
  function skate(t,route,u,bank,edge,weight){
    const {pose,apex,coast}=stride(t-route.peak,t-route.entry,route.step,bank,edge,weight);
    const {body,core,head,stick}=pose,r=rig;
    const yaw=1-2*smooth((u-.18)/.63),gaze=1-2*smooth((u+.01)/.68);
    const x=yaw*body.e-8*apex-6*edge-3*coast,y=body.f;
    const tilt=yaw*angle(core)-10*apex-8*edge;
    set(r.core,`${move(x+yaw*core.e,y)} rotate(${tilt} 0 -18)`);
    set(r.legs,move(x*.82,y*.8));
    // Keep the real helmet and skates (including equipped artwork). Rotate
    // each separately through its foreshortened view, never flip the number.
    const facing=v=>(v<0?-1:1)*(.77+.23*Math.abs(v));
    set(r.head,`${move(head.e*gaze,head.f)} rotate(${yaw*angle(head)+6*apex}) scale(${facing(gaze)} 1)`);
    for(const side of [-1,1]){
      const rear=side*(yaw<0?-1:1)<0,k=rear?pose.foot:pose.lead;
      const toe=1-2*smooth((u-.21-side*.08)/.71);
      const skew=Math.atan(k.a*k.c+k.b*k.d)*180/Math.PI;
      const px=side*(14.5+4*apex+3*edge)-2.5*yaw+yaw*(body.e+k.e);
      const py=.5+side*1.5*yaw+body.f+k.f;
      const n=side<0?r.foot:r.lead;
      set(n,`${move(px,py)} rotate(${yaw*angle(k)+side*12*apex-side*11*edge}) skewX(${yaw*skew+side*12*apex}) scale(${facing(toe)*(1-.31*edge)} ${1-.09*edge}) ${side<0?move(17,1):move(-12,-2)}`);
    }
    return {x:x+yaw*core.e,y,dx:yaw*(stick.e+body.e),dy:stick.f+.48*y,a:yaw*angle(stick)};
  }
  function equipment(){return rig.shaft.querySelector('.iw-custom rect')}
  function stickPose(t,u,bank,edge,weight,joint,transfer){
    const r=rig,z=1-2*smooth((u-.055)/.89),depth=1-z*z,d=Math.sin(8*t)*weight;
    // One projected plane: blade, shaft, both grips and contact use this M.
    const m=new DOMMatrix().translate(joint.dx-4*z*edge,joint.dy-18).rotate(joint.a*.68).translate(0,18)
      .multiply(new DOMMatrix([z,.11*depth,0,1-.24*depth,-2*depth+2*d*z,1.3*d+joint.y*.56+9*depth]));
    const proj=(a,b)=>[m.a*a+m.c*b+m.e,m.b*a+m.d*b+m.f];
    const matrix=`matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`;
    set(r.shaft,matrix);set(r.blade,matrix);
    const custom=equipment();
    r.edge.setAttribute('opacity',smooth(depth*1.8));
    r.edge.firstChild.setAttribute('stroke-width',custom?9:6);
    r.edge.lastChild.setAttribute('stroke',custom?.getAttribute('fill')||'#ffc653');
    for(const p of r.edge.children)p.setAttribute('d',`M${proj(-26,-32)}L${proj(19,-5)}L${proj(30,2)}Q${proj(38,5)} ${proj(47,-1)}`);
    const high=proj(-20,-28.4),low=proj(15,-7.4),tilt=Math.atan2(low[1]-high[1],low[0]-high[0])*180/Math.PI;
    set(r.glove,`${move(...high)} rotate(${tilt-30}) translate(20 27)`);
    set(r.grip,`${move(...low)} rotate(${tilt-31}) translate(-16 9)`);
    const arms=`M${joint.x-18*z} ${-32+joint.y}Q${-26*z-18*depth} -21 ${high}M${joint.x+18*z} ${-32+joint.y}Q${24*z+28*depth} ${-13+19*depth} ${low}`;
    for(const p of r.arms.children)p.setAttribute('d',arms);
    set(r.number,move(0,-2*depth-2.6*edge-1.3*bank));
    const contact=proj(36-5*transfer,2.75-.4*transfer);
    // Match puck is larger than the rehearsal disk. Leave its top visible.
    contact[1]+=(custom?7:5)*(1-transfer)-(custom?9:7)*transfer;
    return contact;
  }
  function atRest(actor,point,left){
    const custom=actor.querySelector('.iw-shaft .iw-custom rect');
    const offset=left?[-31,custom?-6.65:-4.65]:[36,custom?9.75:7.75];
    return visuals.contact(...point,...offset,visuals.playerScale);
  }
  function recover(actor,point){cover(1);return atRest(actor,point,true)}
  function sample(actor,route,t){
    bind(actor);
    const point=route.path(t),dt=t-route.peak,elapsed=t-route.entry;
    if(t>=route.hold||t<=route.catch){
      const left=dt>=0;
      restore(left?-1:1);cover(left?1:0);
      return atRest(actor,point,left);
    }
    const still=reduce.matches;
    prepare(still);
    const u=clamp((dt+.57)/1.14),transfer=smooth(dt/.32);
    let offset;
    if(still){
      // Keep the skater at rest, not the puck: its contact must cross with
      // the blade instead of teleporting from the toe to the opposite heel.
      const face=dt>=0?'scale(-1 1)':'scale(1 1)';
      for(const part of [rig.core,rig.legs,rig.foot,rig.lead])set(part,face);
      offset=stickPose(t,u,0,0,0,{x:0,y:0,dx:0,dy:0,a:0},transfer);
      set(rig.number,face);
    }else{
      const bank=Math.sin(Math.PI*u)**2,edge=wave(elapsed,-.05,.16,.22,.51);
      const weight=smooth((t-route.catch)/.16)*smooth((route.hold-t)/.13);
      spray(elapsed);
      const joint=skate(t,route,u,bank,edge,weight);
      offset=stickPose(t,u,bank,edge,weight,joint,transfer);
    }
    cover(smooth((transfer-.34)/.58));
    return visuals.contact(...point,...offset,visuals.playerScale);
  }
  return {sample,release,reset,recover,track,settle,atRest,faceDefender,bindCarry};
})();
