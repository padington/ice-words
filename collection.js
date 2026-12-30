// Season catalogue. Only models in byId can be sold through Equipment.
window.Collection=(()=>{
  const byId=Object.create(null);
  function shelf(kind,rows,describe){
    const index=byId[kind]=[];
    const models=rows.map(([id,name,...data])=>{
      if(!Number.isInteger(id)||id<0||id>99)throw Error('Invalid product ID: '+kind+':'+id);
      if(index[id])throw Error('Duplicate product ID: '+kind+':'+id);
      const item=Object.freeze({id,name,...describe(id,...data)});
      index[id]=item;
      return item;
    });
    Object.freeze(index);
    return models;
  }
  // [permanent wallet / drawing ID, name, price band, colour]. Row order is display only.
  const shirts=[
    [0,'Красная команда',2,'e83a46'],[1,'Синяя команда',2,'2675ed'],[2,'Лес',3,'149963'],
    [3,'Пчёлы',4,'ffd047'],[4,'Апельсин',5,'ff8728'],[5,'Полярники',6,'e2f9ff'],
    [6,'Тигры',8,'f59623'],[7,'Акулы',10,'19b7bc'],[8,'Ночная лига',12,'433784'],
    [9,'Киберхоккей',14,'9b44fe'],[10,'Северное сияние',16,'41eac1'],[11,'Чемпионы',18,'faba28']
  ];
  const gear={
    visors:['Визоры',visorArt,[
      [0,'Ледник',10,'00bfff'],[1,'Янтарь',10,'ffab13'],[2,'Рубин',12,'ff2763'],
      [3,'Аметист',12,'974dff'],[4,'Мята',14,'00d891'],[5,'Закат',14,'ff6024']
    ]],
    kits:['Форма соперников',kitsArt,shirts],
    gloves:['Перчатки',glovesArt,[
      [0,'Красный старт',2,'ed364d'],[1,'Синий лёд',2,'298aff'],[2,'Полярные',3,'e2f6ff'],
      [3,'Тигровые',5,'ff9324'],[4,'Импульс',8,'36e7ba'],[5,'Космос',12,'9865ff']
    ]],
    skates:['Коньки',skatesArt,[
      [0,'Красные шнурки',3,'ff4354'],[1,'Синие шнурки',3,'328bff'],[2,'Серебряные',5,'ccddef'],
      [3,'Снежные',7,'8ffaff'],[4,'Турбо',11,'91ff40'],[5,'Огненные',15,'ff6b18']
    ]],
    helmets:['Шлемы',helmetsArt,[
      [0,'Красный',4,'ed3548'],[1,'Синий',4,'207af8'],[2,'Чёрный матовый',5,'29354a'],[3,'Белый полярный',6,'f4fbff'],
      [4,'Акулий плавник',8,'23bec6'],[5,'Тигриный',10,'ff9729'],[6,'Зеркальный визор',13,'8776ec'],[7,'Золотой капитан',17,'ffc431']
    ]],
    goalie:['Экипировка вратаря',goalieArt,[
      [0,'Красная стена',5,'f6364a'],[1,'Синяя стена',5,'157bfc'],[2,'Стальная хватка',5,'b5d1eb'],[3,'Белый медведь',7,'edffff'],
      [4,'Акула',9,'16bdcf'],[5,'Дракон',11,'ef542e'],[6,'Ледяной страж',14,'86edff'],[7,'Робот',18,'9785fe']
    ]]
  };
  // Unpriced or preview-only sections do not participate in wallet lookup.
  const groups={
    goals:['Празднования',[6,7,9,11,14,17],'54f4cb ffd049 4baaff ff6370 b585ff ff932f'],
    badges:['Эмблемы соперников',null,'93befc d99f6e f89723 22ced6 ffc52a fc5341'],
    fans:['Болельщики',[10,12,15,18],'68b8ff 44eccb ff5964 ffc442'],
    rink:['Ледовая площадка',[12,13,15,17],'1aacde f94457 195ff3 33ffcf'],
    arena:['Арена',[15,16,18,19],'5fbafa 35fcb6 ffe675 ffb63f'],
    legends:['Легендарная коллекция',[20,20],'ffc936 ad81ff']
  };
  const names={
    goals:["Конфетти","Чемпион","На коленях","Командное объятие","Световое шоу","Салют"],
    badges:["Волки","Медведи","Тигры","Акулы","Орлы","Драконы"],
    fans:["Первые фанаты","Фан-сектор","Клубные шарфы","Полные трибуны"],
    rink:["Клубные борта","Профессиональные ворота","Фирменная разметка льда","Подсветка бортов"],
    arena:["Крытый каток","Большое электронное табло","Система прожекторов","Арена чемпионов"],
    legends:["Король льда","Космическая шайба"],
  };
  function kitsArt(i,c){
    const ink='#102440', snow='#f3fbff', ice='#8eeaff', blue='#103687';
    const p=(d,fill)=>`<path d="${d}" fill="${fill}"/>`;
    const pair=s=>s+`<g transform="scale(-1 1)">${s}</g>`;
    // Right sleeve, measured from the shoulder line. Keep the inner 11 units clear.
    const cap='M10 0H12Q25 1 29 14L16 10Z';
    const cuff='M26 19L23 24L15 21L16 15Z';
    let sleeve,hem,edge;
    switch(i){
      case 0: // Красная команда — синий реглан с белым кантом
        hem='#1676ea'; edge=snow;
        sleeve=p('M9 0H12Q25 1 29 14L23 24L15 21L12 9Z',snow)+
          p('M12 0Q25 1 29 14L23 24L16 21L15 9Z',hem)+p(cuff,blue);
        break;
      case 1: // Синяя команда
        hem=blue; edge=ice;
        sleeve=p(cap,blue)+p('M28 12L26 16L16 13L14 8Z',snow)+p(cuff,ice);
        break;
      case 2: // Лес — ярусы хвои
        hem='#073e39'; edge='#a2ed88';
        sleeve=p('M15 21L17 14L13 15L19 4L25 16L22 15L25 20L23 24Z',hem)+
          p('M13 15L19 4L24 14L19 10Z',edge);
        break;
      case 3: // Пчёлы
        hem=ink; edge=c;
        sleeve=p('M23 5Q27 8 28 12L13 7L11 1Z',ink)+p('M28 15L25 20L14 16L15 10Z',ink);
        break;
      case 4: // Апельсин — дольки
        hem='#c63a18'; edge='#fff5bc';
        sleeve=p('M13 8Q17 3 22 5L28 13Q18 23 13 8Z',edge)+
          p('M15 9Q17 6 21 7L21 13ZM16 11L20 15Q17 15 16 11ZM23 9L26 13L23 15Z',c)+p(cuff,hem);
        break;
      case 5: // Полярники — ломаная граница льда
        hem='#1564bc'; edge=ice;
        sleeve=p('M14 13L17 4L20 11L23 7L29 14L23 24L15 21Z',hem)+
          p('M14 13L17 4L20 11L17 9Z M20 11L23 7L28 14L23 11Z',ice);
        break;
      case 6: // Тигры
        hem='#241c32'; edge='#ffe8bc';
        sleeve=p('M15 1L22 4L12 12ZM25 7L29 14L14 16ZM26 18L23 24L14 20Z',hem);
        break;
      case 7: // Акулы — зубцы на тёмной ленте
        hem='#073654'; edge=snow;
        sleeve=p('M14 7L29 14L23 24L15 21Z',hem)+
          p('M14 7L28 13L23 18L22 12L17 17Z',snow);
        break;
      case 8: // Ночная лига
        hem='#191b48'; edge='#c8b6ff';
        sleeve=p(cap,hem)+p(cuff,hem)+p('M20 4L22 10L27 12L22 13L20 19L18 13L13 11L18 10Z',edge);
        break;
      case 9: // Киберхоккей
        hem='#251553'; edge='#52fff1';
        sleeve=p('M14 1L21 4V10H28L29 14L25 20H18V14H13V8H14Z',hem)+
          p('M16 3L19 4V12H28L26 15H16Z',edge);
        break;
      case 10: // Северное сияние
        hem='#14326a'; edge='#ac78ff';
        sleeve=p('M12 2C19 16 22 1 29 14L23 24L15 21Z',hem)+
          p('M14 10C19 19 24 6 28 15C23 13 20 24 14 15Z',edge)+
          p('M14 8Q18 13 25 9Q18 17 14 11Z',ice);
        break;
      case 11: // Чемпионы — корона в крое кокетки
        hem=ink; edge=c;
        sleeve=p('M9 0H12Q25 1 29 14L23 24L15 21L15 11Z',ink)+
          p('M14 8L19 12L22 6L23 13L28 12L24 18L15 15Z',c)+p('M16 17L24 20L23 22L16 20Z',snow);
        break;
    }
    const jersey=large=>{
      const bottom=large?33:29, band=large?25:24;
      const shape=`M-16 ${bottom}L-15 21L-23 24L-29 14Q-25 1 -12 0H12Q25 1 29 14L23 24L15 21L16 ${bottom}Q0 ${bottom+4} -16 ${bottom}Z`;
      const stripe=`M-15 ${band}Q0 ${band+4} 15 ${band}L16 ${bottom}Q0 ${bottom+4} -16 ${bottom}Z`;
      const trim=i===3||i===11?band+(large?3:2):band;
      const collar=large?'M-8 0Q0 5 8 0L0 9Z':'M-8 1L0 8L8 1Z';
      return `<g stroke="none" stroke-linejoin="round" stroke-linecap="round">`+
        p(shape,i===11?'#233f76':c)+pair(sleeve)+p(stripe,hem)+
        p(`M-15 ${trim}Q0 ${trim+4} 15 ${trim}v${large?2:1.5}Q0 ${trim+(large?6:5.5)} -15 ${trim+(large?2:1.5)}Z`,edge)+
        `<path d="M12 10L15 21L16 ${bottom}L11 ${bottom}Q14 22 12 10M15 21L28 15L23 24Z" fill="${ink}" opacity=".22"/>`+
        `<path d="M-24 8Q-21 4 -15 3" fill="none" stroke="white" opacity=".4" stroke-width="1.6"/>`+
        `<path d="${collar}" fill="${ink}" stroke="${i===3||i===11?snow:edge}" stroke-width="1.8"/>`+
        (large?`<path d="M-3 5L3 9M3 5L-3 9" stroke="${snow}" stroke-width="1.2"/>`:'')+
        `<path d="${shape}" fill="none" stroke="${ink}" stroke-width="${large?1.5:2.3}"/></g>`;
    };
    const card=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100"><g transform="translate(60 10) scale(1.8 2.3)">${jersey(true)}</g></svg>`;
    const field=`<g transform="translate(0 -48)">${jersey(false)}</g>`;
    return {card,field};
  }
  // Practice jerseys share the season palette, not opponent artwork or wallet keys.
  function practiceArt(i,base){
    const snow='#fff8e6', ink='#0c203c';
    const [accent,edge,yoke]=[
      ['#162d64',snow,0],['#0b2c66','#baf0ff',1],['#083a34','#ffebbc',2],
      ['#211f2a','#fff6d2',3],['#42235d','#fff3cc',1],['#215780','#4dc7e4',2],
      ['#211f30','#ffead3',3],['#052c40','#c6ffff',0],['#161833','#bcbfff',2],
      ['#2c1651','#58ffec',3],['#11305b','#bb8dff',2],['#28263c','#fff1c5',1]
    ][i];
    const path=(d,fill,stroke='none',w=1)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
    const line=(d,c,w=1)=>path(d,'none',c,w);
    const pair=part=>part+`<g transform="scale(-1 1)">${part}</g>`;
    const logo=[
      'M-10 -5L5 -5L0 0L10 0L-5 9L-1 3H-6L-3 -1H-8Z',
      'M0 -10L3 -3L10 0L3 3L0 10L-3 3L-10 0L-3 -3Z',
      'M0 -11L7 -2H4L10 6H2V9H-2V6H-10L-4 -2H-7Z',
      'M-10 -7L-2 -4V3L-9 0ZM10 -7L2 -4V3L9 0ZM-4 4H4L0 10Z',
      'M-10 -3L0 -1L-6 -8ZM-10 0L-2 2L-6 8ZM-3 9L1 2L5 8ZM7 6L3 0L10 -2ZM-3 -9L2 -2L8 -9Z',
      'M-11 5L-4 -6L-1 -2L4 -10L12 5L4 2L-2 7Z',
      'M-10 -7L-4 -5L-1 6L-5 2ZM-2 -9L3 -7L2 10L-1 5ZM5 -6L11 -8L7 3L4 6Z',
      'M-11 5Q-2 0 -3 -10Q6 -6 7 3L11 4L4 7L-3 4Z',
      'M4 -10Q-4 -1 8 5Q-6 12 -9 -1Q-9 -9 4 -10ZM7 -6L8 -3L11 -2L8 -1L7 2L6 -1L3 -2L6 -3Z',
      'M-10 -6L0 -1L10 -6V-1L0 4L-10 -1ZM-8 2L0 6L8 2L0 10Z',
      'M-10 -4Q-5 -10 0 -6T10 -9V-3Q6 3 0 -1T-10 2ZM-10 5Q-4 -1 1 3T10 1L10 6Q5 10 0 7T-10 9Z',
      'M-10 -7L-5 -2L0 -9L5 -2L10 -7L7 4H-7ZM-7 6H7V9H-7Z'
    ][i];
    // Representative sleeve treatment at both scales. Keep the number clear on ice.
    const motif=[
      'M13 4H24L36 12H15Z','M12 0L29 1L38 15L24 10Z',
      'M10 0H31L36 15L26 10L22 15L18 10Z','M11 0H32L39 9L23 15L16 8Z'
    ][yoke];
    const bands=[
      'M-20 41H20V57H-20Z','M-19 58H19V66H-19Z',
      'M-20 55L-9 60L0 55L9 60L20 55V65H-20Z','M-20 51H20V55H-20ZM-20 59H20V65H-20Z',
      'M-20 51L20 61V67L-20 57Z','M-20 61L-11 52L-5 58L6 49L20 61V65H-20Z',
      'M-20 49L-6 58L-20 54ZM20 49L6 58L20 54ZM-20 60H20V66H-20Z',
      'M-20 54Q-12 49 0 55T20 54V63Q10 67 0 62T-20 63Z',
      'M-20 57L0 62L20 57V66H-20Z','M-20 54H-7L0 61L7 54H20V61H9L0 68L-9 61H-20Z',
      'M-20 58Q-8 48 0 55T20 50V61Q8 69 0 62T-20 66Z','M-20 54H20V66H-20Z'
    ][i];
    const shape='M-11 7Q-6 11 0 10Q6 11 11 7L30 12L51 46L37 55L23 35L25 86Q0 93 -25 86L-23 35L-37 55L-51 46L-30 12Z';
    const shoulders=['M10 7L30 12L35 20L22 17L15 20Z','M10 7L30 12L38 25L24 23L16 26L0 19Z','M10 7L30 12L37 23L27 18L22 24L16 16Z','M10 7L30 12L39 26L26 28L19 22Z'][yoke];
    const arm=pair(path(shoulders,accent)+line('M11 9L29 14L33 20',edge,1.1)+
      path('M30 44L44 35L51 46L37 55Z',accent)+line('M28 42L43 33',edge,3)+
      line('M32 47L46 38',base,2)+line('M35 51L49 42',edge,1)+
      path('M21 23L28 39L23 35L24 71L18 80L20 53L17 38Z','#00172933')+
      line('M24 24L20 30L22 62M28 16L35 29',snow,.6));
    const shield=path('M0 -17L15 -10V2Q14 11 0 18Q-14 11 -15 2V-10Z',accent,edge,1.5)+
      path('M0 -14L12 -8V1Q11 9 0 15Q-11 9 -12 1V-8Z','none',base,.9)+path(logo,i===11?base:edge);
    const round=`<circle r="16" fill="${accent}" stroke="${edge}" stroke-width="1.8"/><circle r="13" fill="none" stroke="${base}" stroke-dasharray="1.8 1.2"/>`+path(logo,edge);
    const diamond=path('M0 -17L17 0L0 17L-17 0Z',accent,edge,1.8)+path(logo,edge);
    const embroidered=`<g transform="scale(1.3)">${path(logo,edge,accent,1.5)}</g>`;
    const crest=[round,diamond,shield,embroidered,round,diamond,embroidered,shield,round,diamond,embroidered,shield][i];
    const art=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100" stroke-linejoin="round" stroke-linecap="round">
      <defs><linearGradient id="fold"><stop stop-color="#081a38" stop-opacity=".35"/><stop offset=".27" stop-color="white" stop-opacity=".09"/><stop offset=".43" stop-color="#05182d" stop-opacity=".08"/><stop offset=".6" stop-color="white" stop-opacity=".18"/><stop offset=".85" stop-color="#122540" stop-opacity=".24"/><stop offset="1" stop-opacity=".1"/></linearGradient>
      <pattern id="mesh" width="2.6" height="2.6" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".36" fill="#001727" opacity=".32"/></pattern></defs>
      <g transform="translate(60 1)">${path(shape,base)}${arm}
      <g transform="translate(0 5) scale(1.15 1.11)">${path(bands,accent)}</g>
      ${path('M-24 78Q0 84 24 78L25 86Q0 93 -25 86Z',accent)}${line('M-24 77Q0 83 24 77',edge,2)}
      ${path(shape,'url(#mesh)')}${path(shape,'url(#fold)')}
      ${path('M-11 7Q0 1 11 7L0 20Z',ink,edge,1.6)}${line('M-7 8Q0 5 7 8',base,2)}
      ${line('M-3 12L3 15M3 12L-3 15M-2 16L2 19M2 16L-2 19',snow,1.1)}
      <g transform="translate(0 43)">${crest}</g>
      <g stroke-dasharray="1 1.6" opacity=".74">${line('M-22 84Q0 89 22 84M-20 29L-18 70M20 29L18 70',snow,.7)}</g>
      ${path('M13 81H21V86H13Z',snow,ink,.5)}${line('M15 83H19M15 85H17',ink,.65)}
      ${path(shape,'none',ink,1.8)}</g></svg>`;
    const field=`<g transform="translate(0 -48)" stroke="none">
      ${path('M-16 29L-15 21L-23 24L-29 14Q-25 1 -12 0H12Q25 1 29 14L23 24L15 21L16 29Q0 33 -16 29Z',base,ink,2.3)}
      ${pair(`<g transform="translate(2 1) scale(.66 .72)">${path(motif,accent)}</g>`+line('M17 16L26 12',edge,2.4)+line('M19 20L26 17',accent,3))}
      <g transform="translate(0 5) scale(.74 .36)">${path(bands,accent)}</g>
      ${line('M-14 27Q0 30 14 27',edge,1.6)}${path('M-8 0L0 8L8 0Z',ink,edge,1.6)}
      ${path('M-16 10L-12 19L-16 25M16 10L12 20L16 25',ink+'55')}</g>`;
    return {art,field};
  }
  function skatesArt(i,c){
    const ink='#102440', snow='#f3fbff', steel='#8eeaff';
    const shell=['#253956','#192d52',c,'#1654a6','#10343e','#401d39'][i];
    const p=(d,f,s='none',w=3)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
    const l=(d,s,w)=>p(d,'none',s,w);
    const group=body=>`<g stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
    const runner='M-5 -4V1H8V-4M-7 2H9Q13 2 14 -1';
    const sock=p('M-8 -21Q-2 -26 7 -21L5 -10L-6 -9Z',snow,ink,2)+
      l('M-7 -17Q0 -15 6 -17','currentColor',4)+l('M-6 -13Q0 -11 5 -13',ink,1.2);
    const boot='M-7 -11.5L4 -11L6 -7Q14 -6 13 -2H-7Z';
    const mark=[
      p('M-6 -10H-4L-2 -4H-6Z',c)+l('M-1 -8L4 -9M1 -4.8L6 -6',c,2.2),
      p('M-6 -9L-2 -5H-6ZM-6 -4H10V-3H-6Z',c)+l('M-1 -9L6 -5M4 -9L0 -5',c,2.3),
      p('M-7 -3L3 -10L5 -7L0 -3ZM5 -3L9 -6L12 -3Z','#6886a7')+p('M-6 -10H1L-6 -5Z',snow)+l('M1 -7L5 -8',ink,1.6),
      p('M-7 -4L-4 -6L0 -4L4 -7L7 -5L10 -6L13 -3H-7Z',c)+l('M-2 -10V-4M-5 -9L1 -5M-5 -5L1 -9',snow,1.5),
      p('M-7 -8H0L-2 -11L10 -5L-2 -3L0 -5H-7Z',c)+l('M-6 -10H-4',snow,1.3),
      p('M-7 -10Q-4 -7 -1 -7L-2 -11Q2 -10 4 -6L4 -8Q10 -6 12 -3H-5Z',c)+p('M-4 -6L2 -4L1 -7L9 -3H-3Z','#ffd54d')
    ][i];
    const field=group(l(runner,ink,3.3)+l(runner,'#d6faff',1.6)+sock+
      p(boot,shell,ink,2.2)+mark+p('M-6 -4H11L12 -3H-6Z','#04162c66')+
      l('M-5 -10L-3 -9.5M9 -5L11 -4',snow,1.1));

    const blade='M12 84H94Q103 84 108 78L111 81Q106 91 94 91H19Q13 91 12 84Z';
    const body='M17 14Q17 9 23 10L44 15L52 11Q57 9 59 15L64 36Q67 45 78 48L96 53Q108 56 106 69L101 73H21Q13 73 14 63L18 41Z';
    // The close-up has stitched panels and metal fittings. The rink keeps its simpler silhouette.
    const rivet=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#213145" stroke="url(#metal)" stroke-width="1.2"/>`;
    const laces=[[42,25,58,20],[45,33,61,29],[49,41,64,37],[55,48,69,44],[63,54,77,50]].slice(0,i>3?2:5);
    const eyelets=laces.map(([x,y,u,v])=>rivet(x,y,3.3)+rivet(u,v,3.3)).join('');
    const cord=laces.map(([x,y,u,v],n)=>{
      const [a,b]=i===1&&n<4?laces[n^1].slice(2):[u,v];
      const d=`M${x} ${y}Q${x+6} ${(y+b)/2+2} ${a} ${b}`;
      return l(d,ink,5)+l(d,i<2?c:i===2?'#647997':snow,3.4)+l(d,'#ffffff66',.8);
    }).join('');
    const motif=[
      p('M20 30L30 34L40 63H18L18 53L28 56Z',c)+l('M22 18L37 22',c,5),
      p('M20 34L43 56L34 56L19 44ZM18 49L31 61H17Z',c)+l('M21 65H98',c,4),
      p('M17 62L50 17L56 16L60 35L36 65ZM47 65L65 43L74 49L65 65Z','#7290ad')+
        p('M21 18L45 23L20 50ZM39 64L61 37L64 41L47 64Z',snow),
      p('M17 56L28 48L44 57L56 48L70 59L83 51L104 62V67H17Z',c)+
        l('M33 25V55M20 32L46 48M20 48L46 32',snow,4)+l('M27 28L33 33L39 28M27 52L33 47L39 52',snow,3),
      p('M18 40L48 44L38 25L89 56L37 65L48 56L17 54Z',c)+p('M21 26L34 28L39 37L21 34Z',snow),
      p('M17 32Q27 47 39 47Q31 35 34 21Q55 35 61 53L59 40Q69 50 83 53Q96 56 100 65H24Q14 56 17 32Z',c)+
        p('M23 48Q34 56 49 57L45 40Q54 46 60 58L67 55L89 65H34Q26 62 23 48Z','#ffd54d')
    ][i];
    const card=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100">
      <defs>
        <linearGradient id="metal"><stop stop-color="#7493b0"/><stop offset=".22" stop-color="#f5ffff"/><stop offset=".42" stop-color="#95b6d7"/><stop offset=".67" stop-color="#47638b"/><stop offset=".78" stop-color="#ebfbff"/><stop offset="1" stop-color="#98bdda"/></linearGradient>
        <linearGradient id="leather" x2=".25" y2="1"><stop stop-color="white" stop-opacity=".38"/><stop offset=".38" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#040d24" stop-opacity=".36"/></linearGradient>
      </defs>`+group(
      '<ellipse cx="62" cy="92" rx="48" ry="3.5" fill="#160e19" opacity=".42"/>'+
      p('M24 70H94L91 85H77Q74 76 60 76H53Q41 76 39 85H27Z',snow,ink)+
      p('M26 73H92L91 78L76 75H40L27 80Z','#a6c5df')+p(blade,'url(#metal)',ink)+
      l('M18 86H92Q101 86 106 82',snow,1.4)+l('M21 90H95','#6084a3',1)+
      rivet(33,79,1.6)+rivet(84,79,1.6)+
      p('M22 23L15 7Q14 4 19 5L40 12L56 5L61 15L47 29Z','#213043',ink,2)+
      l('M18 7L42 15L55 8','#b2d8f7',2)+p(body,shell,ink)+
      p('M18 63H78Q79 55 87 52L97 55Q105 57 105 68L100 71H21Z',ink)+
      p('M35 15Q46 43 60 61L84 52L66 40L57 12Z','#101f35')+motif+
      p(body,'url(#leather)')+
      // Moulded heel cup and layered ankle binding, clear of the side graphic.
      p('M18 41L23 33L21 52Q20 60 29 64H17Z','#07152c77')+
      l('M19 40L21 27M22 20L36 24','#f4ffff88',1.4)+
      p('M36 15L43 18L52 14L53 17L44 22L37 19Z','#0b1936')+
      l('M37 17L43 19L51 16','url(#metal)',1.6)+
      l('M28 75L30 82M80 77L88 77M39 83Q43 74 55 75H63Q74 76 76 83','#5383ac',1.3)+
      l('M30 75H37M80 75H89',snow,1.8)+
      '<path d="M20 24L21 41Q13 61 22 65H77M31 21L37 34M82 63Q85 56 96 58" fill="none" stroke="#e6f4ff" stroke-width="1.1" stroke-dasharray="1.2 2.4" opacity=".78"/>'+
      l('M22 15L43 20L53 15',i===2?snow:'#6484a4',2)+eyelets+cord+
      p('M79 67Q82 53 92 54Q105 55 105 67Z','#142842')+
      p('M80 66Q87 49 99 57L103 62Q93 57 88 65Z','#6593ba')+
      l('M88 64L90 62M94 64L96 62M100 64L101 63','#060f21',1.7)+
      l('M86 59Q92 54 99 60',steel,1.7)+l('M20 69H97','#59738e',1.5)+
      l('M24 70H45M74 70H96','#b2daea',.85)+rivet(24,68,1.35)+rivet(74,68,1.35)+p(body,'none',ink,2.3)+
      l('M19 13L39 17M17 52L19 44','#ffffff99',1.5)
    )+'</svg>';
    return {card,field};
  }
  function glovesArt(i,c){
    const ink='#091d37',light=['#fff2cb','#a2f4ff','#1e79ac','#2e1e35','#101e42','#ffcaff'][i];
    const stripe=['M-5 0H5','M-5 1L0 -1L5 1','M-5 0H5M0 -2V2','M-4 -2L-2 2M0 -2L2 2M4 -2L6 2','M-5 1H-2L0 -2L1 1H5','M-5 1L-2 -1L1 1L4 -1'][i];
    const mark=`<path d="${stripe}" stroke="${light}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
    // Split foam blocks, bound edges and a contrasting gusset behind each finger.
    const pad=y=>`<g transform="translate(0 ${y})">
      <rect width="15" height="17" rx="5" fill="${c}"/>
      <rect width="15" height="17" rx="5" stroke="none" fill="url(#foam)"/>
      <path d="M3 10V6Q3 3 9 3" fill="none" stroke="#fff" opacity=".74" stroke-width="1.45" stroke-linecap="round"/>
      <path d="M4 13H11" stroke="${light}" stroke-width=".95" stroke-dasharray="1.4 1" opacity=".8"/></g>`;
    const glove=`<g stroke="${ink}" stroke-width="2.4" stroke-linejoin="round">
      <path d="M28 61Q16 55 22 34L28 18Q33 10 41 14Q55 3 67 10Q84 5 90 22L94 51L84 70H35Z" fill="${ink}"/>
      ${[0,1,2,3].map(j=>`<g transform="translate(${29+15*j} ${[21,14,12,17][j]}) rotate(${j*4-6})">
        <path d="M0 0Q8 -7 15 0L18 33H0Z" fill="#354967"/>
        ${pad(-2)}${pad(16)}</g>`).join('')}
      <path d="M33 51Q60 39 89 47L83 66L36 70Z" fill="${c}"/>
      <path d="M33 51Q60 39 89 47L83 66L36 70Z" fill="url(#foam)" stroke="none"/>
      <path d="M42 51Q61 45 83 47" fill="none" stroke="white" opacity=".68" stroke-width="1.25"/>
      <path d="M30 67L87 60L94 82L34 93Z" fill="${c}"/>
      <path d="M30 67L87 60L94 82L34 93Z" fill="url(#foam)" stroke="none"/>
      <path d="M34 84L91 73L94 82L34 93Z" fill="${ink}" opacity=".72"/>
      <path d="M34 81L90 71" stroke="${light}" stroke-width="2"/>
      <path d="M62 64L70 74M70 63L78 73M78 62L86 72" stroke="${ink}" opacity=".48" stroke-width="1.6"/>
      <path d="M38 89L89 79" stroke="#ddedff" stroke-width="1.3" stroke-dasharray="2 2"/>
      <path d="M38 69Q15 67 12 40Q12 30 25 33L45 56Z" fill="${c}"/>
      <path d="M38 69Q15 67 12 40Q12 30 25 33L45 56Z" fill="url(#foam)" stroke="none"/>
      <path d="M17 45Q20 60 36 65" fill="none" stroke="${light}" stroke-dasharray="2 1.6" stroke-width="1.1"/>
      <path d="M20 53L33 44" stroke="${ink}" stroke-width="2"/>
      <path d="M16 42Q19 36 24 38M38 55L30 62M41 72L59 69" stroke="white" opacity=".7" fill="none"/>
      <g transform="translate(61 55) rotate(-7) scale(3 2.5)">${mark}</g>
    </g>`;
    const card=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100">
      <defs><radialGradient id="foam" cx=".33" cy=".2" r=".86">
        <stop stop-color="white" stop-opacity=".38"/><stop offset=".45" stop-color="white" stop-opacity="0"/>
        <stop offset=".8" stop-color="#091736" stop-opacity=".29"/><stop offset="1" stop-color="#08132f" stop-opacity=".65"/>
      </radialGradient></defs>
      <ellipse cx="56" cy="92" rx="37" ry="4" fill="#06142a" opacity=".52"/>${glove}</svg>`;
    const cuff=`<path d="M-7 -4L-6 -9H6L7 -3Z" fill="${c}"/><g transform="translate(0 -6) scale(.88 .7)">${mark}</g>`;
    const seam='<path d="M-5 5Q0 7 4 5" fill="none" stroke="#051530" stroke-width="1.3" opacity=".52"/>';
    const field=cuff+`<path d="M-7 -1Q-7 -5 -2 -4L5 -3Q10 -1 6 5L3 7H-4Q-8 6 -7 -1Z" fill="${c}"/>
      <path d="M-4 0V4M0 0V5M4 0L3 4" stroke="${ink}" stroke-width="1.35"/><path d="M-6 -1L0 -2" stroke="${light}" stroke-width="1.6"/>`;
    const grip=cuff+`<path d="M-7 -1Q-8 -5 -4 -5H4Q7 -5 6 -1H1L-2 -2ZM-7 2.6H5Q6 7 0 7H-4Q-7 7 -7 2Z" fill="${c}"/><path d="M-4 3V5M0 3V5M3 3V4M-4 -3H0" stroke="${ink}"/>`;
    return {card,field:field+seam,grip:grip+seam};
  }
  // Use the same shell and decals on the shelf and the player. Keep the eye line clear.
  function helmetsArt(i,c){
    const ink='#0c1e37',snow='#f3fbff';
    const trim=['#9c173b','#103b9b','#121925','#6095bb','#116375','#672d2c','#332467','#ad5919'][i];
    const mark=[
      'M-14 -8L-4 -18L-6 -12L6 -16L-6 -8L-5 -12Z',
      'M-16 -7L-10 -15L-3 -17L-9 -10ZM-6 -8L1 -16L6 -16L0 -10Z',
      'M-15 -7L-9 -16L-6 -17L-11 -8ZM-8 -8L-3 -16L0 -16L-4 -8Z',
      'M-15 -7L-9 -15L-5 -11L-1 -17L7 -9L0 -12L-5 -8L-9 -11Z',
      'M-15 -9L-7 -14L-5 -11L-3 -13L0 -10L2 -13L8 -12L1 -8Z',
      'M-14 -15L-8 -18L-8 -8ZM-4 -20L1 -20L-2 -10ZM5 -20L11 -18L5 -11Z',
      'M-16 -7L-6 -17L1 -17L-8 -10ZM-4 -10L4 -17L10 -15Z',
      'M-14 -15L-8 -12L-6 -18L-3 -12L3 -16L0 -9L-12 -8Z'
    ][i];
    const paint=['#fff1bb','#9deaff','#576676','#3187bb',snow,ink,'#ffc3fb',ink][i];
    const visor=i===6?'#c1a2ff':'#83d8ff';
    function render(card){
      return `<g stroke="${ink}" stroke-width="${card?1.15:2}" stroke-linejoin="round" stroke-linecap="round">
        <path d="M-11 1L-5 12L3 15H8" fill="none" stroke-width="${card?2:3}"/>
        <path d="M-5 12L1 14" stroke="#96afc5" stroke-width="1"/>
        <path data-glass="" d="M-7 -6H18L17 4Q11 8 -1 6L-7 3Z" fill="${visor}" fill-opacity="${card ? .75 : i===6 ? .29 : .14}" stroke="#36537b" stroke-width="1.1"/>
        <path d="M-2 -4L-5 1M8 -4L6 -1M16 -3L15 0M1 5Q8 7 14 5" stroke="white" opacity=".8" fill="none" stroke-width="1"/>
        ${i===6?'<path d="M-5 3Q6 6 16 3L15 5Q5 9 -3 5Z" fill="#95ffef" stroke="none"/>':''}
        <path stroke="#fff" opacity=".7" stroke-width=".6" fill="none" d="M-5 1.6H16M0 -5L2 4M7 -5L8 4M14 -5L13 4M0 6.6H14"/>
      <path fill="none" stroke="#182844" stroke-width=".9" d="M-3 12L0 16H11L14 12"/>
      <circle cx="-11" cy="2" r="3" stroke="#173254" stroke-width="1" fill="#bacada"/>
      ${i===4?'<path d="M-12 -16Q-15 -22 -11 -27Q-1 -26 5 -18Z" fill="#158fa3"/>':''}
        <path d="M-18 1Q-20 -20 0 -21Q16 -21 18 -10L21 -6L-6 -5L-7 6Q-12 9 -17 5Z" fill="${c}"/>
        <g stroke="none"><path d="M-17 -6L-7 -8L-8 5L-16 5ZM-6 -8L16 -10L19 -7L-6 -6Z" fill="${trim}"/>
        <path d="${mark}" fill="${paint}"/>
        <path d="M-14 -12Q-8 -22 5 -19L-3 -17Z" fill="white" opacity="${i===2 ? .13 : .65}"/></g>
        ${!card?'<path d="M-17 3L-8 4V5Q-13 7 -16 5ZM0 -7L17 -8V-7L0 -6Z" fill="#020d29" opacity=".48" stroke="none"/>':`<path d="M-18 1Q-20 -20 0 -21Q16 -21 18 -10L21 -6L-6 -5L-7 6Q-12 9 -17 5Z" fill="url(#shell)" stroke="none"/>
          <path d="M-16 -8Q-14 -15 -6 -18M-3 -19Q6 -20 12 -16" stroke="white" opacity="${i===2 ? .23 : .89}" stroke-width=".87" fill="none"/>
          <path d="M-16 4Q-13 6 -9 4M-5 -6L18 -7" stroke="#071a38" fill="none" stroke-width=".8"/>
          <path d="M-5 -5H17L16 -2Q6 -5 -5 -3Z" fill="#06173c" stroke="none" opacity=".46"/>
          <path d="M-3 5L4 -4H7L0 6ZM11 5L16 -4H17L14 5Z" fill="white" stroke="none" opacity=".3"/>
          ${i===4?'<path d="M-11 -21L-10 -25L-4 -22Z" fill="#99ffff" stroke="none"/>':''}
          <path d="M9 -11L11 -13M13 -10L14 -11" stroke="#c9ecff" stroke-width="1.7"/>`}
        <path d="M9 -12L11 -14M13 -11L14 -12" stroke-width="1.6"/>
        <circle cx="-12" cy="0" r="3.6" fill="${snow}" stroke-width="1.4"/><circle cx="-12" cy="0" r="1.6" fill="${ink}" stroke="none"/>
        ${card?'<path d="M-16 -4L-11 -6M-4 -7L14 -8" stroke="white" opacity=".6" stroke-width=".7"/><circle cx="-8" cy="-5" r="1.25" fill="url(#bolt)" stroke-width=".55"/><path d="M-8.6 -4.5L-7.4 -5.5" stroke-width=".4"/><circle cx="-12" r="2.8" fill="none" stroke="url(#bolt)" stroke-width="1.3"/><path d="M-6 11L-4 10L-2 13L-4 14Z" fill="url(#bolt)" stroke-width=".55"/>':''}
      </g>`;
    }
    const card=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100">
      <defs><radialGradient id="shell" cx=".32" cy=".2" r=".81">
        <stop stop-color="white" stop-opacity="${i===2 ? .13 : .55}"/><stop offset=".4" stop-color="white" stop-opacity="0"/>
        <stop offset=".75" stop-color="#021632" stop-opacity=".25"/><stop offset="1" stop-color="#031025" stop-opacity=".66"/>
      </radialGradient>
      <linearGradient id="bolt" x2=".3" y2="1"><stop stop-color="#fff"/><stop offset=".5" stop-color="#9fc0db"/><stop offset=".68" stop-color="#51688c"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>
      <ellipse cx="60" cy="93" rx="34" ry="3" fill="#0c162e" opacity=".35"/><g transform="translate(57 60) scale(2.05)">${render(true)}</g></svg>`;
    return {card,field:render(false)};
  }
  const prices=[0,25,50,100,150,250,350,450,500,600,700,800,900,1000,1100,1250,1400,1600,1800,2000,2500];
  const jerseys=shelf('practice',shirts,(id,priceBand,color)=>({
    ...practiceArt(id,'#'+color),label:'Тренировочная форма',priceBand,price:prices[priceBand]
  }));
  const practice=jerseys.map(({id,name,art,field})=>Object.freeze({id,name,art,field}));
  const items={};
  // The same drawings sit on the shop shelf, in the locker and in the home stands.
  const terraceArt=[
    `<path d="M14 30Q80 43 146 30L151 82 130 87 126 64Q80 75 34 64L30 87 9 82Z" fill="url(#red)"/>
     <path d="M21 46L16 79M139 46L144 79M30 35L25 64M130 35L135 64" stroke="#fff" stroke-width="7"/>
     <path d="M10 75L31 80M129 80L150 75" stroke="#ffce64" stroke-width="5"/><text x="80" y="60">ЛОКО</text>`,
    `<path d="M31 11L20 94M129 11L140 94" stroke="#fadd97" stroke-width="7"/>
     <path d="M129 15Q104 5 81 19T22 17L33 40 25 68Q49 81 80 66T135 64Z" fill="#28517d"/>
     <path d="M31 15Q57 5 81 19T138 17L126 40 134 68Q109 81 80 66T25 64Z" fill="url(#red)"/>
     <path d="M31 22Q57 12 81 26T132 26M27 55Q54 46 80 59T130 61" fill="none" stroke="#fff"/><text transform="translate(80 53) rotate(9)">ЛОКО</text>`,
    `<path d="M31 38V76Q80 104 129 76V38Z" fill="url(#red)"/>
     <path d="M36 47L52 84 68 51 81 88 94 51 110 84 124 47" fill="none" stroke="#d5e9f5" stroke-width="4"/>
     <ellipse cx="80" cy="37" rx="50" ry="16" fill="#fff5d8"/><ellipse cx="80" cy="37" rx="43" ry="11" fill="none" stroke="#91a8b9"/>
     <path d="M14 6L70 39M146 6L90 39" stroke="#fcb761" stroke-width="6"/><circle cx="70" cy="39" r="5" fill="#34496c"/><circle cx="90" cy="39" r="5" fill="#34496c"/>`,
    `<path d="M6 9H154" stroke="#c2d7de" stroke-width="6"/><path d="M11 10H149V68L80 92 11 68Z" fill="url(#red)"/>
     <path d="M17 15H143V63L80 85 17 63Z" fill="none" stroke="#ffd577"/>
     <path d="M35 62H125L80 77Z" fill="#193557" stroke="white" stroke-width="2"/><text x="80" y="52" style="font-size:31px">ЛОКО</text>`,
    `<path d="M3 12Q80 51 157 12" stroke="#accbdf" fill="none" stroke-width="5"/>
     ${Array.from({length:7},(_,j)=>`<g transform="translate(${14+22*j} ${35-(j-3)**2*1.75})">
       <circle cy="9" r="24" fill="url(#glow)" stroke="none"/><rect x="-6" y="-5" width="12" height="11" fill="#899eba"/>
       <ellipse cy="13" rx="9" ry="12" fill="${['#ff435c','#fff1a5','#5ce4ff'][j%3]}" stroke="#fff" stroke-width="2"/>
       <path d="M0 31V40" stroke="#ffe882"/></g>`).join('')}`,
    `<path d="M52 22H25Q27 57 68 60M108 22H135Q133 57 92 60" fill="none" stroke="#f5bc50" stroke-width="8"/>
     <path d="M47 11H113Q112 55 87 65V77H102L110 90H50L58 77H73V65Q48 55 47 11Z" fill="url(#gold)"/>
     <path d="M80 18L86 31 101 32 90 42 93 56 80 49 67 56 70 42 59 32 74 31Z" fill="#ce143a" stroke="#fff5c7" stroke-width="2"/>
     <path d="M43 10H117M57 77H103" stroke="#fff9ba" stroke-width="5"/>
     <path d="M42 89Q14 78 12 47M118 89Q146 78 148 47" fill="none" stroke="#ffd362" stroke-width="5"/>`
  ];
  items.terrace=shelf('terrace',[
    [0,'Клубные шарфы',2000],[1,'Большие флаги',3000],[2,'Барабаны',4000],
    [3,'Баннер «Локо»',5000],[4,'Свет трибун',7500],[5,'Чемпионская фан-зона',10000]
  ],(id,price)=>({
    price,label:'Фан-зона',art:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100" stroke-linecap="round" stroke-linejoin="round">
      <defs>
        <linearGradient id="red" x2=".2" y2="1"><stop stop-color="#ff5664"/><stop offset=".52" stop-color="#d91b3f"/><stop offset="1" stop-color="#85102d"/></linearGradient>
        <linearGradient id="gold"><stop stop-color="#da7621"/><stop offset=".38" stop-color="#fff6a4"/><stop offset=".73" stop-color="#f5af24"/><stop offset="1" stop-color="#ffda6d"/></linearGradient>
        <radialGradient id="glow"><stop stop-color="#ffe59c"/><stop offset="1" stop-color="#ffbd56" stop-opacity="0"/></radialGradient>
      </defs><style>text{font:900 22px Arial;fill:white;stroke:none;text-anchor:middle}</style>
      <g stroke="#101d37" stroke-width="3">${terraceArt[id]}</g></svg>`
  }));

  // One club mascot. Cards and the dressed character use the same five accessory layers.
  const mascot=(()=>{
    const p=(d,f='none',w=2,s='#251a24')=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`,e=(x,y,a,b,c,w=0)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}" stroke="#291c26" stroke-width="${w}"/>`,t=(x,y,z,v,c='white')=>`<text x="${x}" y="${y}" font-size="${z}" font-weight="1000" text-anchor="middle" fill="${c}" font-family="Arial,sans-serif">${v}</text>`,pair=fn=>[-1,1].map(k=>`<g transform="scale(${k} 1)">${fn(k)}</g>`).join(''),R='#ed253e',N='#132a4d',W='#fff9e7',G='#ffc645';
    const gear=[p('M-41 3Q-39 -30 -5 -35Q27 -38 41 3Z',R,3)
          +pair(()=>p('M12 -30Q24 -23 24 -6M3 -32V-5','none',2,'#ac142c'))
          +p('M-44 -9Q0 -17 44 -9L45 5Q0 -1 -45 5Z',N,2)
          +p('M-41 -6L-17 -8M41 -6L17 -8','none',3,W)+Array.from({length:11},(_,n)=>p('M'+(n*5-25)+' -21l2 3l2 -3','none',1,'#ff957f')).join('')+t(0,-2,10,'ЛОКО')+e(-2,-38,11,10,W,2),
    p('M15 3L29 0L45 45L25 52Z',R,3)
          +p('M26 44L43 38M23 36L40 30','none',4,W)
          +p('M29 50L30 55M36 48L37 53M42 46L44 51','none',3,N)
          +p('M-40 -8Q0 5 40 -8L38 8Q0 21 -38 8Z',N,3)
          +pair(()=>p('M18 -1L17 10M25 -2L24 9','none',4,W))+t(0,10,11,'ЛОКО'),
    p('M-24 0L-15 0L0 24L15 0H24L4 34H-4Z','#3183ec',2)+e(0,37,14,14,'#b86b22',2)+e(0,35,13,13,G)+e(0,35,10,10,'#ed9225')
          +p('M0 26L3 32L9 32L5 37L6 43L0 40L-6 43L-5 37L-9 32H-3Z',W,0),
    p('M0 7V-85','none',5,N)
          +p('M0 7V-85','none',2,'#ead3a7')+e(0,-86,4,4,G,1)
          +p('M0 -82Q17 -89 33 -82T65 -82L61 -65L65 -47Q50 -40 32 -47T0 -47Z',R,2)
          +p('M2 -54Q15 -60 34 -54T62 -54','none',4,W)+t(31,-61,15,'ЛОКО'),
    p('M-14 0L-17 -21L-22 -33Q-20 -40 -14 -36L-9 -30L-10 -59Q-7 -68 0 -60L2 -34Q7 -40 12 -34Q18 -36 20 -29L18 -9L13 0Z',R,3)
          +p('M-12 -5H13','none',4,W)+t(3,-12,20,'1')];
    const at=(x,y,v,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})">${v}</g>`;
    function render(worn,id){const on=new Set(worn.map(index=>index-1)),F=`url(#f${id})`,J=`url(#j${id})`,ears=40,eye=7,hy=87,sy=1;const acc=(n,x,y,s)=>on.has(n)?at(x,y,gear[n],s):'';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-119 0 238 270" stroke-linejoin="round" stroke-linecap="round"><defs><radialGradient id="f${id}" cx=".43" cy=".25" r=".75"><stop stop-color="${'#e5ab6b'}"/><stop offset=".7" stop-color="${'#b86a37'}"/><stop offset="1" stop-color="#6a341f"/></radialGradient><linearGradient id="j${id}" x2=".2" y2="1"><stop stop-color="#ff6661"/><stop offset=".47" stop-color="#ee213a"/><stop offset="1" stop-color="#95122d"/></linearGradient></defs>`+e(0,252,78,10,'#06111d88')+acc(3,64,171,.75)
          +pair(k=>p('M4 197H47L54 236H9Z',F,3)
          +p('M5 206H46L48 218H6Z',N,2)
          +p('M8 219H47','none',4,W)
          +p('M9 243Q12 222 35 225Q63 224 64 245Q60 255 11 250Z',F,3)
          +p('M42 238L43 245M53 238L55 244','none',2,'#6e3923')
          +p('M32 125Q66 122 77 163L49 180L32 148Z',J,3)
          +p('M49 166L72 154','none',10,N)
          +p('M49 161L69 151','none',4,W)+e(64,176,16,17,F,3)
          +p('M60 182L62 189M69 180L71 187','none',2,'#6a331e'))+acc(4,-64,181,.87)
          +p('M-36 122Q0 108 36 122Q56 159 51 210Q0 224 -51 210Q-56 159 -36 122Z',J,3)
          +pair(()=>p('M33 139L38 162L36 180L42 199L32 192L33 160Z','#a50f2f',0))
          +p('M-44 196Q0 207 44 196','none',13,N)
          +p('M-44 189Q0 201 44 189M-44 203Q0 215 44 203','none',4,W)
          +p('M-24 124L0 147L24 124',N,4,W)+(on.has(2)?'':t(0,180,20,'ЛОКО'))
          +pair(()=>p('M37 155l3 16m-8 10l-4 6M12 185l21 -2','none',1.2,'#ff8782'))+acc(2,0,133,.88)+acc(1,0,132,1)+at(0,hy,pair(()=>e(ears,-29,18,19,F,3)+e(ears,-29,11,11,'#5e3028')+e(ears,-27,8,7,'#a35642'))
          +p('M-50 -2Q-48 -38 -14 -43L-18 -50L-1 -45L8 -52L13 -43Q46 -41 50 -2L58 9L51 9L55 21L45 20Q37 46 0 46Q-37 46 -45 20L-55 21L-51 9L-58 9Z',F,3)
          +pair(()=>e(20,-3,eye+6,eye+7,'#80402266')+e(20,-3,eye+2,eye+3,W)+e(19,-2,eye,eye+1,'#271b22')+e(17,-5,eye*.39,eye*.39,'white')
          +p('M13 -17Q21 -24 28 -18','none',4,'#472323')+e(34,11,7,3,'#ff906f99'))
          +pair(()=>p('M31 -25l5 4m-2 1l5 4M40 3l3 4M36 16l2 3M29 29l4 -4','none',1.7,'#f6c280')
          +p('M9 -31l4 3m-1 -8l5 4M23 -29l3 2','none',1.6,'#b5743c'))+e(0,20,29,23,'#ffcf91')+e(0,16,25,17,'#ffe1ae')
          +p('M-16 21Q0 29 16 21Q13 36 0 36Q-13 36 -16 21Z','#421c29',2)+e(1,32,8,3,'#ff7885')
          +p('M0 17V24','none',2)
          +p('M-13 10Q-13 3 0 4Q13 3 13 10Q0 27 -13 10Z','#251d26',2)+e(-4,8,5,2,'#786369')
          +pair(()=>e(17,16,1,1,'#8e5537')+e(21,13,1,1,'#8e5537'))+acc(0,0,-24,1.08),sy)+'</svg>'}
    const boxes=['-50 -50 100 64','-50 -12 100 70','-36 -4 72 60','-12 -95 92 110','-36 -67 72 74'];
    items.mascot=shelf('mascot',[
      [0,'Медведь',250],[1,'Шапка',100],[2,'Шарф',100],[3,'Медаль',150],[4,'Флаг',150],[5,'Лапа № 1',250]
    ],(id,price)=>({
      label:'Талисман',price,
      art:id?'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+boxes[id-1]+'" stroke-linejoin="round" stroke-linecap="round">'+gear[id-1]+'</svg>':render([],'card')
    }));
    return worn=>render(worn||[],'bear');
  })();

  // Finishing layers in player coordinates; the shelf uses the very same surfaces.
  const padTrim=`<g fill="none" stroke-width=".7">
    <path stroke="#102440" opacity=".52" d="M-9 -19L4 -19M-9 -4L5 -4M4 -25L5 2"/>
    <path stroke="#fff" opacity=".8" d="M-8 1V-23Q-6 -26 4 -26M-7 -18H3M-7 -5H3"/>
    <path stroke="#fff" stroke-dasharray=".65 1.15" d="M-6 -17V-6M8 -21L9 -5"/>
    <path stroke="#132943" stroke-width="1.1" d="M6 -17H9M6 -8H9"/></g>
    <path d="M-8 -24Q-3 -27 4 -25M-6 -3H3" stroke="#fff" opacity=".65" fill="none" stroke-width=".9"/>
    <path fill="#0c203c" stroke="none" opacity=".3" d="M5 -26L9 -24L10 1L6 2ZM-9 1L9 0L8 3H-9Z"/>
    <path fill="#fff" stroke="none" opacity=".2" d="M-7 -24L1 -26L-3 -12L-7 -10Z"/>`;
  const mittTrim=`<path fill="none" stroke="#0d3554" stroke-width=".9" d="M16 -15L20 -15L25 -10L32 -6M25 -23Q38 -33 45 -24Q51 -14 40 -7"/>
    <path fill="none" stroke="#fff" stroke-width="1" d="M17 -20L19 -23L22 -18M26 -22L24 -25M31 -25L30 -28M36 -26L36 -29M41 -25L43 -28M45 -22L48 -23M46 -18L49 -18M45 -14L48 -13M42 -10L44 -9"/>
    <path fill="none" stroke="#102440" stroke-dasharray=".6 1.2" stroke-width=".8" d="M17 -9L24 -5M19 -18L25 -12"/>
    <path fill="#102440" stroke="none" opacity=".34" d="M14 -6L23 -3L39 -7L34 -5L22 0Z"/>`;
  function keeperMask(i){
    const [shell,trim,cage]=[
      ['#f4fbff','#76b7da','#cbf4ff'],['#1897c2','#044e87','#d4faff'],
      ['#d83124','#79162d','#ffd050'],['#97faff','#167ac0','#ecffff'],['#575294','#292550','#aeafff']
    ][i-3];
    const motif=[
      `<g fill="#f5fcff"><circle cx="-13" cy="-16" r="5"/><circle cx="12" cy="-16" r="5"/></g>
       <g fill="#45698b" stroke="none"><circle cx="-13" cy="-16" r="2.6"/><circle cx="12" cy="-16" r="2.6"/></g>
       <path fill="#fff" stroke="none" d="M-16 -8L-12 -16L-5 -15L0 -19L11 -16L16 -9L6 -6L-6 -5L-12 2L-11 -6Z"/>
       <path fill="#102440" stroke="none" d="M-10 -15L-1 -13L-6 -11ZM16 -15L9 -13L13 -11Z"/>
       <ellipse cx="4" cy="-12" rx="4.8" ry="3.3" fill="#c0e5f5" stroke="none"/><path d="M1 -13Q4 -15 7 -13L4 -10Z" stroke-width=".8" fill="#102440"/>`,
      `<path fill="#1876a4" d="M-12 -15Q-9 -23 2 -25L0 -17Z"/>
       <path fill="#72eaff" stroke="none" d="M-17 -4Q-13 -21 10 -16Q-8 -15 -17 -4Z"/>
       <path fill="none" stroke="#003c65" stroke-width="1.4" d="M-13 -6L-11 -11M-10 -5L-8 -10M-7 -5L-5 -9"/>
       <path fill="#ffcb39" stroke-width="1.2" d="M-4 -14L6 -11Q0 -7 -4 -14Z"/><circle cx=".4" cy="-11.8" r="1" fill="#102440" stroke="none"/>`,
      `<path fill="#ffaf23" d="M-15 -9L-21 -22L-7 -15M11 -14L18 -22L17 -9Z"/>
       <path fill="#ff8124" stroke="none" d="M-17 2L-22 -9L-13 -5L-16 -15L-6 -8L-8 -18L3 -12L-9 -4L-12 5Z"/>
       <path fill="#ffec77" stroke-width="1.2" d="M-5 -15L5 -10Q-4 -9 -5 -15ZM16 -15L8 -10L14 -10Z"/>
       <path fill="none" stroke="#ffca45" stroke-width="1.3" d="M-7 -18L-3 -16L0 -18L4 -16L7 -18"/><path stroke="#8c291d" stroke-width=".8" fill="none" d="M-14 -13L-12 -10L-9 -11M-17 -9L-14 -6L-11 -7M-10 -16L-7 -13L-5 -15"/>`,
      `<path fill="#eaffff" stroke="#2478ad" stroke-width="1" d="M-16 -8L-18 -19L-8 -14L-4 -23L3 -16L10 -24L12 -13L18 -16L16 -8L4 -5Z"/>
       <path fill="#18bdd6" stroke="none" d="M-15 -15L-6 -10L-4 -19L5 -10L10 -20L10 -9L2 -6Z"/>
       <path fill="#fff" stroke="none" d="M-12 4L-16 -7L-12 -5L-10 -12L-8 -3Z"/>`,
      `<path fill="#aaa9ee" stroke-width="1.3" d="M-14 -10L-6 -19H8L15 -12L9 -8H-4Z"/>
       <path fill="#272443" stroke="none" d="M-7 -14H11L8 -10H-4Z"/>
       <path stroke="#63fff4" stroke-width="2" d="M-2 -12H6"/>
       <rect x="-20" y="-10" width="9" height="13" rx="2" fill="#7877bd"/><path stroke="#61fff1" d="M-16 -7V-1"/>`
    ][i-3];
    return `<path fill="${shell}" d="M-18 1Q-21 -20 0 -20Q18 -20 20 -6L22 -2L17 10L12 18H-2L-10 6L-17 7Z"/>
      <path fill="${trim}" stroke="none" d="M-17 4L-14 -10L-8 -15L-9 -3L1 14H14L11 17H-2L-10 4Z"/>
      ${motif}
      <path fill="#051c36" opacity=".27" stroke="none" d="M-17 4Q-17 -8 -12 -12L-13 -2L-8 -7L-7 4L1 15L14 14L11 17H-2L-10 5Z"/>
      <path fill="none" stroke="#fff" opacity=".72" stroke-width="1.1" d="M-14 -10Q-9 -19 1 -18M5 -18L9 -17"/>
      <path fill="none" stroke="#192f49" stroke-width="1.2" d="M-14 -5L-13 -7M-11 -5L-10 -7M-8 -5L-7 -7"/>
      <path fill="none" stroke="#102440" stroke-width="1.4" d="M-7 -5Q5 -11 18 -7M-6 -3L-9 3L-2 11"/>
      <path fill="#102038" d="M-6 -5Q7 -9 19 -6L18 6L12 12H1L-5 6Z"/>
      <path stroke="none" fill="${i===7?'#50fff5':'#76cee9'}" d="M-4 -2L17 -4L15 0L-2 1Z"/>
      <path fill="none" stroke="${cage}" stroke-width="1.4" d="M-5 2H18M-2 7H16M0 -5L3 11M7 -6L8 11M14 -6L13 10"/>
      ${i===4?'<path fill="white" stroke="none" d="M-6 -6L-3 -1L0 -6L3 -2L6 -7L9 -3L12 -7L16 -3L19 -7ZM0 12L3 8L5 12L8 8L11 12L15 8L13 13Z"/>':''}
      <circle cx="-11" cy="2" r="1.1" fill="#4b627d" stroke-width="1"/><path stroke="${cage}" d="M2 15H10"/>`;
  }
  function keeperSet(i){
    const robot=i===7, shell=robot?'#484276':'#d6faff', edge=robot?'#a9a4ff':'#4486c1', glow=robot?'#61fff2':'#fff';
    const badge=robot?`<path fill="#22253e" d="M-7 -4H5L8 0L5 4H-7Z"/><path stroke="${glow}" d="M-4 0H3"/>`:
      `<path fill="none" stroke="${glow}" stroke-width="1.6" d="M0 -7V7M-6 -4L6 4M-6 4L6 -4M-2 -5L0 -3L2 -5M-2 5L0 3L2 5"/>`;
    const pads=`<path fill="${shell}" d="M-10 -24L-6 -28H7L10 -25L11 -3L8 4H-10Z"/>
      <path fill="${edge}" stroke="none" d="M-9 -18L0 -22L10 -17V-7L0 -2L-9 -7Z"/>
      <path fill="none" stroke="${edge}" d="M-6 -24H6M-6 0H6"/><g transform="translate(0 -12)">${badge}</g>
      <path stroke="${glow}" stroke-width="1.1" d="M-7 -21L-7 -15M7 -10V-4"/>${padTrim}`;
    const mitt=`<path fill="${shell}" d="M13 -6L17 -12Q12 -26 20 -27L25 -23Q38 -36 46 -25Q54 -13 40 -5L22 1Z"/>
      <path fill="#315778" stroke="${edge}" d="M22 -18Q31 -29 42 -24Q50 -13 34 -8L26 -10Z"/>
      <path fill="none" stroke="${glow}" stroke-width="1.3" d="M25 -20L36 -9M31 -24L42 -13M38 -25L45 -18M26 -14L37 -25M32 -10L44 -22M19 -10L24 -6"/>${mittTrim}`;
    const blocker=`<g transform="rotate(-14 18 -13)"><rect x="7" y="-24" width="24" height="22" rx="4" fill="${shell}"/>
      <rect x="10" y="-21" width="18" height="16" rx="3" stroke="none" fill="${edge}"/><g transform="translate(19 -13)">${badge}</g>
      <path fill="none" stroke="white" stroke-width="1" d="M9 -9V-19Q9 -22 12 -22H25"/>
      <path stroke="#193657" stroke-width="1.5" fill="none" d="M11 -5H27L29 -7V-18"/>
      <path stroke="white" stroke-width=".8" stroke-dasharray="1 1.6" d="M12 -19H26M12 -7H26"/>
      <path fill="none" stroke="${glow}" stroke-width=".9" d="M11 -18V-15M27 -14V-10M15 -4H23"/>
      <path fill="#112a48" opacity=".35" stroke="none" d="M24 -21L30 -18V-6L27 -3H12L23 -8Z"/></g>`;
    return {pads,mitt,blocker};
  }
  // Studio pass: keep the rink silhouette, model paint, hardware and leather at shelf scale.
  function studioMask(i,field){
    const accent=['#74cfee','#4ee5fa','#ffb732','#bafaff','#70ffe4'][i-3];
    const pins=[[-12,2],[-7,-5],[17,-7],[15,10],[-3,10]].map(([x,y])=>
      `<g transform="translate(${x} ${y})"><circle r="1.35" fill="url(#chrome)" stroke="#0a2037" stroke-width=".44"/><path d="M-.5 .4L.5 -.4" stroke="#293a50" stroke-width=".4"/></g>`).join('');
    const paint=[
      `<path fill="#bad9ec" d="M-16 -4L-13 -14L-11 -13L-9 -16L-6 -10L-12 -1L-11 -6Z"/>
       <path fill="white" d="M-16 -7L-13 -13L-12 -10L-10 -12L-8 -9L-12 -6L-11 -9Z"/>
       <path fill="#24435d" d="M-9 -15L-.6 -13L-4 -10L-7 -11ZM16 -15L9 -13L12 -10L15 -11Z"/>
       <path stroke="#80faff" stroke-width=".9" d="M-6 -12.4L-3.8 -12M12 -12L14 -12.6"/>
       <path fill="#f8ffff" d="M-4 -9Q5 -17 12 -9L7 -8L4 -9L2 -8Z"/><path fill="#172b41" d="M1 -13Q4 -14 7 -13L4 -10Z"/>
       <path stroke="#4e83ae" stroke-width=".4" d="M0 -10L-4 -9M0 -9L-3 -8M9 -10L14 -9"/>`,
      `<path fill="#0e6996" d="M-15 -4L-10 -9L-9 -3L-6 -6L-9 3L-14 5Z"/>
       <path fill="#b9faff" d="M-16 3L-15 -2L-13 0L-9 -3L-11 3L-13 1Z"/>
       <path fill="#051b34" d="M-5 -15L7 -10L1 -10Q-3 -10 -5 -15Z"/><circle cx=".2" cy="-12" r="1.25" fill="#ffdc32"/><circle cx=".4" cy="-12" r=".65" fill="#082236"/>
       <path stroke="#95faff" stroke-width=".6" d="M-14 -6L-12 -10M-11 -5L-9 -9M-8 -5L-6 -8"/>
       <path fill="#a6faff" d="M-10 -18L-1 -24L-3 -20Z"/>`,
      `<path fill="#ffe599" d="M-18 -19L-11 -15L-14 -13ZM13 -14L16 -18L16 -13Z"/>
       <path fill="#ffda4a" d="M-18 -5L-15 -2L-13 -9L-9 -6L-10 -14L-6 -8L-9 -1L-14 3Z"/>
       <path fill="#a62720" d="M-16 0L-13 -5L-12 -2L-9 -5L-11 2Z"/>
       <path fill="#fff9a7" d="M-4 -14L3 -11L-1 -11ZM15 -14L10 -11L14 -11Z"/>
       <path stroke="#721024" stroke-width=".6" d="M-1 -13V-11M13 -13V-11"/>
       <path stroke="#ffb634" stroke-width=".54" fill="none" d="M-7 -16l3 2 3 -2 3 2 3 -2 3 2 3 -2M-3 -18l3 2 3 -2 3 2 3 -2"/>`,
      `<path fill="#1e83ab" d="M-16 -14L-12 -8L-8 -10L-10 -3L-15 1ZM-4 -20L0 -9L-5 -13ZM10 -22L8 -10L5 -12Z"/>
       <path fill="none" stroke="#fff" stroke-width=".8" d="M-14 -6L-10 -10L-5 -8L-2 -15L4 -10L10 -16M-5 -8L-6 -13M4 -10L5 -15"/>`,
      `<path fill="#201d42" d="M-16 -10L-13 -14L-9 -12L-7 -8L-12 -2ZM12 -12L16 -13L18 -9L13 -8Z"/>
       <path stroke="#61fff1" stroke-width=".65" fill="none" d="M-16 -5H-12L-8 -9H-6M10 -10H14L16 -12M-6 -17H6"/>
       <path fill="#ffe97e" d="M-11 -4H-9V-2H-11ZM-15 -7H-13V-5H-15Z"/>`
    ][i-3];
    const cage='M-6 -5Q3 -8 18 -6L20 -3L18 6L13 12Q7 14 0 12L-5 6ZM-5 1Q7 3 19 0M-3 6Q6 9 18 5M0 -6Q-1 4 4 12M8 -6Q6 2 9 12M15 -6Q13 4 13 11';
    return `${field}<g stroke="none">${paint}
      <path fill="url(#lacquer)" d="M-17 4Q-20 -19 0 -19Q16 -19 19 -6L11 16H0L-9 4Z"/>
      <path fill="#07192e" d="M-6 -5Q3 -8 18 -6L20 -3L18 6L13 12H0L-5 6Z"/>
      <path fill="#5181a0" opacity=".5" d="M-4 -4Q7 -6 18 -4L17 -2L-3 0Z"/>
      ${i===4?'<path fill="#ffeee2" d="M-6 -6L-2 -2L0 -7L4 -2L6 -7L10 -2L12 -7L16 -2L19 -7ZM-1 12L2 8L5 12L8 8L10 12L14 8L14 12Z"/>':''}
      <path fill="none" stroke="#071425" stroke-width="2.1" d="${cage}"/>
      <path fill="none" stroke="url(#${i===5?'brass':'chrome'})" stroke-width="1.22" d="${cage}"/>
      <path stroke="white" stroke-width=".33" fill="none" d="M-4 .6Q7 2.6 18 -.4M-2 5.6Q6 8.6 17 4.6M7.8 -5Q6 3 8.8 11"/>
      <path stroke="#0b2036" stroke-width="1.4" d="M-16 -1L-14 -3M-15 1L-13 -1M-14 3L-12 1M2 15H10"/>
      <path fill="none" stroke="${accent}" stroke-width=".6" d="M-8 3L-6 7L0 14L10 14M-16 -6L-14 -11"/>
      <path fill="#fff" opacity=".7" d="M-12 -13Q-5 -21 8 -17Q-5 -18 -12 -13Z"/>
      ${pins}</g>`;
  }
  function studioPads(field){
    const buckles=[-21,-13,-6].map(y=>`<g transform="translate(6 ${y})"><rect width="5" height="3.4" rx=".6" fill="url(#chrome)" stroke="#122842" stroke-width=".48"/><path d="M1.4 1.7H4.8" stroke="#223750" stroke-width="1.8"/><path d="M2 1H4" stroke="#fff" stroke-width=".3"/></g>`).join('');
    const rolls=[-24,-21,-4,-1].map(y=>`<rect x="-8" y="${y}" width="12" height="2.4" rx=".85" fill="url(#roll)" stroke="#10243a" stroke-width=".26"/>`).join('');
    return `<path fill="#243c5a" stroke-width="1" d="M5 -26L11 -24L14 -1L11 3H6Z"/>${field}
      <g stroke="none"><path fill="url(#lacquer)" d="M-10 -24L-6 -27L9 -25L10 2H-9Z"/>
      ${rolls}${buckles}<path stroke="white" stroke-width=".44" stroke-dasharray=".4 1" d="M-8 -17V-6M4 -16V-7M-6 2H6"/>
      <path stroke="#fff" opacity=".7" fill="none" stroke-width=".55" d="M-9 1V-23Q-8 -26 2 -26"/>
      <path fill="#152f4e" d="M-9 1L5 0L8 3H-9Z"/><path d="M-6 2L2 1.6" stroke="url(#chrome)" stroke-width=".9"/></g>`;
  }
  function studioMitt(field){
    const laces=Array.from({length:11},(_,j)=>`<g transform="rotate(${j*16-44} 35 -17)"><path d="M34 -26L35.5 -28.8" stroke="#132a42" stroke-width="1.3"/><path d="M34 -26L35.5 -28.8" stroke="#fff2d1" stroke-width=".86"/></g>`).join('');
    return `${field}<g fill="none"><path fill="url(#lacquer)" stroke="none" d="M16 -10Q11 -20 19 -26L25 -22Q35 -35 46 -25Q51 -13 40 -6L21 0Z"/>
      <path d="M24 -21Q35 -31 44 -22Q49 -12 36 -8L29 -9Z" stroke="#13314a" stroke-width="1.2"/>
      <path d="M24 -21Q35 -31 44 -22Q49 -12 36 -8L29 -9Z" stroke="#ebd9b9" stroke-width=".58"/>
      <path d="M26 -21L37 -10M30 -24L42 -13M36 -25L45 -17M26 -16L36 -25M31 -11L43 -22M37 -10L45 -17" stroke="#123047" stroke-width=".55"/>
      ${laces}<path d="M16 -18L21 -14L25 -10M16 -15L20 -12L23 -9M17 -8L22 -5" stroke="#142c4a" stroke-width=".68"/>
      <path d="M20 -23L29 -12L34 -10" stroke="white" stroke-width=".6" stroke-dasharray=".7 1"/></g>`;
  }
  function studioBlocker(field){
    return `${field}<g transform="rotate(-14 18 -13)"><rect x="8" y="-23" width="22" height="20" rx="3" fill="url(#lacquer)" stroke="url(#chrome)" stroke-width=".7"/>
      <path stroke="#0d2341" stroke-width="1.1" d="M11 -19V-8M27 -19V-8M14 -5H24"/>
      <path stroke="#fff" stroke-width=".55" stroke-dasharray=".5 1.2" d="M12 -18V-9M26 -18V-9M13 -21H25"/></g>`;
  }
  function goalieArt(i,c){
    if(i>=3){
      const field=keeperMask(i),parts=i>=6?keeperSet(i):null;
      const display=parts?
        `<g transform="translate(60 31) scale(1.25)">${studioMask(i,field)}</g>
         <g transform="translate(44 89) scale(-1.2 1.2)">${studioPads(parts.pads)}</g>
         <g transform="translate(76 89) scale(1.2)">${studioPads(parts.pads)}</g>
         <g transform="translate(-8 68) scale(.93)">${studioMitt(parts.mitt)}</g>
         <g transform="translate(84 71)">${studioBlocker(parts.blocker)}</g>`:
        `<g transform="translate(56 55) rotate(-6) scale(2.06)">${studioMask(i,field)}</g>`;
      return {field,parts,slot:parts?'set':'mask',card:keeperCard(display)};
    }
    const mitt=i===2;
    const field=mitt?`<path fill="#91aeca" d="M14 -6L17 -11Q11 -22 18 -27Q22 -30 25 -24Q36 -36 46 -26Q55 -13 40 -5L24 -2L21 1Z"/>
      <path fill="#355b72" stroke="#e7f7ff" stroke-width="1.6" d="M23 -17Q35 -34 44 -23Q50 -12 34 -8L27 -8Z"/>
      <path fill="none" stroke="#7ee9ff" stroke-width="1.2" d="M26 -19L37 -10M31 -24L42 -13M38 -26L45 -19M25 -15L37 -26M30 -10L43 -23M37 -10L45 -18"/>
      <path fill="#e4f5ff" stroke-width="1.3" d="M17 -12Q12 -24 20 -26L26 -15L35 -7L27 -5Z"/>
      <path d="M18 -21L22 -15L29 -9M25 -5L20 -8" fill="none" stroke="#749abb" stroke-width="1"/>
      <path fill="#3575a1" stroke-width="1.4" d="M13 -6L17 -13L28 -7L22 1Z"/>
      <path fill="none" stroke="#fff" stroke-width="1.4" d="M17 -7L22 -4M28 -23L26 -26M33 -26L32 -29M39 -26L40 -29M44 -22L47 -24M45 -16L49 -16"/>${mittTrim}`:
      `<path d="M-10 -25Q-2 -30 10 -26L12 -5L10 3L-10 4Z" fill="#f1faff"/>
      <path fill="${c}" stroke="none" d="M-9 -24Q0 -28 9 -25L10 -15L-9 -18ZM-9 -6H10L9 2L-9 3Z"/>
      <path fill="#0b254c" stroke="none" d="M5 -25L9 -24L11 -5L9 2H5Z"/>
      <path fill="${c}" stroke="none" d="${i?'M-9 -16L9 -11L-1 -11L9 -5L-9 -10L0 -10Z':'M-9 -16L0 -12L9 -16V-11L0 -7L-9 -11Z'}"/>
      <path fill="none" stroke="#fff" stroke-width="1.2" d="M-7 -23H3M-7 -20H3M-7 -3H3M-7 0H3M7 -21L8 -15"/>
      <path d="M-9 -24L-6 -25V2L-9 3Z" fill="#fff" opacity=".23" stroke="none"/>
      <path d="M-6 -22H4M-6 -19H4M-6 -2H4M-6 1H4" stroke="#04193e" stroke-width=".8" opacity=".35"/>
      <path d="M6 -12L9 -12M6 -9H9M6 -5H9M6 -2H9" stroke="#9bbedc" stroke-width=".8"/>
      <path fill="none" stroke="#607593" stroke-width="1" d="M-8 -18H4M-8 -6H4M-8 2L8 1"/>${padTrim}`;
    const display=mitt?`<g transform="translate(-24 91) rotate(3) scale(2.59)">${studioMitt(field)}</g>`:
      [-1,1].map(s=>`<g transform="translate(${60+s*25} 81) scale(${s*2.17} 2.68)">${studioPads(field)}</g>`).join('');
    return {field,card:keeperCard(display),slot:mitt?'mitt':'pads'};
  }
  function keeperCard(display){
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100" stroke="#102440" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
      <defs>
        <linearGradient id="chrome" x2=".27" y2="1"><stop stop-color="#fff"/><stop offset=".29" stop-color="#89a5c2"/><stop offset=".46" stop-color="#fff"/><stop offset=".58" stop-color="#b5d7ee"/><stop offset=".83" stop-color="#647f9c"/><stop offset="1" stop-color="#fff"/></linearGradient>
        <linearGradient id="brass" x2=".3" y2="1"><stop stop-color="#fff6a1"/><stop offset=".4" stop-color="#f7af31"/><stop offset=".6" stop-color="#fff4aa"/><stop offset="1" stop-color="#ce7020"/></linearGradient>
        <linearGradient id="roll" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".45" stop-color="#f2f8ff"/><stop offset="1" stop-color="#7792ae"/></linearGradient>
        <radialGradient id="lacquer" cx=".32" cy=".2" r=".82"><stop stop-color="white" stop-opacity=".48"/><stop offset=".35" stop-color="white" stop-opacity=".03"/><stop offset=".67" stop-color="#00162e" stop-opacity=".1"/><stop offset="1" stop-color="#021632" stop-opacity=".61"/></radialGradient>
      </defs><ellipse cx="60" cy="92" rx="44" ry="5" fill="#081527" opacity=".45" stroke="none"/>${display}</svg>`;
  }
  // Local gradients live only in standalone shelf images. On ice the lens has no IDs.
  function visorArt(i,c){
    const edge=['#9ef7ff','#ffdf7a','#ff92bc','#ccbaff','#70ffb7','#ffb569'][i];
    const dark=['#07469b','#b54909','#990442','#44249c','#006c6c','#b01a4a'][i];
    const glass='M8 29Q51 15 112 30L109 52Q106 68 77 72Q39 74 15 58L9 53Z';
    const card=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100">
    <defs>
    <linearGradient id="lens" x2=".28" y2="1"><stop stop-color="${dark}"/><stop offset=".4" stop-color="${c}"/><stop offset=".74" stop-color="${edge}" stop-opacity=".87"/><stop offset="1" stop-color="${dark}"/></linearGradient>
    <linearGradient id="metal"><stop stop-color="#34506c"/><stop offset=".28" stop-color="#e0f6ff"/><stop offset=".52" stop-color="#658498"/><stop offset=".88" stop-color="#152c41"/><stop offset="1" stop-color="#adc5d5"/></linearGradient>
    <clipPath id="rim"><path d="${glass}"/></clipPath></defs>
    <ellipse cx="62" cy="90" rx="43" ry="6" fill="#051120" opacity=".8"/>
    <path d="M25 85Q59 76 99 85V90Q62 97 25 90Z" fill="url(#metal)" stroke="#112636"/>
    <ellipse cx="62" cy="85" rx="37" ry="4.6" fill="#0d2035" stroke="${edge}"/>
    <path d="M49 87L55 59H69L75 87Z" fill="url(#metal)"/>
    <path d="M10 30Q59 1 111 31L105 47Q63 26 18 47Z" fill="${dark}" fill-opacity=".55" stroke="${edge}"/>
    <path d="${glass}" fill="url(#lens)" stroke="#08213a" stroke-width="3"/>
    <g clip-path="url(#rim)"><path d="M1 43Q65 18 125 45V28H0Z" fill="#071835" opacity=".42"/>
    <path d="M15 60L40 16H58L31 69ZM39 67L68 12H72L43 69ZM83 76L108 23H118L91 79Z" fill="white" opacity=".25"/>
    <path d="M19 37Q54 23 101 35M67 68Q91 68 99 60" fill="none" stroke="white" stroke-width="2" stroke-linecap="round"/>
    <path d="M27 48Q64 39 99 51" fill="none" stroke="white" stroke-dasharray="6 3" opacity=".52"/>
    <path d="M11 51Q44 73 78 67T111 47V75H11Z" fill="${dark}" opacity=".55"/></g>
    <path d="${glass}" fill="none" stroke="${edge}" stroke-width="1.4"/>
    ${[5,101].map(x=>`<g transform="translate(${x} 29)"><rect width="14" height="22" rx="4" fill="url(#metal)" stroke="#0d2035"/><circle cx="7" cy="8" r="4" fill="#20384d" stroke="white"/><path d="M5 10L9 6M4 17H10" stroke="#eaffff" stroke-width="1.5"/></g>`).join('')}</svg>`;
    const field=`<path data-tint="${i}" d="M-7 -5H18L17 4Q11 8 -1 6L-7 3Z" fill="${c}" fill-opacity=".31" stroke="${dark}" stroke-width="1"/><path d="M-6 -4H17M-4 3Q6 8 16 4" fill="none" stroke="${edge}" stroke-width="1.65"/>`;
    return {card,field};
  }
  for(const [kind,[label,illustrate,rows]] of Object.entries(gear)){
    if(kind==='kits'){
      // A different practice shelf order must not change the opponent in a saved match.
      items.kits=[];
      for(const [id,name,,color] of rows){
        const {card:art,field}=illustrate(id,'#'+color);
        items.kits[id]={name,label,art,field};
      }
      continue;
    }
    items[kind]=shelf(kind,rows,(id,priceBand,color)=>{
      const {card:art,parts,slot,field,grip}=illustrate(id,'#'+color);
      return {label,priceBand,price:prices[priceBand],art,parts,slot,field,grip};
    });
  }
  for(const [kind,[label,bands,palette]] of Object.entries(groups)){
    const colors=palette.split(' ');
    items[kind]=names[kind].map((name,i)=>{
      const color='#'+colors[i];
      if(kind==='badges')return {name,label,art:draw(kind,i,color)};
      const priceBand=bands[i];
      return {name,label,priceBand,price:prices[priceBand],art:draw(kind,i,color)};
    });
  }
  function draw(kind,i,c){
    const ink='#091c36',white='#f3fbff',gold='#ffd54d';
    const path=(d,fill=c,stroke=ink,w=3)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
    const line=(d,color=white,w=4)=>path(d,'none',color,w);
    const dot=(x,y,r,fill=c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
    const text=(s,y,size=22)=>`<text x="60" y="${y}" fill="white" font-family="system-ui" font-weight="900" text-anchor="middle" font-size="${size}">${s}</text>`;
    const crown=path('M39 28L34 8 50 17 60 4 70 17 86 8 81 28Z',gold);
    const spark=(x,y)=>path(`M${x} ${y-10}l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z`,white,'none');
    function scene(){
      switch(kind){
        case 'goals':{
          const player=(x,y)=>dot(x,y,9)+line(`M${x} ${y+14}v24m-16 13 16-13 16 13M${x-19} ${y+1}l19 19 19-19`,c,7);
          return [path('M19 87L32 32 75 73Z')+spark(61,26)+spark(96,40)+line('M50 49L78 35M67 60L99 58',gold),player(60,39)+crown,dot(74,27,10)+line('M74 43L62 63 76 77H32M44 27L69 49 99 24',c,9)+line('M9 56H40M20 66H50'),player(34,27)+player(86,27)+line('M36 48H84')+player(60,37),path('M9 12L21 9 101 85H66ZM111 12L99 9 19 85H54Z')+spark(60,33),[...Array(12)].map((_,n)=>`<g transform="rotate(${30*n} 60 49)">${line('M60 10V29',n%2?c:white)}</g>`).join('')+spark(60,49)][i];
        }
        case 'badges':return path('M20 14L60 6 100 14V47Q100 72 60 94Q20 72 20 47Z')+path([
          'M34 22L54 35H66L86 22 80 52 60 77 40 52Z','M40 42C20 25 43 18 49 33H71C77 18 100 25 80 42L83 60 60 74 37 60Z','M33 29L50 38 46 26 57 38 60 23 64 38 74 26 70 38 87 29 77 61 60 72 43 61Z','M30 62Q46 46 51 22Q75 32 73 50L91 62H66L55 56 60 65Z','M30 30L60 44 90 30 77 54 64 57 60 73 56 57 43 54Z','M34 24L57 35 83 21 73 40 87 56 68 59 54 50 61 72 34 57 45 44Z'][i],ink)+line('M48 45L55 48M72 45L65 48',white,3);
        case 'fans':return [...Array([2,6,6,12][i])].map((_,n)=>{const x=60+(n%4-(i===0?.5:1.5))*25,y=62-Math.floor(n/4)*23;return dot(x,y,9,'#ffcb96')+path(`M${x-12} ${y+24}v-6q12-17 24 0v6Z`,n%2?c:white)}).join('')+(i===2?path('M16 8H104V32H93V24H27V32H16Z')+line('M36 11V21M84 11V21'):'');
        case 'rink':return path('M10 36Q10 20 29 20H91Q110 20 110 36V68Q110 84 91 84H29Q10 84 10 68Z','#def6ff',i===3?c:ink,5)+[line('M15 39Q15 25 30 25H90Q105 25 105 39',c,10),line('M32 67V35H88V67M32 67H88',c,6)+line('M44 40V62M60 40V62M76 40V62M36 51H84','#789db2',2),line('M60 23V81M32 23V81M88 23V81',c)+dot(60,52,14,c)+dot(60,52,11,white),spark(20,24)+spark(99,76)][i];
        case 'arena':return path('M12 48L60 19 108 48V82H12Z','#27517b')+line('M10 48L60 19 110 48',c,8)+path('M44 82V58H76V82',ink)+[line('M10 44Q60-16 110 44',c,9),path('M23 26H97V67H23Z',ink,c)+text('2 : 1',54),spark(19,27)+spark(101,27)+line('M20 37L41 65M100 37L79 65',c),crown+spark(26,54)+spark(94,54)][i];
        case 'legends':return !i?path('M30 51Q18 33 28 30L40 45V24Q47 15 54 25Q63 14 69 25Q84 18 87 36V69L95 88L36 93L39 69Z')+line('M54 26V44M69 25V44M39 69L87 65',ink)+crown+spark(16,33)+spark(104,33):path('M14 62L109 7 76 43 112 32 57 79Z')+path('M12 60Q40 40 68 60V78Q40 98 12 78Z',ink,c)+line('M15 63Q40 78 65 63',c)+spark(42,54)+spark(90,70);
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100" stroke-linejoin="round" stroke-linecap="round">${scene()}</svg>`;
  }
  // One uniform per match, including when a saved round is resumed.
  const opponent=(mode,completed)=>items.kits[(mode+completed)%items.kits.length];
  return {items,byId:Object.freeze(byId),mascot,practice,jerseys,opponent,terms:item=>item.price==null?item.label:`${item.price} ★`};
})();
