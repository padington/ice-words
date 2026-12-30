// A printed clue illustrates the idea, not the spelling. Prefer the noun in phrases.
const pictures = Object.fromEntries(`
cat 🐈 dog 🐕 fish 🐟 bird 🐦 duck 🦆 lion 🦁 frog 🐸 bear 🐻 horse 🐎 rabbit 🐇 monkey 🐒 elephant 🐘
dad 👨 mom 👩 son 👦 baby 👶 boy 👦 girl 👧 friend 🧑‍🤝‍🧑 sister 👧 brother 👦 family 👨‍👩‍👧 uncle 👨 aunt 👩
egg 🥚 milk 🥛 tea 🍵 soup 🍲 rice 🍚 water 💧 bread 🍞 juice 🧃 apple 🍎 banana 🍌 cheese 🧀 carrot 🥕 pizza 🍕
pen 🖊️ book 📖 desk 🪑 map 🗺️ bag 🎒 eraser ✏️ pencil ✏️ ruler 📏 school 🏫 teacher 🧑‍🏫 lesson 📚 notebook 📓
bed 🛏️ lamp 💡 door 🚪 key 🔑 room 🛋️ chair 🪑 table 🍽️ house 🏠 window 🪟 kitchen 🍳 bedroom 🛏️ bathroom 🛁
sun ☀️ sky 🌤️ sea 🌊 moon 🌙 star ⭐ rain 🌧️ snow ❄️ wind 🌬️ tree 🌳 cloud ☁️ river 🏞️ flower 🌷 cold 🥶
bus 🚌 car 🚗 taxi 🚕 park 🌳 bike 🚲 train 🚆 boat ⛵ street 🛣️ bridge 🌉 city 🏙️ plane ✈️ station 🚉
run 🏃 eat 🍽️ sit 🪑 read 📖 sing 🎤 swim 🏊 drink 🥤 sleep 💤 draw 🎨 write ✍️ dance 💃 listen 🎧
eye 👁️ ear 👂 leg 🦵 arm 💪 hand ✋ nose 👃 head 👤 foot 🦶 mouth 👄 finger ☝️ knee 🦵 shoulder 🤷
red 🔴 blue 🔵 white ⚪ black ⚫ green 🟢 yellow 🟡 one 1 two 2 three 3 four 4 five 5 six 6
puck ⚫ stick 🏒 helmet 🪖 mask 🥅 skates ⛸️ gloves 🧤 jersey 👕 laces 👟 hockey 🏒 ice 🧊 net 🥅
play 🏒 skate ⛸️ stop 🛑 pass ➡️ shoot 🎯 catch 🧤 jump 🦘 turn ↪️ goal 🥅 shot 🎯 game 🏒 win 🏆
ready 👍 goalie 🥅 coach 📋 player 🏒 team 👥 captain ©️ left ⬅️ right ➡️ me 🙋
i 🙋 you 🫵 he 👦 she 👧 we 👥 they 👥 it ⚫
`.trim().replace(/(\S+) (\S+)/g,'$1:$2').split(/\s+/).map(pair=>pair.split(':')));
function drawPicture([question,answer]) {
  const words=answer.toLowerCase().split(' ');
  const noun=words.at(-1);
  const icon=pictures[noun] || pictures[noun.replace(/s$/,'')] || pictures[words[0]];
  const pair=words.length>1 && /^(red|blue|white|black|green|yellow|two|three)$/.test(words[0]);
  const clue=({'Окно':'🪟','Шлем':'🪖','Две шайбы':'⚫⚫'})[question] || (pair?pictures[words[0]]:'')+(icon||'');
  const label=document.getElementById('picture');
  const symbol=document.getElementById('symbol');
  const shape=({'⚫':'puck','🪖':'helmet'})[clue] || (noun==='eraser'?'eraser':null);
  if(shape) symbol.setAttribute('href','#'+shape);
  else symbol.removeAttribute('href');
  label.textContent=shape?'':clue;
  const size=pair||clue==='⚫⚫'?50:86;
  label.setAttribute('font-size',size);
  label.setAttribute('y',size*.34);
}
