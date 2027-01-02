// All thirteen breakouts: same stick on resume, one flight, goal only across the line.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(engine){
  const b=await engine.launch();
  try{
    const p=await b.newPage({reducedMotion:'reduce',viewport:{width:1024,height:768}});
    await p.goto(url+'#two-on-one');
    const results=await p.evaluate(()=>{
      const show=showDefenseDemo,full=PuckEngine.fullRink;
      let view,disc;
      window.showDefenseDemo=(...args)=>view=show(...args);
      PuckEngine.fullRink=(d,...args)=>{disc=d;return full(d,...args)};
      function open(i,shooting){
        document.getElementById('figures').replaceChildren();
        return Defense.open(i,0,()=>{},{free:true,shooting,order:orderSkaters});
      }
      const light=()=>Number(document.querySelector('#awayGoal .iw-light').getAttribute('opacity'));
      return Array.from({length:13},(_,i)=>{
        const stop=open(i,false);
        stop.result(false);
        const last=disc;
        stop.cancel();
        const play=open(i,true);
        play.approach(true,()=>{});
        if(Math.hypot(disc.x-last.x,disc.y-last.y)>.01||light())throw Error('bad seam '+i);
        const phases=new Set();
        let prev=disc,crossing;
        for(let t=view.breakout+.01;t<view.end;t+=.01){
          view.render(t);
          if(Math.hypot(disc.x-prev.x,disc.y-prev.y)>12)throw Error('jump '+i+' '+t);
          if((disc.phase==='goal')!==(disc.x>=730))throw Error('early goal '+i);
          if(!crossing&&disc.x>=730)crossing=disc.y;
          phases.add(disc.phase);prev=disc;
        }
        play.result(false);
        const goal=disc.x>730&&light()>0;
        play.cancel();
        return [[...phases],crossing>92&&crossing<188,goal,light()];
      });
    });
    for(const [i,result] of results.entries())assert.deepEqual(result,[['carry','shot','goal'],true,true,0],String(i));
    console.log(engine.name(),results.length,'breakouts OK');
  }finally{await b.close()}
}
Promise.all([chromium,webkit].map(check));
