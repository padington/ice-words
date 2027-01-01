// The blue-line finish. Game time, possession, puck flight and scoring remain
// with the caller. Use its release event, not an independent timer for contact.
window.SlapShot=(()=>{
  'use strict';
  const clamp=x=>Math.max(0,Math.min(1,x));
  function ease(x){const t=clamp(x);return t*t*(3-2*t)}
  const svg=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
  const set=(node,t)=>node.setAttribute('transform',t);
  const matrix=m=>`matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`;
  let active;

  // Preserve the actual dressed player and restore it intact on exit, even
  // when the workshop replaces the scene halfway through the backswing.
  function rig(actor,live=false){
    const original=actor.querySelector('.iw-stride'),stride=live?original:original.cloneNode(true);
    const r={actor,original,stride};
    for(const k of ['body','head','core','foot','lead','stick','shaft','blade','glove','grip','legs','jersey','number'])
      r[k]=stride.querySelector('.iw-'+k);
    r.restArms=r.stick.querySelectorAll(':scope > path,:scope > circle');
    if(live){
      // Keep all existing player and joint identities. Only the temporary
      // sleeves, neck and thighs belong to this playhead.
      const attrs=[];
      for(const node of [stride,r.body,r.head,r.core,r.foot,r.lead,r.stick,r.shaft,r.blade,
        r.glove,r.grip,r.legs,r.jersey,r.number,...r.restArms]){
        for(const key of ['style','transform'])attrs.push([node,key,node.getAttribute(key)]);
      }
      const next=r.head.nextSibling;
      r.restore=()=>{
        r.core.insertBefore(r.head,next);
        for(const node of [r.thigh,r.neck,...r.sleeves])node.remove();
        stride.classList.remove('iw-slap');
        for(const [node,key,value] of attrs){
          if(node.getAttribute(key)===value)continue;
          if(value==null)node.removeAttribute(key);else node.setAttribute(key,value);
        }
      };
    }
    stride.style.transition='none';stride.style.transform='';
    stride.classList.add('iw-slap');
    r.toe=r.blade.querySelector('.iw-custom').childElementCount?51:47;
    r.stick.style.transform='';
    for(const node of [r.blade,r.shaft,r.glove,r.grip])node.style.transformOrigin='0 0';
    r.thigh=svg('path');r.thigh.setAttribute('stroke-width',13);r.thigh.setAttribute('fill','none');r.foot.before(r.thigh);
    r.sleeves=[0,1].map(()=>{
      const g=svg('g');g.setAttribute('fill','none');
      g.innerHTML='<path stroke-width="13"/><path stroke-width="9"/><path stroke="#f4fbff" stroke-width="8" stroke-linecap="butt"/>';
      g.children[1].setAttribute('stroke',r.jersey.querySelector('path')?.getAttribute('fill')||'currentColor');
      return g;
    });
    r.neck=svg('g');r.neck.append(r.head);r.stick.before(...r.sleeves,r.neck);
    if(!live)original.replaceWith(stride);
    return r;
  }

  function stance(r,skate,hips,dip,lift,press,push){
    const thighs=[];
    for(const k of ['foot','lead']){
      const rear=k==='foot',anchor=rear?[-17,1]:[12,4];
      r[k].style.transformOrigin=`${anchor[0]}px ${anchor[1]}px`;
      const local=new DOMMatrix(skate[k]);
      local.e+=(rear?-lift*5-5*push:2.4*Math.abs(press))-hips*.34;
      local.f-=dip+(rear?lift*5.5:0);
      if(rear)local.rotateSelf(lift*5.5*2.1);
      r[k].style.transform=local.toString();
      const knee=new DOMMatrix().translate(...anchor).multiply(local).translate(-anchor[0],-anchor[1]).transformPoint({x:anchor[0],y:-17});
      thighs.push(`M${rear?-10:10} -19L${knee.x} ${knee.y}`);
    }
    r.thigh.setAttribute('d',thighs.join(''));
  }

  function upper(r,twist,tilt,press,high,low,w,t,grip){
    const width=1-.30*Math.min(1,Math.abs(twist));
    const chest=new DOMMatrix().translate(4*twist,-21).skewY(9*twist).scale(width,1).translate(0,21);
    r.core.style.transform=`rotate(${tilt}deg)`;
    set(r.jersey,matrix(chest));set(r.number,matrix(chest.translate(8*twist,0).scale(r.dir??1,1)));
    set(r.neck,`rotate(${tilt} 0 -18)`);
    r.head.style.transform=`translate(${6-4*twist}px,-55px) rotate(${-tilt*.88}deg)`;
    set(r.legs,`translate(${press*2} 0) skewY(${press*6})`);
    const shoulder=new DOMMatrix().translate(0,-18).rotate(tilt).translate(0,18).multiply(chest);
    // Each glove stays on one end of its own arm. Never exchange shoulder
    // anchors or let a wrist rotate through the full arc of the blade.
    for(const [i,hand] of [high,low].entries()){
      const sleeve=r.sleeves[i],p=shoulder.transformPoint({x:i?-15.01:15.01,y:-34});
      const q=[p.x,p.y],dx=hand[0]-p.x,dy=hand[1]-p.y,d=Math.hypot(dx,dy);
      const el=[p.x+dx*.45+(i?-5:6),p.y+dy*.5+(i?9:-3)*(1-w)+(i?-3:3)*w];
      const roll=i?(-22+42*w-16*t):(22-40*w-15*t);
      set(i?r.grip:r.glove,`translate(${hand}) rotate(${roll*grip}) scale(${1-.12*grip}) translate(${i?'-16 9':'20 27'})`);
      const near=q.map((a,k)=>a*.15+el[k]*.85),far=hand.map((a,k)=>a*.18+el[k]*.82);
      const path=`M${q} L${near} Q${el} ${far} L${hand}`;
      sleeve.children[0].setAttribute('d',path);sleeve.children[1].setAttribute('d',path);
      const band=v=>hand.map((a,k)=>a*v+el[k]*(1-v));
      sleeve.children[2].setAttribute('opacity',clamp((d-12)/6));
      sleeve.children[2].setAttribute('d',`M${band(.27)} L${band(.27+Math.min(.45,3.1/Math.hypot(hand[0]-el[0],hand[1]-el[1])))}`);
    }
  }

  // Study 05: 8 ready, 62 loaded, 76 contact, 89 follow-through, 124 rest.
  function pose(r,f){
    const back=ease((f-8)/54),w=back*(1-clamp((f-62)/14)**1.65);
    const finish=clamp((f-76)/13),hold=1-ease((f-89)/35),t=(1-(1-finish)**2)*hold;
    const push=ease((f-62)/14)*hold,effort=.66+.34*r.power,strength=.78+.22*r.power;
    const wind=w*effort,transfer=push*effort,crouch=(.72*wind+.26*transfer)*(1-.38*t);
    const skate=visuals.skatePose({side:1,contact:transfer*.93,lift:Math.sin(Math.PI*finish)*.62*effort,
      crouch,dip:10*crouch,sway:transfer-wind,lean:transfer,rise:.72,turn:0});
    const unwind=ease((f-61)/20),pivot=ease((f-57)/17);
    const twist=strength*(unwind*hold*.91-back*(1-unwind)),press=strength*back*(2*pivot-1)*hold;
    const lift=strength*.5*ease((f-72)/10)*(1-ease((f-91)/23));
    const hips=-8*wind+8*transfer+press*1.7-6*push,extra=strength*w-lift*1.2;
    const dip=10*crouch+extra,tilt=-18*wind+21*transfer+twist*4;
    const blend=ease((f-8)/45)*hold;
    const gap=24*blend,rise=7*blend;
    set(r.stride,`translate(${-gap*(r.dir??1)} ${-rise})`);
    r.body.style.transform=`translate(${hips}px,${dip}px)`;
    stance(r,skate,hips,extra,lift,press,push);
    const x=1-9*w+8*t,y=-31+14*w-t;
    const endX=r.restX+gap-hips,endY=r.restY+rise-dip;
    const tx=endX+(-48-endX)*(1-(1-w)**2)+(59-endX)*t;
    const ty=endY+(-58-endY)*w**3+(-26-endY)*t;
    const dx=tx-x,dy=ty-y;
    const m=new DOMMatrix().translate(x,y).rotate(Math.atan2(dy,dx)*180/Math.PI)
      .scale(Math.hypot(dx,dy)/Math.hypot(r.toe+20,27.4),1)
      .rotate(-Math.atan2(27.4,r.toe+20)*180/Math.PI).translate(20,28.4);
    // Enter and leave the normal grip without popping the shaft back to its
    // static drawing. No interpolation across the loaded pose or contact.
    const grip=ease((f-8)/16)*(1-ease((f-101)/23));
    if(grip<1){
      for(const key of ['a','b','c','d','e','f']){
        const rest=key==='a'||key==='d'?1:0;
        m[key]=rest+(m[key]-rest)*grip;
      }
    }
    // The artwork anchors the cuff centres slightly off the shaft axis.
    // Match those exact centres and restore the resting sleeves before swap.
    for(const node of r.restArms)node.style.opacity=1-grip;
    for(const sleeve of r.sleeves)sleeve.style.opacity=grip;
    const high=m.transformPoint({x:-20,y:-27-1.4*grip});
    const slide=3*(1-w)*(1-t)*grip;
    const low=m.transformPoint({x:16-grip+slide,y:-9+1.6*grip+.6*slide});
    set(r.shaft,matrix(m));set(r.blade,matrix(m));
    upper(r,twist,tilt,press,[high.x,high.y],[low.x,low.y],w,t,grip);
  }
  // A seekable v05 without an autonomous clock. The actor can be mirrored,
  // but the rendered puck is not: mirror the rear edge in puck coordinates.
  function bind(actor,disk,dir,power){
    const r=rig(actor,true);
    r.power=power;r.dir=dir;
    const target=new DOMPoint(-13*dir,-2).matrixTransform(
      actor.getScreenCTM().inverse().multiply(disk.getScreenCTM()));
    r.restX=dir*target.x;r.restY=target.y;
    return {sample:f=>pose(r,f),restore:r.restore};
  }
  function reset(){
    if(!active)return;
    cancelAnimationFrame(active.frame);
    if(active.released)pose(active,124);
    active.stride.replaceWith(active.original);active=null;
  }
  function target(r){
    const disk=document.getElementById('disk');
    const local=r.actor.getCTM().inverse().multiply(disk.getCTM());
    r.restX=local.e-13*local.a;r.restY=local.f-2*local.d;
  }
  function start(actor,power,release,flight){
    reset();
    const r=active=rig(actor);r.power=power;
    // The last letter can leave the puck offset from the actor. Aim at the
    // normal 36/4 lane, then resolve the exact projected rim on release.
    r.restX=23;r.restY=2;
    const begin=performance.now(),duration=visuals.motionMs(release);
    // Leave up to two display frames before the goal celebration takes over.
    const air=visuals.motionMs(flight);
    r.after=Math.min(visuals.motionMs(235),Math.max(air*.7,air-36));
    function wind(now){
      if(active!==r)return;
      pose(r,8+68*clamp((now-begin)/duration));
      r.frame=requestAnimationFrame(wind);
    }
    wind(begin);
  }
  function contact(){
    const r=active;if(!r)return;
    cancelAnimationFrame(r.frame);
    target(r);pose(r,76);r.released=true;
    const begin=performance.now();
    function recover(now){
      if(active!==r)return;
      const t=clamp((now-begin)/r.after);
      if(t===1){reset();return}
      pose(r,76+48*t);
      r.frame=requestAnimationFrame(recover);
    }
    r.frame=requestAnimationFrame(recover);
  }
  return {start,contact,reset,bind,running:()=>!!active};
})();
