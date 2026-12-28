// Loaded by course.local.html only. Course data is JSON, never executable HTML.
window.courseRun=(()=>{
  const pack=JSON.parse(document.getElementById('course-pack').textContent);
  const sections=pack.sections;
  document.title=pack.title;
  window.topics=sections;
  const intro=document.createElement('dialog');
  intro.id='courseIntro';
  document.body.append(intro);
  function welcome(section,begin){
    intro.replaceChildren();
    for(const [tag,value] of [['small',pack.title],['h2',section.name],['p',section.objective],['p',section.intro]]){
      const el=document.createElement(tag);el.textContent=value;intro.append(el);
    }
    const ok=document.createElement('button');ok.textContent='Начать';ok.onclick=()=>intro.close();
    intro.append(ok);intro.onclose=begin;intro.showModal();
  }
  function deal(section,shuffle){
    return section.items.map(([prompt,answer,hint,meta])=>{
      const m={...meta};
      if(m.options){
        m.options=shuffle([...m.options]);
        if(m.kind===4&&m.options.join(' ')===answer)m.options.push(m.options.shift());
      }
      return [prompt,answer,hint,m];
    });
  }
  function setup(){
    $('restart').textContent='↻ Сначала';
    $('modes').style.display='none';
    $('topic').setAttribute('aria-label','Серия курса');
    sections.forEach((s,i)=>$('topic').add(new Option(`${i+1}. ${s.name}`,i)));
    $('next').onclick=()=>{
      topic=(topic+1)%sections.length;
      $('topic').value=String(topic);start();
    };
  }
  function results(){
    const last=topic===sections.length-1;
    $('repeat').textContent=demo?'Играть':'Повторить';
    $('next').hidden=demo;
    $('next').textContent=last?'К началу курса':sections[topic].lesson===sections[topic+1].lesson?'Продолжить →':'Следующий урок →';
  }
  return {setup,results,welcome,deal,intro,saveKey:`iceWords.course.v1:${pack.id}:${pack.revision}`};
})();
