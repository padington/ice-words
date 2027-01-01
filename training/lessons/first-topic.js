// Explicit public selection. No textbook file, media or later topics in this pack.
// tests/preparation.cjs checks task IDs, responses and options against the local route.
const FirstTopic={
  id:'animals', revision:1, title:'Знакомство и животные', end:8,
  sections:[
    {
      "name": "Давай знакомиться!",
      "objective": "Научись называть своё имя, возраст и говорить, что ты умеешь.",
      "intro": "My name is … — Меня зовут …\nI am … — Мне … лет.\nI can … — Я умею …",
      "base": [
        "welcome-l1-1",
        "welcome-l1-2",
        "welcome-l1-3",
        "welcome-l1-4",
        "welcome-l1-5",
        "season-1-self",
        "season-1-age"
      ],
      "size": 7,
      "phase": "training",
      "remaining": 4
    },
    {
      "name": "Вспомним слова",
      "objective": "Вспомни названия еды, одежды и членов семьи. Посчитай яблоки и составь фразу.",
      "intro": "I can see a cat. — Я вижу кошку.\n🐻  bear — медведь",
      "base": [
        "welcome-l2-1",
        "welcome-l2-2",
        "welcome-l2-3",
        "welcome-l2-4",
        "welcome-l2-5",
        "season-1-order"
      ],
      "size": 7,
      "phase": "training",
      "remaining": 3
    },
    {
      "name": "Кто на картинке?",
      "objective": "Запомни названия шести животных. В конце напечатай одно из слов.",
      "intro": "🐻 bear     🐪 camel     🐊 crocodile\n🦘 kangaroo     🐼 panda     🐺 wolf",
      "base": [
        "bear-face",
        "camel-face",
        "panda-face",
        "wolf-face",
        "croc-face",
        "roo-face",
        "spell-wolf"
      ],
      "size": 7,
      "phase": "training",
      "remaining": 2
    },
    {
      "name": "Страны и животные",
      "objective": "Узнай страны по флагам, напечатай три слова и послушай фразу.",
      "intro": "🇮🇳 India — Индия\n🇦🇺 Australia — Австралия",
      "base": [
        "india-map",
        "aus-map",
        "spell-bear",
        "spell-panda",
        "spell-camel",
        "season-1-gap",
        "season-1-listen"
      ],
      "size": 7,
      "phase": "training",
      "remaining": 1
    }
  ],
  cards:{
    "welcome-l1-1": ["What is your name?","I’m Leo.","Выбери ответ, в котором ребёнок называет своё имя.",{"kind":2,"taskId":"welcome-l1-1","target":"skill.reply","skill":"choose","options":["I’m Leo.","I’m nine.","I can swim."]}],
    "welcome-l1-2": ["I ___ nine.","am","Это рассказ о себе. Какое слово подходит только к I?",{"kind":1,"taskId":"welcome-l1-2","target":"gram.welcome","skill":"gap","options":["am","is","are"]}],
    "welcome-l1-3": ["What can you do?","I can jump.","Найди ответ о том, что ребёнок умеет делать.",{"kind":2,"taskId":"welcome-l1-3","target":"skill.reply","skill":"choose","options":["I can jump.","My name is Eva.","I am nine."]}],
    "welcome-l1-4": ["Сколько лет Элле?","9","Найди число в конце второй фразы.",{"kind":2,"taskId":"welcome-l1-4","target":"skill.listen","skill":"listen","spoken":"My name is Ella. I am nine.","options":["9","8","10"]}],
    "welcome-l1-5": ["Я умею плавать.","I can swim","Сначала скажи, кто это умеет. Действие поставь в конце.",{"kind":4,"taskId":"welcome-l1-5","target":"gram.welcome","skill":"order","options":["I","can","swim"]}],
    "season-1-self": ["Мне девять лет.","I am nine","Найди начало фразы. Обрати внимание на заглавную букву.",{"kind":4,"skill":"order","target":"skill.self","taskId":"season-1-self","options":["I","am","nine"]}],
    "season-1-age": ["My name ___ Sam.","is","О чём говорят? Об одном имени. Какое слово подходит к it?",{"kind":1,"skill":"gap","target":"skill.age","taskId":"season-1-age","options":["is","am","are"]}],
    "welcome-l2-1": ["Что можно съесть?","apple","Ищи название фрукта.",{"kind":2,"taskId":"welcome-l2-1","target":"skill.sort","skill":"choose","options":["apple","shirt","brother"]}],
    "welcome-l2-2": ["Что можно надеть?","dress","Ищи предмет одежды, а не напиток.",{"kind":2,"taskId":"welcome-l2-2","target":"skill.sort","skill":"choose","options":["dress","juice","grandma"]}],
    "welcome-l2-3": ["Кто из семьи?","sister","Нужно слово, которое обозначает человека.",{"kind":2,"taskId":"welcome-l2-3","target":"skill.sort","skill":"choose","options":["sister","bag","flower"]}],
    "welcome-l2-4": ["Какое слово начинается на b?","ball","Сравни только первые буквы.",{"kind":2,"taskId":"welcome-l2-4","target":"skill.sort","skill":"choose","options":["ball","sun","cat"]}],
    "welcome-l2-5": ["🍎🍎🍎 How many apples?","three","Покажи каждое яблоко пальцем и посчитай по порядку.",{"kind":2,"taskId":"welcome-l2-5","target":"skill.sort","skill":"choose","options":["three","two","four"]}],
    "season-1-order": ["Я вижу медведя.","I can see a bear","Сначала скажи «я», затем «могу видеть». Перед названием животного нужно короткое слово.",{"kind":4,"skill":"order","target":"skill.order","taskId":"season-1-order","options":["I","can","see","a","bear"]}],
    "bear-face": ["🐻 Кто это?","bear","Вспомни первый звук названия. В слове 4 буквы.",{"kind":2,"taskId":"bear-face","target":"lex.bear.animal","skill":"choose","options":["wolf","panda","bear"]}],
    "camel-face": ["🐪 Кто это?","camel","Вспомни первый звук названия. В слове 5 букв.",{"kind":2,"taskId":"camel-face","target":"lex.camel.animal","skill":"choose","options":["kangaroo","camel","crocodile"]}],
    "panda-face": ["🐼 Кто это?","panda","Вспомни первый звук названия. В слове 5 букв.",{"kind":2,"taskId":"panda-face","target":"lex.panda.animal","skill":"choose","options":["bear","panda","wolf"]}],
    "wolf-face": ["🐺 Кто это?","wolf","Вспомни первый звук названия. В слове 4 буквы.",{"kind":2,"taskId":"wolf-face","target":"lex.wolf.animal","skill":"choose","options":["camel","wolf","bear"]}],
    "croc-face": ["🐊 Кто это?","crocodile","Вспомни первый звук названия. В слове 9 букв.",{"kind":2,"taskId":"croc-face","target":"lex.crocodile.animal","skill":"choose","options":["crocodile","kangaroo","panda"]}],
    "roo-face": ["🦘 Кто это?","kangaroo","Вспомни первый звук названия. В слове 8 букв.",{"kind":2,"taskId":"roo-face","target":"lex.kangaroo.animal","skill":"choose","options":["kangaroo","camel","bear"]}],
    "spell-wolf": ["🐺 Волк","wolf","Четыре буквы. В конце слышны два согласных звука.",{"kind":0,"taskId":"spell-wolf","target":"lex.wolf.animal","skill":"type"}],
    "india-map": ["🇮🇳 Индия","India","Сравни названия с русским словом «Индия». Вспомни, какой звук идёт после первого гласного.",{"kind":2,"taskId":"india-map","target":"lex.india.country","skill":"choose","options":["India","Australia","China"]}],
    "aus-map": ["🇦🇺 Австралия","Australia","Вспомни, в какой стране живут кенгуру. Начало английского названия похоже на русское.",{"kind":2,"taskId":"aus-map","target":"lex.australia.country","skill":"choose","options":["India","China","Australia"]}],
    "spell-bear": ["🐻 Медведь","bear","Четыре буквы. В середине две гласные подряд.",{"kind":0,"taskId":"spell-bear","target":"lex.bear.animal","skill":"type"}],
    "spell-panda": ["🐼 Панда","panda","Пять букв. Вторая и последняя буквы одинаковые.",{"kind":0,"taskId":"spell-panda","target":"lex.panda.animal","skill":"type"}],
    "spell-camel": ["🐪 Верблюд","camel","Пять букв. Вспомни первый звук слова cat.",{"kind":0,"taskId":"spell-camel","target":"lex.camel.animal","skill":"type"}],
    "season-1-gap": ["The camel ___ big.","is","Один верблюд или несколько? Какое слово подошло бы к it?",{"kind":1,"skill":"gap","target":"skill.gap","taskId":"season-1-gap","options":["is","are","am"]}],
    "season-1-listen": ["Волк и кто ещё?","панда","Обрати внимание на название животного, которое идёт после and — «и».",{"kind":2,"skill":"listen","target":"skill.listen","taskId":"season-1-listen","options":["панда","верблюд","медведь"],"spoken":"I can see a wolf and a panda."}]
  }
};
// Only the first fixture. The four blocks come from the four sets already played.
{
  const blocks=FirstTopic.sections.map(s=>s.base);
  const fixture={start:4,lesson:'u01-4',group:FirstTopic.title,cup:false,size:5};
  for(let period=1;period<=3;period++)FirstTopic.sections.push({...fixture,phase:'period',period,
    ...(period===1?{blocks,eligible:blocks.flat(),prior:[]}:{})});
  FirstTopic.sections.push({...fixture,phase:'retry'});
}
if(typeof module!=='undefined')module.exports=FirstTopic;
