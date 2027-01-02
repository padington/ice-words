// Routes and poses use the play's clock, before stick and puck sampling.
// Stable roles: #9, #4, opposing #8 and #5, home keeper, visiting keeper.
const DefenseSkating=(()=>{
'use strict';
const plays={};
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=(t,a,b)=>{const v=clamp((t-a)/(b-a));return v*v*(3-2*v)};
const bell=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d));
const curves={bell,smooth,clamp};

// На встречном ходу
(() => {
  // Seconds, rink x/y and velocity at each mark. Keep rolling through the catch.
  const routes = [
    [[0,567,135,-57,2],[2.5,425,161,-54,17],[3.1,395,172,-38,25],
     [3.55,386,191,0,48],[4.6,463,229,96,4],[6,578,208,76,-23],[7,653,176,68,-38]],
    [[0,224,161,-41,3],[1.85,165,158,0,-9],[2.5,191,151,62,-4],
     [3.1,233.33,152,72,3],[3.65,272,153,77,-3],[4.5,353,130,82,-36],
     [5,389,117,61,-14],[5.7,423,114,48,4],[7,518,133,82,15]],
    [[0,523,88,-83,-13],[2.5,324,80,-25,2],[3.1,321,80,0,-2],
     [4,326,67,14,-10],[5,354,62,45,2],[7,491,70,79,8]],
    // Keep the receiver's helmet below and behind the interception point.
    [[0,452,230,-68,3],[2.5,267,238,-55,6],[3.1,246,242,-9,5],
     [3.7,248,245,18,2],[4.65,308,238,83,-12],[7,485,211,56,-16]]
  ];
  plays['cross-pass'] = {
    positions(t,p,{clamp,smooth}) {
      routes.forEach((keys,i) => {
        let j=1;
        while(j<keys.length-1 && t>keys[j][0]) j++;
        const a=keys[j-1], b=keys[j], dt=b[0]-a[0], u=clamp((t-a[0])/dt), v=1-u;
        for(let k=1;k<=2;k++) {
          p[i][k-1]=a[k]*v*v*(1+2*u)+b[k]*u*u*(1+2*v)+dt*u*v*(v*a[k+2]-u*b[k+2]);
        }
      });
      p[4][1]=123+22*smooth(t,2.42,3.55)-9*smooth(t,3.75,5.2);
      p[5][1]=145+(p[0][1]-140)*.15;
    },
    pose(t,i,q,{bell}) {
      const beat=(...marks)=>bell(t,...marks);
      if(i===1) {
        const set=beat(1.45,1.88,1.97,2.42), reach=beat(2.52,3.04,3.1,3.52);
        const draw=beat(3.1,3.47,3.61,4.18), bank=beat(3.6,4.06,4.19,4.74);
        const send=beat(4.66,5.04,5.14,5.68);
        q.foot+=` translateX(${-5*set-7*reach}px) rotate(${-9*set-6*reach}deg)`;
        q.lead+=` translateX(${4*set+4*reach}px) rotate(${7*set+8*bank}deg)`;
        q.core+=` rotate(${4*set+8*reach-4*draw+6*bank+5*send}deg)`;
        q.stick+=` translateX(${4*reach-6*draw+5*send}px)`;
        q.head+=` rotate(${-5*reach+5*draw+6*send}deg)`;
      } else if(i===0) {
        const arc=beat(3.09,3.55,3.76,4.53), invite=beat(4.37,4.92,5.25,5.86);
        const take=beat(5.58,5.98,6.01,6.28), carry=beat(6,6.32,6.43,7.12);
        q.core+=` rotate(${8*arc-4*invite+5*take+7*carry}deg)`;
        q.head+=` rotate(${-8*invite+5*take}deg)`;
        q.lead+=` translateX(${4*arc}px) rotate(${10*arc}deg)`;
        q.stick+=` translateX(${4*take-5*carry}px) rotate(${-6*invite}deg)`;
      } else {
        const follow=i===2?beat(2.1,2.56,2.67,3.15):beat(2.52,3.06,3.18,3.48);
        const recover=i===2?beat(3.45,3.94,4.13,4.75):beat(3.7,4.19,4.33,4.94);
        q.core+=` rotate(${-6*follow+7*recover}deg)`;
        q.stick+=` translateX(${4*follow}px) rotate(${-5*recover}deg)`;
      }
    },
    pace(t,{bell}) {
      return 1-.23*bell(t,2.66,3.02,3.16,3.54)+.18*bell(t,3.6,4.18,4.65,5.14)
        -.11*bell(t,5.64,5.99,6.1,6.4)+.16*bell(t,6.23,6.68,7,7.5);
    }
  };
})();

// На кончиках пальцев
plays['glove']={
  positions(t,p,{bell,smooth}){
    // Вратарь выкатывается на угол, к броску уже на опоре.
    p[4][0]+=12*bell(t,.35,2.67,3.28,4.24);
    p[4][1]+=6*bell(t,.4,1.65,1.8,3.3);
    p[2][1]+=15*bell(t,.35,2.25,2.48,3.55);
    // Девятка не пятится при сбросе штатного выноса на фланг.
    const reset=h=>Math.max(0,Math.min(1,h));
    p[0][0]+=48*(reset((t-3.9)/1.5)-smooth(t,4.82,6.87));
    p[0][1]-=12*bell(t,3.48,5.44,5.88,7.36);
    // Освободить две линии шайбы: от ловушки вдоль борта и поперёк льда.
    p[1][0]-=55*bell(t,2.2,4.65,5.1,6.75);
    p[1][1]+=11*bell(t,3.56,4.81,5.38,6.78);
    p[3][0]+=30*smooth(t,4.15,7.4)+52*bell(t,4.45,6.2,6.8,8.6);
    p[3][1]+=26*bell(t,4.75,6.2,7,8.3);
  },
  pose(t,i,q,{bell}){
    if(i===2){
      const coil=bell(t,2.53,3,3.04,3.21),snap=bell(t,3.04,3.26,3.38,3.97);
      q.core+=` rotate(${5*coil-10*snap+6*bell(t,3.94,4.32,4.44,5.1)}deg)`;
      q.stick+=` translateX(${6*snap-7*coil}px) rotate(${-11*snap}deg)`;
    }else if(i===1){
      const cup=bell(t,4.38,4.99,5.1,5.52),send=bell(t,5.73,6.09,6.18,6.62);
      q.core+=` rotate(${6*cup+8*send}deg)`;
      q.stick+=` translateX(${10*cup+7*send}px) rotate(${-7*send}deg)`;
    }else if(i===0){
      q.core+=` rotate(${-7*bell(t,4.08,4.78,4.95,5.31)+6*bell(t,5.37,5.82,6.02,6.54)}deg)`;
    }else if(i===3){
      q.core+=` rotate(${7*bell(t,3.88,4.48,4.66,5.25)}deg)`;
    }
  },
  keeper(t,parts,{bell}){
    const set=bell(t,1.96,2.97,3.24,3.78),brace=bell(t,2.32,3.43,4.17,5.19);
    const reach=bell(t,3.25,3.84,3.91,4.37),give=bell(t,3.9,4.12,4.21,4.53);
    const toss=bell(t,4.24,4.58,4.65,5.23);
    const joint=(name,x,y,a)=>{
      parts[name].style.transform=`translate(${x}px,${y}px) rotate(${a}deg)`;
    };
    joint('left-pad',-6*brace,brace,19*brace);
    joint('right-pad',4*brace,brace,-12*brace);
    joint('core',2*reach-3*give,6*set+3*give+3*toss,8*set+3*reach-5*give+8*toss);
    joint('stick',-4*reach+3*toss,-2*reach,3*reach);
    // Карман — цель движка. В момент касания он точно в штатной точке.
    joint('mitt',3*set+8*reach-7*give+10*toss,2*set-13*reach+4*give+5*toss,
      -9*set-53*reach+6*give+13*toss);
  },
  pace(t,{bell}){
    return 1+.12*bell(t,3,3.22,3.4,3.68)-.27*bell(t,3.53,3.84,4.05,4.4)
      +.13*bell(t,4.43,4.7,4.85,5.17)-.08*bell(t,5.3,5.58,5.74,6.07);
  }
};

