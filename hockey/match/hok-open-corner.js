'use strict';

// Attack k=5: sell the near post, cross to the opposite wing, finish first time.
// Each step is one answer. The caller owns turnovers, saves and the score.
const HokOpenCorner = (() => {
  const lines = typeof module!=='undefined' ? require('./hok-lines.js') : HokLines;
  const slide = typeof module!=='undefined' ? require('./hok-slide.js') : HokSlide;
  const mate = {9:4,4:9,8:5,5:8}, marker = {9:8,8:9,4:5,5:4};

  // Minimum separation between two moving points over a complete segment.
  function gap(a,b,c,d) {
    const x=a[0]-c[0], y=a[1]-c[1];
    const dx=b[0]-d[0]-x, dy=b[1]-d[1]-y;
    const u=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy||1)));
    return Math.hypot(x+u*dx,y+u*dy);
  }
  function clear(from,to) {
    const a=from.players,b=to.players,dir=to.direction;
    const tip=f=>{
      if(f.puck.owner===null)return [f.puck.x,f.puck.y];
      const [x,y]=f.players[f.puck.owner];
      return [x+32*dir,y+3];
    };
    const start=tip(from),end=tip(to);
    for(const id of lines.ids) {
      const [x,y]=a[id],[u,v]=b[id];
      if(u< -50||u>850||v<68||v>254)return false;
      const left=Math.min(x,u),right=Math.max(x,u);
      if(Math.min(y,v)<=188&&Math.max(y,v)>=92&&
         ((left<=70&&right>=10)||(right>=730&&left<=790)))return false;
      for(const other of lines.ids)if(other<id&&gap(a[id],b[id],a[other],b[other])<54)return false;
      if(id!==from.puck.owner&&id!==to.puck.owner&&gap(start,end,a[id],b[id])<32)return false;
    }
    return true;
  }

  function open(ice) {
    const owner=ice?.puck?.owner;
    if(![4,9,5,8].includes(owner)||ice.puck.anchor!=='blade'||!['pass','carry'].includes(ice.kind)||ice.rim)return null;
    const home=lines.isHome(owner), direction=home?1:-1, possession=home?'home':'away';
    const start=ice.players;
    if(ice.possession!==possession||!lines.ids.every(id=>{
      const p=start?.[id];
      return Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
    }))return null;
    const forward=x=>home?x:800-x;
    const receiver=mate[owner], keeper=home?31:1, rear=home?1:31;
    const x=forward(start[owner][0]), near=Math.sign(start[owner][1]-140);
    if(x<550||x>590||!near||near*(start[receiver][1]-140)>-20)return null;
    const point=(depth,lane)=>[forward(depth),140+near*lane];
    const frame=(kind,players,id,hint)=>({kind,players,direction,possession,zone:home?'rival':'own',
      puck:{owner:id,anchor:'blade'},hint});
    const formation=i=>{
      const players={};
      // Keep every existing shirt on its side of the boards, including the
      // far keeper. Never rebuild the support line on a change of carrier.
      for(const id of lines.ids.filter(lines.isSupport)) {
        const [u,v]=start[id];
        players[id]=[u+direction*(i+1)*(forward(u)>650?-3:5),v];
      }
      players[rear]=[start[rear][0]+direction*2*(i+1),start[rear][1]+near*[3,1,-2][i]];
      players[owner]=point([550,562,570][i],[54,52,49][i]);
      players[receiver]=point([552,604,609][i],[-58,-31,-28][i]);
      players[marker[owner]]=point([623,625,627][i],near>0?95:71);
      players[marker[receiver]]=point((near>0?[642,652,658]:[639,634,630])[i],near>0?-71:-96);
      players[keeper]=point([690,687,685][i],30);
      return players;
    };
    const draw=frame('commit',formation(0),owner,home?'Стяни вратаря к ближней штанге':'Прикрой ближний угол');
    const pass=frame('pass',formation(1),receiver,home?'Пас по диагонали на пустой угол':'Перекрой диагональный пас');
    pass.slide=slide.pass(draw,pass);
    // Keep the goalie on the passer's side until release. Match HokSlide's
    // actual shot pose so the next segment cannot teleport him across the net.
    const shot=slide.track({kind:'shot',direction,players:formation(2),possession:null,
      zone:pass.zone,puck:{owner:null,x:forward(654),y:140+pass.slide*26},
      hint:home?'Бросай в касание!':'Блокируй бросок в касание',oneTouch:true,slide:pass.slide});
    pass.players[keeper][1]=shot.players[keeper][1];
    if(!clear(ice,draw)||!clear(draw,pass)||!clear(pass,shot))return null;
    return {owner,receiver,direction,frames:[draw,pass,shot]};
  }
  function step(plan,index) {
    if(!Number.isInteger(index)||index<0||index>2)return null;
    return plan?.frames?.[index]??null;
  }
  return {open,step};
})();
if(typeof module!=='undefined')module.exports=HokOpenCorner;
