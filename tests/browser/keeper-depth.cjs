// The glove behind #4 at the end of the wrap used to cover his face.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require.resolve('../../index.html')).href+'?play';
async function check(engine){
  const browser=await engine.launch();
  try{
    for(const width of [390,1024]){
      const page=await browser.newPage({viewport:{width,height:800}});
      await page.goto(url);
      await page.addStyleTag({content:'#figures *{pointer-events:visiblePainted!important}'});
      const r=await page.evaluate(()=>{
        const generate=Attack.generate;
        Attack.generate=()=>generate(7,{version:2,seed:2,last:-1,previous:0,finisher:0,force:7});
        topic=2;start(0,false,true);stopPressure();
        const runner=actors['blue-0'],keeper=actors.goalie;
        const inFront=()=>!!(keeper.compareDocumentPosition(runner)&Node.DOCUMENT_POSITION_FOLLOWING);
        const far=inFront();
        for(const g of Object.values(actors))g.style.transitionDuration='0ms';
        step=1;drawOpening(true);
        const head=runner.querySelector('.iw-head'),mitt=keeper.querySelector('.iw-mitt');
        const rect=head.getBoundingClientRect();let shared=0,hidden=0;
        for(let i=1;i<16;i++)for(let j=1;j<16;j++){
          const hits=document.elementsFromPoint(rect.left+rect.width*i/16,rect.top+rect.height*j/16);
          const face=hits.findIndex(n=>head.contains(n)),glove=hits.findIndex(n=>mitt.contains(n));
          if(face>=0&&glove>=0){shared++;if(glove<face)hidden++}
        }
        const disk=runner.getCTM().inverse().multiply($('dribble').getCTM());
        return {start:far,near:inFront(),shared,hidden,number:attack.numbers[0],contact:[disk.e,disk.f],phase:PuckEngine.snapshot().phase};
      });
      console.log(engine.name(),width,r);
      assert.equal(r.number,4);assert.equal(r.start,false);
      assert.ok(r.shared>0);assert.equal(r.hidden,0);assert.equal(r.near,true);
      assert.equal(r.phase,'carry');assert.ok(Math.abs(r.contact[0]+31)<.1&&Math.abs(r.contact[1]+4.65)<.1);
      await page.close();
    }
  }finally{await browser.close()}
}
Promise.all([chromium,webkit].map(check));