// Укол на встречном ходу
(() => {
  // [секунда, x, y, скорость x, скорость y]. Касательные общие для соседних дуг.
  const paths = [
    [[0,455,226,-36,6],[2.8,396,235,-6,-5],[3.1,395,233,0,-8],
     [4.2,452,224,76,-3],[5.5,532,230,49,2],[6.5,575,218,46,-19],[8,639,188,37,-16]],
    [[0,181,129,20,16],[1.9,223,163,16,0],[2.4,229,159,10,-12],
     [2.8,700/3,154,18,0],[3.38,251,171,43,37],[4.2,308,191,78,0],
     [5.5,1220/3,153,68,-26],[6.5,472,139,64,-4],[8,544,125,38,-18]],
    [[0,1636/3,103,-93,6],[1.6,404,113,-76,21],[2.8,324,153,-43,7],
     [3.05,318,151,0,-25],[3.9,357,107,76,-41],[5.5,485,77,79,1],
     [6.5,557,91,63,11],[8,622,83,28,-14]],
    [[0,397,64,-82,-8],[2,226,54,-65,4],[2.8,182,58,-39,5],
     [3.6,166,61,0,3],[4.4,200,65,72,8],[6.5,365,76,74,13],[8,461,75,56,-8]]
  ];
  function glide(t, xy, keys) {
    let j = 1;
    while (j < keys.length - 1 && t > keys[j][0]) j++;
    const a = keys[j-1], b = keys[j], dt = b[0]-a[0];
    const u = Math.max(0, Math.min(1, (t-a[0])/dt)), v = 1-u;
    for (let k=1; k<=2; k++) {
      xy[k-1] = a[k] + (b[k]-a[k])*u*u*(1+2*v) + dt*u*v*(v*a[k+2]-u*b[k+2]);
    }
  }
  plays['poke-check'] = {
    positions(t,p,{bell}) {
      paths.forEach((keys,i)=>glide(t,p[i],keys));
      p[4][0] += 6*bell(t,1,2.3,2.8,4.6);
    },
    pose(t,i,q,{bell}) {
      const beat = (...times)=>bell(t,...times);
      if (i===1) {
        // Оттянуть крюк до выпада. В 2.8 оставить обе точки контакта штатными.
        const set = beat(1.55,2.26,2.47,2.8), brace = beat(2.18,2.72,2.95,3.54);
        const bank = beat(2.8,3.32,3.55,4.16), dish = beat(4.6,5.24,5.32,5.66);
        q.core += ` rotate(${-9*set+8*bank-6*dish+6*beat(5.32,5.63,5.76,6.34)}deg)`;
        q.stick += ` translateX(${-8*set+4*bank-5*dish}px) rotate(${9*bank}deg)`;
        q.foot += ` translateX(${-7*brace}px) rotate(${-12*brace}deg)`;
        q.lead += ` translateX(${4*brace}px) rotate(${10*bank}deg)`;
      } else if (i===2) {
        const sell = beat(1.24,1.92,2.12,2.75), recover = beat(3.12,3.6,3.84,4.6);
        q.stick += ` translateX(${-6*sell}px) rotate(${-7*sell}deg)`;
        q.core += ` rotate(${-7*sell+9*recover}deg)`;
        q.foot += ` rotate(${17*beat(2.8,3.1,3.31,3.85)}deg)`;
      } else if (i===0) {
        const turn = beat(2.39,3.03,3.21,3.96), catchPuck = beat(6.22,6.57,6.68,7.19);
        q.core += ` rotate(${9*turn-5*catchPuck+6*beat(6.7,7.27,7.46,8)}deg)`;
        q.head += ` rotate(${-8*beat(4.25,5.33,5.88,6.53)}deg)`;
        q.stick += ` translateX(${6*beat(5.32,5.97,6.18,6.55)-5*catchPuck}px)`;
      } else if (i===3) {
        q.core += ` rotate(${10*beat(2.98,3.65,3.83,4.42)}deg)`;
      }
    },
    keeper(t,parts,{bell}) {
      const set = bell(t,1.4,2.46,2.97,4.24);
      parts.core.style.transform = `translateY(${4*set}px) rotate(${5*set}deg)`;
      parts.mitt.style.transform = `rotate(${-16*set}deg)`;
    },
    pace(t,{bell}) {
      return 1 - .14*bell(t,2.25,2.47,2.51,2.7) - .26*bell(t,2.7,2.81,2.96,3.4)
        - .1*bell(t,3.83,4.15,4.3,4.67) - .11*bell(t,6.15,6.48,6.62,7.06);
    }
  };
})();

