// Local hand-off between worktrees. No push, no checkout, no execution of branch code.
const {execFileSync}=require('node:child_process');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const modes=['ask','ready','hold'];
function handoff([action='status',expected,requested],run=git){
  const current=run('symbolic-ref','--short','HEAD');
  const branch=action==='ask'?requested:current;
  if(!/^task\/[a-z0-9-]+\/[a-z0-9._/-]+$/.test(branch))throw Error('Нужна ветка task/agent/task');
  if(action==='ask'&&current!=='release/integration')throw Error('Запрос отправляет релиз');
  const ref='refs/heads/'+branch;
  run('check-ref-format',ref);
  const sha=run('rev-parse','--verify',ref);
  const mark=mode=>'refs/ice-words/'+mode+'/'+branch;
  const ids=run('for-each-ref','--format=%(refname) %(objectname)',...modes.map(mark)).split('\n');
  const has=m=>ids.includes(mark(m)+' '+sha);
  const state=has('hold')?'hold':has('ready')?'ready':has('ask')?'ask':'new';
  if(action==='status')return {branch,sha,state};
  if(!modes.includes(action)||!expected||expected!==sha)throw Error('Укажи действие и актуальный полный SHA');
  if(action==='ask'&&state!=='new')return {branch,sha,state};
  if(action==='ready'&&run('status','--porcelain'))throw Error('Есть несохранённые изменения');
  // Preserve JSON stdout and allow hold even if the documentation is incomplete.
  if(action==='ready')require('./module-memory.cjs').audit('origin/main',sha,process.cwd(),()=>{});
  const commands=['start',`verify ${ref} ${sha}`,`update ${mark(action)} ${sha}`];
  if(action!=='ask')commands.push(`delete ${mark(action==='ready'?'hold':'ready')}`);
  commands.push('prepare','commit','');
  execFileSync('git',['update-ref','--stdin'],{input:commands.join('\n')});
  return {branch,sha,state:action};
}
if(require.main===module)console.log(JSON.stringify(handoff(process.argv.slice(2))));
