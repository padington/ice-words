// Static markup only. The coach controller binds events after the view is mounted.
document.getElementById('coach').innerHTML=`
  <div class="coach-now"><div class="clip"></div><b>ЛОКОМОТИВ · ПЛАН ТРЕНЕРА</b><h2 id="coachTitle"></h2>
  <div id="coachCup" hidden>
    <svg viewBox="0 0 144 92" width="136" height="86" role="img" aria-label="Учебный кубок за раздел">
      <defs><linearGradient id="juniorGold"><stop stop-color="#b96a1a"/><stop offset=".33" stop-color="#fff2ac"/><stop offset=".6" stop-color="#ffcf56"/><stop offset="1" stop-color="#c97716"/></linearGradient></defs>
      <path d="M47 18H25Q26 45 54 46M97 18h22Q118 45 90 46" fill="none" stroke="#f2b445" stroke-width="6"/>
      <path d="M42 10H102Q100 52 78 56V66L90 72H54L66 66V56Q44 52 42 10" fill="url(#juniorGold)" stroke="#ffe693" stroke-width="2"/>
      <path d="M72 18l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#903a20"/>
      <rect x="47" y="72" width="50" height="13" rx="3" fill="#412e2a" stroke="#ffcb61"/><path d="M57 78h30" stroke="#ffeab1" stroke-width="4"/>
    </svg>
  </div>
  <div id="coachTrack"></div><p id="coachNote"></p><p id="coachWords"></p>
  <button id="coachSpeak" class="say-entry" hidden>Скажи вслух · <span id="saySize"></span></button>
  <button id="coachGo" autofocus></button><button id="coachRepeat" hidden>Повторить задания кубка</button><div class="coach-exits"><button id="coachFree">Свободная игра</button><button id="coachLeague" hidden><svg width="25" height="25" viewBox="0 0 32 32" aria-hidden="true"><path fill="none" stroke="#ffd278" stroke-width="3" d="M9 7H3q0 10 9 10M23 7h6q0 10-9 10M16 18v8m-7 2h14"/><path fill="#ffcc6d" d="M7 3h18c-1 24-17 24-18 0Z"/></svg>Чемпионат</button></div></div>
  <aside id="coachSchedule" aria-label="Учебный календарь" hidden>
    <div class="schedule-heading">Матчи и тренировки</div>
    <div id="coachTotals"></div>
    <div id="coachList"></div>
    <div class="schedule-hint">Нажми на матч, чтобы увидеть тренировки</div>
  </aside>
`;

document.getElementById('saySheet').innerHTML=`
  <div class="say-heading">
    <button id="sayBack"></button><h2 id="sayTitle">Скажи вслух</h2>
  </div>
  <div class="say-picker">
    <select id="sayTopic" aria-label="Выбери тему для устной разминки"></select>
    <button id="sayAll" aria-label="Все 6 заданий по этой теме" hidden>Все 6 →</button>
  </div>
  <div class="say-paper">
    <div class="say-track"><span id="sayPosition"></span><div id="saySteps" aria-hidden="true"></div></div>
    <h3 id="sayGoal"></h3>
    <button id="sayPlay" autofocus>
      <span id="sayLine" lang="en-US"></span>
      <span class="say-listen"><span id="sayPlayLabel"></span></span>
    </button>
    <p id="sayCue"></p>
    <button id="sayModel" hidden><span id="sayModelLabel"></span><span id="sayExample" lang="en-US"></span></button>
  </div>
  <p id="sayStatus" role="status"></p>
  <div class="say-nav"><button id="sayPrev">← Назад</button><button id="sayNext"></button></div>
`;
