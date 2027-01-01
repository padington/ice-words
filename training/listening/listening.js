// Supplemental training prompts. Base lesson indices and match draws never include them.
// Each row is [speech, question, key, two distractors, clue]; shuffle only a fresh hand.
const Listening=(()=>{
  'use strict';
  const guided={
    // FirstTopic already has audio in lessons 1 and 4.
    welcome:[
      [['My name is Ben. I am eight.','Как зовут мальчика?','Бен','Сэм','Лео','Послушай, как он представляется, до слов о возрасте.']],
      [['I can see two apples.','Сколько яблок я вижу?','2','3','4','Найди число перед названием фруктов.']],
      [['I can see a camel.','Кого я вижу?','верблюда','медведя','панду','Название животного звучит в конце фразы.']],
      [['I am from Australia.','Из какой я страны?','Австралия','Индия','Канада','Слушай название страны после слова from.']]
    ],
    // Previously started vocabulary route, not a second set on top of welcome.
    0:[
      [['Hello! This is my friend.','Кого я представляю?','друга','папу','брата','После приветствия вслушайся в последнее слово.']],
      [['I have a dog.','Кто у меня живёт?','собака','кошка','птица','Найди название животного в конце.'],
       ['A cat and a fish.','Кого назвали после кота?','рыбку','собаку','волка','Нужна вторая часть, после слова and.']],
      [['My mom is on the team.','Кто в команде?','мама','папа','друг','Члена семьи назвали в начале, сразу после my.']],
      [['I see a fox and a bear.','Кого я вижу кроме медведя?','лису','лягушку','утку','Вслушайся в название первого зверя.'],
       ['A duck and a frog.','Кого назвали первым?','утку','лягушку','зайца','Послушай только часть до and.']]
    ],
    1:[
      [['I can see a horse.','Кого я вижу на ферме?','лошадь','козу','свинью','Название животного идёт сразу после слов «я вижу».']],
      [['A tiger and a lion.','Кого назвали первым?','тигра','льва','слона','Слушай название до слова and.'],
       ['I see a monkey and a zebra.','Кого я вижу кроме зебры?','обезьяну','слона','тигра','Зебру назвали в конце. Послушай начало.']],
      [['A big cow and a small goat.','Кто маленький?','коза','корова','овца','Найди название животного рядом со словом small.'],
       ['The goat is white. The horse is black.','Какого цвета лошадь?','чёрного','белого','рыжего','Сначала говорится о козе. Дослушай вторую фразу.']],
      [['The fox has a black nose.','Что у лисы чёрное?','нос','хвост','ухо','Найди слово после названия цвета.']]
    ],
    2:[
      [['There is a horse.','Кто здесь есть?','лошадь','кошка','собака','Слушай, кого назвали после there is.'],
       ['There is a cat. There are dogs.','Кого здесь несколько?','собак','кошек','тигров','Найди часть, где после there слышно are.']],
      [["There isn't a goat. There is a sheep.",'Кого здесь нет?','козы','овцы','свиньи','Где слышно отрицание после there?'],
       ["There are ducks. There aren't any cats.",'Кто здесь есть?','утки','лягушки','кошки','Отдели фразу со словом any от фразы без отрицания.']],
      [['There are two bears and three ducks.','Сколько медведей?','2','1','3','Нужно число рядом с bears.'],
       ['There is one duck. There are three horses.','Сколько лошадей?','3','2','1','Послушай часть про horses.']]
    ],
    3:[
      [['There are four wolves.','Сколько волков?','4','5','6','Послушай число сразу после there are.'],
       ['One wolf and six bears.','Сколько медведей?','6','1','5','Различи два числа. Нужна часть после and.']],
      [['There are seven wolves in the pack.','Сколько волков в стае?','7','8','9','Число стоит прямо перед wolves.']],
      [['There are ten pups.','Сколько волчат?','10','11','12','Прислушайся к концу числа перед словом pups.']],
      [['I see six wolves and three pups.','Сколько именно волчат?','3','6','9','Слушай число рядом с pups. Складывать не нужно.'],
       ['Two wolves and five pups.','Сколько всего животных?','7','2','5','Запомни оба числа и сложи их.']]
    ],
    4:[
      [['Is there a goat?','Про кого спрашивают?','про козу','про корову','про овцу','В конце вопроса названо одно животное.'],
       ['Are there any tigers?','Что спросили?','Есть тигры?','Есть тигр?','Есть львы?','Проверь и название животного, и форму глагола в начале.']],
      [['Is there a bear? Yes, there is.','Есть ли медведь?','да','нет','не сказано','Послушай, как начинается ответ на вопрос.'],
       ["Are there any ducks? No, there aren't.",'Что ответили про уток?','их нет','они есть','не ответили','Отдели вопрос от ответа. Есть ли в ответе отрицание?']],
      [['How many monkeys are there?','Кого просят посчитать?','обезьян','слонов','зебр','Послушай название сразу после how many.'],
       ['How many pups are there? There are four.','Сколько волчат насчитали?','4','3','5','Число названо в ответе, а не в вопросе.']]
    ],
    // The week has one original listen card per lesson, always fourth.
    6:[
      [['Today is Tuesday.','Какой сегодня день?','вторник','понедельник','четверг','Найди название после today is.']],
      [['We play on Wednesday.','Когда мы играем?','в среду','в четверг','во вторник','Слушай начало дня недели после on.']],
      [['Today is Saturday. Tomorrow is Sunday.','Какой день будет завтра?','воскресенье','суббота','пятница','Различи today и tomorrow. Нужен день после tomorrow.']]
    ],
    7:[
      [['I ski on Saturdays. I skate on Sundays.','Когда я катаюсь на коньках?','в воскресенье','в субботу','в пятницу','Различи ski и skate. Нужен день рядом со skate.']],
      [['I ride my bike in the park.','Где я катаюсь на велосипеде?','в парке','у школы','во дворе','Место названо в конце фразы.']],
      [['On Sundays I read at home.','Что я делаю по воскресеньям?','читаю','рисую','бегаю','Слушай действие между I и at home.']]
    ],
    8:[
      [['I get up at seven every day.','Во сколько я встаю?','в семь','в восемь','в девять','Послушай число после at.']]
    ],
    9:[
      [['My friend likes art. I like chess.','Что нравится мне?','шахматы','рисование','музыка','Сначала я говорю о друге. Найди фразу, которая начинается с I.']]
    ]
  };
  function card([spoken,prompt,answer,a,b,hint],id,shuffle){
    return [prompt,answer,hint,{kind:2,skill:'listen',taskId:'ear:'+id,spoken,options:shuffle([answer,a,b])}];
  }
  function extras(unit,step){return guided[unit]?.[step]||[]}
  function insert(hand,unit,step,shuffle){
    // Positions refer to the original cards, after their typing/choice roles are set.
    extras(unit,step).forEach((row,i)=>hand.splice(2+3*i,0,card(row,unit+':'+step+':'+i,shuffle)));
    return hand;
  }
  function free(topic,index,shuffle){
    return card(FreeListening[topic][index],'free:'+topic+':'+index,shuffle);
  }
  // Use the existing deck snapshot. A new hand can take one choice slot, never a
  // typing slot. After six listens leave one hand entirely to the original deck.
  function draw(decks,topic,size,shuffle){
    const rows=FreeListening[topic];
    if(size<2||!rows)return null;
    if(!decks.listening||typeof decks.listening!=='object')decks.listening={};
    const turns=decks.listening;
    const turn=Number.isInteger(turns[topic])&&turns[topic]>=0?turns[topic]:0;
    const short=size===2||(topic===0&&size===3);
    if(short){
      // With only one choice slot, alternate listening and the original exercise.
      if(!decks.shortListen||typeof decks.shortListen!=='object')decks.shortListen={};
      const last=decks.shortListen;
      last[topic]=!last[topic];
      if(!last[topic])return null;
    }else if(turn===rows.length){
      turns[topic]=0;
      return null;
    }
    const next=turn%rows.length;
    turns[topic]=next+1;
    return {index:short?1:topic===0?3:2,card:free(topic,next,shuffle)};
  }
  return {extras,insert,free,draw};
})();
