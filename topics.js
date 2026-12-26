window.topics = [
  {
    name: "Местоимения",
    items: [
      ["Я (капитан)", "I"],
      ["Ты (вратарь)", "you"],
      ["Он (хоккеист)", "he"],
      ["Она (хоккеистка)", "she"],
      ["Она (шайба)", "it"],
      ["Мы (команда)", "we"],
      ["Они (игроки)", "they"],
      ["Мой шлем", "my helmet"],
      ["Твоя клюшка", "your stick"],
      ["Его шайба", "his puck"],
      ["Её коньки", "her skates"],
      ["Наш тренер", "our coach"],
      ["Их команда", "their team"],
      ["Наш капитан", "our captain"],
      ["Твои перчатки", "your gloves"]
    ]
  },
  {
    name: "Цвета и числа",
    items: [
      ["Красный (цвет формы)", "red"],
      ["Синий (цвет шлема)", "blue"],
      ["Белый (цвет льда)", "white"],
      ["Чёрный (цвет шайбы)", "black"],
      ["Зелёный (цвет клюшки)", "green"],
      ["Жёлтый (цвет маски)", "yellow"],
      ["Номер 1 — напиши число", "one"],
      ["Номер 2 — напиши число", "two"],
      ["Номер 3 — напиши число", "three"],
      ["Номер 4 — напиши число", "four"],
      ["Номер 5 — напиши число", "five"],
      ["Номер 6 — напиши число", "six"],
      ["Две шайбы", "two pucks"],
      ["Три гола", "three goals"],
      ["Синие шлемы", "blue helmets"],
      ["Две красные клюшки", "two red sticks"]
    ]
  },
  {
    name: "Экипировка",
    items: [
      ["Шайба", "puck"],
      ["Клюшка", "stick"],
      ["Шлем", "helmet"],
      ["Маска", "mask"],
      ["Коньки", "skates"],
      ["Перчатки", "gloves"],
      ["Хоккейный свитер (одно слово)", "jersey"],
      ["Шнурки", "laces"],
      ["Хоккейная клюшка", "hockey stick"],
      ["Хоккейные коньки", "hockey skates"],
      ["Вратарская маска", "goalie mask"],
      ["Чёрные перчатки", "black gloves"],
      ["Белые шнурки", "white laces"],
      ["Мой синий шлем", "my blue helmet"],
      ["Твой красный свитер игрока", "your red jersey"]
    ]
  },
  {
    name: "Действия на льду",
    items: [
      ["Играй!", "play"],
      ["Катись на коньках!", "skate"],
      ["Стой!", "stop"],
      ["Пасуй!", "pass"],
      ["Бросай по воротам! (одно слово)", "shoot"],
      ["Лови!", "catch"],
      ["Прыгай!", "jump"],
      ["Повернись!", "turn"],
      ["Играй в хоккей!", "play hockey"],
      ["Катись быстро!", "skate fast"],
      ["Поверни налево!", "turn left"],
      ["Поверни направо!", "turn right"],
      ["Передай шайбу!", "pass the puck"],
      ["Поймай шайбу!", "catch the puck"],
      ["Забей гол!", "score a goal"]
    ]
  },
  {
    name: "Глагол to be",
    items: [
      ["Я готов", "I am ready"],
      ["Ты готов", "you are ready"],
      ["Он готов", "he is ready"],
      ["Она готова", "she is ready"],
      ["Мы готовы", "we are ready"],
      ["Они готовы", "they are ready"],
      ["Я вратарь", "I am a goalie"],
      ["Он тренер", "he is a coach"],
      ["Она игрок", "she is a player"],
      ["Мы команда", "we are a team"],
      ["Шайба чёрная", "the puck is black"],
      ["Лёд холодный", "the ice is cold"],
      ["Мой шлем красный", "my helmet is red"],
      ["Ты готов?", "are you ready"],
      ["Где шайба?", "where is the puck"]
    ]
  },
  {
    name: "Короткие фразы",
    items: [
      ["Хороший пас!", "good pass"],
      ["Отличный бросок!", "great shot"],
      ["Хорошая игра!", "good game"],
      ["Моя очередь!", "my turn"],
      ["Твоя очередь!", "your turn"],
      ["На льду", "on the ice"],
      ["За воротами (за сеткой)", "behind the net"],
      ["Я люблю хоккей", "I love hockey"],
      ["Мы играем в хоккей", "we play hockey"],
      ["Я умею кататься на коньках", "I can skate"],
      ["Мы можем победить!", "we can win"],
      ["Пасуй мне!", "pass to me"],
      ["Надень свой шлем!", "put on your helmet"],
      ["Где моя клюшка?", "where is my stick"],
      ["Шайба в сетке!", "the puck is in the net"]
    ]
  }
];