// Петля у борта
plays['chase']={
  positions(t,p,{bell}){
    // Bend the last stride into a carve. Corrections vanish at the original
    // marks; slopes match across the check instead of reversing in one frame.
    if(t>=4.6 && t<=5.3){
      const u=(t-4.6)/.7;
      p[0][0]+=.7*u*(1-u)*(54*(1-u)-76*u);
    }else if(t>5.3 && t<=6.3){
      const u=t-5.3;
      p[0][0]-=u*(1-u)*(94*(1-u)+63*u);
    }
    p[0][1]+=7*bell(t,3.45,4.44,4.62,5.3)+11*bell(t,5.3,5.96,6.15,7.56);
    // The shooter coasts inside; the supporting pair open opposite lanes.
    p[3][1]-=9*bell(t,5.3,5.93,6.21,7.48);
    p[1][1]+=6*bell(t,5.31,5.88,5.96,6.3)+9*bell(t,6.3,6.92,7.02,7.6);
    p[2][1]-=8*bell(t,4.68,5.88,6.66,8.46);
  },
  pose(t,i,q,{bell}){
    const beat=(...args)=>bell(t,...args);
    if(i===0){
      const coil=beat(4.05,4.55,4.7,5.24),edge=beat(5.32,5.79,5.98,6.43);
      const drive=beat(6.36,6.72,6.93,7.65),catchPass=beat(8.2,8.49,8.56,9.12);
      q.core+=` rotate(${-8*coil+10*edge+7*drive-4*catchPass}deg)`;
      q.head+=` rotate(${5*coil-6*edge+4*drive}deg)`;
      q.lead+=` translateX(${6*edge}px) rotate(${-14*edge}deg)`;
      q.foot+=` translateX(${-5*edge}px) rotate(${-9*edge}deg)`;
      q.stick+=` translateX(${5*drive-5*catchPass}px)`;
    }else if(i===3){
      const set=beat(4.6,4.96,5.03,5.3),miss=beat(5.3,5.58,5.7,6.26);
      q.core+=` rotate(${-6*set+9*miss}deg)`;
      q.stick+=` translate(${-6*set-7*miss}px,${-4*miss}px) rotate(${-12*miss}deg)`;
    }else if(i===1){
      const scoop=beat(5.64,6.23,6.33,6.95),send=beat(7.24,7.65,7.78,8.39);
      q.core+=` rotate(${6*scoop+8*send}deg)`;
      q.stick+=` translateX(${8*send}px)`;
    }else if(i===2){
      q.core+=` rotate(${7*beat(5.44,6.17,6.41,7.2)}deg)`;
    }
  },
  keeper(t,parts,{bell}){
    const brace=bell(t,4.44,5.18,5.58,6.52);
    parts.core.style.transform=`translateY(${6*brace}px) rotate(${7*brace}deg)`;
    parts.mitt.style.transform=`rotate(${-17*brace}deg)`;
  },
  pace(t,{bell}){
    return 1+.12*bell(t,4.4,4.68,4.84,5.1)-.28*bell(t,4.96,5.23,5.43,5.84)
      +.1*bell(t,6.5,7.26,7.66,8.38);
  }
};

// Пружина
plays['block']={
  positions(t,p,{bell,smooth}){
    // Nine stays outside the shooter's silhouette, then carves up the far lane.
    p[0][0]+=74-46*smooth(t,.4,2.3)+18*bell(t,3.6,5.8,6.7,8.9)-35*smooth(t,6.8,9);
    p[0][1]-=20*bell(t,.2,2.2,3.6,6.2);
    // Set both edges before the shot; carry the knee slide into a curved recovery.
    p[1][1]=111+7*smooth(t,0,1.48)+32*smooth(t,1.48,2.62)
      +74*smooth(t,3.02,4.85)+6*smooth(t,4.85,5.7)-15*smooth(t,5.7,9);
    p[1][0]-=6*bell(t,3.05,3.9,4,4.7);
    // Eight checks his run high, leaving the diagonal clear for the outlet.
    p[2][1]-=42*bell(t,3.25,5.85,6.9,9);
    p[3][0]-=20*bell(t,1.2,3.1,5.7,8.4);
    p[4][0]-=5*bell(t,1.6,2.48,2.9,4.3);
    p[4][1]=136+22*smooth(t,2.4,3.56)-12*smooth(t,4.2,7);
  },
  pose(t,i,q,{bell}){
    if(i===1){
      const set=bell(t,1.72,2.45,2.84,3.36),impact=bell(t,2.88,3.05,3.14,3.63);
      const reach=bell(t,3.71,4.47,4.64,5.12),load=bell(t,5.36,5.83,5.86,6.09);
      const send=bell(t,5.87,6.18,6.34,6.95);
      q.core+=` translate(${-5*impact}px,${4*impact+4*reach}px) rotate(${4*set-13*impact+10*reach-6*load+10*send}deg)`;
      q.head+=` rotate(${-5*set+9*impact+8*reach}deg)`;
      q.foot+=` rotate(${-8*impact}deg)`;
      q.stick+=` translate(${4*set+5*reach-8*load+8*send}px,${3*set}px) rotate(${6*set-5*send}deg)`;
    }else if(i===2){
      const coil=bell(t,1.81,2.28,2.31,2.5),snap=bell(t,2.32,2.56,2.68,3.22);
      q.core+=` rotate(${10*coil-13*snap}deg)`;
      q.stick+=` translate(${7*snap-11*coil}px,${-2*snap}px)`;
      q.lead+=` rotate(${-8*coil+6*snap}deg)`;
    }else if(i===0){
      const turn=bell(t,3.04,3.62,3.83,4.51),catchPass=bell(t,6.91,7.17,7.24,7.85);
      q.core+=` rotate(${-8*turn+7*catchPass}deg)`;
      q.stick+=` translateX(${-7*catchPass}px)`;
    }else if(i===3){
      q.core+=` rotate(${9*bell(t,3.5,4.25,4.42,5.16)}deg)`;
    }
  },
  keeper(t,parts,{bell}){
    const brace=bell(t,2.15,2.83,3.23,4.22);
    parts.core.style.transform=`translateY(${7*brace}px) rotate(${6*brace}deg)`;
    parts.mitt.style.transform=`rotate(${-17*brace}deg)`;
    for(const side of [-1,1]){
      parts[side<0?'left-pad':'right-pad'].style.transform=`translateX(${side*5*brace}px) rotate(${-side*21*brace}deg)`;
    }
  },
  pace(t,{bell}){
    return 1-.28*bell(t,2.53,2.84,3.12,3.58)+.09*bell(t,4.8,5.65,6.04,6.7)-.1*bell(t,6.72,7,7.27,7.98);
  }
};

