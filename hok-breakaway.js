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

  // coachIce blends all feet with one progress value. Minimise relative
  // distance over that entire segment, including the projected blade.
  function clear(a,b,owner,direction) {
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
      if(i!==owner && gap(owner,i,32*direction)<36)return false;
      for(const j of lines.ids)if(i<j && gap(i,j)<50)return false;
    }
    return true;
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
      // Load back, sell the near post, cut across while the keeper is
      // still committed. Leave room ahead for the regular x=654/146 shot.
      players[owner]=[point(x-20,8),point(566,-4),point(606,-39)][i];
      players[goalie]=[point(696,9),point(677,36),point(686,26)][i];
      players[marker[owner]]=point([616,580,530][i],side<0?72:96);
      players[mate[owner]]=point([510,501,490][i],side<0?-80:-68);
      players[marker[mate[owner]]]=point([620,578,552][i],side<0?-102:-72);
      if(!clear(previous,players,owner,direction))return null;
      frames.push({kind,players,puck:{owner,anchor:'blade'},direction,zone,possession,hint:home?attack:defence});
      previous=players;
    }
    return {owner,direction,frames};
  }
  function step(plan,index) {
    if(!Number.isInteger(index) || index<0 || index>=phases.length)return null;
    return plan?.frames?.[index] ?? null;
  }
  return {open,step};
})();
if(typeof module !== 'undefined')module.exports=HokBreakaway;
