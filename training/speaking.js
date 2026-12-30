// Additional oral practice. Nothing here is dealt, scored or saved as a card.
const Speaking=(()=>{
  'use strict';
  const echo=(line,cue)=>({line,cue});
  // A model for comparison, not a unique correct answer. Never read it up front.
  const say=(line,cue,model)=>({line,cue,model});

  // One group per existing lesson. The full set is also available for review.
  const guided={
    'Знакомство и животные':[
      [echo('My name is Sam.','Меня зовут Сэм. Скажи всю фразу слитно.'),
       say('What can you do?','Скажи, что ты умеешь плавать.','I can swim.')],
      [echo('Three apples.','Три яблока. В начале первого слова чуть покажи кончик языка между зубами.')],
      [echo('Kangaroo.','Кенгуру. Выдели голосом последний слог.'),
       say('I can see a bear.','Я вижу медведя. Скажи так же про панду.','I can see a panda.')],
      [echo('India. Australia.','Индия и Австралия. Сделай паузу между названиями.')]
    ],
    'Животные и их приметы':[
      [echo('Sheep.','Овца. Слегка растяни гласный звук в середине.')],
      [echo('Elephant.','Слон. Выдели голосом первый слог.'),
       say('I can see a wolf.','Я вижу волка. Скажи так же про тигра.','I can see a tiger.')],
      [echo('A small goat.','Маленькая коза. Произнеси два согласных в начале второго слова слитно.'),
       say('A white horse.','Белая лошадь. Теперь назови чёрную лошадь.','A black horse.')],
      [echo('A nose. A tail.','Нос и хвост. В конце слова nose произнеси звонкий «з».')]
    ],
    'Кто здесь есть?':[
      [echo('There is a cat.','Здесь есть кот. Чуть покажи кончик языка между зубами и начни there с голосом.'),
       say('There are dogs.','Здесь есть собаки. Скажи так же про уток.','There are ducks.')],
      [echo("There isn't a lion.",'Льва здесь нет. Выдели голосом отрицание.'),
       say("There aren't any cats.",'Кошек здесь нет. Скажи так же про лягушек.',"There aren't any frogs.")],
      [echo('There is one bear.','Здесь один медведь. Голосом выдели число.'),
       say('There are two ducks.','Замени двух уток на трёх.','There are three ducks.')]
    ],
    'Числа и жизнь волков':[
      [echo('One wolf. Two wolves.','Один волк и два волка. Сравни, как звучат окончания.'),
       say('There are four wolves.','Замени четыре на шесть.','There are six wolves.')],
      [echo('Seven, eight, nine.','Сосчитай от семи до девяти в том же ритме.')],
      [echo('Ten, eleven, twelve.','Сосчитай от десяти до двенадцати. Выдели средний слог в числе 11.')],
      [echo('Wolves live in packs.','Волки живут стаями. Округли губы в начале первого слова.'),
       say('Two wolves and one pup.','Назови трёх волков и одного волчонка.','Three wolves and one pup.')]
    ],
    'Вопросы о животных':[
      [echo('Is there a cat?','Спроси, есть ли здесь кот. Повысь голос в конце.'),
       say('Are there any ducks?','Задай такой же вопрос про собак.','Are there any dogs?')],
      [say('Is there a lion?','Здесь только зебра. Коротко ответь про льва.',"No, there isn't."),
       say('Are there any wolves?','Здесь два волка. Дай короткий ответ «да».','Yes, there are.')],
      [echo('How many pups are there?','Спроси, сколько здесь волчат. Понизь голос в конце.'),
       say('How many cats are there?','Теперь спроси, сколько здесь тигров.','How many tigers are there?')]
    ],
    'Дни недели':[
      [echo('Monday. Tuesday.','Понедельник и вторник. Выдели первый слог в каждом слове.'),
       say('Today is Monday.','Вместо понедельника назови вторник.','Today is Tuesday.')],
      [echo('Wednesday. Thursday.','Среда и четверг. В каждом названии всего два слога.'),
       say('We play on Wednesday.','Мы играем в среду. Перенеси игру на четверг.','We play on Thursday.')],
      [echo('Friday, Saturday, Sunday.','Назови дни с пятницы по воскресенье в том же ритме.'),
       say('The game is on Friday.','Скажи, что матч в воскресенье.','The game is on Sunday.')]
    ],
    'Выходные и занятия':[
      [echo('Skate. Ski.','Кататься на коньках. Кататься на лыжах. В начале обоих слов скажи «с» и «к» вместе.'),
       say('I skate on Saturdays.','Теперь скажи про лыжи. День оставь прежним.','I ski on Saturdays.')],
      [echo('I ride a bike.','Я катаюсь на велосипеде. Выдели голосом последнее слово.'),
       say('We run in the park.','Мы бегаем в парке. Скажи только о себе.','I run in the park.')],
      [echo('I draw on Sundays.','По воскресеньям я рисую. Начни draw с двух согласных.'),
       say('Do you read on Sundays?','Ответь коротко: да, читаю.','Yes, I do.')]
    ],
    'Что делаем каждый день':[
      [echo('I get up at seven.','Я встаю в семь. Произнеси get up слитно, без паузы.')],
      [echo('I brush my teeth.','Я чищу зубы. В конце фразы чуть покажи кончик языка между зубами.')],
      [say('I drink milk.','Я пью молоко. Вместо молока назови сок.','I drink juice.')],
      [echo('I walk to school.','Я хожу в школу пешком. Скажи всю фразу слитно.')],
      [echo('I do my homework.','Я делаю уроки. Выдели первый слог в последнем слове.'),
       say('I go to bed at nine.','Скажи, что ты ложишься спать в десять.','I go to bed at ten.')]
    ],
    'Кружки и расписание':[
      [echo('Chess club.','Шахматный кружок. Не потеряй звонкий звук в конце.')],
      [echo('I play the piano.','Я играю на пианино. Выдели средний слог последнего слова.')],
      [say('When do you play hockey?','Ответь коротко: по пятницам.','On Fridays.')],
      [say('What time does it start?','Занятие начинается в четыре. Ответь коротко.','At four.')],
      [echo('My schedule.','Моё расписание. Начни второе слово со звуков «с» и «к» вместе.'),
       say('Art club is on Friday at five.','Перенеси кружок рисования на понедельник. Время оставь прежним.','Art club is on Monday at five.')]
    ]
  };

  // An old first topic in progress still has four different five-word lessons.
  const legacy=[
    [echo('Hello!','Поздоровайся. Выдели второй слог.'),echo('Yes. No.','Да и нет. Сделай короткую паузу.')],
    [echo('A cat. A dog.','Кот и собака. Чётко произнеси последние звуки.'),
     say('A bird.','Тренер назвал птицу. Теперь назови рыбу.','A fish.')],
    [echo('Mom. Dad.','Мама и папа. Скажи оба слова с паузой.')],
    [echo('A frog.','Лягушка. Не вставляй гласный между первыми согласными.')]
  ];

  const free={
    'Местоимения':[
      echo('I am nine.','Мне девять лет. Начни с «я».'),
      echo('You are kind.','Ты добрый. Скажи это другу.'),
      say('He can swim.','Он умеет плавать. Замени «он» на «она».','She can swim.'),
      echo('We are happy.','Мы рады. Округли губы в начале фразы.'),
      say('This is my book.','Это моя книга. Теперь скажи: это твоя книга.','This is your book.'),
      say('It is red.','Одно яблоко красное. Скажи «они красные» про два яблока.','They are red.')
    ],
    'Цвета и числа':[
      echo('Red. Blue.','Красный и синий. Слегка растяни последний звук второго слова.'),
      echo('Black and white.','Чёрный и белый. Округли губы в начале слова white.'),
      echo('One, two, three.','Сосчитай до трёх в том же ритме.'),
      echo('Four, five, six.','Сосчитай от четырёх до шести. Не потеряй последний звук.'),
      say('Two pucks.','Скажи «три шайбы».','Three pucks.'),
      say('Two red sticks.','Замени красный цвет на зелёный.','Two green sticks.')
    ],
    'Экипировка':[
      echo('Puck.','Шайба. Начни слово с лёгкого выдоха.'),
      echo('Hockey stick.','Хоккейная клюшка. Выдели первое слово.'),
      echo('Skates.','Коньки. Не потеряй два звука в конце слова.'),
      echo('Goalie mask.','Вратарская маска. Скажи оба слова слитно.'),
      say('My blue helmet.','Назови свой красный шлем.','My red helmet.'),
      say('Black gloves.','Теперь назови белые перчатки.','White gloves.')
    ],
    'Действия на льду':[
      echo('Skate!','Дай команду катиться. Начни с двух согласных.'),
      echo('Stop!','Скомандуй остановиться. Произнеси коротко и чётко.'),
      echo('Shoot!','Позови партнёра бросить по воротам. Растяни гласный звук.'),
      echo('Jump!','Дай команду прыгнуть. Не потеряй последний звук.'),
      say('Turn left!','Теперь скомандуй повернуть направо.','Turn right!'),
      say('Pass the puck!','Вместо передачи попроси поймать шайбу.','Catch the puck!')
    ],
    'Глагол to be':[
      echo('I am ready.','Я готов. Выдели последнее слово.'),
      echo('He is a coach.','Он тренер. Соедини первые два слова.'),
      say('I am a goalie.','Теперь скажи, что она вратарь.','She is a goalie.'),
      echo('We are a team.','Мы команда. Скажи всю фразу без паузы.'),
      say('We are ready.','Скажи «они готовы».','They are ready.'),
      say('Are you ready?','Ответь, что ты готов.','Yes, I am.')
    ],
    'Короткие фразы':[
      echo('Good pass!','Похвали партнёра за хороший пас.'),
      echo('Great shot!','Похвали за отличный бросок. Выдели первое слово.'),
      echo('We can win!','Мы можем победить! Произнеси с воодушевлением.'),
      say('My turn!','Скажи товарищу: твоя очередь!','Your turn!'),
      echo('Pass to me!','Попроси пас. Голосом выдели «мне».'),
      say('Where is my stick?','Ответь коротко: за воротами.','Behind the net.')
    ],
    'Животные':[
      echo('Fish.','Рыба. Выдели шипящий звук в конце.'),
      echo('Rabbit.','Кролик. Выдели первый слог.'),
      echo('Monkey.','Обезьяна. Скажи два слога слитно.'),
      echo('Lion.','Лев. Скажи оба слога.'),
      say('My dog.','Теперь назови своего кота.','My cat.'),
      say('Two cats.','Назови двух уток.','Two ducks.')
    ],
    'Семья и друзья':[
      echo('Mom.','Мама. В начале и в конце сомкни губы.'),
      echo('Baby.','Малыш. Выдели первый слог.'),
      echo('Brother. Sister.','Брат и сестра. Сделай паузу между словами.'),
      echo('My family.','Моя семья. Выдели первый слог второго слова.'),
      say('My mom.','Скажи так же про папу.','My dad.'),
      say('My best friend.','Скажи просто «мой друг».','My friend.')
    ],
    'Еда и напитки':[
      echo('Egg.','Яйцо. Сохрани звонкий звук в конце.'),
      echo('Milk.','Молоко. Не потеряй последние два звука.'),
      echo('Banana.','Банан. Выдели средний слог.'),
      echo('Apple juice.','Яблочный сок. Соедини слова без паузы.'),
      say('I love pizza.','Скажи, что ты любишь сыр.','I love cheese.'),
      say('I drink water.','Скажи, что ты пьёшь чай.','I drink tea.')
    ],
    'Школа':[
      echo('Pen. Pencil.','Ручка и карандаш. Сравни начало слов.'),
      echo('Desk.','Парта. Произнеси последние два согласных вместе.'),
      echo('Ruler.','Линейка. Выдели первый слог.'),
      echo('Notebook.','Тетрадь. Скажи два слога без паузы.'),
      say('My book.','Назови свою сумку.','My bag.'),
      say('Open the book.','Теперь попроси открыть тетрадь.','Open the notebook.')
    ],
    'Дом':[
      echo('Bed.','Кровать. Закончи слово звонким звуком.'),
      echo('Window.','Окно. Округли губы в начале слова.'),
      echo('Kitchen.','Кухня. Выдели первый слог.'),
      echo('Bedroom.','Спальня. Скажи два слога слитно.'),
      say('My room.','Теперь назови свой дом.','My house.'),
      say('Close the door.','Попроси закрыть окно.','Close the window.')
    ],
    'Природа и погода':[
      echo('Sun. Moon.','Солнце и луна. Во втором слове растяни гласный.'),
      echo('Rain. Snow.','Дождь и снег. Повтори с короткой паузой.'),
      echo('Tree.','Дерево. Произнеси первые два согласных вместе.'),
      echo('It is cold today.','Сегодня холодно. Выдели голосом слово «холодно».'),
      say('Blue sky.','Теперь назови синее море.','Blue sea.'),
      say('A white cloud.','Теперь назови белый цветок.','A white flower.')
    ],
    'Город и транспорт':[
      echo('Bus.','Автобус. Не потеряй последний звук.'),
      echo('Train. Plane.','Поезд и самолёт. Послушай, как слова рифмуются.'),
      echo('Station.','Станция. Выдели первый слог.'),
      echo('Bridge.','Мост. Скажи слово целиком, без гласного после последнего звука.'),
      say('A red car.','Назови красный велосипед.','A red bike.'),
      say('By bus.','Скажи так же: на поезде.','By train.')
    ],
    'Что я делаю':[
      echo('Run.','Бежать. Выдели короткий гласный звук.'),
      echo('Sit. Sleep.','Сидеть и спать. Во втором слове растяни гласный.'),
      echo('Sing.','Петь. Закончи носовым звуком, без отдельного «г».'),
      echo('I read books.','Я читаю книги. Не потеряй последний звук в слове books.'),
      say('I can dance.','Скажи, что умеешь плавать.','I can swim.'),
      say('Can you draw?','Ответь коротко: да, умею.','Yes, I can.')
    ],
    'Части тела':[
      echo('Eye. Ear.','Глаз и ухо. Сделай паузу между словами.'),
      echo('Hand.','Кисть руки. Начни с лёгкого выдоха.'),
      echo('Mouth.','Рот. В конце слова чуть покажи кончик языка между зубами.'),
      echo('Shoulder.','Плечо. Выдели первый слог.'),
      say('Blue eyes.','Назови зелёные глаза.','Green eyes.'),
      say('My hands.','Скажи так же про свои уши.','My ears.')
    ],
    'Микс · на каждый день':[
      echo('A black cat.','Чёрная кошка. Выдели голосом цвет.'),
      echo('A red apple.','Красное яблоко. Соедини последние два слова.'),
      say('The pen is on the table.','Вместо ручки назови книгу.','The book is on the table.'),
      echo('Three blue helmets.','Три синих шлема. Подчеркни голосом число.'),
      say('I have two dogs.','Скажи, что у тебя две кошки.','I have two cats.'),
      say('Pass to Anna!','Попроси отдать пас Максу.','Pass to Max!')
    ]
  };
  return {guided,legacy,free};
})();
if(typeof module!=='undefined')module.exports=Speaking;
