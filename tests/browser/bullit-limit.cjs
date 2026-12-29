// Run with Playwright installed: node tests/browser/bullit-limit.cjs
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
  for(const engine of [webkit,chromium]){
    const browser=await engine.launch();
    try{
      const p=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768}});
      p.setDefaultTimeout(6000);
      const errors=[];p.on('pageerror',e=>errors.push(e.message));
      await p.goto(pathToFileURL(require.resolve('../../index.html')).href+'?play');
      await p.getByRole('button',{name:'Буллит',exact:true}).tap();
      const sizes=await p.evaluate(()=>{
        const sizes=new Set();
        const random=Math.random;
        for(const value of [0,.5,.999]){
          Math.random=()=>value;
          start(4,false,true);
          if(total!==queue.length||total<2||total>4||queue.some(t=>t[3]?.kind===5))throw Error('Invalid bullit');
          sizes.add(total);
        }
        Math.random=random;
        return [...sizes].sort();
      });
      assert.deepEqual(sizes,[2,3,4]);
      await p.evaluate(()=>{
        topic=1;start(4,false,true);
        queue=[['Фраза','one two three',''],['Собери','we can skate','',{kind:4,options:['skate','can','we']}]];
        total=2;ask();
      });
      await p.keyboard.type('one ');
      await p.reload();
      assert.deepEqual(await p.evaluate(()=>[total,step,current,typed]),[2,0,0,'one ']);
      await p.keyboard.type('two three');
      await p.waitForFunction(()=>current===1&&!busy);
      for(const word of ['we','can','skate']){
        assert.equal(await p.evaluate(()=>step),1);
        await p.locator('#activities button').filter({hasText:word}).first().tap();
      }
      await p.waitForSelector('#summary[open]');
      assert.deepEqual(await p.evaluate(()=>[step,total,scoring.summary().answers]),[2,2,2]);
      const migrated=await p.evaluate(()=>{
        start(4,false,true);
        const old=club.matches[recordKey()];
        old.queue=Array(5).fill(['Фраза','one two','']);old.step=9;old.current=4;old.typed='one ';
        old.score.stats.total=82;
        const before=starBalance();start(4);start(4);
        return [step,total,typed,starBalance()-before];
      });
      assert.deepEqual(migrated,[0,2,'one ',0]);
      assert.deepEqual(errors,[]);console.log(engine.name(),sizes,'OK');
    }finally{await browser.close()}
  }
})();
