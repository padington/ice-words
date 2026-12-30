// One local pointer per work item, shared across worktrees; never publish or run candidate code.
const {execFileSync,spawnSync}=require('node:child_process');
const {parse}=require('../.github/scripts/subject.cjs');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',stdio:'pipe'}).trim();
const ref=name=>git('for-each-ref','--format=%(refname) %(objectname)',name)
  .split('\n').find(line=>line.startsWith(name+' '))?.split(' ')[1];
const full=sha=>/^[0-9a-f]{40}$/.test(sha);

function candidate([action,issue,branch,sha,previous]){
  if(!['pick','check'].includes(action)||!/^[1-9]\d*$/.test(issue)||!/^task\/[a-z0-9-]+\/[a-z0-9._/-]+$/.test(branch)||!full(sha))
    throw Error('pick|check ISSUE task/role/name FULL_SHA [PREVIOUS_SHA]');
  const head='refs/heads/'+branch, key='refs/ice-words/candidate/'+issue;
  const ready='refs/ice-words/ready/'+branch,held='refs/ice-words/hold/'+branch;
  git('check-ref-format',head);
  if(ref(head)!==sha)throw Error('Branch head changed: '+branch);
  const title=git('show','-s','--format=%s',sha);
  if(!parse(title)||/\b(WIP|HOLD)\b/i.test(title))throw Error('Draft or invalid subject');
  if(ref(held)===sha||ref(ready)!==sha)throw Error('Candidate on hold or not ready');
  const current=ref(key),base=git('rev-parse','--verify','refs/remotes/origin/main');
  const parents=git('show','-s','--format=%P',sha).split(' ');
  if(parents.length!==1||!full(parents[0]))throw Error('Expected one non-merge commit');
  if(git('log','-1','--format=%H','--fixed-strings',`--grep=(cherry picked from commit ${sha})`,base)||
    git('branch','-r','--contains',sha,'origin/main'))throw Error('Already integrated');
  // Bind the branch as well as its SHA: hold is branch-specific. Persist the
  // first submission time, which need not be the author or commit time.
  const infoRef=key+'-info',infoId=ref(infoRef),first=ref(key+'-first');
  const info=infoId&&JSON.parse(git('cat-file','blob',infoId));
  if(current!==info?.sha||first!==info?.first)throw Error('Inconsistent candidate refs');
  if(current===sha&&info.branch!==branch)throw Error('Candidate branch mismatch');
  if(action==='pick'){
    if(git('symbolic-ref','HEAD')!==head||git('status','--porcelain'))throw Error('Run pick in clean candidate worktree');
    if(current===sha)return info;
    if(previous!==current)throw Error('Specify the current SHA to replace: '+(current||'none'));
    const at=new Date().toISOString();
    const next={issue,branch,sha,previous:current,first:first||sha,firstAt:info?.firstAt||at,
      pickedAt:at,replacements:info?info.replacements+1:0};
    const id=execFileSync('git',['hash-object','-w','--stdin'],{input:JSON.stringify(next),encoding:'utf8'}).trim();
    const changes=['start',`verify ${head} ${sha}`,`verify ${ready} ${sha}`];
    if(info&&info.branch!==branch&&ref('refs/heads/'+info.branch)===current){
      const stop='refs/ice-words/hold/'+info.branch;
      if(ref(stop)!==current)throw Error('Place previous branch on hold before replacing');
      changes.push('verify '+stop+' '+current);
    }
    const empty='0'.repeat(40);
    if(!current)changes.push('create '+key+'-first '+sha);
    changes.push('update '+infoRef+' '+id+' '+(infoId||empty),'update '+key+' '+sha+' '+(current||empty),'prepare','commit','');
    execFileSync('git',['update-ref','--create-reflog','--stdin'],{input:changes.join('\n')});
    return next;
  }
  if(current!==sha)throw Error('Missing or superseded candidate');
  const result=spawnSync('git',['merge-tree','--write-tree','--name-only','-z','--merge-base='+parents[0],base,sha],{encoding:'utf8'});
  if(result.status!==0&&result.status!==1)throw result.error||Error(result.stderr);
  const [tree,...files]=result.stdout.split('\0\0')[0].split('\0');
  const conflicts=files.filter(Boolean);
  if(!full(tree)||Boolean(conflicts.length)!==Boolean(result.status))throw Error('Cannot verify merge result');
  if(tree===git('rev-parse',base+'^{tree}'))throw Error('Empty change on current base');
  return {...info,parent:parents[0],base,
    checkedAt:new Date().toISOString(),conflicts,tree:conflicts.length?null:tree};
}
try{
  const report=candidate(process.argv.slice(2));
  console.log(JSON.stringify(report));
  if(report.conflicts?.length)process.exitCode=1;
}catch(e){console.error(e.message);process.exitCode=1}
