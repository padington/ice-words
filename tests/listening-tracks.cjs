const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createHash}=require('node:crypto');
const test=require('node:test'),assert=require('node:assert/strict');
const {inventory,localLines}=require('../tools/listening-lines.cjs');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const publicLines=inventory(),publicSet=new Set(publicLines.map(x=>x.text));
const extra=new Set(localLines().filter(x=>!publicSet.has(x)));
const context={window:{}};
for(const [file,folder,expected] of [
  ['training/listening/tracks.js','training/audio',publicSet],
  ['tools/course-tracks.js','tools/course-audio',extra]
]){
  test('pre-recorded speech: exact texts, content addresses, no stale or empty files: '+folder,()=>{
    vm.runInNewContext(read(file),context);
    const tracks=context.window.ListeningTracks;
    const lines=Object.keys(tracks).filter(key=>tracks[key].startsWith(folder+'/'));
    assert.deepEqual(new Set(lines),expected);
    const names=new Set();
    for(const line of lines){
      const name=path.basename(tracks[line]);
      const audio=fs.readFileSync(path.join(root,folder,name));
      assert.ok(audio.length>3500&&audio.length<225000,line);
      assert.equal(tracks[line],folder+'/'+createHash('sha256').update(audio).digest('hex').slice(0,16)+'.mp3',line);
      names.add(name);
    }
    assert.equal(names.size,lines.length,'different lines cannot share a recording');
    assert.deepEqual(new Set(fs.readdirSync(path.join(root,folder)).filter(x=>x.endsWith('.mp3'))),names);
  });
}
test('coverage includes old hands, all 10 sections, free play, mix and pictures',()=>{
  const counts={};
  for(const {id,section} of publicLines){
    assert.ok(id);
    counts[section]=(counts[section]||0)+1;
  }
  assert.deepEqual(counts,{coach:252,legacy:6,free:91,pictures:5,words:393});
  const html=read('index.html');
  assert.ok(html.indexOf('training/listening/tracks.js?v=dev')>=0);
  assert.ok(html.indexOf('training/listening/tracks.js')<html.indexOf('training/lessons/lesson.js'));
  assert.doesNotMatch(html,/course-tracks|course-audio/);
  assert.doesNotMatch(read('training/lessons/lesson.js')+read('training/exercises/game.js'),/speechSynthesis|SpeechSynthesisUtterance|LessonCards\.speak/);
});

test('word hints: never spell out the whole answer or read a fragment, command or listening solution',()=>{
  const {word,mask}=require('../training/exercises/word-hint.js');
  for(const [target,visible] of [['I','_'],['is','i_'],['cat','ca_'],['lion','li__'],['elephant','ele_____']]){
    assert.equal(mask(target),visible);
    assert.equal(word(['',target]),target.toLowerCase());
    assert.ok(publicSet.has(word(['',target])));
  }
  for(const card of [['__asses','gl'],['d_g','o'],['','two','',{spoken:'Two cats.'}],['','Anna','',{kind:5}],['','we skate']]){
    assert.equal(word(card),undefined);
  }
});

test('golden rule: no browser speech synthesis in any game or local course script',()=>{
  const files=new Set(['tools/course-runtime.js']);
  for(const html of ['index.html','skating.html','season.html','animations.html','puck-lab.html','reset.html']){
    files.add(html);
    for(const [,file] of read(html).matchAll(/<script src="([^"?]+)/g))files.add(file);
  }
  for(const file of files)assert.doesNotMatch(read(file),/speechSynthesis|SpeechSynthesisUtterance/i,file);
});
