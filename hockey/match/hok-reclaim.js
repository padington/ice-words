'use strict';

// One timed recovery, not a second drill. #12 cuts back with 9, #14 sends
// 4 across the lane. Selection and the following attack belong to hokFlow.
const HokReclaim=(()=>{
  const lines=typeof module!=='undefined'?require('./hok-lines.js'):HokLines;
  const sub=([x,y],[u,v])=>[x-u,y-v];
  const cross=([x,y],[u,v])=>x*v-y*u;
  function distance([x,y],[u,v]){
    const dx=u-x,dy=v-y;
    const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy||1)));
    return Math.hypot(x+t*dx,y+t*dy);
  }
  // All partial-word launches lie between the start and the full preview.
  // The remaining intercept uses common progress for puck and feet. Their
  // relative positions therefore fill a triangle, not just the direct chord.
  function clear(a,b,c,radius){
    const x=cross(a,b),y=cross(b,c),z=cross(c,a);
    if((x>0&&y>0&&z>0)||(x<0&&y<0&&z<0))return false;
    return distance(a,b)>=radius&&distance(b,c)>=radius&&distance(c,a)>=radius;
  }
  function safe(from,to,sender,receiver){
    const preview={};
    for(const id of lines.ids){
      const [x,y]=from[id],[u,v]=to[id];
      if(Math.hypot(u-x,v-y)>124)return false;
      const p=[x+.48*(u-x),y+.48*(v-y)];
      if(id===sender){p[0]+=12;p[1]+=4}
      preview[id]=p;
      if(Math.min(y,v,p[1])<68||Math.max(y,v,p[1])>254)return false;
      if([4,5,8,9].includes(id)&&(Math.min(x,u,p[0])<118||Math.max(x,u,p[0])>682))return false;
    }
    const blade=([x,y],dir)=>[x+32*dir,y+3];
    const start=blade(from[sender],-1),load=blade(preview[sender],-1),end=blade(to[receiver],1);
    if(distance(sub(start,end),sub(load,end))<48)return false;
    for(const id of lines.ids){
      for(const j of lines.ids)if(j<id&&!clear(sub(from[id],from[j]),
        sub(preview[id],preview[j]),sub(to[id],to[j]),54))return false;
      const gap=id===sender||id===receiver?23:32;
      if(!clear(sub(start,from[id]),sub(load,preview[id]),sub(end,to[id]),gap))return false;
    }
    return true;
  }

  function options(ice){
    const sender=ice?.puck?.owner;
    if(ice?.kind!=='intercept'||ice.possession!=='away'||ice.challenged||ice.rim||
       ![8,5].includes(sender)||ice.puck.anchor!=='blade')return [];
    const from=ice.players;
    if(Object.keys(from||{}).length!==lines.ids.length||!lines.ids.every(id=>Array.isArray(from?.[id])&&from[id].length===2&&from[id].every(Number.isFinite)&&
        from[id][0]>=-50&&from[id][0]<=850))return [];
    const drills=typeof module!=='undefined'?require('../../training/exercises/drills.js'):IceDrills;
    const x=from[sender][0],frames=[];
    // The support lines and keepers stay put. The four principal skaters
    // separate vertically, leaving room for the cut and the stick wind-up.
    for(const episode of [12,14]){
      const step=drills.list[episode-1].steps[1],source=step.frames[0];
      const receiver=source.puck.owner;
      // dx is the puck's displacement between opposing blade tips.
      const cuts=receiver===9?[[-54,115],[-42,128],[-42,94],[-68,132]]:
        sender===8?[[38,178],[-42,156],[22,194]]:[[-52,166],[-38,147],[-60,196]];
      for(const [dx,y] of cuts){
        const u=x-64+dx;
        if(Math.hypot(u-from[receiver][0],y-from[receiver][1])<36)continue;
        const players={...from,
          9:[x-74,79],4:sender===5?[x-90,245]:[x-76,220],
          8:[x+(dx>0?12:-10),87],5:[x+(dx>0?12:-12),233],
          [receiver]:[u,y]};
        if(!safe(from,players,sender,receiver))continue;
        frames.push({episode,hint:step.task,kind:source.kind,players,puck:{...source.puck},
          direction:1,possession:'home',zone:u<300?'own':u>500?'rival':'middle'});
        break;
      }
    }
    return frames;
  }
  return {options};
})();
if(typeof module!=='undefined')module.exports=HokReclaim;
