'use strict';

// A checkpoint is the last destination, never an animation in progress.
function hokFlow(limit=20) {
  if(![5,20].includes(limit))throw new RangeError('Invalid period length');
  const marker = {9:8, 8:9, 4:5, 5:4};
  const partner = {9:4, 4:9, 8:5, 5:8};
  const team = typeof module !== 'undefined' ? require('./hok-lines.js') : HokLines;
  const home = team.isHome;
  const skating=typeof module!=='undefined'?require('./hok-skating.js'):HokSkating;
  const reclaim=typeof module!=='undefined'?require('./hok-reclaim.js'):HokReclaim;
  const defence=typeof module!=='undefined'?require('./hok-defence-turn.js'):HokDefenceTurn;
  const stops=typeof module!=='undefined'?require('./hok-stops-turn.js'):HokStopsTurn;
  // Stable drill indices, the same append-only order used by free practice.
  const episodes=(typeof module!=='undefined'?require('../../training/exercises/drills.js'):IceDrills).list;
  const attack={point:5,rush:6,flank:7,wrap:8,solo:9,triangle:23,corner:23};
  function finishStep(s){
    if(s.ice.kind==='pickup')return episodes[9].steps.at(-1);
    if(s.route==='reboundPlay')return episodes[9].steps[0];
    if(s.route==='keeperPlay')return episodes[10].steps[0];
    return episodes[(attack[s.route]||23)-1].steps.at(-1);
  }
  const triangle=typeof module!=='undefined'?require('./hok-triangle.js'):HokTriangle;
  const corner=typeof module!=='undefined'?require('./hok-open-corner.js'):HokOpenCorner;
  function combination(name,state){
    const script=name==='triangle'?triangle:corner;
    const plan=state.plan||script.open(team.expand(state.ice),state.seed);
    return {plan,move:script.step(plan,state.route===name?state.build:0)};
  }
  const duel=typeof module!=='undefined'?require('./hok-board-duel.js'):HokBoardDuel;
  const point=typeof module!=='undefined'?require('./hok-cycle.js'):HokCycle;
  const slide=typeof module!=='undefined'?require('./hok-slide.js'):HokSlide;
  const solo=typeof module!=='undefined'?require('./hok-breakaway.js'):HokBreakaway;
  const press=typeof module!=='undefined'?require('./hok-press.js'):HokPress;
  const pair = typeof module !== 'undefined' ? require('./hok-two-on-one.js') : HokTwoOnOne;
  const wrap = typeof module !== 'undefined' ? require('./hok-wrap.js') : HokWrap;
  // A support pass is a real possession, not an extra frame. The next
  // exercise plays the return pass; either side can break the combination.
  const wings = {7:4,3:9,2:9,12:5,6:5,14:8};
  // Choose the sequence on entry, not another outcome at the shot.
  const routes = {
    exitZone:['carry','pass'],releasePass:['pass'],quick:['pass','shoot'],shotOnly:['shoot'],boardEntry:['carry','duel'],
    flank:['carry','pass'], cross:['pass','carry'], rush:['carry','carry'],
    cycle:['pass','pass'], reboundPlay:['pass','pass'], keeperPlay:['pass','pass'], wall:['support','return','carry'],
    switch:['support','return','pass'], outlet:['carry','support','return']
  };
  function mix(seed,salt) {
    let x=Math.imul(seed^salt,0x85ebca6b);
    x=Math.imul(x^(x>>>16),0xc2b2ae35);
    return (x^(x>>>13))>>>0;
  }
  // Keep the formation of drill 14 through the first attack. The two
  // markers retreat on their own side, not diagonally through the puck.
  const linkOwners={wall:[7,9,9],switch:[3,4,9],cross:[4,4],quick:[4]};
  function link(ice,route){
    const wall=route!=='switch';
    const x=ice.players[9][0];
    const frames=[];
    let prev=ice;
    for(const [i,id] of linkOwners[route].entries()){
      const players={...prev.players};
      const set=(n,dx,y)=>{players[n]=[x+dx,y]};
      set(9,[12,60,108][i],100);set(4,[wall?-12:-140,-20,34][i],i||wall?171:130);
      set(8,[60,104,150][i],213);set(5,-73,244);
      set(12,[98,154,192][i],72);set(6,[180,232,258][i],72);
      set(14,[145,197,233][i],246);
      set(7,[-116,-40,15][i],74);set(3,[wall?-184:-208,-166,-148][i],244);
      const move=frame(prev.puck.owner===id?'carry':'pass',players,held(id),1);
      if(!defence.clear(prev,move))return null;
      frames.push(move);prev=move;
    }
    return frames;
  }
  // A cycle or a long outlet may still need skating after the passes. Project the
  // same formation and seed sequence used by complete, without consuming it.
  const cycleEnds={cycle:1,keeperPlay:2,reboundPlay:3};
  function approach(s,route){
    let {ice,seed,build=0}=s;
    let steps=0;
    while(build<routes[route].length||ice.players[ice.puck.owner][0]<566){
      if(s.done+steps>=limit)return Infinity;
      const action=routes[route][build]||'carry';
      seed=roll(seed);
      const id=ice.puck.owner;
      // Support uses a card but the formation stays put. The return
      // advances the two centres together; their x coordinates coincide.
      if(action!=='support'){
        const pass=action==='pass'||action==='return';
        ice=frame(pass?'pass':action,advanceLine(ice,seed,1,route),held(pass?partner[id]:id),1);
      }
      steps++;build++;
    }
    return steps;
  }
  function choose(s,explicitBreakout=false) {
    if(s.route)return s.route;
    const {ice,seed,recent=[]}=s;
    // A new centre-ice rush needs two steps and a shot. Leave room for
    // the actual finish; play the short counter or standalone shot instead.
    if(ice.fromFourteen&&s.done>=limit-3){
      const short=s.done===limit-3?'cross':'quick';
      return s.done<limit-1&&link(ice,short)?short:'shotOnly';
    }
    if(ice.possession==='home' && s.done>=limit-2){
      if(ice.zone==='own')return 'exitZone';
      return s.done===limit-2?'quick':'shotOnly';
    }
    const own=ice.zone===(ice.possession==='home'?'own':'rival');
    const available=own?['outlet','flank','cross','rush','wall']:
      ice.zone==='middle'?['flank','cross','rush','cycle','wall','switch']:['cycle','cross','flank'];
    // After a centre return choose a skating entry, never a support
    // pass that would be suppressed while still consuming its phase.
    // Drill 14 has its own checked passing lanes and full link plan.
    const afterPass=ice.possession==='home'&&ice.kind==='pass'&&!ice.fromFourteen;
    const fits=available.filter(r=>ice.possession!=='home'||
      ((!afterPass||routes[r][0]==='carry')&&
       (r==='cycle'?approach(s,r):routes[r].length)+1<=limit-s.done));
    const preferred=fits.filter(r=>!recent.includes(r));
    const fresh=preferred.length?preferred:fits;
    const draw=mix(seed,0x97ad),entry=fresh[draw%fresh.length];
    if(ice.fromFourteen){
      const order=draw%2?['switch','wall']:['wall','switch'];
      for(const name of new Set([entry,...order,'cross','quick'])){
        if(Object.hasOwn(linkOwners,name)&&link(ice,name))return name;
      }
      return 'shotOnly';
    }
    // Check only the proposed entry: shrinking the draw pool would also
    // reroll unrelated attacks. #173 checks its own explicit frames.
    if(entry==='outlet'&&ice.possession==='home'&&!explicitBreakout&&s.done+approach(s,entry)+1>limit){
      return fresh.includes('flank')?'flank':'rush';
    }
    if(ice.possession==='home'&&entry==='cycle'&&s.done<=limit-6){
      const available=['keeperPlay','reboundPlay'].filter(name=>!recent.includes(name)&&
        s.done+approach(s,name)+cycleEnds[name]<=limit);
      if(available.length)return available[Math.floor(draw/fresh.length)%available.length];
    }
    if(entry==='rush'&&ice.possession==='home'&&s.done<=limit-5&&!recent.includes('duel')&&!recent.includes('boardEntry')&&mix(roll(seed),0x46)%5===0){
      const next=advanceLine(ice,roll(seed),1,entry);
      if(next[ice.puck.owner][0]<566&&duel.open(team.expand(frame('carry',next,ice.puck,1))))return 'boardEntry';
    }
    return entry;
  }
  // The keeper has sent #4 out while #9 is still far up the ice.
  // Move from the defender's blade, keeping the other lines in order.
  const breakoutOwners={outlet:[4,7,9],flank:[4,9],exitZone:[4,9]};
  function breakout(s){
    const {ice}=s;
    if(ice.kind!=='outlet'||ice.puck.owner!==4||ice.zone!=='own'||!ice.players[7])return null;
    const left=limit-s.done;
    const x=ice.players[4][0];
    const options=left<3?['exitZone']:left===3?['flank']:
      choose(s,true)==='outlet'?['outlet','flank']:['flank','outlet'];
    for(const route of options){
      const frames=[];
      let prev=ice;
      const owners=breakoutOwners[route].slice(0,left);
      for(const [i,id] of owners.entries()){
        const players={...prev.players};
        players[4]=[x+[120,171,229][i],194];
        players[7]=[x+[84,169,205][i],78];
        players[9]=[x+[255,292,321][i],102];
        players[8]=[x+[355,376,396][i],76];
        players[5]=[x+[240,283,317][i],200];
        players[14]=[x+[357,397,429][i],250];
        players[3]=[x+[8,73,128][i],245];
        players[2]=[x+[-80,-16,44][i],229];
        const move=frame(i?'pass':'carry',players,held(id),1);
        if(!defence.clear(prev,move))break;
        frames.push(move);prev=move;
      }
      if(frames.length===owners.length)return {route,frames};
    }
    return null;
  }
  function advanceLine(ice,seed,dir,route){
    const anchor=ice.kind==='outlet'&&ice.puck.owner===4?4:9;
    const x=ice.players[anchor][0]+34;
    const step=route==='outlet'?145:seed&0x20000?100:120;
    return lines(Math.max(200,Math.min(600,x+step*dir)),(seed>>>24)%25-12);
  }
  // Space at the receiving blade, not the distance between shirt centres.
  function space(players,id){
    const [x,y]=players[id],tip=x+(home(id)?32:-32);
    return Math.min(...team.ids.filter(n=>home(n)!==home(id)).map(n=>{
      const [u,v]=players[n];return Math.hypot(tip-u,y+3-v);
    }));
  }
  function visibleBlade(players,id){
    const [x,y]=players[id],tip=x+(home(id)?32:-32);
    return [1,31].every(g=>Math.abs(tip-players[g][0])>54||y>players[g][1]+10||y<players[g][1]-105);
  }
  function supportPass(state,seed,route,dir){
    const ice=team.expand(state.ice),{players}=ice,id=ice.puck.owner,[x,y]=players[id];
    const saved=state.skate?.frames[state.build];
    const target=route==='wall'?id:partner[id];
    const end=team.expand(frame('pass',advanceLine(ice,roll(seed),dir,route),held(target),dir));
    // Reset deeper after a switch or a recovery against the press;
    // avoid feeding the same short wall twice in succession.
    const deep=route==='wall'&&['switch','press','wall'].includes(state.recent[0]);
    const options=[];
    for(const n of dir===1?[7,3,2]:[14,12,6]){
      if(!visibleBlade(players,n))continue;
      const [u,v]=players[n],opposite=(v<140)!==(y<140);
      let pass=frame('pass',players,held(n),dir);
      if(saved&&skating.matches(saved,ice,pass))return pass;
      let lane=defence.clear(ice,pass);
      // On a deep switch, the near skater can cut up the boards early
      // to free the diagonal. Neither centre advances on the support beat.
      if(route==='switch'&&opposite&&(n===2||n===6)&&!lane){
        const near=dir===1?3:12;
        const cut=[players[near][0]+dir*54,v<140?68:254];
        const open=frame('pass',{...players,[near]:cut},held(n),dir);
        if(defence.clear(ice,open)&&defence.clear(open,end)){
          if(saved&&skating.matches(saved,ice,open))return open;
          pass=open;lane=true;
        }
      }
      const lateral=Math.abs(v-y),distance=Math.hypot(u-x,v-y);
      const clear=lane&&defence.clear(pass,end);
      const cost=distance+(route==='switch'?-2:1)*lateral-space(players,n)*(deep&&clear?2:0.5);
      options.push({pass,opposite,inside:u>=70&&u<=730,cost,clear});
    }
    options.sort((a,b)=>Number(b.inside)-Number(a.inside)||Number(b.clear)-Number(a.clear)||
      a.cost-b.cost);
    const cross=route==='switch'&&options.find(o=>o.opposite);
    return (cross||options[0])?.pass??frame('pass',players,held(partner[id]),dir);
  }
  function defender(id){return marker[id]??marker[wings[id]]}

  const keeper = id => id === 1 || id === 31;
  const held = owner => ({owner, anchor:keeper(owner) ? 'mitt' : 'blade'});
  const loose = (x,y) => ({owner:null,x,y});
  const roll = seed => (Math.imul(seed,1664525) + 1013904223) >>> 0;

  function frame(kind, players, puck, direction) {
    const id = puck.owner;
    const x = id === null ? puck.x : players[id][0];
    const zone = x < 300 ? 'own' : x > 500 ? 'rival' : 'middle';
    const possession = id === null ? null : home(id) ? 'home' : 'away';
    return {kind, players, puck, zone, possession, direction};
  }

  // Two staggered pairs shadow one another. Even immediately after a pass
  // the defender can attack the blade without crossing the whole rink.
  function lines(x, offset) {
    return {1:[94,140], 31:[706,140],
      9:[x-34,107+offset], 8:[x+34,83+offset],
      4:[x-34,185+offset], 5:[x+34,209+offset]};
  }
  function faceoff() {
    return frame('faceoff',{...lines(400,0),9:[366,140],8:[434,140],4:[366,225],5:[434,225]},loose(400,140),0);
  }
  function open(period, prior={home:0,away:0}, seed=1) {
    if (!Number.isInteger(period) || period < 1 || period > 3 ||
        ![prior?.home,prior?.away].every(n => Number.isSafeInteger(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER-limit) ||
        !Number.isSafeInteger(seed)) throw new RangeError('Invalid hockey checkpoint');
    return {period,done:0,score:{home:prior.home,away:prior.away},ice:faceoff(),build:0,recent:[],seed:seed>>>0,immune:false};
  }

  // When a wide receiver is caught, skate into the open lane together.
  // At pilot scale the blade is about 32 rink units ahead of the skater.
  function closeDown(ice) {
    const {players,puck:{owner}}=ice;
    if(!wings[owner])return frame('intercept',players,held(defender(owner)),-1);
    const [x,y]=players[owner];
    let best=Infinity,contact;
    for(const rival of [5,8]) {
      const [rx,ry]=players[rival];
      for(const lane of [y,140,152,128,164,116,90,200,74,240]) {
        for(const shift of [0,24,48,72,96,-24,-48]) {
          const left=x+shift;
          if(left<10||left>680)continue;
          const meet={...players,[owner]:[left,lane],[rival]:[left+64,lane]};
          // The centre can clear the lane by rotating towards the high boards.
          if(ice.triangle&&lane<=90){
            const [u,v]=players[9];meet[9]=[u,Math.max(147,v)];
          }else if(ice.triangle&&lane>=210){
            const [u,v]=players[4];meet[4]=[u,Math.min(167,v)];
          }else if(lane>=128 && lane<=164){
            for(const id of [9,8,4,5])if(id!==rival){
              const [u,v]=players[id];
              meet[id]=[u, v<=140?72:240];
            }
          }
          let cost=1.6*Math.hypot(shift,lane-y)+Math.hypot(rx-left-64,ry-lane);
          if(cost>=best)continue;
          // Nearest approach on a straight skating segment, not just the landing.
          for(const id of team.ids) {
            if(meet[id]===players[id])continue;
            const [a,b]=players[id],dx=meet[id][0]-a,dy=meet[id][1]-b;
            for(const other of team.ids) {
              if(other===id)continue;
              const [u,v]=players[other];
              const ex=dx-meet[other][0]+u,ey=dy-meet[other][1]+v;
              const t=Math.max(0,Math.min(1,((u-a)*ex+(v-b)*ey)/(ex*ex+ey*ey||1)));
              cost+=100*Math.max(0,58-Math.hypot(a+t*ex-u,b+t*ey-v));
            }
          }
          if(cost<best){best=cost;contact=frame('intercept',meet,held(rival),-1)}
        }
      }
    }
    return {...contact,challenged:owner};
  }

  function steal(state) {
    if (!state || state.done >= limit || state.immune || state.ice.possession !== 'home') return null;
    const pin=state.route==='duel'&&state.build<=2?duel.step(state.plan,state.build,false):null;
    const ice=pin?{...frame(pin.kind,pin.players,pin.puck,pin.direction),challenged:pin.challenged}:closeDown(state.ice);
    if(state.ice.rim?.k)ice.rim=state.ice.rim;
    const {skate,...rest}=state;
    const next={...rest,ice,build:0,finishRoute:null,route:null,back:null,plan:null,stolen:true};
    // Near the opposing goal, on the boards and behind the net the
    // current challenge already has its own recovery motion.
    const deep=state.ice.players[state.ice.puck.owner][0]>=510;
    if(!deep&&!ice.challenged&&!ice.rim&&!state.recent.includes('defend')&&state.done<=limit-2){
      const options=[null,...defensiveOptions(next)]; // null: immediate countercheck
      const plan=options[mix(state.seed,166)%options.length];
      if(plan){next.plan=plan;next.route='defend'}
    }
    return {next,frames:[ice],goal:null};
  }

  // Preview and execution use the same roll; reading a prompt consumes nothing.
  function play(state,exit=breakout(state)) {
    const {ice,done} = state;
    const id = ice.puck.owner;
    if(state.plan?.breakout){
      if(state.build===state.plan.breakout.length)return 'shoot';
      return routes[state.route][state.build];
    }
    if(exit)return 'carry';
    if(state.route==='cycle'&&state.back&&wings[id])return 'return';
    if(home(id)&&Object.hasOwn(cycleEnds,state.route)){
      // The chosen ending is already encoded by the route. Never replace
      // it with a new point/corner play after the extra skating step.
      if(state.build<routes[state.route].length)return routes[state.route][state.build];
      return ice.players[id][0]<566&&done+cycleEnds[state.route]<limit?'carry':'shoot';
    }
    if(state.finishRoute){
      if(state.build===routes[state.route].length)return state.finishRoute;
      return routes[state.route][state.build];
    }
    if(state.plan?.link)return state.build===state.plan.link.length?'shoot':routes[state.route][state.build];
    if(ice.fromFourteen)return routes[choose(state)][0];
    if(state.route==='pair')return done<limit-1?'threat':'pass';
    if(state.route==='releasePass')return 'pass';
    if(state.route==='boardEntry')return 'duel';
    if(state.route==='quick')return 'shoot';
    if(state.route==='triangle'||state.route==='corner')return state.route;
    if(state.route==='point')return state.build<4?'point':home(id)?'shoot':'threat';
    if(state.route==='press'||state.route==='duel')return state.route;
    if(state.route==='solo')return state.build<3?'solo':home(id)?'shoot':'threat';
    if (ice.kind === 'faceoff') return 'draw';
    if (ice.kind === 'shot') return 'save';
    if (id === null) return 'pickup';
    if (id===31&&ice.kind==='save')return 'forecheck';
    if (keeper(id)) return 'outlet';
    if (wings[id]) return 'return';
    if(state.route==='wrap')return state.build<4?'wrap':home(id)?'shoot':'threat';
    if(ice.kind==='draw' && !state.recent.includes('wrap') && done+(home(id)?6:7)<=limit && mix(state.seed,53)%3===0)return 'wrap';
    if(ice.rim?.k)return 'escape';
    if(ice.kind==='draw'&&!state.recent.includes('triangle')&&done+(home(id)?4:5)<=limit&&
       mix(state.seed,0x149)%4===0&&triangle.open(team.expand(ice),state.seed))return 'triangle';
    if(ice.possession==='away' && ice.kind==='carry' && state.build>0 && !state.stolen && done<=limit-3 && !state.recent.includes('pair') &&
      mix(state.seed,0x298)%2===0 && pair.open(team.expand(ice)))return 'pair';
    if(ice.possession==='away' && !state.stolen && ['draw','pass','carry'].includes(ice.kind) &&
       done<=limit-4 && !state.recent.includes('press') && mix(state.seed,0x472)%4===0 &&
       ice.players[id][0]>=280 && press.open(team.expand(ice)))return 'press';
    const x = ice.players[id][0];
    // Even when recovering in the slot, create space before the shot.
    // A loose rebound is an opportunity for a direct follow-up.
    const close = home(id) ? x >= 566 : x <= 234;
    const room=limit-done;
    if(home(id)&&state.route==='flank')return state.build===1?'pass':'shoot';
    // A recovery in scoring position is an opportunity, not a new setup.
    if(home(id)&&['intercept','pickup'].includes(ice.kind)&&x>=510&&x<655)return 'shoot';
    if (close) {
      if(!(home(id)&&ice.kind==='pass')&&!state.stolen&&(home(id)||state.route==='flank'||state.route==='cross'||ice.kind==='intercept')&&!state.recent.includes('point')&&room>=(home(id)?5:6)&&
         (ice.kind==='intercept'||(state.route&&state.build>=2&&mix(state.seed,0xf3)%5===0))&&point.open(team.expand(ice)))return 'point';
      // A puck recovered high in the slot can also go back to support.
      if(state.build===0 && ice.kind==='intercept' && !ice.players[7] && !state.stolen && room>=3 && !state.recent.includes('wall'))return 'support';
      if (state.build < 2 && ice.kind !== 'pickup' && !home(id)) return 'pass';
      if((ice.kind==='carry'||ice.kind==='pass') && ['rush','flank','cross'].includes(state.route) && !state.recent.includes('solo') &&
         done+(home(id)?4:5)<=limit && mix(state.seed,0x694)%4===0 && solo.open(team.expand(ice)))return 'solo';
      if(ice.kind==='carry'&&state.build>=2&&!state.recent.includes('corner')&&room>=(home(id)?3:4)&&
         mix(state.seed,0x519)%3===0&&corner.open(team.expand(ice)))return 'corner';
      if (home(id)) return 'shoot';
      return done < limit-1 ? 'threat' : 'pass';
    }
    const steps=routes[choose(state)];
    const next=steps[state.build]||'carry';
    // A return is only legal from a wing (handled above). Old snapshots
    // may still point at that step after the centre already received it.
    if(next==='return')return 'carry';
    return next;
  }
  // Project the remaining skating steps once, before the next answer.
  // The stored ending is authoritative even after restoring a checkpoint.
  function ending(s){
    const {route}=s;
    if(s.plan?.link)return 'shoot';
    let {ice,seed,done,back}=s;
    for(const action of routes[route].slice(s.build)){
      seed=roll(seed);done++;
      const id=ice.puck.owner;
      const owner=action==='return'?back:action==='pass'?partner[id]:id;
      ice=frame(action==='return'?'pass':action,advanceLine(ice,seed,1,route),held(owner),1);
    }
    const end=play({...s,ice,seed,done,build:routes[route].length});
    return ['point','corner','solo'].includes(end)?end:'shoot';
  }
  // Close-range leftward releases need a turned blade. The contact is
  // on the shooting lane, goal-side of the live grip, not behind the wrist.
  function blockLane(ice){
    const {players,puck:{owner},kind}=ice;
    const [x,y]=players[owner];
    // A second chance at the same crease uses the same shooting lane.
    // The saved pickup keeps the original support line for the next play.
    const retry=kind==='pickup'&&x===202&&y===140&&players[marker[owner]][0]===270;
    if(kind==='deke'||retry)return owner===8
      ? {feet:[144.50,118.46],tip:[142,140],angle:70}
      : {feet:[125.03,194.36],tip:[140,148],angle:-80};
    // The two one-touch corner formations can persist through a rebound.
    if(kind==='pickup'&&x===191){
      if(owner===8&&y===112)return {feet:[138.24,96.67],tip:[139,119],angle:65};
      if(owner===5&&y===168)return {feet:[125.03,210.79],tip:[140,165],angle:-80,cover:[82,250]};
    }
    return null;
  }
  // Once the shot has passed the defender, rejoin the original support
  // line. Later advances and the loose puck use that line, not the brace.
  function afterRelease(ice){
    const id=marker[ice.puck.owner],players=ice.players;
    if(ice.kind!=='deke'||players[id][0]!==135)return players;
    return {...players,[id]:[270,players[id][1]<140?68:236]};
  }
  function challenge(ice,seed) {
    if(ice.kind==='intercept')return true;
    // Sometimes the forecheck arrives at the same time as the pickup.
    // Only a near-board pickup allows this shortcut, never two in a row.
    return ice.kind==='pickup' && ice.players[ice.puck.owner][1]>150 && (mix(seed,0x147)&1);
  }
  function slap(s){
    const {ice}=s,x=ice.players[ice.puck.owner]?.[0];
    return !!s.route && s.route!=='wrap' && ['carry','pass'].includes(ice.kind) && (x===566||x===234) &&
      !s.recent.includes('pair') && mix(s.seed,0x421)%3===0;
  }
  function defensiveOptions(s){
    const ice=team.expand(s.ice);
    return [...defence.options(ice),...stops.options(ice)].filter(p=>p.frames.length<=limit-s.done);
  }
  // Losing the loose puck after a home pin starts a new possession.
  // Commit at pickup, not when the next card is previewed or answered.
  function boardTurn(s){
    s.ice.turnover=true;
    const choices=s.recent.includes('defend')?[]:
      defensiveOptions(s).map(plan=>({route:'defend',plan}));
    const ice=s.ice;
    if(s.done+4<=limit&&!s.recent.includes('press')&&ice.players[ice.puck.owner][0]>=280){
      const plan=press.open(ice);
      if(plan)choices.push({route:'press',plan});
    }
    if(choices.length)Object.assign(s,choices[mix(s.seed,13)%choices.length]);
  }
  // A timed loss commits the choice at contact, before the card is finished.
  function defend(s){
    if(s.route==='defend')return s.plan;
    if(s.route||s.stolen||s.recent.includes('defend')||s.ice.possession!=='away'||s.done>limit-2)return null;
    if(!s.ice.turnover){
      if(s.ice.kind!=='draw'||s.done===1||['wrap','triangle','press'].includes(play(s)))return null;
    }
    const choices=defensiveOptions(s);
    return choices.length?choices[mix(s.seed,153)%choices.length]:null;
  }
  function task(state) {
    if (state.done >= limit) return 'Сирена';
    const defending=defend(state);
    if(defending)return defending.frames[state.route==='defend'?state.build:0].hint;
    const action = play(state);
    if(action==='forecheck')return episodes[10].steps[1].task;
    if(action==='corner'||action==='triangle'){
      const hint=combination(action,state).move.hint;
      return action==='triangle'?'Треугольник · '+hint:hint;
    }
    if(action==='duel')return duel.task(state.route==='duel'?state.build:0);
    if(action==='point')return point.step(state.plan||point.open(team.expand(state.ice)),state.route==='point'?state.build:0).hint;
    if(action==='support'&&state.ice.kind==='intercept'&&state.ice.possession==='home')return 'Откати шайбу партнёру';
    if(action==='press')return press.task(state.route==='press'?state.build:0);
    if(action==='solo')return solo.step(state.plan||solo.open(team.expand(state.ice)),state.route==='solo'?state.build:0).hint;
    if(action==='shoot'&&finishStep(state).frames[0].kind==='block')return finishStep(state).task;
    if(action==='shoot'&&slap(state))return 'Щелчок от синей';
    if(action==='threat'&&slap(state))return 'Блокируй щелчок от синей';
    if(action==='pair')return 'Два в одного · перекрой пас';
    if(action==='wrap')return wrap.prompt(state.ice.direction,state.route==='wrap'?state.build+1:0);
    if(action==='escape'&&!state.stolen)return state.ice.possession==='home'?'Выведи шайбу из-за ворот':'Не дай выйти из-за ворот';
    if (state.ice.possession === 'away') {
      if (state.stolen) return 'Верни шайбу';
      if (challenge(state.ice,state.seed)) return 'Выбей шайбу к борту';
      if (action === 'threat') return 'Заблокируй бросок';
      return ['pass','outlet','return','support'].includes(action) ? 'Перехвати пас' : 'Отбери шайбу';
    }
    if(state.ice.kind==='loose')return 'Подбери у борта';
    if(state.ice.kind==='rebound'&&state.ice.direction<0)return episodes[9].steps[1].task;
    if(action==='pass'){
      const target=landmark(state,action,roll(state.seed),ordinaryRoute(state,action),1).puck.owner;
      return 'Пас №'+target+' в атаку';
    }
    if(action==='support')return {switch:'Переведи на другой борт',wall:'Сыграй в стенку',outlet:'Пас на поддержку'}[choose(state)];
    if(action==='return')return state.route==='wall'?'Верни шайбу партнёру':'Верни в центр';
    if(action==='shoot' && state.ice.kind==='pickup')return 'Добивай шайбу';
    return {draw:'Выиграй вбрасывание',save:'Отрази бросок',pickup:'Подбери шайбу',
      outlet:'Начни атаку',shoot:'Бросай по воротам',pass:'Отдай пас',
      carry:state.ice.zone === 'own' ? 'Выйди из зоны' : 'Прорвись к воротам'}[action];
  }

  // One set of landmarks, used both to check that a whole source fits
  // and to put the real players on the ice. No answers or outcomes here.
  function landmark(state,action,seed,route,dir){
    const {ice,back,build}=state,id=ice.puck.owner;
    const saved=state.skate?.frames[build]?.puck.owner;
    if(action==='support')return supportPass(state,seed,route,dir);
    // A two-pass exchange can bypass the marked partner. Keep the same
    // advancing line and final owner; both passing lanes must be open.
    if(action==='pass'&&route==='cycle'&&!build&&state.done<=limit-(dir===1?3:4)){
      const centre=frame('pass',advanceLine(ice,seed,dir,route),held(partner[id]),dir);
      const {players}=team.expand(centre);
      const end=team.expand(frame('pass',advanceLine(centre,roll(seed),dir,route),held(id),dir));
      const choices=(dir===1?[7,3,2]:[14,12,6]).filter(n=>visibleBlade(players,n)&&space(players,n)>space(players,partner[id]));
      choices.sort((a,b)=>space(players,b)-space(players,a));
      for(const n of choices){
        if(saved&&saved!==n)continue;
        const move=frame('pass',players,held(n),dir);
        if(defence.clear(team.expand(ice),move)&&defence.clear(move,end))return move;
      }
      return centre;
    }
    const owner=action==='return'?back||wings[id]:action==='pass'?partner[id]:id;
    return frame(action==='return'?'pass':action,advanceLine(ice,seed,dir,route),held(owner),dir);
  }
  function ordinaryRoute(s,action){
    return action==='support'&&s.ice.kind==='intercept'?'wall':s.route||choose(s);
  }
  function select(s){
    const {ice,done}=s,id=ice.puck.owner;
    if(s.route||s.stolen||s.build||done>=limit-1||ice.rim||ice.fromFourteen||
       !partner[id]||defend(s)||breakout(s))return;
    const dir=home(id)?1:-1,first=play(s);
    if(!['carry','pass','support'].includes(first))return;
    const route=ordinaryRoute(s,first);
    if(!['rush','flank','cross','wall','switch','quick','outlet','cycle','reboundPlay','keeperPlay'].includes(route))return;
    const recent=[route,...s.recent].slice(0,2),beats=[];
    let at=s,action=first;
    while(['pass','carry','support','return'].includes(action)){
      if(beats.length===4||at.done>=limit-1)return;
      const seed=roll(at.seed),owner=at.ice.puck.owner;
      const move=landmark(at,action,seed,route,dir);
      beats.push(team.expand(move));
      const back=action==='support'?(route==='wall'?owner:partner[owner]):
        route==='cycle'&&wings[move.puck.owner]?owner:null;
      at={...at,ice:move,seed,done:at.done+1,route,recent,back,build:beats.length};
      if(dir===1&&beats.length===1&&['rush','cross','wall','switch'].includes(route))at.finishRoute=ending(at);
      action=play(at);
    }
    if(action!==(dir===1?'shoot':'threat')||at.done+(dir===1?cycleEnds[route]||1:2)>limit)return;
    const plan=skating.open(team.expand(ice),beats,route,s.seed);
    if(plan)s.skate={...plan,entry:done};
  }
  function complete(state, answer) {
    if (!state || !answer || answer.period !== state.period || answer.index !== state.done ||
        state.done >= limit || typeof answer.wrong !== 'boolean' || typeof answer.hint !== 'boolean') return null;
    const {ice,period} = state;
    const done = state.done+1, last = done === limit;
    // A wrong attempt and a successfully corrected keyboard answer differ.
    // Never replay a past mistake as a steal when the word finally succeeds.
    const clean = (!answer.wrong && !answer.hint) ||
      (answer.corrected===true && (ice.possession==='home'||state.stolen===true));
    const seed = roll(state.seed), score = {...state.score};
    const id = ice.puck.owner, players = ice.players;
    const frames = [];
    let goal = null, immune = false, build = 0;
    function push(kind,puck,direction,positions=players) {
      frames.push(frame(kind,positions,puck,direction));
    }

    // Only a shot already on its way can reach the goal line. Our shot
    // resolves immediately; theirs waits at x=146 for a goalkeeper card.
    function finish(right) {
      const dir = right ? 1 : -1, line = right ? 730 : 70, goalie = right ? 31 : 1;
      const shot=right?frames[0]:ice;
      const flank=shot.oneTouch?shot.slide:(seed & 0x10000 ? 1 : -1);
      // A completed attack has an authored ending. Keep the live roster and
      // stick contact; never draw a second outcome on top of that ending.
      const ending=right?finishStep(state):null;
      const result=ending?.frames[0].kind;
      const chance = right ? null : (seed >>> 8) % 100;
      if (right ? result==='goal' : !clean && chance < 55) {
        goal = right ? 'home' : 'away';
        score[goal]++;
        push('goal',loose(line+dir*24,140+flank*30),dir);
        if (!last) frames.push(faceoff());
        return;
      }
      if (!right && chance >= 90) {
        const post = chance < 95;
        push(post ? 'post' : 'miss',loose(post ? line : line+dir*28,140+flank*(post ? 48 : 76)),dir);
      } else {
        const catchPuck = right ? result==='save' : chance < 75;
        const reach = {...players,[goalie]:[line-dir*24,151+flank*17]};
        if (catchPuck) {
          immune = !right; // The puck is protected in the mitt until the outlet.
          push('save',held(goalie),-dir,reach);
          return;
        }
        push('save',loose(line-dir*39,140+flank*16),-dir,reach);
      }
      push('rebound',right?{...ending.frames.at(-1).puck}:loose(line-dir*124,140+flank*66),-dir);
    }

    const defending=clean&&defend(state);
    // Losing a defensive step ends only this plan. Continue from the live
    // puck and current formation, without using its step as an attack index.
    if(!clean&&state.route==='defend')state={...state,route:null,plan:null,build:0};
    const exit=!defending&&breakout(state);
    const action = defending?'defend':play(state,exit);
    let route=null, plan=null, back=null, recent=state.recent||[];
    // After a timed steal the former passing route no longer exists. A
    // recovered winger can return the puck, not start a route mid-sequence.
    const recoveredWing=action==='return'&&!state.route;
    if (!recoveredWing && ['support','return','pass','carry'].includes(action) && home(id)===clean) {
      route=exit?exit.route:ordinaryRoute(state,action);
      if(!state.route)recent=[route,...recent].slice(0,2);
    }
    if(action==='defend'){
      const index=state.route==='defend'?state.build:0;
      if(!index)recent=['defend',...recent].slice(0,2);
      const {attempt,...move}=defending.frames[index];
      if(attempt)frames.push({...attempt});
      if(defending.episode===14&&index===2)move.fromFourteen=true;
      frames.push(move);
      immune=move.possession==='home';
      if(index+1<defending.frames.length){route='defend';plan=defending;build=index+1}
    } else if (action === 'draw') {
      push('draw',held(clean ? 9 : 8),clean ? 1 : -1);
    } else if(action==='press'||action==='duel'){
      const script=action==='press'?press:duel;
      const index=state.route===action?state.build:0;
      const pursuit=state.plan||script.open(team.expand(ice));
      const move=script.step(pursuit,index,clean);
      push(move.kind,move.puck,move.direction,move.players);
      if(move.challenged)frames[0].challenged=move.challenged;
      if(index===0)recent=[action,...recent].slice(0,2);
      if(clean&&index<3){route=action;build=index+1;plan=pursuit}
      immune=clean&&index===3;
    } else if(action==='pair'){
      frames.push(pair.step(pair.open(team.expand(ice)),0,clean));
      recent=['pair',...recent].slice(0,2);
      route='pair';build=2;
    } else if (action === 'save') {
      finish(false);
    } else if (action === 'pickup') {
      immune = clean;
      const upper = ice.puck.y < 140;
      push('pickup',held(clean ? (upper ? 9 : 4) : (upper ? 8 : 5)),clean ? 1 : -1);
    } else if(action==='forecheck'){
      // The keeper's outlet is the last beat of drill 11. It is not a
      // second shot or an automatic turnover back into the slot.
      const pass=episodes[10].steps[1].frames[0];
      push(pass.kind,{...pass.puck},-1,{...players,5:pass.players[5],4:pass.players[4],9:pass.players[9]});
    } else if (action === 'outlet') {
      immune = clean && !home(id);
      const upper = seed & 0x10000;
      push(clean === home(id) ? 'outlet' : 'intercept',held(clean ? (upper ? 9 : 4) : (upper ? 8 : 5)),clean ? 1 : -1);
    } else if (home(id) !== clean) {
      // A second challenge dislodges the puck. Nobody owns it until the
      // next answer; a timed steal still has its dedicated recovery turn.
      const inSlot=state.stolen&&players[marker[id]]?.[0]>=510;
      const cuts=state.stolen&&clean?reclaim.options(team.expand(ice)).filter(f=>{
        if(inSlot)return f.episode===12&&f.players[f.puck.owner][0]>=510;
        return f.episode!==14||(!last&&f.zone!=='rival');
      }):[];
      if(cuts.length){
        const cut=cuts[mix(state.seed,0x157)%cuts.length];
        frames.push(cut);immune=true;
        if(cut.episode===14){route='releasePass';recent=['releasePass',...recent].slice(0,2)}
      }else if(ice.rim?.k){
        immune=clean;
        push('intercept',held(marker[id]),clean?1:-1);
        frames[0].rim=ice.rim;
      } else if (state.stolen && ice.challenged) {
        immune=true;
        push('intercept',held(ice.challenged),1);
      } else if (challenge(ice,state.seed) && !state.stolen) {
        const r=mix(seed,0x61be), dir=clean?1:-1;
        const shift=(r&1?1:-1)*(48+(r>>>8)%45);
        const center=Math.min(560,Math.max(240,players[9][0]+34+shift));
        const low=players[id][1]<140;
        push('loose',loose(center+dir*12,low?246:62),dir,lines(center,(r>>>16)%19-9));
      } else if (action === 'threat' && !state.stolen) {
        const recovery=afterRelease(ice);
        const [x,y] = recovery[marker[id]];
        const lane=blockLane(ice);
        if(lane){
          const impact={...players,[marker[id]]:lane.feet};
          if(lane.cover)impact[3]=lane.cover;
          push('block',loose(...lane.tip),-1,impact);
          frames[0].blockAngle=lane.angle;
        }else push('block',loose(x+30,y+3),-1);
        // Motion cues only on the transient impact, never on the saved rebound.
        frames[0].blocker=marker[id];
        if(slap(state))frames[0].slap=true;
        push('rebound',loose(x+68,y<140?160:120),1,recovery);
      } else {
        immune = clean;
        const dir=clean?1:-1;
        const chase=ice.kind==='pickup' && !state.stolen;
        const center=Math.max(200,Math.min(600,players[9][0]+34+dir*48));
        push('intercept',held(defender(id)),dir,chase?lines(center,0):players);
      }
    } else if(action==='triangle'||action==='corner'){
      const part=combination(action,state);
      frames.push({...part.move});
      if(part.move.kind==='shot'){
        if(home(id))finish(true);
      }else{
        plan=part.plan;route=action;build=state.route===action?state.build+1:1;
        if(build===1)recent=[action,...recent].slice(0,2);
      }
    } else if(action==='solo'||action==='point'){
      const script=action==='solo'?solo:point;
      const index=state.route===action?state.build:0;
      plan=state.plan||script.open(team.expand(ice));
      frames.push({...script.step(plan,index)});
      route=action;build=index+1;
      if(index===0)recent=[action,...recent].slice(0,2);
    } else if(action==='wrap'||action==='escape'){
      const escaping=action==='escape';
      const dir=escaping?ice.rim.dir:ice.direction;
      const k=escaping?(ice.rim.k===2?3:ice.rim.k===1?0:4):state.route==='wrap'?state.build+1:0;
      const move=wrap.step(team.expand(ice),k,dir);
      if(!escaping){
        route='wrap';build=k;
        if(k===0)recent=['wrap',...recent].slice(0,2);
      }
      push(escaping?'carry':move.kind,held(escaping?id:move.owner),clean?1:-1,move.players);
      if(k<4 && (!escaping||k===3))frames[0].rim={dir,k};
    } else if (exit||(state.plan?.breakout&&action!=='shoot')) {
      plan=state.plan||{breakout:exit.frames};
      frames.push({...plan.breakout[state.build]});
      build=state.build+1;
      if(action==='support')back=9;
    } else if (state.route==='releasePass') {
      const players={...ice.players,9:[460,91],4:[400,160],8:[540,122],12:[580,70],6:[660,72],5:[405,245],14:[560,245]};
      const move=frame('pass',players,held(9),1);
      if(defence.clear(ice,move)&&(link(move,'wall')||link(move,'switch'))){
        frames.push({...move,fromFourteen:true});
      }else push('pass',held(9),1,advanceLine(ice,seed,1,route));
      route=null;build=0;
    } else if ((state.plan?.link&&state.build<state.plan.link.length)||(ice.fromFourteen&&action!=='shoot')) {
      plan=state.plan||{link:link(ice,route)};
      // Preview adds slide to the outgoing frame, not the saved plan.
      frames.push({...plan.link[state.build]});
      build=state.build+1;
      if(action==='support')back=route==='wall'?id:partner[id];
    } else if (action === 'support') {
      build = state.build+1;
      back = route==='wall'?id:partner[id];
      frames.push(landmark(state,action,seed,route,clean?1:-1));
    } else if (action === 'shoot') {
      push('shot',loose(654,140+(id === 9 ? -15 : 15)),1);
      finish(true);
    } else if (action === 'threat') {
      push('shot',loose(146,140+(id === 8 ? -15 : 15)),-1,afterRelease(ice));
    } else {
      build = recoveredWing?0:state.build+1;
      frames.push(landmark(state,action,seed,route,clean?1:-1));
      if(route==='cycle'&&wings[frames[0].puck.owner])back=id;
    }
    const lostAttack=ice.possession==='home'&&!['draw','intercept','pickup'].includes(ice.kind);
    if(frames[0].possession==='away'&&(action==='forecheck'||ice.kind==='rebound'||lostAttack)){
      frames[0].turnover=true;
    }
    if(frames[0].kind==='pass')frames[0].slide=slide.pass(ice,frames[0]);
    if(frames[0].kind==='shot'&&ice.kind==='pass')frames[0].slide=ice.slide||0;
    if(frames[0].kind==='shot'&&!frames[0].oneTouch&&slap(state))frames[0].slap=true;
    if (last) {
      route=null;plan=null;back=null;build=0;
      const end = frames.at(-1);
      push('whistle',end.puck,0,end.players);
    }
    const next={period,done,score,ice:frames.at(-1),seed,build,route,plan,back,recent,immune:immune && !last};
    if(!last&&action==='duel'&&ice.kind==='loose'&&next.ice.kind==='pickup'&&next.ice.possession==='away')boardTurn(next);
    if(next.ice.possession==='home'&&['rush','cross','wall','switch'].includes(route)){
      if(state.finishRoute)next.finishRoute=state.finishRoute;
      else if(build===1)next.finishRoute=ending(next);
    }
    // Motion metadata only. Every landmark (including the six-shirt
    // representation before expansion) stays exactly as played.
    if(frames[0].kind==='chase'){
      const motion=skating.chase(team.expand(ice),team.expand(frames[0]));
      if(motion)frames[0].skating=motion;
    }
    if(state.skate&&route===state.skate.route&&state.skate.entry+state.build===state.done){
      const part=state.skate.frames[state.build];
      if(skating.matches(part,team.expand(ice),team.expand(frames[0]))){
        frames[0].skating=part.skating;
        next.skate=state.skate;
      }
    }
    if(!last&&!route)select(next);
    return {next,frames,goal};
  }
  function validRoute(s){
    if(s.skate){
      if(!skating.valid(s)||!Array.isArray(s.recent))return false;
      // Several routes share tickets. A saved ticket cannot rename a
      // keeper exit to a goal, even before the first pass has been made.
      if(!s.build&&s.skate.route!==ordinaryRoute(s,play(s)))return false;
    }
    const known=r=>r==='defend'||r==='triangle'||r==='corner'||r==='point'||r==='duel'||r==='solo'||r==='press'||r==='pair'||r==='wrap'||Object.prototype.hasOwnProperty.call(routes,r);
    if(s.route==='cycle'&&team.isSupport(s.ice?.puck?.owner)){
      const id=s.ice.puck.owner;
      if(s.build!==1||s.ice.kind!=='pass'||!s.back||s.done+(home(id)?2:3)>limit||
         (s.skate&&s.skate.frames[1]?.puck.owner!==s.back))return false;
    }
    if(s.finishRoute){
      const cost={shoot:1,point:5,solo:4,corner:3}[s.finishRoute];
      if(s.build===1&&['wall','switch'].includes(s.route)&&
         (!wings[s.ice.puck.owner]||![4,9].includes(s.back)||s.ice.kind!=='pass'))return false;
      if(!Number.isInteger(cost)||!['rush','cross','wall','switch'].includes(s.route)||s.build<1||
         s.build>routes[s.route].length||s.done+routes[s.route].length-s.build+cost>limit)return false;
    }
    const boardStart=s.build===0&&!s.stolen&&s.ice?.turnover===true&&s.ice.kind==='pickup'&&
      s.ice.possession==='away'&&[5,8].includes(s.ice.puck?.owner)&&s.recent?.[0]==='duel';
    if(s.route==='defend'){
      const p=s.plan;
      if(![12,14,20,21].includes(p?.episode)||!Array.isArray(p.frames)||p.frames.length!==episodes[p.episode-1].steps.length||
         !Number.isInteger(s.build)||s.build<0||(s.build===0&&!boardStart&&!(s.stolen===true&&s.ice.kind==='intercept'&&s.ice.possession==='away'))||s.build>=p.frames.length||s.done+p.frames.length-s.build>limit)return false;
      const valid=f=>f?.puck&&team.ids.every(id=>f.players?.[id]?.length===2&&f.players[id].every(Number.isFinite));
      if(!p.frames.every((f,i)=>valid(f)&&f.kind===episodes[p.episode-1].steps[i].frames[0].kind&&
          team.ids.includes(f.puck.owner)&&(f.kind!=='save'||(valid(f.attempt)&&f.attempt.kind==='shot'))))return false;
    }else if(['triangle','corner','point','solo','press','duel'].includes(s.route)){
      if(s.route==='corner'&&s.build>2)return false;
      if(s.route==='triangle'&&s.plan?.shot?.kind!=='shot')return false;
      const count=s.route==='point'?4:3;
      const startPress=boardStart&&s.route==='press'&&s.done+4<=limit&&
        s.plan?.away===s.ice.puck.owner&&s.plan.home===marker[s.plan.away]&&
        s.plan.loose?.owner===null&&Number.isFinite(s.plan.loose.x)&&Number.isFinite(s.plan.loose.y);
      if(!s.plan||(s.build<1&&!startPress)||s.build>count)return false;
      const phases=s.route==='duel'?[s.plan.shield,s.plan.pin,s.plan.pickup]:s.route==='press'?[s.plan.chase,s.plan.close,s.plan.pickup]:s.plan.frames?.map(f=>f.players);
      if(phases?.length!==count||!phases.every(p=>team.ids.every(id=>p?.[id]?.length===2&&p[id].every(Number.isFinite))))return false;
    }else if(s.plan?.breakout){
      if(!Object.hasOwn(breakoutOwners,s.route))return false;
      const ids=breakoutOwners[s.route],frames=s.plan.breakout;
      const remaining=ids.length-s.build+Number(s.route!=='exitZone');
      if(s.build<1||remaining<1||s.done+remaining>limit||(s.route==='exitZone'&&s.done+remaining!==limit)||
         s.ice.puck.owner!==ids[s.build-1]||
         !Array.isArray(frames)||frames.length!==ids.length||!frames.every((f,i)=>
           f?.puck?.owner===ids[i]&&f.kind===(i?'pass':'carry')&&
           team.ids.every(id=>Array.isArray(f.players?.[id])&&f.players[id].length===2&&f.players[id].every(Number.isFinite))))return false;
    }else if(s.plan?.link){
      if(!Object.hasOwn(linkOwners,s.route))return false;
      const ids=linkOwners[s.route];
      if(s.build<1||s.build>ids.length||s.done+ids.length+1-s.build>limit)return false;
      if(!Array.isArray(s.plan.link)||s.plan.link.length!==ids.length||s.ice.puck.owner!==ids[s.build-1]||
         !s.plan.link.every((f,i)=>f?.puck?.owner===ids[i]&&f.kind===(ids[i]===ids[i-1]?'carry':'pass')&&
           team.ids.every(id=>Array.isArray(f.players?.[id])&&f.players[id].length===2&&f.players[id].every(Number.isFinite))))return false;
    }else if(s.plan)return false;
    const rim=s.ice?.rim;
    if(rim&&(![1,-1].includes(rim.dir)||![0,1,2,3].includes(rim.k)))return false;
    if(s.route==='wrap' && (s.build>4 || (s.build<4 && rim?.k!==s.build)))return false;
    return Number.isInteger(s.build)&&s.build>=0&&s.build<=20&&(!s.route||known(s.route))&&
      Array.isArray(s.recent)&&s.recent.length<=2&&s.recent.every(known)&&
      (!s.back||[4,5,8,9].includes(s.back)&&home(s.back)===home(s.ice.puck.owner));
  }
  return {open,complete,steal,task,validRoute};
}
if (typeof module !== 'undefined') module.exports = {hokFlow};