// Веер на льду
plays['butterfly']={
  positions(t,p,{bell}){
    // Выйти на угол, погасить ход к броску и откатиться вместе с ударом.
    p[4][0]+=13*bell(t,.45,2.67,2.86,3.88)-3*bell(t,3.9,4.1,4.32,5.35);
    p[4][1]-=6*bell(t,.32,1.65,1.8,3.63);
    // №4 отступает по дуге, режет к отскоку и уводит его наружу.
    p[1][0]+=16*bell(t,1.8,3.35,3.77,5.1);
    p[1][1]+=10*bell(t,2.32,3.6,3.94,5.1)+7*bell(t,5.1,5.79,6,7.4);
    p[0][1]-=17*bell(t,3.86,5.62,6,7.67);
    p[0][0]+=19*bell(t,4.25,5.83,6,7.87);
    // После броска №8 проезжает мимо линии броска, №5 остаётся шире.
    p[2][1]+=10*bell(t,3.24,3.95,4.08,4.96);
    p[3][0]+=22*bell(t,2.4,4.38,5.15,6.95);
  },
  keeper(t,parts,{bell}){
    const set=bell(t,2.35,3.13,3.23,3.72);
    const fold=bell(t,3.58,3.96,4.04,4.44);
    const look=bell(t,3.96,4.39,4.59,5.16);
    const hold=bell(t,4.18,4.59,4.66,5.08);
    // Плечи раскрываются раньше ног. Правый щиток остаётся на льду дольше.
    parts.core.style.transform+=` translate(${3*set-3*fold}px,${4*set+3*fold-3*look}px) rotate(${5*set+6*fold-8*look}deg)`;
    parts.mitt.style.transform+=` translate(${4*set+5*look}px,${-4*set-5*look}px) rotate(${-10*set+16*look}deg)`;
    parts.mitt.style.transform=`translate(${14*bell(t,3.15,3.75,4.25,5.18)}px,${13*bell(t,3.15,3.75,4.25,5.18)}px) ${parts.mitt.style.transform}`;
    parts['left-pad'].style.transform+=` rotate(${12*set-9*hold}deg)`;
    parts['right-pad'].style.transform+=` translate(${2*set}px,${2*hold}px) rotate(${-12*set-17*hold}deg)`;
  },
  pose(t,i,q,{bell}){
    if(i===2){
      const load=bell(t,2.41,2.98,3,3.24),shot=bell(t,3,3.28,3.45,4);
      q.core+=` rotate(${8*load-13*shot}deg)`;
      q.stick+=` translateX(${7*shot-8*load}px)`;
      q.foot+=` translateX(${7*shot}px) rotate(${12*shot}deg)`;
    }else if(i===1){
      const catchPuck=bell(t,4.36,5.05,5.14,5.52),pass=bell(t,5.75,6.09,6.19,6.68);
      q.core+=` rotate(${8*catchPuck+6*pass}deg)`;
      q.stick+=` translateX(${4*catchPuck+6*pass}px)`;
      q.lead+=` rotate(${-13*catchPuck}deg)`;
    }else if(i===0){
      q.core+=` rotate(${-7*bell(t,4,4.6,4.82,5.23)+8*bell(t,5.23,5.65,5.89,6.41)}deg)`;
      q.stick+=` translateX(${-5*bell(t,6.72,7.1,7.2,7.61)}px)`;
    }else if(i===3){
      q.core+=` rotate(${-8*bell(t,3.78,4.39,4.49,5.13)}deg)`;
    }
  },
  pace(t,{bell}){
    return 1+.12*bell(t,3,3.21,3.34,3.65)-.26*bell(t,3.42,3.83,4.02,4.61)+.14*bell(t,5.37,5.97,6.31,7.03);
  }
};

// Замок у борта
plays['board-battle'] = {
  positions(t, p, {bell, smooth}) {
    // Close the lane from inside, then carve a shallow hook around the pickup.
    p[1][0] += 13 * bell(t, .1, 1.4, 1.55, 2.8);
    p[1][1] -= 11 * bell(t, .4, 1.65, 1.7, 2.8);
    const dt = t - 4.2;
    if (dt > -.55 && dt < .65) {
      // Ease the reversal to zero longitudinal speed, preserving the pickup
      // and both outer velocities of the original piecewise linear path.
      const u = Math.abs(dt) / (dt < 0 ? .55 : .65);
      p[1][0] -= (p[1][0] - (216 - 124/3)) * (1-u)**2;
    }
    p[1][1] += 8 * bell(t, 4.2, 4.9, 5.06, 5.9) + 12 * smooth(t, 5.6, 7.6);

    // The beaten winger peels off to the middle. Keep both chasers behind
    // the diagonal, not between the blade and the receiving player.
    p[2][1] -= 14 * bell(t, 0, 1.1, 1.3, 2.8) + 34 * bell(t, 3, 5, 5.6, 7.9);
    p[2][0] -= 66 * smooth(t, 3.9, 5.65) + 32 * smooth(t, 6.5, 8);
    p[3][0] -= 86 * smooth(t, 3.3, 5.4);
    p[3][1] -= 13 * smooth(t, 3, 5.4);
    p[0][1] += 19 * bell(t, 2.8, 4.05, 4.2, 5.7) - 19 * smooth(t, 4.6, 6.5);
    p[0][0] += 16 * bell(t, 3.4, 5.4, 5.6, 7.1);
  },
  pose(t, i, q, {bell}) {
    const beat = (a,b,c,d) => bell(t,a,b,c,d);
    // Set the edges without translating the stick or changing its reach.
    function brace(weight, lean) {
      q.foot += ` translateX(${-6*weight}px) rotate(${-13*weight}deg)`;
      q.lead += ` translateX(${5*weight}px) rotate(${10*weight}deg)`;
      q.core += ` rotate(${lean}deg)`;
      q.head += ` rotate(${-lean*.6}deg)`;
    }
    if (i === 1) {
      const plant = beat(1.72,2.49,2.86,3.48);
      const edge = beat(3.4,4.07,4.26,4.97);
      const drive = beat(4.2,4.58,4.72,5.18);
      const pass = beat(5.15,5.54,5.63,6.04);
      brace(plant + edge, -5*plant - 8*edge + 9*drive + 7*pass);
      q.foot += ` translateX(${-9*drive}px)`;
      q.stick += ` translateX(${5*pass - 4*beat(4.7,5.04,5.1,5.48)}px)`;
    } else if (i === 2) {
      const shield = beat(1.5,2.16,2.27,2.8);
      const check = beat(2.79,3.1,3.38,4.19);
      brace(.5*shield + check, -8*shield + 7*check);
    } else if (i === 0) {
      const open = beat(3.43,4.04,4.24,4.91);
      const catchPass = beat(6.12,6.52,6.6,7.24);
      brace(.65*open + .7*catchPass, 8*open - 6*catchPass);
      q.stick += ` translateX(${-6*catchPass}px)`;
    } else {
      const turn = beat(3.1,3.58,3.69,4.45);
      brace(turn, -5*turn);
    }
  },
  pace(t, {bell}) {
    return 1 - .23*bell(t,2.22,2.65,2.92,3.38) - .16*bell(t,3.71,4.09,4.3,4.78)
      + .16*bell(t,4.78,5.2,5.65,6.36);
  }
};

