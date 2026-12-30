// node tests/browser/hok-slap.cjs — sample the live 5×5 SVG rig in both directions.
const {chromium,webkit} = require('playwright');
const assert = require('node:assert/strict');
const url = require('node:url').pathToFileURL(require.resolve('../../index.html')).href;

async function check(engine) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({viewport:{width:1024,height:768}});
    await page.goto(url+'?play&debug&hok');
    await page.click('#hokGo');
    await page.waitForSelector('#figures .iw-skater');
    await page.addScriptTag({path:require.resolve('../../hok-slap.js')});
    const rows = await page.evaluate(() => {
      const team = [...document.querySelector('#figures').children].filter(g=>g.querySelector('.iw-stick')&&!g.querySelector('.iw-mitt'));
      return team.map(g=>{
        const joint = name => g.querySelector('.iw-'+name);
        const blade = joint('blade');
        const base = visuals.skatePose({side:1,contact:0,lift:0,crouch:0,dip:0,sway:0,lean:0,rise:.5,turn:0});
        const frame = joint('body').parentNode.getScreenCTM();
        const point = (node,x,y) => new DOMPoint(x,y).matrixTransform(frame.inverse().multiply(node.getScreenCTM()));
        function sample(t,role='sender') {
          const parts = {...base};
          HokSlap.pose(parts,t,role);
          for (const key in parts) joint(key).style.transform = parts[key];
          const hook = point(blade,36,3), hip = point(joint('body'),0,0);
          const toe = point(joint('lead'),15,4), rear = point(joint('foot'),-14,1);
          return [hook.x,hook.y,hip.x,hip.y,toe.x,toe.y,rear.y].map(x=>Math.round(x*100)/100);
        }
        const rest=sample(0), back=sample(.32), near=sample(.46), hit=sample(.48), through=sample(.63), end=sample(1);
        const deepest = Math.max(...Array.from({length:49},(_,i)=>sample(i/100)[1]));
        const other = sample(.32,'receiver');
        Object.assign(base,visuals.skatePose({side:-1,contact:0,lift:0,crouch:0,dip:5,sway:-1.25,lean:.55,rise:.5,turn:0}));
        const skating = sample(0), movingHit = sample(.48);
        return {deepest,skating,movingHit,dir:Math.sign(frame.a),rest,back,near,hit,through,end,other,live:blade===joint('blade')&&blade.isConnected};
      });
    });
    console.log(engine.name(),rows.length,rows[0]);
    assert.equal(rows.length,10);
    assert.equal(new Set(rows.map(r=>r.dir)).size,2);
    for (const {deepest,skating,movingHit,rest,back,near,hit,through,end,other,live} of rows) {
      assert.ok(live);
      assert.ok(deepest<=rest[1]+.1);
      assert.deepEqual(movingHit.slice(0,2),skating.slice(0,2));
      assert.deepEqual(other,rest);
      assert.deepEqual(end,rest);
      assert.ok(back[0]<-25 && back[1]<-15 && back[2]<-5 && back[3]>5);
      assert.ok(near[0]<hit[0]-8 && hit[2]>5);
      assert.deepEqual(hit.slice(0,2),rest.slice(0,2));
      assert.ok(through[0]>hit[0]+5 && through[1]<-18 && through[6]<0);
      for (const pose of [back,hit,through]) assert.deepEqual(pose.slice(4,6),rest.slice(4,6));
    }
  } finally { await browser.close(); }
}
(async()=>{for (const engine of [chromium,webkit]) await check(engine)})();
