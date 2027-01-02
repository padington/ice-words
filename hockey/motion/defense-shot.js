// Shot studies: docs/defense-shots/0.md … 12.md, in the order of Defense.open.
// Seconds on the slowed breakout clock, aim at x=730, peak height, cut in y,
// keeper's first read and the shooter's loading gesture.
window.DefenseShot=(()=>{
  const shots={
    'cross-pass':  [.16,.14,115,13,-12,161,'toe'],
    glove:         [.24,.15,108, 1,  5,151,'look'],
    'poke-check':  [.30,.17,171, 2, -6,134,'look'],
    chase:         [.37,.18,168, 0,-17,129,'drag'],
    block:         [.45,.16,110,10,  4,154,'look'],
    butterfly:     [.32,.13,139, 0, 20,136,'step'],
    'board-battle':[.32,.19,165, 3,  8,117,'step'],
    cut:           [.41,.16,172, 1, -9,130,'return'],
    slide:         [.36,.18,109, 2, 14,153,'drag'],
    'defense-demo':[.32,.21,164, 1, 10,120,'cross'],
    blocker:       [.29,.17,110, 5,  9,150,'return'],
    save:          [.33,.18,114, 1, -5,167,'toe'],
    challenge:     [.27,.19,169, 2,  4,121,'lunge']
  };
  const smooth=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
  function create(key,skating,end){
    const [wind,flight,aim,lift,cut,read,move]=shots[key];
    const release=end+wind,hit=release+flight;
    const start=skating.positions(end),before=skating.positions(end-.08);
    const side=Math.sign(start[0][1]-140);
    const fake=move==='look'||move==='return';
    const pull=move==='drag'?15:move==='toe'?11:move==='return'?10:6;
    function frame(time){
      const t=time-end,u=t/wind,age=time-release;
      const load=smooth(u/.72)*(1-smooth((u-.72)/.28));
      const follow=smooth(age/.16)*(1-.65*smooth((age-.18)/.32));
      const bend=smooth(u/.76)*(1-smooth(age/.32));
      const react=smooth((age-.05)/.26),drop=smooth((age+(key==='butterfly'?-.06:.06))/.25);
      const pos=start.map(([x,y],i)=>{
        if(i===5)return [x+10*bend+11*react,y+(read-y)*smooth(u)+(aim-read)*.54*react];
        // Carry each player's own entry velocity onto a braking edge.
        const coast=(1-Math.exp(-t*3))/3/.08;
        if(i!==0)return [x+(x-before[i][0])*coast,y+(y-before[i][1])*coast];
        const arc=smooth(u),out=smooth(age/.5);
        return [x+(662-x)*(1-Math.exp(-(x-before[i][0])*t/.08/(662-x))),
          y+(y-before[i][1])*coast*(1-arc)+cut*arc+side*14*out];
      });
      function pose(i,q){
        if(i!==0){q.core+=` rotate(${(i===1?-7:4)*follow}deg)`;return}
        const push=move==='lunge'?19:move==='step'?16:10;
        q.body+=` translateY(${5*bend}px)`;
        q.core+=` rotate(${(fake?-12:7)*load+10*follow}deg)`;
        q.head+=` rotate(${(fake?18:6)*side*load-6*follow}deg)`;
        q.foot+=` translate(${-push*bend}px,${-6*bend-7*follow}px) rotate(${-21*bend}deg)`;
        q.lead+=` translate(${(move==='cross'?-19:5)*bend}px,${-5*bend}px)`;
        q.stick+=` translate(${-pull*load+4*follow}px,${-5*bend}px) rotate(${side*load*(move==='return'?15:6)-follow*(lift>4?29:16)}deg)`;
      }
      function keeper(parts){
        parts.body.style.transform=`translateY(${drop*9}px) rotate(${side*react*10}deg)`;
        parts.mitt.style.transform=`rotate(${-48*react}deg)`;
        for(const [name,k] of [['left-pad',1],['right-pad',-1]]){
          if(parts[name])parts[name].style.transform=`rotate(${k*drop*54}deg)`;
        }
      }
      return {pos,pose,keeper};
    }
    function puck(time,tip){
      if(time<=release)return PuckEngine.anchor(tip);
      // Keep the shot straight through the line, then let the mesh arrest it.
      const depth=16,dx=730-tip[0],f=dx/(dx+depth);
      const y=Math.max(101,Math.min(179,aim+(aim-tip[1])*depth/dx));
      const u=(time-release)/flight;
      const disc=PuckEngine.sample(tip,[746,y],u*f,'shot',lift);
      if(u<1)disc.y=tip[1]+(aim-tip[1])*u;
      else {
        disc.y=aim+(y-aim)*Math.min(1,(u-1)*dx/depth);
        disc.phase='goal';
      }
      return disc;
    }
    return {frame,puck,release,hit,end:hit+.41};
  }
  return {create};
})();
