// Keep the draw version in the ticket: replaying a pre-v2 seed must not change its lesson.
const attackLibrary=(()=>{
'use strict';
const clamp=t=>Math.max(0,Math.min(1,t)),mix=(a,b,t)=>a+(b-a)*t,lerp=(p,q,t)=>p.map((v,j)=>mix(v,q[j],t)),smooth=t=>t*t*(3-2*t);
const plays=[['Контратака',1,2],['Треугольник',2,4],['Смена фланга',2,5],['От синей линии',3,6],['Позиционная атака',4,7],['На пустой угол',1,3],['Добивание',2,5]];
plays.push(['Объезд ворот',1,1],['Пас из-за ворот',2,2]);
let last=-1,previous=0,finisher=0,frame;
function drawPlay(ticket){
 const {last,previous,force}=ticket;
 let seed=ticket.seed;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const rand=(a,b)=>a+random()*(b-a),pick=a=>a[Math.floor(random()*a.length)];
 const draw=rand(0,100);let n=[10,30,55,75,87,95,100].findIndex(v=>draw<v)+1;
 if(previous>=6&&n>=6)n=pick([2,3,4]);
 // Only the positional play supports seven passes. Avoid an empty draw after it.
 if(n===7&&last===4)n=5;
 const options=plays.slice(0,7).map((p,i)=>i).filter(i=>plays[i][1]<=n&&plays[i][2]>=n);
 // No consecutive wraparounds: p/(1+p) = 1/6 of all random draws.
 const chance=ticket.version===2 ? .20 : .06;
 const k=force>=0?force:last<7&&random()<chance?pick([7,8]):pick(options.filter(i=>i!==last));
 if(force>=0||k>=7)n=Math.floor(rand(plays[k][1],plays[k][2]+1));
 return {k,n,rand,pick,random};
}
// Match the two authored bends only. Timing stays in play seconds, including
// the original catch, prompt and release; no turns from defenders' small drifts.
function wrapRoute(path,travel){
 let peak=0,entry=.12;
 for(let i=1;i<=travel*100;i++)if(path(i/100)[0]>path(peak)[0])peak=i/100;
 for(;entry<peak;entry+=.01){
   const [x,y]=path(entry),[nx,ny]=path(entry+.13);
   if(nx>x&&ny-y>2.5&&ny-y>.21*(nx-x))break;
 }
 const start=entry-.36,apex=entry+.46,end=peak+.36;
 function clock(t){
   if(t<=start||t>=end)return t;
   return t+.31*(t<apex?smooth((t-start)/(apex-start)):1-smooth((t-apex)/(end-apex)));
 }
 return {entry,peak,path:t=>path(clock(t))};
}
// Non-wrap roles share the advance and angular speed. The difference of
// two unit waves is bounded by 2|sin(Δphase/2)|, even between prompts.
// Keep the point behind both the slot and the high wing. Where a wing
// can reach the slot's x lane, reserve vertical space before cutting in.
function spaceLanes([high,low,point,slot]){
 const swing=(a,b)=>2*Math.abs(Math.sin((a.phase-b.phase)/2));
 const gapX=(a,b)=>a.x-b.x-18*swing(a,b);
 if(slot){
   // Taper extra clearance for the closest point/slot approaches.
   const gap=gapX(slot,point),pad=Math.min(10,Math.max(0,25-gap));
   point.x-=Math.max(0,58+pad-gap,58-gapX(high,point));
 }
 // The stand camera compresses vertical gaps. Keep the near helmet below
 // the far number at full scale, or leave enough x for perspective drift.
 const across=58,vertical=62;
 high.x+=Math.max(0,across-gapX(high,point));
 if(!slot)return;
 if(gapX(high,slot)<across)slot.y=Math.max(slot.y,high.y+vertical);
 if(gapX(low,slot)<across)low.y=Math.max(low.y,slot.y+vertical);
 for(const wing of [high,low]){
   if(gapX(wing,slot)>=across)continue;
   const sign=Math.sign(wing.cut),wave=13*swing(wing,slot);
   const room=sign*(slot.y-wing.y)-vertical;
   wing.cut=sign*Math.min(19,Math.max(0,room-wave));
   // Blend only the cross-ice wave, never push a wing towards the boards.
   if(wave>room)wing.follow={phase:slot.phase,weight:1-room/wave};
 }
}
function generate(force=-1,saved=null){
 const ticket=saved||{version:2,seed:Math.floor(Math.random()*4294967296),last,previous,finisher,force};
 const g=geometry(ticket);
 last=g.k;previous=g.n;finisher=g.numbers[g.k===6?1:g.carriers.at(-1)];
 return g;
}
// No arena, draw history, animation clock or implicit random input.
function geometry(ticket){
 const {k,n,rand,pick,random}=drawPlay(ticket);
 const count=[2,3,pick([3,4]),4,4,pick([2,3]),3,2,3][k],reds=k>=7?2:k===0?1:Math.min(count,pick([2,2,3,4]));
 const side=pick([-1,1]),flip=y=>side===1?y:320-y;
 // Positions are roles, not jersey numbers: high wing, low wing, point, slot.
 const shape=[ [573,91],[602,226],[396,159],[503,154] ];
 if(count===2)shape[0][0]=rand(490,573);
 if(k===3)shape[2][0]=rand(405,455);
 if(k===5||k===6){shape[1]=[570,226];shape[0]=[550,90]}
 if(k===1)shape[2][0]=rand(423,477);
 if(k===2){shape[0][0]=rand(473,540);shape[1][0]=rand(552,614)}
 if(k===4)shape[3][0]=rand(490,536);
 const center=k===7?0:k===8?1:k===3?2:k===6?0:k===2||k===5?1:k===4?pick([0,1,3]):pick([0,1]);
 const numbers=[1,2,3,4];for(let j=3;j>0;j--){const r=Math.floor(rand(0,j+1));[numbers[j],numbers[r]]=[numbers[r],numbers[j]]}
 const scorer=k===6?1:center;if(numbers[scorer]===ticket.finisher){const j=(scorer+1)%count;[numbers[scorer],numbers[j]]=[numbers[j],numbers[scorer]]}
 const order=[center];while(order.length<=n){let allowed=Array.from({length:count},(_,j)=>j).filter(j=>j!==order[0]);
 if(order.length===1&&[2,5].includes(k))allowed=[0];else if(order.length===1&&k===3)allowed=[0,1,3];else if(count>2&&order.length>1&&random()<.8)allowed=allowed.filter(j=>j!==order[1]);
 order.unshift(pick(allowed))}
 if(k>=7)order.splice(0,order.length,...(k===7?[1,0]:[2,0,1]));
 const rebound=k===6,quick=k===5||k===2||random()<.23;
 let start=k===0?rand(270,355):k===4?rand(25,95):Math.min(rand(140,330),n*95+65);
 const duration=k===7?4.4:k===8?4.65:n*1.12+(quick?.22:.69),end=duration+(rebound?1.26:.44),goal=[rand(740,756),pick([rand(92,111),rand(151,174)])];
 const lanes=shape.slice(0,count).map(([x,y],j)=>{
   const phase=rand(0,6.28),dx=rand(-18,18),dy=rand(-9,9);
   return {phase,x:Math.min(570,x)+dx,y:y+dy,cut:j===0?19:j===1?-19:0};
 });
 if(k<7&&count>=3)spaceLanes(lanes);
 const paths=lanes.map(({phase,x,y,cut,follow})=>{
   return t=>{const u=clamp(t/duration),angle=u*(2.5+n*.83),v=phase+angle;
     const advance=start*(1-u)*(1-.14*u);
     const sway=follow?mix(Math.cos(v),Math.cos(follow.phase+angle),follow.weight):Math.cos(v);
     return [x-advance+Math.sin(v)*18,flip(y+sway*13+Math.sin(u*3.14)*cut)]}
 });
 let wrap;
 if(k>=7){
   // Route outside the posts. The release lane passes below the mesh, never through it.
   const route=k===7?[[425,97],[560,80],[687,76],[802,78],[833,144],[818,215],[727,230],[651,214]]:
     [[420,103],[562,78],[695,75],[801,80],[831,133],[830,185],[785,222]];
   const travel=k===7?4.26:3.55;
   paths[0]=t=>{
     const f=clamp(t/travel)*(route.length-1),i=Math.min(route.length-2,Math.floor(f)),u=f-i;
     const a=route[Math.max(0,i-1)],b=route[i],c=route[i+1],d=route[Math.min(route.length-1,i+2)];
     return b.map((v,j)=>v+.5*u*(c[j]-a[j]+u*(2*a[j]-5*v+4*c[j]-d[j]+u*(3*v-3*c[j]+d[j]-a[j]))));
   };
   wrap=wrapRoute(paths[0],travel);paths[0]=wrap.path;
   paths[1]=t=>lerp([265,222],k===7?[515,154]:[562,214],smooth(clamp(t/duration)));
   if(k===8)paths[2]=t=>lerp([236,131],[435,117],smooth(clamp(t/duration)));
 }
 // #90: only the point carrying behind the slot needs the extra lane.
 // Full reach + puck radius + rear skate, with 2 units for depth.
 const passes=order.slice(1).map((to,i)=>{
   const b=k===8&&i===1?4.15:(i+1)*1.12;
   return {a:k===8&&i===1?3.75:b-rand(.42,.58),b,from:order[i],to};
 });
 if(count===4&&order.includes(2)){
   let shift=0;
   function reserve(t,reach){
     const [x,y]=paths[2](t),[sx,sy]=paths[3](t);
     if(sy-y < -32||sy-y > 48)return;
     shift=Math.max(shift,reach+15.1+26+2-(sx-x));
   }
   order.forEach((role,i)=>{
     if(role!==2)return;
     const catchAt=i?passes[i-1].b:0,release=passes[i]?.a??duration;
     if(i)reserve(catchAt,44);
     reserve(Math.max(catchAt,release-.20),i===n?66:78);
   });
   if(shift>0){
     const path=paths[2];
     paths[2]=t=>{const [x,y]=path(t);return [x-shift,y]};
   }
 }
 // #90: reserve the rear skate only when it lies in the current carrier's
 // projected puck lane. Leave the shot route and both board margins intact.
 if(k>=1&&k<=4){
   const dx=paths.map(()=>0),depth=y=>1/(1-(y-140)*.00072);
   function reserve(i,t,reach){
     const [x,y]=paths[i](t),z=depth(y);
     for(let j=0;j<count;j++)if(j!==i){
       const [u,v]=paths[j](t),r=depth(v)/z;
       const gap=(u+dx[j]-400)*r-(x+dx[i]-400);
       if(gap<0||j===scorer)continue;
       // In local units, the two cross cuts end at -10 / +18. At
       // reception the puck instead sits at +11. Round off the rim.
       const h=.94*((v-140)*r-(y-140));
       const d=Math.max(0,h-25*r-(reach===44?11:18),(reach===44?11:-10)-h-6*r)/10.4;
       if(d>=1)continue;
       const need=reach+15.1*Math.sqrt(1-d*d)+26*r-gap;
       if(need<=0)continue;
       if(lanes[j].x+dx[j]+(need+1)/r+18<=608)dx[j]+=(need+1)/r;
     }
   }
   order.forEach((i,h)=>{
     const b=h?passes[h-1].b:0;
     if(h)reserve(i,b,44);
     reserve(i,Math.max(b,(passes[h]?.a??duration)-.20),h===n?66:78);
   });
   paths.forEach((path,i)=>{if(dx[i])paths[i]=t=>{const [x,y]=path(t);return [x+dx[i],y]}});
 }
 // Limit the shared run-up, not individual strides, to clear the home crease.
 if(!wrap)start=Math.min(start,...paths.map(path=>path(0)[0]+start-184));
 const blade=(j,t)=>{const [x,y]=paths[j](t);return [x+36,y+4]};
 const events=passes.map(({a,b,from,to})=>({a,b,from,to,p:blade(from,a),q:blade(to,b),label:'Пас на № '+numbers[to]}));

 const shot=(a,b,from,q,label)=>({a,b,from,to:null,p:blade(from,a),q,label,shot:true});
 if(rebound){events.push(shot(duration,duration+.31,0,[680,133],'Бросок!'),{a:duration+.31,b:duration+.79,p:[680,133],q:blade(1,duration+.79),from:null,to:1,label:'Вратарь отбил!'},shot(duration+1.01,end,1,goal,'Добивание!'))}
 else events.push(shot(duration,end,center,goal,quick?'В касание!':k===3?'Щелчок!':'Бросок!'));
 function puck(t){let j=order[0];for(const e of events){if(t<e.a)return blade(j,t);if(t<=e.b)return lerp(e.p,e.q,(t-e.a)/(e.b-e.a));j=e.to}return goal}
 // Each defender picks one continuous lane for the entire play. Evaluate clearance
 // over time, not by pushing overlapping sprites apart during individual frames.
 const turns=events.filter(e=>e.from!==null);
 const holds=turns.map((e,i)=>Math.max(i?turns[i-1].b:0,e.a-.20));
 const defense=[];
 const sample=holds.concat(Array.from({length:25},(_,i)=>i*duration/24));
 const occupied=sample.map(t=>paths.map(fn=>fn(t)).concat([[688,155]]));
 for(let r=0;r<reds;r++){
   const preferred=[100,219,164,162][r],phase=rand(0,6.28);
   let best,lowest=Infinity;
   for(const x0 of [641,599,553,497,444,384,320])for(const lane of [84,119,157,195,230]){
     const path=t=>{
       const u=clamp(t/duration),s=phase+u*(2+n*.65);
       const progress=u+.12*u*(1-u);
       const x=x0-Math.min(start,x0-164)*(1-progress)+10*Math.sin(s);
       return [x,flip(lane+8*Math.cos(s))];
     };
     let cost=0;
     for(let j=0;j<sample.length;j++){
       const [x,y]=path(sample[j]),[ax,ay]=occupied[j][r];
       cost+=.09*Math.abs(y-flip(preferred))+.12*Math.abs(x-ax-55)+.04*Math.abs(y-ay);
       for(let h=0;h<occupied[j].length;h++){
         const [qx,qy]=occupied[j][h];
         const dist=Math.hypot((x-qx)*1.22,y-qy);
         if(dist<80)cost+=(80-dist)**2;
         // Opposite-facing helmets are 12 units closer than the skate anchors.
         if(h<count){
           const heads=Math.hypot(x-qx-12,y-qy);
           if(heads<52)cost+=16*(52-heads)**2;
         }
       }
       // At a prompt keep the defender's face away from the resting puck.
       if(j<holds.length){
         const [cx,cy]=occupied[j][turns[j].from];
         const gap=Math.hypot(x-6-cx-44,y-58-cy-11);
         if(gap<48)cost+=8*(48-gap)**2;
       }
       if(cost>=lowest)break;
     }
     if(cost<lowest){lowest=cost;best=path}
   }
   defense.push(best);sample.forEach((t,j)=>occupied[j].push(best(t)));
 }
 const rush=holds.map(t=>paths.map(path=>path(t)));
 const carriers=turns.map(e=>e.from);
 if(wrap)Object.assign(wrap,{catch:turns[0].b,step:k===7?.54:.35});
 return {ticket,k,n,wrap,title:plays[k][0],paths,defense,numbers,turns,holds,rush,carriers,puck,duration,end,goal,rebound:events.find(e=>e.from===null)};
}
// The arena owns the fixed rink. End the previous route before starting a new one.
function rink(){
 cancelAnimationFrame(frame);
 window.RinkTurn?.reset();
}
function challenge(g,step){
 const [x,y]=g.rush[step][g.carriers[step]],t=g.holds[step];
 const options=g.defense.map((fn,id)=>({id,p:fn(t)}));
 const cost=([a,b])=>g.k>=7&&step===1?-b:Math.hypot(a-x-54,b-y);
 return options.sort((a,b)=>cost(a.p)-cost(b.p))[0];
}
// Resting blade in skater space. The near edge of the blade touches the
// back rim of the puck; neither the carrier nor the logical play is shifted.
function contact(point,side=1){return visuals.contact(...point,44*side,11,visuals.playerScale??1)}
function animate(g,step,flight,restoring,player,puck,power,blocked=false){
 cancelAnimationFrame(frame);
 const final=step===g.turns.length;
 const stop=final?g.end:g.holds[step];
 // The cup can insert a reception prompt and a carry before the real shot.
 const outIndex=g.wrap?g.turns.findIndex(e=>e.from===0&&!e.carry):-1;
 const out=g.turns[outIndex],pass=g.turns[0];
 const wrap=g.wrap&&{...g.wrap,hold:g.holds[outIndex]};
 const event=g.turns[step-1];
 const passing=event&&!event.shot&&!event.carry;
 const endpoint=blocked&&final?[693,155]:event?.q;
 const rebound=event?.shot&&!final?g.rebound:null;
 let receive,releasePoint;
 if(event?.shot&&g.k!==3)releasePoint=contact(g.paths[event.from](event.a));
 if(passing){
   releasePoint=contact(g.paths[event.from](event.a));
   receive=contact(g.paths[event.to](event.b));
 }
 const sample=(t,override)=>{
   let runner;
   g.paths.forEach((fn,j)=>{
     const actor=player('blue-'+j,...fn(t),'blue',String(g.numbers[j]));
     if(j===0&&wrap&&actor){runner=actor;actor.dataset.wrap='true'}
   });
   g.defense.forEach((fn,j)=>player('red-'+j,...fn(t),'red',String(j+5)));
   const watch=g.puck(Math.max(0,Math.min(t-.22,g.duration)));
   const dive=smooth(clamp((t-g.duration)/.45));
   player('goalie',705-17*clamp(t/g.duration)+9*dive,155+(watch[1]-155)*.34+(g.goal[1]>135?12:-12)*dive,'keeper');
   // Logical positions (including the keeper's target) stay in rink space.
   // Only the carrier's stick supplies the visible contact and release point.
   let pose;
   if(!override&&passing&&t>=event.a&&t<event.b){
     if(wrap&&event===pass&&runner)receive=RinkTurn.atRest(runner,wrap.path(pass.b),false);
     pose=PuckEngine.sample(releasePoint,receive,(t-event.a)/(event.b-event.a),'pass');
     override=[pose.x,pose.y];
   }
   if(!override&&!final&&(!event||!event.shot)){
     override=contact(g.paths[g.carriers[step]](t));
   }
   if(wrap&&runner){
     if(t>=wrap.catch&&t<=wrap.hold){
       pose={phase:'carry'};
       override=RinkTurn.sample(runner,wrap,t);
     }else if(t>=out.a){
       if(runner.dataset.facing!=='left')RinkTurn.sample(runner,wrap,wrap.hold);
       RinkTurn.release();
       if(t<=out.b){
         releasePoint??=RinkTurn.atRest(runner,wrap.path(out.a),true);
         pose=PuckEngine.sample(releasePoint,receive||out.q,(t-out.a)/(out.b-out.a),'pass');
         override=[pose.x,pose.y];
       }
     }
   }
   if(event?.shot&&t>=event.a){
     if(rebound&&t>event.b){
       const receiver=g.paths[rebound.to];
       pose=PuckEngine.sample(event.q,contact(receiver(rebound.b)),
         (t-event.b)/(rebound.b-event.b),'rebound');
       if(t>=rebound.b)[pose.x,pose.y]=contact(receiver(t));
     }else{
       pose=PuckEngine.sample(releasePoint||event.p,endpoint,
         (t-event.a)/(event.b-event.a),rebound||blocked?'block':'shot');
     }
     override=[pose.x,pose.y];
   }
   if(!pose&&passing&&t>=event.b)pose={phase:'receive',layer:'field'};
   if(!pose&&event?.carry)pose={phase:'carry'};
   const [px,py]=override||g.puck(t);
   puck(px,py,pose);
 };
 if(!step||restoring){sample(stop);return 0}
 const release=final?155:95;
 const factor=visuals.motionMs(1);
 const after=(stop-event.b)*1000/factor,ms=release+flight+after;
 const disk=new DOMMatrix(getComputedStyle(document.getElementById('disk')).transform);
 const visible=visuals.unproject(disk.m41,disk.m42);
 // Keep the whole skate around the net visible, not compressed into a pass.
 if(event.carry){
   const elapsed=(stop-event.a)*1000,started=performance.now();
   function skate(now){
     const t=Math.min(stop,event.a+Math.max(0,now-started)/1000);
     sample(t);
     if(wrap&&t-event.a<.14){
       // Blend out the last letter's visible offset before entering the bend.
       const node=document.getElementById('disk'),m=new DOMMatrix(node.style.transform);
       puck(...lerp(visible,visuals.unproject(m.e,m.f),smooth((t-event.a)/.14)));
     }
     if(t<stop)frame=requestAnimationFrame(skate);
   }
   frame=requestAnimationFrame(skate);
   return Math.ceil(elapsed/factor);
 }
 if(event===out)releasePoint=RinkTurn.atRest(document.querySelector('#figures [data-wrap]'),wrap.path(out.a),true);
 const start=performance.now();let released=false,deflected=false;
 function tick(now){
   const dt=Math.max(0,now-start)/factor;
   const t=dt<release?mix(g.holds[step-1],event.a,dt/release):dt<release+flight?
     mix(event.a,event.b,(dt-release)/flight):Math.min(stop,event.b+(dt-release-flight)*factor/1000);
   if(dt>=release&&!released){
     // Render the actual release point once, even when a frame straddles it.
     // Keep the original flight clock: no extra wait before the next prompt.
     const slap=final&&g.k===3&&window.SlapShot?.running();
     if(slap)sample(event.a,event.p);
     visuals.wake(...(receive||endpoint),flight,power);
     released=true;
     if(slap&&dt<release+flight){frame=requestAnimationFrame(tick);return}
   }
   // Show contact with the pad even if a slow frame straddled the bounce.
   if(rebound&&t>=event.b&&!deflected){
     deflected=true;
     sample(event.b);
     if(t<stop){frame=requestAnimationFrame(tick);return}
   }
   sample(t,dt<release?lerp(visible,releasePoint||event.p,dt/release):null);
   if(dt<ms)frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
 return Math.ceil(ms);
}
function triangle(ticket){
 return geometry({...ticket,force:1});
}
return {geometry,triangle,plays,drawPlay,generate,rink,animate,challenge,contact};
})();
if(typeof window!=='undefined')window.Attack=attackLibrary;
if(typeof module!=='undefined')module.exports=attackLibrary;
