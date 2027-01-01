'use strict';

// A turnover is already on the ice. Join the drill on its first answer,
// without replaying the six-shirt setup or choosing a winner here.
const HokDefenceTurn=(()=>{
  const lines=typeof module!=='undefined'?require('./hok-lines.js'):HokLines;
  const ids=lines.ids;
  function gap([x,y],[u,v],[a,b],[c,d]){
    const dx=u-x-c+a,dy=v-y-d+b;
    const t=Math.max(0,Math.min(1,((a-x)*dx+(b-y)*dy)/(dx*dx+dy*dy||1)));
    return Math.hypot(x-a+t*dx,y-b+t*dy);
  }
  function tip([x,y],id){
    return [x+(lines.isHome(id)?32:-32),y+3];
  }
  function clear(from,to){
    const a=from.players,b=to.players,sender=from.puck.owner,receiver=to.puck.owner;
    const start=tip(a[sender],sender),end=tip(b[receiver],receiver);
    for(const id of ids){
      const [x,y]=a[id],[u,v]=b[id];
      if(u< -50||u>850||v<68||v>254||Math.hypot(u-x,v-y)>150)return false;
      if(Math.min(y,v)<=188&&Math.max(y,v)>=92 &&
         ((Math.min(x,u)<=70&&Math.max(x,u)>=10)||(Math.min(x,u)<=790&&Math.max(x,u)>=730)))return false;
      for(const j of ids)if(j<id&&gap(a[id],b[id],a[j],b[j])<54)return false;
      // A wide support can still be retreating alongside the blade after a
      // timed steal. Reserve the extra ten units of the lateral dribble.
      // On the long leftward retreat the puck also leads the skater.
      const lane=sender!==receiver?32:lines.isSupport(id)?42:end[0]<start[0]?38:32;
      if(id!==sender&&id!==receiver&&gap(start,end,a[id],b[id])<lane)return false;
    }
    if(sender===receiver)return true;
    // Partial input moves the pack up to 48% and loads the passer's stick.
    // Check that route as well as a first-letter release. The pass travels
    // linearly while the feet ease; the interception uses common progress.
    for(const preview of [0,1]){
      const [x,y]=a[sender],load=[x+(lines.isHome(sender)?-12:12)*preview,y+4*preview];
      const launch=tip(load,sender);
      if(Math.hypot(end[0]-launch[0],end[1]-launch[1])<54)return false;
      for(const id of ids)if(id!==sender){
        const [u,v]=a[id],dx=b[id][0]-u,dy=b[id][1]-v;
        const base=preview*.48,at=[u+dx*base,v+dy*base];
        if(gap(a[sender],load,a[id],at)<54||gap(load,b[sender],at,b[id])<54)return false;
        if(id===receiver)continue;
        if(gap(start,launch,a[id],at)<32||gap(launch,end,at,b[id])<32)return false;
        if(to.kind==='pass')for(let i=1;i<16;i++){
          const t=i/16,p=base+(1-base)*t*t*(3-2*t);
          if(Math.hypot(launch[0]+(end[0]-launch[0])*t-u-dx*p,
            launch[1]+(end[1]-launch[1])*t-v-dy*p)<32)return false;
        }
      }
    }
    return true;
  }

  function adapt(ice,episode,shift){
    const drills=typeof module!=='undefined'?require('../../training/exercises/drills.js'):IceDrills;
    const drill=drills.list[episode-1],carrier=ice.puck.owner;
    const origin=ice.players[carrier][0]+shift;
    const first=drill.steps[0].frames[0].players;
    const frames=[];
    let previous=ice;
    for(const {task,frames:[source]} of drill.steps){
      const players={...ice.players};
      // Translate the authored cuts to the live flank. Keep the two markers
      // on their original side of the pack rather than crossing through it.
      const place=(id,x,y)=>{
        const [u,v]=source.players[id];
        players[id]=[origin+x+u-first[id][0],y+v-first[id][1]];
      };
      if(episode===12){
        place(5,0,210);place(4,-108,194);
        place(9,-4,122);place(8,60,75);
        for(const id of [2,3,7]){
          const [x,y]=ice.players[id];players[id]=[x+shift,y];
        }
      }else{
        place(8,0,205);place(4,-92,136);
        place(9,-79,75);place(5,-56,248);
      }
      const puck={...source.puck},x=players[puck.owner][0],home=lines.isHome(puck.owner);
      const frame={kind:source.kind,players,puck,direction:home?1:-1,
        zone:x<300?'own':x>500?'rival':'middle',possession:home?'home':'away',hint:task};
      if(source.kind==='carry'&&Math.hypot(shift,ice.players[carrier][1]-players[carrier][1])<32)return null;
      if(!clear(previous,frame))return null;
      frames.push(frame);previous=frame;
    }
    return {episode,frames};
  }
  function options(ice){
    const owner=ice?.puck?.owner;
    if(![5,8].includes(owner)||ice.possession!=='away'||ice.puck.anchor!=='blade'||ice.rim||
       ice.kind==='whistle'||Object.keys(ice.players||{}).length!==ids.length||
       !ids.every(id=>{
         const p=ice.players[id];
         return Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&
           p[0]>=-50&&p[0]<=850&&p[1]>=68&&p[1]<=254;
       }))return [];
    const episode=owner===5?12:14;
    for(const shift of episode===12?[-84,-64,-48]:[24,8,40,16]){
      const plan=adapt(ice,episode,shift);
      if(plan)return [plan];
    }
    return [];
  }
  return {options,clear};
})();
if(typeof module!=='undefined')module.exports=HokDefenceTurn;
