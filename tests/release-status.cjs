const test=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
test('release status is local, revocable and pinned to a clean task SHA',t=>{
  const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'ice-handoff-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  // Hooks export GIT_DIR and friends. Never let sandbox Git inherit the caller's repository.
  const env={PATH:process.env.PATH,HOME:cwd,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_DIR:path.join(cwd,'.git'),GIT_WORK_TREE:cwd};
  const run=(cmd,...args)=>execFileSync(cmd,args,{cwd,env,encoding:'utf8',stdio:'pipe'}).trim();
  const git=(...args)=>run('git','-c','user.name=Test','-c','user.email=test@example.invalid','-c','commit.gpgsign=false','-c','core.hooksPath=/dev/null',...args);
  const status=(...args)=>JSON.parse(run(process.execPath,require.resolve('../tools/release-status.cjs'),...args)).state;
  const name='task/test/one';
  git('init','-b','release/integration');git('commit','--allow-empty','-m','start');git('branch',name);
  assert.equal(fs.realpathSync(git('rev-parse','--show-toplevel')),fs.realpathSync(cwd));
  const sha=git('rev-parse','HEAD');git('update-ref','refs/remotes/origin/main',sha);
  assert.equal(status('ask',sha,name),'ask');git('switch',name);assert.equal(status(),'ask');
  assert.throws(()=>status('ready','bad'));
  assert.equal(status('ready',sha),'ready');assert.equal(status('hold',sha),'hold');
  fs.writeFileSync(path.join(cwd,'new'),'test');assert.throws(()=>status('ready',sha));
  git('add','new');git('commit','-m','next');assert.equal(status(),'new');
  assert.throws(()=>status('ready',sha));assert.equal(status('ready',git('rev-parse','HEAD')),'ready');
  fs.writeFileSync(path.join(cwd,'arena.js'),'// comment');git('add','arena.js');git('commit','-m','code');
  const missing=git('rev-parse','HEAD');
  assert.throws(()=>status('ready',missing),/app\/wiki/);
  assert.equal(status(),'new');assert.equal(status('hold',missing),'hold');
  git('commit','--amend','-m','code','-m','Wiki[app]: без изменений — добавлен только комментарий');
  assert.equal(status('ready',git('rev-parse','HEAD')),'ready');
});