// Keep the first six topic indices stable: they are used by saved progress.
const everyday = [
  ['Животные', [
    ['Кот','cat'],['Собака','dog'],['Рыба','fish'],['Птица','bird'],['Утка','duck'],['Лев','lion'],['Лягушка','frog'],['Медведь','bear'],['Лошадь','horse'],['Кролик','rabbit'],['Обезьяна','monkey'],['Слон','elephant'],['Моя собака','my dog'],['Два кота','two cats']
  ]],
  ['Семья и друзья', [
    ['Папа (3 буквы)','dad'],['Мама (британский вариант)','mum'],['Сын','son'],['Малыш','baby'],['Мальчик','boy'],['Девочка','girl'],['Друг','friend'],['Сестра','sister'],['Брат','brother'],['Семья','family'],['Дядя','uncle'],['Тётя','aunt'],['Моя семья','my family'],['Мой лучший друг','my best friend']
  ]],
  ['Еда и напитки', [
    ['Яйцо','egg'],['Молоко','milk'],['Чай','tea'],['Суп','soup'],['Рис','rice'],['Вода','water'],['Хлеб','bread'],['Сок','juice'],['Яблоко','apple'],['Банан','banana'],['Сыр','cheese'],['Морковь','carrot'],['Яблочный сок','apple juice'],['Я люблю пиццу','I love pizza']
  ]],
  ['Школа', [
    ['Ручка для письма','pen'],['Книга','book'],['Парта','desk'],['Карта мира (одно слово)','map'],['Сумка','bag'],['Ластик (eras…)','eraser'],['Карандаш','pencil'],['Линейка','ruler'],['Школа','school'],['Учитель','teacher'],['Урок','lesson'],['Тетрадь (note…)','notebook'],['Моя книга','my book'],['Открой книгу','open the book']
  ]],
  ['Дом', [
    ['Кровать','bed'],['Лампа','lamp'],['Дверь','door'],['Ключ','key'],['Комната','room'],['Стул','chair'],['Стол','table'],['Дом (здание)','house'],['Окно','window'],['Кухня','kitchen'],['Спальня','bedroom'],['Ванная комната','bathroom'],['Моя комната','my room'],['Закрой дверь (close…)','close the door']
  ]],
  ['Природа и погода', [
    ['Солнце','sun'],['Небо','sky'],['Море','sea'],['Луна','moon'],['Звезда','star'],['Дождь','rain'],['Снег','snow'],['Ветер','wind'],['Дерево','tree'],['Облако','cloud'],['Река','river'],['Цветок','flower'],['Голубое небо','blue sky'],['Сегодня холодно (It…)','it is cold today']
  ]],
  ['Город и транспорт', [
    ['Автобус','bus'],['Машина','car'],['Такси','taxi'],['Парк','park'],['Велосипед (коротко)','bike'],['Поезд','train'],['Лодка','boat'],['Улица','street'],['Мост','bridge'],['Большой город (4 буквы)','city'],['Самолёт (коротко)','plane'],['Станция','station'],['Красная машина','red car'],['На автобусе (by…)','by bus']
  ]],
  ['Что я делаю', [
    ['Бежать','run'],['Есть (кушать)','eat'],['Сидеть','sit'],['Читать','read'],['Петь','sing'],['Плавать','swim'],['Пить','drink'],['Спать','sleep'],['Рисовать карандашом','draw'],['Писать','write'],['Танцевать','dance'],['Слушать','listen'],['Я умею плавать','I can swim'],['Я читаю книги','I read books']
  ]],
  ['Части тела', [
    ['Глаз','eye'],['Ухо','ear'],['Нога (от бедра до стопы)','leg'],['Рука (от плеча до кисти)','arm'],['Кисть руки','hand'],['Нос','nose'],['Голова','head'],['Стопа','foot'],['Рот','mouth'],['Палец на руке','finger'],['Колено','knee'],['Плечо','shoulder'],['Голубые глаза','blue eyes'],['Мои руки (кисти)','my hands']
  ]]
];
window.topics.push(...everyday.map(([name,items])=>({name,items})));
// Easy words first, then longer words and phrases. Each group of four has one rink task.
const mixed=[];
for(let row=0;row<14;row++){
  const cards=everyday.map(([,items])=>items[row]);
  mixed.push(...cards.slice(0,2),topics[2].items[row],...cards.slice(2,5),topics[3].items[row],...cards.slice(5,8),topics[1].items[row],cards[8]);
}
window.topics.push({name:'Микс · на каждый день',items:mixed});
