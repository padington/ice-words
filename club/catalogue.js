// Wallet IDs are permanent; only the display order follows the rows below.
const Catalogue=(()=>{
  'use strict';
  const shelves=Object.create(null),byId=Object.create(null);
  function shelf(kind,rows,describe){
    if(byId[kind])throw Error('Duplicate shelf: '+kind);
    const index=byId[kind]=[];
    shelves[kind]=Object.freeze(rows.map(([id,name,...data])=>{
      if(!Number.isInteger(id)||id<0||id>99)throw Error('Invalid product ID: '+kind+':'+id);
      if(index[id])throw Error('Duplicate product ID: '+kind+':'+id);
      const item=Object.freeze({id,name,...describe(id,...data)});
      if(!Number.isSafeInteger(item.price)||item.price<=0)throw Error('Invalid price: '+kind+':'+id);
      index[id]=item;
      return item;
    }));
    Object.freeze(index);
  }
  function product(kind,id){
    if(typeof kind!=='string'||!Number.isInteger(id)||id<0)return null;
    return byId[kind]?.[id]??null;
  }

  // On the first floor the same model ID selects the price, illustration and rink drawing.
  const prices=Object.freeze([25,25,100,150,250,350,500,700,1100,1600]);
  function supplies(kind,rows){
    shelf(kind,rows,id=>{
      if(!prices[id])throw Error('Invalid product ID: '+kind+':'+id);
      return {price:prices[id]};
    });
  }
  supplies('sticks',[
    [0,'Красная молния'],[1,'Синий лёд'],[2,'Кислота'],[3,'Карбон'],[4,'Тигр'],
    [5,'Полярная'],[6,'Огненная'],[7,'Электро'],[8,'Северное сияние'],[9,'Золотая']
  ]);
  supplies('pucks',[
    [0,'Апельсин'],[1,'Лайм'],[2,'Рубин'],[3,'Снежинка'],[4,'Мишень'],
    [5,'Неон'],[6,'Ледяная'],[7,'Метеорит'],[8,'Молния'],[9,'Галактика']
  ]);

  // [ID, name, price band, optional keeper slot]. A band is not a level restriction.
  const bands=[0,25,50,100,150,250,350,450,500,600,700,800,900,1000,1100,1250,1400,1600,1800,2000,2500];
  function gear(kind,label,rows){
    shelf(kind,rows,(_,priceBand,slot)=>({label,priceBand,price:bands[priceBand],...(slot?{slot}:{})}));
  }
  gear('helmets','Шлемы',[
    [0,'Красный',4],[1,'Синий',4],[2,'Чёрный матовый',5],[3,'Белый полярный',6],
    [4,'Акулий плавник',8],[5,'Тигриный',10],[6,'Зеркальный визор',13],[7,'Золотой капитан',17]
  ]);
  gear('visors','Визоры',[
    [0,'Ледник',10],[1,'Янтарь',10],[2,'Рубин',12],
    [3,'Аметист',12],[4,'Мята',14],[5,'Закат',14]
  ]);
  gear('goalie','Экипировка вратаря',[
    [0,'Красная стена',5,'pads'],[1,'Синяя стена',5,'pads'],[2,'Стальная хватка',5,'mitt'],
    [3,'Белый медведь',7,'mask'],[4,'Акула',9,'mask'],[5,'Дракон',11,'mask'],
    [6,'Ледяной страж',14,'set'],[7,'Робот',18,'set']
  ]);
  gear('skates','Коньки',[
    [0,'Красные шнурки',3],[1,'Синие шнурки',3],[2,'Серебряные',5],
    [3,'Снежные',7],[4,'Турбо',11],[5,'Огненные',15]
  ]);
  gear('gloves','Перчатки',[
    [0,'Красный старт',2],[1,'Синий лёд',2],[2,'Полярные',3],
    [3,'Тигровые',5],[4,'Импульс',8],[5,'Космос',12]
  ]);
  gear('practice','Тренировочная форма',[
    [0,'Красная команда',2],[1,'Синяя команда',2],[2,'Лес',3],
    [3,'Пчёлы',4],[4,'Апельсин',5],[5,'Полярники',6],
    [6,'Тигры',8],[7,'Акулы',10],[8,'Ночная лига',12],
    [9,'Киберхоккей',14],[10,'Северное сияние',16],[11,'Чемпионы',18]
  ]);
  shelf('arena',[
    [0,'Крытый каток',1500],[1,'Большое электронное табло',2500],
    [2,'Система прожекторов',3500],[3,'Арена чемпионов',5000]
  ],(_,price)=>({price,label:'Табло и свет'}));
  shelf('rink',[
    [0,'Клубные борта',500],[1,'Профессиональные ворота',900],
    [2,'Фирменная разметка льда',1200],[3,'Подсветка бортов',1800]
  ],(_,price)=>({price,label:'Ледовая площадка'}));
  shelf('mascot',[
    [0,'Медведь',250],[1,'Шапка',100],[2,'Шарф',100],[3,'Медаль',150],[4,'Флаг',150],[5,'Лапа № 1',250]
  ],(_,price)=>({label:'Талисман',price}));
  shelf('terrace',[
    [0,'Клубные шарфы',2000],[1,'Большие флаги',3000],[2,'Барабаны',4000],
    [3,'Баннер «Локо»',5000],[4,'Свет трибун',7500],[5,'Чемпионская фан-зона',10000]
  ],(_,price)=>({price,label:'Фан-зона'}));

  // Preserve the collection's provisional price bands, but never give sketches wallet IDs.
  function sketches(label,rows){
    return Object.freeze(rows.map(([name,priceBand])=>Object.freeze({name,label,priceBand,price:bands[priceBand]})));
  }
  const previews=Object.freeze({
    goals:sketches('Празднования',[
      ['Конфетти',6],['Чемпион',7],['На коленях',9],['Командное объятие',11],['Световое шоу',14],['Салют',17]
    ]),
    fans:sketches('Болельщики',[
      ['Первые фанаты',10],['Фан-сектор',12],['Клубные шарфы',15],['Полные трибуны',18]
    ]),
    legends:sketches('Легендарная коллекция',[['Король льда',20],['Космическая шайба',20]]),
    lamps:Object.freeze(['Мягкий свет','Перекличка','Шоу'].map(name=>Object.freeze({name})))
  });
  return Object.freeze({shelves:Object.freeze(shelves),byId:Object.freeze(byId),product,prices,previews});
})();
if(typeof module!=='undefined')module.exports=Catalogue;
