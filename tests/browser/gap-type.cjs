// Run with Playwright installed: node tests/browser/gap-type.cjs
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const base=pathToFileURL(require.resolve('../../index.html')).href+'?play';
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{
      const page=await browser.newPage();
      await page.goto(base);
      await page.evaluate(()=>start(4,false,true));
      for(const [width,height] of [[1297,753],[1024,768],[768,1024],[390,844]]){
        await page.setViewportSize({width,height});
        for(const lesson of [0,1,2,3]){
          const result=await page.evaluate(lesson=>{
            const [prompt,,answer,hint,options]=IceLessons.rounds[lesson][1];
            queue[current]=[prompt,answer,hint,{kind:1,lesson,options}];
            ask();
            const mark=document.querySelector('#question .gapMark');
            const text=mark.parentNode;
            const size=node=>parseFloat(getComputedStyle(node).fontSize);
            const before=size(mark);
            Activities.completeGap(answer);
            return {before,after:size(mark),phrase:size(text),button:size($('activities').firstElementChild),
              instruction:size($('action')),overflow:$('challenge').scrollWidth-$('challenge').clientWidth};
          },lesson);
          assert.equal(result.phrase,result.before);
          assert.equal(result.phrase,result.after);
          assert(result.phrase>result.button&&result.phrase>result.instruction);
          assert.equal(result.overflow,0);
        }
        console.log(engine.name(),width,'OK');
      }
    }finally{await browser.close()}
  }
})();
