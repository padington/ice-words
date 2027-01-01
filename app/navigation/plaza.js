// Winter exterior. Shadow DOM keeps rink SVG ids and styles separate.
window.createPlaza=function(host,enter,pause){
'use strict';
const root=host.attachShadow({mode:'open'});
root.innerHTML=`<style>:host{display:block;position:relative;container-type:inline-size;border-radius:14px;overflow:hidden}svg{display:block;width:100%}button{font:700 16px system-ui;position:absolute;transform:translate(-50%,-87%);width:24%;height:23%;min-height:44px;background:none;border:none;display:flex;justify-content:center;align-items:end;padding:0;cursor:pointer;touch-action:manipulation}button:first-of-type{width:39%;height:32%}span{white-space:nowrap;border-radius:99px;font-size:clamp(10px,1.7cqw,23px);padding:.38em .85em;box-shadow:0 4px 10px #101b3766;border:1px solid #e0f4ff;background:#0b2246ef;color:white}button:first-of-type span{background:#bd263a;border-color:#ffc4bd}button:focus-visible span{color:#142d42;background:#fff3bf}button:focus-visible{outline:2px solid #ffe3a8;outline-offset:-2px;border-radius:12px}@container(max-width:490px){span{padding:.4em}button{width:28%}}.floor{width:24.5%;height:16%;min-height:0;transform:translate(-50%,-50%)}.floor span{font-size:clamp(8px,1.58cqw,20px);padding:.24em .62em;white-space:nowrap}.floor:focus-visible{box-shadow:inset 0 0 18px #ffe1a855}@container(max-width:500px){.floor span{padding:.22em .3em;font-size:2.04cqw}}
/* Keep the long middle-floor sign inside the facade without moving the door. */
@container(max-width:540px){
  .floor[data-id="3"] span{white-space:normal;text-wrap:balance;max-width:100%;line-height:1.06;padding-block:.1em;border-radius:.8em;transform:translateY(.2em)}
}
select{position:absolute;bottom:6px;left:6px;max-width:30%;padding:5px;border:1px solid #b7d3ed;border-radius:14px;background:#0b2246ed;color:white;font:600 clamp(10px,1.4cqw,16px) system-ui}


:host([arrival]) button[data-id="0"] span {
  background:linear-gradient(#ff5151,#b40e32);border:2px solid #fff0cd;color:#fff;
  font-size:clamp(15px,2.45cqw,32px);padding:.26em 1.05em;font-weight:850;
  box-shadow:0 3px #76152d,0 6px 22px #17294d88;
}
:host([arrival]) button[data-id="0"]:focus-visible span {background:#ffdf86;color:#142745}
@media(prefers-reduced-motion:no-preference){
  :host([entering="0"]) .gateLeft {transform:translateX(-28px);transition:transform .36s ease-in-out}
  :host([entering="0"]) .gateRight {transform:translateX(28px);transition:transform .36s ease-in-out}
  :host([entering]) :is(button,select) {opacity:0;transition:opacity .18s}
}
button.sport{width:19%;height:24%;transform:translate(-50%,-50%);flex-direction:column;align-items:center;justify-content:flex-end;top:66%;min-height:0}
.sport svg{width:70%;height:75%;filter:drop-shadow(0 4px 3px #10244377)}
.sport span{font-size:clamp(8px,1.72cqw,22px);padding:.32em .55em;font-weight:800;background:#0b405b}
.sport[data-id="7"] span{color:#ffe399;background:#35233e;border-color:#ffce68}
.sport:focus-visible span{color:#142d42;background:#fff3bf}
:host(:not([arrival])) .sport{display:none}
</style>
<svg aria-hidden="true" pointer-events="none" viewBox="0 0 1200 760" xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%"><defs><linearGradient id="glazing" x2="0" y2="1"><stop stop-color="#3bd7fa"/><stop offset=".35" stop-color="#276fa4"/><stop offset=".66" stop-color="#193d6b"/><stop offset="1" stop-color="#ffb562"/></linearGradient>
<radialGradient id="sunlight">
  <stop stop-color="#ffffcb"/><stop offset=".32" stop-color="#ffce64" stop-opacity=".68"/>
  <stop offset="1" stop-color="#ff8834" stop-opacity="0"/>
</radialGradient>
<linearGradient id="sky" x2="0" y2="1"><stop offset="0" stop-color="#03051c"/><stop offset=".39" stop-color="#101947"/><stop offset="1" stop-color="#775795"/></linearGradient><linearGradient id="snow" x2="0" y2="1"><stop offset="0" stop-color="#465489"/><stop offset="0.5" stop-color="#243568"/><stop offset="1" stop-color="#080e2d"/></linearGradient><linearGradient id="gold" x2="0" y2="1"><stop offset="0" stop-color="#fffbc8"/><stop offset="0.5" stop-color="#ffaf42"/><stop offset="1" stop-color="#b35420"/></linearGradient><linearGradient id="roof" x2="0" y2="1"><stop offset="0" stop-color="#4988ac"/><stop offset="0.5" stop-color="#18345c"/><stop offset="1" stop-color="#0f254a"/></linearGradient><linearGradient id="glass" x2="0" y2="1"><stop offset="0" stop-color="#18284a"/><stop offset="0.5" stop-color="#286383"/><stop offset="1" stop-color="#96f2ef"/></linearGradient><linearGradient id="wood" x2="0" y2="1"><stop offset="0" stop-color="#763747"/><stop offset="1" stop-color="#341e38"/></linearGradient><linearGradient id="light" x2="0" y2="1"><stop offset="0" stop-color="#fffad1"/><stop offset="0.5" stop-color="#ffb238"/><stop offset="1" stop-color="#ed592b"/></linearGradient>
<radialGradient id="halo"><stop stop-color="#ffe3a2" stop-opacity=".8"/><stop offset="1" stop-color="#fca543" stop-opacity="0"/></radialGradient>
<linearGradient id="firPine" x2=".12" y2="1">
<stop stop-color="#296777"/><stop offset=".58" stop-color="#104058"/><stop offset="1" stop-color="#081c39"/>
</linearGradient>
<linearGradient id="firDrift" x2=".22" y2="1">
<stop stop-color="var(--tone0,#adc9fc)"/><stop offset=".49" stop-color="var(--tone1,#6e93cb)"/><stop offset="1" stop-color="var(--tone2,#385082)"/>
</linearGradient>
<linearGradient id="firIce" x2="0" y2="1">
<stop stop-color="#3971ab"/><stop offset="1" stop-color="#82bcea"/>
</linearGradient>
<g id="fir">
<path fill="#112d4b" d="M1-129Q-3-108-16-91L-10-94Q-12-85-25-73Q-21-72-16-75Q-17-67-31-57L-23-59Q-25-50-38-41Q-32-40-26-42Q-29-32-41-25L-31-26Q-34-16-46-9Q-36-6-30-8L-32-4Q-21-4-14-8Q-7-3-3-5V2H3V-5Q15-1 21-7Q30-4 41-6L37-10L46-9Q33-20 30-30L39-28Q28-40 26-46L36-44Q22-57 20-64L29-62Q14-77 14-84L21-82Q6-100 1-129"/>
<path fill="#5486b8" d="M1-129Q-6-104-14-95Q-6-96-3-99L-5-94Q2-95 4-101L15-92Q4-112 1-129M-4-93Q-14-80-23-76Q-17-74-9-80Q-5-76 2-83Q7-77 12-78L25-67Q22-79 8-88ZM-5-74Q-21-61-29-59L-19-58Q-24-50-34-45Q-27-42-18-49Q-10-49-6-58Q1-52 5-59Q14-50 20-52Q24-47 33-47Q17-68 5-69ZM-4-49Q-26-39-37-28Q-29-26-19-31Q-13-28-6-35Q1-29 8-39L18-33Q24-35 36-31Q27-46 8-50ZM-42-11Q-33-7-22-14Q-16-10-9-18Q-3-10 6-17Q13-12 18-15Q29-9 42-11Q28-25 10-28L-9-27Z"/>
<path fill="#b4dcfa" d="M1-130Q-6-105-14-95Q-5-98-1-105Q0-99 6-106L12-99Q4-113 1-130M-22-77Q-12-84-9-91Q-6-95 0-94Q5-97 10-88Q19-82 22-74Q12-82 8-82Q3-80 1-86Q-4-81-8-84Q-15-77-22-77M-30-59Q-18-67-13-74Q-9-77-6-74Q1-72-8-67Q-15-66-19-61ZM-33-46Q-21-56-17-61Q-11-65-7-64Q0-73 8-68Q18-67 29-51Q18-58 15-57Q8-58 5-64Q2-58-6-61Q-10-54-17-55Q-24-48-33-46M-37-29Q-26-40-17-40Q-13-48-6-46Q0-54 8-51Q19-51 32-36Q24-41 18-39Q13-38 6-45Q1-37-6-41Q-13-36-18-36Q-30-29-37-29M-42-12Q-32-18-29-24Q-25-27-20-26Q-15-31-8-28Q-1-34 6-29Q14-31 18-25Q29-26 39-14Q26-20 19-19Q12-18 8-23Q1-17-6-23Q-12-17-20-20Q-31-13-42-12"/>
</g>
<g id="firLimb">
<path fill="url(#firPine)" d="M-4 0C13-2 18 13 30 16L28 17Q35 21 40 19L36 22L41 23Q36 25 31 23L35 26Q27 26 23 22L25 26Q19 24 16 20Q16 25 20 29Q13 27 10 22L11 26Q5 22 4 18L2 24Q-4 19-4 0"/>
<path fill="#236072" d="M6 11Q10 19 15 22L12 16Q20 21 26 22L20 17Q29 22 36 21L22 13Z"/>
<path fill="url(#firIce)" d="M-3 1Q5-3 14 4L30 14Q39 15 39 19Q38 22 30 20Q27 22 21 18Q13 19 10 13Q6 16 1 11Z"/>
<path fill="url(#firDrift)" d="M-4 1C0-5 9-2 12 2Q19 1 23 9Q26 8 30 13C35 13 40 16 39 19Q33 17 29 18Q24 18 21 14Q12 15 11 9Q6 13 1 9Z"/>
<path fill="#ecfbff" d="M-2 0Q5-5 12 2Q19 1 23 9Q17 4 12 5Q6 0-2 0M27 13Q34 12 38 16Q35 15 30 15Z"/>
</g>
<g id="firWing">
<path fill="url(#firPine)" d="M-3 0Q11-2 23 13Q29 20 38 20L34 22L41 25Q33 26 29 23L32 27Q25 25 22 20Q23 26 27 29Q20 27 16 21L17 26Q8 21 6 17L7 23Q0 17-3 0"/>
<path fill="#205568" d="M1 6Q8 17 14 20L11 13Q14 16 21 19L18 13Q23 21 32 22L22 10Z"/>
<path fill="url(#firIce)" d="M-2 2Q9-6 24 9L37 19Q32 23 25 19Q19 19 15 14Q6 15 1 10Z"/>
<path fill="url(#firDrift)" d="M-2 2Q1-4 9-1Q12-2 16 3Q24 3 27 11Q36 13 37 19Q34 17 31 18Q24 17 22 13Q16 13 14 10Q9 12 6 8Z"/>
<path fill="#e0f7ff" d="M1 1Q7-3 14 4Q21 2 26 10Q21 6 15 7Q11 4 1 1"/>
</g>
<g id="firFan">
<path fill="url(#firPine)" d="M0 0Q-9 3-12 14L-17 20L-11 18L-14 23Q-8 22-5 18L-7 25L-2 22L-1 28Q4 24 5 19L7 24Q10 21 9 17L15 21L13 16L18 18Q12 4 0 0"/>
<path fill="#246175" d="M-10 16L-2 10L0 23L4 13L10 17L4 7H-6Z"/>
<path fill="url(#firIce)" d="M-14 15Q-9 1 1 1Q10 3 15 15Q10 18 6 15Q0 21-5 15Q-12 19-14 15"/>
<path fill="url(#firDrift)" d="M-15 15Q-14 9-9 7Q-8 2-4 2Q0-3 5 2Q9 2 10 7Q15 9 15 15Q12 12 8 13Q5 13 4 11Q2 17-4 14Q-8 11-10 14Z"/>
<path fill="#f6fdff" d="M-10 9Q-8 2-4 2Q1-3 5 2Q8 2 9 6Q4 3-1 6Q-6 5-10 9"/>
</g>
<g id="firTip">
<path fill="url(#firPine)" d="M1-130Q2-116 10-109L6-110Q9-101 16-97L10-98L13-94L5-99L3-94L0-99L-5-93L-4-98L-14-92L-11-97L-17-95Q-8-104-7-109L-11-107Q-4-114 1-130"/>
<path fill="url(#firIce)" d="M1-130Q4-113 9-110L5-111L13-100L6-102Q2-98-1-103Q-4-98-8-100L-15-97L-6-111L-10-108Z"/>
<path fill="url(#firDrift)" d="M2-131Q-3-129-4-119Q-9-115-10-108L-5-112Q-4-108 0-112Q3-115 8-110Q7-115 4-118Q4-124 2-131M-15-97Q-13-104-8-105Q-6-110-2-109Q1-113 5-108Q10-108 13-100L6-104Q0-102-1-106Q-4-101-8-103Z"/>
<path fill="#fff" d="M2-131Q-3-129-4-119Q-8-115-9-111L-1-119Z"/>
</g>
<g id="firTall">
<path fill="#122740" d="M-3-113L-5 2Q0 4 5 2L2-113Z"/><path fill="#456383" d="M-3-19L-4 2H-1V-18Z"/>
<use href="#firLimb" transform="translate(0 -31) scale(-0.93 1.12)"/>
<use href="#firWing" transform="translate(0 -34) scale(0.88 1.05)"/>
<use href="#firFan" transform="translate(3 -27) scale(-0.98 1.12)"/>
<use href="#firWing" transform="translate(0 -47) scale(-0.78 1.06)"/>
<use href="#firLimb" transform="translate(0 -45) scale(0.86 1)"/>
<use href="#firFan" transform="translate(-5 -43) scale(0.88 1.06)"/>
<use href="#firLimb" transform="translate(0 -60) scale(-0.76 0.92)"/>
<use href="#firWing" transform="translate(0 -64) scale(0.66 0.86)"/>
<use href="#firFan" transform="translate(5 -57) scale(-0.79 0.92)"/>
<use href="#firWing" transform="translate(0 -76) scale(-0.58 0.88)"/>
<use href="#firLimb" transform="translate(0 -73) scale(0.64 0.83)"/>
<use href="#firFan" transform="translate(-2 -73) scale(0.7 0.88)"/>
<use href="#firLimb" transform="translate(0 -89) scale(-0.55 0.79)"/>
<use href="#firWing" transform="translate(0 -91) scale(0.5 0.74)"/>
<use href="#firFan" transform="translate(3 -86) scale(-0.58 0.79)"/>
<use href="#firWing" transform="translate(0 -104) scale(-0.39 0.75)"/>
<use href="#firLimb" transform="translate(0 -102) scale(0.44 0.7)"/>
<use href="#firFan" transform="translate(-2 -100) scale(0.47 0.75)"/>
<use href="#firTip"/>
</g>
<g id="firWide">
<path fill="#122740" d="M-3-113L-5 2Q0 4 5 2L2-113Z"/><path fill="#456383" d="M-3-19L-4 2H-1V-18Z"/>
<use href="#firLimb" transform="translate(0 -32) scale(-1.15 1.09)"/>
<use href="#firWing" transform="translate(0 -30) scale(1.12 1.02)"/>
<use href="#firFan" transform="translate(-5 -27) scale(-1.15 1.09)"/>
<use href="#firWing" transform="translate(0 -50) scale(-1.04 1.12)"/>
<use href="#firLimb" transform="translate(0 -47) scale(1.09 1.05)"/>
<use href="#firFan" transform="translate(7 -44) scale(1.08 1.12)"/>
<use href="#firLimb" transform="translate(0 -66) scale(-1 1)"/>
<use href="#firWing" transform="translate(0 -68) scale(0.86 0.94)"/>
<use href="#firFan" transform="translate(-7 -60) scale(-0.94 1)"/>
<use href="#firWing" transform="translate(0 -83) scale(-0.73 0.99)"/>
<use href="#firLimb" transform="translate(0 -79) scale(0.79 0.93)"/>
<use href="#firFan" transform="translate(3 -78) scale(0.88 0.99)"/>
<use href="#firLimb" transform="translate(0 -99) scale(-0.56 0.87)"/>
<use href="#firWing" transform="translate(0 -98) scale(0.58 0.82)"/>
<use href="#firFan" transform="translate(-3 -95) scale(-0.65 0.87)"/>
<use href="#firTip"/>
</g>

<radialGradient id="edge"><stop offset=".57" stop-color="#05062a" stop-opacity="0"/><stop offset="1" stop-color="#020520" stop-opacity=".34"/></radialGradient>
<radialGradient id="aura"><stop stop-color="#ffae42" stop-opacity=".48"/><stop offset="1" stop-color="#ff6833" stop-opacity="0"/></radialGradient>
<radialGradient id="spill"><stop stop-color="#fff5b9"/><stop offset=".42" stop-color="#ffb955" stop-opacity=".68"/><stop offset="1" stop-color="#ff7236" stop-opacity="0"/></radialGradient>
<radialGradient id="frostLight"><stop stop-color="#edffff"/><stop offset="1" stop-color="#49dfff" stop-opacity="0"/></radialGradient>
<clipPath id="iceEdge"><ellipse cx="600" cy="485" rx="151" ry="55"/></clipPath>
<g id="lamp">
  <ellipse cy="4" rx="112" ry="39" fill="url(#spill)"/>
  <ellipse cy="2" rx="16" ry="4" fill="#513b53" opacity=".6"/>
  <path d="M-13 0V-5L-6-9V-18H-4V-54H4V-18H6V-9L13-5V0Z" fill="#10223e"/>
  <path d="M-2-49V-17M-6-14H6M-10-5H10" stroke="#edb574" stroke-width="2"/>
  <circle cy="-65" r="81" fill="url(#halo)"/>
  <path d="M-12-77H12L7-51H-7Z" fill="url(#gold)" stroke="#362339" stroke-width="3"/>
  <path d="M-6-75H6L3-55H-3Z" fill="#fffde9"/>
  <circle cy="-65" r="25" fill="url(#spill)" opacity=".7"/>
  <path d="M-16-76L0-93L16-76V-74H-16Z" fill="#152542"/>
  <path d="M-15-79Q-2-103 14-80Q5-83 2-81T-15-79" fill="#eefaff"/>
  <circle cy="-94" r="3" fill="#ffcb6d"/>
  <path d="M-23 1Q-16-6-9-4Q-6-3-4 1Q-17 4-23 1M7 1Q12-6 21 1Z" fill="url(#firDrift)"/>
</g>

<g id="sign0"><g stroke="#ffda78" fill="none" stroke-width="9" stroke-linejoin="round"><path transform="scale(-1 1)" d="M-22 -32L13 22H35"/><path transform="scale(1 1)" d="M-22 -32L13 22H35"/></g><ellipse cy="28" rx="13" ry="6" fill="white"/></g>
<g id="sign1"><path fill="#effdff" d="M-29 -24Q0 -46 29 -24L24 19L0 38L-24 19Z"/><path fill="#172948" d="M-23 -15L-4 -9V2L-19 -1ZM23 -15L4 -9V2L19 -1ZM-12 9h7v9h-7zM5 9h7v9H5zM-3 21h6v7h-6Z"/></g>
<g id="sign2"><path d="M-12 -31L-32 -23L-42 5L-26 10L-21 2V32H21V2L26 10L42 5L32 -23L12 -31Q0 -9 -12 -31" stroke="white" stroke-width="4" fill="#e6404f"/><text text-anchor="middle" y="18" font-weight="1000" font-size="32" fill="white">7</text></g>
<g id="sign3"><path d="M-25 32V-36" stroke="white" stroke-width="5"/><path d="M-22 -34L38 -11L-22 13Z" fill="#ffbf4c"/><path d="M-14 -20L6 -11L-14 -4Z" fill="#d84145"/></g>
<g id="sign4"><path d="M-22 -22H-38Q-37 5 -13 6M22 -22H38Q37 5 13 6" fill="none" stroke="#ffd671" stroke-width="6"/><path d="M-25 -33H25Q24 9 5 13V23L22 28V34H-22V28L-5 23V13Q-24 9 -25 -33" fill="url(#gold)"/></g>
<linearGradient id="silver" x2="0" y2="1"><stop stop-color="#b7c6ea"/><stop offset=".45" stop-color="#59698f"/><stop offset="1" stop-color="#455b81"/></linearGradient>
<linearGradient id="iceglass" x2=".2" y2="1"><stop stop-color="#225586"/><stop offset=".42" stop-color="#316293"/><stop offset=".45" stop-color="#163564"/><stop offset="1" stop-color="#0b284c"/></linearGradient>
<linearGradient id="window" x2="0" y2="1"><stop stop-color="#392843"/><stop offset=".65" stop-color="#ffb760"/><stop offset="1" stop-color="#fff2af"/></linearGradient>
<!-- ХК Локомотив, Ярославль: https://hclokomotiv.ru/favicon.svg -->
<g id="locoBadge" transform="scale(5) translate(-8 -8)" fill-rule="nonzero">
  <path fill="white" d="M15.986 10.322l-0.004 -0.019c-0.074,-0.364 -0.31,-1.319 -0.92,-2.346 -0.003,-0.005 -0.261,-0.396 -0.333,-0.503 -0.099,-0.147 -0.312,-0.444 -0.456,-0.613 -0.144,-0.172 -0.519,-0.57 -0.535,-0.587 -0.299,-0.326 -0.905,-0.808 -1.236,-0.941 -0.072,-0.028 -0.169,-0.06 -0.235,-0.079l-1.559 -4.585c-0.084,-0.267 -0.347,-0.456 -0.638,-0.456l-5.093 0c-0.362,0 -0.657,0.295 -0.657,0.657l0 0.993c0,0.362 0.295,0.656 0.657,0.656l0.424 0c0.197,0 0.316,0.048 0.346,0.097 0.036,0.058 0.03,0.204 -0.065,0.401l-3.987 7.897 -0.046 0.093 -0.687 0c-0.523,0.001 -0.948,0.411 -0.962,0.919l0 0.041c0.006,0.357 0.219,0.675 0.543,0.83 -0.007,0.044 -0.01,0.09 -0.01,0.135 0,0.469 0.365,0.858 0.835,0.917 -0.001,0.018 -0.001,0.037 -0.001,0.055 0,0.512 0.428,0.931 0.953,0.932l0.181 0c-0.002,0.018 -0.002,0.036 -0.002,0.053 0,0.517 0.432,0.937 0.962,0.937l8.919 0.001 0.578 -0.004 0.022 0 0.007 0 0.007 0 0.023 -0.003c1.273,-0.124 1.84,-1.44 1.839,-2.69 -0.001,-0.527 -0.102,-1.043 -0.288,-1.479 0.533,-0.039 0.984,-0.314 1.209,-0.587 0.143,-0.173 0.219,-0.367 0.223,-0.561l0 -0.023c-0.001,-0.046 -0.005,-0.093 -0.014,-0.138z"/>
  <path fill="black" d="M12.349 11.611c-0.1,-0.16 -0.371,-0.531 -0.722,-0.531 -0.295,0 -0.583,0.197 -0.811,0.552 -0.247,0.383 -0.383,0.895 -0.383,1.442 0,0.547 0.136,1.059 0.383,1.442 0.228,0.356 0.516,0.553 0.811,0.553 0.364,0 0.639,-0.392 0.74,-0.561 0.232,-0.385 0.36,-0.894 0.36,-1.434 0,-0.557 -0.133,-1.077 -0.378,-1.463z"/>
  <path fill="black" d="M14.239 13.11c-0.001,-1.004 -0.444,-2.064 -1.289,-2.144l-0.421 0 -0.293 0.025c0.17,0.12 0.324,0.284 0.453,0.495 0.261,0.431 0.405,0.996 0.405,1.592 0,0.596 -0.144,1.16 -0.405,1.588 -0.106,0.174 -0.231,0.309 -0.364,0.42 -0.029,0.035 -0.058,0.069 -0.087,0.102l0.719 0c0.886,-0.086 1.284,-1.106 1.282,-2.078z"/>
  <path fill="#00256D" d="M11.466 5.712c-0.03,0 -0.058,0.001 -0.084,0.003 0.485,0.175 0.863,0.416 1.198,0.85 0.032,-0.002 0.069,-0.003 0.107,-0.003 0.19,0 0.437,0.02 0.592,0.058 -0.347,-0.377 -0.905,-0.767 -1.16,-0.828 -0.134,-0.033 -0.435,-0.08 -0.653,-0.08z"/>
  <path fill="#00256D" d="M11.497 7.861c0.601,0.371 1.22,0.562 1.737,0.563 -0.218,-0.583 -0.469,-1.085 -0.748,-1.493 -0.493,0.087 -0.805,0.535 -0.989,0.93z"/>
  <path fill="#00256D" d="M9.96 6.799c0.452,0.346 0.846,0.624 1.259,0.884 0.248,-0.516 0.582,-0.853 0.973,-1.005 0.024,-0.012 0.047,-0.028 0.073,-0.04 -0.308,-0.365 -0.66,-0.602 -1.152,-0.772 -0.523,0.155 -0.909,0.577 -1.153,0.933z"/>
  <path fill="#00256D" d="M9.434 8.217c0.65,0 1.127,0.293 1.399,0.858 0.048,-0.388 0.134,-0.756 0.255,-1.082 -0.382,-0.24 -0.793,-0.53 -1.248,-0.871 -0.02,-0.014 -0.036,-0.024 -0.057,-0.037 -0.195,0.352 -0.346,0.761 -0.416,1.134 0.023,-0.002 0.045,-0.002 0.067,-0.002z"/>
  <path fill="#00256D" d="M13.349 8.751c-0.047,0.003 -0.095,0.006 -0.144,0.006 -0.532,0 -1.148,-0.194 -1.751,-0.54 -0.029,-0.014 -0.056,-0.026 -0.084,-0.04 -0.137,0.401 -0.218,0.849 -0.241,1.335 0.01,0.005 0.022,0.005 0.035,0.005 0.022,0 0.046,-0.003 0.08,-0.01 0.547,-0.162 1.101,-0.243 1.654,-0.243 0.178,0 0.356,0.012 0.533,0.029 0.027,-0.001 0.052,-0.001 0.08,-0.003 -0.047,-0.173 -0.1,-0.343 -0.157,-0.52 0,0 -0.005,-0.019 -0.005,-0.019z"/>
  <path fill="#00256D" d="M10.102 5.737c-0.056,0.008 -0.109,0.015 -0.164,0.031 -0.186,0.047 -0.421,0.151 -0.656,0.277 -0.034,0.023 -0.064,0.036 -0.098,0.06 0.044,0.046 0.089,0.091 0.134,0.137 0.124,0.127 0.242,0.249 0.376,0.358 0.208,-0.287 0.528,-0.593 0.889,-0.805 0.04,-0.03 0.079,-0.068 0.121,-0.096 -0.02,0 -0.039,-0.002 -0.061,-0.002 -0.16,0 -0.342,0.015 -0.541,0.04z"/>
  <path fill="#00256D" d="M14.187 7.748c-0.207,-0.316 -0.346,-0.47 -0.593,-0.755 -0.155,-0.048 -0.462,-0.081 -0.661,-0.092 -0.037,0.003 -0.076,0.004 -0.106,0.011 0.338,0.502 0.531,0.86 0.735,1.433 0.457,-0.044 0.755,-0.418 0.625,-0.597z"/>
  <path fill="#00256D" d="M15.382 10.44c-0.001,-0.007 -0.18,-0.789 -0.606,-1.689 -0.103,-0.2 -0.216,-0.403 -0.348,-0.607 -0.067,0.275 -0.463,0.494 -0.745,0.567 0.09,0.265 0.137,0.356 0.21,0.628 0.319,0.052 0.568,0.124 0.884,0.221 0.038,0.108 0.083,0.206 0.123,0.307 0.018,0.025 0.027,0.06 0.054,0.074 -0.009,-0.003 -0.018,-0.004 -0.027,-0.007 0.004,0.014 0.012,0.026 0.016,0.04 -0.615,-0.226 -1.248,-0.333 -1.885,-0.333 -1.155,0 -2.321,0.36 -3.422,0.982 -0.278,0.164 -0.554,0.342 -0.825,0.55l0.445 0c1.334,-0.759 2.524,-1.193 3.723,-1.193 0.657,0 1.316,0.13 2.005,0.408 0.168,0.139 -0.283,0.262 -0.818,0.515 -0.026,0.019 -0.053,0.035 -0.08,0.056 0.117,0.04 0.235,0.063 0.35,0.063 0.528,0 0.988,-0.368 0.946,-0.582z"/>
  <path fill="#00256D" d="M8.544 9.16c-1.037,0.459 -2.239,1.395 -3.141,2.003 0.825,-0.002 1.382,-0.003 2.206,-0.003 0.636,-0.489 1.8,-1.114 2.566,-1.468 -0.119,-0.409 -0.362,-0.73 -0.85,-0.73 -0.211,0 -0.468,0.06 -0.781,0.198z"/>
  <path fill="#00256D" d="M9.523 6.891c-0.249,-0.207 -0.451,-0.424 -0.658,-0.631 -1.318,0.729 -3.293,2.491 -4.754,4.042 -0.273,0.299 -0.532,0.593 -0.758,0.87l0.48 0c0.101,-0.086 0.214,-0.183 0.322,-0.277l0.166 -0.167 0.006 0.02c0.01,-0.009 0.019,-0.016 0.029,-0.025l0.054 0.32 0.027 0.092 0.79 -0.533 -0.077 -0.565c0.108,-0.093 0.219,-0.188 0.329,-0.283l0.033 -0.052 0.005 0.021c0.01,-0.009 0.02,-0.017 0.03,-0.026l0.071 0.482 0.038 0.174 0.767 -0.53 -0.117 -0.767c0.117,-0.097 0.236,-0.195 0.355,-0.292l0.16 -0.155 0.004 0.02c0.01,-0.008 0.02,-0.016 0.03,-0.025l0.106 0.649 0.05 0.23 0.763 -0.516 -0.16 -0.968c0.171,-0.132 0.341,-0.26 0.511,-0.387 0.034,-0.033 0.073,-0.066 0.104,-0.099 0.001,0.007 0.002,0.01 0.003,0.017 0.01,-0.007 0.021,-0.015 0.031,-0.023 0.077,0.469 0.097,0.506 0.166,0.916 0.007,0.023 0.015,0.046 0.024,0.073 0.19,-0.113 0.393,-0.234 0.596,-0.275 0.165,-0.786 0.309,-0.957 0.474,-1.33z"/>
  <path fill="#00256D" d="M8.035 11.601l-7.074 0.002c-0.19,0 -0.346,0.147 -0.346,0.327 0,0.177 0.156,0.325 0.348,0.327l6.758 0c0.114,0 0.174,0.09 0.174,0.172 0,0.085 -0.06,0.174 -0.174,0.174l-6.223 -0.001c-0.189,0 -0.349,0.142 -0.349,0.31 0,0.171 0.154,0.309 0.345,0.309l6.749 0c0.114,0 0.176,0.089 0.176,0.173 0,0.082 -0.062,0.172 -0.176,0.172l-5.921 0c-0.186,0.003 -0.339,0.146 -0.339,0.318 0,0.174 0.153,0.317 0.339,0.318l6.368 -0.001c0.113,0 0.175,0.089 0.175,0.173 0,0.084 -0.062,0.173 -0.175,0.173l-5.229 -0.001c-0.19,0.003 -0.346,0.148 -0.346,0.323 0,0.175 0.159,0.322 0.346,0.322l7.518 0c-0.592,-0.453 -0.906,-1.226 -0.959,-2.351 -0.089,-0.741 -0.461,-1.239 -1.985,-1.239z"/>
  <path fill="#C8102E" d="M2.244 11.172l0.58 0 2.208 -2.454 2.636 -5.035c0.186,-0.395 0.618,-0.357 0.732,0.026l0.617 2.06c0.813,-0.549 2.054,-0.42 2.645,-0.402l-1.537 -4.52c-0.007,-0.021 -0.031,-0.037 -0.055,-0.037l-5.093 0c-0.023,0 -0.042,0.019 -0.042,0.04l0 0.994c0,0.022 0.019,0.039 0.042,0.039l0.424 0c0.884,0 1.195,0.641 0.834,1.385 0,0 -3.991,7.904 -3.991,7.904z"/>
</g>
</defs><g id="landscape"></g><g id="traffic"></g><g id="walkers"></g><g id="front"></g><g id="night"></g><g id="fireworks"></g><g id="snowfall" pointer-events="none"></g></svg>
<button class="place" style="left:50%;top:48.15789473684211%" data-id="0"><span>Арена</span></button>
<button class="place floor" style="left:14.5%;top:71.44736842105263%" data-id="1"><span>1 · Клюшки и шайбы</span></button>
<button class="place floor" style="left:14.5%;top:55.39473684210527%" data-id="3"><span>2 · Коньки, перчатки и форма</span></button>
<button class="place floor" style="left:14.5%;top:39.3421052631579%" data-id="2"><span>3 · Защита и визоры</span></button>
<button class="place" style="left:86.16666666666667%;top:48.55263157894737%" data-id="4"><span>Фан-клуб</span></button>
<button class="place" style="left:84.16666666666667%;top:84.86842105263159%" data-id="5"><span>Зал славы</span></button>
<button class="place sport" data-id="6" style="left:39.5%"><svg viewBox="0 0 160 112" aria-hidden="true">
<path fill="#184563" d="M3 72Q3 55 22 48L122 48Q157 50 157 72V89Q151 108 123 109H36Q5 107 3 90Z"/>
<rect x="4" y="42" width="152" height="54" rx="30" fill="#96e7ff" stroke="#fff" stroke-width="6"/>
<path d="M80 45v48M39 46v46m82 0V46" stroke="#3188bd" stroke-width="4"/><ellipse cx="80" cy="70" rx="17" ry="10" fill="none" stroke="#ef4052" stroke-width="4"/>
<path d="M43 65V33Q43 22 54 22H105Q117 22 117 33V65Z" fill="#f9ffffbb" stroke="#193b5a" stroke-width="9"/><path d="M43 65V33Q43 22 54 22H105Q117 22 117 33V65" stroke="#ff4744" stroke-width="6" fill="none"/><path d="M56 27v35m12-35v35m12-35v35m12-35v35m12-35v35M48 38h64M48 50h64" stroke="white" stroke-width="3"/><ellipse cx="104" cy="79" rx="11" ry="6" fill="#0c2549"/>
</svg><span>Тренировки</span></button>
<button class="place sport" data-id="7" style="left:60.5%"><svg viewBox="0 0 160 112" aria-hidden="true">
<path d="M22 47H138V106H22Z" fill="#163657" stroke="#071d37" stroke-width="5"/><path d="M10 49L32 23H128L150 49Z" fill="#9c2239" stroke="#fff" stroke-width="5"/>
<path d="M31 58H129V99H31Z" fill="#ffcc74"/><path d="M44 55V104M116 55V104M80 55V104" stroke="#2f3d55" stroke-width="6"/>
<g class="prize"><path d="M54 22H39Q40 46 64 47M106 22H121Q120 46 96 47M80 49V69M62 70H98" fill="none" stroke="#ffb72f" stroke-width="8"/><path d="M51 10H109Q107 58 80 58Q53 58 51 10Z" fill="#ffd761" stroke="#9e5118" stroke-width="3"/><path d="M60 17H97" stroke="#fff7cb" stroke-width="5"/></g>
</svg><span>Матчи</span></button>
<select aria-label="Время суток"><option value="auto">Авто · 60 с</option><option value="0">Утро</option><option value="1">День</option><option value="2">Вечер</option><option value="3">Ночь</option></select>`;
root.querySelectorAll('button').forEach(button=>button.onclick=()=>enter(+button.dataset.id,button));
const gate=root.querySelector('[data-id="0"]');
function arrival(active,resume){
  host.toggleAttribute('arrival',active);
  host.removeAttribute('entering');
  gate.querySelector('span').textContent=active?(resume?'Продолжить →':'На лёд →'):'Арена';
}
const byId=id=>root.getElementById(id);
const many=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('');
const group=(x,y,scale,body)=>`<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
const icon=(id,x,y,s=1)=>group(x,y,s,`<use href="#${id}"/>`);
const line=(path,color,width=3)=>`<path d="${path}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const box=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`;
const shadow=w=>`<ellipse cy="5" rx="${w}" ry="${w*.136}" fill="#112e59" opacity=".57"/>`;
const flake=many(6,i=>`<path transform="rotate(${i*60})" d="M0 0V-28M-9 -13L0 -22L9 -13" stroke="#fff" stroke-width="4" fill="none"/>`);
// The street behind the pines shares the existing window, snow and spill
// gradients. All decorative layers follow the plaza's light, not a second clock.
function townhouse(x,y,s,paint){
  return group(x,y,s,`
    <path d="M-38 0L0-31L38 0V114H-38Z" fill="${paint}"/>
    <path d="M38 0H77V114H38Z" fill="#173059"/>
    <path d="M0-31H43L80 1H38Z" fill="url(#firDrift)"/>
    ${box(32,-42,10,18,paint)}${box(30,-43,14,4,'var(--tone1)',2)}
    ${line('M-42 1L0-32L40 1H79','var(--tone1)',6)}
    ${box(-6,-16,12,12,'url(#window)',6)}
    ${many(10,j=>{
      const a=-30+j%5*21,b=10+Math.floor(j/5)*25;
      return box(a,b,11,16,(j+x)%3?'url(#window)':'#172f50',1)+line(`M${a+5} ${b}v16`,paint,1.5);
    })}
  `);
}
const skyline=`<g opacity=".79">${townhouse(15,114,.86,'#335175')}${townhouse(99,86,.85,'#37567e')}
  ${townhouse(260,136,.71,'#315175')}${townhouse(931,139,.76,'#3a567c')}
  ${townhouse(1098,107,1,'#28466d')}${townhouse(1197,132,.8,'#385278')}</g>`;
const sky=box(0,0,1200,320,'url(#sky)')+`<g id="stars">`+many(105,i=>dot(i*793%1200,(i*69+i*i)%195,.6+i%3*.45,'#ffffff'))+
  `</g>
  <g id="sun">
    <ellipse rx="202" ry="106" fill="url(#sunlight)" opacity=".68"/>
    <circle r="64" fill="url(#sunlight)"/>
    <circle r="27" fill="#fffbd4"/>
  </g>
  <g id="moon">
    <circle r="103" fill="url(#frostLight)" opacity=".43"/>
    <circle r="24" fill="#e7f6ff"/>
    <path d="M-8-22A24 24 0 0 0 18 16A24 24 0 0 1-8-22" fill="#93b4de" opacity=".6"/>
    <g fill="#b6cde6">${dot(8,-9,4,'#c5ddf4')}${dot(13,1,2,'#c5ddf4')}${dot(-4,10,3,'#c5ddf4')}</g>
  </g>`+
  skyline+many(43,i=>icon('fir',i*29,242+i*7%45,.46+i*11%29/30))+
  `<path d="M0 259Q600 209 1200 259V760H0" fill="url(#snow)"/>`+
  many(22,i=>icon(i%3===1?'firWide':'firTall',i*59,285+i*27%52,.77+i*7%19/25));
const ground=`<path d="M0 470Q400 350 1200 424M-10 739Q420 440 1200 658" stroke="#768bd3" stroke-width="74" fill="none" opacity=".25"/>
<path d="M575 355Q530 493 145 398M625 355Q670 493 1055 398M260 637Q600 305 940 637M600 499V790" stroke="var(--tone4,#5875b0)" stroke-width="55" fill="none" opacity=".65"/>
<ellipse cx="600" cy="485" rx="155" ry="58" fill="var(--tone3,#193462)" stroke="#8adfff" stroke-width="5"/><ellipse cx="600" cy="485" rx="122" ry="43" fill="none" stroke="#5088ae" stroke-width="3"/><g transform="translate(600 485) scale(3 1.1)" opacity=".6">${flake}</g>`;
// Wind-packed snow: a cool occlusion line, a broken crest and a light lip.
function bank(x,y,w,h){
  return group(x,y,`${w/100} ${h/20}`,`
    <path d="M-4 0Q35-10 104 0Q86 9 41 6Z" fill="#102144" opacity=".29"/>
    <path d="M0 0Q10-10 22-9Q31-21 52-16Q66-14 71-9Q86-12 100 0Q54 7 0 0Z" fill="url(#firDrift)"/>
    <path d="M4-2Q12-10 22-9Q40-28 72-9Q48-14 35-8L39-12Q29-11 23-6Z" fill="var(--tone0)"/>
  `);
}
const snowbanks=bank(312,527,85,17)+bank(366,519,56,13)+bank(775,529,75,16)
  +bank(393,610,67,12)+bank(431,614,38,9)+bank(687,563,65,9)
  +bank(286,743,88,14)+bank(366,758,134,26)+bank(741,754,100,21)+bank(795,742,56,11);
const tracks=`<g opacity=".3">
  ${many(15,i=>group(563+Math.sin(i*.25)*25,560+13*i,1,
    `<path transform="translate(${i%2?-5:5}) rotate(${i%2?18:-6})" d="M-2-2Q0-6 2-2V2H-2ZM-2 3H2V5H-2Z" fill="#1b3355" stroke="var(--tone1)" stroke-width=".7"/>`))}
  ${line('M134 685Q286 700 396 635T543 553M131 691Q286 706 396 641T552 553','var(--tone1)',2)}
  ${line('M749 611Q798 668 1020 708M756 609Q808 665 1026 703','var(--tone2)',2)}
  <g clip-path="url(#iceEdge)">${line('M455 468Q483 512 674 529M452 470Q487 517 653 530M574 429Q565 496 749 504M492 524Q612 449 740 466','#d5fbff',1.4)}</g>
</g>`;
function arena(){
  const halves=[-1,1].map(d=>`<g transform="scale(${d} 1)">
    <path d="M100 -220L305 -178L291 -21L100 2Z" fill="url(#silver)"/>
    <path d="M110 -167L298 -141L292 -40L110 -22Z" fill="url(#iceglass)"/>
    <path d="M133-119L296-110V-91H132ZM125-79L291-80V-68L125-58Z" fill="url(#window)" opacity=".8"/>
    ${many(8,i=>group(134+i*20,-91,1,`
      ${box(-3,-20+i*.85,14,3,'url(#window)',1)}
      ${i%3===1?box(-4,-18,17,18,'#102847'):dot(3,-8,3.4,'#172744')+box(-2,-5,10,7,'#172744',3)}
    `))}
    <path d="M213-148L235-146L158-31L140-29ZM245-144L253-143L178-33H171Z" fill="#ebfeff" opacity=".16"/>
    ${many(9,i=>line(`M${118+i*21} ${-167+i*3}l-5 ${146-i*6}`,'#1f3857',4))}
    ${line('M119 -87L295 -85M116 -125L298 -114','#264360',4)}
    ${line('M112 -54L294 -65','#8cf4fc',3)}
    <path d="M110 -199L311 -166L308 -138L110 -162Z" fill="#cf233c"/>
    ${line('M110 -174L307 -147','#ff837f',3)}
    ${line('M103 -216L308 -177','#e7fcff',11)}
    ${many(4,i=>line(`M${153+i*41} ${-150+i*5}l-3 ${137-i*7}`,'#c7daeb',8))}
    <g transform="translate(197 -194)">
      ${line('M0 0V-63','#142544',4)}<g transform="translate(0 -63)"><path class="cloth" fill="#e62a40"/><g transform="translate(24 13) scale(${d} 1)">${icon('locoBadge',0,0,.28)}</g></g></g>
    ${icon('lamp',182,27,1.08)}
  </g>`).join('');
  return group(600,345,1,shadow(316)+`<path d="M-310 -176Q0 -310 310 -176Z" fill="url(#silver)"/>`+halves+`
  <path d="M-144 -2V-154A144 103 0 0 1 144 -154V-2Z" fill="url(#iceglass)" stroke="#112f52" stroke-width="9"/>
  <path d="M-127-179Q-110-209-76-219H76Q110-209 127-179ZM-132-106H132V-77H-132Z" fill="url(#window)" opacity=".7"/>
  ${many(13,i=>line(`M${(i-6)*21} -67 V${-152-100*Math.sqrt(1-((i-6)/7)**2)}`,'#1a3f64',4))}
  ${[-207,-176,-145,-114].map((y,i)=>line(`M${i?-143:-118} ${y}H${i?143:118}`,'#1a3f64',4)).join('')}
  ${line('M-144 -14V-154A144 103 0 0 1 144 -154V-14','url(#silver)',20)}
  ${line('M-154 -158A154 110 0 0 1 154 -158','#efffff',7)}
  ${line('M-133 -60V-154A133 92 0 0 1 133 -154V-60','#9cfaff',3)}
  <g opacity=".4">${pool(0,-200,152,77,'frostLight')}</g>
  ${icon('locoBadge',0,-210,1.03)}
  ${box(-162,-161,324,59,'#731d35',6)}${box(-162,-164,324,56,'#cd203c',6)}
  <text y="-123" fill="white" font-size="35" letter-spacing="2" font-weight="1000" text-anchor="middle">ЛОКОМОТИВ</text>
  ${box(-132,-75,264,76,'#0d2546')}
  ${box(-30,-62,60,59,'#b4e6ff')}
  ${many(8,i=>group(-123+i*31,-68,1,`<g class="${i===3?'gateLeft':i===4?'gateRight':''}">
    ${box(0,0,27,66,'url(#window)')}${box(1,13,25,4,'#fff0b9',1)}
    ${i===1||i===5?group(8,46,.8,dot(0,-8,6,'#503246')+box(-8,-3,16,27,'#503246',6)):''}
    <path d="M1 20H12L1 42ZM26 30V52L20 65H10Z" fill="white" opacity=".25"/>
    ${line('M13 16V64M1 44H26','#35314a',2)}${box(10,38,6,12,'#ffde92',2)}
  </g>`))}
  <path d="M-162 -67L-134 -92H134L162 -67Z" fill="#e2f5ff"/>
  ${eaves(155,-70)}${box(-162,-68,324,11,'#0c2843',3)}${many(19,i=>dot(i*17-153,-62,2.5,'#ffefa1'))}
  ${many(5,i=>box(-135-i*7,-3+i*7,270+i*14,7,'#6186ad')+box(-135-i*7,-3+i*7,270+i*14,3,'#e1f6ff'))}
  <g opacity=".58">${many(8,i=>pool(-109+i*31,0,28,41))}</g>
  ${bank(-210,31,72,18)}${bank(139,30,76,18)}`);
}
// Shared storefront details use local coordinates at the centre of each doorway.
function entrance(y){
  return group(0,y,1,`
    <g class="customer" opacity=".42" fill="#512635">
      <circle cy="-34" r="6"/><path d="M-10 -4V-18Q-10 -29 0 -28Q10 -29 10 -18V-4Z"/>
    </g>
    ${line('M0 -53V0M-30 -2H30','#263252',4)}
    ${[-1,1].map(d=>group(d*7,-24,1,box(-2,-8,5,18,'#312039',2)+box(-1,-7,2,14,'#ffe7a1',1))).join('')}
    <path d="M-26 -47H-14L-30 -18V-39ZM30 -36V-22L19 -6H11Z" fill="white" opacity=".32"/>
    <path d="M-31 7H31L40 22H-40Z" fill="#171f3c" stroke="#7890b2" stroke-width="2"/>
    ${many(3,i=>line(`M-29 ${11+i*4}h58`,'#a53549',2))}
    ${many(6,i=>`<ellipse transform="translate(${i*4+(i%2?6:-6)} ${29+i*8}) rotate(-24)" rx="2.6" ry="4.5" fill="#152144" opacity="${.6-i*.075}"/>`)}
  `);
}
function eaves(width,y){
  return [-1,1].map(d=>`<g transform="translate(${d*width} ${y}) scale(${-d} 1)">
    <path d="M0 3Q8 -10 27 -6Q42 -15 65 -4L86 1Q62 6 38 4T0 3" fill="#d7ecff"/>
    ${[12,6,17,9,5].map((h,i)=>`<path transform="translate(${9+i*8} 3)" d="M0 0H5L2 ${h}Z" fill="#a9ddff"/>`).join('')}
  </g>`).join('');
}
function showcase(item,accent){
  // Recess the back wall behind a bevel. Gold and white objects need a dark
  // backing even at the brightest phase of the evening lights.
  return `${box(-42,-43,84,84,'#0a1834',4)}
    ${box(-39,-40,78,77,'url(#window)',3)}
    <path d="M-39-40H39L30-29H-30Z" fill="#162540"/>
    <path d="M-39-40L-30-29V23L-39 36ZM39-40L30-29V23L39 36Z" fill="#20213f" opacity=".74"/>
    ${box(-30,-29,60,55,'#112442bb',2)}
    ${[-17,17].map(x=>group(x,-34,1,`<path d="M-6 0H6L18 54H-18Z" fill="url(#window)" opacity=".26"/>
      ${box(-8,-3,16,5,'#fffae4',2)}${pool(0,4,22,19)}`)).join('')}
    <path d="M-30 19H30L36 28H-36Z" fill="url(#window)"/>
    <ellipse cy="23" rx="25" ry="4" fill="#0c1739" opacity=".77"/>
    ${box(-36,26,72,9,'#152341',2)}${box(-36,26,72,3,accent,1)}
    ${group(0,-2,.83,item)}
    <path d="M-38-37H-22L-38-6ZM36-25V-7L14 29H4ZM37 1V10L27 28H21Z" fill="#e3ffff" opacity=".22"/>
    ${line('M-37-34V30M37-34V30','#9bd8f9',1.4)}
    ${box(-41,34,82,5,'url(#silver)',1)}${line('M-39 34H38','var(--tone0)',2.6)}
    ${bank(-40,35,29,5)}`;
}
function pavilion(i,x,y,scale,color){
  const depth=i===4?26:13;
  const medal=`<path d="M-23 -26H-6L11 3H-6ZM23 -26H6L-11 3H6Z" fill="#b52043" stroke="white" stroke-width="2"/>
    ${dot(0,8,16,'#713644')}${dot(0,7,14,'url(#gold)')}${group(0,7,.36,flake)}`;
  const exhibits=i===4?[icon('sign4',0,0,.74),medal]:[icon('sign3',0,0,.74),icon('sign2',0,0,.77)];
  return group(x,y,scale,shadow(151)+`
    ${box(-130,-138,260,135,'#112444',9)}
    ${exhibits.map((item,k)=>group(k?83:-83,-49,1,showcase(item,color)+box(-40,39,80,6,'#c3e0ff',3))).join('')}
    ${box(-33,-85,66,85,'url(#window)')}<circle class="glow" cy="-40" r="81" fill="url(#halo)"/>${line('M0 -82V0M-32 -64H32','#34405a',4)}
    ${box(-136,-136,272,42,'#152944',9)}${box(-137,-104,274,6,color,3)}
    <path d="M-142 -137L-114 ${-137-depth}H114L142 -137Z" fill="#dfedff"/>
    ${line('M-138 -136H138','#d4f2ff',9)}
    ${eaves(136,-137)}
    ${[-1,1].map(d=>group(d*88,-116,1,`<text text-anchor="middle" font-family="system-ui" font-weight="900" font-size="16" fill="#fff4d0">${i===4?(d<0?'ЗАЛ':'СЛАВЫ'):(d<0?'ФАН':'КЛУБ')}</text>`+many(6,k=>dot(k*13-32,7,1.7,k%2?color:'#ffdc87')))).join('')}
    ${box(-44,-171,88,86,color,22)}${box(-40,-167,80,78,'#0e2340',19)}${icon('sign'+i,0,-128,.88)}
    ${line('M-36 -2H36','#e3f6ff',6)}${line('M-40 4H40','#77a4ca',5)}
    ${entrance(0)}${bank(-138,8,78,12)}${bank(72,9,66,15)}
    ${[-1,1].map(d=>box(d*126-4,-93,8,87,'url(#silver)')).join('')}`);
}
// The six door ids are also the category keys used by the shop.
function equipmentStore(){
  const lettering=(x,y,size,color,text)=>`<text x="${x}" y="${y}" font-weight="900" font-size="${size}" fill="${color}" text-anchor="middle">${text}</text>`;
  const skate=`<path d="M-22 -25H-3L3 -7L21 1Q27 4 26 11H-23Z" fill="#152942" stroke="#e5faff" stroke-width="3"/>
    ${line('M-16 12V21M12 12V21M-23 21H22L26 18','#bdeefe',4)}${line('M-8 -12h8M-4 -6h8M0 0h8','white',2.8)}`;
  const puck=`<ellipse cy="6" rx="24" ry="11" fill="#091323"/>${box(-24,-5,48,12,'#152845')}<ellipse cy="-6" rx="24" ry="11" fill="#315375" stroke="#91edff" stroke-width="2"/>${group(0,-6,.27,flake)}`;
  const helmet=`<path d="M-24 5V-4A24 20 0 0 1 24 -4V1H3V17H-17Z" fill="#df243e" stroke="#fff" stroke-width="3"/>${line('M4 5H22V23H12L4 17M14 6V22M6 13H22','#d4efff',3)}${line('M-11 -14h14M-15 -8h11','#152847',3)}`;
  const glove=`<path d="M-17 13Q-37 -9 -25 -11L-17 -6V-22Q-12 -29 -6 -23Q0 -30 6 -23Q19 -29 20 -15L18 9L23 23L-19 26Z" fill="#db2449" stroke="#142744" stroke-width="3"/>
    ${line('M-6 -22V-8M6 -22V-8M-16 11L18 8','#10233c',4)}${line('M-11 18L14 16M-14 -4L14 -6','#fff1df',3)}`;
  const displays=[[helmet,icon('sign1',0,0,.68)],[glove,skate],[icon('sign0',0,0,.81),puck]];
  return group(174,606,1,shadow(158)+`
    <path d="M144 -428L165 -404V-19L144 0Z" fill="#10253c"/>
    ${box(-148,-429,296,429,'#122946',11)}
    ${box(-151,-423,302,50,'#c2223e',9)}
    ${lettering(0,-390,26,'white','ЭКИПИРОВКА')}
    ${line('M-150 -426H150','#e4f7ff',11)}${eaves(152,-426)}
    ${many(22,k=>dot(k*13-136,-378,2,'#ffdb91'))}
    ${displays.map((items,i)=>group(0,-309+i*122,1,`
      ${box(-137,-56,274,108,'#294666',6)}
      ${items.map((item,k)=>group(k?88:-88,-4,1.07,showcase(item,['#74dcff','#fa647b','#ffcd65'][i]))).join('')}
      ${i===2?`${box(-37,-44,74,91,'url(#window)')}<circle class="glow" r="58" fill="url(#halo)"/>${line('M0 -40V48M-36 -18H36','#31344a',4)}`:`<g>
        ${box(-36,-45,72,89,'url(#window)',5)}
        ${line('M-36-15H36M-36 15H36M-17-45V36M17-45V36','#183054',4)}
        <path d="M-36 36L35 1V13L-15 38Z" fill="#162b48"/>
        ${line('M-35 22L34-11M-26 19V30M31-9V6','#c0e8fb',2)}
      </g>`}
      ${box(-19,-40,38,31,'#0f294a',6)}${lettering(0,-16,23,'#ffedb2',3-i)}
      ${box(-151,40,302,18,'#112337',5)}${line('M-146 40H146','#e9f8ff',5)}${line('M-143 50H143',['#74dcff','#fa647b','#ffcd65'][i],4)}
    `)).join('')}
    ${box(-66,-5,132,7,'#cfeaff',3)}${box(-75,3,150,6,'#7daccf',3)}
    ${entrance(0)}
    ${bank(-136,10,61,13)}${bank(68,9,78,18)}
    ${icon('firTall',-143,15,.85)}${icon('firWide',145,25,.62)}`);
}
function garland(x,y,endX,endY,sag,count){
  const cord=line(`M${x} ${y}Q${(x+endX)/2} ${(y+endY)/2+2*sag} ${endX} ${endY}`,'#132849',2.4);
  let bulbs='',halos='';
  for(let i=1;i<=count;i++){
    const t=i/(count+1),bx=x+(endX-x)*t,by=y+(endY-y)*t+4*sag*t*(1-t);
    const color=i%7===0?'#82ffff':i%7===3?'#ff7562':'#fff7b3';
    bulbs+=box(bx-1.5,by-1,3,6,'#172740')+dot(bx,by+6,3.7,color)+dot(bx,by+5,1.6,'white');
    halos+=dot(bx,by+6,22,i%7===0?'url(#frostLight)':'url(#spill)');
  }
  return cord+`<g class="glow" opacity=".45">${halos}</g>`+bulbs;
}
const lights=garland(320,188,403,108,30,8)+garland(797,108,941,223,42,12)
  +garland(782,283,922,257,44,11)+garland(327,306,418,278,18,6);
const pool=(x,y,w,h,fill='spill')=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="url(#${fill})"/>`;
// Only polished ice catches sharp glints; snow scatters the light.
const reflections=`<g clip-path="url(#iceEdge)">${many(8,i=>{
  const x=600+(i-3.5)*31,cold=i===0||i===7;
  return pool(x,451,29,66+i%3*10,cold?'frostLight':'spill')+many(8,j=>{
    const w=4+(i*13+j*7)%18;
    return box(x-w/2+Math.sin(i+j*4)*5,441+j*8+3*Math.cos(i*j),w,2,cold?'#dbffff':'#fff7c3',1);
  });
})}</g>`;
const illumination=pool(600,375,218,57)+pool(1034,365,118,38)+pool(1010,641,148,50)
  +pool(174,612,153,41)+`<g opacity=".57">${reflections}</g>`;
byId('landscape').innerHTML=sky+ground+tracks+snowbanks+illumination+arena()+pavilion(3,1034,355,.94,'#4ffada')+lights+icon('firTall',1160,511,1.56)+'<g id="promenade"></g>'+icon('lamp',369,426)+icon('lamp',857,473);
byId('front').innerHTML=equipmentStore()+chimney(79,177)+pavilion(4,1010,630,1.08,'#f8c875')+[20,98,1110,1185].map((x,i)=>icon(i%2?'firTall':'firWide',x,773,[1.3,.86,1.12,1.36][i])).join('')+garland(338,494,351,594,20,7)+garland(842,578,878,487,19,6)+icon('lamp',351,709,1.22)+icon('lamp',842,693,1.22);
byId('night').innerHTML=box(0,0,1200,760,'url(#edge)')+
  [[600,325,234,97],[174,543,163,93],[1034,321,144,83],[1010,581,170,111],
   [351,630,86,92],[842,614,86,92],[418,302,65,68],[782,302,65,68],[369,361,65,65],[857,408,65,65]]
    .map(([x,y,w,h])=>pool(x,y,w,h,'aura')).join('');
// A parent and child share the distant path, behind the team coach.
const visitors=[
  {id:'parent',distant:true,gear:'parcel',coat:'#c53a46',hat:'#1e4066',route:[[752,397],[810,401],[895,382]],period:12,offset:.48,scale:.71},
  {id:'child',distant:true,gear:'scarf',coat:'#faab3d',hat:'#2f8d98',route:[[780,402],[838,406],[923,387]],period:12,offset:.48,scale:.52},
  {id:'fanLeft',gear:'scarf',coat:'#ec3347',hat:'#c80b30',route:[[166,735],[269,725],[310,711]],period:9,offset:.27},
  {id:'fanRight',gear:'scarf',coat:'#4171b7',hat:'#f6cb5e',scale:.91,route:[[1058,750],[962,749],[902,750]],period:11,offset:.55},
  {id:'captain',gear:'hockey',coat:'#f23242',hat:'#172942',route:[[399,465],[519,472],[638,469],[757,478]],period:18,offset:.09},
  {id:'runner',gear:'skates',coat:'#3362ae',hat:'#fff5c9',route:[[803,571],[699,552],[573,542],[487,544]],period:19,offset:.19},
  {id:'ski',gear:'skis',coat:'#f8b62a',hat:'#dc4939',route:[[801,684],[734,650],[661,617]],period:14,offset:.18},
  {id:'keeper',gear:'hockey',coat:'#158582',hat:'#115b74',route:[[390,730],[471,677],[545,634]],period:13,offset:.34},
  {id:'junior',gear:'skates',coat:'#b83978',hat:'#ef85aa',scale:.72,route:[[568,735],[610,724],[672,735]],period:9,offset:.04}
];
function person({gear,coat,hat,id,distant}){
  const navy='#112442',white='#f3fbff',dark='#0b1e32';
  const skin=id==='keeper'?'#c8865b':id==='parent'||id==='child'?'#c27c56':id==='fanLeft'?'#f4aa79':'#ffce98';
  const boot=(x,y)=>group(x,y,.82,`<path d="M-7 -7H4L6 2L14 5V11H-7Z" fill="${white}" stroke="${navy}" stroke-width="2"/>${line('M-2 -3H4M-1 1H5M-5 11v4M10 11v4M-8 16H13l3 -2',navy,2.2)}${line('M-8 17H13',white,1.5)}`);
  const props={
    parcel:`${line('M-22 -26Q-16 -41-10 -26',navy,3)}
      <path d="M-27-26H-6L-3-5H-30Z" fill="#f9e3c3" stroke="#102543" stroke-width="2"/>
      ${line('M-27-10H-6','#d62948',4)}${icon('locoBadge',-16,-19,.15)}`,
    scarf:`<path d="M-10 -47L-28 -41L-33 -46L-36 -38L-27 -32L-8 -39Z" fill="#d7123b" stroke="#961831" stroke-width="1.5"/>${line('M-26 -41L-24 -34M-20 -43L-18 -36',white,3)}`,
    hockey:`${line('M-28 -27L-6 -50L3 -27',navy,4)}${box(-36,-35,42,24,navy,8)}${box(-33,-32,35,6,'#385675',3)}${box(-36,-25,42,5,coat,2)}${line('M-27 -33V-12M-5 -33V-12','#d1e0e9',2)}${line('M-19 -25H-12',white,2)}`,
    skates:line('M-21 -24Q-14 -52 -5 -22',navy,2.2)+boot(-23,-24)+boot(-8,-20),
    skis:[-6,2].map((dx,i)=>line(`M${dx-4} -5l-9 -74q-1 -6 4 -9`,navy,7)+line(`M${dx-4} -5l-9 -74q-1 -6 4 -9`,i?'#f44444':'#ffcb40',4)+line(`M${dx-12} -72l1 6`,white,4)).join('')
  };
  const ski=gear==='skis',fan=gear==='scarf',stick=gear==='hockey';
  const captain=id==='captain', keeper=id==='keeper', kid=id==='junior';
  const fanFlag=id==='fanLeft', cocoa=id==='fanRight';
  const hair=keeper?'#3a2333':id==='runner'?'#994625':'#653328';
  const arm=(front)=>`<g class="arm">
    ${line('M7 -42L15 -32L19 -27',navy,13)}${line('M7 -42L15 -32L19 -27',coat,10)}
    ${line('M10 -33L17 -38',white,3)}${dot(19,-27,6,navy)}${dot(21,-29,2,'#a7cfff')}
    ${front&&fanFlag?`${line('M19 -21V-76',navy,3)}${dot(19,-76,3,'#ffd65d')}
      <path d="M20 -75Q36-80 53-71L46-62L51-53Q33-60 20-55Z" fill="#e51d3d" stroke="white" stroke-width="1.8"/><g transform="translate(36 -65)"><use class="fanBadge" href="#locoBadge" transform="scale(.22)"/></g>`:''}
    ${front&&cocoa?`${box(14,-42,12,15,'#bc522d',3)}${box(12,-44,16,4,white,2)}${line('M16 -36H24','#ffcd72',3)}`:''}
    </g>`;
  const outfit=keeper?`${box(-14,-46,29,24,'#195070',6)}${line('M-11 -42H12M-11 -34H13M-10 -26H12',coat,5)}`:
    captain?`${line('M-12 -27H12',white,4)}<text x="2" y="-32" font-size="12" font-weight="900" fill="white">C</text>`:
    `${line('M2 -44V-23',navy,2)}${line('M-10 -35L-6 -31M12 -35L8 -31',white,2)}`;
  const cap=captain?`<path d="M-17 -58Q-19-78 1-79Q17-79 19-62H-5V-54H-14Z" fill="#e9223b" stroke="${navy}" stroke-width="2"/>
    ${line('M-12 -64L-8 -70H1M7 -62H19V-51H15',white,2.5)}${dot(-9,-59,3,navy)}`:
    kid?`${line('M-12 -58Q-15 -80 2 -77Q17-76 16-61','#ffdb74',5)}${dot(-11,-59,8,navy)}${dot(-11,-59,6,hat)}${dot(-10,-59,3,white)}`:
    `<path d="M-17 -64Q-17 -84 -2 -83Q14 -83 17 -64Z" fill="${hat}" stroke="${navy}" stroke-width="2"/>
     ${line('M-11 -69Q-11 -75 -6 -78','#ffffff70',3)}${box(-18,-69,36,8,white,3)}${box(-17,-66,34,3,coat)}
     ${keeper?box(-16,-67,8,13,hat,3):dot(-3,-84,6,hat)+dot(-5,-86,2.3,white)}`;
  return `<g id="${id}"><ellipse rx="24" ry="5" opacity=".37" fill="#163358"/>
    <ellipse cy="1" rx="14" ry="3" opacity=".56" fill="#0c1939"/><g class="figure">
    ${[0,1].map(i=>`<g class="leg">${line('M0 -24L3 -14L0 -6',i?navy:'#273d61',10)}${box(-5,-10,11,7,hat,2)}${box(-6,-7,19,8,dark,3)}${distant?box(-6,-10,12,4,'#ffefcb',2):line('M-5 -1H12','#c3e6ff',2.4)}</g>`).join('')}
    ${ski?props.skis:''}
    <path d="M-15 -21L-13 -42Q-12 -53 3 -51Q14 -50 14 -40L16 -21Q0 -17-15 -21Z" fill="${coat}" stroke="${navy}" stroke-width="2"/>
    ${line('M-9 -41L-10 -24','#08162c45',6)}
    ${fan||kid?line('M-11-38Q0-35 12-38M-11-30Q0-27 12-30','#0a1b3640',2.5):''}
    ${line('M-10-41L-6-45M-9-40V-36','#eaffff78',2)}
    ${outfit}${line('M-12 -23Q0 -21 13 -23',white,2)}
    <g class="head">
      ${id==='runner'||kid?line('M-9 -60Q-25 -60-20 -41',hair,8)+dot(-20,-44,4,coat):''}
      ${box(-15,-73,32,27,hair,12)}${box(-8,-67,25,22,skin,9)}${dot(-8,-56,5,skin)}${dot(16,-56,3,skin)}
      ${keeper?`<path fill="${hair}" d="M-9 -55Q4-48 17-54V-46Q8-36-5-47Z"/>`:dot(4,-54,3,'#f08a72')}
      ${ski?box(-4,-63,23,11,navy,5)+line('M1 -60H13','#81f1ff',3):`<g class="eye">${dot(10,-59,2.5,navy)}${dot(10.8,-60,1,white)}</g>`}
      ${line('M8 -51q3 2 6 -1',keeper?white:'#843737',1.7)}${cap}
      ${kid||captain?'':line('M-11-67v3M-5-67v3M1-67v3M7-67v3M13-67v3','#09133252',1.5)}
      ${cocoa?line('M-6-60H4Q5-64 15-62Q19-54 10-54Q4-54 4-60',navy,1.7):''}
      ${id==='child'?dot(-11,-78,6,hat)+dot(10,-78,6,hat):''}
    </g>
    ${box(-14,-50,29,7,fan?'#d71336':navy,3)}${line('M1 -49v5M7 -49v5',white,2)}
    ${arm(true)}<g class="carry">${ski?'':props[gear]}</g><g transform="translate(-2 0) scale(-1 1)">${arm(false)}</g>
    ${stick?`<g class="stick">${line('M21 -68L23 -6L39 -10',dark,5)}${line('M21 -68L21 -59M27 -7L39 -10',white,4)}${dot(21,-29,6,navy)}</g>`:''}
    </g><g class="breath" fill="#e0f7ff">${dot(0,0,4,'#e0f7ff')}${dot(6,-2,5,'#e0f7ff')}</g></g>`;
}
byId('promenade').innerHTML=visitors.filter(v=>v.distant).map(person).join('');
byId('walkers').innerHTML=visitors.filter(v=>!v.distant).map(person).join('');
for(const v of visitors){
  v.node=byId(v.id);v.figure=v.node.querySelector('.figure');v.legs=v.node.querySelectorAll('.leg');
  v.arms=v.node.querySelectorAll('.arm');v.carry=v.node.querySelector('.carry');
  v.head=v.node.querySelector('.head');v.breath=v.node.querySelector('.breath');
  v.eye=v.node.querySelector('.eye');
  v.letter=v.node.querySelector('text');
  v.badge=v.node.querySelector('.fanBadge');
}
function walk(v,t){
  const phase=(t/v.period+v.offset)%2,distance=phase>1?2-phase:phase;
  const ease=Math.min(distance,1-distance);
  const ramp=.06;
  const offset=(ease<ramp?ease*ease/(2*ramp):ease-ramp/2)/(1-ramp);
  const progress=distance<.5?offset:1-offset;
  const p=progress*(v.route.length-1),j=Math.min(Math.floor(p),v.route.length-2);
  const [ax,ay]=v.route[j],[bx,by]=v.route[j+1],x=ax+(bx-ax)*(p-j),y=ay+(by-ay)*(p-j);
  const dir=(phase>1?-1:1)*Math.sign(bx-ax),s=(.79+(y-400)/800)*(v.scale??1);
  // Slow down at each end of a route. Keep held objects attached to the mitten.
  const stride=Math.min(1,ease/ramp);
  const kid=v.id==='junior',flag=v.id==='fanLeft',cup=v.id==='fanRight';
  const beat=t*(kid?8.2:v.id==='runner'?6.4:v.gear==='hockey'?4.4:5.2)+v.offset*22;
  const step=Math.sin(beat)*stride;
  const gesture=Math.max(0,Math.sin(t*1.25+v.offset*13))**4;
  const breath=(t*.42+v.offset*4)%1;
  v.node.setAttribute('transform',`translate(${x} ${y}) scale(${dir*s} ${s})`);
  if(v.badge)v.badge.setAttribute('transform',`scale(${dir*.22} .22)`);
  if(v.letter)v.letter.setAttribute('transform',dir<0?'translate(12 0) scale(-1 1)':'');
  v.figure.setAttribute('transform',`translate(0 ${-(kid?5:2.4)*step*step})`);
  v.legs.forEach((leg,i)=>leg.setAttribute('transform',`rotate(${(i?-1:1)*step*(kid?32:23)} 0 -23)`));
  v.arms.forEach((arm,i)=>{
    const angle=i?step*(kid?24:13):flag?8+gesture*(9+9*Math.sin(beat)):cup?-9-gesture*23:v.gear==='hockey'?0:-step*10;
    arm.setAttribute('transform',`rotate(${angle} 6 -42)`);
  });
  v.head.setAttribute('transform',`rotate(${step*3-gesture*(cup?-6:9)} 0 -48)`);
  if(v.eye)v.eye.setAttribute('opacity',(t+v.offset*17)%4.3<.12?0:1);
  v.breath.setAttribute('transform',`translate(${20+breath*17} ${-52-breath*12}) scale(${.55+breath})`);
  v.breath.setAttribute('opacity',.45*Math.sin(breath*Math.PI));
  v.carry.setAttribute('transform',`rotate(${step*(v.gear==='skates'?11:5)} -8 -40)`);
}
function reindeer(){
  const brown='#85442e';return `${line('M-11 0l-12 12M-8 1l-6 14M7 0l12 10M10 0l14 4',brown,3)}
  <ellipse rx="17" ry="8" fill="#ae6740"/>${line('M11 0L18 -14','#ae6740',10)}${line('M16 -16L9 -27L10 -32M12 -22L5 -24M17 -19L19 -28M19 -24L24 -29','#ffdf99',2.4)}
  ${box(13,-20,18,10,'#b97443',5)}${dot(28,-15,3,'#ff443f')}${dot(21,-17,1.5,'#121c39')}${line('M9 -9L17 -5','#ef3039',4)}${line('M-7 -6L-4 6','#ffd05f',3)}${line('M-15 -2L-20 -6','#fff4e6',4)}`;
}
function sleigh(){return `<g id="santa">
  ${line('M22 1Q66 20 96 -4Q120 12 156 -4','#fcd785',1.8)}
  ${[93,153].map(x=>group(x,0,.93,reindeer())).join('')}
  ${dot(-19,-9,17,'#a47238')}${dot(0,-10,14,'#f33437')}${dot(4,-25,10,'#fff')}${dot(7,-27,7,'#ffa973')}${dot(11,-23,3,'white')}
  <path d="M-7 -30Q-6 -47 -20 -38Q4 -52 13 -32Z" fill="#ff303a"/>${dot(-19,-38,4,'white')}${line('M-6 -30L13 -33','white',5)}${line('M6 -11L23 -15','#f33437',8)}${dot(24,-15,4,'#132744')}
  <path d="M-40 -14Q-18 1 24 -5L32 -14Q35 10 14 12H-18Q-34 6-40 -14Z" fill="#ef2739" stroke="#ffd772" stroke-width="3"/>
  ${line('M-15 12V18M15 12V18M-33 18H30q12 0 12 -9','#ffce67',3)}${dot(0,4,3,'#ffea85')}
  ${many(13,i=>dot(-45-i*7,3+Math.sin(i)*8,2.4-i*.14,'#ffedba'))}</g>`}
const weather=byId('snowfall');
// Sparse, larger crystals on the existing near layer; no per-flake animation.
weather.innerHTML=sleigh()+many(3,layer=>`<g id="drift${layer}" opacity="${.55+layer*.12}">${many(95-layer*23,i=>{
  const x=(i*769+layer*247)%1300-50,y=(i*i*37+i*733+layer*319)%760;
  return layer===2&&i%5===0?group(x,y,.2,flake):dot(x,y,.8+layer*.63+(i%5)*.17,'#f3fcff');
})}</g>`)+many(3,i=>`<use id="repeat${i}" href="#drift${i}"/>`);
const santa=byId('santa');
function bus(){return `<g id="bus">${shadow(110)}
  ${box(-106,-72,213,68,'#edf7ff',14)}${box(-106,-64,213,39,'#132740',9)}
  ${box(-102,-59,33,32,'url(#iceglass)',6)}
  ${many(7,i=>group(i*22-44,-56,1,box(0,0,19,22,'url(#window)',3)+dot(8,12,5,'#243e60')+box(3,15,12,7,'#243e60',3)))}
  ${box(-106,-24,213,15,'#c82338',3)}${box(-67,-60,17,51,'#153451',3)}${box(-65,-57,6,44,'#84b9cf')}${box(-57,-57,5,44,'#84b9cf')}
  <text x="21" y="-12" font-size="13" font-weight="950" text-anchor="middle" fill="white" letter-spacing="4">ЛОКО</text>
  ${icon('locoBadge',-21,-18,.26)}
  ${line('M-103 -47h-8v11','#122446',4)}${dot(-103,-17,4,'#fff4a6')}${dot(-107,-16,22,'url(#halo)')}
  ${[-78,64,87].map(x=>dot(x,-6,11,'#112039')+dot(x,-6,5,'#a7c0d4')).join('')}</g>`}
function chimney(x,y){return group(x,y,1,`${box(-8,-33,16,34,'url(#silver)')}${box(-10,-37,20,6,'#183152')}${box(-11,-39,22,4,'#f0faff',2)}
  <g class="steam">${many(6,()=>dot(0,0,8,'#dbf4ff'))}</g>`)}
const traffic=byId('traffic');
traffic.innerHTML=bus()+chimney(1106,218)+chimney(1100,455);
const steam=[...root.querySelectorAll('.steam circle')];
const flags=[...byId('landscape').querySelectorAll('.cloth')];
const customers=[...root.querySelectorAll('.customer')];
const glow=[...byId('landscape').parentNode.querySelectorAll('.glow')];
function animateSquare(t){
  const time=t%33;
  const coach=byId('bus');
  coach.style.display=time<19?'':'none';
  // Coast to the east entrance, wait for players, then continue across the forecourt.
  const x=time<5?868+470*(1-time/5)**2:868-1010*(Math.max(0,time-10)/9)**1.5;
  coach.setAttribute('transform',`translate(${x} 461) scale(.87)`);
  flags.forEach((flag,i)=>{
    const a=5*Math.sin(t*3.7+i), b=6*Math.cos(t*3.7+i);
    flag.setAttribute('d',`M0 0Q15 ${a-5} 28 1T59 ${b}l-9 11 9 13Q43 ${b+27} 28 26T0 25Z`);
  });
  customers.forEach((node,i)=>node.setAttribute('transform',`translate(${16*Math.sin(t*.62+i*2)} ${Math.abs(Math.sin(t*3+i))})`));
  glow.forEach((node,i)=>node.setAttribute('opacity',.4+.17*Math.sin(t*1.4+i)));
  steam.forEach((node,i)=>{
    const p=(t*.24+(i%6)/6+Math.floor(i/6)*.21)%1;
    node.setAttribute('transform',`translate(${p*26+Math.sin(p*9)*5} ${-40-p*66}) scale(${.56+1.55*p})`);
    node.setAttribute('opacity',.39*(1-p));
  });
}
const fireworks=byId('fireworks');
const bursts=[[300,86,0,'#ffd269'],[871,80,.48,'#75fff0'],[510,60,1.04,'#ffa1b1'],[733,75,1.65,'#fff19d'],[373,105,2.18,'#75f8ff'],[945,81,2.6,'#ffbb72']];
fireworks.innerHTML=bursts.map(([x,y,delay,color])=>`<g transform="translate(${x} ${y})"><g stroke="${color}" stroke-linecap="round">${many(23,i=>`<path transform="rotate(${360*i/23})" d="M0 ${18+i%5*4}V${44+i%5*6}m0 7v1" stroke-width="3.3"/>`)}</g></g>`).join('');
let celebration=-100;
function salute(){celebration=elapsed;drawFireworks(elapsed)}
function drawFireworks(t){
  const age=t-celebration;
  if(age>4.3){fireworks.style.display='none';return}
  fireworks.style.display='';
  bursts.forEach((burst,i)=>{
    const p=paused?.52:(age-burst[2])/1.55;
    const sparks=fireworks.children[i].firstElementChild;
    sparks.setAttribute('opacity',p<=0||p>=1?0:1-p*p);
    if(p>0&&p<1)sparks.setAttribute('transform',`translate(0 ${p*p*30}) scale(${1-(1-p)**3})`);
  });
}

function draw(t){
  animateSquare(t);drawFireworks(t);
  visitors.forEach(v=>walk(v,t));
  for(let i=0;i<3;i++){
    const dy=t*(21+i*18)%760,dx=Math.sin(t*.43+i)*22;
    byId('drift'+i).setAttribute('transform',`translate(${dx} ${dy})`);
    byId('repeat'+i).setAttribute('y',-760);
  }
  // The first flight starts after three seconds. Further flights are a minute apart.
  const time=t%60-3;
  santa.style.display=time>=0&&time<12?'':'none';
  santa.setAttribute('transform',`translate(${-200+time*132} ${58+Math.sin(time*1.55)*6}) scale(.94)`);
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let paused=reduced.matches,visible=false,elapsed=0,previous=null,frame;
// One minute of active time. The two discs travel opposite halves of the same
// ellipse; they fade below the skyline, never moving in front of the roofs.
const period=60;
const selector=root.querySelector('select');
const presets=[5,15,25,45];
let seconds=presets[0];
const sun=byId('sun'),moon=byId('moon'),stars=byId('stars'),night=byId('night');
const lightStops=[...root.querySelectorAll('#spill stop,#halo stop,#aura stop')]
  .map(stop=>[stop,Number(stop.getAttribute('stop-opacity')??1)]).filter(([,v])=>v);
const stops=[...root.querySelectorAll('#sky stop,#snow stop,#window stop')];
// Seconds, lamp power, stars, sky / snow / glazing / snowbanks and ice.
const keys=[
  [0,.78,.38,'524784 f18a92 ffd699  d2c5e1 8795c5 444e89  392843 ffb760 fff2af  ffdfcd c6cff9 879bcf 6678a4 aea5d1'],
  [5,.39,0,'80a9dd ffc49e fff3c3  fff3de c4cee9 859acc  392843 f2b589 ffeacd  fff9bd dce9ff b2cdf8 8bb4df 9cb7da'],
  [15,.09,0,'318ee5 94dcff ebfdff  f5fcff dceafa 94beec  23375c 82c6e5 cceeff  ffffff effaff c1e3ff 9bd6f7 adcdec'],
  [25,.73,.12,'67458b f88980 ffd784  eec1c6 998bc0 454779  392843 ffb760 fff2af  ffdaca c3c4f1 969bd7 7b78ba b7b9ec'],
  [31,.94,.62,'211e53 a04d80 ff9b72  9b8dbb 535692 262c58  392843 ffb760 fff2af  e0d5fc 9ca9dd 677bb7 454d88 878bc8'],
  [45,1,1,'03051c 101947 775795  465489 243568 080e2d  392843 ffb760 fff2af  adc9fc 6e93cb 385082 193462 5875b0'],
  [54,.97,.86,'16264c 4a5289 cc86a2  777eb0 414e86 1d2451  392843 ffb760 fff2af  bfcffa 869fd4 506699 334679 7284bd']
].map(([at,power,spark,palette])=>({at,power,spark,colors:palette.split(/ +/).map(hex=>parseInt(hex,16))}));
keys.push({...keys[0],at:period});
const smooth=x=>x*x*(3-2*x);
const fade=height=>smooth(Math.max(0,Math.min(1,(height+.14)/.48)));
const lastColors=[];
function paintSky(t){
  const angle=t*Math.PI*2/period;
  const dx=465*Math.cos(angle),height=Math.sin(angle),dy=96*height;
  sun.setAttribute('transform',`translate(${600-dx} ${130-dy})`);
  moon.setAttribute('transform',`translate(${600+dx} ${130+dy})`);
  sun.style.opacity=fade(height);
  moon.style.opacity=fade(-height);

  const k=keys.findIndex(key=>key.at>t);
  const a=keys[k-1],b=keys[k],u=smooth((t-a.at)/(b.at-a.at));
  const power=a.power+(b.power-a.power)*u;
  stars.style.opacity=a.spark+(b.spark-a.spark)*u;
  night.style.opacity=power;
  for(const [stop,v] of lightStops)stop.setAttribute('stop-opacity',v*power);
  // Avoid invalidating the whole scene for unchanged inherited snow colours.
  for(let i=0;i<a.colors.length;i++){
    const from=a.colors[i],to=b.colors[i];
    let value=0;
    for(let shift=0;shift<=16;shift+=8){
      const x=(from>>shift)&255,y=(to>>shift)&255;
      value|=Math.round(x+(y-x)*u)<<shift;
    }
    if(lastColors[i]===value)continue;
    lastColors[i]=value;
    const color='#'+value.toString(16).padStart(6,'0');
    if(i<stops.length)stops[i].setAttribute('stop-color',color);
    else host.style.setProperty('--tone'+(i-stops.length),color);
  }
}
selector.onchange=()=>{
  if(selector.value!=='auto'){
    seconds=presets[Number(selector.value)];
    paintSky(seconds);
  }
};
paintSky(seconds);
// Pointer activity can raise the browser's frame rate. Keep the square at
// the tested cadence, counting skipped time in the next painted frame.
const minFrameMs=32;
function tick(now){
  if(previous!==null&&now-previous<minFrameMs){
    frame=requestAnimationFrame(tick);
    return;
  }
  const dt=previous===null?0:Math.max(0,now-previous)/1000;
  previous=now;
  elapsed+=Math.min(.1,dt);
  if(selector.value==='auto'){
    seconds=(seconds+dt)%period;
    paintSky(seconds);
  }
  draw(elapsed);frame=requestAnimationFrame(tick);
}
function sync(){
  cancelAnimationFrame(frame);previous=null;
  pause.textContent=paused?'Оживить':'Пауза';pause.setAttribute('aria-pressed',String(paused));
  if(visible&&!document.hidden&&!paused)frame=requestAnimationFrame(tick);
}
pause.onclick=()=>{paused=!paused;sync()};
reduced.addEventListener('change',()=>{paused=reduced.matches;sync()});
document.addEventListener('visibilitychange',sync);
draw(0);sync();
return {arrival,show(){visible=true;sync()},hide(){visible=false;sync()},salute};
};
