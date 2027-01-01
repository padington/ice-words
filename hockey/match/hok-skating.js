'use strict';
// Compile the free-practice play into rink-space samples, not another game
// or animation clock. The ticket and the shirt assignment survive a reload.
const HokSkating=(()=>{
  const lines=typeof module!=='undefined'?require('./hok-lines.js'):HokLines;
  const {ids,isHome}=lines;
  const mix=(a,b,u)=>a+(b-a)*u;
  const blend=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u)];
  const samples=12;
  // Reuse geometry, never a match checkpoint. The seeds address ordinary
  // version-2 tickets by their role order; no target, score or result filters.
  const library=new Map();
  function source(force,seed){
    const key=force+':'+seed;
    if(!library.has(key)){
      const attack=typeof module!=='undefined'?require('../modes/attack.js'):window.Attack;
      library.set(key,attack.geometry({version:2,force,last:-1,previous:0,finisher:0,seed}));
    }
    return library.get(key);
  }
  const counter=[[0,234987],[0,939948]],exchange=[[0,469974],[0,1644909]];
  const catalogue={
    flank:counter,cross:counter,quick:counter,cycle:exchange,keeperPlay:exchange,
    wall:[[1,15744129],[1,27258492]],switch:[[2,234987]],
    outlet:[[1,939948],[1,4464753]],reboundPlay:[[6,51227166]],
    rush:[['arc'],['pace']]
  };
  // Matching contracts only: same owner sequence and number of events.
  // Try another geometry without changing the match action or budget.
  const overlap=[[0,2114883],[0,1174935],[0,4464753],[0,3289818]];
  const across=[[0,704961],[0,1879896],[1,40887738],[1,8929506],[2,6579636]];
  const spare={
    flank:[...overlap,[5,939948],[5,1174935]],quick:[...overlap,[5,939948]],cross:overlap,
    cycle:across,keeperPlay:across,reboundPlay:[[6,63916464],[6,68381217],[6,74020905]],
    switch:[[2,2349870],[2,7049610],[2,7989558]],wall:[[1,43237608],[1,31723245],[1,50052231]],
    outlet:[[1,1174935],[1,5404701],[1,5639688],[1,10104441]]
  };
  function at(nodes,u){
    const x=u*samples,i=Math.min(samples-1,Math.floor(x));
    return blend(nodes[i],nodes[i+1],x-i);
  }
  // Nodes at .25 and .75 are the real throw and reception. Map these
  // onto the joints' .26/.86 contacts, not the eased puck progression.
  function phase(t,release,arrival){
    return t<release?.25*t/release:t<arrival?.25+.5*(t-release)/(arrival-release):.75+.25*(t-arrival)/(1-arrival);
  }
  function path(from,to,id,t){
    if(!to.skating||to.launch||from===to)return null;
    if(t===0)return from.players[id];
    if(t===1)return to.players[id];
    const offset=from.preview||0;
    const u=to.kind==='pass'&&t<.25?mix(offset,.25,4*t):to.kind==='pass'?t:mix(offset,1,t);
    return at(to.skating.nodes[id],u);
  }
  // Reject crossings even between samples. A third blade must not be
  // sitting on a transfer; project the two grips throughout free flight.
  function clear(a,b){
    for(const id of ids){
      const [x,y]=b[id];
      if(x< -50||x>850||y<68||y>254||((x<82||x>718)&&y>88&&y<194))return false;
      for(const j of ids)if(j<id){
        const u=a[id][0]-a[j][0],v=a[id][1]-a[j][1];
        const dx=x-b[j][0]-u,dy=y-b[j][1]-v;
        const t=Math.max(0,Math.min(1,-(u*dx+v*dy)/(dx*dx+dy*dy||1)));
        if((u+t*dx)**2+(v+t*dy)**2<54**2)return false;
      }
    }
    return true;
  }
  function lane(nodes,a,b,dir){
    const start=nodes[a][3],end=nodes[b][9];
    if(Math.hypot(start[0]-end[0],start[1]-end[1])<54)return false;
    for(let j=0;j<=18;j++){
      const u=j/18,[x,y]=blend(start,end,u);
      for(const id of ids)if(id!==a&&id!==b){
        const [px,py]=at(nodes[id],.25+.5*u);
        if(Math.hypot(x+32*dir-px,y+3-py)<32)return false;
      }
    }
    return true;
  }
  // Split a long approach or the receiver's coast at existing prompts.
  // No card is inserted, and no pass is removed from the original play.
  function intervals(g,beats){
    let i=0,start=0;
    return beats.map((beat,k)=>{
      const pass=beat.kind==='pass',event=g.turns[i];
      if(pass)i++;
      const carry=beats[k+1]?.kind==='carry';
      const stop=k===beats.length-1?g.turns[i].a:
        pass?(carry?event.b:g.holds[i]):carry?mix(start,g.holds[i],.5):g.holds[i];
      const times=pass?[start,event.a,event.b,stop]:[start,stop];
      start=stop;
      return times;
    });
  }
  function time(times,u){
    if(times.length===2)return mix(...times,u);
    const [start,a,b,stop]=times;
    return u<.25?mix(start,a,u*4):u<.75?mix(a,b,(u-.25)*2):mix(b,stop,(u-.75)*4);
  }
  // Fit a whole source to the visible checkpoints of one possession.
  // Subtract only the chord between source landmarks. Keep its cuts and
  // change of pace, with the live rink providing both ends of the chord.
  function fit(ice,beats,g,variant,scale,lanes){
    const first=ice.puck.owner,home=isHome(first),dir=home?1:-1;
    const shirts=Array(g?.paths.length||1),roles={};
    const bind=(role,id)=>{
      if(shirts[role])return shirts[role]===id;
      if(shirts.includes(id))return false;
      shirts[role]=id;return true;
    };
    if(!bind(g?.carriers[0]??0,first))return;
    let pass=0,owner=first;
    for(const {kind,puck} of beats){
      if(kind==='pass'){
        const event=g?.turns[pass++];
        if(!event||event.shot||!bind(event.to,puck.owner))return;
      }else if(puck.owner!==owner)return;
      owner=puck.owner;
    }
    if(pass!==(g?.n??0))return;
    const start=ice.players;
    if(g){
      const top=g.paths[g.carriers[0]](0)[1]<160;
      const flip=top!==(start[first][1]<160);
      const orient=y=>flip?320-y:y;
      function assign(fn,attacking,id){
        if(!id){
          const [x,y]=fn(0);
          const cost=n=>Math.hypot(start[n][0]-(home?x:800-x),start[n][1]-orient(y));
          id=ids.filter(n=>n!==1&&n!==31&&!roles[n]&&!shirts.includes(n)&&isHome(n)===attacking)
            .sort((a,b)=>cost(a)-cost(b))[0];
        }
        roles[id]=t=>{const [x,y]=fn(t);return [dir*x,orient(y)]};
        return id;
      }
      g.paths.forEach((fn,i)=>{shirts[i]=assign(fn,home,shirts[i])});
      for(const fn of g.defense)assign(fn,!home);
      roles[home?31:1]=t=>[0,orient(g.puck(Math.max(0,t-.22))[1])*.10];
    }else{
      const solo=typeof module!=='undefined'?require('../motion/solo-sampler.js'):window.SoloSampler;
      roles[first]=t=>{const {x,y}=solo.route(variant,t);return [dir*x,start[first][1]<160?y:320-y]};
    }
    const clocks=g?intervals(g,beats):beats.map((_,i)=>[i/beats.length,(i+1)/beats.length]);
    const frames=[];
    // Each attacker opens his source lane once: when he delivers his
    // first pass or, for the finisher/screen, on the approach to the shot.
    // Do not bounce a shirt out and back at every checkpoint.
    const opening={};
    let carrier=first;
    for(const [i,beat] of beats.entries()){
      if(beat.kind==='pass')opening[carrier]??=i;
      carrier=beat.puck.owner;
    }
    for(const id of shirts)opening[id]??=beats.length-1;
    let from=start,sender=first;
    for(const [i,beat] of beats.entries()){
      const times=clocks[i],to=beat.players;
      if(times.at(-1)<=times[0])return;
      const nodes={};
      for(const id of ids){
        const fn=roles[id],a=fn?.(times[0]),b=fn?.(times.at(-1));
        // On the cross-board return the third man and his marker have
        // to get ahead of the passing lane, not wait on the puck chord.
        const receiver=beats[i+1]?.puck.owner;
        const lead=g?.k===2&&lines.isSupport(sender)&&
          (id===receiver||id===({9:8,4:5,8:9,5:4})[receiver]);
        const width=fn&&Math.max(Math.abs(a[1]-from[id][1]),Math.abs(b[1]-to[id][1]),54);
        const row=nodes[id]=[from[id]];
        for(let j=1;j<samples;j++){
          const t=time(times,j/samples),u=(t-times[0])/(times.at(-1)-times[0]);
          const p=blend(from[id],to[id],lead?u+u*(1-u)*.8:u);
          if(fn){
            const q=fn(t),line=blend(a,b,u);
            p[0]+=scale*(q[0]-line[0]);
            // Keep the source board or slot through the middle of the
            // interval. Ease out to both fixed checkpoints, including when
            // a pass is interrupted by a timer before the following card.
            const settle=lanes&&opening[id]===i?54/width*Math.sin(Math.PI*u)**2:0;
            p[1]+=scale*(q[1]-mix(line[1],p[1],settle));
          }
          row.push(p);
        }
        row.push(to[id]);
      }
      let previous=from;
      for(let j=1;j<=samples;j++){
        const point={};for(const id of ids)point[id]=nodes[id][j];
        if(!clear(previous,point))return;
        previous=point;
      }
      if(beat.kind==='pass'&&!lane(nodes,sender,beat.puck.owner,dir))return;
      frames.push({kind:beat.kind,puck:beat.puck,skating:{times,nodes}});
      from=to;sender=beat.puck.owner;
    }
    return {frames,shirts,scale,lanes,source:g?{...g.ticket}:{variant}};
  }
  function open(ice,beats,route,seed){
    const picks=catalogue[route];
    if(!picks||!clear(ice.players,ice.players))return;
    const offers=[...picks.slice(seed%picks.length),...picks.slice(0,seed%picks.length),...spare[route]||[]];
    for(const scale of [1,.5])for(const lanes of [true,false])for(const [force,key] of offers){
      if(!key&&lanes)continue;
      const plan=fit(ice,beats,key?source(force,key):null,force,scale,lanes);
      if(plan)return {...plan,route};
    }
  }
  const same=(a,b)=>Array.isArray(a)&&a.length===2&&a[0]===b[0]&&a[1]===b[1];
  function matches(part,from,to){
    return part?.kind===to.kind&&part.puck.owner===to.puck.owner&&ids.every(id=>{
      const row=part.skating.nodes[id];
      return same(row[0],from.players[id])&&same(row[samples],to.players[id]);
    });
  }
  function valid(s){
    const {frames,source:ticket,entry,route,shirts}=s.skate;
    if(!s.ice?.puck||!ids.every(id=>{
      const p=s.ice.players?.[id];
      return !p&&lines.isSupport(id)&&!s.ice.players?.[7]||Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
    })||!Object.hasOwn(catalogue,route)||!ticket||s.stolen||s.plan||
      ![1,.5].includes(s.skate.scale)||typeof s.skate.lanes!=='boolean'||
      !Number.isInteger(entry)||entry<1||entry+s.build!==s.done||
      (s.build?route!==s.route:s.route!=null)||!Array.isArray(frames)||
      frames.length<1||frames.length>4||s.build>frames.length||entry+frames.length>=20||
      !Array.isArray(shirts)||new Set(shirts).size!==shirts.length||
      !shirts.every(id=>ids.includes(id)&&id!==1&&id!==31&&isHome(id)===(s.ice.possession==='home')))return false;
    const pick=[...catalogue[route],...spare[route]||[]].find(([k,key])=>key?k===ticket.force&&key===ticket.seed:k===ticket.variant);
    if(!pick)return false;
    const g=pick.length===2?source(...pick):null;
    if(shirts.length!==(g?.paths.length??1)||g&&Object.keys(g.ticket).some(k=>ticket[k]!==g.ticket[k]))return false;
    if(!frames.every(f=>f?.kind==='pass'||f?.kind==='carry')||
       frames.filter(f=>f.kind==='pass').length!==(g?.n??0))return false;
    const clocks=g?intervals(g,frames):null;
    if(!s.ice.players[s.ice.puck.owner])return false;
    const current=lines.expand(s.ice).players;
    let pass=0;
    for(const [i,f] of frames.entries()){
      const {times,nodes}=f?.skating||{};
      const expected=clocks?.[i]||[i/frames.length,(i+1)/frames.length];
      if(!nodes||!Array.isArray(times)||times.length!==expected.length||!expected.every((v,j)=>v===times[j])||
        !ids.every(id=>Array.isArray(nodes[id])&&nodes[id].length===samples+1&&
          nodes[id].every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))&&
          (!i||same(nodes[id][0],frames[i-1].skating.nodes[id][samples]))&&
          (i!==s.build||same(nodes[id][0],current[id]))&&
          (i+1!==s.build||same(nodes[id][samples],current[id]))))return false;
      for(let j=0;j<=samples;j++){
        const a={},b={};
        for(const id of ids){a[id]=nodes[id][Math.max(j-1,0)];b[id]=nodes[id][j]}
        if(!clear(a,b))return false;
      }
      if(i===s.build&&s.ice.puck.owner!==shirts[g?.carriers[pass]??0])return false;
      if(f.kind==='pass'){
        const sender=shirts[g.carriers[pass++]];
        if(!lane(nodes,sender,shirts[g.carriers[pass]],isHome(sender)?1:-1))return false;
      }
      if(f.puck?.owner!==shirts[g?.carriers[pass]??0]||f.puck.anchor!=='blade')return false;
    }
    return pass===(g?.n??0)&&(!s.build||s.ice.puck.owner===frames[s.build-1].puck.owner);
  }
  // Drill 13: the nearest defender closes first, the second covers later.
  // The existing press owns the landing positions and both possible exits.
  function chase(from,to){
    const carrier=from.puck.owner,near=carrier===8?9:4,cover=near===9?4:9;
    const drill=(typeof module!=='undefined'?require('../../training/exercises/drills.js'):IceDrills).list[12];
    const reach=id=>Math.abs(drill.steps[0].frames[0].players[id][1]-drill.initial.players[id][1]);
    const lead=reach(4)/(reach(4)+Math.abs(drill.steps[1].frames[0].players[9][1]-drill.initial.players[9][1]));
    // First pair pursues; the strong-side outlet and its cover follow.
    // The deep safety pair waits for the cutter to clear, and the far
    // forward stays available until the second defender commits.
    const strong=from.players[carrier][1]<=140;
    const help=strong?[7,12]:[3,14];
    const far=carrier===8?5:8;
    const nodes={};
    for(const id of ids)nodes[id]=[from.players[id]];
    let previous=from.players;
    for(let j=1;j<=samples;j++){
      const t=j/samples,positions={};
      for(const id of ids){
        const shift=id===near?lead:id===cover||id===far?-lead:
          help.includes(id)?lead/2:id===2||id===6?-lead/2:0;
        positions[id]=blend(from.players[id],to.players[id],t+shift*t*(1-t));
        nodes[id].push(positions[id]);
      }
      if(!clear(previous,positions))return;
      previous=positions;
    }
    return {times:[0,1],nodes};
  }
  return {open,path,phase,time,matches,valid,chase};
})();
if(typeof module!=='undefined')module.exports=HokSkating;
