// Measure each new question in the existing coach view without completing it.
// coach-program.cjs covers the actual sequence, answers, scores and recovery.
const {chromium,webkit}=require('playwright');
const {mockVoice}=require('./preparation.cjs');
const assert=require('node:assert/strict');
const root=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
function inspect(){
  let count=0,audio=0;
  const bad=[],seen=new Set();
  for(const [section,themes] of CoachBook.sections){
    for(const theme of themes.slice(0,-1))for(const lesson of theme.lessons){
      for(const card of LessonCards.prepare(lesson.cards,shuffle)){
        const [prompt,key,,m]=card;
        if(seen.has(m.taskId))throw Error(m.taskId);
        seen.add(m.taskId);count++;
        for(const reading of m.spoken?[false,true]:[false]){
          if(reading){m.asReading=true;audio++}
          current=0;queue=[card];typed='';
          $('question').textContent=prompt;$('number').textContent='3 / 8';$('feedback').textContent='';
          Activities.show();LessonCards.present(card,true);Activities.markGap();
          const play=$('question').querySelector('.listen');
          if(m.spoken&&!reading){
            play.click();
            if(window.lastSpoken!==m.spoken)throw Error('voice '+m.taskId);
          }
          if(m.spoken&&$('question').textContent.includes(m.spoken)!==reading)throw Error('reading '+m.taskId);
          if(m.kind===4&&Activities.orderGoal(card)!==(m.target?'phrase':prompt.endsWith('?')?'question':'sentence'))
            throw Error('sentence '+m.taskId);
          const buttons=m.kind?[...$('activities').children]:[...$('keys').querySelectorAll('button')];
          if(m.kind&&buttons.some(b=>b.disabled))throw Error('input '+m.taskId);
          if(m.kind&&m.kind!==4&&!buttons.some(b=>b.textContent===key))throw Error('key '+m.taskId);
          const els=[$('question'),$('help'),...buttons];if(play)els.push(play);
          for(const el of els){
            const r=el.getBoundingClientRect();
            if(r.left< -1||r.right>innerWidth+1||r.top< -1||r.bottom>innerHeight+1||
               (el.tagName==='BUTTON'&&(r.height<44||(m.kind&&r.width<44)))){
              bad.push({id:m.taskId,reading,el:el.id||el.textContent.slice(0,15),height:Math.round(r.height),bottom:Math.round(r.bottom),x:Math.round(r.x),right:Math.round(r.right)});break;
            }
          }
        }
      }
    }
  }
  return {count,audio,issues:bad.length,bad:bad.slice(0,10)};
}
(async()=>{
  let failures=0;
  for(const engine of [chromium,webkit]){
    const b=await engine.launch();
    try{
      for(const [width,height] of [[1024,768],[768,1024],[390,844]]){
        const page=await b.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
        await page.addInitScript(mockVoice,true);
        await page.goto(new URL('?debug&coach&board',root).href);
        await page.tap('#coachGo');
        await page.waitForFunction(()=>career.training&&!busy&&queue.length===8);
        const report=await page.evaluate(inspect);
        console.log(engine.name(),width,JSON.stringify(report));
        assert.equal(report.count,816);assert.equal(report.audio,198);
        failures+=report.issues;
        await page.close();
      }
    }finally{await b.close()}
  }
  assert.equal(failures,0);
})().catch(e=>{console.error(e);process.exitCode=1});
