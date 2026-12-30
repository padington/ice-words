const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
const {spawnSync}=require('node:child_process');
const {pathToFileURL}=require('node:url');

const previousSha='a'.repeat(40), sha='b'.repeat(40);
const profiles=['club-upgrade','depth-acceptance','new-profile','practice-puck','puck-lab','visor-preview'];
const meta=id=>`<meta name="release" content="${id}">`;
function stamp(dir,id){
  for(const page of ['index.html','animations.html'])fs.writeFileSync(path.join(dir,page),meta(id));
}

test('browser-suite: repository contains at least 62 profiles besides visual-gate',()=>{
  const files=fs.readdirSync(path.join(__dirname,'browser'),{withFileTypes:true});
  const count=files.filter(f=>f.isFile()&&f.name.endsWith('.cjs')&&f.name!=='visual-gate.cjs').length;
  assert.ok(count>=62,`Found only ${count} browser profiles`);
});

// Run only the CLI from the repository. Each synthetic profile records its actual invocation.
const stub=`
  const fs=require('node:fs'), path=require('node:path');
  const name=path.basename(__filename,'.cjs'), args=process.argv.slice(2);
  fs.appendFileSync(path.join(__dirname,'started'),name+'\\n');
  if(name==='depth-acceptance')args.push(process.env.ICE_QA_SHA,process.env.ICE_DEPTH_DIR);
  fs.writeSync(1,JSON.stringify([name,...args])+'\\n');
  fs.writeSync(2,'stderr:'+name+'\\n');
`;
function fixture(t,failure=''){
  const cwd=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'ice-suite-test-')));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  const before=path.join(cwd,'old site'), current=path.join(cwd,'new site');
  const browser=path.join(cwd,'tests/browser'), season=path.join(cwd,'season.local.html');
  for(const dir of [before,current,browser,path.join(cwd,'tools')])fs.mkdirSync(dir,{recursive:true});
  fs.copyFileSync(require.resolve('../tools/browser-suite.cjs'),path.join(cwd,'tools/browser-suite.cjs'));
  stamp(before,previousSha);stamp(current,sha);fs.writeFileSync(season,'<html></html>');
  for(const name of [...profiles,'visual-gate'])
    fs.writeFileSync(path.join(browser,name+'.cjs'),stub+(name==='club-upgrade'?failure:''));
  const env={PATH:process.env.PATH,TMPDIR:cwd,TMP:cwd,TEMP:cwd};
  function run(workers){
    const result=spawnSync(process.execPath,['tools/browser-suite.cjs',before,current,String(workers)],
      {cwd,env,encoding:'utf8',timeout:30000});
    assert.ifError(result.error);assert.equal(result.signal,null,result.stderr);
    return result;
  }
  return {cwd,before,current,browser,season,started:path.join(browser,'started'),run};
}

for(const [scenario,workers,failure,code,signal] of [
  ['discovers new profiles and passes the correct arguments',2,'',0,null],
  ['finishes the queue after one failure',1,'process.exitCode=17;',17,null],
  ['reports a signal as a failure',4,"process.kill(process.pid,'SIGTERM');",null,'SIGTERM']
])test('browser-suite: '+scenario,{skip:!!signal&&process.platform==='win32'},t=>{
  const {cwd,before,current,started,run}=fixture(t,failure);
  const {status,stdout,stderr}=run(workers);
  assert.equal(status,code===0?0:1,stderr);
  const file=stdout.replace(/\r?\n$/,''), out=path.dirname(file);
  assert.doesNotMatch(file,/[\r\n]/);assert.equal(path.basename(file),'summary.json');
  assert.ok(path.isAbsolute(file)&&path.resolve(file).startsWith(cwd+path.sep),file);
  const report=JSON.parse(fs.readFileSync(file,'utf8'));
  assert.equal(report.ok,code===0);assert.equal(report.workers,workers);
  assert.equal(report.previousSha,previousSha);assert.equal(report.sha,sha);
  assert.deepEqual(report.planned.toSorted(),profiles);
  assert.deepEqual(report.results.map(r=>r.name).sort(),profiles);
  assert.deepEqual(fs.readFileSync(started,'utf8').trim().split('\n').sort(),profiles);
  const args={
    'club-upgrade':[before,current].map(dir=>pathToFileURL(path.join(dir,'index.html')).href),
    'depth-acceptance':[current,sha,path.join(out,'depth')], 'new-profile':[],
    'practice-puck':['--depth'], 'puck-lab':['--all'], 'visor-preview':[path.join(out,'visor')]
  };
  // Bound concurrency by non-overlapping intervals per worker, without sleeps.
  const lastEnd=new Map();
  assert.ok(Number.isFinite(report.ms));
  for(const row of report.results.toSorted((a,b)=>a.start-b.start)){
    const {name,worker,start,end}=row;
    assert.ok(Number.isInteger(worker)&&Number.isFinite(start)&&Number.isFinite(end),name);
    assert.ok(start>=(lastEnd.get(worker)??0)&&end>=start&&end<=report.ms,name);
    lastEnd.set(worker,end);
    assert.equal(row.code,name==='club-upgrade'?code:0,name);
    assert.equal(row.signal,name==='club-upgrade'?signal:null,name);
    const log=fs.readFileSync(path.join(out,name+'.log'),'utf8');
    assert.ok(log.includes(JSON.stringify([name,...args[name]])),log);
    assert.ok(log.includes('stderr:'+name),log);
  }
  assert.equal(lastEnd.size,workers);
});

test('browser-suite: rejects invalid inputs before starting any profile',t=>{
  function reject(f,reason,workers=2){
    const {status,stderr}=f.run(workers);
    assert.notEqual(status,0,reason);assert.match(stderr,/\S/,reason);
    assert.equal(fs.existsSync(f.started),false,reason);
  }
  for(const n of [0,5,1.5])reject(fixture(t),'workers: '+n,n);
  for(const [reason,change] of [
    ['same release',f=>stamp(f.current,previousSha)],
    ['short SHA',f=>stamp(f.before,previousSha.slice(0,7))],
    ['uppercase SHA',f=>stamp(f.current,sha.toUpperCase())],
    ['mixed release',f=>fs.writeFileSync(path.join(f.before,'animations.html'),meta(sha))],
    ['duplicate release',f=>fs.appendFileSync(path.join(f.current,'index.html'),meta(sha))],
    ['missing release',f=>fs.writeFileSync(path.join(f.current,'animations.html'),'<html></html>')],
    ['empty season',f=>fs.truncateSync(f.season)],
    ['missing visual gate',f=>fs.unlinkSync(path.join(f.browser,'visual-gate.cjs'))],
    ['missing required profile',f=>fs.unlinkSync(path.join(f.browser,'puck-lab.cjs'))]
  ]){
    const f=fixture(t);change(f);reject(f,reason);
  }
});
