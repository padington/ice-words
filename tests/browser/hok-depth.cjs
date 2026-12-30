// node tests/browser/hok-depth.cjs [site-root] — isolated pilot profiles, normal motion.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=(process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href)+'?play&debug&hok';

async function play(browser,seed,dir){
  const page=await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
    const now=new Date('2025-01-01T00:00:00Z');
    await page.clock.install({time:now});await page.clock.pauseAt(new Date(+now+60000));
    await page.goto(url);await page.waitForSelector('#hokBoard[open]');
    // Seed just the match draw; exercise actual answers, not fabricated frames.
    await page.evaluate(seed=>{
      const original=crypto.getRandomValues;
      crypto.getRandomValues=a=>{a[0]=seed;return a};
      try{$('hokGo').click()}finally{crypto.getRandomValues=original}
    },seed);
    await page.waitForSelector('#figures .iw-skater');
    const scales=await page.evaluate(dir=>{
      const figures=$('figures'),disk=$('disk'),team=[...figures.children];
      const heads=team.filter(g=>!g.querySelector('.iw-mitt')).map(g=>({
        head:g.querySelector('.iw-head'),id:g.querySelector('.iw-number').textContent
      }));
      if(heads.length!==10)throw Error('Expected ten field players');
      const tally=window.depthAudit={pass:0,shot:0,first:{},bad:null};
      let prev=PuckEngine.snapshot();
      function tick(){
        const s=PuckEngine.snapshot(),dx=s.x-prev.x;prev=s;
        if((s.phase==='pass'||s.phase==='shot')&&Math.abs(dx)>.01){
          const p=$('dribble').querySelector('use').getBoundingClientRect();
          for(const {head,id} of heads){
            const h=head.getBoundingClientRect();
            if(Math.abs(p.x+p.width/2-h.x-h.width/2)>=h.width*.37 ||
               Math.abs(p.y+p.height/2-h.y-h.height/2)>=h.height*.36)continue;
            const hit={answer:current+1,id,x:s.x,y:s.y,dx,phase:s.phase,layer:s.layer};
            const behind=disk.parentNode.compareDocumentPosition(figures)&Node.DOCUMENT_POSITION_FOLLOWING;
            if(!behind||!['field','net'].includes(s.layer))tally.bad??=hit;
            if(dx*dir>0){tally[s.phase]++;tally.first[s.phase]??=hit}
          }
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
      const inverse=$('ice').getCTM().inverse();
      return [...team,disk].map(g=>{
        const m=inverse.multiply(g.getCTM()),[x,y]=visuals.unproject(m.e,m.f);
        return Math.abs(m.a/(visuals.project(x+1,y)[0]-visuals.project(x,y)[0]));
      });
    },dir);
    assert.equal(scales.length,13);
    assert.ok(scales.every(s=>Math.abs(s-.88)<.001),`pilot scale: ${scales}`);
    for(let i=0;i<19;i++){
      const word=await page.evaluate(()=>queue[current][1]);
      if(dir<0)await page.keyboard.press(word[0]==='x'?'z':'x');
      for(const c of word){await page.keyboard.press(c);await page.clock.runFor(40)}
      for(let n=0;n<12;n++){
        await page.clock.runFor(320);
        if(await page.evaluate(i=>!busy&&current===i+1,i))break;
      }
      assert.deepEqual(errors,[]);
      const a=await page.evaluate(()=>({current,...depthAudit}));
      assert.equal(a.current,i+1,'answer did not advance');
      assert.equal(a.bad,null,JSON.stringify({seed,dir,bad:a.bad}));
      if(a.pass&&a.shot)break;
    }
    return await page.evaluate(()=>depthAudit);
  }finally{await page.close()}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{
      for(const dir of [1,-1]){
        let pass=0,shot=0;
        for(const seed of [123,3,17]){
          const a=await play(browser,seed,dir);
          console.log(engine.name(),{seed,dir},JSON.stringify(a));
          pass+=a.pass;shot+=a.shot;
          if(pass&&shot)break;
        }
        assert.ok(pass&&shot,`missing actual crossing dir=${dir} pass=${pass} shot=${shot}`);
      }
    }finally{await browser.close()}
  }
})();
