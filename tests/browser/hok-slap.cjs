// Seek, interrupt and replay the match rig on all ten live skaters.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(engine){
  const browser=await engine.launch();
  try{
    const page=await browser.newPage({viewport:{width:1024,height:768}});
    await page.goto(url+'?play&debug&hok');await page.click('#hokGo');
    await page.waitForSelector('#figures .iw-skater');
    const rows=await page.evaluate(()=>{
      const team=[...document.querySelector('#figures').children].filter(g=>g.querySelector('.iw-stick')&&!g.querySelector('.iw-mitt'));
      return team.flatMap(g=>[0,2].map(model=>{
        if(model)visuals.fitStick(g,model);
        const joint=k=>g.querySelector('.iw-'+k),blade=joint('blade'),body=joint('body');
        const dir=Math.sign(body.parentNode.getScreenCTM().a);
        const disk=document.createElementNS('http://www.w3.org/2000/svg','g');
        disk.setAttribute('transform',`translate(${36*dir} 3)`);g.append(disk);
        const before=g.innerHTML;
        let worst=0;
        for(const stop of [.32,.48,.63,1]){
          const rig=HokSlap.bind(g,disk,dir);
          for(const t of [.32,.48,.63,1]){
            rig.sample(t);
            const point=(node,x,y,target)=>new DOMPoint(x,y).matrixTransform(target.getScreenCTM().inverse().multiply(node.getScreenCTM()));
            const tip=point(blade,model?51:47,-1,disk);
            if(t===.48)worst=Math.max(worst,Math.hypot(tip.x+dir*13,tip.y+2));
            if(t===.32&&!(dir*tip.x< -65&&tip.y< -20))throw Error('backswing');
            if(t===.63&&!(tip.y< -18&&dir*tip.x> -13))throw Error('follow');
            if(t<1){
              const arms=body.querySelectorAll(':scope > g[fill="none"]');
              if(arms.length!==2)throw Error('missing sleeves');
              arms.forEach(({firstElementChild:line},i)=>{
                const a=line.getPointAtLength(0),b=line.getPointAtLength(line.getTotalLength());
                const shoulder=point(line,a.x,a.y,joint('jersey'));
                const hand=point(line,b.x,b.y,joint(i?'grip':'glove'));
                worst=Math.max(worst,Math.hypot(shoulder.x-(i?-15.01:15.01),shoulder.y+34),
                  Math.hypot(hand.x-(i?16:-20),hand.y+(i?9:27)));
              });
            }
            if(t===stop)break;
          }
          rig.restore();
          if(g.innerHTML!==before||blade!==joint('blade')||body!==joint('body'))throw Error('leaked pose');
        }
        disk.remove();return {dir,worst};
      }));
    });
    assert.equal(rows.length,20);assert.equal(new Set(rows.map(r=>r.dir)).size,2);
    const error=Math.max(...rows.map(r=>r.worst));console.log(engine.name(),error);assert.ok(error<.03);
  }finally{await browser.close()}
}
(async()=>{for(const engine of [chromium,webkit])await check(engine)})();
