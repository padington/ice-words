const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {createContext,runInContext,runInNewContext}=require('node:vm');

const script=name=>readFileSync(require.resolve('../'+name+'.js'),'utf8');
const catalogue=script('club/core/catalogue');
function load(data=catalogue){
  const window={},context=createContext({window});
  for(const source of [data,script('club/core/wardrobe'),script('graphics/players/equipment'),script('graphics/players/collection')])runInContext(source,context);
  return window;
}

// Shipped kind:N keys, names, prices and keeper slots at 9eb0c0c, not read from today's shelf.
const legacy=[
  ['sticks:0','Красная молния',25],['sticks:1','Синий лёд',25],['sticks:2','Кислота',100],
  ['sticks:3','Карбон',150],['sticks:4','Тигр',250],['sticks:5','Полярная',350],
  ['sticks:6','Огненная',500],['sticks:7','Электро',700],['sticks:8','Северное сияние',1100],['sticks:9','Золотая',1600],
  ['pucks:0','Апельсин',25],['pucks:1','Лайм',25],['pucks:2','Рубин',100],['pucks:3','Снежинка',150],
  ['pucks:4','Мишень',250],['pucks:5','Неон',350],['pucks:6','Ледяная',500],['pucks:7','Метеорит',700],
  ['pucks:8','Молния',1100],['pucks:9','Галактика',1600],
  ['helmets:0','Красный',150],['helmets:1','Синий',150],['helmets:2','Чёрный матовый',250],
  ['helmets:3','Белый полярный',350],['helmets:4','Акулий плавник',500],['helmets:5','Тигриный',700],
  ['helmets:6','Зеркальный визор',1000],['helmets:7','Золотой капитан',1600],
  ['visors:0','Ледник',700],['visors:1','Янтарь',700],['visors:2','Рубин',900],
  ['visors:3','Аметист',900],['visors:4','Мята',1100],['visors:5','Закат',1100],
  ['goalie:0','Красная стена',250,'pads'],['goalie:1','Синяя стена',250,'pads'],
  ['goalie:2','Стальная хватка',250,'mitt'],['goalie:3','Белый медведь',450,'mask'],
  ['goalie:4','Акула',600,'mask'],['goalie:5','Дракон',800,'mask'],
  ['goalie:6','Ледяной страж',1100,'set'],['goalie:7','Робот',1800,'set'],
  ['skates:0','Красные шнурки',100],['skates:1','Синие шнурки',100],['skates:2','Серебряные',250],
  ['skates:3','Снежные',450],['skates:4','Турбо',800],['skates:5','Огненные',1250],
  ['gloves:0','Красный старт',50],['gloves:1','Синий лёд',50],['gloves:2','Полярные',100],
  ['gloves:3','Тигровые',250],['gloves:4','Импульс',500],['gloves:5','Космос',900],
  ['practice:0','Красная команда',50],['practice:1','Синяя команда',50],['practice:2','Лес',100],
  ['practice:3','Пчёлы',150],['practice:4','Апельсин',250],['practice:5','Полярники',350],
  ['practice:6','Тигры',500],['practice:7','Акулы',700],['practice:8','Ночная лига',900],
  ['practice:9','Киберхоккей',1100],['practice:10','Северное сияние',1400],['practice:11','Чемпионы',1800],
  ['mascot:0','Медведь',250],['mascot:1','Шапка',100],['mascot:2','Шарф',100],
  ['mascot:3','Медаль',150],['mascot:4','Флаг',150],['mascot:5','Лапа № 1',250],
  ['arena:0','Крытый каток',1500],['arena:1','Большое электронное табло',2500],
  ['arena:2','Система прожекторов',3500],['arena:3','Арена чемпионов',5000],
  ['rink:0','Клубные борта',500],['rink:1','Профессиональные ворота',900],
  ['rink:2','Фирменная разметка льда',1200],['rink:3','Подсветка бортов',1800],
  ['terrace:0','Клубные шарфы',2000],['terrace:1','Большие флаги',3000],['terrace:2','Барабаны',4000],
  ['terrace:3','Баннер «Локо»',5000],['terrace:4','Свет трибун',7500],['terrace:5','Чемпионская фан-зона',10000]
];

