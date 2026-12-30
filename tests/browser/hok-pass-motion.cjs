// Standalone joint test: node tests/browser/hok-pass-motion.cjs [site-root]
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
(async()=>{
  for(const engine of [webkit,chromium]){
    const b=await engine.launch();
    try{
      const p=await b.newPage({viewport:{width:1024,height:768},reducedMotion:'no-preference'});
      await p.goto(url+'?play&debug&hok');await p.click('#hokGo');await p.waitForSelector('#figures .iw-skater');
      const results=await p.evaluate(()=>{
        const team=[...$('figures').children], inv=$('ice').getCTM().inverse();
        return [9,8].map(id=>{
          const g=team.find(el=>+el.querySelector('.iw-number').textContent===id);
          const blade=g.querySelector('.iw-blade'),dir=id===9?1:-1;
          const base=visuals.skatePose({side:1,contact:0,lift:0,crouch:0,dip:0,sway:0,lean:0,rise:.5,turn:0});
          function sample(role,t){
            const parts={...base};HokPassMotion.pose(parts,t,role);
            for(const k of Object.keys(base)){
              const v=parts[k];
              if(!v.startsWith(base[k])||!CSS.supports('transform',v))throw Error(k+': '+v);
              if((t===0||t===1)&&v!==base[k])throw Error('residual pose');
              g.querySelector('.iw-'+k).style.transform=v;
            }
            const pt=new DOMPoint(36,3).matrixTransform(inv.multiply(blade.getCTM()));
            return pt.x*dir;
          }
          const send=t=>sample('sender',t),take=t=>sample('receiver',t);
          const rest=send(0),load=send(.15)-rest,release=send(.26)-rest,follow=send(.35)-rest;
          send(1);take(0);
          const reach=take(.86)-rest,give=take(.94)-rest;
          take(1);
          if(!blade.isConnected||team.some(el=>!el.isConnected))throw Error('rig replaced');
          return {id,load,release,follow,reach,give};
        });
      });
      console.log(engine.name(),results);
      for(const r of results){
        assert.ok(r.load < -8 && r.release>0 && r.follow>r.release,'load → release → follow');
        assert.ok(r.reach>4 && r.give < -3,'reach → cushion');
      }
    }finally{await b.close()}
  }
})();
