const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const markdown = dir => fs.readdirSync(path.join(root, dir)).filter(f => f.endsWith('.md')).sort();

// Intentionally narrow YAML subset: reject rather than silently skip unknown entries.
function roles(input) {
  const lines = input.split(/\r?\n/).filter(line => line.trim() && !line.startsWith('#'));
  assert.equal(lines.shift(), 'roles:');
  assert.ok(lines.length > 0 && lines.length % 3 === 0, 'expected complete role records');
  const ids = new Set();
  for (let i = 0; i < lines.length; i += 3) {
    const id = /^  - id: ([a-z][a-z0-9-]*)$/.exec(lines[i])?.[1];
    assert.ok(id, `bad role: ${lines[i]}`);
    assert.ok(!ids.has(id), `duplicate role: ${id}`);
    ids.add(id);
    assert.match(lines[i+1], /^    evidence: (git|history|defined)$/);
    assert.equal(lines[i+2], `    card: ${id}.md`);
  }
  return [...ids];
}

function checkLinks(file, text) {
  for (const [,href] of text.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^https?:\/\//.test(href)) continue;
    const target = path.resolve(root, path.dirname(file), href.split('#')[0]);
    assert.ok(target.startsWith(root + path.sep) && fs.existsSync(target), `${file}: broken link ${href}`);
  }
}

test('role registry, cards and wiki index agree', () => {
  const ids = roles(read('agents/registry.yaml'));
  for (const required of ['main','knowledge','release']) assert.ok(ids.includes(required), required);
  assert.deepEqual(ids.map(id => id + '.md').sort(), markdown('agents'));
  const index = read('wiki/index.md');
  for (const dir of ['agents','wiki']) for (const name of markdown(dir)) {
    const file = `${dir}/${name}`;
    if (file === 'wiki/index.md') continue;
    assert.ok(index.includes(`(${dir === 'agents' ? '../agents/' : ''}${name})`), `not indexed: ${file}`);
    if (dir === 'agents') {
      const card = read(file);
      assert.ok(card.split('\n')[0].endsWith(` · ${name.slice(0,-3)}`), file);
      for (const label of ['Задача','Границы','Источники','Проверка','Согласование']) assert.ok(card.includes(`**${label}`), `${file}: ${label}`);
    } else assert.ok(read(file).includes('(index.md)'), `no way back: ${file}`);
  }
});

test('local inline links point to project files', () => {
  const files = ['AGENTS.md', ...['agents','wiki'].flatMap(dir => markdown(dir).map(name => `${dir}/${name}`))];
  for (const file of files) checkLinks(file, read(file));
});

test('broken links, path escapes, duplicate roles and truncated records fail', () => {
  for (const link of ['missing-article.md', '../../outside']) assert.throws(() => checkLinks('wiki/index.md', `[test](${link})`), /broken link/);
  const entry = '\n  - id: main\n    evidence: git\n    card: main.md';
  assert.throws(() => roles('roles:' + entry + entry), /duplicate role/);
  assert.throws(() => roles('roles:\n  - id: main'), /complete role/);
});

const {modules,owner,check}=require('../tools/module-memory.cjs');
test('each module has instructions, indexed knowledge, evidence and working links',()=>{
  const map=read('wiki/modules.md');
  for(const id of Object.keys(modules)){
    const index=`${id}/wiki/index.md`, rules=`${id}/AGENTS.md`;
    for(const file of [index,rules])assert.ok(map.includes(`(../${file})`),file);
    checkLinks(rules,read(rules));
    assert.ok(read(rules).includes('(wiki/index.md)'));
    const page=read(index);
    for(const section of ['Границы','Требование и решение','Грабли','Проверка'])
      assert.ok(page.includes('## '+section+'\n\n'),`${id}: ${section}`);
    assert.match(page,/\(\.\.\/\.\.\/tests\//);
    assert.match(page,/github\.com\/padington\/ice-words\/issues\/\d+/);
    for(const name of modules[id])assert.ok(page.includes(`(../../wiki/${name}.md)`),`${id}: ${name}`);
    for(const file of markdown(`${id}/wiki`)){
      if(file!=='index.md')assert.ok(page.includes(`(${file})`),`${id}: ${file}`);
      checkLinks(`${id}/wiki/${file}`,read(`${id}/wiki/${file}`));
    }
  }
});

test('all current public scripts and styles have an owner before and after modularization',()=>{
  for(const file of fs.readdirSync(root).filter(f=>/\.html$/.test(f)&&!f.endsWith('.local.html'))){
    if(!fs.statSync(path.join(root,file)).isFile())continue;
    for(const [,asset] of read(file).matchAll(/(?:src|href)="([^"?]+\.(?:js|css))\?v=dev"/g))
      assert.ok(owner(asset),asset);
  }
  assert.equal(owner('hok-flow.js'),'hockey');
  assert.equal(owner('hockey/match/hok-flow.js'),'hockey');
  assert.throws(()=>owner('unmapped.js'),/маршрут/);
});

test('a different module, unrelated page or placeholder cannot cover a change',()=>{
  const files=['defense.js','rewards.js'];
  assert.throws(()=>check(files,[],'Wiki: без изменений — … — …'),/hockey/);
  assert.throws(()=>check(files,['wiki/log.md'],'Wiki: без изменений — причина'),/hockey/);
  assert.throws(()=>check(files,['hockey/wiki/index.md'],''),/shared/);
  assert.throws(()=>check(files,[],'Wiki[shared]: без изменений — только комментарии внутри функций'),/hockey/);
  assert.equal(check(files,['wiki/motion.md'],'Wiki[shared]: без изменений — только комментарии внутри функций').length,2);
  assert.equal(check(files,[],'Wiki: без изменений — только форматирование исходного кода').length,2);
  assert.deepEqual(check(['tests/example.cjs','club/AGENTS.md'],[],''),[]);
});

test('Git gate checks each commit, not a combined diff or a whitespace change',t=>{
  const {execFileSync}=require('node:child_process');
  const cwd=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'ice-memory-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  // pre-push exports the release repository. Isolate both setup and the audit's Git reads.
  const env={PATH:process.env.PATH,HOME:cwd,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null'};
  const audit=base=>execFileSync(process.execPath,['-e',
    "require(process.argv[1]).audit(process.argv[2],'HEAD',process.cwd())",
    require.resolve('../tools/module-memory.cjs'),base],{cwd,env,stdio:'pipe'});
  const git=(...args)=>execFileSync('git',['-c','user.name=Test','-c','user.email=test@example.invalid',
    '-c','core.hooksPath=/dev/null',...args],{cwd,env,stdio:'pipe'});
  function commit(message){git('add','--all');git('commit','-m','test','-m',message)}
  const write=(name,s)=>fs.writeFileSync(path.join(cwd,name),s);
  git('init','-b','main');fs.mkdirSync(path.join(cwd,'wiki'));
  write('wiki/motion.md','rule\n');commit('start');
  write('defense.js','first');write('wiki/motion.md','rule   \n');commit('Wiki: wiki/motion.md');
  write('defense.js','second');write('wiki/motion.md','changed rule\n');commit('updated');
  assert.throws(()=>audit('HEAD~2'),/hockey/);
  audit('HEAD~1');
  git('mv','defense.js','rewards.js');commit('Wiki[hockey]: без изменений — перенос без смены поведения');
  assert.throws(()=>audit('HEAD~1'),/shared/);
});
