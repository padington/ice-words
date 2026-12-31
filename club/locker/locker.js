// Static markup only. The locker controller binds events after the view is mounted.
document.getElementById('locker').innerHTML=`
    <div class="roomScene">
      <div id="roomSquad" role="group" aria-label="Выберите игрока"></div>
      <div class="roomMirror">
        <div id="roomStage">
        <svg viewBox="0 0 340 212" role="img" aria-label="Игрок в раздевалке">
          <defs>
            <linearGradient id="lr-wood" x2="1" y2=".1">
              <stop stop-color="#49271e"/><stop offset=".15" stop-color="#93512f"/><stop offset=".58" stop-color="#b9713c"/><stop offset="1" stop-color="#543022"/>
            </linearGradient>
            <pattern id="lr-grain" width="14" height="88" patternUnits="userSpaceOnUse">
              <path d="M1 0V88M5 0Q2 18 6 46T5 88M11 0Q8 42 11 88" stroke="#291620" stroke-opacity=".22" fill="none" stroke-width=".75"/>
              <path d="M2 0V88M8 0Q5 16 8 40T8 88" stroke="#ffdb8e" stroke-opacity=".2" fill="none" stroke-width=".6"/>
            </pattern>
            <linearGradient id="lr-leather" x2="0" y2="1">
              <stop stop-color="#58708b"/><stop offset=".19" stop-color="#293e58"/><stop offset=".72" stop-color="#19273b"/><stop offset=".78" stop-color="#0b1527"/><stop offset="1" stop-color="#030d18"/>
            </linearGradient>
            <linearGradient id="lr-knit">
              <stop stop-color="#68162a"/><stop offset=".24" stop-color="#c5213d"/><stop offset=".46" stop-color="#fa424d"/><stop offset=".74" stop-color="#cf203b"/><stop offset="1" stop-color="#73172a"/>
            </linearGradient>
            <radialGradient id="lr-spot" cx=".5" cy="0" r=".97">
              <stop stop-color="#ffeaad"/><stop offset=".38" stop-color="#c17c46"/><stop offset=".79" stop-color="#60321e"/><stop offset="1" stop-color="#291820"/>
            </radialGradient>
            <linearGradient id="lr-tunnel" x2="0" y2="1">
              <stop stop-color="#18304c"/><stop offset=".7" stop-color="#46779b"/><stop offset="1" stop-color="#a1d9e8"/>
            </linearGradient>
            <pattern id="lr-vent" width="4" height="3" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="1.5" r=".85" fill="#060f1c"/>
            </pattern>
            <g id="lr-bay">
              <rect width="102" height="166" fill="url(#lr-wood)"/>
              <path d="M5 0H97V126H5Z" fill="#2d181d"/>
              <path d="M10 23H92V124H10Z" fill="url(#lr-spot)"/>
              <rect width="102" height="166" fill="url(#lr-grain)"/>
              <path d="M6 0V166M96 0V166" stroke="#edb16c" stroke-width="1.1"/>
              <path d="M11 23H91L83 29H18Z" fill="#341a1c"/>
              <rect x="14" y="3" width="74" height="15" rx="2" fill="#17263a" stroke="#b9804d"/>
              <path d="M18 10H34M68 10H84" stroke="#db3546" stroke-width="3"/>
              <path d="M18 13H32M70 13H84" stroke="#faf5d8"/>
              <path d="M6 20H96" stroke="#b87541" stroke-width="3"/>
              <path d="M26 26H76" stroke="#ffbd62" stroke-width="5" opacity=".5"/>
              <path d="M27 26H75" stroke="#fff4cb" stroke-width="2.4"/>
              <path d="M27 28H75L92 88H10Z" fill="#ffdd8c" opacity=".12"/>
              <path d="M12 34H90" stroke="#4d2f29" stroke-width="3"/><path d="M12 33H90" stroke="#fff5cf"/>
              <path d="M47 35a4 4 0 1 1 5 4v3L29 53H74L52 42" fill="none" stroke="#402632" stroke-width="2.4"/>
              <path d="M40 44L24 49L16 87L30 91L34 76L32 111Q51 116 71 111L69 74L74 91L87 87L79 49L62 44Z" fill="#231324" opacity=".5" transform="translate(2 4)"/>
              <path d="M40 44L24 49L16 87L30 91L34 76L32 111Q51 116 71 111L69 74L74 91L87 87L79 49L62 44Z" fill="url(#lr-knit)" stroke="#55182a" stroke-width="1.4"/>
              <path d="M24 50L41 44Q51 51 62 44L79 50L73 58L62 53H41L30 58Z" fill="#142c50"/>
              <path d="M39 44Q51 53 63 44M24 51L34 57M69 57L79 51" fill="none" stroke="#fff1dd" stroke-width="2"/>
              <path d="M19 74L32 78M72 78L84 74M33 99Q51 103 70 99" fill="none" stroke="#fff6dd" stroke-width="10"/>
              <path d="M19 74L32 78M72 78L84 74M33 99Q51 103 70 99" fill="none" stroke="#173051" stroke-width="5"/>
              <path d="M28 54L31 77L34 70L38 109L42 89L40 63ZM74 54L72 76L68 70L64 109L61 86L63 64Z" fill="#510f27" opacity=".34"/>
              <path d="M35 108Q50 111 68 108M36 59L46 57H58L67 59" fill="none" stroke="#ffbd94" stroke-dasharray="1.2 1.5" stroke-width=".7"/>
              <path d="M6 123H96L102 135V166H0V135Z" fill="#613724"/>
              <rect x="4" y="141" width="94" height="21" rx="2" fill="#283446" stroke="#281819"/>
              <rect x="7" y="143" width="88" height="17" fill="url(#lr-vent)"/>
              <rect x="40" y="142" width="22" height="4" rx="2" fill="#0a1729" stroke="#8e9c9b" stroke-width=".7"/>
              <path d="M4 121Q5 119 9 119H94Q97 119 98 122L102 132V137H0V132Z" fill="url(#lr-leather)" stroke="#0b1726"/>
              <path d="M4 131H98M7 122H95" stroke="#a5b1bd" stroke-width=".7" stroke-dasharray="2 1.5"/>
              <path d="M0 139H102M0 164H102" stroke="#e39750" stroke-width="1.4"/>
            </g>
          </defs>
          <path fill="#131e30" d="M0 0H340V212H0Z"/>
          <path fill="url(#lr-tunnel)" d="M92 0H248V165H92Z"/>
          <path fill="#0c1d33" d="M99 0H241L218 41H122ZM99 0L122 41V148L99 166ZM241 0L218 41V148L241 166Z"/>
          <path stroke="#739dbb" stroke-width="4" d="M107 23V156M233 23V156M119 39V149M221 39V149"/>
          <path stroke="#b3f8ff" stroke-width="2" d="M110 26V148M230 26V148M120 35H220"/>
          <path fill="#b52840" d="M102 86L124 92V98L102 96ZM238 86L216 92V98L238 96Z"/>
          <path d="M101 0H239V23H101Z" fill="#172945" stroke="#ae7745" stroke-width="2"/>
          <text x="170" y="16" fill="#fff4dc" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="12" letter-spacing="1.3">ЛОКОМОТИВ</text>
          <path d="M115 24H225" stroke="#f54554" stroke-width="2"/>
          <path fill="#243a53" d="M0 166H99L122 148H218L241 166H340V212H0Z"/>
          <path d="M99 166L34 212M241 166L306 212M0 189H340" stroke="#111e30" stroke-width="1.4"/>
          <use href="#lr-bay"/><use href="#lr-bay" x="238"/>
          <g font-family="Arial,sans-serif" text-anchor="middle" font-weight="900" fill="#fff6e0">
            <g font-size="11"><text x="51" y="14">12</text><text x="289" y="14">04</text></g>
            <g font-size="25" stroke="#112543" stroke-width="2.5" paint-order="stroke"><text x="51" y="85">12</text><text x="289" y="85">04</text></g>
          </g>
          <ellipse cx="170" cy="182" rx="107" ry="26" fill="#0f2138" stroke="#101c2a" stroke-width="3"/>
          <ellipse cx="170" cy="181" rx="104" ry="24" fill="#315472" stroke="#d03948" stroke-width="3"/>
          <ellipse cx="170" cy="181" rx="97" ry="20" fill="none" stroke="#e5ede9" stroke-width="1.3"/>
          <path d="M111 181H224" stroke="#6892a7" stroke-width="2"/>
          <g id="roomPlayer" transform="translate(160 166) scale(1.65)"></g>
          <use id="lockerPuck" href="#matchPuck" x="241" y="186"/>
        </svg>
          <svg id="visorMirror" role="img" viewBox="-26 -29 52 52" stroke="#112039" stroke-width="2" stroke-linejoin="round" hidden></svg>
          <button id="practiceHook" aria-label="Примерить тренировочную форму"><span>Форма</span></button>
          <button data-part="helmets" aria-label="Выбрать шлем"></button>
          <button data-part="gloves" aria-label="Выбрать перчатки"></button>
          <button data-part="skates" aria-label="Выбрать коньки"></button>
          <button data-part="sticks" aria-label="Выбрать клюшку"></button>
          <button data-part="pucks" aria-label="Выбрать шайбу для всей команды"></button>
        </div>
        <div id="roomKit"></div>
      </div>
      <div id="roomBench" role="group" aria-label="Секции раздевалки"></div>
    </div>
    <div class="roomInventory">
    <h3 id="roomSection"></h3>
    <svg id="roomBag" aria-hidden="true" viewBox="0 0 230 150" stroke-linejoin="round">
      <ellipse cx="115" cy="135" rx="103" ry="11" fill="#08182b"/>
      <path d="M82 58Q96 -27 148 56" fill="none" stroke="#e3b782" stroke-width="9"/>
      <path d="M12 108L26 66L60 43H179L215 65L222 118L192 134H38L10 123Z" fill="#174b79" stroke="#06182f" stroke-width="5"/>
      <path d="M28 65L60 43H179L212 65L172 77H55Z" fill="#08182b" stroke="#7ecbff" stroke-width="3"/>
      <path d="M18 90L56 102H174L217 88" fill="none" stroke="#f75950" stroke-width="15"/>
      <path d="M55 76V134M175 76V134" stroke="#11233d" stroke-width="16"/>
      <path d="M80 74Q116 166 150 74" fill="none" stroke="#f6cc97" stroke-width="8"/>
      <path d="M116 6V18M74 19L85 29M155 19L144 29" stroke="#ffdb82" stroke-width="5" stroke-linecap="round"/>
    </svg>
    <p id="roomStatus" role="status"></p>
    <div id="roomGear"></div>
    <div id="roomSamples" hidden></div>
    <div class="roomActions"><button id="roomBack">← Назад</button><button id="roomShop">В магазин →</button></div>
    </div>
  `;
