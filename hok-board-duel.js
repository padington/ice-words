'use strict';

// Board battle: the carrier takes the outside lane, then the opponent
// closes it off. The loose puck exits towards open ice, not up the boards.
const HokBoardDuel = (() => {
  const lines=typeof module!=='undefined'?require('./hok-lines.js'):HokLines;
  const tasks=['Закрой шайбу корпусом','Прижми к борту','Выцарапай шайбу','Подбери шайбу'];
  const held=owner=>({owner,anchor:'blade'});

  // Only the duelling pair leaves its formation. Check relative motion
  // between both skaters as well as their paths past the stationary ten.
  function clear(from,to,home,away) {
    for (const id of [home,away]) {
      const [x,y]=to[id];
      if(x<135 || x>665 || y<68 || y>254) return false;
      for (const other of lines.ids) {
        if (id===other) continue;
        const a=from[id][0]-from[other][0], b=from[id][1]-from[other][1];
        const dx=x-to[other][0]-a, dy=y-to[other][1]-b;
        const t=Math.max(0,Math.min(1,-(a*dx+b*dy)/(dx*dx+dy*dy||1)));
        if ((a+t*dx)**2+(b+t*dy)**2<54**2) return false;
      }
    }
    return true;
  }

  function open(ice) {
    const home=ice?.puck?.owner, away=home===9?8:home===4?5:null;
    if (!away || ice.possession!=='home' || ice.kind==='whistle' ||
        !lines.ids.every(id=>ice.players?.[id])) return null;
    const start=ice.players, [x]=start[home];
    const inward=home===9?1:-1, wall=home===9?68:250;
    const safe=(a,b)=>clear(a,b,home,away);
    // A miss on the first card goes straight to the pin, so that shortcut
    // must be clear too. Both sticks meet at the same point before release.
    for (const drift of [32,16,0,-16,-32]) {
      const left=x+drift;
      const shield={...start,[home]:[left-14,wall+inward*6],[away]:[left+44,wall+inward*50]};
      const pin={...start,[home]:[left,wall],[away]:[left+64,wall]};
      if (!safe(start,shield) || !safe(shield,pin) || !safe(start,pin)) continue;
      for (const dx of [16,0,-16]) {
        const y=wall+inward*40;
        const pickup={...pin,[home]:[left+dx,y],[away]:[left+64+dx,y]};
        if (!safe(pin,pickup)) continue;
        const loose={owner:null,x:left+32+dx,y:y+3};
        return {home,away,shield,pin,loose,pickup};
      }
    }
    return null;
  }

  function step(plan,index,clean) {
    if (!plan || !Number.isInteger(index) || !tasks[index] || typeof clean!=='boolean') return null;
    const {home,away,shield,pin,loose,pickup}=plan;
    const task=tasks[index];
    if (index===3) return {task,kind:'pickup',players:pickup,puck:held(clean?home:away),direction:clean?1:-1};
    if (!clean) return {task,kind:'intercept',players:pin,puck:held(away),direction:-1,challenged:home};
    if (index===2) return {task,kind:'loose',players:pin,puck:loose,direction:1};
    return {task,kind:index===0?'shield':'pin',players:index===0?shield:pin,puck:held(home),direction:1};
  }
  return {open,step,task:index=>tasks[index]};
})();
if (typeof module!=='undefined') module.exports=HokBoardDuel;
