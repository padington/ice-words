(() => {
  'use strict';

  function create(saved) {
    const stats = { total: 0, answers: 0, spaces: 0, letters: 0, clean: 0, independent: 0,
      activeMs: 0, base: 0, difficulty: 0, accuracy: 0, hinted: 0, hintCost: 0, speed: 0 };
    if(saved){
      Object.assign(stats,saved.stats);
      // Previously completed answers keep their original score on upgrade.
      if('autonomy' in stats){stats.base+=stats.autonomy;delete stats.autonomy;}
    }
    let round=saved?.round?{...saved.round,previous:performance.now()}:null, last = { power: 0, points: 0 };

    function begin(answer, interactive=false) {
      const words = String(answer).trim().split(/\s+/);
      round = { interactive, letters: Array.from(words.join('')).length, spaces: words.length - 1,
        mistakes: 0, helped: false, ms: 0, previous: performance.now() };
    }

    function key(correct) {
      if (!round) return;
      const now = performance.now();
      // Count thinking time, but not a long break away from the keyboard.
      const elapsed=Math.max(0,now-round.previous);
      round.motionMs=(round.motionMs??round.ms)+elapsed;
      round.ms += Math.min(4000,elapsed);
      round.previous = now;
      if (!correct) round.mistakes++;
      else if (round.interactive) round.actions=(round.actions||0)+1;
    }

    function finish() {
      if (!round) return { ...last };
      const { letters, spaces, mistakes, helped, ms, interactive } = round;
      const actions=round.actions||1, motionMs=round.motionMs??ms;
      round = null;
      // Only required characters earn credit. Two neutral keystrokes smooth
      // reaction-time noise on short answers, especially single letters.
      const size = Math.max(1, letters + spaces);
      const pace = (ms + 2400) / (size + 2);
      const quick = interactive ? 0.6 : Math.max(0, Math.min(1, (2200 - pace) / 1600));
      const precision = size / (size + mistakes * 2);
      const bonus = {
        base: 15,
        difficulty: 2 * Math.max(0, letters - 1) + 5 * spaces,
        accuracy: mistakes ? 0 : 5,
        speed: interactive ? 0 : Math.round(5 * quick * precision)
      };
      let points = 0;
      for (const [name, value] of Object.entries(bonus)) {
        stats[name] += value;
        points += value;
      }
      if(helped){
        const cost=Math.floor(points/2);
        stats.hinted++;
        stats.hintCost+=cost;
        points-=cost;
      }
      stats.answers++;
      stats.letters += letters;
      stats.spaces += spaces;
      stats.clean += Number(!mistakes);
      stats.independent += Number(!helped);
      if(interactive){
        stats.untimed=(stats.untimed||0)+1;
        stats.untimedLetters=(stats.untimedLetters||0)+letters;
        stats.untimedHints=(stats.untimedHints||0)+Number(helped);
      }else stats.activeMs += ms;
      stats.total += points;
      // Motion only: measure choices per tap and typing per required character.
      // A fast correct response may earn a streak, never extra points.
      const fastMs=interactive ? 1100+800*(actions-1) : 450+300*size;
      const tempo=Math.max(0, Math.min(1,(2.5-motionMs/fastMs)/1.5));
      last = {power: .12+.88*tempo, points};
      return { ...last };
    }

    return { begin, key,
      excludeBreak(start,end) {
        // A new prompt may have appeared while the club was open.
        if(round) round.previous+=end-Math.max(start,round.previous);
      },
      snapshot(){return {stats:{...stats},round:round?{...round,previous:0}:null}}, hint() { if (round) round.helped = true; }, finish,
      summary() {
        // The round clock runs only between prompts and their final keystrokes.
        const timed = stats.answers-(stats.untimed||0);
        const limit = 3 * timed + 2 * (stats.letters-(stats.untimedLetters||0));
        const seconds = Math.ceil(stats.activeMs / 1000);
        const timeBonus = seconds <= limit ? 2 * timed - stats.hinted + (stats.untimedHints||0) : 0;
        return { ...stats, limit, seconds, timeBonus, total:stats.total + timeBonus };
      } };
  }

  function breakdown(stats){
    return [
      [`Ответы: ${stats.answers}`,stats.base],
      [`Длина: ${stats.letters-stats.answers} × 2 · пробелы: ${stats.spaces} × 5`,stats.difficulty],
      [`Без ошибок: ${stats.clean} × 5`,stats.accuracy],
      ['За быстрый набор',stats.speed],
      ...(stats.hinted ? [[`С подсказкой: ${stats.hinted} · половина очков`,-stats.hintCost]] : []),
      [`Набор до ${stats.limit} с`+(stats.hinted?' · с подсказкой +1 вместо +2':' · по 2 за ответ'),stats.timeBonus]
    ];
  }

  function render(container, stats) {
    if (!document.getElementById('iw-score-style')) {
      const style = document.createElement('style');
      style.id = 'iw-score-style';
      style.textContent = `
        .iw-score {display:grid;gap:3px;margin:6px auto;max-width:390px;text-align:left;font:14px/1.25 system-ui;font-variant-numeric:tabular-nums;color:#dcecff}
        .iw-score > span {display:flex;align-items:baseline;justify-content:space-between;gap:6px;color:inherit;font:inherit}
        .iw-score > span > b {color:#99f4de;white-space:nowrap}
        .iw-score > span:last-child {border-top:1px solid #486681;padding-top:4px;font-size:18px;font-weight:800}
        .iw-score > span:last-child > b {color:#ffda87}`;
      document.head.append(style);
    }
    const box = document.createElement('span');
    box.className = 'iw-score';
    const row = label => {
      const line = document.createElement('span');
      const number = document.createElement('b');
      line.append(label, number);
      box.append(line);
      return number;
    };
    const rows = breakdown(stats).map(([label,value])=>[row(label),value]);
    const seconds = stats.seconds;
    row('Активное время').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    const total = row('Всего очков');
    container.replaceChildren(box);
    const start = performance.now();
    function draw(progress) {
      let sum = 0;
      rows.forEach(([node, value], index) => {
        const fraction = Math.min(1, Math.max(0, progress * rows.length - index));
        const amount = Math.round(fraction * value);
        node.textContent = (amount<0?'':'+') + amount;
        sum += amount;
      });
      total.textContent = String(sum);
      if (progress < 1) requestAnimationFrame(now => {
        if (box.parentNode === container) draw((now - start) / 2100);
      });
    }
    draw(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 1 : 0);
  }

  window.Scoring = { create, render, breakdown };
})();