// Захлопнуть створки
(() => {
  // Time, centre of skates and tangent (ice units per scene second).
  // Backwards glide, bite on the inside edge, carry out on a shallow S.
  const edge = [
    [0,359,143,-59,0], [1.8,253,149,-55,-4], [3.23,179,132,0,0],
    [3.53,185,137,54,36], [4,680/3,158,74,12],
    [4.38,248,157,39,-14], [5.5,276,132,17,-18],
    [6.42,288,122,10,0], [7.6,920/3,129,44,-4], [10,1532/3,108,85,-7]
  ];
  function glide(t, point) {
    let j=1;
    while(j<edge.length-1 && t>edge[j][0]) j++;
    const a=edge[j-1], b=edge[j], dt=b[0]-a[0], u=(t-a[0])/dt, v=1-u;
    for(let k=1;k<=2;k++) point[k-1]=v*v*((1+2*u)*a[k]+dt*u*a[k+2])
      +u*u*((1+2*v)*b[k]-dt*v*b[k+2]);
  }
  plays['cut']={
    positions(t,p,{bell}) {
      glide(t,p[1]);
      // Spread both targets symmetrically: the midpoint still meets #4's blade.
      const width=20*bell(t,.6,3.26,4.36,5.98);
      p[2][1]-=width;
      p[3][1]+=width;
      p[3][1]+=9*bell(t,4.31,4.89,5.46,6.8);
      p[2][0]+=19*bell(t,4.18,5.55,6.29,7.88);
      p[0][0]+=21*bell(t,2,3.55,4.53,6.1)+14*bell(t,6.26,7.55,8.2,9.4);
      p[0][1]-=15*bell(t,4.18,5.52,5.91,7.45);
      p[0][1]+=10*bell(t,6.62,7.8,8.12,9.6);
      p[4][0]+=6*bell(t,1,2.92,3.38,4.5);
    },
    pose(t,i,q,{bell}) {
      const beat=(...times)=>bell(t,...times);
      if(i===1) {
        const set=beat(2.62,3.25,3.38,3.83), low=beat(3.36,3.89,4.09,4.72);
        const tuck=beat(4,4.41,4.57,5.16), give=beat(7.06,7.62,7.77,8.28);
        const dip=4*set+9*low;
        q.body+=` translateY(${dip}px)`;
        q.foot+=` translate(${-12*low}px,${-dip}px) rotate(${-23*low}deg)`;
        q.lead+=` translate(${6*low}px,${-dip}px) rotate(${9*low}deg)`;
        q.core+=` rotate(${-6*set+13*low-7*tuck+7*give}deg)`;
        q.head+=` rotate(${6*set-7*low+6*give}deg)`;
        q.stick+=` translate(${-7*tuck+4*give}px,${-dip+3*give}px)`;
      } else if(i===0) {
        const open=beat(4.27,4.94,5.35,6.2), catchPass=beat(7.57,8.36,8.51,9.13);
        q.core+=` rotate(${-9*open+8*catchPass}deg)`;
        q.head+=` rotate(${-10*catchPass}deg)`;
        q.stick+=` translate(${4*catchPass}px,${-6*catchPass}px)`;
      } else {
        const late=i===2?beat(3.97,4.32,4.48,5.18):beat(4.1,4.59,4.8,5.61);
        q.core+=` rotate(${(i===2?9:-9)*late}deg)`;
        q.stick+=` rotate(${-12*late}deg)`;
      }
    },
    keeper(t,parts,{bell}) {
      const brace=bell(t,3.18,3.91,4.12,4.83);
      parts.body.style.transform=`translateY(${4*brace}px)`;
      parts.mitt.style.transform=`rotate(${-16*brace}deg)`;
    },
    pace(t,{bell}) {
      return 1-.21*bell(t,3.45,3.89,4.07,4.54)+.14*bell(t,5,6.3,7.35,8.35);
    }
  };
})();

// Струна у штанги
plays['slide'] = {

  positions(t, p, {smooth, bell}) {
    // Читаем передачу с ребра, не уезжая к штанге раньше броска.
    const load = bell(t, 1.35, 2.35, 2.7, 3.46);
    const glide = smooth(t, 2.65, 3.74);
    const back = smooth(t, 4.48, 5.98);
    p[4][0] = 95 + 9*load - 3*bell(t, 3.92, 4.16, 4.38, 5.28);
    p[4][1] = 114 - 5*load + 56*glide - 27*back;

    // №4 режет дугу только за пролетающей шайбой. Оставляем просвет
    // между ним и плечом вратаря, пока он пересекает створ.
    const arc = bell(t, 2.35, 3.83, 4.42, 5.24);
    p[1][0] += 26*arc;
    p[1][1] = 207 - 112*smooth(t, 0, 2.44) + 126*smooth(t, 3.81, 5.14)
      + 10*bell(t, 5.14, 5.95, 6.32, 7.9) - 20*smooth(t, 6.25, 8);

    // Восьмёрка остаётся высоко, освобождая диагональ под первый пас.
    const turn = smooth(t, 3.85, 6.05);
    p[2][1] = 93 - 12*bell(t, 0, 1.6, 2, 3.1) - 21*turn + 9*smooth(t, 7, 8);
    p[0][1] += 29*bell(t, 3.58, 5.9, 6.35, 7.9);
    p[0][0] += 19*bell(t, 0, 1.2, 1.78, 3.1) + 23*bell(t, 4.1, 5.44, 5.86, 7);
    p[3][0] += 27*bell(t, 3.98, 5.6, 6.7, 8) + 20*smooth(t, 6.7, 8);
    p[3][1] += 13*bell(t, 3.24, 4.96, 5.45, 6.5);
  },

  keeper(t, parts, {bell}) {
    const load = bell(t, 1.94, 2.61, 2.76, 3.23);
    const drive = bell(t, 2.68, 3.15, 3.24, 3.79);
    const seal = bell(t, 3.04, 3.55, 4.29, 5.13);
    const recoil = bell(t, 3.96, 4.14, 4.18, 4.57);
    const rise = bell(t, 4.35, 4.76, 4.92, 5.48);
    const joint = (key,x,y,a) => {
      parts[key].style.transform = `translate(${x}px,${y}px) rotate(${a}deg)`;
    };
    // Правая нога скользит первой. После касания сначала ставим
    // под себя левый конёк, затем собираем щиток со стороны броска.
    const trail = bell(t, 3.26, 3.8, 4.18, 4.79);
    joint('right-pad', 4*drive+9*seal, 6*seal, -26*drive-65*seal);
    joint('left-pad', -7*drive-9*trail, 6*trail, 9*load+18*drive+65*trail);
    joint('core', 6*drive+5*seal-4*recoil, 6*load+5*drive+13*seal+3*recoil,
      -5*load+13*drive+10*seal-7*recoil-5*rise);
    joint('mitt', 4*drive+3*seal, -3*drive+3*seal+4*recoil, -18*drive-30*seal);
    parts.mitt.style.transform=`translate(${7*seal+4*drive}px,${5*seal+4*drive}px) ${parts.mitt.style.transform}`;
    joint('stick', 3*drive-3*recoil, 0, -5*load+4*seal);
  },

  pose(t, i, q, {bell}) {
    const beat = (...times) => bell(t, ...times);
    let lean, reach;
    if (i === 2) {
      const feed = beat(1.78, 2.1, 2.22, 2.72);
      lean = -8*feed; reach = 6*feed;
    } else if (i === 3) {
      const draw = beat(2.45, 2.91, 3, 3.21);
      const fire = beat(3, 3.29, 3.4, 3.96);
      lean = 6*draw-11*fire+6*beat(3.94, 4.32, 4.46, 5.06);
      reach = -5*draw+7*fire;
    } else if (i === 1) {
      const catchDisk = beat(4, 4.93, 5.09, 5.56);
      const pass = beat(5.75, 6.1, 6.21, 6.79);
      lean = 8*catchDisk+10*pass; reach = -6*catchDisk+7*pass;
    } else {
      const open = beat(4.24, 4.84, 5.04, 5.64);
      const take = beat(6.48, 6.96, 7.04, 7.62);
      lean = -6*open+7*take; reach = 5*open+4*take;
    }
    q.core += ` rotate(${lean}deg)`;
    q.head += ` rotate(${-lean*.55}deg)`;
    q.stick += ` translateX(${reach}px)`;
  },

  pace(t, {bell}) {
    return 1 - .16*bell(t, 2.93, 3.13, 3.18, 3.46)
      - .26*bell(t, 3.53, 3.83, 4.11, 4.56) + .08*bell(t, 4.59, 4.86, 5.04, 5.36);
  }
};

