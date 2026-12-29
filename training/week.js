// Public coach plan. Keep lesson numbers stable: saved progress uses taskId.
(() => {
  const type = (prompt, answer, hint) => [prompt, answer, hint, {kind:0, skill:'type'}];
  const choose = (prompt, answer, hint, options) => [prompt, answer, hint, {kind:2, skill:'choose', options}];
  const gap = (prompt, answer, hint, options) => [prompt, answer, hint, {kind:1, skill:'gap', options}];
  const listen = (prompt, spoken, answer, hint, options) => [prompt, answer, hint, {kind:2, skill:'listen', spoken, options}];
  const order = (prompt, answer, hint) => [prompt, answer, hint, {kind:4, skill:'order', options:answer.split(' ')}];
  function lesson(id, title, tip, ...cards) {
    cards.forEach((card, i) => { card[3].taskId = `week-${id}-${i+1}`; });
    return {title, tip, cards};
  }

  window.WeekPlan = [
    {name:'Дни недели', lessons:[
      lesson('1-1', 'Начало недели', 'Monday — понедельник, Tuesday — вторник. Дни недели пиши с заглавной буквы.',
        type('Понедельник', 'Monday', 'Начни с Mon и добавь day — «день».'),
        choose('Какой день идёт сразу за Monday?', 'Tuesday', 'Вспомни, как начинается слово «вторник» по-английски.', ['Sunday','Tuesday','Friday']),
        gap('Сегодня вторник. Today is ___.', 'Tuesday', 'У вторника перед day стоят четыре буквы: Tues.', ['Tuesday','Monday','Sunday']),
        listen('Какой день сегодня?', 'Today is Monday. Tomorrow is Tuesday.', 'понедельник', 'Today — сегодня, tomorrow — завтра. Нужен первый день.', ['вторник','пятница','понедельник']),
        order('Завтра вторник.', 'Tomorrow is Tuesday', 'Начни с Tomorrow. Перед днём недели поставь is.')),
      lesson('1-2', 'Середина недели', 'Wednesday — среда, Thursday — четверг. В среду — on Wednesday.',
        type('Среда', 'Wednesday', 'По буквам: Wed + nes + day. Не потеряй первую d.'),
        choose('Как по-английски «четверг»?', 'Thursday', 'У вторника и четверга разные вторые буквы. У четверга — h.', ['Tuesday','Wednesday','Thursday']),
        gap('Мы играем в среду. We play ___ Wednesday.', 'on', 'Перед названием дня нужно короткое слово на o.', ['in','on','at']),
        listen('В какой день мы играем?', 'Today is Wednesday. We play on Thursday.', 'в четверг', 'Ищи день после play on, а не после today is.', ['в четверг','во вторник','в среду']),
        order('Сегодня среда.', 'Today is Wednesday', 'Сначала «сегодня», затем is и название дня.')),
      lesson('1-3', 'От пятницы до воскресенья', 'Friday — пятница, Saturday — суббота, Sunday — воскресенье. On Friday — в пятницу.',
        type('Матч в пятницу. Напечатай день недели по-английски.', 'Friday', 'Сначала Fri, затем day. Всего шесть букв.'),
        choose('Какой день сразу после пятницы?', 'Saturday', 'У субботы в начале Sat, у воскресенья — Sun.', ['Saturday','Thursday','Sunday']),
        gap('Завтра воскресенье. Tomorrow is ___.', 'Sunday', 'Найди слово, которое начинается с Sun — «солнце».', ['Friday','Saturday','Sunday']),
        listen('Когда матч?', 'We train on Thursday. The game is on Friday.', 'в пятницу', 'Train — тренироваться. Нужен день после game is on.', ['в субботу','в пятницу','в четверг']),
        order('Матч в пятницу.', 'The game is on Friday', 'Начни с The game. После is поставь «в пятницу».'))
    ]},
    {name:'Выходные и занятия', lessons:[
      lesson('2-1', 'На катке', 'Skate — кататься на коньках, ski — кататься на лыжах. On Saturdays — по субботам.',
        type('Кататься на коньках', 'skate', 'Пять букв. Начни с sk, в конце напиши e.'),
        choose('Что значит «кататься на лыжах»?', 'ski', 'Выбери короткое слово из трёх букв на s.', ['skate','ski','swim']),
        gap('Я катаюсь на коньках по субботам. I skate on ___.', 'Saturdays', 'Для повторяющихся суббот добавь s к Saturday.', ['Sundays','Fridays','Saturdays']),
        listen('Что делает Миа по воскресеньям?', 'I am Mia. I skate on Saturdays. I ski on Sundays.', 'ходит на лыжах', 'Найди действие рядом с Sundays. Ski и skate звучат по-разному.', ['ходит на лыжах','плавает','катается на коньках']),
        order('Я катаюсь на коньках по субботам.', 'I skate on Saturdays', 'Начни с I skate. Дни поставь в конце.')),
      lesson('2-2', 'В парке', 'Park — парк, ride a bike — кататься на велосипеде, run — бегать. In the park — в парке.',
        type('Парк', 'park', 'Четыре буквы. В конце r и k.'),
        choose('На чём едет Сэм? Sam rides a bike.', 'на велосипеде', 'Посмотри на слово bike после rides a.', ['на автобусе','на поезде','на велосипеде']),
        gap('Я катаюсь на велосипеде. I ___ a bike.', 'ride', 'Для поездки на велосипеде нужен глагол на r с буквой i.', ['ride','play','read']),
        listen('Кто бегает в парке?', 'I am Ben. I ride a bike in the park. My sister runs there.', 'сестра Бена', 'Runs — бегает. Найди, о ком последняя фраза.', ['Бен','сестра Бена','брат Бена']),
        order('Мы бегаем в парке.', 'We run in the park', 'Сначала «мы бегаем», затем место. Перед park нужен the.')),
      lesson('2-3', 'Дома в воскресенье', 'Draw — рисовать, read — читать. Do you draw? — Ты рисуешь? Yes, I do. — Да.',
        type('Рисовать карандашом', 'draw', 'Начни с dr. В конце две буквы: aw.'),
        choose('Do you read on Sundays? Ответь «да».', 'Yes, I do.', 'В коротком ответе повтори глагол из начала вопроса.', ['Yes, I do.','Yes, I can.','No, I don’t.']),
        gap('Ты рисуешь дома? ___ you draw at home?', 'Do', 'С you в вопросе о привычке ставим Do. С he или she — Does.', ['Does','Do','Are']),
        listen('Что я рисую в воскресенье?', 'On Saturday I draw a cat. On Sunday I draw a fox.', 'лису', 'Найди животное после Sunday I draw a. Fox — лиса.', ['кошку','собаку','лису']),
        order('Ты читаешь дома?', 'Do you read at home', 'Сначала Do, затем «ты читаешь». В конце — at home.'))
    ]},
    {name:'Что делаем каждый день', lessons:[
      lesson('3-1', 'Подъём', 'Get up — вставать. At seven — в семь часов. Every day — каждый день.',
        type('Семь', 'seven', 'Пять букв. Вторая и четвёртая — e.'),
        choose('Что значит get up?', 'вставать', 'Это действие после сна, когда пора покинуть кровать.', ['засыпать','вставать','умываться']),
        gap('Я встаю в семь. I get up ___ seven.', 'at', 'Перед временем на часах ставь слово на a.', ['on','in','at']),
        listen('Во сколько я встаю в воскресенье?', 'I get up at seven on Friday and at nine on Sunday.', 'в девять', 'Нужно число рядом с Sunday. Seven — семь, nine — девять.', ['в девять','в семь','в восемь']),
        order('Я встаю в семь каждый день. Начни с «я», закончи словами «каждый день».', 'I get up at seven every day', 'После at поставь число. Заверши словами every day.')),
      lesson('3-2', 'Умываемся', 'Wash my face — умываться, brush my teeth — чистить зубы. My — мой, моя, мои.',
        type('Лицо', 'face', 'Начни с fa. Звук «с» в конце передают буквы ce.'),
        choose('Что значит teeth?', 'зубы', 'Их чистят зубной щёткой.', ['руки','волосы','зубы']),
        gap('Я чищу зубы. I ___ my teeth.', 'brush', 'Найди слово, которое ещё значит «щётка». Оно начинается с br.', ['brush','eat','play']),
        listen('Что я делаю сначала?', 'First I wash my face. Then I brush my teeth.', 'умываюсь', 'First — сначала, then — потом. Найди первое действие.', ['чищу зубы','умываюсь','одеваюсь']),
        order('Я умываюсь.', 'I wash my face', 'По-английски скажи «я мою своё лицо». Перед face поставь my.')),
      lesson('3-3', 'За завтраком', 'Have breakfast — завтракать. Eat — есть, drink — пить. Milk — молоко, juice — сок.',
        type('Молоко', 'milk', 'Четыре буквы. После mi идут l и k.'),
        choose('Как сказать «Я завтракаю»?', 'I have breakfast.', 'Найди название утренней еды. Оно начинается с break.', ['I have breakfast.','I have lunch.','I have dinner.']),
        gap('Я пью сок. I ___ juice.', 'drink', 'Выбери действие с напитком. Первая буква d.', ['eat','drink','make']),
        listen('Что пьёт Том за завтраком?', 'Tom eats an apple and drinks milk for breakfast.', 'молоко', 'После eats названа еда, а после drinks — напиток.', ['воду','сок','молоко']),
        order('Я ем яблоко за завтраком.', 'I eat an apple for breakfast', 'Начни с I eat. Перед apple поставь an, в конце — for breakfast.')),
      lesson('3-4', 'Дорога в школу', 'School — школа. Walk to school — ходить в школу пешком. By bus — на автобусе.',
        type('Школа', 'school', 'Начни с sch, потом две буквы o и одна l.'),
        choose('Как добирается Ева? Eva walks to school.', 'пешком', 'Walks означает, что Ева идёт сама.', ['на машине','пешком','на автобусе']),
        gap('Я еду в школу на автобусе. I go to school ___ bus.', 'by', 'Перед bus без артикля нужно короткое слово на b.', ['at','to','by']),
        listen('Как я добираюсь домой?', 'I go to school by bus, but I walk home.', 'пешком', 'Home — домой. Нужна часть после but — «но».', ['пешком','на автобусе','на велосипеде']),
        order('Мы ходим в школу пешком.', 'We walk to school', 'Скажи «мы идём пешком», затем добавь направление с to.')),
      lesson('3-5', 'Вечер', 'Do my homework — делать уроки. Go to bed — ложиться спать. Do you…? — Ты…?',
        type('Домашнее задание', 'homework', 'Соедини home и work без пробела.'),
        choose('Do you go to bed at nine? Ответь «нет».', 'No, I don’t.', 'Выбери No и отрицательную форму do.', ['Yes, I do.','No, I can’t.','No, I don’t.']),
        gap('Я делаю уроки. I ___ my homework.', 'do', 'Здесь нужен глагол «делать» из двух букв.', ['do','make','go']),
        listen('Во сколько я ложусь спать?', 'I do my homework at six. I go to bed at ten.', 'в десять', 'Найди число после bed at. Six — шесть, ten — десять.', ['в шесть','в десять','в семь']),
        order('Ты ложишься спать в девять?', 'Do you go to bed at nine', 'Начни с Do you. Затем go to bed и время.'))
    ]},
    {name:'Кружки и расписание', lessons:[
      lesson('4-1', 'Выбираем кружок', 'Club — кружок. Art club — кружок рисования, chess club — шахматный кружок. Join — вступать.',
        type('Кружок по интересам', 'club', 'Начни с cl. После u напиши b.'),
        choose('Куда пойти, чтобы рисовать?', 'art club', 'Найди слово art — «искусство».', ['art club','chess club','music club']),
        gap('Это шахматный кружок. This is the ___ club.', 'chess', 'В слове «шахматы» две буквы s в конце.', ['art','chess','dance']),
        listen('Какой кружок выбирает Джо?', 'I am Joe. My friend likes chess, but I want to join the art club.', 'рисование', 'После but Джо говорит о себе. Найди название перед club.', ['шахматы','музыка','рисование']),
        order('Я вступаю в шахматный кружок.', 'I join the chess club', 'Начни с I join. После the укажи вид кружка, затем club.')),
      lesson('4-2', 'Музыка после школы', 'Music — музыка. Sing — петь. Play the piano — играть на пианино. After school — после школы.',
        type('Музыка', 'music', 'Пять букв. Сначала mu, затем sic.'),
        choose('Что делает Лиза? Lisa sings after school.', 'поёт', 'В sings есть знакомое sing. After school говорит о времени.', ['танцует','поёт','рисует']),
        gap('Я играю на пианино. I play ___ piano.', 'the', 'Перед названием инструмента после play нужен артикль из трёх букв.', ['on','at','the']),
        listen('В какой день мы поём?', 'We sing on Tuesday. We play the piano on Thursday.', 'во вторник', 'Нужен день после sing on. У вторника начало Tues.', ['во вторник','в четверг','в пятницу']),
        order('Мы поём после школы.', 'We sing after school', 'Начни с We sing. В конце скажи, когда мы поём.')),
      lesson('4-3', 'День тренировки', 'Hockey — хоккей. When do you play? — Когда ты играешь? On Fridays — по пятницам.',
        type('Хоккей', 'hockey', 'В середине ck, в конце ey.'),
        choose('When do you play hockey? Ответь днём недели.', 'On Fridays.', 'Ищи день с началом Fri, а не место или имя.', ['At school.','With Max.','On Fridays.']),
        gap('Ты играешь в хоккей по пятницам? ___ you play hockey on Fridays?', 'Do', 'Вопрос о привычке с you начинается с помощника на D из двух букв.', ['Do','Does','Is']),
        listen('Когда тренировка по хоккею?', 'Chess is on Wednesday. Hockey practice is on Friday.', 'в пятницу', 'Найди часть про hockey practice. Friday начинается с Fri.', ['в среду','в пятницу','в четверг']),
        order('Когда ты играешь в хоккей?', 'When do you play hockey', 'Сначала When, затем помощник do, потом you и действие.')),
      lesson('4-4', 'Во сколько начало?', 'Start — начинаться, finish — заканчиваться. At four — в четыре. What time? — Во сколько?',
        type('Четыре', 'four', 'Начни с f. Между f и r стоят o и u.'),
        choose('Art club: 4:00–5:00. What time does it start?', 'At four.', 'Начало — первое число в расписании.', ['At four.','At five.','At six.']),
        gap('Мы заканчиваем в пять. We ___ at five.', 'finish', 'Ищи глагол с началом fin, не start.', ['start','finish','meet']),
        listen('Во сколько заканчивается занятие?', 'We start at three and finish at four.', 'в четыре', 'Нужно время после finish, не после start.', ['в три','в пять','в четыре']),
        order('Во сколько вы начинаете?', 'What time do you start', 'Начни с двух слов What time. После них поставь do you.')),
      lesson('4-5', 'Моё расписание', 'Timetable — расписание. Сначала день, потом час: on Friday at five — в пятницу в пять.',
        type('Пн — рисование, пт — шахматы. В какой день шахматы? Напечатай день по-английски.', 'Friday', 'Пт — пятница. Начни с Fri и добавь day.'),
        choose('Mon: art · Fri: chess. Что в пятницу?', 'шахматы', 'Fri — сокращение от Friday. Найди занятие рядом с Fri.', ['рисование','шахматы','хоккей']),
        gap('Встречаемся в пятницу в пять. We meet ___ Friday at five.', 'on', 'Перед часом уже есть at. Перед днём недели нужно слово на o.', ['at','in','on']),
        listen('Во сколько шахматы в пятницу?', 'On Monday chess starts at four. On Friday it starts at six.', 'в шесть', 'Найди время в части про Friday. Four — четыре, six — шесть.', ['в шесть','в четыре','в пять']),
        order('Мы встречаемся в пятницу в пять. Начни с «мы», день перед часом.', 'We meet on Friday at five', 'После We meet собери on + день, затем at + число.'))
    ]}
  ];
})();

// One task of each format per period, and every lesson represented in the match.
// The cup revisits all four themes; each contributes a sentence and another skill.
function weekDraw(lessons,cup,shuffle){
  // A pair is [lesson in the section, format]. Lesson order can vary within each theme.
  const order=[];
  for(const group of cup?window.WeekPlan:[{lessons}]){
    const first=order.length;
    order.push(...shuffle(group.lessons.map((_,i)=>first+i)));
  }
  const slots=cup?[
    [[0,4],[3,0],[6,1],[11,2],[1,3],[7,0],[12,4]],
    [[4,4],[8,2],[13,3],[2,0],[5,1],[9,3],[14,0]],
    [[10,4],[15,1],[0,2],[3,3],[6,0],[11,4],[4,2]]
  ]:[0,1,2].map(p=>[0,1,2,3,4].map(skill=>[(p+skill)%order.length,skill]));
  return slots.flatMap(period=>shuffle(period.map(([i,skill])=>order[i]*5+skill)));
}
