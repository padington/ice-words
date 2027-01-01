window.IceLessons=(()=>{
const formats=['Напечатай слово по-английски','Выбери слово','Выбери ответ','Послушай и выбери','Собери целое предложение','Нажми на игрока ↑'];

const table=`<path d="M7 50h104v8H7zM15 58h8v22h-8zM95 58h8v22h-8z" fill="#e69958"/>`;
const drawing=body=>`<svg class="drawing" viewBox="0 0 120 82" aria-hidden="true">${body}</svg>`;
const onTable=item=>drawing(table+`<text x="60" y="44" font-size="40" text-anchor="middle">${item}</text>`);
const bag=drawing(`<path fill="#ffa343" d="M32 32V20Q32 0 60 0T88 20v12h-8V20Q80 8 60 8T40 20v12Z"/><text x="36" y="49" font-size="42">📘</text><path fill="#ffc254" d="M14 33h92l-5 46H19Z"/>`);
const puck=drawing('<rect x="2" y="2" width="116" height="78" rx="12" fill="#daf4ff"/><ellipse cx="62" cy="59" rx="42" ry="10" fill="#b0d9ec"/><path fill="#101a25" d="M23 32v15a37 14 0 0 0 74 0V32Z"/><ellipse cx="60" cy="32" rx="37" ry="14" fill="#344252"/>');
const shirt=color=>`<path fill="${color}" stroke="white" stroke-width="2" d="M12 4l8 4 8-4 10 9-6 8-4-3v18H12V18l-4 3-6-8Z"/>`;
const team=drawing(['#2473dc','#ed3a43','#2473dc'].map((c,i)=>`<g transform="translate(${i*40} 19)">${shirt(c)}</g>`).join(''));
function helmets(color,num){return drawing(Array.from({length:num},(_,i)=>`<g transform="translate(${num===1?30:60*i} 13)"><path fill="${color}" stroke="white" stroke-width="2" d="M5 44V26Q5 4 29 4T54 30H36v17H17v-8Z"/><path stroke="#142544" stroke-width="3" fill="none" d="M38 32h16v16H34m12-16v16m-9-9h17"/></g>`).join(''))}
// Prompt, picture, expected response, hint, optional choices, optional audio transcript.
const rounds=[[
 ['Кто на картинке?','🐈','CAT','Начни с буквы C.'],
 ['Two ___','🐈🐈','cats','Кошка одна или их несколько?',['cat','cats']],
 ['How many dogs?','🐕🐈🐕','two','Считай только собак.',['one','two','three']],
 ['','','🐈','One cat — одна кошка.',['🐕','🐈🐈','🐈'],'One cat.'],
 ['Сколько у тебя собак?','🐕🐕','I have two dogs','Начни с I have.',['dogs','two','I','have']],
 ['Pass to Anna!','','Anna','Отдай пас Анне.']
],[
 ['Что на картинке?','🍌','BANANA','Начни с буквы B.'],
 ['The apple ___ green.','🍏','is','Сколько яблок на картинке?',['is','are']],
 ['How many apples?','🍎🍌🍎','two','Не считай банан.',['three','one','two']],
 ['','','🍏','Green — зелёное.',['🍎','🍏','🍌'],'A green apple.'],
 ['Какого цвета твоё яблоко?','🍎','I have a red apple','Начни с I have a.',['red','apple','a','I','have']],
 ['Pass to the player in red!','','Anna','Ищи красную форму.']
],[
 ['Что на картинке?','📘','BOOK','В середине две одинаковые гласные.'],
 ['The books ___ in the bag.','','are','Речь об одной книге или о нескольких?',['are','is']],
 ['Where is the book?',bag,'In the bag.','Книга внутри сумки или сверху?',['On the table.','In the bag.']],
 ['','',onTable('📘'),'On the table — на столе.',[onTable('📘'),bag],'The book is on the table.'],
 ['Где яблоко? Ответь полным предложением.',onTable('🍎'),'The apple is on the table','Сначала назови яблоко, потом укажи место.',['on','the','apple','table','the','is']],
 ['Pass to Max!','','Max','Отдай пас Максу.']
],[
 ['Что на картинке?',puck,'PUCK','Начни с буквы P.'],
 ['Anna and Max are on the ice. ___ are ready.','','They','Замени два имени одним словом.',['She','They','He']],
 ['How many players?',team,'three','Считай по одной форме на игрока.',['two','three','one']],
 ['','',helmets('#2473dc',2),'Two blue helmets — два синих шлема.',[helmets('#ed3a43',2),helmets('#2473dc',1),helmets('#2473dc',2)],'Two blue helmets.'],
 ['Во что играет Анна?','🏒','Anna plays hockey','Начни с Anna plays.',['hockey','plays','Anna']],
 ['Pass to the player in blue!','','Max','Ищи синюю форму.']
],[
 ['Кто на картинке?','🐕','DOG','Начни с буквы D.'],
 ['The puck is in the net. ___ is in the net.','','It','Речь об одном предмете.',['He','It','They']],
 ['Where is the cat?',onTable('🐈'),'On the table.','Кошка на столе или в сумке?',['In the bag.','On the table.']],
 ['','','🍎🍎','Two red apples — два красных яблока.',['🍎🍎','🍏🍏','🍎'],'Two red apples.'],
 ['Сколько у тебя кошек?','🐈🐈','I have two cats','Начни с I have.',['cats','have','I','two']],
 ['Pass to the player in red!','','Anna','Ищи красную форму.']
]];
return {formats,rounds};
})();
