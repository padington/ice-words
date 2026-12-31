// Unmocked MP3 decoding + actual touch path. No game speech API, no autoplay.
// node tests/browser/recordings.cjs [staged or live URL]
const {webkit,chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const url=process.argv[2]||pathToFileURL(require.resolve('../../index.html')).href;
const root=path.resolve(__dirname,'../..');

async function verify(engine){
  const b=await engine.launch();
  try{
    const page=await b.newPage({viewport:{width:1024,height:768},hasTouch:true,reducedMotion:'reduce'});
    const requests=[],errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('request',r=>{if(r.url().includes('.mp3'))requests.push(r.url())});
    page.setDefaultTimeout(15000);
    await page.addInitScript(()=>{
      window.sounds=[];
      for(const key of ['speechSynthesis','SpeechSynthesisUtterance'])
        Object.defineProperty(window,key,{get(){sounds.push('unexpected Web Speech');return undefined}});
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){
        this.muted=true; // Measure decoding, not speaker volume.
        for(const name of ['playing','ended','error'])this.addEventListener(name,()=>sounds.push(name));
        return play.call(this);
      };
    });
    await page.goto(url);
    await page.tap('#plaza [data-id="0"]');await page.tap('#coachGo');
    for(let i=0;i<2;i++){
      await page.waitForFunction(i=>current===i&&!busy&&!$('coach').open,i);
      const answer=await page.evaluate(()=>queue[current][1]);
      await page.locator('#activities button:enabled').getByText(answer,{exact:true}).first().tap();
    }
    const listen=page.locator('#question .listen'), choices=page.locator('#activities button:enabled');
    await listen.waitFor();
    assert.equal(await choices.count(),0);
    assert.deepEqual(requests,[]);
    const [src,tracks]=await page.evaluate(()=>[ListeningTracks[queue[current][3].spoken],Object.values(ListeningTracks)]);
    assert.ok(src);assert.equal(await page.evaluate(()=>sounds.length),0);
    await listen.tap();await page.waitForFunction(()=>sounds.includes('playing'));
    assert.equal(await choices.count(),0);
    await choices.first().waitFor();
    assert.match(await listen.innerText(),/Ещё раз/);
    await listen.tap();await page.waitForFunction(()=>sounds.filter(x=>x==='ended').length===2);
    assert.deepEqual(await page.evaluate(()=>sounds),['playing','ended','playing','ended']);
    assert.ok(requests.length&&requests.every(file=>file===new URL(src,url).href));
    // Decode every payload, including the local-only authored recordings.
    // File mode supplies bytes from disk; HTTP mode exercises the site's MP3 responses.
    const local=url.startsWith('file:');
    if(local){
      const js=fs.readFileSync(path.join(root,'tools/course-tracks.js'),'utf8');
      tracks.push(...Object.values(JSON.parse(js.split('/* tracks */')[1])));
    }
    await page.evaluate(()=>{window.decoder=new AudioContext()});
    for(let start=0;start<tracks.length;start+=6){
      const batch=tracks.slice(start,start+6).map(file=>({
        file,data:local?fs.readFileSync(path.join(root,file)).toString('base64'):null
      }));
      await page.evaluate(async clips=>Promise.all(clips.map(async({file,data})=>{
        const bytes=data?Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer:await (await fetch(file)).arrayBuffer();
        const sound=await decoder.decodeAudioData(bytes);
        const samples=sound.getChannelData(0);
        let sum=0,peak=0;
        for(const s of samples){sum+=s*s;peak=Math.max(Math.abs(s),peak)}
        if(!(sound.duration>.25&&sound.duration<16&&peak>.05&&peak<=1&&sum/samples.length>.00008))
          throw Error(file+': invalid or quiet '+sound.duration+'s, peak '+peak);
      })),batch);
    }
    await page.evaluate(()=>decoder.close());
    assert.deepEqual(errors,[]);
    console.log(engine.name(),'plaza → first listen → replay; decoded',tracks.length,'non-silent MP3s');
  }finally{await b.close()}
}
(async()=>{for(const engine of [webkit,chromium])await verify(engine)})().catch(e=>{console.error(e);process.exitCode=1});
