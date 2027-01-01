// Logical ownership also covers scripts that have not yet moved into module directories.
const {execFileSync}=require('node:child_process');
const path=require('node:path');
const modules={
  app: ['design','gameplay','storage'],
  championship: ['championship-learning','gameplay','education','storage'],
  club: ['shop','economy','storage'],
  graphics: ['design','motion','shop'],
  hockey: ['gameplay','motion','education'],
  shared: ['design','economy','storage'],
  training: ['education','program-check','gameplay']
};
const routes=[
  ['app',/^(?:index\.html|(?:arena|plaza|play-sequence|views\/coach)\.js)$/],
  ['championship',/^(?:season\.html|(?:career|coach-period|cup(?:-flow|-ice)?|league)\.js|tools\/season(?:-engine)?\.c?js)$/],
  ['club',/^reset\.html$/],
  ['graphics',/^(?:arena\.css|(?:animations|skating|puck-lab)\.html|(?:animations|asset-gallery|collection|equipment|puck-lab|skating|stadium-art|supporters|visuals)\.js)$/],
  ['hockey',/^(?:hok-[^/]+\.(?:js|css)|(?:attack|defense|goalie|passes|puck-engine|puck-moves|scoring|slap-shot|solo|solo-sampler|turn)\.js)$/],
  ['shared',/^(?:layout\.css|(?:rewards|split-flap)\.js)$/],
  ['training',/^(?:(?:topics|pictures)\.js|courses\/|tools\/(?:course[.-]|listening-lines\.cjs|render-listening\.py))/]
];
function owner(file){
  if(file.endsWith('.md'))return;
  const dir=file.split('/')[0];
  if(Object.hasOwn(modules,dir))return dir;
  const route=routes.find(([,pattern])=>pattern.test(file));
  if(route)return route[0];
  if(/^(?:views\/)?[^/]+\.(?:js|css|html)$/.test(file))throw Error('Добавьте маршрут модуля: '+file);
}
function check(files,docs,message){
  const affected=[...new Set(files.map(owner).filter(Boolean))];
  const reasons=new Map();
  for(const line of message.split('\n')){
    const match=/^Wiki(?:\[([a-z]+)\])?: без изменений [—-] (.+)$/i.exec(line);
    if(match && match[2].split(/\s+/).filter(word=>/\p{L}/u.test(word)).length>=3)
      reasons.set(match[1]?.toLowerCase()||'*',match[2]);
  }
  return affected.map(id=>{
    const pages=modules[id].map(name=>'wiki/'+name+'.md');
    const updated=docs.filter(file=>file.startsWith(id+'/wiki/')||pages.includes(file));
    if(updated.length)return `${id}: ${updated.join(', ')}`;
    const reason=reasons.get(id)||reasons.get('*');
    if(reason)return `${id}: проверить обоснование — ${reason}`;
    throw Error(`${id}: обновите ${id}/wiki/index.md или профильную Wiki; если знания не менялись, поясните в теле коммита «Wiki[${id}]: без изменений — <причина>»`);
  });
}
function audit(base,head,cwd=path.resolve(__dirname,'..'),report=console.log){
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'});
  const commits=git('rev-list','--reverse',`${base}..${head}`).trim().split('\n').filter(Boolean);
  for(const sha of commits){
    const files=git('diff','--no-renames','--name-only','-z',sha+'^',sha,'--').split('\0').filter(Boolean);
    const docs=git('diff','--numstat','--no-renames','-z','-w','--ignore-blank-lines',
      '--diff-filter=AM',sha+'^',sha,'--','*.md').split('\0')
      .filter(line=>/^(?:[1-9]\d*\t|0\t[1-9]\d*\t)/.test(line)).map(line=>line.split('\t').slice(2).join('\t'));
    try{
      for(const note of check(files,docs,git('log','-1','--format=%b',sha)))report(sha.slice(0,8),note);
    }catch(error){throw Error(sha.slice(0,8)+' '+error.message)}
  }
}
module.exports={modules,owner,check,audit};
if(require.main===module){
  try{audit('origin/main','HEAD')}catch(error){console.error(error.message);process.exitCode=1}
}