// Пружина у штанги
plays['defense-demo']={
  positions(t,p,{bell,smooth}){
    // Keep the slot open. #4 carves around the rebound instead of skating
    // through the keeper, then rolls onto the other edge for the outlet.
    p[1][0]+=25*bell(t,7,8.28,8.58,9.5);
    p[1][1]-=20*bell(t,5.65,7.53,8.2,9.5);
    p[1][1]+=9*bell(t,9.5,10.23,10.39,11);
    p[4][1]=141+4*(1-smooth(t,3,4.75))-9*bell(t,4.2,5.1,5.28,6.25)
      +25*smooth(t,5.32,7.96)-21*smooth(t,8.82,10.86);
    // The two opponents retreat in separate channels. Keep the shooting
    // winger wide enough that the long pass clears his helmet.
    const retreat=smooth(t,8.25,9.8);
    p[3][0]+=retreat*(248+337*smooth(t,9.22,13.12)-p[3][0]);
    p[3][1]+=retreat*(199+43*smooth(t,9.5,11.29)-18*smooth(t,11.55,13.8)-p[3][1]);
    p[2][0]-=98*smooth(t,10.25,13.35);
    p[2][1]-=44*smooth(t,9.5,11.38);
    p[0][1]-=28*(1-smooth(t,3.1,4.4))+11*bell(t,8.6,10.18,10.48,12);
    p[0][0]+=22*bell(t,8.75,10.9,11.15,12.9);
    p[5][1]=146+(p[0][1]-140)*.23;
  },
  pose(t,i,q,{bell}){
    const beat=(...times)=>bell(t,...times);
    if(i===3){
      const load=beat(6.76,7.39,7.42,7.6),sweep=beat(7.41,7.63,7.72,8.44);
      q.core+=` rotate(${7*load-13*sweep}deg)`;
      q.stick+=` translateX(${8*sweep-8*load}px)`;
      q.lead+=` translateX(${6*load+5*sweep}px)`;
    }else if(i===1){
      const edge=beat(8.03,8.46,8.65,9.22),cup=beat(8.91,9.47,9.52,9.97);
      const send=beat(10.67,11.04,11.12,11.78);
      q.core+=` rotate(${-10*edge+8*cup+11*send}deg)`;
      q.foot+=` translateX(${-6*edge-7*send}px) rotate(${-13*edge}deg)`;
      q.stick+=` translateX(${5*cup+9*send}px)`;
    }else if(i===0){
      const ask=beat(9.61,10.4,10.63,11.38),take=beat(11.67,12,12.06,12.62);
      q.head+=` rotate(${-9*ask}deg)`;
      q.core+=` rotate(${-6*ask+8*take}deg)`;
      q.stick+=` translateX(${7*ask-5*take}px)`;
    }else{
      q.core+=` rotate(${-9*beat(4.74,5.08,5.22,5.78)+7*beat(8.28,8.85,9,9.5)}deg)`;
    }
  },
  keeper(t,parts,{bell}){
    const set=bell(t,6.25,7.36,7.64,8.08),seal=bell(t,7.67,8.17,8.59,9.31);
    const trail=bell(t,7.95,8.29,8.8,9.68),look=bell(t,8.34,8.82,9.29,10.15);
    const joint=(key,x,y,a)=>{
      parts[key].style.transform=`translate(${x}px,${y}px) rotate(${a}deg)`;
    };
    joint('body',0,0,0);
    joint('core',4*seal,4*set+12*seal,5*set+11*seal-5*look);
    joint('mitt',5*set-6*seal,-6*set-9*seal,-17*set-24*seal);
    parts.mitt.style.transform=`translate(${10*seal}px,${6*seal}px) ${parts.mitt.style.transform}`;
    joint('right-pad',10*seal,6*seal,-62*seal);
    joint('left-pad',-8*trail,6*trail,47*trail);
    joint('stick',-4*seal+6*look,-3*seal,-3*seal);
  },
  pace(t,{bell}){
    return 1+.13*bell(t,7.32,7.58,7.8,8.1)-.23*bell(t,7.89,8.18,8.34,8.83)
      +.17*bell(t,10.58,11.08,11.63,12.11);
  }
};

// Рикошет по диагонали
plays['blocker'] = {

  positions(t, p, {bell, smooth}) {
    // Выкат на бросающего, короткая опора и возврат вслед за отскоком.
    p[4][0] += 12 * bell(t, 1.2, 2.95, 3.6, 4.97);
    p[4][1] += 7 * bell(t, 3.83, 4.52, 4.65, 5.55);

    // Две дуги разной глубины: восьмёрка режет к центру, пятёрка
    // остаётся снаружи и уходит дальше по борту при смене владения.
    p[2][1] += 12 * bell(t, .15, 1.55, 1.75, 3.17)
      + 31 * bell(t, 3.97, 5.34, 5.42, 6.25);
    p[3][0] += 34 * bell(t, 1.4, 3.42, 4.2, 5.9) + 52 * smooth(t, 4.42, 6.25);
    p[3][1] += 9 * bell(t, 2.45, 3.6, 4, 5.75);

    // №4 встречает отскок после торможения; №9 раньше начинает дугу выхода.
    p[1][0] -= 9 * bell(t, 2.38, 3.98, 4.12, 5.12);
    p[1][1] += 14 * bell(t, 2.67, 3.92, 4.05, 5.16)
      - 17 * bell(t, 5.16, 6.25, 6.48, 7.95);
    p[0][0] += 25 * bell(t, 4, 5.4, 5.54, 7.05);
    p[0][1] -= 10 * bell(t, 4.05, 5.6, 6, 7.32);
  },

  keeper(t, parts, {bell}) {
    const set = bell(t, 2.34, 3.08, 3.23, 3.74);
    const brace = bell(t, 3.21, 3.77, 4.25, 5.18);
    const punch = bell(t, 3.57, 3.91, 3.96, 4.38);
    const follow = bell(t, 3.93, 4.24, 4.4, 4.98);
    // Блин движется вместе с клюшкой: штатная точка удара — дочерний grip.
    parts.core.style.transform += ` translateY(${4*set + 7*brace}px) rotate(${3*set + 9*brace - 6*follow}deg)`;
    parts.stick.style.transform += ` translate(${6*punch - 3*set}px, ${3*set + 5*follow}px) rotate(${-6*punch + 9*follow}deg)`;
    parts.mitt.style.transform += ` translate(${-4*brace}px, ${4*set + 6*follow}px)`;
    parts.mitt.style.transform=`translate(${-6*brace}px,${14*brace}px) ${parts.mitt.style.transform}`;
    for (const side of [-1, 1]) {
      const spread = 4*set + (side > 0 ? 13 : 6)*brace;
      const pad = parts[side > 0 ? 'right-pad' : 'left-pad'];
      pad.style.transform += ` translate(${side*spread}px, ${4*brace}px) rotate(${-side*spread*3}deg)`;
    }
  },

  pose(t, i, q, {bell}) {
    if (i === 2) {
      const wind = bell(t, 2.38, 2.95, 3, 3.21);
      const fire = bell(t, 3, 3.25, 3.39, 4.12);
      q.core += ` rotate(${7*wind - 12*fire}deg)`;
      q.stick += ` translateX(${8*fire - 7*wind}px) rotate(${-11*fire}deg)`;
    } else if (i === 1) {
      const catchPuck = bell(t, 4.35, 5, 5.08, 5.48);
      const pass = bell(t, 5.53, 6.04, 6.15, 6.65);
      q.core += ` rotate(${8*catchPuck + 11*pass}deg)`;
      q.stick += ` translateX(${5*catchPuck + 9*pass}px) rotate(${-7*pass}deg)`;
      q.lead += ` rotate(${-13*catchPuck}deg)`;
    } else if (i === 0) {
      const open = bell(t, 4.35, 5.07, 5.3, 6.03);
      q.core += ` rotate(${9*open}deg)`;
      q.stick += ` translateX(${-8*bell(t, 6.35, 6.9, 7, 7.44)}px)`;
    } else {
      q.core += ` rotate(${-8*bell(t, 3.45, 4, 4.2, 5.1)}deg)`;
    }
  },

  pace(t, {bell}) {
    return 1 + .14*bell(t, 3, 3.24, 3.47, 3.75)
      - .27*bell(t, 3.57, 3.83, 4.04, 4.49) + .12*bell(t, 6.11, 6.41, 6.67, 7.06);
  }
};

