'use strict';

// Drill 5 (training/drills.js). The point man is the opposite forward, not
// a new skater. The engine still owns turnovers, shot selection and saves.
const HokCycle = (() => {
  const lines=typeof module!=='undefined'?require('./hok-lines.js'):HokLines;
  const partner={9:4,4:9,8:5,5:8}, marker={9:8,8:9,4:5,5:4};
  const phases=[
    ['pass','Пас на синюю','Перехвати пас на синюю'],
    ['carry','Откройся под пас','Закрой нападающего'],
    ['pass','Верни шайбу','Перехвати обратный пас'],
    ['carry','Выйди на бросок','Сократи дистанцию']
  ];

  // Minimise the distance over the entire glide, not just at the stops.
  function gap(a,b,dx,dy) {
    const t=Math.max(0,Math.min(1,-(a*dx+b*dy)/(dx*dx+dy*dy||1)));
    return Math.hypot(a+t*dx,b+t*dy);
  }
  function clear(from,to) {
    for(const id of lines.ids) {
      const [x,y]=from[id], [u,v]=to[id];
      if(u< -50 || u>850 || v<68 || v>254)return false;
      const left=Math.min(x,u),right=Math.max(x,u);
      if(Math.max(y,v)>=92 && Math.min(y,v)<=188 &&
         ((left<=70 && right>=10)||(right>=730 && left<=790)))return false;
      for(const other of lines.ids)if(other<id) {
        const a=x-from[other][0], b=y-from[other][1];
        const dx=u-to[other][0]-a, dy=v-to[other][1]-b;
        if(gap(a,b,dx,dy)<54)return false;
      }
    }
    return true;
  }

  function clearLane(from,to,sender,receiver,direction) {
    const [x,y]=from[sender], [u,v]=to[receiver];
    for(const id of lines.ids)if(id!==sender && id!==receiver) {
      const a=x+direction*32-from[id][0], b=y+3-from[id][1];
      const dx=u-x+from[id][0]-to[id][0], dy=v-y+from[id][1]-to[id][1];
      if(gap(a,b,dx,dy)<32)return false;
    }
    return true;
  }

  function open(ice) {
    const owner=ice?.puck?.owner;
    if(![9,4,8,5].includes(owner) || ice.puck.anchor!=='blade' ||
       !['pass','carry','intercept'].includes(ice.kind))return null;
    const home=lines.isHome(owner), direction=home?1:-1;
    const possession=home?'home':'away', start=ice.players;
    if(ice.possession!==possession || !lines.ids.every(id=>{
      const p=start?.[id];
      return Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
    }))return null;
    const point=partner[owner], goalie=home?31:1, rear=home?1:31;
    const forward=x=>home?x:800-x;
    const x=forward(start[owner][0]), side=start[owner][1]<140?-1:1;
    if(x<566 || x>582 || (start[point][1]-start[owner][1])*side> -60)return null;
    const frames=[];
    let previous=start;
    for(const [i,[kind,attack,defence]] of phases.entries()) {
      const players={}, n=i+1;
      // Each support tracks its existing wing. Keep the far pair outside
      // the slot even when a board pocket is already behind the goal line.
      for(const id of lines.ids)if(lines.isSupport(id)) {
        const [u,v]=start[id];
        const depth=forward(u);
        const drift=depth<650?-5:depth>750?-2:5;
        players[id]=[u+direction*n*drift,v];
      }
      for(const id of [goalie,rear]) {
        const [u,v]=start[id];
        players[id]=[u,v+side*(id===goalie?[-6,-10,4,10]:[-2,-4,1,3])[i]];
      }
      // The blue markings are at 571/229. The blade sits ~32 ahead of
      // the feet: skate back first, then bring the puck up to the line.
      const place=(id,depth,lane)=>{
        const v=start[id][1];
        players[id]=[forward(depth[i]),v+(lane-v)*[.55,.85,1,.92][i]];
      };
      place(point,[512,539,521,508],side<0?221:80);
      place(owner,[x-10,x+6,x+16,x+38],140+side*21);
      place(marker[point],[592,612,602,588],side<0?248:70);
      place(marker[owner],[630,642,654,664],side<0?69:237);
      if(!clear(previous,players))return null;
      const receiver=i<2?point:owner;
      const sender=i===0?owner:frames[i-1].puck.owner;
      if(!clearLane(previous,players,sender,receiver,direction))return null;
      frames.push({kind,players,puck:{owner:receiver,anchor:'blade'},direction,possession,
        zone:home?'rival':'own',hint:home?attack:defence});
      previous=players;
    }
    return {owner,point,direction,frames};
  }
  function step(plan,index) {
    if(!Number.isInteger(index)||index<0||index>=phases.length)return null;
    return plan?.frames?.[index]??null;
  }
  return {open,step};
})();
if(typeof module!=='undefined')module.exports=HokCycle;
