// Local triage only. Never select a candidate, clear hold or modify branches.
const {execFileSync}=require('node:child_process');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',stdio:'pipe'}).trim();
const base=git('rev-parse','--verify','refs/remotes/origin/main');
const integrated=new Set(git('rev-list',base).split('\n'));
const transfers=git('log','--fixed-strings','--grep=(cherry picked from commit ','--format=%B',base);
for(const line of transfers.split('\n')){
  const match=/^\(cherry picked from commit ([a-f0-9]{40})\)$/.exec(line);
  if(match)integrated.add(match[1]);
}
const prefix='refs/ice-words/candidate/';
const refs=new Map(git('for-each-ref','--format=%(refname) %(objectname)',prefix)
  .split('\n').map(line=>line.split(' ')));
const pending=[];
for(const [ref,sha] of refs){
  const issue=ref.slice(prefix.length);
  if(!/^[1-9]\d*$/.test(issue)||integrated.has(sha))continue;
  const row={issue,sha};
  pending.push(row);
  try{
    const info=JSON.parse(git('cat-file','blob',refs.get(ref+'-info')));
    if(info.sha!==sha||!Number.isFinite(Date.parse(info.firstAt)))throw Error();
    row.branch=info.branch;
    row.firstAt=info.firstAt;
    row.waitHours=Math.floor((Date.now()-Date.parse(info.firstAt))/3600000);
    try{
      execFileSync(process.execPath,[require.resolve('./release-candidate.cjs'),'check',issue,info.branch,sha],{stdio:'pipe'});
      row.state='waiting';
    }catch(error){
      if(error.stdout?.length){
        const report=JSON.parse(error.stdout);
        if(!report.conflicts?.length)throw error;
        row.state='conflict';
        row.files=report.conflicts;
      }else if(error.stderr?.toString().trim()==='Candidate on hold or not ready')row.state='paused';
      else row.state='review';
    }
  }catch{row.state='review';}
}
if(git('rev-parse','refs/remotes/origin/main')!==base)throw Error('Base changed; rerun queue');
pending.sort((a,b)=>(b.waitHours??Infinity)-(a.waitHours??Infinity));
console.log(JSON.stringify({base,pending},null,2));
