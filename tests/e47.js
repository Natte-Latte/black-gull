const F=require('./e1.js');for(const k in F)delete F[k];
rep('index.html','<body>\n',`<body>
<div id="load" role="status" aria-label="Loading Black Gull">
  <canvas id="ldSky"></canvas><canvas class="ldBird"></canvas><canvas class="ldBird"></canvas><canvas class="ldBird"></canvas>
  <canvas id="ldSea1" class="ldSea"></canvas><canvas id="ldGlow"></canvas><div id="ldBoat"><canvas id="ldFlag"></canvas><canvas id="ldShip"></canvas></div><canvas id="ldSea2" class="ldSea"></canvas><canvas id="ldSea3" class="ldSea"></canvas>
  <div id="ldTop"><h1>Black Gull</h1><p>A pirate's life on the Spanish Main</p></div>
  <div id="ldLow"><p id="ldCap">Reading the charts</p><div id="ldRail"><u id="ldBar"></u></div></div>
</div>
<script src="load.js"></script>
`);
rep('index.html',`  <div id="title"><h1>Black Gull</h1><p>A pirate's life on the Spanish Main</p></div>\n`,'');
rep('game.js',"buildWorld(); GFX.init();","");
rep('game.js',"function boot(data) {\n  const h","let ready; const booted = new Promise(f => ready = f);\nasync function boot(data) {\n  await LOAD.step(.2, 'Drawing the coastlines'); buildWorld(); await LOAD.step(.45, 'Filling the sea'); GFX.init(); await LOAD.step(.6, 'Rigging your ship');\n  const h");
cut('game.js',"  setTimeout(() => $('#title').classList.add('gone')","  requestAnimationFrame(loop);","  ready(); await LOAD.step(.78, 'Waking the crew'); chartBase(2 * WS); await LOAD.step(.88, 'Raising the anchor'); try { view.draw(w); } catch (e) { console.error(e); } LOAD.done();\n");
rep('game.js',"(async () => { try { if (!window.claude?.use) return void await loadLoot();","(async () => { try { if (!window.claude?.use) { await booted; return void await loadLoot(); }");
rep('game.js',"snap = await ref.get();","snap = await ref.get(); await booted;");
const css=`
/* ---------- the loading screen ---------- */
#load { position: fixed; inset: 0; z-index: 50; overflow: hidden; background: #1c1638; transition: opacity .8s ease; }
#load.gone { opacity: 0; pointer-events: none; }
#load canvas { position: absolute; image-rendering: pixelated; display: block; visibility: hidden; } #load.on canvas { visibility: visible; }
#ldSky { left: 0; top: 0; width: 100vw; height: calc(var(--hz) + var(--u)); }
.ldSea { left: 0; width: calc(var(--u) * 256); will-change: transform; animation: ldSlide 26s linear infinite; }
#ldSea1 { top: calc(var(--hz) + var(--u)); height: calc(var(--u) * 20); } #ldSea2 { top: calc(var(--hz) + var(--u) * 11); height: calc(var(--u) * 26); animation-duration: 15s; } #ldSea3 { top: calc(var(--hz) + var(--u) * 21); height: 100vh; min-height: 50vh; object-fit: cover; object-position: top left; animation-duration: 9s; }
#ldGlow { left: calc(50% - var(--u) * 30); top: calc(var(--hz) + var(--u) * 2); width: calc(var(--u) * 60); height: calc(var(--u) * 34); opacity: .75; animation: ldGlow 1.8s steps(3) infinite alternate; }
#ldBoat { position: absolute; left: calc(50% - var(--u) * 36); top: calc(var(--hz) - var(--u) * 43); width: calc(var(--u) * 72); height: calc(var(--u) * 66); transform-origin: 50% 84%; animation: ldRock 4.6s ease-in-out infinite; will-change: transform; }
#ldShip { left: 0; top: 0; width: 100%; height: 100%; } #ldFlag { left: calc(var(--u) * 44); top: calc(var(--u) * 1); width: calc(var(--u) * 13); height: calc(var(--u) * 8); transform-origin: 0 50%; animation: ldFlag .9s steps(4) infinite alternate; }
.ldBird { width: calc(var(--u) * 9); height: calc(var(--u) * 5); left: 0; animation: ldFly 19s linear infinite; } .ldBird:nth-of-type(2) { top: calc(var(--hz) * .5); } .ldBird:nth-of-type(3) { top: calc(var(--hz) * .57); animation-delay: -3s; width: calc(var(--u) * 6); height: calc(var(--u) * 3.4); } .ldBird:nth-of-type(4) { top: calc(var(--hz) * .44); animation-delay: -11s; animation-duration: 24s; }
#ldTop { position: absolute; left: 0; right: 0; top: calc(var(--t) + 6vh); text-align: center; } #ldTop h1 { margin: 0; font-family: var(--fh); font-weight: 400; font-size: clamp(62px, 20vw, 118px); line-height: 1; color: var(--gold); text-shadow: 0 4px 0 #8a4a1c, 0 7px 0 var(--ink), 3px 0 0 var(--ink), -3px 0 0 var(--ink), 0 -3px 0 var(--ink); } #ldTop p { margin: 10px 0 0; font-size: 19px; color: #f4e4bc; text-shadow: 0 2px 0 var(--ink); }
#ldLow { position: absolute; left: 50%; bottom: calc(var(--b) + 7vh); width: min(78vw, 340px); transform: translateX(-50%); text-align: center; } #ldCap { margin: 0 0 8px; font-size: 19px; color: #f4e4bc; text-shadow: 0 2px 0 var(--ink), 2px 0 0 var(--ink), -2px 0 0 var(--ink); }
#ldRail { height: 20px; padding: 4px; box-sizing: border-box; background: #1a1422; box-shadow: 0 0 0 3px #8a5a34, 0 0 0 5px var(--ink), 0 6px 0 4px rgba(10, 6, 20, .5); overflow: hidden; } #ldBar { display: block; height: 100%; background: repeating-linear-gradient(90deg, transparent 0 14px, rgba(90, 40, 10, .35) 14px 16px), linear-gradient(#ffe08a 0 34%, #ffc23a 34% 68%, #d8923a 68%); transform: scaleX(.05); transform-origin: 0 50%; transition: transform .45s ease-out; will-change: transform; }
@keyframes ldSlide { to { transform: translateX(-50%); } }
@keyframes ldRock { 0%, 100% { transform: translateY(0) rotate(-2.2deg); } 50% { transform: translateY(calc(var(--u) * -2.4)) rotate(2.4deg); } }
@keyframes ldFlag { from { transform: skewY(-7deg) scaleX(1); } to { transform: skewY(8deg) scaleX(.86); } }
@keyframes ldFly { from { transform: translate(-12vw, 0); } 50% { transform: translate(50vw, calc(var(--u) * -4)); } to { transform: translate(112vw, 0); } }
@keyframes ldGlow { from { opacity: .45; } to { opacity: .85; } }
@media (max-height: 560px) { #ldTop { top: 2vh; } #ldTop h1 { font-size: 52px; } #ldTop p { display: none; } #ldLow { bottom: 3vh; } }
@media (prefers-reduced-motion: reduce) { #load canvas, #ldBoat { animation: none; } }
`;
require('fs').appendFileSync(process.env.HOME+'/bg/style.css',css);
save();