// Второе дыхание
plays['save']={
  positions(t,p,{bell,smooth}){
    // Один толчок через створ; после удара инерция ещё несёт к штанге.
    p[4][1]=121+48*smooth(t,3.72,5.5)+4*bell(t,5.82,6.2,6.3,7.06)-23*smooth(t,6.48,8.15);
    p[4][0]+=7*bell(t,3.46,4.46,4.78,5.79)-4*bell(t,5.88,6.23,6.44,7.52);
    // Четвёрка заходит на подбор изнутри. Девятка уходит шире раньше паса.
    p[1][0]-=7*bell(t,5.12,5.78,6.02,6.6);
    p[1][1]+=9*bell(t,6.64,7.04,7.15,7.6);
    p[0][1]+=13*bell(t,6.16,7.2,7.55,8.5);
    p[3][1]-=8*bell(t,5.34,5.97,6.26,7.25);
  },
  keeper(t,parts,{bell}){
    const push=bell(t,3.46,3.93,4.14,4.99);
    const set=bell(t,4.64,5.11,5.42,5.8);
    const sink=bell(t,5.37,5.84,6.27,7.17);
    const kick=bell(t,5.58,5.89,6.18,6.81);
    const recoil=bell(t,5.9,6.07,6.13,6.58);
    function joint(key,x,y,angle){
      parts[key].style.transform=`translate(${x}px,${y}px) rotate(${angle}deg)`;
    }
    joint('body',0,0,0);
    joint('core',3*push+4*sink-3*recoil,4*set+10*sink,9*push+6*set+9*sink-13*recoil);
    joint('left-pad',-5*push-6*sink,5*sink,21*push+42*sink);
    joint('right-pad',3*set+10*kick,7*kick,-12*set-66*kick);
    joint('mitt',5*set-5*sink,-5*push-7*sink,-13*set-28*sink);
    parts.mitt.style.transform=`translate(${5*sink}px,${4*sink}px) ${parts.mitt.style.transform}`;
    joint('stick',-3*kick,-2*kick,-4*kick);
  },
  pose(t,i,q,{bell}){
    const lean=(angle,dip)=>{q.core+=` translateY(${dip}px) rotate(${angle}deg)`};
    if(i===3){
      const load=bell(t,4.64,5.06,5.11,5.31), follow=bell(t,5.17,5.41,5.54,6.06);
      lean(-9*load+13*follow,4*load+2*follow);
      q.stick+=` translateX(${-6*load+4*follow}px) rotate(${-10*follow}deg)`;
    }else if(i===1){
      const scoop=bell(t,6.02,6.55,6.68,7.13), pass=bell(t,7.31,7.65,7.76,8.26);
      lean(12*scoop+8*pass,5*scoop+2*pass);
      q.stick+=` translateX(${4*scoop+5*pass}px)`;
    }else if(i===0){
      const open=bell(t,6.52,7.12,7.3,7.84), catchPass=bell(t,8.1,8.46,8.58,9.16);
      lean(10*open-5*catchPass,3*open+3*catchPass);
    }else if(i===2){
      const brake=bell(t,5.73,6.23,6.43,6.96);
      lean(-8*brake,3*brake);
    }
  },
  pace(t,{bell}){
    return 1+.12*bell(t,5.2,5.34,5.45,5.68)-.26*bell(t,5.62,5.84,6.04,6.39)+.1*bell(t,7.35,7.72,8.05,8.5);
  }
};

// Второй толчок
plays['challenge']={
  positions(t,p,{smooth,bell}){
    // Короткий выкат на дальнее плечо и второй, прямо под крюк.
    const read=smooth(t,.95,2.53),commit=smooth(t,3,3.81),back=smooth(t,4.16,5.72);
    p[4][0]=95+(31*read+20*commit)*(1-back);
    p[4][1]=141-9*bell(t,.52,1.82,2.04,3.56)+2*back;

    // Восьмёрка меняет сторону ведения и выкатывается мимо линии паса.
    p[2][1]-=13*bell(t,.12,1.16,1.39,2.85)+43*bell(t,4.84,5.98,6.72,8.65);
    p[2][0]-=37*bell(t,5.17,6.29,6.85,8.7);
    p[0][0]+=31*(1-smooth(t,.15,2.4))+29*bell(t,4.18,5.42,6.28,8.15);
    p[0][1]-=12*bell(t,2.08,4.88,5.48,7.33);
    // Глубокая дуга за вратарём. На подборе штатная точка касания.
    p[1][0]-=37*bell(t,.56,3.47,3.85,5.1);
    p[1][1]+=15*bell(t,1.14,3.09,3.81,5.1);
    p[3][0]+=42*bell(t,.4,2.91,5.36,7.98);
    p[3][1]+=23*bell(t,3.34,4.96,6.7,8.1);
  },
  keeper(t,parts,{bell}){
    const load=bell(t,.52,.99,1.16,1.82),set=bell(t,1.84,2.68,3.02,3.56);
    const drive=bell(t,2.95,3.43,3.55,3.89),follow=bell(t,3.96,4.36,4.54,5.34);
    const push=bell(t,1,1.46,1.59,2.22)+drive;
    parts.core.style.transform+=` translateY(${4*load+3*set}px) rotate(${5*push-4*follow}deg)`;
    // Не заводить ловушку на визор при подседе.
    const open=bell(t,3.12,3.76,4.26,5.12);
    parts.mitt.style.transform=`translate(${15*open+5*set}px,${8*open-4*set}px) ${parts.mitt.style.transform} rotate(${-13*set+9*follow}deg)`;
    parts['left-pad'].style.transform+=` translateX(${-6*push-3*set}px) rotate(${14*push}deg)`;
    parts['right-pad'].style.transform+=` translateX(${3*set+5*follow}px) rotate(${-9*follow}deg)`;
  },
  pose(t,i,q,{bell}){
    if(i===2){
      const draw=bell(t,2.32,2.96,3.02,3.24),shot=bell(t,3.02,3.36,3.52,4.08);
      q.core+=` rotate(${6*draw-10*shot}deg)`;
      q.stick+=` translateX(${7*shot-6*draw}px) rotate(${-5*shot}deg)`;
      q.foot+=` translateX(${8*shot}px)`;
    }else if(i===1){
      const take=bell(t,4.38,5.02,5.17,5.6),send=bell(t,5.66,6.08,6.17,6.61);
      q.core+=` rotate(${7*take+9*send}deg)`;
      q.stick+=` translateX(${6*take+7*send}px)`;
      q.lead+=` translateX(${5*take}px) rotate(${-8*take}deg)`;
    }else if(i===0){
      const turn=bell(t,4.57,5.09,5.27,5.95),catchPass=bell(t,6.49,6.91,7,7.39);
      q.core+=` rotate(${8*turn-4*catchPass}deg)`;
      q.stick+=` translateX(${-5*catchPass}px)`;
    }else if(i===3){
      q.core+=` rotate(${-7*bell(t,3.35,3.96,4.24,5.08)}deg)`;
    }
  },
  pace(t,{bell}){
    return 1-.22*bell(t,3.34,3.79,4.02,4.39)+.09*bell(t,5.25,5.98,6.41,7.31);
  }
};

