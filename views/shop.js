// Static markup only. The shop controller binds events after the view is mounted.
document.getElementById('shop').innerHTML=`
  <div class="line">
    <div class="shopRoute"><button id="plazaBack" hidden>← К арене</button><button id="shopBack" hidden>← К арене</button></div>
    <h2 id="shopTitle" tabindex="-1">Магазин клуба</h2>
    <div class="shopActions"><b id="shopStars"></b><button id="plazaPause">Пауза</button><form method="dialog"><button>На лёд</button></form></div>
  </div>
  <div role="region" id="locker" hidden aria-label="Раздевалка клуба"></div>
  <div id="plaza"></div>
  <div id="shopCatalog" hidden><div id="equipment" hidden></div></div>
  <div id="shopShelf" hidden><div id="shopGrid" role="group" aria-label="Отделы"></div>
    <button id="arenaLocker" hidden>Раздевалка</button>
    <button id="homeReset" hidden>Сбросить эскиз</button>
    <div class="homeFrame">
      <div id="homeView" role="group" aria-label="Домашняя арена" hidden></div>
      <button id="homeZoom" type="button" aria-haspopup="dialog" aria-label="Рассмотреть крупно"><svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><circle cx="13" cy="13" r="9"/><path d="M20 20L28 28M9 13H17M13 9V17"/></svg></button>
    </div>
    <p id="shopNote"></p><div id="checkout" hidden></div><div id="collection"></div>
    <a href="animations.html#shop" target="_blank" rel="noopener">Все товары в мастерской ↗</a></div>
`;
