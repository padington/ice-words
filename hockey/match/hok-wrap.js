'use strict';
// Drill 8, played from the current draw. Left attack mirrors coordinates, not the rink.
const HokWrap=(()=>{
  const home=['Войди в зону по флангу','Уйди к лицевой','Заведи шайбу за ворота','Выкатись к штанге','Отдай пас на пятак'];
  const away=['Встреть на фланге','Закрой лицевую','Следи за игроком за воротами','Закрой ближнюю штангу','Перекрой пас на пятак'];
  const point=(dir,x,y)=>[dir===1?x:800-x,y];
  const lane=[[550,138],[722,68],[802,140],[706,233],[641,204]];
  const prompt=(dir,k)=>(dir===1?home:away)[k];
  function step(ice,k,dir){
    const players={...ice.players},right=dir===1;
    const [lead,check,slot,guard,goalie]=right?[9,8,4,5,31]:[8,9,5,4,1];
    const place=(id,x,y)=>players[id]=point(dir,x,y);
    const [x,y]=lane[k];
    place(lead,x,y);place(check,x+64,y);
    place(slot,502+16*k,201-k*4);place(guard,577+14*k,198-k*6);
    place(goalie,706,[140,126,138,157,150][k]);
    // Keep the boards open and leave an outlet for the return pass.
    const [rear,low,high,wide,trail,back]=right?[2,3,7,14,12,6]:[6,12,14,7,3,2];
    place(rear,241+6*k,right?223:78);place(low,326+6*k,right?246:72);
    place(high,365+6*k,right?76:245);
    if(right){
      place(trail,451+4*k,70);place(back,530+4*k,71);
      place(wide,[657,678,642,576,540][k],254);
    }else{
      place(wide,468+4*k,74);
      place(trail,538+4*k,251);place(back,[657,678,642,610,633][k],254);
    }
    return {players,owner:k===4?slot:lead,kind:k===4?'pass':'carry'};
  }
  // Same spline as attack.js. Pass through the outer corners before crossing
  // the goal line, including when an interrupted rush retreats from the net.
  function path(a,b,dir,k,u){
    if(k===1)return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*(1-(1-u)**3)];
    const shift=dir===1?a[0]-lane[k-1][0]:800-a[0]-lane[k-1][0];
    const knots=k===2?[[778,68],[799,94]]:[[799,191],[775,228]];
    const p=[a,...knots.map(([x,y])=>point(dir,x+shift,y)),b];
    const f=u*3,i=Math.min(2,Math.floor(f)),t=f-i;
    const l=p[Math.max(0,i-1)],m=p[i],n=p[i+1],r=p[Math.min(3,i+2)];
    return m.map((v,j)=>v+.5*t*(n[j]-l[j]+t*(2*l[j]-5*v+4*n[j]-r[j]+t*(3*v-3*n[j]+r[j]-l[j]))));
  }
  return {step,path,prompt};
})();
if(typeof module!=='undefined')module.exports=HokWrap;
