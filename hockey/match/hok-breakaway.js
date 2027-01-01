'use strict';

// Episode 9 ends on the blade. Only the match engine can steal or fire.
const HokBreakaway = (() => {
  const lines = typeof module !== 'undefined' ? require('./hok-lines.js') : HokLines;
  const marker = {9:8,8:9,4:5,5:4};
  const mate = {9:4,4:9,8:5,5:8};
  const phases = [
    ['fake','Покажи бросок','Не поддайся на замах'],
    ['commit','Вымани вратаря','Закрой ближний угол'],
    ['deke','Обойди вратаря','Не дай обойти вратаря']
  ];

  // Screen the straight lanes of the support players and the direct
  // chord between stops first. The carrier cuts across that chord.
  function clear(a,b,owner,segment) {
    function gap(i,j,lead=0) {
      const x=a[i][0]+lead-a[j][0], y=a[i][1]-a[j][1];
      const dx=b[i][0]+lead-b[j][0]-x, dy=b[i][1]-b[j][1]-y;
      const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy||1)));
      return Math.hypot(x+t*dx,y+t*dy);
    }
    for(const i of lines.ids) {
      // Reject even a diagonal crossing: both endpoints must be on the
      // same safe side of the goal mouth or between the goal lines.
      const [x,y]=a[i], [u,v]=b[i];
      if((Math.min(x,u)<=70 || Math.max(x,u)>=730) &&
          Math.max(y,v)>=92 && Math.min(y,v)<=188)return false;
      if(i!==owner && gap(owner,i,32*segment.direction)<36)return false;
      for(const j of lines.ids)if(i<j && gap(i,j)<50)return false;
    }
    for(let k=1;k<20;k++){
      const t=k/20,h=t*t*(3-2*t),[x,y]=sample(segment,t).feet;
      for(const id of lines.ids)if(id!==owner){
        const dx=x-a[id][0]-(b[id][0]-a[id][0])*h;
        const dy=y-a[id][1]-(b[id][1]-a[id][1])*h;
        if(Math.hypot(dx,dy)<50||Math.hypot(dx+32*segment.direction,dy)<36)return false;
      }
    }
    return true;
  }

  // The last stick-length of the original fake. Stop AFTER the peaks
  // (1.21 dummy, 1.43 edge change), so neither is frozen on a prompt.
  const stops=[1,1.31,1.59,2];
  function sample(segment,u) {
    const {index,direction,entry}=segment;
    const sampler=typeof module!=='undefined'?require('../motion/solo-sampler.js'):window.SoloSampler;
    const moves=typeof module!=='undefined'?require('../motion/puck-moves.js'):window.PuckMoves;
    const progress=moves.long(u).stride;
    const p=stops[index]+(stops[index+1]-stops[index])*progress;
    const f=sampler.sample('fake',p,{t:u,side:index===1?-1:1,shot:index===2});
    // Move the original release lane to the pilot slot. Join the actual
    // entry during the first stride; keep the other two cuts undistorted.
    const join=index===0?moves.short(u).stride:1;
    const x=f.x+24,y=f.y-15;
    const target=direction>0?x:800-x;
    const feet=[entry[0]+(target-entry[0])*join,entry[1]+(y-entry[1])*join];
    // The incoming 5×5 grip is local (36,3). Ease into the original
    // two-handed grip before the feint, not on the first input frame.
    const grip=index===0?moves.short(u/.35).stride:1;
    const tip=grip===1?f.tip:{x:47+(f.tip.x-47)*grip,y:-1+(f.tip.y+1)*grip,blend:1};
    return {...f,p,feet,tip,grip};
  }

  function open(ice) {
    const owner=ice?.puck?.owner;
    if(![9,4,8,5].includes(owner) || ice.puck.anchor!=='blade')return null;
    const home=lines.isHome(owner), direction=home?1:-1;
    const possession=home?'home':'away', zone=home?'rival':'own';
    const start=ice.players;
    if(ice.possession!==possession || !lines.ids.every(id=>{
      const p=start?.[id];
      return Array.isArray(p) && p.length===2 && p.every(Number.isFinite);
    }))return null;
    const forward=x=>home?x:800-x;
    const x=forward(start[owner][0]);
    if(x<566 || x>590)return null;
    const side=start[owner][1]<140?-1:1;
    const point=(u,v)=>[forward(u),140+side*v];
    const goalie=home?31:1, rear=home?1:31;
    const frames=[];
    let previous=start;
    for(const [i,[kind,attack,defence]] of phases.entries()) {
      const n=i+1, players={};
      // Move the wings along their boards, never across a net. The other
      // keeper edges out to follow the play at the opposite end.
      for(const id of lines.ids.filter(lines.isSupport)) {
        const [u,v]=start[id];
        const shift=forward(u)>650?-4:-7;
        players[id]=[Math.max(-50,Math.min(850,u+direction*n*shift)),v];
      }
      players[rear]=[start[rear][0]+direction*2*n,start[rear][1]+side*[2,5,-3][i]];
      const solo={index:i,direction,entry:[...start[owner]]};
      players[owner]=sample(solo,1).feet;
      // As in the shootout the keeper reads with the pads and torso,
      // not a second animation moving the entire root after the puck.
      players[goalie]=[...start[goalie]];
      players[marker[owner]]=point([642,580,530][i],side<0?72:96);
      // On the left, cover the lane during the deke, before we know
      // whether the defender will block or the keeper must face a shot.
      if(!home&&i===2)players[marker[owner]]=[135,side<0?80:180];
      players[mate[owner]]=point([502,496,490][i],side<0?-80:-68);
      players[marker[mate[owner]]]=point([620,578,552][i],side<0?-102:-72);
      if(!clear(previous,players,owner,solo))return null;
      frames.push({kind,solo,players,puck:{owner,anchor:'blade'},direction,zone,possession,hint:home?attack:defence});
      previous=players;
    }
    return {owner,direction,frames};
  }
  function step(plan,index) {
    if(!Number.isInteger(index) || index<0 || index>=phases.length)return null;
    return plan?.frames?.[index] ?? null;
  }
  return {open,step,sample};
})();
if(typeof module !== 'undefined')module.exports=HokBreakaway;
