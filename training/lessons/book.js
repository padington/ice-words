// Public, authored coach cards only. Section numbers do not replace saved unit indices.
// A coach preview can inspect later sections before their normal release.
const CoachBook=(()=>{
  'use strict';
  const published=2;
  const sections=new Map();
  const names=['','Животные','Моя неделя'];
  function card(kind,skill){
    return (taskId,prompt,key,hint,...other)=>{
      const meta={taskId,kind,skill};
      if(kind)meta.options=kind===4?key.split(' '):[key,...other];
      return [prompt,key,hint,meta];
    };
  }
  const order=card(4,'order'),audio=card(2,'listen');
  const formats={
    topic:(name,...lessons)=>({name,lessons}),
    lesson:(title,tip,...cards)=>({title,tip,cards}),
    type:card(0,'type'),choose:card(2,'choose'),gap:card(1,'gap'),order,
    phrase(...args){
      const result=order(...args);
      result[3].target='lex.'+result[3].taskId;
      return result;
    },
    listen(id,prompt,spoken,...rest){
      const result=audio(id,prompt,...rest);
      result[3].spoken=spoken;
      return result;
    }
  };
  function add(number,name,cup,build){
    if(sections.has(number))throw Error('Duplicate coach section '+number);
    const topics=build(formats);
    for(const topic of topics)topic.section=number;
    names[number]=name;
    sections.set(number,[...topics,{section:number,name:cup,cup:true,periodSize:7,lessons:[]}]);
  }
  function lessons(theme){
    return theme.cup?sections.get(theme.section).flatMap(t=>t.lessons):theme.lessons;
  }
  // Draw once per fixture. Persist flat indices in the same order as lessons(theme).
  // Phrases (e.g. "a blue bag") cannot fill a sentence slot.
  function draw(theme,shuffle){
    const groups=theme.cup?sections.get(theme.section).filter(t=>!t.cup):[theme];
    const pool=[];
    for(const group of groups)for(const lesson of group.lessons)for(const [prompt,answer,,meta] of lesson.cards){
      const skill=meta.target?.startsWith('lex.')?'phrase':meta.skill;
      // Two lessons can teach the same exercise under different IDs.
      const key=JSON.stringify([prompt,answer,meta.kind,meta.spoken]);
      pool.push({index:pool.length,lesson,group,skill,key});
    }
    const remaining=shuffle(pool),chosen=[],seen=new Set();
    const size=theme.cup?7:5;
    function pick(filter){
      let i=remaining.findIndex(c=>filter(c)&&!seen.has(c.lesson));
      if(i<0)i=remaining.findIndex(filter);
      if(i<0)throw Error('Неполная подготовка: '+theme.name);
      const [c]=remaining.splice(i,1);
      for(let j=remaining.length-1;j>=0;j--)if(remaining[j].key===c.key)remaining.splice(j,1);
      chosen.push(c);seen.add(c.lesson);
    }
    if(theme.cup)for(const group of groups){
      pick(c=>c.group===group&&c.skill==='order');
      pick(c=>c.group===group&&c.skill==='type');
    }
    for(const skill of ['order','type','listen','choose','gap']){
      const min=!theme.cup&&['choose','gap'].includes(skill)?1:3;
      for(let n=chosen.filter(c=>c.skill===skill).length;n<min;n++)pick(c=>c.skill===skill);
    }
    for(const lesson of theme.lessons)if(!seen.has(lesson))pick(c=>c.lesson===lesson&&c.skill!=='listen');
    while(chosen.length<size*3)pick(c=>c.skill!=='listen');
    const periods=[[],[],[]];
    for(const skill of ['order','type','listen','choose','gap'])for(const period of periods){
      const i=chosen.findIndex(c=>c.skill===skill);
      if(i>=0)period.push(chosen.splice(i,1)[0]);
    }
    return periods.flatMap(period=>{
      while(period.length<size)period.push(chosen.pop());
      // Keep a single listening task away from either period boundary.
      const [audio]=period.splice(2,1);
      const turn=shuffle(period);
      turn.splice(2,0,audio);
      return turn.map(c=>c.index);
    });
  }
  function limitFor(preview){return preview?10:published}
  return {add,sections,names,lessons,draw,limitFor,
    get limit(){return limitFor(typeof coachSandbox!=='undefined'&&coachSandbox)}};
})();
