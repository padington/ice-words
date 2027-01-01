// Run with Playwright installed: node tests/browser/rear-board.cjs
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const base=pathToFileURL(require.resolve('../../index.html')).href;
async function check(p,width){
  const geometry=await p.evaluate(()=>{
    const ice=document.getElementById('ice');
    const wall=ice.querySelector('[fill="url(#iw-boards)"]');
    const top=wall.nextElementSibling;
    const foot=top.nextElementSibling;
    const y=(line)=>line.getPointAtLength(line.getTotalLength()/2).y;
    const width=ice.viewBox.baseVal.width;
    // Check both outer corners as well as the flat centre. Both ends have the same clearance.
    const corners=[top,foot].every((line,i)=>[-91,891].every((x,j)=>{
      const p=line.getPointAtLength(j*line.getTotalLength());
      const [a,b]=visuals.project(x,69,i?0:22);
      return Math.hypot(p.x-a,p.y-b)<.02;
    }));
    return {width,corners,height:y(foot)-y(top),old:visuals.project(400,12)[1]-visuals.project(400,12,11)[1],
      joins:wall.getAttribute('d').startsWith(top.getAttribute('d')),
      front:ice.querySelector('.iw-surface path:last-child').getBBox().y+ice.querySelector('.iw-surface path:last-child').getBBox().height,
      frontY:visuals.project(400,268)[1],clearance:top.getBoundingClientRect().top-ice.getBoundingClientRect().top};
  });
  if(width)assert.equal(geometry.width,width);
  assert.ok(geometry.corners&&geometry.joins&&geometry.clearance>1);
  assert.ok(Math.abs(geometry.height-2*geometry.old)<.02);
  assert.ok(Math.abs(geometry.front-geometry.frontY)<.02);
}
async function battle(p){
  // The puck includes a shadow: use the rubber rim, not the SVG bounding box.
  const outside=await p.locator('#sceneControls + input').evaluate(slider=>{
    const surface=document.querySelector('.iw-surface path:last-child');
    const positions=new Set();
    for(let n=24;n<=55;n++){
      slider.value=n/10;slider.dispatchEvent(new Event('input'));
      const m=surface.getCTM().inverse().multiply(document.getElementById('dribble').getCTM());
      positions.add(Math.round(m.e));
      for(const [x,y] of [[-15,0],[15,0],[0,11]]){
        if(!surface.isPointInFill(new DOMPoint(x,y).matrixTransform(m)))return n/10;
      }
    }
    if(positions.size<2)throw Error('board battle did not advance');
    return null;
  });
  assert.equal(outside,null,'puck outside the near board at '+outside+'s');
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const b=await engine.launch();
    try{
      const errors=[];
      for(const [width,height] of [[768,1024],[1024,768]]){
        const open=async()=>{
          const page=await b.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
          page.on('pageerror',e=>errors.push(e.message));
          page.setDefaultTimeout(8000);
          await page.goto(base+'?play');
          return page;
        };
        const p=await open();
        await check(p,1000);
        await require('../helpers/friendly-entry.cjs')(p);await check(p);
        await p.tap('#cupExit');
        await p.getByRole('button',{name:'Вратарь',exact:true}).tap();await check(p,1000);
        // A friendly is not the championship. Pin a fresh tournament draw
        // in each orientation without mutating an existing match ticket.
        for(const [seed,expected] of [[2,1000],[9,1000]]){
          const league=await open();
          await league.evaluate(()=>{club.records['0:0']=1;persistClub(club)});
          await league.tap('#coachBack');await league.evaluate(()=>{$('coach').close();window.LokoLeague.open(career.show)});
          await league.evaluate(seed=>{
            const draw=Attack.generate;
            Attack.generate=()=>draw(-1,{version:2,seed,force:-1,last:-1,previous:0,finisher:0});
          },seed);
          await league.tap('#league [data-action="play"]');
          await league.waitForFunction(()=>cup?.continuous);
          await check(league,expected);
          await league.close();
        }
        for(const scene of ['attack-demo=0','attack-demo=7','attack-demo=8','defense-demo','board-battle']){
          await p.goto('about:blank');await p.goto(base+'#'+scene);
          await check(p,1000);
          if(scene==='board-battle')await battle(p);
        }
        await p.close();console.log(engine.name(),width,'OK');
      }
      assert.deepEqual(errors,[]);
    }finally{await b.close()}
  }
})();
