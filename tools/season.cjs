// Explicit scope and sequence for the local Academy Stars 2 season.
const fs=require('node:fs');
const path=require('node:path');
const {compile,render}=require('./course.cjs');
const names=[
  ['Знакомство и животные','Кого видно на картинке?','Числа и жизнь волков','Вопросы о животных'],
  ['Дни недели','Выходные и занятия','Что мы делаем каждый день','Кружки и расписание'],
  ['Личные вещи','Наше и чужое','Что умеет планшет','Чьи это вещи?'],
  ['Дом и сад','На улице','Люди и занятия','Спроси о друге'],
  ['Погода','Прогулка и одежда','Зимние занятия','Что происходит сейчас?'],
  ['Транспорт','Указания на дороге','Как ехать безопасно','Правила в автобусе'],
  ['Времена года','Любимые занятия','Путешествия','Предложи занятие'],
  ['Фрукты и овощи','Заказ еды','Как растут растения','Приглашение на ферму'],
  ['Комнаты','Что было вчера','Жизнь в космосе','Спроси о вчерашнем дне'],
  ['Куда ходили в выходные','Развлечения','Как прошёл день','В зоопарке','Расскажи о выходных']
];
// In the pilot, the help button should guide the child rather than read out the key.
const firstClues={
  'welcome-l1-1':'Выбери ответ, в котором ребёнок называет своё имя.',
  'welcome-l1-3':'Найди ответ о том, что ребёнок умеет делать.',
  'welcome-l1-4':'Найди число после имени девочки.',
  'welcome-l1-5':'Сначала скажи, кто это умеет. Действие поставь в конце.',
  'welcome-l2-1':'Ищи название фрукта.',
  'welcome-l2-2':'Ищи предмет одежды, а не напиток.',
  'welcome-l2-3':'Нужно слово, которое обозначает человека.',
  'welcome-l2-4':'Сравни только первые буквы.',
  'welcome-l2-5':'Покажи каждое яблоко пальцем и посчитай по порядку.',
  'india-map':'Вспомни, как по-английски пишется название страны. Найди две одинаковые гласные.',
  'aus-map':'Вспомни, с какой буквы начинается название страны по-русски.',
  'spell-wolf':'Четыре буквы. В конце слышны два согласных звука.',
  'spell-bear':'Четыре буквы. В середине две гласные подряд.',
  'spell-camel':'Пять букв. Вспомни первый звук слова cat.',
  'spell-panda':'Пять букв. Вторая и последняя буквы одинаковые.'
};
// Each block practises a sentence, a gap and an audio question before the match.
function application(number,cards){
  const [prompt,answer,gap,words,spoken,question,replies]=require('../courses/academy-stars-2.season.json')[number-1];
  const add=(skill,kind,prompt,key,options,extra={})=>{
    const taskId=`season-${number}-${skill}`;
    if(!options.includes(key)&&kind!==4)throw Error(taskId);
    const hint=kind===1?'Прочитай фразу целиком. Какое слово подходит по смыслу и форме?':
      kind===4?'Найди начало фразы. Обрати внимание на заглавную букву.':'Послушай ещё раз и обрати внимание на вопрос.';
    cards[taskId]=[prompt,key,hint,{kind,skill:kind===4?'order':kind===1?'gap':'listen',target:`skill.${skill}`,taskId,options,...extra}];
    return taskId;
  };
  if(!/^[a-z]+(?: [a-z]+){1,7}$/i.test(answer)||gap.split('___').length!==2)throw Error(prompt);
  const result=[add('order',4,prompt,answer,answer.split(' ')),
    add('gap',1,gap,words.split('|')[0],words.split('|')),
    add('listen',2,question,replies.split('|')[0],replies.split('|'),{spoken})];
  if(number===1)result.unshift(add('self',4,'Мне девять лет.','I am nine',['I','am','nine']),
    add('age',1,'My name ___ Sam.','is',['is','am','are']));
  return result;
}
function build(doc){
  const pack=compile(doc),source=pack.sections,sections=[],cards={};
  const ids=s=>s.items.map(c=>c[3].taskId);
  for(const s of source)for(const c of s.items){
    const id=c[3].taskId;
    if(firstClues[id])c[2]=firstClues[id];
    if(s.lesson==='animals'&&c[3].skill==='choose'&&!c[2]){
      c[2]='Вспомни первый звук названия. В слове '+c[1].length+' '+(c[1].length===4?'буквы.':'букв.');
    }
    cards[id]=c;
  }
  let number=0;const known=[];
  function match(unit,name,pool,cup=false,blocks=[]){
    const eligible=pool,prior=known.filter(id=>!eligible.includes(id));
    const targets=new Set(pool.map(id=>cards[id][3].target).filter(t=>t.startsWith('lex.')));
    const size=cup||targets.size>8?7:5;
    const start=sections.length;
    const label=cup?'Кубок раздела':'Матч';
    const common={unit,lesson:unit+'-'+start,group:name,start,cup};
    for(let i=0;i<3;i++)sections.push({...common,phase:'period',period:i+1,size,
      name:`${name} · ${label} ${i+1}/3`,objective:`${label} · Период ${i+1} из 3`,
      intro:i?'Продолжай матч. Ошибку можно исправить.':`Три периода по ${size} заданий. Цель — ${Math.ceil(size*3*.8)} из ${size*3} без подсказок и ошибок. Скорость не важна.`,
      ...(i===0?{eligible,blocks,prior:cup?[]:prior.slice(-100)}:{})});
    sections.push({...common,phase:'retry',size:5,name:`${name} · Разбор`,objective:'Тренировка перед реваншем',intro:'Разберём трудные задания. После тренировки сыграем ещё раз.'});
  }
  for(let n=1;n<=10;n++){
    const unit='u'+String(n).padStart(2,'0'),rows=source.filter(s=>s.unit===unit);
    const get=key=>rows.find(s=>s.lesson===unit+'-'+key);
    const extra=source.find(s=>s.unit===(n%2?'reading'+(n-1)/2:'review'+n/2));
    let groups;
    if(n===1){
      const [animals,countries,presence,contrast,numbers,story,letters,questions,habitat,writing,sound]=rows;
      const reading=numbers.items.concat(story.items);
      const [hello,review]=source.filter(s=>s.unit==='welcome');
      // The first application sentence is in drill 2, before the animal picture deck.
      groups=[
        [hello,{...review,intro:review.intro+' I can see a cat. — Я вижу кошку. 🐻 bear — медведь.'},
          {...animals,objective:'Узнай шесть животных и напечатай одно название.'},
          {...countries,objective:'Выбери страны по флагам и напечатай названия животных.',
            intro:'🇮🇳 India — Индия. 🇦🇺 Australia — Австралия. В конце выбери слово для пропуска и ответь на вопрос.'}],
        [presence,contrast,letters],
        [{...numbers,items:reading.slice(0,5)},{...story,items:reading.slice(5,10)},
          {...story,items:reading.slice(10)},habitat],
        [questions,sound,writing]
      ];
    }else{
      const recall=rows.filter(s=>s.lesson.includes('-recall')).flatMap(s=>s.items);
      const pairs=rows.filter(s=>s.lesson.includes('-words')).map((s,i)=>{
        // Original recall batches use a different size; keep each word after its introduction.
        const items=recall.filter(c=>s.items.some(t=>t[3].target===c[3].target));
        return [s,{...get('recall'+(i+1)),items}];
      });
      const [a,b,c,d,e]=pairs;
      groups=[[...a,get('l2')],[...b,get('l3')],[...c,get('l4')]];
      if(e)groups.push([...d,get('l5'),get('l6')]);
      else if(d)groups[2].push(get('l5'),get('l6'));
      else groups[2].push(get('l5'));
      groups.push([...(e||d||[get('l6')]),get('sound'),get('l8'),extra]);
    }
    const unitPool=[],blocks=[];
    for(const [index,group] of groups.entries()){
      const name=`${++number}. ${names[n-1][index]}`,pool=[];
      if(group.length<3||group.length>5)throw Error(name);
      const drills=application(number,cards),coverage=[];
      for(const [i,s] of group.entries()){
        const base=ids(s);
        coverage.push(base.slice());
        // Put the additional tasks near the end, after the vocabulary is introduced.
        const capacity=number===1&&i===0?3:group.slice(i+1).reduce((n,x)=>n+7-x.items.length,0);
        base.push(...drills.splice(0,Math.max(0,drills.length-capacity)));
        const size=base.length>5||base.length===5&&known.length>=3?7:5;
        if(base.length<3||base.length>size)throw Error(s.lesson);
        sections.push({unit,group:name,lesson:s.lesson,phase:'training',size,base,
          name:`${name} · Тренировка ${i+1}/${group.length}`,objective:s.objective,
          intro:s.intro||'Продолжай с теми же словами.',remaining:group.length-i});
        pool.push(...base);unitPool.push(...base);known.push(...base);
      }
      if(drills.length)throw Error(name);
      blocks.push(pool);match(unit,name,pool,false,coverage);
    }
    match(unit,`Раздел ${n} · Итог`,unitPool,true,blocks);
  }
  if(known.length!==Object.keys(cards).length||new Set(known).size!==known.length)throw Error('Потеря или повтор исходных заданий');
  const end=sections.length;
  // Separate indices prevent a practice save from skipping a required series.
  for(const s of source)sections.push({...s,phase:'practice',size:s.items.length});
  return {id:pack.id+'-season',revision:pack.revision,title:'Север · Учебный сезон',cards,sections,end};
}
module.exports={build};
if(require.main===module){
  const root=path.resolve(__dirname,'..'),pack=build(require('../courses/academy-stars-2.json'));
  const html=render(fs.readFileSync(path.join(root,'index.html'),'utf8'),pack);
  fs.writeFileSync(path.join(root,'season.local.html'),html.replace('<script src="tools/course-runtime.js">','<script src="tools/season-engine.js"></script><script src="tools/course-runtime.js">'));
  console.log('season.local.html',Object.keys(pack.cards).length,'карточек',pack.sections.filter(s=>s.phase==='training').length,'тренировок',pack.sections.filter(s=>s.period===1&&!s.cup).length,'матчей');
}