// Cumulative distance along the actual curved route, not the keyframe chords.
// Sampling once per play makes the stride stable on resume and at different frame rates.
function distanceTable(positions,end){
  const count=Math.ceil(end*50);
  const paths=Array.from({length:4},()=>new Float64Array(count+1));
  let prev=positions(0);
  for(let k=1;k<=count;k++){
    const p=positions(k/50);
    paths.forEach((path,i)=>{
      path[k]=path[k-1]+Math.hypot(p[i][0]-prev[i][0],p[i][1]-prev[i][1]);
    });
    prev=p;
  }
  return (i,t)=>{
    const path=paths[i], u=Math.min(count,Math.max(0,t*50)),j=Math.floor(u);
    return j===count?path[count]:path[j]+(path[j+1]-path[j])*(u-j);
  };
}

function create({key,player,exit},base,end){
  const play=plays[key];
  function positions(t){
    const p=base(t);
    play.positions(t,p,curves);
    return p;
  }
  const arc=distanceTable(positions,end);
  const lengths=[51,48,56,59],offsets=[.31,.65,.03,.81];
  return {
    positions,
    stride(i,t){
      const phase=arc(i,t)/lengths[i]+offsets[i];
      const focus=i===player||(t>exit&&i<2);
      // Finish the push before the next step, leaving an interval on the edge.
      return {phase,u:Math.min(1,(phase%1)*1.24),travel:arc(i,t+.11)-arc(i,t-.11),power:focus ? .92 : .58};
    },
    pose(t,i,pose){play.pose(t,i,pose,curves)},
    keeper:play.keeper ? (t,parts)=>play.keeper(t,parts,curves) : null,
    tempo(t){return Math.min(1.25,Math.max(.7,play.pace(t,curves)))}
  };
}
// A live match owns its route, pose at rest and contact points. Sample only
// the local accents around impact; never replace the lineup or move a grip.
function contest(from,to,fullTeam){
  const owner=to.puck.owner,carrier=from.puck.owner;
  const nearest=(point,ids)=>{
    const distance=id=>Math.hypot(...to.players[id].map((v,i)=>v-point[i]));
    return ids.reduce((a,b)=>distance(a)<distance(b)?a:b);
  };
  const field=(id,key,hit,role=1)=>({id,key,hit,role});
  switch(to.kind){
    case 'save':{
      const id=owner??(to.direction>0?1:31);
      const [x,y]=to.players[id];
      const travel=Math.abs(y-from.players[id][1]);
      if(from.slide)return field(id,'slide',3.9);
      if(!owner)return field(id,y<140?'blocker':'butterfly',3.9);
      // Read the approach from the pending shot, including on replay. A shot
      // after a pass carries slide (even zero); a second chance does not.
      if(Math.min(x,800-x)>105||Math.abs(from.puck.x-x)>65)return field(id,'challenge',3.9);
      if(from.slide==null&&travel>=20)return field(id,'save',5.9);
      if(from.slide==null&&from.puck.y>140)return field(id,'defense-demo',8.2);
      return field(id,'glove',3.9);
    }
    case 'block':{
      const id=to.blocker??(!fullTeam&&to.puck.x<400?4:null);
      if(!id)return null;
      if(to.puck.y>220&&!fullTeam)return field(id,'board-battle',4.2);
      if(!fullTeam&&to.puck.x>250)return field(id,'poke-check',2.8);
      return field(id,'block',2.9);
    }
    case 'intercept':{
      if(!owner||owner===1||owner===31)return null;
      const [x,y]=to.players[owner];
      if(to.challenged)return field(owner,'board-battle',4.2);
      if(carrier&&Math.hypot(x-to.players[carrier][0],y-to.players[carrier][1])<90)
        return field(owner,'poke-check',2.8);
      return Math.min(x,800-x)<260?field(owner,'cut',4):field(owner,'cross-pass',3.1);
    }
    case 'chase':case 'close':case 'pin':case 'loose':{
      const point=to.players[owner]||[to.puck.x,to.puck.y];
      const id=nearest(point,to.kind==='pin'||from.kind==='pin'?[5,8]:[4,9]);
      return to.kind==='chase'?field(id,'chase',5.3,0):
        to.kind==='pin'||from.kind==='pin'?field(id,'board-battle',4.2):field(id,'poke-check',2.8);
    }
    case 'pickup':return owner?field(owner,'chase',6.3):null;
    default:return null;
  }
}
function accent({key,hit,role},t,keeper=false){
  const time=hit+(t-.62)*2.35;
  const weight=bell(t,0,.28,.7,1);
  const local={bell:(...args)=>bell(...args)*weight*(keeper ? .48 : .8)};
  if(keeper){
    const parts={};
    for(const k of ['body','core','mitt','stick','left-pad','right-pad'])parts[k]={style:{transform:''}};
    plays[key].keeper(time,parts,local);
    return Object.fromEntries(Object.entries(parts).map(([k,p])=>[k,p.style.transform]));
  }
  const q={body:'',core:'',lead:'',foot:'',head:'',stick:''};
  plays[key].pose(time,role,q,local);
  // Drop and stick compensation are paired. The live stride already handles
  // both, so take only the lean and turn of the head on a low interception.
  if(q.body)return {core:q.core,head:q.head};
  return {core:q.core,head:q.head,foot:q.foot,lead:q.lead};
}
return {create,contest,accent};
})();
