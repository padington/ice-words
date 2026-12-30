// Local release gate. Run on the reviewed integration commit, not from a task supplied URL.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {pathToFileURL}=require('node:url');
const {stage}=require('../.github/scripts/stage.cjs');
const root=path.resolve(__dirname,'..');
function revision(){
  const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
  if(git('status','--porcelain'))throw Error('Expected a clean worktree');
  return git('rev-parse','HEAD');
}
function accept(){
  const sha=revision();
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ice-accept-'));
  const site=path.join(dir,'site');
  console.log('Acceptance:',sha,dir);
  try{
    stage(site,sha);
    const env={...process.env,ICE_QA_SHA:sha,ICE_QA_DIR:dir};
    delete env.ICE_QA_ENGINE;
    const file=execFileSync(process.execPath,['tests/browser/visual-gate.cjs',pathToFileURL(site).href],
      {cwd:root,env,encoding:'utf8',stdio:['ignore','pipe','inherit']}).trim();
    const report=JSON.parse(fs.readFileSync(file,'utf8'));
    if(!report.fullAcceptance||report.sha!==sha||report.expectedSha!==sha||revision()!==sha)
      throw Error('Incomplete acceptance or revision changed');
    for(const row of report.rows)for(const frame of row.states){
      if(!fs.statSync(path.join(path.dirname(file),frame.png)).size)throw Error('Empty screenshot: '+frame.png);
    }
    console.log('PASS',report.checkedScreens,file);
  }finally{fs.rmSync(site,{recursive:true,force:true})}
}
try{accept()}catch(e){console.error(e.message);process.exitCode=1}
