// Proposed season catalogue. Not wallet keys: previews never unlock or charge.
window.Collection=(()=>{
  const groups={
    kits:['Игровая форма',[2,2,3,4,5,6,8,10,12,14,16,19],'e83a46 2675ed 149963 ffd047 ff8728 e2f9ff f59623 19b7bc 433784 9b44fe 41eac1 faba28'],
    skates:['Коньки',[3,3,5,7,11,15],'ff4354 328bff ccddef 8ffaff 91ff40 ff6b18'],
    helmets:['Шлемы',[4,4,5,6,8,10,13,17],'ed3548 207af8 29354a f4fbff 23bec6 ff9729 8776ec ffc431'],
    goalie:['Экипировка вратаря',[5,5,5,7,9,11,14,18],'f6364a 157bfc b5d1eb edffff 16bdcf ef542e 86edff 9785fe'],
    goals:['Празднования',[6,7,9,11,14,17],'54f4cb ffd049 4baaff ff6370 b585ff ff932f'],
    badges:['Символика клуба',[8,9,10,12,14,16],'93befc d99f6e f89723 22ced6 ffc52a fc5341'],
    fans:['Болельщики',[10,12,15,18],'68b8ff 44eccb ff5964 ffc442'],
    rink:['Ледовая площадка',[12,13,15,17],'1aacde f94457 195ff3 33ffcf'],
    arena:['Арена',[15,16,18,19],'5fbafa 35fcb6 ffe675 ffb63f'],
    legends:['Легендарная коллекция',[20,20],'ffc936 ad81ff']
  };
  const names={
    kits:["Красная команда","Синяя команда","Лес","Пчёлы","Апельсин","Полярники","Тигры","Акулы","Ночная лига","Киберхоккей","Северное сияние","Чемпионы"],
    skates:["Красные шнурки","Синие шнурки","Серебряные","Снежные","Турбо","Огненные"],
    helmets:["Красный","Синий","Чёрный матовый","Белый полярный","Акулий плавник","Тигриный","Зеркальный визор","Золотой капитан"],
    goalie:["Красная стена","Синяя стена","Стальная хватка","Белый медведь","Акула","Дракон","Ледяной страж","Робот"],
    goals:["Конфетти","Чемпион","На коленях","Командное объятие","Световое шоу","Салют"],
    badges:["Волки","Медведи","Тигры","Акулы","Орлы","Драконы"],
    fans:["Первые фанаты","Фан-сектор","Клубные шарфы","Полные трибуны"],
    rink:["Клубные борта","Профессиональные ворота","Фирменная разметка льда","Подсветка бортов"],
    arena:["Крытый каток","Большое электронное табло","Система прожекторов","Арена чемпионов"],
    legends:["Король льда","Космическая шайба"],
  };
  const items={};
  for(const [kind,[label,levels,palette]] of Object.entries(groups)){
    const colors=palette.split(' ');
    items[kind]=names[kind].map((name,i)=>({name,label,level:levels[i],price:[0,25,50,100,150,250,350,450,500,600,700,800,900,1000,1100,1250,1400,1600,1800,2000,2500][levels[i]],art:draw(kind,i,'#'+colors[i])}));
  }
  function draw(kind,i,c){
    const ink='#091c36',white='#f3fbff',gold='#ffd54d';
    const path=(d,fill=c,stroke=ink,w=3)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
    const line=(d,color=white,w=4)=>path(d,'none',color,w);
    const dot=(x,y,r,fill=c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
    const text=(s,y,size=22)=>`<text x="60" y="${y}" fill="white" font-family="system-ui" font-weight="900" text-anchor="middle" font-size="${size}">${s}</text>`;
    const crown=path('M39 28L34 8 50 17 60 4 70 17 86 8 81 28Z',gold);
    const spark=(x,y)=>path(`M${x} ${y-10}l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z`,white,'none');
    const shirt=path('M46 15L24 23 6 63 26 72 34 54V90H86V54L94 72 114 63 96 23 74 15Q60 35 46 15Z')+
      line('M14 53L27 59M93 59L106 53M37 78H83M46 18L60 31 74 18',i===3||i===6?ink:white,6)+
      (i===3||i===6?line('M36 41H84M36 61H84',ink,8):'')+dot(60,52,18,ink)+text('07',59,19);
    function scene(){
      switch(kind){
        case 'kits':return shirt;
        case 'skates':return line('M15 88H96Q108 88 111 80M34 74V87M83 74V87','#cbebff',5)+path('M19 15H54L65 47 98 58Q110 61 104 74H17Z','#243955')+line('M21 23H53M45 34L57 30M49 43L61 39M54 52L66 48M22 67H99',c,6)+(i===3?spark(88,32):i>=4?path(i===4?'M9 34L37 41 21 45 42 53 6 49Z':'M5 21Q10 46 26 36L20 24Q52 44 33 62Q4 63 5 21Z'):'');
        case 'helmets':return (i===4?path('M36 30L51 3 71 24'):'')+path('M20 61V47C20 2 99 1 102 50H64V78H40L34 60Z')+line('M34 37L43 31M49 34L56 29M48 55V65',ink,5)+path('M64 51H99L95 71 65 64Z',i===6?'#cfa4ff':'#97dfff')+line('M74 55L69 60M82 55L76 62')+(i===5?path('M58 17L68 39 68 18 80 40 78 21Z',ink):i===7?text('C',45):'');
        case 'goalie':
          if(i<2)return [21,63].map(x=>path(`M${x} 14h34v74h-34z`,white)+path(`M${x} 22l34 19v19l-34-19Z`)+line(`M${x+5} 73h24`,c,8)).join('');
          if(i===2)return path('M21 75Q4 36 30 17Q48 4 63 34L89 20Q113 34 96 60L74 87H37Z')+line('M31 29L56 57 87 35M26 45L50 70 93 46',ink)+path('M28 69H79L72 90H35Z');
          return path('M23 32Q60-11 97 32L90 68 60 92 30 68Z')+path('M32 34L55 41 47 51 33 47ZM88 34L65 41 73 51 87 47Z',ink)+line('M42 63H78M48 72H72M55 59V78M65 59V78',ink,3)+[dot(30,19,9)+dot(90,19,9),path('M47 25L62 5 67 25Z'),path('M23 32L16 5 42 22M97 32L104 5 78 22'),spark(60,24),line('M40 25H80',white,7)][i-3];
        case 'goals':{
          const player=(x,y)=>dot(x,y,9)+line(`M${x} ${y+14}v24m-16 13 16-13 16 13M${x-19} ${y+1}l19 19 19-19`,c,7);
          return [path('M19 87L32 32 75 73Z')+spark(61,26)+spark(96,40)+line('M50 49L78 35M67 60L99 58',gold),player(60,39)+crown,dot(74,27,10)+line('M74 43L62 63 76 77H32M44 27L69 49 99 24',c,9)+line('M9 56H40M20 66H50'),player(34,27)+player(86,27)+line('M36 48H84')+player(60,37),path('M9 12L21 9 101 85H66ZM111 12L99 9 19 85H54Z')+spark(60,33),[...Array(12)].map((_,n)=>`<g transform="rotate(${30*n} 60 49)">${line('M60 10V29',n%2?c:white)}</g>`).join('')+spark(60,49)][i];
        }
        case 'badges':return path('M20 14L60 6 100 14V47Q100 72 60 94Q20 72 20 47Z')+path([
          'M34 22L54 35H66L86 22 80 52 60 77 40 52Z','M40 42C20 25 43 18 49 33H71C77 18 100 25 80 42L83 60 60 74 37 60Z','M33 29L50 38 46 26 57 38 60 23 64 38 74 26 70 38 87 29 77 61 60 72 43 61Z','M30 62Q46 46 51 22Q75 32 73 50L91 62H66L55 56 60 65Z','M30 30L60 44 90 30 77 54 64 57 60 73 56 57 43 54Z','M34 24L57 35 83 21 73 40 87 56 68 59 54 50 61 72 34 57 45 44Z'][i],ink)+line('M48 45L55 48M72 45L65 48',white,3);
        case 'fans':return [...Array([2,6,6,12][i])].map((_,n)=>{const x=60+(n%4-(i===0?.5:1.5))*25,y=62-Math.floor(n/4)*23;return dot(x,y,9,'#ffcb96')+path(`M${x-12} ${y+24}v-6q12-17 24 0v6Z`,n%2?c:white)}).join('')+(i===2?path('M16 8H104V32H93V24H27V32H16Z')+line('M36 11V21M84 11V21'):'');
        case 'rink':return path('M10 36Q10 20 29 20H91Q110 20 110 36V68Q110 84 91 84H29Q10 84 10 68Z','#def6ff',i===3?c:ink,5)+[line('M15 39Q15 25 30 25H90Q105 25 105 39',c,10),line('M32 67V35H88V67M32 67H88',c,6)+line('M44 40V62M60 40V62M76 40V62M36 51H84','#789db2',2),line('M60 23V81M32 23V81M88 23V81',c)+dot(60,52,14,c)+dot(60,52,11,white),spark(20,24)+spark(99,76)][i];
        case 'arena':return path('M12 48L60 19 108 48V82H12Z','#27517b')+line('M10 48L60 19 110 48',c,8)+path('M44 82V58H76V82',ink)+[line('M10 44Q60-16 110 44',c,9),path('M23 26H97V67H23Z',ink,c)+text('2 : 1',54),spark(19,27)+spark(101,27)+line('M20 37L41 65M100 37L79 65',c),crown+spark(26,54)+spark(94,54)][i];
        case 'legends':return !i?shirt+crown+spark(16,33)+spark(104,33):path('M14 62L109 7 76 43 112 32 57 79Z')+path('M12 60Q40 40 68 60V78Q40 98 12 78Z',ink,c)+line('M15 63Q40 78 65 63',c)+spark(42,54)+spark(90,70);
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100" stroke-linejoin="round" stroke-linecap="round">${scene()}</svg>`;
  }
  return {items,terms:item=>`Ур. ${item.level} · ${item.price} 🪙`};
})();