test('visors:0 stays Ледник on either side of a shelf swap with Закат',()=>{
  const saved={coins:0,owned:['visors:0'],sticks:-1,pucks:-1,spentStars:700,kit:{'1':{visors:0}}};
  const window=load(),{Equipment:E,Collection:C}=window;
  const rows=C.items.visors,a=rows.findIndex(r=>r.id===0),b=rows.findIndex(r=>r.id===5);
  const ice=rows[a].field;
  assert.deepEqual([rows[a].name,rows[a].price,rows[b].name,rows[b].price],['Ледник',700,'Закат',1100]);
  window.visuals={fitStick(){}};
  function check(){
    assert.ok(E.valid(saved));
    const visor=E.outfit(saved,'1').visors;
    assert.deepEqual([visor.name,E.product('visors',0).price],['Ледник',700]);
    assert.equal(visor.field,ice);
    const glass={};
    E.dress({querySelectorAll:()=>[],querySelector:()=>glass},saved,'1');
    assert.match(glass.outerHTML,/data-tint="0".*fill="#00bfff"/);
  }
  check();
  [rows[a],rows[b]]=[rows[b],rows[a]];
  assert.equal(rows[a].name,'Закат');
  check();
});

function shelves({Equipment:E,Collection:C}){
  return {sticks:E.stock.sticks.models,pucks:E.stock.pucks.models,practice:C.jerseys,...C.items};
}
function checkKeys(E,shelves,product=E.product){
  const sold=Object.entries(shelves).flatMap(([k,rows])=>rows.filter(r=>r.id!==undefined).map(r=>k+':'+r.id));
  assert.deepEqual(sold.sort(),legacy.map(([key])=>key).sort());
  let total=0;
  for(const [key,name,price,slot] of legacy){
    const [kind,n]=key.split(':'),id=Number(n),item=product(kind,id);
    assert.deepEqual([item.id,item.name,item.price,item.slot],[id,name,price,slot],key);
    assert.equal(Reflect.set(item,'id',99),false,key);
    total+=item.price;
    const base={coins:123,owned:[],sticks:-1,pucks:-1};
    if(kind==='mascot'&&id)Object.assign(base,{owned:['mascot:0'],spentStars:250,mascot:[0]});
    const old={...base,owned:[...base.owned,key],spentStars:(base.spentStars||0)+price};
    const player=kind==='goalie'?'keeper':'1';
    if(['sticks','pucks','practice','arena'].includes(kind))old[kind]=id;
    else if(kind==='mascot'||kind==='terrace'||kind==='rink')old[kind]=[...(base[kind]||[]),id];
    else old.kit={[player]:{[slot||kind]:id}};
    const before=JSON.stringify(old);
    assert.ok(E.valid(old),key);
    if(old.kit)assert.equal(E.outfit(old,player)[slot||kind],item,key);
    const entry=E.inventory(old).find(x=>x.kind===kind&&x.index===id);
    assert.equal(entry.name,name,key);assert.ok(entry.equipped,key);
    assert.equal(JSON.stringify(old),before,key);
    assert.equal(E.purchase(base,price-1,kind,id),null,key);
    const bought=E.purchase(base,price,kind,id);
    assert.equal(E.purchase(bought,price,kind,id),null,key);
    const issued=kind==='sticks'?E.issue(bought,0,player):E.wear(bought,kind,id,player);
    if(kind==='sticks')old.stickRack=[{model:id,player}];
    assert.deepEqual(JSON.parse(JSON.stringify(issued)),old,key);
  }
  assert.equal(total,86750);
}

test('standalone catalogue and wardrobe honour all 86 keys, names, prices and assignments',()=>{
  const data=require('../club/core/catalogue.js');
  checkKeys(require('../club/core/wardrobe.js'),data.shelves,data.product);
});

