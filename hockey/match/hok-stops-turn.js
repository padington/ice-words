'use strict';

// Drills 20/21 on the existing twelve shirts. The caller selects an option
// and consumes one frame per answer. An attempt is flight, not a second task.
const HokStopsTurn = (() => {
  function gap(a,b,c,d) {
    const x=a[0]-c[0], y=a[1]-c[1];
    const dx=b[0]-d[0]-x, dy=b[1]-d[1]-y;
    const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy||1)));
    return Math.hypot(x+t*dx,y+t*dy);
  }

  function clear(ids,a,b) {
    for(const id of ids) {
      const [x,y]=a[id], [u,v]=b[id];
      if(u< -50||u>850||v<68||v>254||Math.hypot(u-x,v-y)>160)return false;
      const left=Math.min(x,u), right=Math.max(x,u);
      if(Math.min(y,v)<=188&&Math.max(y,v)>=92&&
        ((left<=70&&right>=10)||(right>=730&&left<=790)))return false;
      for(const other of ids)if(other<id&&gap(a[id],b[id],a[other],b[other])<54)return false;
    }
    return true;
  }

  // A live blade is about 32 units ahead. Reserve the lane for the shot and
  // for the outlet, rather than teleporting the nearest support shirt away.
  function lane(ids,a,b,start,end,from,to) {
    return ids.every(id=>id===from||id===to||gap(start,end,a[id],b[id])>=32);
  }
  function blade(p) { return [p[0]-32,p[1]+3]; }
  function move([x,y],[u,v],limit) {
    const t=Math.min(1,limit/(Math.hypot(u-x,v-y)||1));
    return [x+(u-x)*t,y+(v-y)*t];
  }

  function plan(ice,ids,list,episode) {
    const owner=ice.puck.owner, first=ice.players;
    const drill=list[episode-1], rush=episode===20;
    const catchStep=drill.steps.at(-2), passStep=drill.steps.at(-1);
    const caught=catchStep.frames[0], outlet=passStep.frames[0];
    const flight=list[20].initial.puck;
    const [x,y]=first[owner];
    if(x<(rush?300:232)||x>650)return null;
    const frames=[];
    function frame(kind,players,puck,hint,direction,possession) {
      const px=puck.owner===null?puck.x:players[puck.owner][0];
      const zone=px<300?'own':px>500?'rival':'middle';
      return {kind,players,puck,hint,direction,possession,zone};
    }
    // The trailing pairs keep their order. Clear the low boards for #4 and
    // leave the weak-side skaters on their own lanes during the backcheck.
    function retreat(a,phase) {
      const players={};
      for(const id of ids) {
        const [u,v]=a[id];
        // The last support skater behind the far net cannot cut through it.
        const deep=id===31||(u>790&&v>=92&&v<=188);
        const dx=deep ? [-2,-2,-2,2][phase] : [-42,-25,-7,12][phase];
        players[id]=[u+dx,v];
      }
      players[1]=phase===0?[first[1][0],145]:phase===1?[94,150]:[...caught.players[1]];
      players[2]=move(a[2],[94,233],91);
      players[3]=move(a[3],[176,248],91);
      const backcheck=phase===0?drill.steps[0].frames[0].players[4]:[270,222];
      players[4]=phase===3?[...outlet.players[4]]:move(a[4],backcheck,102);
      players[9]=[players[9][0],phase===3?85:72];
      if(phase===0) {
        const [sx,sy]=drill.initial.players[8], [tx,ty]=drill.steps[0].frames[0].players[8];
        players[owner]=[x+tx-sx,ty+(y-sy)*.15];
      }
      if(phase===1)players[owner]=[a[owner][0]-12,a[owner][1]+(140-a[owner][1])*.45];
      if(phase===2)players[owner]=[a[owner][0]+8,a[owner][1]];
      if(phase===3)players[owner]=[Math.max(310,a[owner][0]+22),a[owner][1]];
      return players;
    }
    let release=first;
    if(rush) {
      release=retreat(first,0);
      if(!clear(ids,first,release)||!lane(ids,first,release,blade(first[owner]),blade(release[owner]),owner,owner))return null;
      frames.push(frame('carry',release,{...ice.puck},drill.steps[0].task,-1,'away'));
    }
    const shooting=retreat(release,1), saving=retreat(shooting,2), passing=retreat(saving,3);
    const target=[flight.x,flight.y];
    if(!clear(ids,release,shooting)||!clear(ids,shooting,saving)||!clear(ids,saving,passing)||
       !lane(ids,release,shooting,blade(release[owner]),target,owner,null)||
       !lane(ids,shooting,saving,target,[127,125],null,1)||
       !lane(ids,saving,passing,[124,131],[passing[4][0]+32,passing[4][1]+3],1,4))return null;
    const save=frame(caught.kind,saving,{...caught.puck},catchStep.task,1,'home');
    save.attempt=frame('shot',shooting,{...flight},catchStep.task,-1,null);
    frames.push(save,frame(outlet.kind,passing,{...outlet.puck},passStep.task,1,'home'));
    return {episode,frames};
  }

  function options(ice) {
    const {ids}=typeof module!=='undefined'?require('./hok-lines.js'):HokLines;
    if(![8,5].includes(ice?.puck?.owner)||ice.puck.anchor!=='blade'||ice.possession!=='away'||
       ice.kind==='whistle'||ice.rim||!ids.every(id=>{
         const p=ice.players?.[id];
         return Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&
           p[0]>=-50&&p[0]<=850&&p[1]>=68&&p[1]<=254;
       }))return [];
    const {list}=typeof module!=='undefined'?require('../../training/exercises/drills.js'):IceDrills;
    return [20,21].map(n=>plan(ice,ids,list,n)).filter(Boolean);
  }
  return {options};
})();
if(typeof module!=='undefined')module.exports=HokStopsTurn;
