'use strict';

// Adapt the three-role Attack play, not the standalone rink or its animation
// clock. All checkpoints are JSON; the only clock is still coachIce.
const HokTriangle=(()=>{
  const lines=typeof module!=='undefined'?require('./hok-lines.js'):HokLines;
  const mix=(a,b,t)=>a+(b-a)*t;
  const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
  const smooth=t=>t*t*(3-2*t);
  const samples=8;

  // Nodes include both stops. Preview already travelled part of the curve;
  // fade the extra loading pose from the visible feet, never rewind a stride.
  function at(nodes,u){
    const f=u*samples,i=Math.min(samples-1,Math.floor(f));
    return blend(nodes[i],nodes[i+1],f-i);
  }
  function path(from,to,id,t){
    const nodes=to.triangle?.[id];
    if(!nodes||to.launch)return null;
    if(t===0)return from.players[id];
    if(t===1)return to.players[id];
    const offset=from.preview||0;
    const p=at(nodes,mix(offset,1,t)),base=at(nodes,offset);
    return p.map((v,j)=>v+(from.players[id][j]-base[j])*(1-t));
  }

  // Relative speed is constant between sampled nodes. Reject a lane even
  // if the skaters only collide between two checkpoints.
  function clear(a,b){
    for(const id of lines.ids){
      const [x,y]=b[id];
      if(x< -50||x>850||y<68||y>254)return false;
      if((x<=80||x>=720)&&y>86&&y<194)return false;
      for(const j of lines.ids)if(j<id){
        const u=a[id][0]-a[j][0],v=a[id][1]-a[j][1];
        const dx=x-b[j][0]-u,dy=y-b[j][1]-v;
        const t=Math.max(0,Math.min(1,-(u*dx+v*dy)/(dx*dx+dy*dy||1)));
        if(Math.hypot(u+t*dx,v+t*dy)<56)return false;
      }
    }
    return true;
  }

  // A short pass back to the point must remain a visible transfer. Test
  // both immediate input and the furthest possible typing preview. The
  // pass moves linearly while coachIce eases the feet through the curve.
  function openLane(triangle,sender,receiver,direction){
    const b=triangle[receiver][samples];
    for(const offset of [0,.48]){
      const a=at(triangle[sender],offset);
      if(offset){a[0]-=12*direction;a[1]+=4}
      if(Math.hypot(a[0]-b[0],a[1]-b[1])<64)return false;
      for(let k=0;k<=16;k++){
        const t=k/16,u=mix(offset,1,smooth(t));
        const x=mix(a[0],b[0],t)+direction*32,y=mix(a[1],b[1],t)+3;
        for(const id of lines.ids)if(id!==sender&&id!==receiver){
          const [px,py]=at(triangle[id],u);
          if(Math.hypot(px-x,py-y)<32)return false;
        }
      }
    }
    return true;
  }

  function adapt(ice,g){
    const owner=ice.puck.owner,home=owner===9,direction=home?1:-1;
    const start=ice.players,role=g.carriers[0],wing=1-role;
    const shirts=[];
    shirts[role]=owner;shirts[wing]=home?4:5;shirts[2]=home?7:12;
    const mirror=x=>home?x:800-x;
    const high=home?8:9,low=home?5:4,keeper=home?31:1,rear=home?1:31;
    const last=g.holds[3],first=g.holds[0];
    const shift=582-g.paths[role](last)[0];
    const outlet=g.turns[0].to===2 ? Math.max(0,g.paths[2](g.holds[1])[0]+shift-286) : 0;
    // Keep Attack's two cuts and the trailing point in a single coordinate
    // system. Translate the shot lane, then join the actual draw smoothly
    // during the first turn. No swapping jerseys to fit a generated pose.
    function formation(t){
      const progress=(t-first)/(last-first);
      const join=smooth(Math.min(1,(t-first)/(g.holds[1]-first)));
      const players={};
      for(const [j,id] of shirts.entries()){
        const [x,y]=g.paths[j](t);
        // On a point-first feed the third skater starts on the boards,
        // not on Attack's centre dot. Keep the outlet behind the carrier.
        const trail=j===2 ? outlet*(last-t)/(last-g.holds[1]) : 0;
        players[id]=blend(start[id],[mirror(x+shift-trail),y],join);
      }
      // The two markers follow their wings on the goal side. The other
      // five skaters keep their original order and their side of the boards.
      for(const [id,forward,lane] of [[high,owner,70],[low,shirts[wing],240]]){
        const [x]=players[forward];
        const gap=mix(start[id][0]-start[forward][0],direction*68,join);
        players[id]=[x+gap+direction*14*Math.sin(Math.PI*progress),mix(start[id][1],lane,join)];
      }
      const advance=mirror(players[owner][0])-mirror(start[owner][0])+14*Math.sin(Math.PI*progress);
      for(const id of lines.ids)if(lines.isSupport(id)&&id!==shirts[2]){
        const [x,y]=start[id];
        // Keep the trailing support behind the point on a backwards feed:
        // a helmet directly below the loaded blade would hide the puck.
        const follow=lines.isHome(id)!==home ? 1 : outlet>0 ? .10 : .53;
        players[id]=[x+direction*advance*follow,y];
      }
      const watch=g.puck(Math.max(0,t-.22));
      players[keeper]=[start[keeper][0]-direction*6*progress,mix(start[keeper][1],140+.25*(watch[1]-140),join)];
      players[rear]=[start[rear][0]+direction*5*progress,start[rear][1]];
      return players;
    }
    const frames=[];
    let previous=start;
    for(let i=0;i<3;i++){
      const event=g.turns[i],receiver=shirts[event.to];
      const triangle=Object.fromEntries(lines.ids.map(id=>[id,[[...previous[id]]]]));
      for(let k=1;k<=samples;k++){
        const players=formation(mix(g.holds[i],g.holds[i+1],k/samples));
        if(!clear(previous,players))return null;
        for(const id of lines.ids)triangle[id].push(players[id]);
        previous=players;
      }
      if(!openLane(triangle,shirts[event.from],receiver,direction))return null;
      const x=previous[receiver][0];
      frames.push({kind:'pass',players:previous,triangle,direction,possession:ice.possession,
        zone:x<300?'own':x>500?'rival':'middle',puck:{owner:receiver,anchor:'blade'},
        hint:home?`Пас на № ${receiver}`:`Перехвати пас на № ${receiver}`});
    }
    const shot=g.turns[3];
    const finish={kind:'shot',direction,players:previous,possession:null,zone:home?'rival':'own',
      puck:{owner:null,x:mirror(654),y:shot.q[1]<140?125:155},
      hint:home?shot.label:'Заблокируй бросок'};
    return {owner,direction,ticket:g.ticket,shirts,frames,shot:finish};
  }

  // Repeated previews of the same draw need not recompute defender paths.
  // Cache only a successful ticket number, never caller-owned frame data.
  let lastDraw;
  function open(ice,seed){
    const owner=ice?.puck?.owner;
    if(![9,8].includes(owner)||ice.kind!=='draw'||ice.puck.anchor!=='blade'||
       ice.possession!==(owner===9?'home':'away')||!Number.isSafeInteger(seed)||
       !lines.ids.every(id=>{const p=ice.players?.[id];return Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)}))return null;
    const attack=typeof module!=='undefined'?require('../modes/attack.js'):window.Attack;
    // drawPlay is cheap: only run the geometry solver for three passes.
    // Reject a give-and-go, a low-wing start or a point as the finisher.
    const key=JSON.stringify([seed,owner,...lines.ids.map(id=>ice.players[id])]);
    for(let i=lastDraw?.key===key?lastDraw.index:0;i<96;i++){
      const ticket={version:2,force:1,last:-1,previous:0,finisher:0,seed:(seed+i)>>>0};
      if(attack.drawPlay(ticket).n!==3)continue;
      const g=attack.triangle(ticket),order=g.carriers;
      if(order[0]===2||order[0]!==order[3]||new Set(order).size!==3||g.paths[order[0]](g.holds[0])[1]>=140)continue;
      const plan=adapt(ice,g);
      if(plan){lastDraw={key,index:i};return plan}
    }
    return null;
  }
  function step(plan,index){
    if(!plan||!Number.isInteger(index)||index<0||index>3)return null;
    return index===3?plan.shot:plan.frames[index];
  }
  return {open,step,path};
})();
if(typeof module!=='undefined')module.exports=HokTriangle;