test('all 86 wallets, prices, slots and assignments survive reversed shelves',()=>{
  const window=load(),{Equipment:E,Collection:C}=window;
  for(const rows of [...Object.values(C.items),C.practice,C.jerseys,E.stock.sticks.models,E.stock.pucks.models])rows.reverse();
  checkKeys(E,shelves(window));
  const old={coins:0,owned:['sticks:9','sticks:0'],sticks:9,pucks:-1};
  const moved=E.issue(old,1,'keeper');
  assert.equal(E.stickFor(moved,'keeper'),9);
  assert.equal(E.stickFor(moved,'1'),-1);
  for(const kind of ['kits','goals','fans','badges','legends','unknown'])assert.equal(E.product(kind,0),null);
  for(const key of ['visors:6','visors:00','practice:12','sticks:10','terrace:6','mascot:6']){
    assert.equal(E.valid({...old,owned:[...old.owned,key]}),false,key);
  }
});

// Edit the data before the catalogue or illustration indexes have been built.
function swap(source,first,last){
  const row=name=>source.match(new RegExp(`\\[\\d+,'${name}'[^\\]]*\\]`))[0];
  const a=row(first),b=row(last);
  return source.replace(a,'__FIRST__').replace(b,a).replace('__FIRST__',b);
}

test('moving source rows changes display order, not prices, drawings, slots or the opponent',()=>{
  let source=catalogue;
  const pairs={sticks:['Красная молния','Золотая'],pucks:['Апельсин','Галактика'],visors:['Ледник','Закат'],
    helmets:['Красный','Золотой капитан'],goalie:['Красная стена','Робот'],skates:['Красные шнурки','Огненные'],
    gloves:['Красный старт','Космос'],practice:['Красная команда','Чемпионы'],mascot:['Медведь','Лапа № 1'],
    arena:['Крытый каток','Арена чемпионов'],rink:['Клубные борта','Подсветка бортов'],terrace:['Клубные шарфы','Чемпионская фан-зона']};
  for(const [a,b] of Object.values(pairs))source=swap(source,a,b);
  const changed=load(source),original=load();
  function swapped(before,after,a,b){
    const ids=Array.from(before,item=>item.id);
    assert.ok(ids.includes(a)&&ids.includes(b));
    assert.deepEqual(Array.from(after,item=>item.id),ids.map(id=>id===a?b:id===b?a:id));
  }
  const before=shelves(original),after=shelves(changed);
  for(const kind of Object.keys(pairs))swapped(before[kind],after[kind],0,before[kind].length-1);
  assert.equal(changed.Equipment.stock.sticks.names[0],'Красная молния');
  assert.equal(changed.Collection.opponent(0,0).name,'Красная команда');
  checkKeys(changed.Equipment,after);
  for(const [key] of legacy){
    const [kind,id]=key.split(':');
    assert.equal(JSON.stringify(changed.Equipment.product(kind,+id)),JSON.stringify(original.Equipment.product(kind,+id)),key);
  }
  const renamed=load(source.replace("'Ледник'","'Закат'"));
  assert.equal(renamed.Equipment.product('visors',0).field,original.Equipment.product('visors',0).field);
});

test('invalid and duplicate declarations fail at load time, before a wallet is read',()=>{
  for(const [key,name] of legacy.filter(([key])=>key.endsWith(':0'))){
    const kind=key.split(':')[0];
    const duplicate=catalogue.replace(`[0,'${name}'`,`[1,'${name}'`);
    assert.throws(()=>runInNewContext(duplicate),new RegExp('Duplicate product ID: '+kind+':1'));
  }
  assert.throws(()=>runInNewContext(catalogue.replace("[0,'Ледник'","[-1,'Ледник'")),/Invalid product ID: visors/);
  assert.throws(()=>runInNewContext(catalogue.replace("[0,'Красная молния'","['0','Красная молния'")),/Invalid product ID: sticks/);
  assert.throws(()=>runInNewContext(catalogue.replace("[0,'Апельсин'","[10,'Апельсин'")),/Invalid product ID: pucks/);
  assert.throws(()=>runInNewContext(catalogue.replace("[0,'Ледник',10]","[0,'Ледник',40]")),/Invalid price: visors:0/);
});
