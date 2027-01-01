// Build the library from the same artwork, scenes and inventory as the rink.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const entries=[];
  const index=JSON.parse($('assetIndex')?.textContent||'{}');
  const svg=()=>document.createElementNS('http://www.w3.org/2000/svg','svg');
  const add=(group,name,draw,run,keywords='')=>entries.push({group,name,draw,run,keywords});
  const icon=glyph=>host=>{host.textContent=glyph};
  const play=key=>document.querySelector(`[data-scene="${key}"]`).click();
  function image(url){return host=>{
    const img=new Image();img.loading='lazy';img.alt='';img.src=url;host.append(img);
  }}
  // Keep the original gradients and <use> references inside each illustration.
  function artwork(defs,node,box){
    const frame=svg();frame.setAttribute('viewBox',box);frame.append(defs.cloneNode(true),node.cloneNode(true));
    return image('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(frame)));
  }
  function showLibrary(on){
    $('assetPanel').hidden=!on;$('motionView').hidden=on;
    $('library').setAttribute('aria-pressed',String(on));$('motions').setAttribute('aria-pressed',String(!on));
    if(on){$('loop').checked=false;render()}else $('replay').click();
    window.scrollTo(0,0);
  }
  const defs=$('ice').querySelector('defs');
  for(const [kind,name,scene] of [['keeper','Вратарь','fifth'],['blue','Полевой','pass'],['red','Соперник','steal']]){
    const g=document.createElementNS(defs.namespaceURI,'g');visuals.player(g,kind,'1');
    add('Игроки',name,artwork(defs,g,'-62 -88 124 109'),()=>play(scene));
    const parts={core:['Корпус','-42 -88 84 84'],blade:['Крюк','10 -12 45 25'],lead:['Ведущий конёк','-5 -26 37 39'],helmet:['Шлем','-28 -25 56 48'],stick:['Клюшка','-43 -52 103 73'],mitt:['Ловушка','6 -42 54 52'],
      glove:['Крага','-34 -41 28 28'],foot:['Конёк','-32 -29 34 39']};
    for(const [part,[label,box]] of Object.entries(parts)){
      const joint=g.querySelector('.iw-'+part);if(!joint)continue;
      const swatch=joint.cloneNode(true);
      swatch.setAttribute('stroke','#102440');swatch.setAttribute('stroke-width','2.4');swatch.setAttribute('stroke-linejoin','round');swatch.setAttribute('color',kind==='red'?'#1676ea':'#f74235');
      add('Детали',`${name} · ${label}`,artwork(defs,swatch,box),()=>play(scene));
    }
  }
  for(const opt of $('skin').options){
    add('Форма',opt.textContent,artwork(defs,window.previewKit(opt.value),'-62 -88 124 109'),()=>{$('skin').value=opt.value;$('skin').onchange();play('fifth')});
  }
  const products=new Set();
  function addModel(kind,model,draw,run=null){
    add(Equipment.stock[kind]?.label??model.label,model.name,draw,run);
    // Sketches can have a provisional price; a real product need not have player artwork.
    const product=Equipment.product(kind,model.id);
    if(!product&&model.price==null)return;
    const entry=entries.at(-1);
    entry.caption=product?Collection.terms(product):'Только просмотр';
    products.add(entry);
  }
  for(const [kind,stock] of Object.entries(Equipment.stock)){
    const shelf=svg();shelf.innerHTML=window.lokoArt?.[kind]||'';
    for(const model of stock.models){
      const item=shelf.querySelector('#item-'+model.id);
      item?.removeAttribute('transform');
      const draw=item?artwork(shelf.querySelector('defs'),item,'-96 -102 192 192'):icon('◆');
      addModel(kind,model,draw,()=>{
        $(kind).value=String(model.id);$(kind).onchange();
        if($('disk').style.opacity==='0')play('pass');
      });
    }
  }
  for(const [kind,models] of Object.entries({...Collection.items,practice:Collection.jerseys})){
    for(const model of models)addModel(kind,model,image('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(model.art)));
  }
  for(const b of document.querySelectorAll('[data-scene]')){
    add('Движения',b.textContent,icon('▷'),()=>b.click(),b.dataset.scene);
  }
  const words=new Map();
  for(const topic of topics)for(const [question,answer] of topic.items){
    const word=answer.toLowerCase();
    if(!words.has(word))words.set(word,question);
  }
  for(const [word,symbol] of Object.entries(pictures)) add('Подсказки',word,icon(symbol),null,symbol+' '+(words.get(word)||''));
  const net=$('ice').querySelector('.iw-net').parentNode;
  add('Площадка','Ворота и сигнал за бортом',artwork(defs,net,'635 8 165 263'),()=>play('goal'));
  const rink=$('ice').cloneNode(true);
  for(const id of ['figures','disk','layer'])rink.querySelector('#'+id).remove();
  add('Площадка','Лёд и разметка',image('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(rink))),()=>play('pass'));
  const labels={puck:'Шайба',eraser:'Ластик',helmet:'Шлем'};
  const source=svg();source.innerHTML=index.defs||'';
  for(const shape of source.querySelectorAll(':scope > g[id],:scope > symbol[id]')){
    add('Рисунки на льду',labels[shape.id]||shape.id,artwork(defs,shape,'-56 -56 112 112'),null,shape.id);
  }
  for(const file of index.files||[]){
    const url=file.split('/').map(encodeURIComponent).join('/');
    const type=/\.(wav|mp3|m4a|ogg)$/i.test(file)?'audio':/\.(mp4|webm)$/i.test(file)?'video':'image';
    add({image:'Изображения',audio:'Звуки',video:'Видео'}[type],file,type==='image'?image(url):(host,large)=>{
      if(!large)return icon(type==='audio'?'♫':'▷')(host);
      const media=document.createElement(type);media.controls=true;media.src=url;host.append(media);
    });
  }
  function open(item){
    $('assetName').textContent=item.name;$('assetGroup').textContent=[item.group,item.caption].filter(Boolean).join(' · ');
    $('large').replaceChildren();item.draw($('large'),true);
    $('tryAsset').hidden=!item.run;
    $('tryAsset').textContent=item.group==='Движения'?'Проиграть →':'На лёд →';
    $('tryAsset').onclick=()=>{$('detail').close();showLibrary(false);item.run()};
    $('detail').showModal();
  }
  function render(){
    const query=$('search').value.trim().toLowerCase(),group=$('filter').value;
    const matches=entries.filter(e=>(!group||group===e.group||(group==='shop'&&products.has(e)))&&`${e.group} ${e.name} ${e.keywords}`.toLowerCase().includes(query));
    $('countAssets').textContent=`${matches.length} из ${entries.length}`;
    $('empty').hidden=!!matches.length;
    $('tiles').replaceChildren(...matches.map(item=>{
      const b=document.createElement('button'),thumb=document.createElement('span'),tag=document.createElement('small');
      thumb.className='thumb';thumb.setAttribute('aria-hidden','true');item.draw(thumb,false);
      tag.textContent=item.group;b.append(thumb,item.name,tag);b.onclick=()=>open(item);return b;
    }));
  }
  $('filter').add(new Option('Все категории',''));
  $('filter').add(new Option('Магазин · все товары','shop'));
  for(const group of new Set(entries.map(e=>e.group)))$('filter').add(new Option(group,group));
  $('detail').onclose=()=>$('large').replaceChildren();
  $('search').oninput=$('filter').onchange=render;
  $('library').onclick=()=>showLibrary(true);$('motions').onclick=()=>showLibrary(false);
  if(location.hash==='#shop')$('filter').value='shop';
  if(['#assets','#shop'].includes(location.hash))showLibrary(true);
})();
