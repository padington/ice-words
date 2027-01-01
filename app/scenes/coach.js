// Static markup only. The coach controller binds events after the view is mounted.
document.getElementById('coach').innerHTML=`
  <div class="coach-now" id="coachFront"><div class="clip"></div><button id="coachSquare" hidden>← На площадь</button><h2 id="coachTitle"></h2>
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
  <button id="coachGo" autofocus></button><button id="coachRepeat" hidden>Повторить задания кубка</button>
  <div class="coach-tools">
    <button id="coachPlan" aria-controls="coachSchedule" aria-expanded="false" hidden>
      <svg viewBox="0 0 40 32" aria-hidden="true"><rect x="5" y="4" width="30" height="26" rx="4" fill="#fffae6"/><path d="M5 9H35" stroke="#f47862" stroke-width="7"/><path d="M12 2V7M28 2V7" stroke="#94c8d9" stroke-width="3" stroke-linecap="round"/><path d="M13 20l5 4 9-9" fill="none" stroke="#126b62" stroke-width="3"/></svg>
      <span>Учебная программа</span></button>
  </div></div>
  <aside id="coachSchedule" aria-label="Учебная программа" hidden>
    <button id="coachPlanBack" class="coach-return">← Назад</button>
    <div id="coachTotals"></div>
    <div id="coachList"></div>
    <div class="schedule-hint">Нажми на матч, чтобы увидеть тренировки</div>
  </aside>
`;
