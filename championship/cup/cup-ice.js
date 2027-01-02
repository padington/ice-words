'use strict';

// A period has one rink and one playhead. Frames describe destinations only.
function coachIce(initial,onArrival,{fullTeam=false,playback=null}={}) {

  const $ = id => document.getElementById(id);
  const ice = $('ice'), figures = $('figures'), disk = $('disk');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const expand = frame => fullTeam ? coverView(reboundView(HokLines.expand(reduced.matches?frame:HokSlide.track(frame)))) : frame;
  // Old breakaway plans and the return after a second chance retain the
  // original support line. Project only the marker, never the saved plan.
  function coverView(frame){
    const {players,puck,kind}=frame,owner=puck.owner;
    // Clear the upper rebound before either team has won the puck.
    if(kind==='rebound'&&puck.x===194&&puck.y===74&&players[8][0]===202&&
        players[8][1]===140&&players[9][0]===270)
      return {...frame,players:{...players,8:[232,140]}};
    if(!['pickup','deke'].includes(kind)||![5,8].includes(owner))return frame;
    const marker=owner===5?4:9,[x,y]=players[owner];
    if(x!==202||y!==140||players[marker][0]!==270)return frame;
    return {...frame,retryMarker:kind==='pickup'?marker:null,
      players:{...players,[marker]:marker===4?[135,180]:[135,80]}};
  }
  // All phases are selected from the current checkpoint alone. A saved shot
  // has no owner. The first finish follows a pass (slide is present, even
  // when zero); a second finish after a pickup does not.
  function reboundView(frame){
    const {kind,players,puck,direction}=frame;
    const wrap=HokWrap.step(frame,4,-1).players;
    const at=(x,y)=>puck.owner===null&&puck.x===x&&puck.y===y;
    if(!HokLines.ids.every(id=>id===1||players[id].every((v,i)=>v===wrap[id][i])))return frame;
    const [gx,gy]=players[1];
    if(gx!==94||![134,150,168].includes(gy))return frame;
    const view=(stage,pose)=>({...frame,stage,players:{...players,...pose}});
    const high={4:[101,72],5:[273,174],9:[162,119],8:[226,119]};
    const low={4:[162,158],5:[226,158],9:[170,85],8:[232,85],2:[124,248],3:[273,247]};
    const crease={...low,4:[154,121],5:[252,170],9:[204,68],8:[262,83]};
    if(kind==='pass'&&direction===-1&&puck.owner===5&&gy===150&&frame.slide===0)
      return view('slot',{4:[153,87],9:[145,204],8:[205,179],5:[273,174]});
    // After the steal behind the net, stay below the keeper until the
    // carrier has rounded the post. Do not borrow the high pickup route.
    if(kind==='carry'&&direction===1&&puck.owner===9&&gy===150)
      return view('escape',{4:[153,87],9:[145,204],8:[205,179],5:[273,174]});
    if(kind==='block'&&frame.blocker===4&&at(197,177))
      return view('screen',{4:[164.91,174.27],9:[234,169],8:[282,139],5:[316,192]});
    // A second stop after the loose puck: 9 reaches across the crease
    // instead of taking a straight line through the keeper.
    if(kind==='block'&&frame.blocker===9&&at(125,207))
      return view('secondBlock',{...high,9:[146.14,194.70],8:[226,134]});
    if(kind==='shot'&&direction===-1&&gy===150){
      if(at(146,125))return view('fired',{...high,9:[162,68],8:[220,103]});
      if(at(146,155))return frame.slide===0
        ?view('slotShot',{...high,9:[162,80],8:[226,100],5:[266,182]})
        :view('repeat',{...low,4:[162,201],5:[228,179]});
    }
    if(kind==='save'&&direction===1&&(puck.owner===1||at(109,124)||at(109,156)))return view('save',crease);
    if(direction===-1&&((kind==='post'&&(at(70,188)||at(70,92)))||
        (kind==='miss'&&(at(42,64)||at(42,216)))||kind==='goal'))return view(kind,crease);
    if(kind==='rebound'&&direction===1){
      if(at(163,120))return view('inside',{...high,4:[88,68],9:[162,150],8:[222,146]});
      if(at(235,120))return view('deflected',{4:[143,121],9:[218,142],8:[274,128],5:[294,182]});
      if(at(194,74))return view('high',high);
      if(at(194,206))return view('low',low);
    }
    if(kind==='pickup'){
      if([9,8].includes(puck.owner))return view('exit',{...high,
        9:[162,puck.owner===9?86:68],8:[226,puck.owner===8?86:68]});
      if([4,5].includes(puck.owner))return view('lower',{...low,
        4:[162,puck.owner===4?188:206],5:puck.owner===5?[226,188]:[241,192]});
    }
    if((kind==='outlet'||kind==='intercept')&&gy!==150)return view('outlet',low);
    return frame;
  }
  function exitPath(a,b,id,t,stage){
    // Clear the upper boards before 7 cuts across both centres.
    if(stage==='goal'){
      const turn={4:[206,176],9:[222,123],8:[274,145],5:[304,199],2:[120,240],3:[250,251],7:[325,69]};
      const mid=turn[id]||a;
      return t<.32?blend(a,mid,t/.32):blend(mid,b,(t-.32)/.68);
    }

    const gate=stage==='exit' ? {4:[165,139],9:[222,137],8:[279,137],5:[291,198],7:[300,69]} :
      {4:[163,193],9:[208,138],8:[271,137],5:[291,198],7:[300,69],2:[124,248],3:[238,251]};
    const lane={...gate,4:[163,180],7:[id===7?Math.max(126,b[0]):126,70],2:[88,236],3:[200,244]};
    const g=gate[id]||a,h=lane[id]||g;
    const open=stage==='escape'?.32:.25;
    if(stage==='escape'&&t<open){
      const mid={4:[150,152],9:[210,163],8:[259,136],5:[293,189],2:[145,251],3:[240,251],7:[308,71]};
      return t<.20?blend(a,mid[id]||a,t/.20):blend(mid[id]||a,g,(t-.20)/.12);
    }
    return t<open?blend(a,g,t/open):t<.77?blend(g,h,(t-open)/(.77-open)):blend(h,b,(t-.77)/.23);
  }
  initial=expand(initial);
  const scale = (visuals.playerScale ?? 1)*(fullTeam ? .88 : 1), transition = disk.style.transition;
  const mix = (a,b,t) => a + (b-a)*t;
  const blend = (a,b,t) => [mix(a[0],b[0],t),mix(a[1],b[1],t)];
  const smooth = t => t*t*(3-2*t);
  visuals.fullRink();
  disk.style.transition = 'none';
  const actors = new Map();
  for (const id of fullTeam ? HokLines.ids : [1,31,4,5,9,8]) {
    const home = fullTeam ? HokLines.isHome(id) : [1,4,9].includes(id);
    const keeper = id === 1 || id === 31;
    const g = document.createElementNS(ice.namespaceURI,'g');
    visuals.player(g,keeper ? 'keeper' : home ? 'blue' : 'red',String(id),home);
    if (home) {
      g.classList.add('club-skater');
      // Shirt 1 is already on the goalie; 7 wears the first skater’s kit.
      g.dataset.player = keeper ? 'keeper' : id===7 ? '1' : String(id);
      Equipment.dress(g,club.wallet,g.dataset.player,false);
    } else if (!keeper) visuals.fitUniform(g,rivalKit.field);
    RinkTurn.faceDefender(g,home);
    g.style.transition = 'none';
    const ring = document.createElementNS(ice.namespaceURI,'ellipse');
    for (const [name,value] of Object.entries({rx:34,ry:10,cy:4,fill:'none',
      stroke:home ? '#ef392e' : '#1665c9','stroke-width':3})) ring.setAttribute(name,value);
    g.prepend(ring);
    figures.append(g);
    const joints = {};
    for (const name of ['body','foot','lead','core','head','stick','blade','mitt','left-pad','right-pad']) {
      joints[name] = g.querySelector('.iw-'+name);
    }
    if (!keeper) {
      joints.foot.style.transformOrigin = '-14px 1px';
      joints.lead.style.transformOrigin = '15px 4px';
    }
    actors.set(id,{g,keeper,ring,joints,home,y:0});
  }

  let soloGrip,slap,crossHands;
  // Keep the gloves solid while the projected stick shortens. The upper
  // glove already pivots at its grip, the lower one at the SVG origin.
  function bindHands(g){
    const high=g.querySelector('.iw-glove'),low=g.querySelector('.iw-grip');
    const saved=[high,low].map(n=>[n,n.getAttribute('transform')]);
    return {
      sample({a,b}){
        const undo=`matrix(${1/a},${-b/a},0,1,0,0)`;
        high.setAttribute('transform',undo);
        low.setAttribute('transform',`translate(16 -9) ${undo} translate(-16 9)`);
      },
      restore(){
        for(const [n,value] of saved){
          if(value===null)n.removeAttribute('transform');else n.setAttribute('transform',value);
        }
      }
    };
  }
  function contact(puck) {
    if (puck.owner == null) return [puck.x,puck.y];
    const actor=actors.get(puck.owner),joint=actor.joints[puck.anchor];
    if(soloGrip?.owner===puck.owner && puck.anchor==='blade'){
      // Measure the actual dressed, mirrored blade. The original fake
      // changes which edge touches the rubber; never lift the puck with
      // the wrists. The pad of the blade must still overlap its rim.
      const {grip,fake,transfer,edge,wrist}=soloGrip;
      const bill=actor.joints.body.parentNode.getCTM();
      const tip=new DOMPoint(47,-1).matrixTransform(bill.inverse().multiply(joint.getCTM()));
      const dx=mix(-11,7+12*transfer+4*wrist,grip);
      const dy=mix(4,3+7*fake-edge-5*wrist,grip);
      const reach=Math.max(1,Math.hypot(dx/13,dy/8));
      const center=new DOMPoint(tip.x+dx/reach,tip.y+dy/reach)
        .matrixTransform(ice.getCTM().inverse().multiply(bill));
      return visuals.unproject(center.x,center.y);
    }
    const point = puck.anchor === 'right-pad'?new DOMPoint(12,-5):puck.anchor === 'mitt' ? new DOMPoint(31,-15) : new DOMPoint(36,3);
    const hit = point.matrixTransform(ice.getCTM().inverse().multiply(joint.getCTM()));
    return visuals.unproject(hit.x,hit.y);
  }

  const skaters = [];
  // A pending shot is not a goal: the next answer decides save or goal.
  const segments = {goal:'shot',shot:'attempt',save:'block',block:'deflect',outlet:'pass'};
  function placePuck(pose) {
    return PuckEngine.fullRink(pose,skaters,scale);
  }

  // Only the local joints of free skaters. Never adjust the route, the
  // owner's contact or the timing of a scripted contest to hide a shared glide.
  const supportBeats=[[.07,.84,.93],[.33,1,.7],[.14,.94,.54],[.49,1,.32],[.23,.91,.35]];
  const markingBeats=[[0,.74,1],[.205,.95,.84],[.415,1,.61],[.04,.91,.46],[.28,.984,.26]];
  let stridePlan;
  function strideRoles(from,to){
    if(stridePlan?.from===from&&stridePlan.to===to)return stridePlan.roles;
    const owner=to.puck.owner??from.puck.owner;
    const [x,y]=to.players[owner]||[400,140],roles={};
    for(const home of [true,false]){
      const group=HokLines.ids.filter(i=>HokLines.isHome(i)===home&&
        ![1,31,from.puck.owner,to.puck.owner,from.blocker,to.blocker].includes(i));
      // Short support/pressure, second wave, then quiet edges on the far side.
      const beats=home===HokLines.isHome(owner)?supportBeats:markingBeats;
      const cost=i=>{const [u,v]=to.players[i];return Math.hypot(x-u,y-v)+.4*Math.abs(y-v)};
      group.sort((a,b)=>cost(a)-cost(b));
      group.forEach((i,j)=>{roles[i]=beats[j]});
    }
    stridePlan={from,to,roles};
    return roles;
  }
  // Phase follows distance travelled. Both blades settle at the checkpoint,
  // including after a reload, without a trailing step during the question.
  function stride(a,b,progress,id,home,grip=null,gripSide=0,beat=null,time=0,track=null) {
    const distance = Math.hypot(b[0]-a[0],b[1]-a[1]);
    let side,load,push,lift,weight;
    if(beat){
      const [start,end,drive]=beat;
      // A long recovery needs a committed push too. Keep it broad instead
      // of squeezing multiple steps into the short flight of one pass.
      const long=clock(distance,105,210);
      const begin=start*(1-.55*long),finish=mix(end,1,.5*long);
      const u=Math.max(0,Math.min(1,(time-begin)/(finish-begin)));
      const strength=Math.min(1,Math.max(0,(distance-10)/54))*mix(drive,.65+.35*drive,long);
      const wave=(p,q,r)=>strength*(u<q?clock(u,p,q):1-clock(u,q,r));
      side=(Math.sign(b[1]-a[1])||Math.sign(b[1]-140)||1)*(home?1:-1);
      load=wave(0,.28,.72)*.77;
      push=wave(.10,.51,.89);
      lift=wave(.4,.71,1)*.83;
      weight=wave(.04,.45,.97);
    }else{
      const count=track?.spans||Math.max(1,Math.round(distance/82));
      const phase=(track?.start||0)+progress*count,u=phase%1;
      side=(Math.floor(phase)+(id===4||id===8?1:0))%2?-1:1;
      const power=reduced.matches?0:Math.min(1,distance/55);
      const pulse=(a,b,c,d)=>power*clock(u,a,b)*(1-clock(u,c,d));
      load=pulse(0,.17,.23,.49);push=pulse(.15,.43,.49,.74);
      lift=pulse(.44,.59,.63,.83);weight=pulse(.08,.38,.57,.90);
    }
    const dip=5*load,hips=2.5*side*weight;
    const parts = visuals.skatePose({side,contact:0,lift:0,crouch:0,dip,
      sway:hips/2,lean:.55*load+.25*push,rise:.5,turn:0});
    const forward = Math.sign(b[0]-a[0])*(home?1:-1);
    for (const [name,leg] of [['foot',1],['lead',-1]]) {
      const drive = side===leg ? push : 0, up = side===leg ? lift : 0;
      parts[name] = `translate(${-hips-forward*13*drive}px,${-dip-9*up}px) rotate(${forward*(12*drive+16*up)}deg) skewX(${-7*load}deg)`;
    }
    if(grip!==null){
      // Project one circular sweep onto the ice. Compensate the hip shift
      // before the skater mirrors, or the tip jumps by twice the sway.
      const angle=.56,radius=36/Math.sin(angle),arc=angle*(1-2*gripSide);
      const x=radius*Math.abs(Math.sin(arc)),y=radius*(Math.cos(arc)-Math.cos(angle));
      const clearance=reduced.matches?0:5*Math.sin(Math.PI*progress);
      grip.sample(x/36,y+clearance+dip);
      parts.stick=`translate(${x-36-hips}px,${y+clearance}px)`;
    }
    return parts;
  }

  // A partial word and its completion sample one arc, never a chord across the net.
  function lowCut(frame){
    return fullTeam&&frame.kind==='deke'&&frame.solo?.direction<0&&frame.puck.owner===5;
  }
  function cutMarker(frame,id){
    return fullTeam&&frame.kind==='deke'&&frame.solo?.direction<0&&
      (id===9||(id===4&&frame.puck.owner===5));
  }
  function travel(from,to,id,t){
    if(fullTeam&&to.skating&&!to.launch&&from!==to)return HokSkating.path(from,to,id,t);
    if(fullTeam&&to.triangle&&!to.launch&&from!==to)return HokTriangle.path(from,to,id,t);
    const a=from.players[id],b=to.players[id],rim=to.rim;
    // Give the high marker a wider arc. The low marker clears the toe
    // before the last cut. Both sample the same curve throughout typing.
    if(cutMarker(to,id)&&!to.launch&&from!==to){
      const u=mix(from.preview||0,1,t),start=from.launch?.[id]||a;
      if(id===4)return blend(start,b,smooth(Math.min(1,u/.68)));
      const p=blend(start,b,smooth(u));
      p[1]-=6*Math.sin(Math.PI*u);
      return p;
    }
    if(id===4&&(lowCut(from)||from.retryMarker===4)&&to.kind==='shot'){
      const near=[152,169],wide=[177,191];
      return t<.16?blend(a,near,t/.16):t<.38?blend(near,wide,(t-.16)/.22):blend(wide,b,(t-.38)/.62);
    }
    // On recovery the direct line would cut through the shooter.
    if(from.kind==='block'&&from.blockAngle===70&&from.blocker===id&&to.kind==='rebound'){
      const gate=[156,76];
      return t<.28?blend(a,gate,t/.28):blend(gate,b,(t-.28)/.72);
    }
    if(to.launch || !fullTeam || !rim || !rim.k || to.kind!=='carry' || (id!==8&&id!==9))return blend(a,b,t);
    const offset=from.preview||0;
    return HokWrap.path(from.launch?.[id]||a,b,rim.dir,rim.k,mix(offset,1,t));
  }
  function fromMitt(from,to){
    return fullTeam && !reduced.matches && !to.launch && from!==to &&
      from.puck.anchor==='mitt' && to.puck.anchor==='blade' && (to.kind==='outlet'||to.kind==='pass');
  }
  function windup(from,to){
    if(!fullTeam||(reduced.matches&&!to.slap)||from===to||to.launch||!from.puck.owner||from.puck.anchor!=='blade')return false;
    return to.kind==='shot'||to.kind==='block'||(to.kind==='pass'&&to.puck.owner!==from.puck.owner);
  }
  // Cross the stick in front of the skates before passing back into the slot.
  // Face changes at the centre of the transfer, not across a one-frame leap.
  function turn(frame,id){
    if(frame.rim?.k!==3||id!==(frame.rim.dir===1?9:8))return 0;
    return frame.puck.owner===id?1:0;
  }
  // Through the low corner and back out after a steal the carrier changes
  // facing. Move the grip across the front of the skates on the same clock.
  function crossing(from,to){
    const id=from.puck.owner;
    return fullTeam&&to.kind==='carry'&&!to.launch&&id&&to.puck.owner===id&&turn(from,id)!==turn(to,id);
  }
  // Only after the answer. Leave timed tackles, board battles and authored
  // recoveries on their own paths. No new destination enters the journal.
  function contestPlan(from,to,start){
    const winner=to.puck.owner,sender=from.puck.owner;
    if(!fullTeam||to.puck.anchor!=='blade')return null;
    if(to.kind==='pickup'&&((['high','deflected','inside'].includes(from.stage)&&to.stage==='exit')||(from.stage==='low'&&to.stage==='lower'))){
      const pair=from.stage==='low'?[4,5]:[9,8];
      // Tuck the near stick ten local units to clear both keeper and rival.
      const tuck=from.stage==='inside'?10:0;
      const points={};
      for(const id of pair){
        const side=HokLines.isHome(id)?1:-1;
        let [x,y]=start;
        for(let i=0;i<4;i++){
          const [u,v]=visuals.contact(x,y,(36-(id===9?tuck:0))*side,3,scale);
          x+=start[0]-u;y+=start[1]-v;
        }
        points[id]=[x,y];
      }
      // A short approach after the field block leaves more time to pull away.
      return {points,winner,tuck,meet:from.stage==='low'||from.stage==='high'?.68:.52,x:0,y:0,dx:0,dy:0};
    }
    if(reduced.matches)return null;
    if(to.kind==='draw')return {draw:true,winner,dotX:34/scale-36,meet:.42};
    const cut=to.kind==='intercept'&&from.possession==='away'&&from.puck.anchor==='blade'&&
      !from.challenged&&!to.challenged&&!to.episode&&!to.rim;
    if(to.kind!=='pickup'&&!cut)return null;
    const [x,y]=to.players[winner],sign=HokLines.isHome(winner)?1:-1;
    const [u,v]=visuals.contact(x,y,36*sign,3,scale);
    const dx=start[0]-u,dy=start[1]-v,d=Math.hypot(dx,dy);
    const pass=cut&&d>60;
    // A short edge push towards a distant loose puck. Keep the authored
    // glide for a skater already moving to a stationary puck (press/boards).
    const [a,b]=from.players[winner];
    let push=d>60&&x===a&&y===b?Math.min(10,d*.07):0;
    // Reserve existing spacing at the crease. When boxed in, plant both
    // skates and extend the grip instead of skating through a neighbour.
    if(push)for(const id of HokLines.ids){
      if(id===winner)continue;
      const [px,py]=to.players[id];
      const gap=Math.hypot(px-x,py-y);
      if((px-x)*dx+(py-y)*dy>0)push=Math.min(push,Math.max(0,gap-54));
    }
    if(push<1)push=0;
    const reach=Math.min(16-.4*push,d*.24)/Math.max(d,1);
    return {winner,sender,pass,meet:pass ? .76 : .68,x:sign*dx*reach,y:dy*reach,
      dx:push*dx/Math.max(1,d),dy:push*dy/Math.max(1,d)};
  }
  // Opt in to ordinary field passes and carries only. Scripted frames (triangle, hint,
  // rim, stage, task, etc.) retain their timing, even without an episode id.
  const plainKeys=new Set(['kind','puck','players','zone','direction','possession','slide']);
  function plainRoute(from,to,carry=false){
    const allowed=k=>plainKeys.has(k)||(carry&&k==='skating');
    return Object.keys(to).every(allowed)&&
      Object.keys(from).every(k=>allowed(k)||k==='launch'||k==='preview'||k==='hand');
  }
  // Anchor alternating pushes to rink bands, not the number of answers.
  // A restored checkpoint has the same leading skate as a live one.
  function carryTrack(from,to){
    const id=to.puck.owner,home=HokLines.isHome(id);
    const lane=x=>Math.floor((home?x:800-x)/82);
    const x=(from.launch||from.players)[id][0],end=to.players[id][0];
    return {start:lane(x),spans:Math.abs(lane(end)-lane(x)),forward:home?end>x:end<x};
  }
  function ordinary(from,to){
    const a=from.puck.owner,b=to.puck.owner;
    return to.kind==='pass'&&['draw','carry','pass','pickup','intercept'].includes(from.kind)&&
      plainRoute(from,to)&&
      from.puck.anchor==='blade'&&to.puck.anchor==='blade'&&a!==b&&HokLines.ids.includes(a)&&HokLines.ids.includes(b)&&
      ![1,31].includes(a)&&![1,31].includes(b)&&HokLines.isHome(a)===HokLines.isHome(b);
  }
  const clock=(t,start,end)=>smooth(Math.max(0,Math.min(1,(t-start)/(end-start))));
  function rolesFor(from,to){
    const a=from.puck.owner,b=to.puck.owner,[x,y]=to.players[b],dir=HokLines.isHome(b)?1:-1;
    const others=HokLines.ids.filter(id=>![1,31,a,b].includes(id));
    const own=others.filter(id=>HokLines.isHome(id)===HokLines.isHome(b));
    const rival=others.filter(id=>!own.includes(id));
    const depth=id=>dir*to.players[id][0];
    const distance=id=>Math.hypot(to.players[id][0]-x,to.players[id][1]-y);
    const guard=rival.sort((a,b)=>distance(a)-distance(b))[0];
    const safety=own.sort((a,b)=>depth(a)-depth(b))[0];
    const second=own.filter(id=>id!==safety).sort((a,b)=>depth(a)-depth(b))[0];
    const cover=rival.filter(id=>id!==guard).sort((a,b)=>depth(b)-depth(a))[0];
    return [[guard,-.07,-.07],[safety,.11,.11],[second,.06,0],[cover,.08,.07]].filter(([id])=>{
      const [x,y]=from.players[id],[u,v]=to.players[id];return Math.hypot(x-u,y-v)>10;
    });
  }
  function near(x,y,u,v,limit){
    const dx=u-x,dy=v-y,t=Math.min(1,Math.max(0,-(x*dx+y*dy)/(dx*dx+dy*dy||1)));
    return (x+t*dx)**2+(y+t*dy)**2<limit*limit;
  }
  function planPass(from,to,start,launch,end){
    const {release,arrival,receivePoint}=HokPassMotion;
    const receiver=to.puck.owner,[rx,ry]=to.players[receiver],dir=HokLines.isHome(receiver)?1:-1;
    const roles=rolesFor(from,to),ids=HokLines.ids;
    if(!roles.length)return null;
    const moved=roles.map(r=>r[0]);
    const pairs=[];
    for(const i of moved)for(const j of ids)if(!moved.includes(j)||i<j)pairs.push([i,j]);
    // Unchanged pairs, heads and lanes are identical to A. Require margin for every changed one.
    const x=new Float64Array(32),y=new Float64Array(32),ox=x.slice(),oy=y.slice();
    const hx=x.slice(),hy=y.slice();let px,py;
    function clear(plan){
      // 6.55 ms chords, with exact launch and receive boundaries. No DOM reads.
      for(let n=0;n<=100;n++){
        const t=n/100,p=clock(t,release,arrival);
        const [qx,qy]=t<release?blend(start,launch,clock(t,0,release)):
          t<=arrival?blend(launch,end,(t-release)/(arrival-release)):receivePoint(t,rx,ry,dir,scale);
        for(const i of ids){
          const a=from.players[i],b=to.players[i],r=plan[i],f=r?clock(t,r[0],r[1]):p;
          ox[i]=x[i];oy[i]=y[i];x[i]=mix(a[0],b[0],f);y[i]=mix(a[1],b[1],f);
        }
        if(n)for(const [i,j] of pairs)if(near(ox[i]-ox[j],oy[i]-oy[j],x[i]-x[j],y[i]-y[j],54.25))return false;
        const [sx,sy]=visuals.project(qx,qy);
        for(const i of moved){
          if(t>release&&(t<=arrival||(n-1)/100<plan[i][1])&&near(ox[i]-px,oy[i]-py,x[i]-qx,y[i]-qy,32.25))return false;
          // In the standing skater's local space allow for hips, core, dip and head turn.
          const [cx,cy]=visuals.project(x[i],y[i]),z=scale*visuals.depth(y[i]);
          const dx=(sx-cx)/z-(HokLines.isHome(i)?6:-6),dy=(sy-cy)/z+55;
          if(n&&near(hx[i],hy[i],dx,dy,37))return false;
          hx[i]=dx;hy[i]=dy;
        }
        px=qx;py=qy;
      }
      return true;
    }
    for(const gain of [1,.5,.25]){
      const slots={};for(const [id,a,b] of roles)slots[id]=[release+a*gain,arrival+b*gain];
      if(clear(slots))return {slots,gain};
    }
    return null;
  }
  const depthOrder = [...actors.values()];
  function pose(from,to,t,progress,touch=null,contest=null,plan=null,track=null) {
    skaters.length = 0;
    soloGrip=null;
    const defence=!reduced.matches&&from!==to&&!to.launch&&t>0&&t<1
      ? DefenseSkating.contest(from,to,fullTeam) : null;
    const finish=fullTeam&&from.solo?.index===2&&(to.kind==='shot'||to.kind==='block')&&!to.launch;
    const segment=finish?from.solo:to.solo;
    // Open corner has exactly one of the two attacking forwards on the
    // receiving wing. The same pose must be reconstructible without an owner.
    const corner=fullTeam&&(to.oneTouch?to:from.oneTouch?from:null);
    const shooter=corner&&(from.puck.owner??(corner.direction>0?[9,4]:[8,5]).find(id=>
      Math.sign(corner.players[id][1]-140)===corner.slide));
    let soloParts;
    // Reduced motion keeps the terminal grip but skips the cuts and wrist roll.
    const terminal=segment?.index===2&&segment.direction<0&&(finish||t===1);
    if(fullTeam&&segment&&(!reduced.matches||terminal)){
      const u=finish?1:to.launch?to.soloU:from===to?1:mix(from.preview||0,1,t);
      soloGrip=HokBreakaway.sample(segment,u);
      soloGrip.owner=finish?from.puck.owner:to.puck.owner;
      soloParts=visuals.soloPose(soloGrip);
    }
    const beats=fullTeam&&!reduced.matches&&!to.launch&&!contest&&!to.stage&&!from.stage&&
      t>0&&t<1&&['carry','pass','chase','fake','commit','deke','faceoff'].includes(to.kind)?strideRoles(from,to):null;
    const scripted=fullTeam&&to.skating&&!to.launch&&from!==to;
    const pathTime=scripted&&to.kind==='pass'?HokSkating.phase(t,HokPassMotion.release,HokPassMotion.arrival):progress;
    for (const [id,actor] of actors) {
      const {g,keeper,ring,joints,home} = actor;
      const a = from.players[id], b = to.players[id];
      const slot=plan?.slots[id],phase=slot?clock(t,slot[0],slot[1]):progress;
      let [x,y] = soloGrip?.owner===id?soloGrip.feet:
        (fullTeam&&!reduced.matches&&HokSlide.path(from,to,id,t))||travel(from,to,id,scripted?pathTime:cutMarker(to,id)?t:phase);
      if(!to.stage&&!to.launch&&((from.stage==='goal'&&to.kind==='faceoff')||
          (['exit','lower','outlet','escape'].includes(from.stage)&&['carry','loose'].includes(to.kind)))){
        [x,y]=exitPath(a,b,id,t,from.stage);
      }else if(to.retryMarker===id&&!to.launch&&from!==to){
        // The low guard must clear the falling puck before cushioning.
        [x,y]=blend(a,b,smooth(Math.min(1,t/(id===4?.79:1))));
      }else if((id===9&&to.stage==='secondBlock')||(id===4&&contest?.tuck)){
        // Start the long closing stride on the wind-up. The covering skater
        // stays wide until both sticks have passed the inside rebound.
        [x,y]=blend(a,b,smooth(t));
      }else if(contest?.points?.[id]){
        const meet=contest.points[id];
        const pull=(t-contest.meet)/(1-contest.meet);
        [x,y]=t<contest.meet?blend(a,meet,progress):blend(meet,b,smooth(pull));
      }else if(contest?.winner===id&&!contest.draw){
        const edge=smooth(t<contest.meet?t/contest.meet:(1-t)/(1-contest.meet));
        x+=contest.dx*edge;y+=contest.dy*edge;
      }
      if(from.kind==='miss'&&to.kind==='rebound')actor.x=x;
      actor.y = y;
      visuals.place(g,x,y,scale);
      const had = from.puck.owner === id, has = to.puck.owner === id;
      ring.setAttribute('opacity',had && has ? 1 : t === 1 && has ? 1 : 0);
      if (keeper) {
        const detail=defence?.id===id?DefenseSkating.accent(defence,t,true):null;
        if(!fullTeam){
          for(const part of ['core','left-pad','right-pad'])joints[part].style.transform=detail?.[part]||'';
        }
        if(soloParts&&id===(segment.direction>0?31:1)){
          joints.body.style.transform=soloParts.kbody;
          joints.foot.style.transform=soloParts.kfoot;
          joints.lead.style.transform=soloParts.klead;
          continue;
        }
        if(from.solo){
          joints.foot.style.transform='';
          joints.lead.style.transform='';
        }
        if(fullTeam&&!reduced.matches&&!to.launch&&from!==to&&to.kind==='save'&&id===(to.direction>0?1:31)){
          HokSave.pose(joints,t,has?'catch':'pad');
          if(detail){
            joints.core.style.transform+=' '+detail.core;
            // Catch: both pads are free. On a rebound the right pad is the
            // actual contact, so leave its position and spread to HokSave.
            if(has){
              for(const k of ['left-pad','right-pad'])joints[k].style.transform+=' '+detail[k];
            }
          }
          continue;
        }
        if(had && fromMitt(from,to)){
          HokPassMotion.outlet(joints,t);
          continue;
        }
        const catchAmount = mix(+had,+has,smooth(t));
        const miss = to.kind === 'goal' && id === (to.direction > 0 ? 31 : 1);
        const recover = from.kind === 'goal' && id === (from.direction > 0 ? 31 : 1);
        const drop = fullTeam && !reduced.matches ? 0 : mix(+recover,+miss,smooth(t));
        joints.body.style.transform = `translateY(${drop*10}px)`;
        joints.mitt.style.transform = `translate(${catchAmount*7}px,${-catchAmount*11}px) rotate(${-catchAmount*35}deg)`;
        continue;
      }
      // All ten skaters screen a moving puck. At rest keep the final contact readable.
      if (!fullTeam || (t>0 && t<1)) skaters.push([x,y]);
      const entered=turn(from,id),exiting=turn(to,id);
      const across=had&&has&&crossing(from,to);
      const exchange=fullTeam&&entered!==exiting&&to.kind==='intercept'&&from.rim?.k===3&&to.rim?.k===3;
      // The passer turns back only after the puck is free. Keep the
      // release pose, flight and receiver on their original clocks.
      const follow=fullTeam&&had&&entered&&!exiting&&to.kind==='pass';
      const side=follow&&reduced.matches?Math.min(1,(1-t)/(1-HokPassMotion.release)):
        exchange?mix(entered,exiting,reduced.matches?t:smooth(t)):
        across?mix(entered,exiting,reduced.matches?t:clock(t,entered ? .08 : .42,.96)):
        entered===exiting ? entered : entered ?
        1-smooth(Math.min(1,Math.max(0,(t-.46)/.48))) :
        smooth(Math.min(1,Math.max(0,(progress-.52)/.45)));
      const flipped=side>=.5;
      if(flipped!==!!actor.reversed){
        RinkTurn.faceDefender(g,flipped?!home:home);
        actor.reversed=flipped;
      }
      if(slap&&had){slap.sample(t);continue}
      if(((across||exchange)&&t>0&&t<1)||(follow&&side>0&&side<1)){
        actor.turnGrip??=RinkTurn.bindCarry(g);
      }else if(actor.turnGrip){
        actor.turnGrip.restore();actor.turnGrip=null;
      }
      // For passes only, invert most of the easing in the active lane.
      // Other touches keep one broad impulse independent of the puck's cuts.
      const beat=beats?.[id];
      const time=beat&&to.kind==='pass'?Math.acos(1-2*phase)/Math.PI:t;
      const parts = stride(a,b,phase,id,flipped?!home:home,across?actor.turnGrip:null,side,beat,time,to.puck.owner===id?track:null);
      if(!across&&side>0&&side<1){
        const transfer=Math.min(side,1-side)*2;
        actor.turnGrip?.sample(1-transfer,14*transfer);
        parts.stick='translate('+(-36*transfer)+'px,'+(14*transfer)+'px) '+parts.stick;
      }
      if(fullTeam&&to.rim?.k>=2&&to.kind==='carry'&&(id===8||id===9)&&!reduced.matches){
        const bank=Math.sin(Math.PI*progress);
        parts.core+=' rotate('+(-14*bank)+'deg)';
        parts.lead+=' rotate('+(19*bank)+'deg)';
      }
      if(id===4&&from.retryMarker===4&&to.kind==='shot'){
        parts.core+=` translateY(${-9*Math.sin(Math.PI*progress)}px)`;
      }
      if(!across&&touch?.owner===id){
        // The touch is relative to the carrier. Bend the puck by exactly
        // the same amount as the feet, retaining the sweep and forward push.
        if(scripted&&to.kind==='carry'){
          const [cx,cy]=blend(a,b,touch.stride);
          touch.rubber.x+=x-cx;
          touch.rubber.y+=y-cy;
        }
        HokDribble.pose(parts,touch);
        if(touch.toe)crossHands.sample(HokDribble.crossGrip(parts,touch,x,y,home?1:-1,scale));
      }
      // The field player absorbs the hit and recovers during the loose rebound.
      // A pad save has no field blocker. Keep the separate training choreography.
      const blocks = frame => fullTeam ? frame.kind==='block' && frame.blocker===id :
        ['block','rebound'].includes(frame.kind) && id===4;
      const brace = mix(+blocks(from),+blocks(to),smooth(t));
      if (brace) {
        parts.body += ` translateY(${brace*12}px)`;
        parts.foot += ` translateY(${-brace*12}px) rotate(${-brace*48}deg)`;
        parts.lead += ` translateY(${-brace*12}px)`;
        const angle=(blocks(to)?to:from).blockAngle;
        parts.core += ` rotate(${brace*(angle===-80?-24:18)}deg)`;
        parts.stick += ` translateY(${-brace*12}px)`;
        if(angle)parts.stick+=` rotate(${angle*brace}deg)`;
      }
      // Lean away from the low shooting lane. The stick stays planted;
      // the same loaded pose is derivable from a restored pickup alone.
      if(fullTeam&&id===4){
        const cover=f=>f.kind==='pickup'&&f.puck.owner===5&&(f.launch||f.players)[5][0]===191&&(f.launch||f.players)[5][1]===168;
        const lean=mix(+cover(from),+cover(to),smooth(Math.min(1,t*(cover(to)?4:1))));
        if(lean)parts.core+=` translateX(${-10*lean}px) rotate(${-25*lean}deg)`;
      }
      // Duck under the outgoing rebound without moving the support lane.
      if(id===5&&from.blockAngle===70&&to.kind==='rebound'){
        const dip=11*smooth(Math.min(1,t*2.5,(1-t)*7));
        parts.core+=` translateY(${dip}px)`;
      }
      if(id===9&&brace&&(from.stage==='secondBlock'||to.stage==='secondBlock'))
        parts.stick+=` rotate(${100*brace}deg)`;
      if(id===9&&contest?.tuck){
        const bend=smooth(t<contest.meet?t/contest.meet:(1-t)/(1-contest.meet));
        parts.stick+=` translateX(${-contest.tuck*bend}px)`;
      }
      if(soloGrip?.owner===id){
        // No second wind-up. Keep the sampled release through contact;
        // only the follow-through begins once the shot is in flight.
        if(finish&&!reduced.matches&&progress>0)soloParts.stick+=' rotate('+(-24*Math.sin(Math.PI*progress))+'deg)';
        for(const key of ['body','core','head','foot','lead','stick'])joints[key].style.transform=soloParts[key];
        continue;
      }
      if(fullTeam&&!reduced.matches&&had&&has&&!to.launch&&from!==to&&to.kind==='fake'){
        const load=Math.sin(Math.PI*t)**2;
        parts.stick+=' rotate('+(35*load)+'deg)';
        parts.core+=' rotate('+(9*load)+'deg)';
        parts.foot+=' rotate('+(-14*load)+'deg)';
      }
      if(fullTeam&&!reduced.matches&&(to.kind==='pin'||from.kind==='pin'))HokPassMotion.pin(parts,from,to,id,t);
      if(id===shooter){
        const firing=to.oneTouch&&!from.oneTouch;
        if(!reduced.matches)HokPassMotion.oneTouch(parts,firing?t:1,to.oneTouch?0:smooth(t));
        else if(to.oneTouch ? !firing||t>=.26 : t<1)HokPassMotion.oneTouch(parts,1);
      }else if(contest&&!reduced.matches)HokPassMotion.contest(parts,contest,id,t);
      else if(has && fromMitt(from,to))HokPassMotion.pose(parts,t,'receiver');
      else if(windup(from,to)&&(had||has)){
        if((to.kind==='shot'||to.kind==='block')&&!to.oneTouch)HokPassMotion.shot(parts,t);
        else HokPassMotion.pose(parts,t,had?'sender':'receiver',follow);
      } else if (had && !has && !exchange && !reduced.matches) parts.stick += ` rotate(${-12*Math.sin(Math.PI*t)}deg)`;
      if(had && (to.hand||from.hand)){
        const strength=to.hand?1:1-clock(t,0,HokPassMotion.release);
        if(strength)HokDribble.handlePose(parts,to.hand||from.hand,strength);
      }
      if(defence?.id===id){
        const local=DefenseSkating.accent(defence,t);
        for(const key in local)parts[key]+=local[key];
      }
      for (const key in parts) joints[key].style.transform = parts[key];
    }
    if (fullTeam) {
      depthOrder.sort((a,b)=>a.y-b.y);
      for (let i=1;i<depthOrder.length;i++) {
        const previous = depthOrder[i-1].g, next = depthOrder[i].g;
        if (previous.nextSibling!==next) previous.after(next);
      }
    }
  }

  // A seek can start on the pending away shot, without its previous owner.
  // The cross-slot pass identifies the wing; a straight shot uses its lane.
  let shooter=initial.kind==='shot' ? ((initial.slide || initial.puck.y-140)<0 ? 8 : 5) : null;
  let reaction;
  function outcome(direction,kind){
    const attack=direction>0?[9,4]:[8,5], defence=direction>0?[8,5]:[9,4];
    const author=shooter??attack[0], partner=attack.find(id=>id!==author);
    // Individual rotations compose with the sampled stride. No displacement
    // of skates, possession rings or contacts, even during a live miss.
    function lean(id,amount,body,stick=0){
      const {x,y,joints:{core,stick:shaft}}=actors.get(id);
      if(kind==='miss'&&amount){
        // Fade out before a torso enters the live puck's screening lane.
        const gap=Math.max(Math.abs(x-puck[0])-65, y-puck[1]-88, puck[1]-y-10);
        amount*=clock(gap,0,32);
      }
      core.style.rotate=amount?`${body*amount}deg`:'';
      if(stick)shaft.style.rotate=amount?`${stick*amount}deg`:'';
    }
    return ms=>{
      const pulse=(start,peak,hold,end)=>clock(ms,start,peak)*(1-clock(ms,hold,end));
      if(kind==='goal'){
        lean(author,pulse(0,190,520,880),-15,-86);
        lean(partner,pulse(95,310,570,920),-10,-67);
        defence.forEach((id,i)=>lean(id,pulse(70+i*70,370,580,940),17));
      }else if(kind==='save'){
        // Short salute to the mitt, shoulders down on the shooting side.
        lean(author,pulse(0,150,215,405),15);
        lean(partner,pulse(40,180,230,410),9);
        defence.forEach((id,i)=>lean(id,pulse(i*45,145,190,400),-6,-32));
      }else{
        // Wide: recoil, then turn into the chase. Keep all blades low.
        lean(author,pulse(0,100,135,320),-17);
        lean(partner,pulse(30,130,160,340),-9);
        defence.forEach((id,i)=>lean(id,pulse(i*35,135,180,360),11));
      }
    };
  }

  let current = initial, raf, cancelled = false;
  pose(initial,initial,1,1);
  ice.dataset.play=initial.kind;
  let puck = placePuck(PuckEngine.anchor(contact(initial.puck),initial.kind));
  const timings = {faceoff:600,draw:220,intercept:420,carry:510,pass:405,outlet:425,
    shot:205,block:245,rebound:240,pickup:295,goal:265,save:275,whistle:110};
  const holds = {goal:960,save:420,block:65,pickup:145,faceoff:140,whistle:300};
  const queue = [];
  let busy = false;
  function advance() {
    if (cancelled) return;
    busy = true;
    const job = queue[0];
    if (!job) { busy = false; return; }
    if (job.index === job.frames.length) {
      queue.shift();
      job.done?.();
      advance();
      return;
    }
    const from = current, source = job.frames[job.index++];
    const to = expand(source), kind = to.kind;
    const short = reduced.matches;
    const tackle = fullTeam && kind==='intercept' && to.challenged;
    const wrapping=fullTeam&&kind==='carry'&&to.rim;
    const outlet=fromMitt(from,to);
    const contest=contestPlan(from,to,puck);
    const swing=windup(from,to)||!!to.blockAngle;
    const catching=fullTeam&&!short&&kind==='save'&&to.puck.anchor==='mitt';
    const across=crossing(from,to);
    const duration = short ? 55 : fullTeam&&kind==='save'?490 : fullTeam&&kind==='fake'?600 : swing && kind!=='block' ? (to.oneTouch?275:to.slap?840:kind==='shot'?435:655) : tackle ? 720 : wrapping ? 740 : timings[kind] || 360;
    const pad=fullTeam&&!short&&kind==='save'&&to.puck.owner===null;
    const impact=pad?{owner:to.direction>0?1:31,anchor:'right-pad'}:to.puck;
    const hold = pad ? 0 : holds[kind] ?? (job.index === job.frames.length ? 160 : 0);
    const pause = short ? Math.min(hold,kind === 'goal' ? 300 : 115) : hold;
    // Spend the existing reduced hold on the crossing, not a static tail.
    const motion=duration+(short&&across?pause:0);
    const lamp = kind === 'goal' ? $(to.direction > 0 ? 'awayGoal' : 'homeGoal') : null;
    const attempt=lamp && fullTeam && !short
      ? HokPassMotion.attempt(actors.get(to.direction>0?31:1).joints,duration) : null;
    if(fullTeam&&kind==='shot')shooter=from.puck.owner;
    const wide=kind==='rebound'&&from.kind==='miss';
    if(fullTeam&&!short){
      if(lamp)reaction=outcome(to.direction,'goal');
      else if(catching)reaction=outcome(-to.direction,'save');
      else if(wide)reaction=outcome(from.direction,'miss');
    }
    const start = puck;
    // Sample the receiving pose synchronously and restore before paint. A released
    // puck flies straight to this contact, not after a still-moving receiver.
    const release=to.slap?HokSlap.release:HokPassMotion.release,arrival=contest?.meet??(to.slap||kind==='block'?1:HokPassMotion.arrival);
    let launch=start;
    if((swing&&!to.slap)||outlet||contest?.pass){
      pose(from,to,release,0,null,contest);
      launch=contact(from.puck);
    }
    if(contest)pose(from,to,arrival,1,null,contest);
    else pose(from,to,(catching||pad) ? .62 : (swing||outlet)?arrival:1,1);
    const end = contact(impact);
    pose(from,to,0,0);
    if(swing&&to.slap){
      const actor=actors.get(from.puck.owner);
      slap=HokSlap.bind(actor.g,$('dribble').querySelector('use'),actor.home?1:-1,short);
    }
    const bounce=pad&&job.frames[job.index]?.kind==='rebound'
      ? blend(end,contact(job.frames[job.index].puck),.38) : null;
    const same = from.puck.owner != null && from.puck.owner === to.puck.owner;
    const dribble=fullTeam&&!short?HokDribble.plan(from,to,duration):null;
    // Only ordinary forward touches. Exclude scripted exits and the
    // stationary/backward clear after close, even when labelled cross.
    const carrier=dribble?.kind==='cross'&&plainRoute(from,to,true)&&actors.get(dribble.owner);
    const cross=carrier&&(to.players[dribble.owner][0]-(from.launch||from.players)[dribble.owner][0])*(carrier.home?1:-1)>0;
    if(cross)crossHands=bindHands(carrier.g);
    const toe=cross&&(carrier.joints.blade.querySelector('.iw-custom path')?51:47);
    const carry = same && kind === 'carry';
    const rolling=fullTeam&&!short&&carry&&!across&&
      (wrapping||dribble&&(plainRoute(from,to,true)||from.rim&&from.kind==='intercept'&&!to.stage));
    const track=rolling?carryTrack(from,to):null;
    const plan=fullTeam&&!short&&!contest&&!outlet&&swing&&ordinary(from,to)?planPass(from,to,start,launch,end):null;
    const showContact=contest?.pass || swing && (from.hand||kind==='block'||(kind==='shot' && !from.solo));
    // Only the spectator can stop or scale this playhead. The player clock is unchanged.
    const started = playback ? playback.now() : performance.now();
    // A scripted pass has real skating after the catch. Spend the existing
    // end hold on that glide, not a sprint followed by a frozen formation.
    const glide=to.skating&&swing&&kind==='pass'&&!short&&pause>0;
    let releaseAt,catchAt;
    let arrived = false,released=false,received=false;
    function tick(now) {
      if (cancelled) return;
      if(playback){
        if(playback.paused){playback.resume=tick;return}
        now=playback.now();
      }
      const elapsed = Math.max(0,now-started);
      let t = Math.min(1,elapsed/motion);
      // Start each leg at its actual displayed contact: do not repay the
      // rounding of a late RAF as a double step on the following frame.
      if(glide&&catchAt!==undefined){
        t=mix(arrival,1,Math.min(1,(elapsed-catchAt)/(duration+pause-catchAt)));
      }else if(glide&&releaseAt!==undefined&&t<arrival){
        t=mix(release,arrival,(elapsed-releaseAt)/(motion*arrival-releaseAt));
      }
      // As in Attack.animate, show the contact even when the frame crosses it.
      // No extra time, and never rewind a shot after a suspended tab.
      if((showContact||to.skating&&swing) && !released && t>=release){
        released=true;
        if(t<(slap?.limit??arrival)){t=release;releaseAt=elapsed}
      }
      // Show the extended hook before it gives under the arriving puck.
      if((outlet||contest||to.skating&&swing) && !received && t>=arrival){
        received=true;
        if(t<.94||(contest?.points&&elapsed<duration+pause-16)){t=arrival;catchAt=elapsed}
      }
      if (!arrived) {
        if(crossHands&&t===1){crossHands.restore();crossHands=null}
        if(slap&&t===1){slap.restore();slap=null}
        const touch = dribble ? HokDribble.sample(dribble,t) : carry && !wrapping && !short ? PuckMoves.long(t) : null;
        if(rolling&&dribble){
          // Two lateral sweeps share one skating impulse. Brake on a retreat,
          // not in the middle of switching hands. Keep long touches intact.
          if(dribble.kind!=='long')touch.stride=track.forward?PuckMoves.long(t).stride:smooth(t);
          if(!track.forward&&dribble.kind==='cross'){
            // On a retreat the old push would now run under the boots.
            const u=2*touch.stride%1;
            touch.slide=touch.stride+.16*u*(1-u);
          }
        }
        if(dribble)touch.rubber=HokDribble.contact(touch,start,end);
        if(cross&&t>0&&t<1)Object.assign(touch,{toe,side:dribble.side});
        const flight=(swing||outlet||contest?.pass)?Math.max(0,Math.min(1,(t-release)/(arrival-release))):t;
        const reach=contest&&!contest.pass?Math.min(1,t/arrival):catching||pad?Math.min(1,t/.62):flight;
        // The wrap follows the live blade. Its second leg starts on a steep
        // tangent; match the entry speed to the preceding straight.
        const progress = rolling&&wrapping ? PuckMoves.long(t).stride*
          (to.rim.k===1?1-.32*(1-t)**2:1) : touch ? touch.stride : smooth(reach);
        pose(from,to,t,contest?.draw?smooth(t):progress,dribble?touch:null,contest,plan,track);
        if(contest){
          if(t>=arrival)puck=placePuck(PuckEngine.anchor(contact(to.puck),t===1?kind:'receive'));
          else if(contest.points)puck=placePuck(PuckEngine.anchor(start,'pickup'));
          else if(contest.pass&&t<release)puck=placePuck(PuckEngine.anchor(from.hand?contact(from.puck):blend(start,launch,smooth(t/release))));
          else puck=placePuck(PuckEngine.sample(launch,end,contest.pass?flight:progress,contest.pass?'pass':kind));
        } else if(pad){
          puck=placePuck(t<.62?PuckEngine.sample(start,end,reach,'block'):
            PuckEngine.sample(end,bounce||contact(to.puck),(t-.62)/.38,'rebound'));
        } else if(catching){
          puck=placePuck(reach<1?PuckEngine.sample(start,end,reach,'block'):PuckEngine.anchor(contact(to.puck),'save'));
        } else if(outlet){
          if(t<release)puck=placePuck(PuckEngine.anchor(contact(from.puck),'save'));
          else if(t>=arrival)puck=placePuck(PuckEngine.anchor(contact(to.puck),'receive'));
          else puck=placePuck(PuckEngine.sample(launch,end,flight,'pass'));
        } else if(swing){
          // A typed grip keeps the live blade through release. Other wind-ups
          // leave the puck on the ice and meet it at the launch point.
          if(t<release)puck=placePuck(PuckEngine.anchor(soloGrip||to.skating||from.hand?contact(from.puck):blend(start,launch,smooth(t/release))));
          else if(t>=arrival&&kind==='pass')puck=placePuck(PuckEngine.anchor(contact(to.puck),'receive'));
          else puck=placePuck(PuckEngine.sample(launch,end,flight,segments[kind]||kind));
        } else if(fullTeam&&kind==='fake'&&!to.solo){
          // Only the stick rises on a fake. The puck slides on the ice.
          puck=placePuck(PuckEngine.anchor(blend(start,end,progress),'carry'));
        } else if(fullTeam&&kind==='intercept'&&from.rim?.k===3&&to.rim?.k===3&&from.rim.dir===to.rim.dir){
          // The loose puck changes sticks around the toe, not through it.
          const u=smooth(t),p=blend(start,end,u);
          p[1]+=48*u*(1-u);
          puck=placePuck(PuckEngine.anchor(p,kind));
        } else if (tackle) {
          // Keep the puck on the moving carrier until the defender reaches it.
          const blade=contact(from.puck),stick=contact(to.puck);
          const reach=smooth(Math.max(0,(t-.92)/.08));
          puck=placePuck(PuckEngine.anchor(blend(blade,stick,reach),kind));
        } else if((to.skating&&carry&&!dribble)||across||(['exit','lower','outlet','escape'].includes(from.stage)&&carry)){
          // The route bends around the checking pair. A chord between the
          // two endpoint hooks would cut across the inside of the turn.
          puck=placePuck(PuckEngine.anchor(contact(to.puck),'carry'));
        } else if (kind === 'whistle' || (same && !touch)) {
          puck = placePuck(PuckEngine.anchor(contact(to.puck),kind === 'whistle' ? from.kind : kind));
        } else if (touch) {
          puck = placePuck(dribble?touch.rubber:PuckEngine.touch(start,end,touch.slide,progress));
        } else {
          const u = ['pickup','intercept','faceoff','draw'].includes(kind) ? progress : t;
          puck = placePuck(PuckEngine.sample(start,end,u,segments[kind] || kind));
        }
        if (t === 1) {
          arrived = true; current = to;
          if (fullTeam) origin = to;
          ice.dataset.play = kind;
          onArrival(source);
        }
      }
      if(reaction&&(wide||arrived)){
        // Goal and catch spend only their existing holds. A miss has no
        // hold: sample over the following rebound, never the pad rebound.
        // Before a period whistle the rebound has no final reading hold.
        const ms=wide?elapsed*360/Math.min(360,duration+pause):elapsed-duration;
        reaction(reduced.matches||elapsed>=duration+pause?0:ms);
        if(elapsed>=duration+pause)reaction=null;
      }
      if(attempt)attempt(reduced.matches ? Infinity : elapsed);
      if (lamp && arrived) visuals.signalAt(lamp,(elapsed-duration)*1550/pause);
      if (elapsed < duration+pause) raf = requestAnimationFrame(tick);
      else {
        if (lamp) visuals.signalAt(lamp,-1);
        advance();
      }
    }
    raf = requestAnimationFrame(tick);
  }
  // In drills, lean into the move without releasing a pass or awarding a pickup.
  let origin=initial,previewRaf;
  function prepare(to,fraction,count){
    if(cancelled||busy||reduced.matches)return;
    cancelAnimationFrame(previewRaf);
    to=expand(to);
    if(origin.stage||to.stage||origin.retryMarker||to.retryMarker)return;
    const from=current, start=performance.now(), target={};
    const portion=fraction*(to.skating&&to.kind==='pass'?.18:.48);
    for(const id of actors.keys())target[id]=travel(origin,to,id,portion);
    // The blocker and cover only commit after the answer, not on a prefix.
    if(to.blockAngle||origin.solo?.index===2){
      for(const id of actors.keys())target[id]=origin.players[id];
    }
    if(fullTeam&&origin.kind==='shot'&&origin.slide){
      const goalie=origin.direction===1?31:1;
      target[goalie]=origin.players[goalie];
    }
    // For a pass or shot the carrier loads the stick, but retains possession.
    const owner=origin.puck.owner;
    const checking=to.challenged || (origin.challenged && to.kind==='intercept') ||
      (['close','pin'].includes(origin.kind) && to.kind==='loose');
    if(!to.skating && !origin.solo && !checking && !to.oneTouch && !to.slap && owner && owner!==to.puck.owner && ![1,31].includes(owner)){
      const [x,y]=target[owner];
      target[owner]=[x+((fullTeam?HokLines.isHome(owner):[4,9].includes(owner))?-12:12)*fraction,y+4*fraction];
    }
    const handling=fullTeam && !playback && count!=null && origin.puck.anchor==='blade' &&
      !origin.solo && !to.solo && !origin.oneTouch && !to.oneTouch && !to.slap &&
      HokDribble.handling(from,target,fraction,count,checking,start);
    function tick(now){
      const t=Math.min(1,Math.max(0,(now-start)/140)),players={};
      for(const id of actors.keys())players[id]=blend(from.players[id],target[id],smooth(t));
      const preview=mix(from.preview||0,portion,smooth(t));
      if(to.skating)for(const id of actors.keys())players[id]=travel(origin,to,id,preview);
      for(const id of [4,9])if(cutMarker(to,id))players[id]=travel(origin,to,id,preview);
      if(to.kind==='carry'&&to.rim){
        for(const id of [8,9])players[id]=travel(origin,to,id,preview);
      }
      current={...origin,players,launch:origin.players,preview};
      if(handling)current.hand=handling(t);
      if(fullTeam&&to.solo){
        current.solo=to.solo;current.soloU=preview;
      }else if(origin.solo)current.soloU=1;
      pose(from,current,t,1);
      if(soloGrip)players[owner]=soloGrip.feet;
      puck=placePuck(PuckEngine.anchor(contact(current.puck),current.kind));
      if(t<1)previewRaf=requestAnimationFrame(tick);
    }
    previewRaf=requestAnimationFrame(tick);
  }
  function play(frames,done) {
    cancelAnimationFrame(previewRaf);
    if (!fullTeam) origin=frames.at(-1);
    if (cancelled) return;
    queue.push({frames,index:0,done});
    if (!busy) advance();
  }
  function cancel() {
    if (cancelled) return;
    cancelled = true;
    if(playback)playback.resume=null;
    reaction?.(0);reaction=null;
    crossHands?.restore();crossHands=null;
    slap?.restore();slap=null;
    for(const actor of actors.values())actor.turnGrip?.restore();
    queue.length = 0;
    cancelAnimationFrame(previewRaf);
    cancelAnimationFrame(raf);
    for (const id of ['homeGoal','awayGoal']) visuals.signalAt($(id),-1);
    delete ice.dataset.play;
    disk.style.transition = transition;
    visuals.singleRink();
  }
  return {play,cancel,prepare};
}
