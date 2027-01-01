'use strict';

// One destination per answer. The plan contains only checkpoint data: a
// reload between the poke and the pickup must not roll a new landing spot.
const HokPress = (() => {
  const lines = typeof module !== 'undefined' ? require('./hok-lines.js') : HokLines;
  const tasks = ['Догони соперника','Сократи дистанцию','Выбей шайбу','Подбери шайбу'];
  const held = owner => ({owner,anchor:'blade'});

  // Minimum separation along the entire glide. coachIce uses one shared
  // progress parameter for all feet, even when the easing changes.
  function clear(from,to) {
    for (const [i,id] of lines.ids.entries()) {
      const [x,y]=to[id];
      if (x< -50 || x>850 || y<68 || y>254) return false;
      for (let j=0;j<i;j++) {
        const other=lines.ids[j];
        const a=from[id][0]-from[other][0], b=from[id][1]-from[other][1];
        const dx=x-to[other][0]-a, dy=y-to[other][1]-b;
        const t=Math.max(0,Math.min(1,-(a*dx+b*dy)/(dx*dx+dy*dy||1)));
        if ((a+t*dx)**2+(b+t*dy)**2<54**2) return false;
      }
    }
    return true;
  }

  function open(ice) {
    const away=ice?.puck?.owner, home=away===8?9:away===5?4:null;
    if (!home || ice.possession!=='away' || ice.kind==='whistle' ||
        !lines.ids.every(id=>ice.players[id])) return null;
    const start=ice.players, [x,y]=start[away];
    const side=away===8?-1:1;
    const lane=Math.max(102,Math.min(220,y));
    // The back line retreats first, leaving room for the defender to turn
    // back into the rush. Do not push either keeper off his line.
    function glide(distance) {
      const players={...start};
      for (const id of lines.ids) if (id!==1 && id!==31) {
        const [u,v]=start[id];
        players[id]=[u-distance,v];
      }
      return players;
    }
    for (const distance of [72,56,44,36]) {
      const chase=glide(distance+12), close=glide(distance+12);
      const left=x-distance;
      chase[away]=[left+Math.min(24,distance-16),y];
      close[away]=[left,lane];
      // Two opposing blades at pilot scale reach about 32 units each.
      close[home]=[left-64,lane];
      if (!clear(start,chase) || !clear(chase,close)) continue;
      // Both outcomes must be reachable from the SAME loose puck. Prefer
      // the boards; use a diagonal lane when the wing is already deep.
      for (const [dx,dy] of [[0,44],[28,34],[-28,34],[0,34]]) {
        const pickup={...close};
        for (const id of [home,away]) pickup[id]=[close[id][0]+dx,lane+side*dy];
        if (!clear(close,pickup)) continue;
        const loose={owner:null,x:left-32+dx,y:lane+side*dy+3};
        return {home,away,chase,close,loose,pickup};
      }
    }
    return null;
  }

  function step(plan,index,clean) {
    if (!plan || !Number.isInteger(index) || !tasks[index] || typeof clean!=='boolean') return null;
    const {home,away,chase,close,loose,pickup}=plan;
    const task=tasks[index];
    if (index===3) return {task,kind:'pickup',players:pickup,puck:held(clean?home:away),direction:clean?1:-1};
    if (index===2 && clean) return {task,kind:'loose',players:close,puck:loose,direction:1};
    // A missed challenge ends the plan. No free pickup or automatic turnover.
    const players=[chase,close,pickup][index];
    return {task,kind:clean?(index===0?'chase':'close'):'carry',players,puck:held(away),direction:-1};
  }
  return {open,step,task:index=>tasks[index]};
})();
if (typeof module !== 'undefined') module.exports = HokPress;
