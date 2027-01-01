// NODE_PATH=<playwright node_modules> node tests/browser/hok-save.cjs
const {webkit} = require('playwright');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');

async function check() {
  const browser = await webkit.launch();
  try {
    const page = await browser.newPage({reducedMotion:'no-preference'});
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(require.resolve('../../index.html')).href+'?play&debug&hok');
    await page.click('#hokGo');
    await page.waitForSelector('#figures .iw-mitt');
    // Also works on the isolated module before index.html wires it in.
    if (await page.evaluate(()=>typeof HokSave === 'undefined')) {
      await page.addScriptTag({path:require.resolve('../../hockey/match/hok-save.js')});
    }
    const results = await page.evaluate(()=>{
      const ice = document.querySelector('#ice');
      const team = [...document.querySelector('#figures').children];
      if (team.length!==12) throw Error('Expected a full 5×5 rink');
      return team.filter(g=>g.querySelector('.iw-mitt')).map(g=>{
        const names = ['body','core','stick','blade','foot','lead','left-pad','right-pad','mitt'];
        const j = Object.fromEntries(names.map(k=>[k,g.querySelector('.iw-'+k)]));
        const frame = j.body.parentNode.getCTM().inverse().multiply(ice.getCTM());
        function point(node,x,y) {
          const hit = new DOMPoint(x,y).matrixTransform(ice.getCTM().inverse().multiply(node.getCTM()));
          const p = hit.matrixTransform(frame);
          return [p.x,p.y];
        }
        function read() {
          return {blade:point(j.blade,36,3),mitt:point(j.mitt,31,-15),
            torso:point(j.core,0,-18),lead:point(j.lead,15,4),
            left:point(j['left-pad'],-13,0),right:point(j['right-pad'],13,0)};
        }
        function sample(t,mode) { HokSave.pose(j,t,mode); return read(); }
        const rest = sample(0,'pad');
        j.mitt.style.transform = 'translate(7px,-11px) rotate(-35deg)';
        const outlet = read();
        const step = sample(.22,'catch'), high = sample(.62,'catch');
        const end = sample(1,'catch'), restart = sample(0,'pad');
        const low = sample(.62,'pad');
        const replay = sample(.62,'catch');
        for (let i=0;i<=60;i++) {
          const {blade} = sample(i/60,'pad');
          if (Math.abs(blade[1]-rest.blade[1])>.01) throw Error('Blade left the ice');
        }
        const back = read();
        return {rest,outlet,step,high,end,restart,low,replay,back,
          residue:names.filter(k=>j[k].style.transform)};
      });
    });
    assert.equal(results.length,2);
    for (const {rest,outlet,step,high,end,restart,low,replay,back,residue} of results) {
      assert.ok(step.lead[1]<rest.lead[1]-2);
      assert.ok(low.torso[1]>rest.torso[1]+12);
      assert.ok(low.right[0]-low.left[0]>rest.right[0]-rest.left[0]+40);
      assert.ok(high.mitt[1]<low.mitt[1]-2 && high.mitt[0]>low.mitt[0]+10);
      assert.deepEqual(end,outlet);
      assert.deepEqual(restart,rest);
      assert.deepEqual(replay,high);
      assert.deepEqual(back,rest);
      assert.deepEqual(residue,[]);
    }
    assert.deepEqual(errors,[]);
    console.log('WebKit: both keepers, step, pads, blade, catch, outlet and replay OK');
  } finally { await browser.close(); }
}
check().catch(e=>{console.error(e);process.exitCode=1});
