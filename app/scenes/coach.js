// Static markup only. The coach controller binds events after the view is mounted.
document.getElementById('coach').innerHTML=`
  <div class="coach-now" id="coachFront"><div class="clip"></div><h2 id="coachTitle"></h2>
  <div id="coachCup" hidden>
    <svg viewBox="0 0 144 92" width="136" height="86" role="img" aria-label="Учебный кубок за раздел">
      <defs><linearGradient id="juniorGold"><stop stop-color="#b96a1a"/><stop offset=".33" stop-color="#fff2ac"/><stop offset=".6" stop-color="#ffcf56"/><stop offset="1" stop-color="#c97716"/></linearGradient></defs>
      <path d="M47 18H25Q26 45 54 46M97 18h22Q118 45 90 46" fill="none" stroke="#f2b445" stroke-width="6"/>
      <path d="M42 10H102Q100 52 78 56V66L90 72H54L66 66V56Q44 52 42 10" fill="url(#juniorGold)" stroke="#ffe693" stroke-width="2"/>
      <path d="M72 18l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#903a20"/>
      <rect x="47" y="72" width="50" height="13" rx="3" fill="#412e2a" stroke="#ffcb61"/><path d="M57 78h30" stroke="#ffeab1" stroke-width="4"/>
    </svg>
  </div>
  <div id="coachTrack" role="img"></div><p id="coachNote"></p>
  <button id="coachGo" autofocus></button><button id="coachRepeat" hidden>Повторить задания кубка</button><div class="coach-exits"><button id="coachFree">Свободная игра</button><button id="coachLeague" hidden><svg width="25" height="25" viewBox="0 0 32 32" aria-hidden="true"><path fill="none" stroke="#ffd278" stroke-width="3" d="M9 7H3q0 10 9 10M23 7h6q0 10-9 10M16 18v8m-7 2h14"/><path fill="#ffcc6d" d="M7 3h18c-1 24-17 24-18 0Z"/></svg>Чемпионат</button></div>
  <div class="coach-tools">
    <button id="coachTips" aria-controls="coachGuide" aria-expanded="false" hidden>
      <svg viewBox="0 0 40 32" aria-hidden="true"><path d="M3 5Q13 2 20 7Q27 2 37 5V27Q27 24 20 29Q13 24 3 27ZM20 7V28" fill="#fff5d6" stroke="#ecbd6f" stroke-width="2"/><path d="M7 11l9 2m-9 4 9 2m8-6 9-2m-9 8 9-2" stroke="#296278" stroke-width="2"/></svg>
      <span id="coachTipsLabel">Слова</span></button>
    <button id="coachPlan" aria-controls="coachSchedule" aria-expanded="false" hidden>
      <svg viewBox="0 0 40 32" aria-hidden="true"><rect x="5" y="4" width="30" height="26" rx="4" fill="#fffae6"/><path d="M5 9H35" stroke="#f47862" stroke-width="7"/><path d="M12 2V7M28 2V7" stroke="#94c8d9" stroke-width="3" stroke-linecap="round"/><path d="M13 20l5 4 9-9" fill="none" stroke="#126b62" stroke-width="3"/></svg>
      Календарь</button>
  </div></div>
  <aside id="coachGuide" hidden><button id="coachTipsBack" class="coach-return">← Назад</button><p id="coachWords"></p><p id="coachDetails"></p></aside>
  <aside id="coachSchedule" aria-label="Учебный календарь" hidden>
    <button id="coachPlanBack" class="coach-return">← Назад</button>
    <div id="coachTotals"></div>
    <div id="coachList"></div>
    <div class="schedule-hint">Нажми на матч, чтобы увидеть тренировки</div>
  </aside>
`;
