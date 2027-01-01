// Inventory public prompts from the same authored modules as the arena.
// Never export the private course, source pages or its local build.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {word}=require('../training/exercises/word-hint.js');
function inventory(root=path.resolve(__dirname,'..')){
  const sandbox=vm.createContext({});
  sandbox.window=sandbox;
  const run=file=>vm.runInContext(fs.readFileSync(path.join(root,'training',file+'.js'),'utf8'),sandbox,{filename:file});
  for(const file of ['exercises/tasks','listening/listening','listening/free-listening','lessons/animals','lessons/week','lessons/first-topic'])run(file);
  const {IceLessons,FreeListening,Listening,FirstTopic,AnimalPlan,WeekPlan}=vm.runInContext(
    '({IceLessons,FreeListening,Listening,FirstTopic,AnimalPlan,WeekPlan})',sandbox);
  run('vocabulary/topics');
  const items=[],words=new Set();
  function hint(card){const text=word(card);if(text)words.add(text)}
  function add(section,id,text){
    if(typeof text!=='string'||!/[a-z]/i.test(text)||text!==text.trim())throw Error('Empty recording: '+id);
    items.push({section,id,text});
  }
  function cards(section,list){
    for(const card of list){
      const m=card[3];
      if(m?.skill==='listen'||m?.spoken)add(section,m.taskId,m.spoken);
      else hint(card);
    }
  }
  cards('coach',Object.values(FirstTopic.cards));
  for(const t of WeekPlan)for(const l of t.lessons)cards('coach',l.cards);
  const topics=[...AnimalPlan.themes,...WeekPlan];
  for(const unit of ['welcome',...topics.keys()]){
    const t=topics[unit==='welcome'?0:unit];
    for(const k of t.lessons.keys()){
      for(const [i,[line]] of Listening.extras(unit,k).entries())
        add(unit===0?'legacy':'coach','ear:'+unit+':'+k+':'+i,line);
    }
  }
  for(const [i,rows] of FreeListening.entries())for(const [j,[line]] of rows.entries())
    add('free','ear:free:'+i+':'+j,line);
  for(const [i,row] of IceLessons.rounds.entries())add('pictures','mix:'+i,row[3][5]);
  const book=path.join(root,'training/lessons/book.js');
  if(fs.existsSync(book)){
    run('lessons/book');
    const coach=vm.runInContext('CoachBook',sandbox);
    for(let n=3;n<=10;n++)run('units/u'+String(n).padStart(2,'0'));
    for(const themes of coach.sections.values())for(const t of themes)for(const l of t.lessons)cards('coach',l.cards);
  }
  for(const [i,theme] of sandbox.topics.slice(0,-1).entries())for(const card of theme.items){
    hint(card);
    // Friendly fixtures can turn phrases into a one-word context gap.
    if(card[1].includes(' ')){
      const parts=card[1].split(' ');
      hint(['',i===4?parts.find(w=>/^(am|is|are)$/i.test(w)):parts.at(-1)]);
    }
  }
  for(const i of AnimalPlan.themes.keys())for(const card of AnimalPlan.deck(i))hint(card);
  for(const round of IceLessons.rounds)for(const [kind,[prompt,,answer]] of round.entries())hint([prompt,answer,'',{kind}]);
  for(const text of words)add('words','word:'+text,text);
  return items;
}
// These extra lines exist only in local builds, not in the public manifest.
function localLines(){
  const doc=require('../courses/academy-stars-2.json');
  const base=require('./course.cjs').compile(doc).sections.flatMap(s=>s.items);
  const season=Object.values(require('./season.cjs').build(doc).cards);
  return [...new Set([...base,...season].map(c=>c[3]?.spoken||word(c)).filter(Boolean))];
}
module.exports={inventory,localLines};
if(require.main===module){
  const lines=new Set(inventory().map(x=>x.text));
  const local=localLines().filter(line=>!lines.has(line));
  console.log(JSON.stringify({public:[...lines].sort(),local:local.sort()},null,2));
}
