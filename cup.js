'use strict';
// A friendly has its own checkpoint, never a club ledger entry. Derive goals
// from completed tasks so a reload during the shot cannot count it twice.
function cupScore(done, faults) {
  const clean = [0,1,2].filter(i => i < done && !faults.has(i)).length;
  const home = Number(done >= 3 && clean >= 2);
  const away = [3,4].filter(i => i < done && faults.has(i)).length;
  return {clean, home, away};
}

function validCup(state, poolSize) {
  const {ids, done, faults} = state || {};
  return Number.isInteger(done) && done >= 0 && done <= 5 &&
    Array.isArray(ids) && ids.length === 5 && new Set(ids).size === 5 &&
    ids.every(i => Number.isInteger(i) && i >= 0 && i < poolSize) &&
    Array.isArray(faults) && faults.length <= 5 &&
    faults.every(i => Number.isInteger(i) && i >= 0 && i <= done && i < 5);
}

if (typeof module !== 'undefined') module.exports = {cupScore, validCup};
else if(!window.courseRun) (() => {
  const key = 'iceWords.cup.friendly.v1';
  const pool = [...topics[2].items, ...topics[3].items].filter(card => !card[1].includes(' '));
  const labels = ['Пас № 1','Пас № 2','Бросок','Сейв № 1','Сейв № 2'];
  const help = $('help'), helpText = help.textContent, helpLabel = help.getAttribute('aria-label');
  const enter = document.createElement('button');
  enter.id = 'cupEnter';
  enter.textContent = 'Чемпионат';
  $('modes').append(enter);
  enter.onclick = () => openMatch(false);
  $('cupReplay').onclick = () => openMatch(true);
  $('cupExit').onclick = () => {
    cup = null;
    document.querySelector('main').classList.remove('inCup');
    $('cupBar').hidden = true;
    help.textContent = helpText;
    help.setAttribute('aria-label', helpLabel);
    start(club.mode);
  };

  let ids;
  function save(done) {
    try {
      localStorage.setItem(key, JSON.stringify({ids, done, faults:[...misses]}));
      $('cupSave').textContent = '';
    } catch { $('cupSave').textContent = 'Матч не сохранён'; }
  }
  function scoreboard(done) {
    const score = cupScore(done, misses);
    $('cupScore').textContent = `${score.home}:${score.away}`;
    return score;
  }
  function openMatch(fresh) {
    let saved;
    if (!fresh) try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
    if (!validCup(saved, pool.length)) {
      saved = {done:0, faults:[], ids:shuffle(pool.map((_,i) => i)).slice(0,5)};
    }
    cup = {save, prompt, advance:completeTask};
    resetArena(saved.done < 3 ? 0 : 5, false);
    document.querySelector('main').classList.add('inCup');
    $('cupBar').hidden = false;
    $('cupReplay').hidden = true;
    help.textContent = 'Подсказка';
    help.setAttribute('aria-label','Подсказка — задание не будет чистым');
    $('keys').hidden=false;help.disabled = false;
    $('banner').textContent = '';
    $('title').textContent = 'Товарищеский матч';
    ids = saved.ids;
    queue = ids.map(i => pool[i]);
    misses = new Set(saved.faults);
    current = saved.done;
    rivalKit = Collection.items.kits[5];
    scoreboard(current);
    if (current === 5) { prepareIce(4); finishMatch(); return; }
    prepareIce(current);
    ask();
  }
  function prepareIce(index) {
    actors = {};
    $('figures').replaceChildren();
    mode = index < 3 ? 0 : 5;
    step = mode === 0 ? index : index - 3;
    total = mode === 0 ? 3 : 2;
    rush = mode === 0 ? makeRush(2,3) : null;
    order = [0,2];
    $('disk').style.transition = 'none';
    draw(true);
    $('disk').getBoundingClientRect();
    $('disk').style.transition = '';
  }
  function prompt() {
    const attack = current < 3;
    $('status').textContent = labels[current];
    $('count').textContent = '1 период · без наград';
    $('railLabel').textContent = attack ? 'Атака' : 'Защита';
    $('feedback').textContent = misses.has(current) ? 'Не считается чистым. Закончи слово!' :
      attack ? `Чистых ответов: ${cupScore(current, misses).clean} из 3. Для гола нужно 2.` :
      'Без ошибок и подсказок — сейв!';
    $('explain').textContent = 'Два паса и бросок: для гола нужны два ответа без ошибок и подсказок. Затем два сейва: ошибка или подсказка — гол волков. Закончи каждое слово. Время не ограничено.';
  }
  function completeTask() {
    const done = current + 1;
    save(done);
    const blocked = done === 3 && !cupScore(done, misses).home;
    const conceded = mode === 5 && misses.has(current);
    // The trail reflects accuracy, never typing speed.
    launchPuck(misses.has(current) ? .5 : .94, {blocked, conceded});
    $('feedback').textContent = misses.has(current) ? 'Слово собрано!' : 'Чистый ответ!';
    const impact = flight + (mode === 5 ? 95 : 155);
    rinkMove(impact, () => {
      if (done === 3 && !blocked) visuals.goal();
      if (mode === 5 && !conceded) visuals.save();
      scoreboard(done);
      $('banner').textContent = done < 3 ? 'ПАС!' : done === 3 ? (blocked ? 'ОТБИТО!' : 'ГОЛ!') :
        conceded ? 'ГОЛ ВОЛКОВ!' : 'СЕЙВ!';
    });
    const wait = done < 3 ? 290 : done === 3 ? 1450 : flight + 320;
    rinkMove(impact + wait, () => {
      $('banner').textContent = '';
      current = done;
      if (done === 5) { finishMatch(); return; }
      if (done === 3) prepareIce(done);
      ask();
    });
  }
  function finishMatch() {
    busy = true;
    $('keys').hidden=true;help.disabled=true;
    Activities.clear();
    $('print').style.visibility = 'hidden';
    $('challenge').hidden = true;
    $('cupReplay').hidden = false;
    const {home, away, clean} = scoreboard(5);
    $('status').textContent = 'Матч окончен';
    $('count').textContent = '';
    $('progress').replaceChildren();
    $('layer').replaceChildren();
    $('action').textContent = home > away ? 'Победа!' : home === away ? 'Ничья' : 'Поражение';
    $('number').textContent = `${home}:${away}`;
    $('railLabel').textContent = '';
    $('explain').textContent = `Атака: ${clean} из 3 без ошибок и подсказок. Сейвы: ${2-away} из 2. Товарищеский матч без наград.`;
  }
})();
