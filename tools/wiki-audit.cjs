// Find review candidates by links and vocabulary. Only narrow known regressions fail.
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const topics=[
  ['Озвучка','education',/озвуч|аудирован|синтез|listening|lesson\.js|голосов|mp3|tracks\.js/i],
  ['Защита','gameplay',/защит|оборон|defen[sc]e/i],
  ['Товарищеский матч','education',/товарищеск|friendly|\bcup\.js/i],
  ['Учебный план','education',/тренер|учебн|junior|coach|career\.js|training\/book|период/i],
  ['Сохранения','storage',/сохран|снимок|хранилищ|club-store|storage/i],
  ['Награды','economy',/уровень клуба|начисл|зв[её]зд|кошел|reward|scoring/i],
  ['Покупки','shop',/витрин|покуп|экипиров|раздевал|wardrobe|catalogue/i],
  ['Геометрия','design',/масштаб|проекц|viewBox|cup-ice/i],
  ['Движение','motion',/анимац|катани|траектор|skating|puck-/i],
  ['5×5','gameplay',/5×5|hok-|потер[еяы] по таймеру/i],
  ['Выпуск','release',/поставк|публикац|приёмк|release|pages/i]
];
function corpus(dir=root){
  const docs=new Map();
  function add(file){docs.set(file,fs.readFileSync(path.join(dir,file),'utf8'))}
  function articles(folder){
    for(const entry of fs.readdirSync(path.join(dir,folder),{withFileTypes:true})){
      if(entry.isFile()&&entry.name.endsWith('.md'))add(`${folder}/${entry.name}`);
    }
  }
  add('AGENTS.md');articles('agents');articles('wiki');
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    if(!entry.isDirectory()||!fs.existsSync(path.join(dir,entry.name,'AGENTS.md')))continue;
    add(entry.name+'/AGENTS.md');
    if(fs.existsSync(path.join(dir,entry.name,'wiki')))articles(entry.name+'/wiki');
  }
  return docs;
}
function related(docs,targets=[]){
  const paths=new Set(targets.map(p=>path.posix.normalize(p)));
  const active=topics.filter(([,source,pattern])=>!paths.size||[...paths].some(file=>
    file===`wiki/${source}.md`||pattern.test(file)||pattern.test(docs.get(file)||'')));
  const report=[];
  for(const [file,text] of docs){
    const links=new Set();
    for(const [,href] of text.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)){
      const target=path.posix.join(path.posix.dirname(file),href);
      if(paths.has(target))links.add(target);
    }
    const names=active.filter(([,source,re])=>file===`wiki/${source}.md`||re.test(text)).map(([name])=>name);
    if(!paths.size||paths.has(file)||links.size||names.length)report.push({file,links:[...links],names});
  }
  return report;
}
// Scope to the current assertion, not past decisions, examples or rejected approaches.
const rules=[
  ['architecture',/LessonCards.*управляет синтезом|Отдельных аудиофайлов для этих заданий в сборке нет/,'education.md: готовые записи'],
  ['gameplay',/^[-*] \*\*Защита\*\*.*Верные буквы или части фразы двигают розыгрыш/,'свободная защита: неподвижный кадр'],
  ['gameplay',/игра выбирает 15 разных слов из 124|В следующей встрече слова предыдущей не повторяются/,'education.md: тематический план и повторы'],
  ['championship-learning',/4\s*[×x]\s*7, матч|Остальные темы пока не повторяют план книги|Семизаданный игровой период ещё не реализован/,'проверь публичную программу отдельно от пилота'],
  ['education',/Аудирование проверяет выбор картинки, а не произношение/,'проверь текстовые ответы на слух'],
  ['storage',/На шестой и седьмой восстанавливаются стадия буллита/,'проверь версию matchRules']
];
function regressions(docs){
  const errors=[];
  for(const [name,re,hint] of rules){
    const file=`wiki/${name}.md`;
    docs.get(file)?.split('\n').forEach((line,i)=>{
      if(re.test(line))errors.push(`${file}:${i+1}: ${hint}`);
    });
  }
  return errors;
}
module.exports={corpus,related,regressions};
if(require.main===module){
  const docs=corpus();
  for(const {file,links,names} of related(docs,process.argv.slice(2)))
    console.log(`${file}: ${[...links,...names].join(', ')}`);
  const errors=regressions(docs);
  if(errors.length){console.error(errors.join('\n'));process.exitCode=1}
  console.log(`Проверено файлов: ${docs.size}. Известных расхождений: ${errors.length}. Остальные утверждения требуют сверки.`);
}
