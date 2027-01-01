/* Black Gull: walk the deck, take the wheel, chase merchant ships, fire broadsides, board for gold, dodge the navy, bank at your cove, buy bigger ships. */
const $ = q => document.querySelector(q), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const view = new View($('#c'), $('#t'));
const num = n => Math.round(n).toLocaleString('en-US'), gp = n => num(n) + ' gold', text = (e, s) => { if (e.textContent !== s) e.textContent = s; }, pick = a => a[Math.random() * a.length | 0];
// save.hands is your crew. An older save kept a smaller one in save.crew: it grows to fill the same share of the ship
const crewCap = () => berthCap(), crewN = () => Math.min(save.hands ?? Math.ceil(Math.min(1, (save.crew ?? 4) / (6 + tierOf(me.d) * 3)) * crewCap()), crewCap());
// ship parts: each one changes how you sail or fight. One of each kind at a time, and bigger ships have room for more kinds
const PARTS = [
  { id: 'long', slot: 'guns', name: 'Long nines', cost: 900, good: 'Your guns reach a third further.', bad: 'They take a little longer to load.' },
  { id: 'carron', slot: 'guns', name: 'Carronades', cost: 1400, good: 'Short, fat guns that hit half as hard again.', bad: 'You have to get in close.' },
  { id: 'double', slot: 'guns', name: 'Double battery', cost: 3500, good: 'A second, lighter volley follows every broadside.', bad: 'Slower to load.' },
  { id: 'ram', slot: 'bow', name: 'Iron ram', cost: 700, good: 'Sail straight into ships to smash them. The crash doesn\u2019t hurt you.' },
  { id: 'chaser', slot: 'bow', name: 'Bow chaser', cost: 1200, good: 'A gun at the bow fires by itself at whoever you chase in a fight.' },
  { id: 'harpoon', slot: 'bow', name: 'Harpoon', cost: 2200, good: 'New button: hook a ship ahead of you and drag her in.', act: 'HARPOON', cd: 12 },
  { id: 'studding', slot: 'sails', name: 'Racing sails', cost: 800, good: 'New button: a burst of speed to chase, dodge or escape. The crew need 45 seconds between bursts.', act: 'BURST', cd: 45 },
  { id: 'storm', slot: 'sails', name: 'Storm canvas', cost: 1300, good: 'You turn much faster, and storms push you along.' },
  { id: 'black', slot: 'sails', name: 'Black sails', cost: 1800, good: 'Frightened merchants give up much sooner.' },
  { id: 'carpenter', slot: 'deck', name: 'Carpenter\u2019s shop', cost: 1000, good: 'Your hull mends itself when nobody has hit you for a while.' },
  { id: 'surgeon', slot: 'deck', name: 'Surgeon\u2019s bay', cost: 1500, good: 'You are far tougher in boarding fights and never lose a sailor in one.' },
  { id: 'kegs', slot: 'deck', name: 'Powder kegs', cost: 1600, good: 'New button: drop a floating bomb behind you.', act: 'KEG', cd: 8 },
  { id: 'mortar', slot: 'deck', name: 'Mortar', cost: 4000, good: 'New button: lob a bomb at the nearest enemy, in any direction.', act: 'MORTAR', cd: 11 },
  { id: 'mermaid', slot: 'figure', name: 'Mermaid', win: 'Win a bounty by boarding her ship', good: 'Once each voyage, she saves you from sinking.' },
  { id: 'lion', slot: 'figure', name: 'Navy lion', win: 'Beat a navy frigate', good: 'Enemy guns hurt you a quarter less.' },
  { id: 'sun', slot: 'figure', name: 'Golden sun', win: 'Plunder a treasure galleon', good: 'A fifth more gold from every ship.' },
  { id: 'gull', slot: 'figure', name: 'Black gull', win: 'Dig up a buried treasure', good: 'Floating loot drifts to you from far away.' }
], PART = id => PARTS.find(p => p.id === id), SLOTS = [['guns', 'GUNS'], ['bow', 'BOW'], ['sails', 'SAILS'], ['deck', 'DECK']], mounts = () => [2, 3, 3, 4, 4, 4, 4][tierOf(me.d)];
function gear() { const g = save.gear || (save.gear = { own: [], fit: {} }); return g; }
const fitted = () => { const g = gear(), on = SLOTS.map(([k]) => g.fit[k]).filter(Boolean).slice(0, mounts()); if (g.fit.figure) on.push(g.fit.figure); return on; };
let fitNow = []; const has = id => fitNow.includes(id);
function refit() { fitNow = fitted(); tally(); { const s = dressed(me.d); me.skin = s === me.d ? null : s; } dressDeck(); }
function winPart(id) { const g = gear(); if (g.own.includes(id)) return; g.own.push(id); if (!g.fit.figure) g.fit.figure = id; refit(); keep(); setTimeout(() => { big('NEW FIGUREHEAD!', `${PART(id).name}. ${PART(id).good}`, 4); sfx('buy'); }, 2600); }
// the old star upgrades are paid back in full
// the War Galleon and the Man-o'-War were too big to run on a phone, and are gone from the yard. A save that had either is put right once: each one's price goes back in the bank, a captain aboard one moves to the frigate, and everything placed aboard them comes across (fleetIn, in bag.js)
const GONE = { galleon: { name: 'War Galleon', price: 120000 }, manowar: { name: 'Man-o\u2019-War', price: 300000 } };
function fleetFix(s) {
  const had = (s.fleet || []).filter(id => GONE[id]), moved = !!GONE[s.ship], left = Object.keys(s.put || {}).filter(id => GONE[id]); if (!had.length && !moved && !left.length) return;
  let back = had.reduce((a, id) => a + GONE[id].price, 0); s.fleet = (s.fleet || ['sloop']).filter(id => !GONE[id] && SHIPS.some(q => q.id === id)); if (!s.fleet.length) s.fleet = ['sloop'];
  if (moved) { if (!s.fleet.includes('frigate')) { s.fleet.push('frigate'); back = Math.max(0, back - SHIP('frigate').price); } s.ship = 'frigate'; s.hp = 1e9; } // she comes out of the yard sound
  s.bank = (s.bank || 0) + back; s.comeOver = [...(s.comeOver || []), ...left.flatMap(id => s.put[id] || [])]; for (const id of left) delete s.put[id];
  const t = s.tune || {}; if (moved && s.maxed) { const f = t.frigate || (t.frigate = {}), sum = Object.values(f).reduce((a, v) => a + v, 0); if (sum < 7) { t.frigate = { oak: 4, powder: 3 }; } } for (const id in GONE) delete t[id];
  const n = s.goneNote || (s.goneNote = { back: 0, moved: 0 }); n.back += back; n.moved = n.moved || (moved ? 1 : 0);
}
function swapOldUpgrades() { const o = save.up || {}; let back = 0; for (const k in o) for (let i = 0; i < o[k]; i++) back += [1000, 3500, 9000][i] || 0; save.up = {}; if (back) { save.bank += back; setTimeout(() => toast(`THE SHIPWRIGHT HAS NEW PARTS. YOUR OLD UPGRADES WERE PAID BACK: ${gp(back).toUpperCase()}`, 'good', 6), 3200); } }
const maxHp = () => Math.round(me.d.hp * K('hull')), holdBase = () => Math.round(me.d.hold * K('hold')), cofferCap = () => Math.round(me.d.hold * .2), holdCap = () => holdBase() + builds('coffer') * cofferCap(), spdK = () => (me.boost > 0 ? 1.75 : 1) * K('speed') * wetK();
const SHIP = id => SHIPS.find(s => s.id === id) || SHIPS[0], PORT = id => PORTS.find(p => p.id === id) || ISLES.find(p => p.id === id), tierOf = d => Math.max(0, SHIPS.indexOf(d));
const SAILS = ['SAILS FURLED', 'HALF SAIL', 'FULL SAIL'], SAILF = [0, .55, 1], KEY_LS = 'black-gull';
const angDiff = (a, b) => { let d = (b - a) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; return d; };
const dockH = p => Math.atan2(p.ly, p.lx); // docked with the shore to starboard, where the gangplank is
const start0 = () => ({ v: 3, bank: 0, gold: 0, fleet: ['sloop'], ship: 'sloop', x: HOME.x, y: HOME.y, h: dockH(HOME), hp: SHIPS[0].hp, wanted: 0, t: Date.now(), mute: 0, seen: 0, axe: 0, pick: 0, plundered: 0, sunk: 0, earned: 0, big: WS, docked: 'cove', course: 'story', cargo: {}, up: {}, tips: {}, hunt: null, job: null, crew: 4, st: { v: 3, ch: 0, phase: 'offer', base: 0 } });
function rescale(s) { const k = WS / (s.big || 1); if (k !== 1) for (const o of [s, s.hunt, s.st]) if (o && typeof o.x === 'number') { o.x *= k; o.y *= k; } s.big = WS; return s; } // a save from the smaller map: every place in it moves to where it is now
let save = start0(); // save.plain: the player chose the plainer picture
let hadSave = 0; try { const s = JSON.parse(localStorage.getItem(KEY_LS) || 'null'); if (s && s.v === 3) { save = { ...save, ...rescale(s) }; hadSave = 1; } } catch { /* storage is off: this visit still plays */ }
if (save.st?.v !== 3) save.st = { v: 3, ch: 0, phase: 'offer', base: 0 }; // the story was rewritten as one long race

let T = 0, last = 0, acc = 0, me, helm = false, D = null, bigT = 0, agroundT = 0, dock = null, saveT = 0, goldShow = save.gold, warned = {}, wheelA = 0, wheelHeld = false, rudIn = 0, reload = { '-1': 0, 1: 0 }, spawnT = 0, navyT = 30, rumourT = 150, stick = null, walkIn = [0, 0], mapOpen = false, battleT = 0;
const aimT = { '-1': null, 1: null };
const w = { T: 0, me: null, ships: [], pals: [], bergs: [], storms: [], foam: [], smoke: [], balls: [], fx: [], aim: null, lock: null, target: null, ring: null, dockR: .5, deck: null, kegs: [], loot: [], bombs: [], later: [], danger: [], who: null };
const keys = { left: 0, right: 0, up: 0, down: 0 };

function board() { fleetFix(save); { const p = ISLES.find(q => q.id === save.docked); if (p && isLand(save.x, save.y)) { const s = shoreSpot(p, save.x, save.y); save.x = s.x; save.y = s.y; save.h = dockH(s); } } const d = SHIP(save.ship); me = { x: save.x, y: save.y, h: save.h, u: 0, thr: 0, rud: 0, d, docked: save.docked, hp: save.hp }; w.me = me; swapOldUpgrades(); refit(); me.hp = Math.min(me.hp, maxHp()); w.kegs = []; w.loot = []; w.bombs = []; view.cam.x = me.x; view.cam.y = me.y; D = makeDeck(d); setAshore(!!me.docked); walkMode(true); view.cam.z = deckZoom(); view.cam.rot = me.h; makePals(); fleetIn(); }
const turnOf = () => me.d.turn * (has('storm') ? 1.3 : 1) * K('turn');
const shipR = s => shipPx(s.d) * .4 / me.d.zoom, shipHW = s => shipPx(s.d) * .5 / me.d.zoom * s.d.beam * 1.3 / s.d.len; // her half width on the chart, sails and all
// how far her side is from her middle in one direction on the chart: she is long and narrow, so a ball or a hull meets her where her side really is
function rimR(s, ux, uy) { const a = shipPx(s.d) * .47 / me.d.zoom, b = shipHW(s), c = ux * Math.sin(s.h) - uy * Math.cos(s.h), n = -ux * Math.cos(s.h) - uy * Math.sin(s.h); return a * b / (Math.hypot(b * c, a * n) || 1); }
const dockR = () => .3 + shipPx(me.d) / me.d.zoom * .35;
// v57: at the wheel the camera looks ahead of her, but never so far that any of her, or her bow wave, leaves the screen or goes under the wheel and the buttons. ox, oy: how far ahead it would look, on the chart; z: the camera's zoom
let aheadS = 1, aheadH = null, aheadW = 0; function aheadFit(ox, oy, z, dt = 1 / 60, raw = 0) {
  const P = shipPx(me.d), hw = shipHW(me) * me.d.zoom, W = view.W, H = view.H, R = uiBoxes(), fit = (v, lo, hi) => lo > hi ? (lo + hi) / 2 : clamp(v, lo, hi);
  const at = (h, ox, oy) => { const sh = Math.abs(Math.sin(h)), ch = Math.abs(Math.cos(h)), ex = sh * P * .64 + ch * hw + 8, eyD = ch * P * .42 + sh * hw * .75 + 8, eyU = eyD + P * .12; // she sits at the middle less the look-ahead: each side of her, with her masts above, inside the screen
    const px = fit(ox * z, ex + W * .02 - W / 2, W / 2 - W * .02 - ex), py = fit(oy * z, eyD + H * .02 - H / 2, H / 2 - H * .02 - eyU), under = (x, y) => { const l = W / 2 - x - ex, t = H / 2 - y - eyU, r = W / 2 - x + ex, b = H / 2 - y + eyD; let o = 0; for (const q of R) o += Math.max(0, Math.min(r, q[2]) - Math.max(l, q[0])) * Math.max(0, Math.min(b, q[3]) - Math.max(t, q[1])); return o; };
    let best = 1; if (R.length && under(px, py) > 0) { let bo = 1e12; best = 0; for (let m = 1; m >= 0; m -= .04) { const o = under(px * m, py * m); if (o < bo - .5) { bo = o; best = m; } if (!o) break; } if (!bo && best < 1) { let lo = best, hi = Math.min(1, best + .04); for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; if (under(px * m, py * m)) hi = m; else lo = m; } best = lo; } } // and out from under the wheel, the buttons and the panels: the look-ahead cut back just as far as that needs, or as far as helps where even the middle is crowded
    return [px, py, best]; };
  const [px, py, b0] = at(me.h, ox, oy); if (raw) return [px * b0 / z, py * b0 / z];
  if (aheadH != null) aheadW = lerp(aheadW, angDiff(aheadH, me.h) / Math.max(dt, .001), Math.min(1, dt * 8)); aheadH = me.h; const dh = clamp(aheadW * .9, -1.2, 1.2), c = Math.cos(dh), s = Math.sin(dh); // where she is turning, the camera also makes room for where her stern will be a moment from now
  const best = Math.abs(dh) > .02 ? Math.min(b0, at(me.h + dh, ox * c - oy * s, ox * s + oy * c)[2]) : b0;
  aheadS = lerp(aheadS, best, Math.min(1, dt * (best < aheadS ? 9 : 2))); return [px * Math.min(aheadS, 1) / z, py * Math.min(aheadS, 1) / z]; } // eased, quickly when she nears the buttons and slowly back, so the camera never jerks as she turns
// the wheel, the buttons and the panels over the sea at the wheel, in the view's pixels; read again when the screen changes, or once a second
let uiB = null;
function uiBoxes() { const now = performance.now(); if (uiB && uiB.k === view.fitKey && now - uiB.t < 1000) return uiB.r; const r = [], kx = view.W / (innerWidth || 1), ky = view.H / (fullH() || innerHeight || 1);
  for (const q of document.querySelectorAll('#helm > *, #left, #right, #course')) { if (q.hidden || !q.getBoundingClientRect) continue; const b = q.getBoundingClientRect(); if (b.width > 1 && b.height > 1) r.push([b.left * kx - 3, b.top * ky - 3, b.right * kx + 3, b.bottom * ky + 3]); }
  uiB = { t: now, k: view.fitKey, r }; return r; }
const deckZoom = () => me.d.zoom * D.g.L * PPM * DS / shipPx(me.d) * DECKK; // the world round her drawn a little bigger than her own deck, so she looks smaller in it

/* ---------- words on the screen ---------- */
function toast(t, cls = '', life = 2.6) { const box = $('#toasts'); while (box.children.length > 2) box.firstChild.remove(); const e = document.createElement('p'); e.className = cls; e.textContent = t; box.append(e); setTimeout(() => e.remove(), life * 1000); return e; }
function tip(k, t, life = 4) { save.tips = save.tips || {}; if (save.tips[k]) return; save.tips[k] = 1; toast(t, 'good', life); }
function once(k, t, cls, life, gap = 30) { if (warned[k] && T - warned[k] < gap) return; warned[k] = T; toast(t, cls, life); }
const tc = s => s.toLowerCase().replace(/(^|[\s(-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/ (Of|The|To|And|A) /g, m => m.toLowerCase());
function big(t, sm = '', len = 1.8) { const e = $('#big'); e.textContent = tc(t); if (sm) { const s = document.createElement('small'); s.textContent = sm; e.append(s); } bigT = len; }
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; }, btn = (s, f, c) => { const b = el('button', c, s); if (f) b.onclick = f; return b; };

/* ---------- your deck, and the cove ashore ---------- */
// words only carry on the deck they are spoken on
const sameDeck = c => !c.lv === !D.lv;
const LOW_TALK = ['Quieter down here, captain.', 'Mind yer head on the beams.', 'Just fetching something from the hold.', 'Smells like bilge again.', 'I\u2019ll be back on watch soon, captain.'];
const CREW_TALK = ['Wind’s freshening, captain.', 'We’d follow you anywhere, captain.', 'Could use a few more hands aboard.', 'Old Mags says you’ll go far.', 'This deck won’t scrub itself.', 'When do we get our share?', 'Crane’s men talk big in the tavern.'];
const TALK_TOWN = ['Fine weather for trade, captain.', 'Every town pays a different price for each cargo.', 'Sugar is cheap where they grow it.', 'Silk and spices fetch a fortune anywhere.', 'The governor forgives a lot, for a price.', 'They say the tavern keeper sells treasure maps.', 'Pirates? Here? I never saw any.', 'Our fort has twenty guns. Behave yourself.'];
const TALK = ['Merchant brigs carry the fattest purses.', 'Bank yer gold before ye chase more.', 'Saw a navy frigate off Nassau. Mind yerself.', 'Treasure galleons run between the Spanish towns.', 'Bigger ship, bigger hold, captain.', 'Wait till they sit in the gold band, then fire!', 'The rum here is half seawater.', 'Chain shot for the sails, lad. Then lay alongside and board.', 'The shipwright has a fine brigantine, if ye have the gold.', 'Stay out of range of the town forts.', 'Storms blow in from the east. Hold yer course.', 'Fair winds, captain!'];
function makeDeck(d, foe) {
  const g = shipGeo(d), items = deckItems(g, foe); if (!foe) { g.up = dress(); dressItems(g, items); deckProps(g, items, d); }
  for (const o of items) { o.px = o.x * PPM; o.y = -o.z * PPM; o.h = g.lv(o.z); if (!['mast', 'wheel', 'chest', 'part'].includes(o.k)) o.spr = itemPix(o.k, g, o); }
  const nd = { g, d, items, dress: g.up ? dressKey(g.up) : '', sp: deckPix(g, items), scenes: {}, cove: coveGeo(g), coveSpr: null, sceneId: '', mast: {}, wheelF: {}, chestF: {}, x: 1.6 * PPM, y: .5 * PPM, h: 0, dir: 0, v: 0, armed: true, near: null, ashore: false, path: null, goal: null, crew: [], npcs: [], tap: null, says: [], sails: 0 };
  nd.wheel = items.find(o => o.k === 'wheel'); nd.hatch = items.find(o => o.k === 'hatch');
  // the lower deck is built along with the main deck, right beneath it, so the stairs lead straight down into it
  if (g.hole) { const b = nd.bl = belowGeo(g), it = nd.bItems = belowItems(b, g); nd.bsp = belowPix(b); nd.bF = {}; nd.nCargo = it.filter(o => o.k === 'cargo').length; nd.lv = 0; nd.dn = 0;
    for (const o of it) { o.px = o.x * PPM; o.y = -o.z * PPM; if (['post', 'wall', 'table', 'bed', 'galley'].includes(o.k)) o.spr = belowItemPix(o.k, b, o); else if (o.k === 'lgun') o.spr = itemPix('gun', g, o); } }
  return nd;
}
const onShip = (x, y) => Math.abs(x / PPM) < D.g.hw(-y / PPM) + .2 && Math.abs(y / PPM) < D.g.L / 2;
// your crew on deck: gunners by the guns, a lookout at the bow, the rest about the ship's work
// the stairs: which deck you are on changes halfway down, and D.dn is how far down you are (0 on the main deck, 1 on the lower deck)
function stairsTick() { if (me.dressT !== D.raid) { me.dressT = D.raid; if (!D.raid) dressDeck(); } // whatever you won on her deck goes up once you are home
  if (!D.bl) return; const o = D.g.hole, x = D.x / PPM, z = -D.y / PPM, on = onStairs(o, x, z); if (on) D.lv = stairH(o, z) < -o.LH / 2 ? 1 : 0;
  const was = D.dn; D.dn = on || D.lv ? clamp(-D.h / o.LH, 0, 1) : 0; D.onSt = on;
  if (was < .9 && D.dn >= .9) { D.says = []; tip('below', 'BELOW DECKS: YOUR CABIN AND GOLD ARE AT THE STERN', 4); }
}
// a path to a spot on either deck, by way of the stairs when it is on the other one
function route(tx, ty, lv = D.lv || 0) {
  const G = q => q ? D.low : D.grid; if (lv === (D.lv || 0)) return findPath(D, D.x, D.y, tx, ty, G(lv));
  const o = D.g.hole, my = -(o.z0 + o.z1) / 2 * PPM, a = findPath(D, D.x, D.y, 0, my, G(D.lv)), b = findPath(D, 0, my, tx, ty, G(lv)); return a && b ? [...a, ...b] : null;
}
function takeStairs(lv) { const o = D.g.hole; D.goal = null; D.path = lv ? route(0, -(o.z0 - .9) * PPM, 1) : route(0, -(o.z1 + .5) * PPM, 0); sfx('tick'); }
// about a third of the crew sleeps below
function bunksSync() { if (!D.bItems) return; const b = D.bItems.filter(o => o.k === 'berth'); if (!b.length) return; let n = Math.min(b.length * 3, Math.ceil(crewN() / 3)); for (const o of b) o.men = 0; for (let i = 0; n > 0; i++, n--) b[(i * 5 + (i / b.length | 0)) % b.length].men++; for (const o of b) o.men = Math.min(3, o.men); }
function crewSync() {
  tally();
  save.hands ??= crewN(); if (D.boarding) { D.needSync = 1; return; } bunksSync();
  const n = Math.min(44, Math.ceil(crewN() * .75) + onDuty().length), guns = D.items.filter(o => o.k === 'gun').sort((a, b) => Math.abs(a.z) - Math.abs(b.z)), ng = Math.min(guns.length * 2, Math.floor(n * .4)), nests = n >= 8 ? Math.min(D.g.masts.length, Math.floor(n / 8)) : 0, quill = mateMan(), old = D.crew.filter(c => c.role !== 'mate'); D.crew = quill ? [quill] : [];
  for (let i = 0; i < n; i++) { const c = old[i] || { x: 0, y: 0, h: 0, dir: 0, v: 0, wait: 1 + i * .7, look: LOOKS[i % LOOKS.length], fresh: 1, quiet: 4 + i * 3 }; if (c.role === 'nest') c.fresh = 1; c.role = i < ng ? 'gun' : i === ng && n > 3 ? 'look' : i > ng && i <= ng + nests ? 'nest' : 'hand'; c.idle = c.role !== 'hand'; c.path = null;
    c.task = null; c.lv = 0; c.go = null; const m = i > ng + nests && onDuty()[i - ng - nests - 1]; c.mate = m || null; if (m) c.look = m.look; else if (OFFICERS.some(q => q.look === c.look)) c.look = LOOKS[i % LOOKS.length];
    if (c.role === 'gun') { const o = guns[i % guns.length], two = i >= guns.length ? 1 : 0; c.x = (o.x - o.side * (1.1 + two * .35)) * PPM; c.y = -(o.z + (two && behindWall(D.g, o.x - o.side * 1.45, o.z - .95) ? .95 : -.95 * two)) * PPM; c.dir = o.side > 0 ? 3 : 2; c.fresh = 0; c.x0g = c.x; c.y0g = c.y; }
    if (c.role === 'look') { const z = D.g.L / 2 - 2.6; c.x = 0; c.y = -z * PPM; c.dir = 1; c.fresh = 0; }
    if (c.role === 'nest') { const z = D.g.masts[i - ng - 1]; c.x = 0; c.y = -z * PPM + 1; c.h = D.g.mastH * .8 + .1; c.dir = i % 2 ? 0 : 3; c.fresh = 0; } // up in the crow's nest
    D.crew.push(c); }
  mateJoin(); if (D.grid) for (const c of D.crew) { if (c.role === 'nest' || c.role === 'mate') continue; let h = cellH(D.grid, ...cellOf(D.grid, c.x, c.y)); if (isNaN(h) && !c.fresh) { const q = nearOpen(D.grid, ...cellOf(D.grid, c.x, c.y), 16); if (q) { c.x = D.grid.x0 + (q[0] + .5) * CELL; c.y = D.grid.y0 + (q[1] + .5) * CELL; if (c.role === 'gun') { c.x0g = c.x; c.y0g = c.y; } h = cellH(D.grid, ...q); } } if (!isNaN(h)) c.h = h; if (c.fresh) { [c.x, c.y] = deckSpot(); c.fresh = 0; } }
}
const warm = { id: '', D: null, run: null };
function* shoreSteps(d, p) { const sc = { geo: coveGeo(d.g, p) }; yield; const s = coveGround(d.g, sc.geo, 1); yield; for (const _ of s.lift) yield; const gr = s.end(); yield; yield* gr.finish(); sc.ground = gr; yield; sc.props = sceneProps(d.g, sc.geo); yield; const F_ = view.nodeF || (view.nodeF = {}); for (const n of sc.geo.nodes) { const gone = nodeGone(sc.geo, n), k = n.k + n.v + gone; if (!F_[k]) { F_[k] = nodePix(n.k, n.v, gone); nodeShade(n.k, gone); yield; } } d.scenes[p.id] = sc; }
function shoreReady(id) { if (D.scenes[id]?.props) return; if (warm.id !== id || warm.D !== D) Object.assign(warm, { id, D, run: shoreSteps(D, PORT(id)) }); for (const _ of warm.run); warm.run = null; warm.id = ''; }
function warmShore() { // called once for every picture drawn
  if (me.docked || D.boarding || helm === null) return; if (warm.run && warm.D === D) { const t0 = performance.now(); do if (warm.run.next().done) { warm.run = null; warm.id = ''; break; } while (performance.now() - t0 < 2.5); return; } if ((warm.n = (warm.n || 0) + 1) % 20) return;
  let best = null, bd = dockR() + 1.6; for (const p of [...PORTS, ...ISLES]) { const d = Math.hypot((p.cx ?? p.x) - me.x, (p.cy ?? p.y) - me.y); if (d < bd && !D.scenes[p.id]?.props) { bd = d; best = p; } } if (best) Object.assign(warm, { id: best.id, D, run: shoreSteps(D, best) });
}
function setAshore(on) {
  D.inCave = 0; D.chop = null; D.ashore = on; if (on) { const p = PORT(me.docked) || HOME, sc = D.scenes[p.id] || (D.scenes[p.id] = { geo: coveGeo(D.g, p) }); if (!sc.ground) { sc.ground = coveGround(D.g, sc.geo); sc.props = sceneProps(D.g, sc.geo); } D.cove = sc.geo; D.coveSpr = { ground: sc.ground, props: sc.props }; if (D.sceneId !== p.id) { D.sceneId = p.id; D.npcs = []; } }
  syncBuilt(); if (!D.crew.length) crewSync(); if (on && !D.npcs.length) spawnNpcs();
  if (!on && !onShip(D.x, D.y)) { D.x = 1.2 * PPM; D.y = 0; D.path = null; }
  for (const c of D.crew) if (c.role !== 'nest' && c.role !== 'mate' && !c.lv) if (c.fresh || isNaN(cellH(D.grid, ...cellOf(D.grid, c.x, c.y)))) { [c.x, c.y] = deckSpot(); c.fresh = 0; c.path = null; }
}
function deckSpot() { const g = D.g; for (let n = 0; n < 40; n++) { const z = (Math.random() - .5) * g.L * .75, x = (Math.random() - .5) * 1.6 * g.iw(z), h = cellH(D.grid, ...cellOf(D.grid, x * PPM, -z * PPM)); if (!isNaN(h) && h === g.lv(z)) return [x * PPM, -z * PPM]; } return [0, 0]; }
function coveSpot() { const [x, z] = pick(D.cove.spots); return [(x + (Math.random() - .5) * 2) * PPM, -(z + (Math.random() - .5) * 2) * PPM]; }
const TOWNSFOLK = [['#d8b8d8', '#5a4a3a', '#5a3a28'], ['#a8c8e8', '#3a3a4a', '#3a2a22'], ['#e8dcc0', '#6a4a34', null], ['#c8d8a0', '#4a3a2a', '#2a2234'], ['#f0c8a0', '#5a4a6a', '#6a4430']].map(([shirt, pants, hat], i) => ({ shirt, pants, hat, band: '#c8963a', skin: ['#e8b088', '#c08860', '#8a5a3a', '#f0c8a0'][i % 4] }));
const SOLDIER = { shirt: '#c4282a', pants: '#f4f4f4', hat: '#1a1422', band: '#1a1422', skin: '#e8b088' };
function spawnNpcs() {
  const c = D.cove, at = (x, z) => [x * PPM, -z * PPM]; D.npcs = []; if (c.wild) return;
  const cast = Object.entries(CAST).find(([, v]) => v.port === (c.town ? c.port.id : 'cove')); if (cast) { const [k, v] = cast, [px, py] = at(c.town ? c.xw + 23.6 : c.xw + 24, c.town ? -17.4 : -1.2); D.npcs.push({ x: px, y: py, h: c.gy(px / PPM, -py / PPM), dir: 0, idle: 1, look: v.look, quiet: 99, story: k, soldier: 1 }); }
  if (c.town) { [[c.xw + 28.6, -1.9, 0], [c.xw + 31.4, -1.9, 0], [c.mouth - 2.2, c.cliff - 2.2, 0], [c.mouth + 2.2, c.cliff - 2.2, 0]].forEach(([x, z, dir]) => { const [px, py] = at(x, z); D.npcs.push({ x: px, y: py, h: c.hq, dir, idle: 1, look: SOLDIER, quiet: 99, soldier: 1 }); });
    for (let i = 0; i < 9; i++) { const [px, py] = at(...c.spots[(i * 4 + 2) % c.spots.length]); D.npcs.push({ x: px, y: py, h: c.hq, dir: 0, wait: Math.random() * 4, look: TOWNSFOLK[i % 5], quiet: 2 + i * 2, town: 1 }); } return; }
  [[c.xw + 9.2, -3, 3], [c.xw + 13.4, -3, 2], [c.xw + 11.3, -5.4, 1], [c.xw + 17.4, -.5, 0]].forEach(([x, z, dir], i) => { const [px, py] = at(x, z); D.npcs.push({ x: px, y: py, h: c.hq, dir, sit: 1, look: LOOKS[(i + 4) % 8], quiet: i * 3 }); });
  for (let i = 0; i < 6; i++) { const [px, py] = at(...c.spots[(i * 5 + 1) % c.spots.length]); D.npcs.push({ x: px, y: py, h: c.hq, dir: 0, wait: Math.random() * 4, look: LOOKS[(i + 1) % 8], quiet: 2 + i * 2 }); }
}
// your sailors wander the deck, go down the stairs and come back up. Gunners stroll too, and run back to their guns when there is trouble
function lowSpot() { const b = D.bl, bunk = D.bItems.filter(o => o.k === 'built'); if (bunk.length && Math.random() < .4) { const o = pick(bunk); return [(o.x - Math.sign(o.x || 1) * (o.r + .6)) * PPM, -o.z * PPM]; } for (let n = 0; n < 30; n++) { const z = lerp(b.cabZ + 1, b.L / 2 - 3, Math.random()), x = (Math.random() - .5) * 1.6 * b.iw(z); if (belowH(b, x, z) === b.fl && !isNaN(cellH(D.low, ...cellOf(D.low, x * PPM, -z * PPM)))) return [x * PPM, -z * PPM]; } return [0, -(b.hole.z0 - 1.5) * PPM]; }
function roam(c, dt) {
  if (c.role === 'mate') { mateRoam(c, dt); return; } if (c.task) { c.go = null; return; } if (c.role === 'nest') return; if (c.role === 'look') { if ((c.wait -= dt) <= 0) { c.wait = 2 + Math.random() * 4; c.dir = pick([1, 1, 2, 3]); } return; }
  const gun = c.role === 'gun', trouble = !me.docked && battleT > 0, away = gun && (c.lv || c.go || Math.hypot(c.x - c.x0g, c.y - c.y0g) > 6), o = D.g.hole, my = o ? -(o.z0 + o.z1) / 2 * PPM : 0, set = (x, y, G) => { D.pf = T; c.path = findPath(D, c.x, c.y, x, y, G) || null; };
  if (!c.path && D.pf !== T) {
    if (c.go === 'down') { c.lv = 1; c.go = 'below'; c.trips = 1 + (Math.random() * 3 | 0); set(...lowSpot(), D.low); c.wait = 1; }
    else if (c.go === 'up') { c.lv = 0; c.go = null; gun ? set(c.x0g, c.y0g) : set(...deckSpot()); c.wait = 1; }
    else { c.wait -= dt; c.working = !c.lv && !gun && c.job && c.wait > .8 && !c.drill && !trouble; c.kneel = c.working && c.jk !== 1; if (c.wait <= 0 || trouble && away) {
      if (c.go === 'below') { if (trouble && gun || c.trips-- <= 0) { c.go = 'up'; set(0, my, D.low); } else set(...lowSpot(), D.low); c.wait = 1.5 + Math.random() * 5; }
      else if (gun && (trouble || away)) { if (away) { set(c.x0g, c.y0g); c.home = 1; } c.wait = trouble ? 2 : 6 + Math.random() * 14; }
      else if (D.bl && Math.random() < (gun ? .4 : .38) && D.crew.filter(q => q.lv || q.go).length < Math.max(2, D.crew.length * .45)) { set(0, my); if (c.path) c.go = 'down'; c.wait = 1; }
      else { set(...deckSpot()); c.job = Math.random() < .5; c.jk = Math.random() * 4 | 0; c.drill = null; c.wait = 1 + Math.random() * (c.job ? 6 : 3.5); } } }
  }
  stepWalker(D, c, dt, (trouble && away || c.drill ? 3.6 : 2.1) * PPM); if (c.path) c.working = 0; if (c.arrived) { c.arrived = 0; if (c.home) { c.home = 0; c.dir = c.x0g > 0 ? 3 : 2; } }
}
function crewTick(c, dt, ashore) {
  if (c.task) return; if (c.sit || c.idle && !c.path) return; c.working = 0; if (!c.path) { c.wait -= dt; c.working = !ashore && c.wait > 1 && c.job && !c.drill; c.kneel = c.working && c.jk !== 1; if (c.wait <= 0) { c.job = Math.random() < .55; c.jk = Math.random() * 4 | 0; const [tx, ty] = ashore ? coveSpot() : deckSpot(); c.path = findPath(D, c.x, c.y, tx, ty); c.wait = 2 + Math.random() * 5; } }
  stepWalker(D, c, dt, (ashore ? 2.3 : 1.9) * PPM); c.arrived = 0;
}
const useSpot = o => o.k === 'built' ? o.b?.use || [o.x - Math.sign(o.x || 1) * (o.r + .7), o.z] : o.k === 'node' ? [o.x + (D.x / PPM > o.x ? 1 : -1) * 1.05, o.z - .25] : o.k === 'gold' ? [o.x + .2, o.z + 1.1] : o.k === 'wheel' ? [0, o.z - 1] : o.k === 'gun' ? [o.x - o.side * 1.1, o.z] : o.k === 'galley' ? [o.x, o.z - o.r - .6] : o.k === 'loot' ? [o.x, o.z - 1.1] : [o.x, o.z];
function goldChest() { pause('CAPTAIN\u2019S CHEST', [el('p', 'big', `${gp(save.gold)} aboard`), el('p', '', `She can carry ${gp(holdCap())}${builds('coffer') ? `, with ${builds('coffer')} gold chest${builds('coffer') > 1 ? 's' : ''} helping` : '. Build gold chests at a work bench to carry more'}. If she sinks, this gold goes with her.`), el('p', '', `${gp(save.bank)} is safe at Gull Cove, and there ${crates() === 1 ? 'is 1 crate' : `are ${crates()} crates`} of cargo in the hold.`)]); }
function useThing(o) { if (o.k === 'loot') { if (!foesUp() || lootNear() === o) lootView(o); else toast('DEAL WITH HER CREW FIRST', 'warn', 1.6); return; } if (o.k === 'node') { D.chop = o.n; D.chopT = .3; } else if (o.k === 'built') useBuilt(o); else if (o.k === 'hatch') takeStairs(1); else if (o.k === 'stairs') takeStairs(0); else if (o.k === 'gold') goldChest(); else if (o.k === 'wheel') takeHelm(); else if (o.k === 'mate') mateOrders(); else if (o.k === 'inn') innTalk(o.who); else if (o.k === 'mine') throughMouth(1); else if (o.k === 'tavern') enterInn(); else if (o.k === 'yard') { if (D.cove.town) townYard(); else yard(); } else if (o.k === 'cave') coveDrawer(); else if (o.k === 'market') market(); else if (o.k === 'governor') governor(); else if (o.k === 'talk') talk(o.who); else if (o.k === 'bell') drill(); else if (o.k === 'galley') stove(o); }
// gun drill: the bell sends every hand who isn't already at a gun running to one; beat your best time, and for five minutes the guns load faster
function drill() {
  if (D.drill) { sfx('bell'); return; } const guns = D.items.filter(o => o.k === 'gun').sort((a, b) => Math.abs(b.z) - Math.abs(a.z)), men = D.crew.filter(c => !c.lv && !c.go && !c.task && !c.sit && !c.idle && !['nest', 'mate', 'look', 'gun'].includes(c.role));
  sfx('bell'); setTimeout(() => sfx('bell'), 450); if (!guns.length || !men.length) { toast('EVERY HAND IS ALREADY AT A GUN', '', 2); return; }
  const st = []; for (let two = 0; two < 3; two++) for (const o of guns) st.push([(o.x - o.side * (1.1 + two * .5)) * PPM, -(o.z + (two === 1 ? .7 : two === 2 ? -.7 : 0)) * PPM]);
  for (const c of men) { let b = 0, bd = 1e9; st.forEach((p, i) => { const d = Math.hypot(p[0] - c.x, p[1] - c.y) + Math.floor(i / guns.length) * 40; if (p && d < bd) { bd = d; b = i; } }); const [x, y] = st[b]; st[b] = [1e9, 1e9]; c.drill = [x, y]; c.path = findPath(D, c.x, c.y, x, y); c.wait = 10 + Math.random() * 4; c.job = 0; c.working = 0; c.kneel = 0; } // each hand runs to the nearest free place at a gun
  D.drill = { t: 0, men }; toast('BEAT TO QUARTERS!', '', 1.6);
}
function drillTick(dt) {
  const q = D.drill; if (!q) return; q.t += dt; if (q.t < .5 || !(q.men.every(c => !c.path) || q.t > 30)) return; D.drill = null;
  const t = Math.round(q.t * 10) / 10, best = save.drill; save.drill = best ? Math.min(best, t) : t; me.drillUntil = w.T + 300; keep(); for (const c of q.men) c.drill = null;
  toast(`ALL HANDS AT QUARTERS IN ${t.toFixed(1)}s${best ? t < best ? ' · NEW BEST!' : ` · BEST ${best.toFixed(1)}s` : ''}`, 'good', 3.4); setTimeout(() => toast('GUNS LOAD FASTER FOR 5 MINUTES', '', 2.6), 900);
}
function walkTick(dt) {
  const k = [keys.right - keys.left + walkIn[0], keys.down - keys.up + walkIn[1]], m = Math.hypot(...k); D.stick = m > .15 && !reading && !mapOpen ? k : null; if (D.stick) D.goal = null;
  D.sails = me.docked ? 0 : me.thr; const wasX = D.x, wasY = D.y; stepWalker(D, D, dt, Math.max(52, 4.4 * PPM) * (D.onSt ? .42 : 1)); if (gliding() && !D.lv && !onShip(D.x, D.y)) { D.x = wasX; D.y = wasY; } stairsTick();
  chopTick(dt); buildTick(dt); drillTick(dt); if (D.arrived) { D.arrived = 0; const o = D.goal; D.goal = null; if (o) useThing(o); } if (D.tap) D.tap.t += dt;
  if (D.boarding) raidTick(dt);
  if (D.inCave === 2) { D.says = D.says.filter(b => (b.t -= dt) > 0); innTick(dt); return; }
  hands(dt); for (const c of D.crew) if (!c.ally) roam(c, dt); if (D.ashore) for (const c of D.npcs) crewTick(c, dt, true);
  D.says = D.says.filter(b => sameDeck(b.who) ? (b.t -= dt) > 0 : b.who.role === 'mate' && (b.wait = (b.wait || 0) + dt) < 20); // Quill keeps his news a little while for when you come up
  for (const c of D.crew) { c.quiet = (c.quiet ?? 6) - dt; if (c.quiet <= 0 && sameDeck(c) && !D.onSt && !c.task && !(D.raid && !D.raid.won) && !D.says.some(b => sameDeck(b.who)) && Math.hypot(c.x - D.x, c.y - D.y) < 2.4 * PPM) { const foe = w.ships.some(q => !q.sink && !q.looted && Math.hypot(q.x - me.x, q.y - me.y) < 2.5); D.says.push({ who: c, s: c.role === 'mate' ? mateLine() : (c.role === 'look' || c.role === 'nest') && foe ? 'Sail ho! Off the bow, captain!' : c.role === 'gun' ? pick(['Guns are loaded, captain.', 'Say the word and we fire!', 'Powder’s dry, captain.']) : c.mate ? `${c.mate.name}, ${c.mate.job.toLowerCase()}, at your service.` : hungry() ? 'We can’t work on empty bellies, captain.' : pick(D.lv ? LOW_TALK : CREW_TALK), t: 3.2 }); c.quiet = 18 + Math.random() * 12; } }
  D.trail = D.trail || []; if (D.ashore && w.who?.here && !D.lv && !D.inCave) { if ((D.trT = (D.trT || 0) - dt) <= 0) { D.trT = .7; const q = D.npcs.find(c => c.story === w.who.k); D.trail = q ? [[D.x, D.y], ...(findPath(D, D.x, D.y, q.x, q.y + PPM) || [])] : []; } } else D.trail = [];
  if (D.ashore) for (const c of D.npcs) { if (c.soldier) continue; c.quiet -= dt; if (c.quiet <= 0 && !D.lv && !D.says.length && Math.hypot(c.x - D.x, c.y - D.y) < 3 * PPM) { D.says.push({ who: c, s: pick(c.town ? TALK_TOWN : TALK), t: 3.6 }); c.quiet = 16 + Math.random() * 10; } }
  const xm = D.x / PPM, zm = -D.y / PPM; let near = null, nd = 1.6;
  if (D.lv) { const gold = D.bItems.find(q => q.k === 'gold'); const gd = Math.hypot(gold.x - xm, gold.z - zm); let nr = gd < 1.7 ? gold : null; { let b = nr ? gd : 1.9; for (const q of D.bItems) if (q.k === 'built' || q.k === 'galley') { const e = Math.hypot(q.x - xm, q.z - zm) - (q.k === 'galley' ? .5 : 0); if (e < b) { b = e; nr = q; } } } D.near = nr; return; }
  for (const o of D.items) { if (o.k !== 'gun' && o.k !== 'built') continue; const dd = Math.hypot(o.x - xm, o.z - zm) - (o.k === 'built' ? .6 : 0); if (dd < nd) { nd = dd; near = o; } }
  { const b = D.g.bell; if (b && !near && !D.ashore && !D.raid && !D.boarding && Math.hypot(b.x - xm, b.z + .9 - zm) < 1.3) near = { k: 'bell', label: D.drill ? 'ALL HANDS, MOVE!' : 'BEAT TO QUARTERS', x: b.x, z: b.z + .9 }; } // the ship's bell: ring it and see how fast your crew can reach the guns
  if (D.ashore) for (const d of D.cove.doors) { const dd = Math.hypot(d.x - xm, d.z - zm); if (dd < 2.2) near = d; }
  if (D.ashore) for (const c of D.npcs) if (c.story && Math.hypot(c.x - D.x, c.y - D.y) < 1.9 * PPM) near = { k: 'talk', who: c.story, label: `TALK TO ${CAST[c.story].name.toUpperCase()}`, x: c.x / PPM, z: -c.y / PPM - 1 };
  if (D.ashore && !near && !onShip(D.x, D.y)) { let b = 1.9; for (const n of D.cove.nodes) { const e = Math.hypot(n.x - xm, n.z - zm); if (e < b && !nodeGone(D.cove, n)) { b = e; near = { k: 'node', n, x: n.x, z: n.z }; } } }
  if (D.raid) near = lootNear() || (near?.k === 'built' ? near : null); if (!near && !D.build && !D.raid) { const c = mateMan(); if (c && Math.hypot(c.x / PPM - xm, -c.y / PPM - zm) < 1.7) near = { k: 'mate', label: `GIVE ${MATE.name.toUpperCase()} ORDERS` }; }
  D.near = near; caveTick(xm, zm); if (near?.k === 'node' && !D.chop && !D.path && !D.stick && !D.build && !D.boarding && D.tried !== near.n && (D.still = (D.still || 0) + dt) > .25) { D.chop = D.tried = near.n; D.chopT = .3; } else if (D.path || D.stick) { D.still = 0; D.tried = null; }
  const wh = D.wheel, sd = Math.hypot(xm - wh.x, zm - (wh.z - 1)); if (sd > 2.2) D.armed = true; if (D.armed && sd < .6 && !D.path) takeHelm();
}
// a tap on the deck or the cove: walk there, or to whatever you tapped, and use it
function tapAt(clientX, clientY) {
  const r = cv.getBoundingClientRect(), sx = (clientX - r.left) / r.width * view.W, sy = (clientY - r.top) / r.height * view.H, [ox, oy] = view.deckAt || view.at(me.x, me.y), P = (x, z, h) => [ox + x * PPM, oy - z * PPM * DS - h * DC * PPM];
  let best = null, bd = 1e9; if (D.inCave === 2) for (const p of D.cove.inn.folk) { if (p.go) continue; const px = ox + p.x, py = oy + p.y * DS - D.cove.hq * DC * PPM, e = Math.abs(sx - px) + Math.abs(sy - py + 10) * .5; if (Math.abs(sx - px) < 9 && sy > py - 27 && sy < py + 5 && e < bd) { bd = e; best = innThing(p); } }
  const quill = !D.lv && !D.boarding && !D.inCave && mateMan(); if (quill) { const px = ox + quill.x, py = oy + quill.y * DS - quill.h * DC * PPM; if (Math.abs(sx - px) < 7 && sy > py - 22 && sy < py + 4) { bd = 0; best = { k: 'mate', x: quill.x / PPM, z: -quill.y / PPM - 1.1, h: quill.h }; } }
  for (const o of D.lv ? D.bItems : D.raid ? [...D.items, ...D.raid.items] : D.items) { if (o.ax != null && o.k !== 'loot' || !['wheel', 'gun', 'loot', 'hatch', 'gold', 'stairs', 'built'].includes(o.k)) continue; const [px, py] = P(o.x, o.z, o.h || 0), d = Math.hypot(sx - px, (sy - (py - (o.k === 'hatch' || o.k === 'stairs' ? 0 : 7))) * .8); if (d < (o.k === 'wheel' || o.k === 'gold' || o.k === 'stairs' ? 16 : o.k === 'hatch' ? 13 : 11) && d < bd) { bd = d; best = o; } }
  if (D.ashore && !best && !D.lv) for (const c of D.npcs) { if (!c.story) continue; const px = ox + c.x, py = oy + c.y * DS - (c.h || 0) * DC * PPM; if (Math.abs(sx - px) < 10 && sy > py - 18 && sy < py + 4) best = { k: 'talk', who: c.story, x: c.x / PPM, z: -c.y / PPM - 1, h: c.h }; }
  if (D.ashore && !best && !D.lv) for (const d of D.cove.doors) { const [px, py] = P(d.x, d.z + 1.5, D.cove.gy(d.x, d.z)); if (Math.abs(sx - px) < (d.k === 'cave' ? 22 : 40) && sy > py - (d.k === 'cave' ? 40 : 60) && sy < py + 14) best = d; }
  if (D.ashore && !best && !D.lv) { let b = 1e9; for (const n of D.cove.nodes) { if (nodeGone(D.cove, n)) continue; const [px, py] = P(n.x, n.z, D.cove.gy(n.x, n.z)), tall = n.k === 'tree' || n.k === 'palm' || n.k === 'giant', up = n.k === 'giant' ? 90 : tall ? 50 : 12, wd = n.k === 'giant' ? 22 : tall ? 13 : 11; if (Math.abs(sx - px) < wd && sy > py - up - 6 && sy < py + 9) { const e = Math.abs(sx - px) + (py - sy > 0 ? (py - sy) * .3 : 0); if (e < b) { b = e; best = { k: 'node', n, x: n.x, z: n.z, h: D.cove.gy(n.x, n.z) }; } } } }
  const stairs = best?.k === 'hatch' || best?.k === 'stairs'; if (stairs) { takeStairs(best.k === 'hatch' ? 1 : 0); if (D.path?.length) { const [x, y] = D.path[D.path.length - 1]; D.tap = { x, y, h: best.k === 'hatch' ? D.bl.fl : 0, t: 0 }; } return; }
  let tx, ty, th; if (best) { const [x, z] = useSpot(best); tx = x * PPM; ty = -z * PPM; th = best.h ?? D.cove.gy(x, z); }
  else { const G = D.lv ? D.low : D.grid, x = sx - ox, fl = D.lv ? D.bl.fl : 0; for (let h = D.lv ? 0 : D.ashore && !D.inCave ? 5.5 : 2.2; h >= -2.8; h -= .05) { const y = (sy - oy + h * DC * PPM) / DS, ch = cellH(G, ...cellOf(G, x, y)); if (!isNaN(ch) && Math.abs(ch - h) < .07) { tx = x; ty = y; th = ch; break; } }
    if (tx == null) { tx = x; ty = (sy - oy + fl * DC * PPM) / DS; th = fl; } }
  const path = route(tx, ty); if (!path) { sfx('tick'); return; }
  D.path = path; D.goal = best; D.tap = { x: tx, y: ty, h: th, t: 0 }; if (!path.length) D.arrived = 1; sfx('tick');
}
function walkMode(on) { const tw0 = performance.now(), was = helm; walkMode0(on); if (was === on) TIMING.switched(on ? 'deck' : 'wheel', performance.now() - tw0); }
function walkMode0(on) { if (helm === on) view.keep(on ? 1 : -1, view.spot(me.x, me.y)); helm = !on; w.deck = on ? D : null; if (!!view.zoom !== on) view.size(on); document.body.classList.toggle('walking', on); $('#helm').hidden = on; $('#walk').hidden = !on; if (on) { me.rud = 0; rudIn = 0; wheelA = 0; } const c = view.cam; c.rot = on ? me.h : 0; c.z = on ? deckZoom() : me.d.zoom; c.x = me.x; c.y = me.y; }
function takeHelm() { if (helm || gliding()) return; endRaid(); D.lv = 0; D.dn = 0; const [x, z] = useSpot(D.wheel); D.x = x * PPM; D.y = -z * PPM; D.h = D.g.lv(z); D.dir = 1; D.path = null; D.goal = null; pilot.on = 0; pilot.done = 0; walkMode(false); sfx('bell'); if (save.seen === 0) { save.seen = 1; setTimeout(() => toast(document.body.classList.contains('keyed') ? 'PRESS W FOR MORE SAIL, A AND D TO STEER' : 'TAP MORE SAIL TO GET UNDER WAY', 'good', 4), 600); } }
function leaveHelm() { if (!helm) return; const [x, z] = useSpot(D.wheel); D.x = x * PPM; D.y = -z * PPM; D.h = D.g.lv(z); D.dir = 0; D.armed = false; D.path = null; walkMode(true); if (!me.docked && me.thr > 0) { pilot.sail = me.thr; pilotGo(w.target ? 'course' : 'hold', 1); } }
function makePals() { w.pals = []; for (const [dx, dy, i] of [[-.3, .08, 2], [.28, -.05, 1], [-.25, -.22, 1], [.3, .2, 0]]) { const x = HOME.x + dx, y = HOME.y + dy; if (w.pals.length < 2 && !isLand(x, y) && field(x, y) < 70) w.pals.push({ d: SHIPS[i], x, y, h: dx * 9 + dy * 5, u: 0, pal: 1, flag: '#1a1422' }); } palsClear(); }
// the friendly ships moored at Gull Cove lie clear of your berth there, however big your own ship has grown
function palsClear() { if (!me) return; for (const p of w.pals) { const need = shipR(me) + shipR(p) + .05, a0 = Math.atan2(p.y - HOME.y, p.x - HOME.x); if (Math.hypot(p.x - HOME.x, p.y - HOME.y) >= need && w.pals.every(q => q === p || Math.hypot(q.x - p.x, q.y - p.y) >= (shipR(q) + shipR(p)) * 1.35)) continue;
  out: for (let r = need; r < need + 1.5; r += .05) for (let i = 0; i < 24; i++) { const a = a0 + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * .26, x = HOME.x + Math.cos(a) * r, y = HOME.y + Math.sin(a) * r; if (isLand(x, y) || field(x, y) >= 70 || w.pals.some(q => q !== p && Math.hypot(q.x - x, q.y - y) < (shipR(q) + shipR(p)) * 1.35)) continue; p.x = x; p.y = y; break out; } } }

/* ---------- at the helm ---------- */
function setSail(v) { v = clamp(v, 0, 2); if (v === me.thr) return; me.thr = v; sfx('tick'); if (save.seen === 1 && v > 0) { save.seen = 2; setTimeout(() => toast('MERCHANT SHIPS SAIL THE LANES NEAR TOWNS. CHASE ONE AND FIRE YOUR GUNS', 'good', 5), 1500); } }
// with a sheet or the map open at the wheel, the mate keeps her on her heading and off the land until you look up
let minding = 0, liveView = null, chartT = 0;
function lookAway() {
  const away = reading || mapOpen; if (away) { D.goal = null; D.path = null; stick = null; D.stick = null; }
  if (away && helm && !me.docked && !D.boarding && me.thr > 0 && !pilot.on) { minding = 1; pilot.sail = me.thr; Object.assign(pilot, { on: 1, done: 0, tow: null, mode: 'hold', h: me.h, left: 1e9, slow: 0, aim: null, last: null }); }
  else if (!away && minding) { minding = 0; if (helm && pilot.on) { pilot.on = 0; me.thr = pilot.sail; } }
}
function step(dt) {
  lookAway();
  T += dt; w.T = T; const d = me.d;
  if (!wheelHeld) { rudIn = helm && !minding ? keys.right - keys.left : mateSteer(dt); wheelA = lerp(wheelA, rudIn * 2.6, Math.min(1, dt * 6)); }
  const inStorm = w.storms.find(s => Math.hypot(s.x - me.x, s.y - me.y) < s.r);
  if (!me.docked) {
    me.rud = lerp(me.rud, clamp(rudIn, -1, 1), Math.min(1, dt * 4));
    const calmSea = me.thr === 2 && battleT <= 0 && !w.ring && !inStorm && !D.boarding && field(me.x, me.y, S) < 26 && field(me.x + Math.sin(me.h) * 4, me.y - Math.cos(me.h) * 4) < 8 && field(me.x + Math.sin(me.h) * 2, me.y - Math.cos(me.h) * 2) < 8 && !w.ships.some(s => !s.sink && !s.looted && !s.pal && Math.hypot(s.x - me.x, s.y - me.y) < 2.2) && !w.bergs.some(b => Math.hypot(b.x - me.x, b.y - me.y) < 5);
    me.fair = clamp((me.fair || 0) + (calmSea ? dt * .4 : -dt * 1.4), 0, 1); const fair = 1 + me.fair * .5; // clear water all round: she picks up a fair wind, and loses it near land or another ship
    const want = SAILF[me.thr] * d.speed * fair * spdK() * (inStorm ? has('storm') ? 1.25 : .72 : 1) * (me.hp < maxHp() * .3 ? .75 : 1); me.u += clamp(want - me.u, -dt * d.speed * (me.u > d.speed * 1.1 ? 1.7 : .5), dt * d.speed * (.25 + 12 / d.len) * (me.boost > 0 ? 5 : 1));
    const grip = clamp(.3 + .7 * me.u / d.speed, 0, 1); me.h += turnOf() * (1 - .3 * (me.flood || 0)) * me.rud * dt * grip;
    const sx = Math.sin(me.h), sy = -Math.cos(me.h), wind = inStorm ? [.06, .025] : [0, 0], nx = me.x + (sx * me.u + wind[0]) * dt, ny = me.y + (sy * me.u + wind[1]) * dt, r = shipR(me);
    if (isLand(nx + sx * r, ny + sy * r) || isLand(nx, ny)) { if (pilot.on) me.u = 0; else aground(); } else { me.x = nx; me.y = ny; }
    for (const b of w.bergs) if (Math.hypot(b.x - me.x, b.y - me.y) < .16 + r * .6) { const a = Math.atan2(me.x - b.x, -(me.y - b.y)); me.x = b.x + Math.sin(a) * (.17 + r * .6); me.y = b.y - Math.cos(a) * (.17 + r * .6); if (agroundT <= 0) { me.u *= -.3; agroundT = 1.2; hurtMe(4); toast('ICEBERG!', 'warn'); } }
    if (inStorm) once('storm', 'STORM! HOLD YOUR COURSE', 'warn', 3);
    const R = dockR(); w.dockR = R; let ring = null, best = 1e9; for (const p of [...PORTS, ...ISLES]) { const dd = p.wild ? Math.max(.01, Math.hypot(p.cx - me.x, p.cy - me.y) - p.rad) : Math.hypot(p.x - me.x, p.y - me.y); if (dd < R && dd < best) { best = dd; ring = p; } } w.ring = ring;
    if (ring && !ring.home && !ring.wild) { if (save.wanted >= 2) once('fort' + ring.id, `${ring.name.toUpperCase()}'S FORT IS FIRING ON YOU! LOSE YOUR WANTED STARS FIRST`, 'warn', 3.5, 20); else tip('town', 'TAP DOCK TO VISIT THE TOWN: SELL CARGO, FIND JOBS IN THE TAVERN', 4.5); }
    forts(dt); dockSelf();
    save.x = me.x; save.y = me.y; save.h = me.h;
  } else { w.ring = null; quay(dt); }
  agroundT -= dt; reload[-1] -= dt; reload[1] -= dt; save.wanted = Math.max(0, save.wanted - dt / 120);
  lifeTick(dt); if (!helm) walkTick(dt);
  w.target = save.course === 'galleon' ? w.ships.find(s => s.prize && !s.sink) || null : save.course === 'hunt' ? save.hunt && { x: save.hunt.x, y: save.hunt.y, name: 'Treasure X', hunt: 1 } : save.course === 'job' ? save.job && (w.ships.find(s => s.mark && !s.sink) || PORT(save.job.near)) : save.course === 'story' ? storyTarget() : PORT(save.course) || null; if ((save.course === 'galleon' || save.course === 'hunt' || save.course === 'job' || save.course === 'story') && !w.target) save.course = '';
  jobs(); storyTick(); w.who = questWho(); w.now = T;
  balls(dt); battle(dt); ships(dt); wake_(dt); bergs(dt); storms(dt); WX.tick(dt, T); rumours(dt); battleT -= dt;
  w.aim = null; w.lock = null; aimT[-1] = aimT[1] = null;
  if (helm && !me.docked && (w.ships.some(s => !s.sink && !s.looted && !(s.struck && cutDown(s)) && Math.hypot(s.x - me.x, s.y - me.y) < 3.2) || reload[-1] > 0 || reload[1] > 0)) {
    w.aim = [-1, 1].map(side => ({ side, pts: arcPts(side), hot: !!(aimT[side] = arcTarget(side)), dead: dead(side, aimT[side]), load: clamp(1 - reload[side] / reloadMax(), 0, 1) })); w.lock = aimT[1] || aimT[-1];
    if (w.lock) tip('arc', `SHE'S IN THE GOLD BAND ON YOUR ${aimT[1] ? 'RIGHT' : 'LEFT'}. TAP ${aimT[1] ? 'FIRE ▶' : '◀ FIRE'}!`, 4.5); }
  if (!me.docked && !D.raid) for (const s of w.ships) if ((s.navy || s.guns) && !s.struck && !s.sink && Math.hypot(s.x - me.x, s.y - me.y) < 1.6 && !helm) once('danger', s.navy ? 'NAVY SHIP CLOSING! WALK TO THE WHEEL' : 'ARMED SHIP NEARBY!', 'warn', 3, 20);
}
function aground() { me.u *= -.25; if (agroundT <= 0) { agroundT = 1.4; sfx('thud'); hurtMe(3); toast('RAN AGROUND! TURN AWAY FROM THE SHORE', 'warn', 2.6); if (!calm) view.flash = .15; } }
function hurtMe(v) { if ((reading || mapOpen) && me.calmT > 6) { closeDrawer(); closeMap(); toast('TROUBLE ON DECK, CAPTAIN!', 'warn', 2.6); } v *= has('lion') ? .75 : 1; me.hp -= v; crack(v); me.calmT = 0; if (me.hp <= 0 && has('mermaid') && !me.saved) { me.saved = 1; me.holes = []; me.flood = 0; me.hp = Math.round(maxHp() * .3); big('THE MERMAID SAVES YOU!', 'Once each voyage. Get clear!', 2.6); sfx('buy'); } save.hp = me.hp; if (!calm) view.flash = Math.max(view.flash || 0, .12); if (me.hp <= 0) wrecked(); else if (me.hp < maxHp() * .3) once('lowhull', 'HULL BADLY DAMAGED! RUN FOR GULL COVE', 'warn', 3, 40); }

/* ---------- guns ---------- */
const ARC = 1.3, SHOTS = { round: ['ROUND SHOT', 'BREAKS HULLS'], chain: ['CHAIN SHOT', 'CUTS SAILS'], grape: ['GRAPESHOT', 'HITS CREW'] }, shot = () => SHOTS[save.shot] ? save.shot : 'round';
const reach = () => ARC * (has('long') ? 1.35 : has('carron') ? .75 : 1) * (shot() === 'grape' ? .8 : 1) * K('reach'), reloadMax = () => (w.T < (me.drillUntil || 0) ? .88 : 1) * (2 + tierOf(me.d) * .12) * (1.3 - .35 * crewN() / crewCap()) / loadK() * (has('long') ? 1.15 : has('double') ? 1.25 : 1);
// the band off each side where a broadside reaches
function arcPts(side, s = me, A = reach()) { const fx = Math.sin(s.h), fy = -Math.cos(s.h), rx = Math.cos(s.h) * side, ry = Math.sin(s.h) * side, l = shipPx(s.d) * .45 / me.d.zoom, w0 = shipR(s) * .45, P = (a, o) => [s.x + fx * a + rx * o, s.y + fy * a + ry * o]; return [P(-l, w0), P(l, w0), P(l + A * .45, A), P(-l - A * .45, A)]; }
function beam(side, s) { const fx = Math.sin(me.h), fy = -Math.cos(me.h), rx = Math.cos(me.h) * side, ry = Math.sin(me.h) * side, dx = s.x - me.x, dy = s.y - me.y; return [dx * rx + dy * ry, dx * fx + dy * fy]; }
function inArc(side, s) { const [out, along] = beam(side, s), l = shipPx(me.d) * .45 / me.d.zoom, R = shipR(s); return out > shipR(me) * .3 && out < reach() + R * .6 && Math.abs(along) < l + out * .45 + R * .6; }
const dead = (side, s) => !!s && inArc(side, s) && Math.abs(beam(side, s)[1]) < shipR(s) * .55 + .03; // square on your beam: a perfect broadside
function arcTarget(side) { let best = null, bd = 1e9; for (const s of w.ships) { if (s.sink || s.looted || s.struck && cutDown(s) || !inArc(side, s)) continue; const d = Math.hypot(s.x - me.x, s.y - me.y); if (d < bd) { bd = d; best = s; } } return best; }
function fire(s, side, isMe, light = 1) {
  const d = s.d, guns = isMe ? d.guns : s.guns, n = Math.min(guns, 8), perfect = isMe && dead(side, arcTarget(side)), dmg = 5 * guns / n * light * (isMe ? (has('carron') ? 1.5 : 1) * (perfect ? 1.3 : 1) * K('dmg') * (me.heavy ? 1.2 : 1) : s.dmgK || 1), kind = isMe ? shot() : 'round', fx = Math.sin(s.h), fy = -Math.cos(s.h), rx = Math.cos(s.h) * side, ry = Math.sin(s.h) * side, len = shipPx(d) * .5 / me.d.zoom, base = Math.atan2(ry, rx), tgt = isMe ? arcTarget(side) : s.mark0 || me;
  for (let i = 0; i < n; i++) { const o = (n === 1 ? 0 : i / (n - 1) - .5) * len * 1.1 - len * .1, x = s.x + fx * o + rx * len * .25, y = s.y + fy * o + ry * len * .25, sp = 2.1 + Math.random() * .3; let a = base + (Math.random() - .5) * .12;
    if (tgt) { const tt = Math.hypot(tgt.x - x, tgt.y - y) / sp, px = tgt.x + Math.sin(tgt.h) * tgt.u * tt, py = tgt.y - Math.cos(tgt.h) * tgt.u * tt; a = base + clamp(angDiff(base, Math.atan2(py - y, px - x)), -.6, .6) + (Math.random() - .5) * (isMe ? .1 : .26); }
    const vx = Math.cos(a), vy = Math.sin(a), delay = i * .06; w.balls.push({ x, y, vx: vx * sp + fx * s.u, vy: vy * sp + fy * s.u, t: -delay, life: (.55 + Math.random() * .1) * (isMe ? Math.max(.8, reach() / ARC) : 1), dmg, from: s, k: kind });
    w.fx.push({ k: 'flash', x, y, dx: rx, dy: ry, t: -delay, life: .18 }); for (let j = 0; j < 4; j++) w.smoke.push({ x: x + rx * (.03 + j * .035), y: y + ry * (.03 + j * .035), vx: rx * .1 / (j + 1), vy: ry * .1 / (j + 1), t: -delay, life: 1.4 + j * .35, r: 2 + j * .8, c: j ? '236,234,226' : '255,226,170' }); }
  if (perfect && light === 1) w.fx.push({ k: 'word', x: s.x, y: s.y, t: 0, life: 1.1, s: 'PERFECT BROADSIDE!', col: '#ffe88a' });
  const near = Math.hypot(s.x - me.x, s.y - me.y); if (near < 5) { sfx('boom'); setTimeout(() => sfx('boom'), 90); } battleT = 8;
  if (isMe) view.shake = Math.max(view.shake || 0, 2.2); else if (near < 2) { if (!calm) view.flash = .05; }
}
function fireMe(side) { if (me.docked || D.boarding || reload[side] > 0) return; reload[side] = reloadMax(); me.heavy = shot() === 'round' && have('shot') > 0 && !!arcTarget(side); if (me.heavy) take('shot', 1); fire(me, side, true); if (has('double')) w.later.push({ t: .5, f: () => fire(me, side, true, .5) }); if (!save.tips?.shots && save.plundered > 0) tip('shots', 'TAP THE SHOT BUTTON TO SWITCH: CHAIN CUTS SAILS, GRAPE HITS CREW', 5); }
function balls(dt) {
  for (const b of w.balls) { b.t += dt; if (b.t < 0) continue; b.x += b.vx * dt; b.y += b.vy * dt; if (b.hit) continue;
    const targets = b.from === me ? w.ships : [me]; for (const t of targets) { if (t.sink || t === b.from || t.pal) continue; const bd = Math.hypot(b.x - t.x, b.y - t.y); if (bd < shipR(t) * 1.25 && bd < rimR(t, (b.x - t.x) / (bd || 1), (b.y - t.y) / (bd || 1)) + .03) { b.hit = 1; b.t = b.life; const v = Math.hypot(b.vx, b.vy) || 1, rake = Math.abs((b.vx * Math.sin(t.h) - b.vy * Math.cos(t.h)) / v) > .82, dm = b.dmg * (rake ? t === me ? 1.25 : 1.5 : 1); hitFx(b.x, b.y, dm, t === me, b.k); if (rake && !(t.rakeT > T)) { t.rakeT = T + 1.5; w.fx.push({ k: 'word', x: t.x, y: t.y, t: 0, life: 1.1, s: t === me ? 'THEY RAKED YOU!' : 'RAKED!', col: t === me ? '#ff8a7a' : '#8fe8a0' }); } if (t === me) { hurtMe(dm); sfx('crack'); } else hitShip(t, dm, b.k); break; } }
    if (!b.hit && b.t >= b.life) { w.fx.push({ k: 'splash', x: b.x, y: b.y, t: 0, life: .8 }); if (Math.random() < .3) sfx('splash'); for (let i = 0; i < 5; i++) w.foam.push({ x: b.x + (Math.random() - .5) * .04, y: b.y + (Math.random() - .5) * .04, vx: 0, vy: 0, t: .8, life: .8, big: 1 }); } }
  w.balls = w.balls.filter(b => b.t < b.life);
  for (const f of w.fx) { f.t += dt; if (f.k === 'chip' && f.t > 0) { f.x += f.vx * dt; f.y += f.vy * dt; f.up += f.vu * dt; f.vu -= 40 * dt; } } w.fx = w.fx.filter(f => f.t < f.life); if (w.fx.length > 400) w.fx.splice(0, w.fx.length - 400);
}
function hitFx(x, y, dmg, onMe, k) {
  w.fx.push({ k: 'boom', x, y, t: 0, life: .5 }, { k: 'num', x, y, t: 0, life: 1.1, s: k === 'chain' ? 'SAILS' : k === 'grape' ? 'CREW' : `-${Math.round(dmg)}`, col: onMe ? '#ff6a5a' : k === 'chain' ? '#bfe8ff' : k === 'grape' ? '#ffb0a0' : '#ffc23a' });
  for (let i = 0; i < 7; i++) { const a = Math.random() * 6.283, v = .05 + Math.random() * .12; w.fx.push({ k: 'chip', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, up: 0, vu: 10 + Math.random() * 14, t: 0, life: .6 + Math.random() * .3, c: i % 3 ? '#8a5a34' : '#e8d0a0' }); }
  w.smoke.push({ x, y, t: 0, life: 1.1, r: 3, c: '70,60,60' }); if (onMe) view.shake = Math.max(view.shake || 0, 4);
}
function hitShip(s, dmg, k = 'round') {
  s.men = s.men ?? 1; s.rig = s.rig ?? 1; const p = dmg / s.max; s.angry = 1; if (s.guard) s.guard.angry = 1; for (const q of w.ships) if (q.guard === s) q.angry = 1; if (Math.random() < .4) sfx('crack');
  const down = cutDown(s); if (k === 'chain') { s.hp = Math.max(1, s.hp - dmg * .25); s.rig = Math.max(0, s.rig - p * 2); } else if (k === 'grape') { s.hp -= dmg * .2; s.men = Math.max(0, s.men - p * 1.5); } else { s.hp -= dmg; s.men = Math.max(0, s.men - p * .25); s.rig = Math.min(s.rig, Math.max(.4, s.rig - p * .2)); tip('chain', 'TAP THE SHOT BUTTON FOR CHAIN SHOT. IT CUTS HER SAILS, AND WITHOUT SAILS SHE STOPS', 5); }
  if (s.hp <= 0 && !s.sink) return sinkShip(s);
  const fear = has('black') ? 1.55 : 1, yields = s.navy ? s.men <= .15 : s.hp <= s.max * .38 * fear || s.men <= .28 * fear; const nm_ = (s.name || s.d.name).toUpperCase(); if (yields && !s.struck && !s.looted) { s.struck = 1; s.wind = null; s.flag = '#f4f4f4'; toast(cutDown(s) ? `THE ${nm_} GIVES UP!` : `THE ${nm_} STOPS FIGHTING AND RUNS! CUT HER SAILS WITH CHAIN SHOT`, 'good', 3.6); }
  if (!down && cutDown(s) && !s.looted) { if (!s.guns && !s.struck) { s.struck = 1; s.wind = null; s.flag = '#f4f4f4'; } w.fx.push({ k: 'word', x: s.x, y: s.y, t: 0, life: 1.6, s: 'SAILS CUT!', col: '#bfe8ff' }); sfx('crack'); toast(`THE ${nm_} IS DEAD IN THE WATER. SAIL ALONGSIDE AND BOARD HER`, 'good', 3.6); }
}
function sinkShip(s) {
  s.sink = .001; s.u = 0; s.wind = null; if (s.story) storyShipDone(s); if (s.mark && save.job) { takeGold(Math.round(save.job.reward / 2)); toast('BOUNTY SHIP SUNK: HALF THE REWARD PAID', 'good', 3); save.job = null; } const L = shipR(s);
  for (let i = 0; i < 7; i++) { const a = Math.random() * 6.283, q = Math.random() * L, x = s.x + Math.cos(a) * q, y = s.y + Math.sin(a) * q; w.fx.push({ k: 'boom', big: 1, x, y, t: -i * .16, life: .6 }); for (let j = 0; j < 3; j++) w.smoke.push({ x, y, vx: .02, vy: -.03, t: -i * .16, life: 2.4 + Math.random(), r: 3 + j, c: j ? '60,54,58' : '255,150,60' }); w.later.push({ t: i * .16, f: () => { if (Math.hypot(s.x - me.x, s.y - me.y) < 4) sfx(i % 2 ? 'boom' : 'crack'); } }); }
  if (Math.hypot(s.x - me.x, s.y - me.y) < 3) view.shake = Math.max(view.shake || 0, 6);
  if (s.navy) { winPart('lion'); save.wanted = Math.max(0, save.wanted - 1); } const g = s.looted ? 0 : s.navy ? Math.round(rnd(s.d.gold) * (1 + tierOf(me.d) * .5)) : Math.round(s.gold * .35), n = s.looted ? 1 : 3 + (s.d.masts > 2 ? 2 : 0);
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random(), q = L * (.5 + Math.random() * .9); w.loot.push({ x: s.x + Math.cos(a) * q, y: s.y + Math.sin(a) * q, k: i === n - 1 && !s.looted ? 'plank' : 'gold', gold: Math.ceil(g / Math.max(1, n - 1)), t: 45, ph: Math.random() * 6 }); }
  toast(s.navy ? `YOU SANK THE ${(s.name || s.d.name).toUpperCase()}! GRAB WHAT FLOATS` : s.looted ? 'SHE WENT DOWN' : `THE ${(s.name || s.d.name).toUpperCase()} WENT DOWN. GRAB WHAT FLOATS. TAKE A SHIP ALIVE FOR ALL HER GOLD`, s.navy ? 'good' : 'warn', 3.6); sfx('splash');
}
// things that happen in a moment, floating loot, powder kegs, mortar bombs and ships that collide
function battle(dt) {
  for (const q of w.later) if ((q.t -= dt) <= 0) q.f(); w.later = w.later.filter(q => q.t > 0); me.boost = Math.max(0, (me.boost || 0) - dt); me.calmT = (me.calmT || 0) + dt; for (const k in cool) cool[k] = Math.max(0, cool[k] - dt);
  if (has('carpenter') && me.calmT > 6 && me.hp < maxHp()) me.hp = Math.min(maxHp(), me.hp + maxHp() * .02 * dt);
  const pull = has('gull') ? 1.3 : .3; for (const o of w.loot) { o.t -= dt; const d = Math.hypot(me.x - o.x, me.y - o.y); if (me.docked) continue; if (d < shipR(me) + .07) { o.t = 0; if (o.k === 'plank') { gain('wood', 2, me.x, me.y); me.hp = Math.min(maxHp(), me.hp + maxHp() * .08); w.fx.push({ k: 'word', x: o.x, y: o.y, t: 0, life: 1, s: 'HULL MENDED', col: '#8fe8a0' }); sfx('tick'); } else if (o.gold) { const g = takeGold(o.gold); if (g) w.fx.push({ k: 'word', x: o.x, y: o.y, t: 0, life: 1, s: `+${g}`, col: '#ffc23a' }); sfx('coins'); } } else if (d < shipR(me) + pull) { o.x += (me.x - o.x) / d * dt * .55; o.y += (me.y - o.y) / d * dt * .55; } } w.loot = w.loot.filter(o => o.t > 0);
  for (const b of w.kegs) { b.t += dt; if (b.t < .8) continue; if (b.t > 25) { b.gone = 1; continue; } for (const s of b.foe ? [me] : w.ships) if (!s.sink && !s.looted && !s.docked && Math.hypot(s.x - b.x, s.y - b.y) < shipR(s) + .08) { b.gone = 1; blast(b.x, b.y, .32, b.dmg, b.foe); break; } } w.kegs = w.kegs.filter(b => !b.gone);
  for (const b of w.bombs) { b.t += dt; if (b.t >= b.life) blast(b.x, b.y, .3, b.dmg, false); } w.bombs = w.bombs.filter(b => b.t < b.life);
  if (me.hook) { const s = me.hook.s; me.hook.t -= dt; const d = Math.hypot(s.x - me.x, s.y - me.y); if (me.hook.t <= 0 || s.sink || s.looted || d > 4.2) me.hook = null; else if (d > (rimR(s, (me.x - s.x) / (d || 1), (me.y - s.y) / (d || 1)) + rimR(me, (s.x - me.x) / (d || 1), (s.y - me.y) / (d || 1))) * 1.25) { const q = dt * .55 / d; if (!isLand(s.x + (me.x - s.x) * q, s.y + (me.y - s.y) * q)) { s.x += (me.x - s.x) * q; s.y += (me.y - s.y) * q; } s.u = Math.min(s.u, .15); } }
  if (has('chaser') && helm && !me.docked && battleT > 0 && (me.chT = (me.chT || 0) - dt) <= 0) { const s = ahead(1.5, .4); if (s && !s.struck) { me.chT = 2.2; const a = Math.atan2(s.y - me.y, s.x - me.x), L = shipR(me), x = me.x + Math.cos(a) * L, y = me.y + Math.sin(a) * L; w.balls.push({ x, y, vx: Math.cos(a) * 2.4 + Math.sin(s.h) * s.u, vy: Math.sin(a) * 2.4 - Math.cos(s.h) * s.u, t: 0, life: .7, dmg: 7 + tierOf(me.d) * 4, from: me, k: 'round' }); w.fx.push({ k: 'flash', x, y, dx: Math.cos(a), dy: Math.sin(a), t: 0, life: .18 }); sfx('boom'); } }
  if (me.docked) { me.saved = 0; return; }
  // hulls meeting: both are pushed apart, and a hard knock does damage
  const all = [me, ...w.ships.filter(s => !s.sink)]; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .001, R = (rimR(a, dx / d, dy / d) + rimR(b, -dx / d, -dy / d)) * .95; if (d >= R || a === D.boarding || b === D.boarding) continue; const nx = dx / d, ny = dy / d, k = (R - d) * Math.min(1, dt * 8), ma = a.d.len, mb = b.d.len, move = (s, x, y) => { if (!isLand(s.x + x, s.y + y)) { s.x += x; s.y += y; } }; move(a, -nx * k * mb / (ma + mb), -ny * k * mb / (ma + mb)); move(b, nx * k * ma / (ma + mb), ny * k * ma / (ma + mb));
    if (i) continue; const rel = (Math.sin(a.h) * a.u - Math.sin(b.h) * b.u) * nx + (-Math.cos(a.h) * a.u + Math.cos(b.h) * b.u) * ny; if (rel < .22 || (b.bumpT || 0) > T) continue; b.bumpT = T + 1.2; const nose = Math.sin(a.h) * nx - Math.cos(a.h) * ny > .7, ram = has('ram') && nose, x = a.x + nx * shipR(a), y = a.y + ny * shipR(a); view.shake = Math.max(view.shake || 0, 5); sfx('thud'); sfx('crack'); battleT = 8;
    if (b.struck || b.looted) { a.u *= .5; continue; } const mine = ram ? 0 : rel * 13 * mb / ma, hers = rel * (ram ? (34 + tierOf(me.d) * 26) * (a.boost > 0 ? 1.3 : 1) : 12 * ma / mb); hitFx(x, y, hers, false); if (ram) w.fx.push({ k: 'word', x, y, t: 0, life: 1.1, s: 'RAMMED!', col: '#ffe88a' }); a.u *= ram ? .55 : .35; b.u *= .6; hitShip(b, hers); if (mine > 1) hurtMe(mine); if (me.docked) return; }
}
function ahead(R, cone) { let best = null, bd = R; for (const s of w.ships) { if (s.sink || s.looted) continue; const dx = s.x - me.x, dy = s.y - me.y, d = Math.hypot(dx, dy); if (d < bd && Math.abs(angDiff(me.h, Math.atan2(dx, -dy))) < cone) { bd = d; best = s; } } return best; }
function nearFoe(R) { let best = null, bd = R; for (const s of w.ships) { if (s.sink || s.looted || s.struck && cutDown(s)) continue; const d = Math.hypot(s.x - me.x, s.y - me.y) - (s.angry || s.navy ? .5 : 0); if (d < bd) { bd = d; best = s; } } return best; }
function blast(x, y, R, dmg, foe) { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; w.fx.push({ k: 'boom', big: 1, x: x + Math.cos(a) * R * .4, y: y + Math.sin(a) * R * .4, t: -i * .03, life: .6 }); w.smoke.push({ x: x + Math.cos(a) * R * .3, y: y + Math.sin(a) * R * .3, vx: Math.cos(a) * .08, vy: Math.sin(a) * .08, t: 0, life: 1.8, r: 4, c: i % 2 ? '70,60,60' : '255,170,80' }); } w.fx.push({ k: 'splash', x, y, t: 0, life: .9 }); sfx('boom'); battleT = 8; if (Math.hypot(x - me.x, y - me.y) < 2.5) view.shake = Math.max(view.shake || 0, 5);
  if (foe) { if (Math.hypot(me.x - x, me.y - y) < R + shipR(me) * .6) hurtMe(dmg); return; } for (const s of [...w.ships]) if (!s.sink && !s.looted && Math.hypot(s.x - x, s.y - y) < R + shipR(s) * .6) { hitFx(s.x, s.y, dmg, false); hitShip(s, dmg); } }
// the buttons that parts give you
const cool = {};
function useAct(id) { const p = PART(id); if (!p?.act || !has(id) || cool[id] > 0 || me.docked || !helm) return; const t = tierOf(me.d);
  if (id === 'studding') { me.boost = 3.2; if (me.thr < 2) setSail(2); sfx('splash'); } else if (id === 'kegs') { const L = shipR(me) + .1; w.kegs.push({ x: me.x - Math.sin(me.h) * L, y: me.y + Math.cos(me.h) * L, t: 0, dmg: 32 + t * 16 }); sfx('thud'); }
  else if (id === 'mortar') { const s = nearFoe(2.4); if (!s) { toast('NO ENEMY IN REACH OF THE MORTAR', '', 1.6); return; } const L = 1.1; w.bombs.push({ x0: me.x, y0: me.y, x: s.x + Math.sin(s.h) * s.u * L, y: s.y - Math.cos(s.h) * s.u * L, t: 0, life: L, dmg: 28 + t * 17 }); sfx('boom'); }
  else if (id === 'harpoon') { const s = ahead(3.2, .65); if (!s) { toast('POINT YOUR BOW AT A SHIP FIRST', '', 1.6); return; } me.hook = { s, t: 8 }; s.angry = 1; battleT = 8; sfx('clash'); }
  cool[id] = p.cd; }
const rnd = ([a, b]) => a + Math.random() * (b - a);
function takeGold(g, why) { const room = Math.max(0, holdCap() - save.gold), got = Math.min(g, room); save.gold += got; save.earned += got; if (got > 0) { $('#gold').classList.add('up'); setTimeout(() => $('#gold').classList.remove('up'), 900); } if (got < g) toast(`HOLD FULL! ${num(g - got)} GOLD LEFT BEHIND`, 'warn', 3); if (got < g && builds('coffer') < maxOf('coffer')) setTimeout(() => tip('coffer', 'BUILD GOLD CHESTS AT A WORK BENCH TO CARRY MORE', 5), 3200); keep(); return got; }
function lootShip(s) { // her strongbox is yours
  if (!s || s.looted) return; if (s.mark && save.job) takeGold(save.job.reward); if (s.mark) { winPart('mermaid'); save.job = null; if (save.course === 'job') save.course = 'cove'; setTimeout(() => toast('BOUNTY PAID!', 'good', 3), 800); } if (s.d.id === 'treasure') winPart('sun'); if (s.navy) winPart('lion'); s.looted = 1; s.prize = 0; s.leave = 2.5; s.wind = null; save.plundered++; save.wanted = Math.min(5, save.wanted + (s.d.id === 'treasure' ? 2 : 1)); big('STRONGBOX TAKEN!', `Plundered the ${s.name || s.d.name}`, 2.2);
  if (save.seen < 4) { save.seen = 4; setTimeout(() => toast('BRING YOUR GOLD HOME TO GULL COVE TO BANK IT', 'good', 4.5), 2500); } if (save.course === 'galleon') save.course = 'cove'; if (s.story) storyShipDone(s);
}

/* ---------- the other ships: prey that flees, the navy that hunts ---------- */
function spawnShip(kind, x, y, h) {
  const t = tierOf(me.d), L = threat(), d = kind === 'navy' ? NAVY : kind, hpk = 1 + L * (kind === 'navy' ? .14 : .12), max = Math.round(d.hp * hpk);
  return { d, x, y, h, u: d.speed * .7, hp: max, max, dmgK: kind === 'navy' ? .43 : .9, gold: Math.round(rnd(d.gold) * (1 + L * .25) * (1 + t * .3)), navy: kind === 'navy', guns: kind === 'navy' ? NAVY.guns + Math.floor(L * .7) : d.id === 'indiaman' ? 3 + Math.floor(L / 3) : d.id === 'treasure' ? 6 + Math.floor(L / 2) : d.id === 'cutter' ? 2 + Math.floor(L / 3) : d.id === 'mbrig' && L >= 1 ? 1 + Math.floor(L / 4) : 0, rl: 2 + Math.random() * 2, flag: d.flag, prize: d.id === 'treasure' ? 1 : 0 };
}
const CUTTER = { id: 'cutter', name: 'escort cutter', len: 26, beam: 6.5, deck: 2.4, hp: 55, gold: [80, 200], speed: .66, turn: 1.35, hull: '#3a4a5a', band: '#e8c23a', sail: '#f4ecd8', masts: 1, flag: '#d92a1c' };
function offscreen() { const vr = Math.max(view.W, view.H) / me.d.zoom * .6; for (let n = 0; n < 60; n++) { const a = Math.random() * 6.283, r = vr * (1.1 + Math.random() * .5), x = me.x + Math.cos(a) * r, y = me.y + Math.sin(a) * r; if (!isLand(x, y) && field(x, y) < 50 && !(isLand((x + me.x) / 2, (y + me.y) / 2) && n < 40) && Math.hypot(x - HOME.x, y - HOME.y) > 2) return [x, y]; } return null; }
function ships(dt) {
  const vr = Math.max(view.W, view.H) / me.d.zoom * .6, t = tierOf(me.d), busy = PORTS.reduce((a, p) => a + (p.home ? 0 : p.pax * Math.max(0, 1 - Math.hypot(p.x - me.x, p.y - me.y) / (12 * WS))), 0), want = Math.round(2 + Math.min(3, busy * 1.5));
  w.ships = w.ships.filter(s => !(s.sink >= 1) && (s.prize || s.story || Math.hypot(s.x - me.x, s.y - me.y) < vr * 2.8));
  spawnT -= dt; if (spawnT <= 0 && w.ships.filter(s => !s.navy && !s.prize).length < want) { spawnT = 2; const at = offscreen(); if (at) { const W8 = [[5, 3, 1, 0], [3, 4, 2, .5], [1, 3, 3, 1], [.5, 2, 3, 2]][Math.min(3, t)], sum = W8.reduce((a, b) => a + b); let k = Math.random() * sum, i = 0; while ((k -= W8[i]) > 0) i++; const s = spawnShip(PREY[i], at[0], at[1], Math.random() * 6.283); w.ships.push(s); if (i >= 2 && threat() >= 1.5 && Math.random() < .4 + threat() * .03) { const q = spawnShip(CUTTER, at[0] + .25, at[1] + .2, s.h); q.guard = s; q.flag = s.flag; w.ships.push(q); } } }
  navyT -= dt; if (save.wanted >= 2 && navyT <= 0 && w.ships.filter(s => s.navy && !s.sink).length < Math.floor(save.wanted / 2)) { navyT = 40 / save.wanted + 15; const at = offscreen(); if (at) { const s = spawnShip('navy', at[0], at[1], Math.atan2(me.x - at[0], -(me.y - at[1]))); w.ships.push(s); toast('A NAVY FRIGATE IS HUNTING YOU!', 'warn', 3.5); sfx('bell'); } }
  for (const s of w.ships) {
    if (s.sink) { s.sink += dt * .35; continue; }
    const dx = me.x - s.x, dy = me.y - s.y, dist = Math.hypot(dx, dy), toMe = Math.atan2(dx, -dy); let want = s.h, sp = s.d.speed;
    if (s === D.boarding) { s.u = 0; continue; } const still = cutDown(s) && !s.looted; if (still && s.struck) { s.u = Math.max(0, s.u - dt * .3); continue; }
    if (s.looted) { s.leave -= dt; if (s.leave > 0) { s.u = 0; continue; } want = toMe + Math.PI; sp *= .5; }
    else if (s.struck) want = toMe + Math.PI; // beaten, but she still has sails to run with
    else if (s.race) { want = Math.atan2(s.race.x - s.x, -(s.race.y - s.y)); if (Math.hypot(s.race.x - s.x, s.race.y - s.y) < .3) storyLost(s); }
    else if (s.flee) { want = toMe + Math.PI; }
    else if (s.raider && s.dash > 0) { s.dash -= dt; want = s.dashH; sp *= 1.75; }
    else if (s.navy || s.hunter || (s.guard && s.angry)) { // hold you on the beam, and now and then break off to come round again
      if (!s.cs) s.cs = Math.random() < .5 ? -1 : 1; s.brk = (s.brk ?? 9 + Math.random() * 6) - dt; if (s.brk < 0) { s.brk = 9 + Math.random() * 6; s.cs = -s.cs; }
      want = dist > 1.25 ? toMe : toMe + s.cs * (dist < .5 ? 2.1 : dist > .9 ? 1.05 : 1.5); if (dist < 1.1) sp *= .85;
      if (s.raider && !me.docked && dist < 1.7 && dist > .5 && (s.dashT = (s.dashT ?? 5) - dt) <= 0) { if (!s.dashW) { s.dashW = 1; w.fx.push({ k: 'word', x: s.x, y: s.y, t: 0, life: 1.1, s: 'SHE\u2019S CHARGING! TURN!', col: '#ff8a7a' }); sfx('bell'); } if (s.dashT <= -1) { s.dash = 1.7; s.dashT = 9; s.dashW = 0; s.dashH = Math.atan2(me.x + Math.sin(me.h) * me.u * .6 - s.x, -(me.y - Math.cos(me.h) * me.u * .6 - s.y)); } else { want = toMe; sp *= .4; } } }
    else if (s.guard) { if (s.guard.sink || s.guard.looted) s.angry = 1; const gx = s.guard.x + .3 * Math.cos(s.guard.h) - s.x, gy = s.guard.y + .3 * Math.sin(s.guard.h) - s.y, gd = Math.hypot(gx, gy); want = gd > .15 ? Math.atan2(gx, -gy) : s.guard.h; sp = gd > .15 ? sp : s.guard.u; if (dist < 1.3 && helm && !me.docked && save.wanted >= 1) s.angry = 1; }
    else if (s.prize && s.dest) { want = Math.atan2(s.dest.x - s.x, -(s.dest.y - s.y)); if (Math.hypot(s.dest.x - s.x, s.dest.y - s.y) < .8) { toast(`THE TREASURE GALLEON REACHED ${s.dest.name.toUpperCase()}`, 'warn', 3.5); s.sink = 1; continue; } if (dist < 2.2 && !me.docked) want = toMe + Math.PI * .6 * Math.sign(angDiff(toMe, s.h) || 1); }
    else if (dist < 2.4 && !me.docked && helm) want = toMe + Math.PI; // flee
    sp *= (.7 + .3 * s.hp / s.max) * (.25 + .75 * (s.rig ?? 1));
    // keep off the rocks
    const look = .7, ok = a => !isLand(s.x + Math.sin(a) * look, s.y - Math.cos(a) * look) && field(s.x + Math.sin(a) * look, s.y - Math.cos(a) * look) < 110; if (!ok(want)) { for (const off of [.5, -.5, 1, -1, 1.6, -1.6, 2.4, -2.4]) if (ok(want + off)) { want += off; break; } }
    if (!still) s.h += clamp(angDiff(s.h, want), -1, 1) * s.d.turn * .8 * dt; s.u = still ? Math.max(0, s.u - dt * .3) : lerp(s.u, sp, dt * .5); const nx = s.x + Math.sin(s.h) * s.u * dt, ny = s.y - Math.cos(s.h) * s.u * dt; if (!isLand(nx, ny)) { s.x = nx; s.y = ny; } else s.h += dt * 2;
    // guns: fire when you are off their beam
    // the band glows red for a second before she fires at the spot where you will be, so turn or change speed to dodge
    if (s.wind) { s.wind.t += dt; if (s.wind.t >= s.wind.n) { const q = s.wind; s.wind = null; s.mark0 = { x: q.x, y: q.y, h: 0, u: 0 }; fire(s, q.side, false); s.mark0 = null; } }
    else if (s.guns && !s.looted && !s.struck && (s.navy || s.angry) && !me.docked && !D.boarding) { s.rl -= dt * (.6 + .4 * (s.men ?? 1)); const rx = Math.cos(s.h), ry = Math.sin(s.h), dot = (dx * rx + dy * ry) / (dist || 1); if (s.rl <= 0 && dist < 1.15 && Math.abs(dot) > .82) { s.rl = s.navy ? 3 : 4.2; const n = 1.5, lead = n + dist / 2.2; s.wind = { side: Math.sign(dot), t: 0, n, x: me.x + Math.sin(me.h) * me.u * lead, y: me.y - Math.cos(me.h) * me.u * lead }; battleT = 8; tip('dodge', 'RED BAND: SHE IS ABOUT TO FIRE. TURN OR SLOW DOWN TO DODGE!', 5); } }
  }
  w.danger = w.ships.filter(s => s.wind && !s.sink && !s.struck).map(s => ({ pts: arcPts(s.wind.side, s, 1.25), k: s.wind.t / s.wind.n }));
  // boarding: a ship with her sails cut, close alongside
  w.boardable = !me.docked && !D.boarding ? w.ships.find(s => cutDown(s) && !s.looted && !s.sink && s.u < .1 && Math.hypot(s.x - me.x, s.y - me.y) < (shipR(s) + shipR(me)) * 1.6) : null;
}
// now and then a rumour of a treasure galleon on the move
function rumours(dt) {
  rumourT -= dt; if (rumourT > 0 || w.ships.some(s => s.prize && !s.sink)) return; rumourT = 240 + Math.random() * 120;
  const spain = ['portobelo', 'cartagena', 'veracruz', 'havana', 'sanjuan', 'santodomingo'].map(PORT), a = pick(spain); let b = pick(spain); while (b === a) b = pick(spain);
  const s = spawnShip(PREY[4], a.x, a.y, Math.atan2(b.x - a.x, -(b.y - a.y))); s.dest = b; s.gold = Math.round(s.gold); w.ships.push(s);
  const e = toast('', 'ticket', 7); e.append(el('b', '', 'RUMOUR'), `A treasure galleon has sailed from ${a.name} for ${b.name}. Tap to set course.`); e.onclick = () => { save.course = 'galleon'; e.remove(); toast('COURSE SET FOR THE TREASURE GALLEON', '', 2); }; sfx('bell');
}

/* ---------- the world going about its business ---------- */
function wake_(dt) {
  for (const s of [me, ...w.ships]) { if (s.sink || Math.abs(s.u) < .03 || Math.hypot(s.x - me.x, s.y - me.y) > 8) continue; const sx = Math.sin(s.h), sy = -Math.cos(s.h), len = shipPx(s.d) * .45 / view.cam.z, k = Math.abs(s.u) / s.d.speed, n = dt * (4 + 14 * k) * (s === me ? 1.4 : .6);
    for (let i = 0; i < n || Math.random() < n - i; i++) { const side = Math.random() < .5 ? -1 : 1, aft = 1, b = -len * (1 + Math.random() * .6), sp = (aft ? .2 : .6) * Math.abs(s.u) + .02; w.foam.push({ x: s.x + sx * b + sy * side * len * .12 * Math.random(), y: s.y + sy * b - sx * side * len * .12 * Math.random(), vx: aft ? 0 : -sy * side * sp, vy: aft ? 0 : sx * side * sp, t: 4, life: 4, wk: 1 }); } }
  for (const f of w.foam) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; } if (w.foam.length > 1400) w.foam.splice(0, w.foam.length - 1400); w.foam = w.foam.filter(f => f.t > 0);
  for (const p of w.smoke) { p.t += dt; if (p.t < 0) continue; p.x += (.03 + (p.vx || 0) * Math.exp(-p.t * 2)) * dt; p.y += (p.vy || 0) * Math.exp(-p.t * 2) * dt; } w.smoke = w.smoke.filter(p => p.t < p.life); if (w.smoke.length > 420) w.smoke.splice(0, w.smoke.length - 420);
  for (const s of [me, ...w.ships]) if (!s.sink && !s.struck && s.hp < (s === me ? maxHp() : s.max) * .35 && Math.random() < dt * 9 && Math.hypot(s.x - me.x, s.y - me.y) < 4) { const a = Math.random() * 6.283, q = shipR(s) * .5 * Math.random(); w.smoke.push({ x: s.x + Math.cos(a) * q, y: s.y + Math.sin(a) * q, vx: .02, vy: -.05, t: 0, life: Math.random() < .4 ? .5 : 1.6, r: 2, c: Math.random() < .4 ? '255,150,50' : '60,54,58' }); }
}
function bergs(dt) {
  if (!w.bergs.length) { const R = rng(31); for (let i = 0; i < 26; i++) w.bergs.push(spawnBerg(R, i)); }
  w.bergs.forEach((b, i) => { b.x += .006 * dt; b.y += .012 * dt; if (b.y > (LAT1 - 38.5) * WS || isLand(b.x, b.y)) w.bergs[i] = spawnBerg(Math.random, b.k); });
}
function spawnBerg(R, k) { for (let n = 0; n < 50; n++) { const [x, y] = toXY(-56 + R() * 12, 42 + R() * 8); if (!isLand(x, y) && field(x, y) < 40) return { x, y, k: k % 4 }; } return { x: 55 * WS, y: 20 * WS, k: 0 }; }
function spawnStorm(R, k, west) { const [x, y] = toXY(west ? -90 + R() * 10 : -88 + R() * 70, 12 + R() * 30); return { x, y, r: 2 + R() * 2.4, k, flash: 0 }; }
function storms(dt) {
  if (!w.storms.length) { const R = rng(77); for (let i = 0; i < 14; i++) w.storms.push(spawnStorm(R, i)); }
  w.storms.forEach((s, i) => { s.x += .05 * dt; s.y -= .016 * dt; s.flash = Math.max(0, s.flash - dt * 3); if (Math.random() < dt * .25) { s.flash = 1; if (Math.hypot(s.x - me.x, s.y - me.y) < s.r + 3) sfx('thud'); } if (s.x > toXY(-15, 0)[0] || s.y < 5 * WS) w.storms[i] = spawnStorm(Math.random, s.k, 1); });
}

/* ---------- the cove: bank, repair, the shipwright ---------- */
/* Coming in: the deck view opens with the berth still ahead, and she sails up to it bow first along the shore, easing in to the quay as she loses way. The view works out where the shore is from how far she still has to go, so land and water slide by together */
const GLIDE = 3.4, gliding = () => !!me.docked && !!dock && !dock.on;
function dockAt() {
  if (me.docked || D.lv || D.build || !w.ring || (!w.ring.home && !w.ring.wild && save.wanted >= 2)) return; const p = w.ring.wild ? shoreSpot(w.ring, me.x, me.y) : w.ring; shoreReady(p.id); if (!helm) view.keep(0);
  me.thr = 0; me.rud = 0; pilot.on = 0; pilot.dock = 0; me.h = save.h = dockH(p); me.docked = save.docked = p.id; save.in = ''; palsClear(); save.x = p.x; save.y = p.y; dock = { p, t: 0, L: Math.min(330, view.H * .75) }; glide(0); D.path = null; D.goal = null; setAshore(true); if (helm) leaveHelm(); const c = view.cam; c.x = me.x; c.y = me.y; c.rot = me.h; sfx('splash'); keep();
}
function glide(q) { const z = deckZoom(), k = (1 - q) ** 1.8, a = 30 * (1 - q) ** 2.4 / z, b = dock.L * k / z, p = dock.p; me.x = p.x - Math.cos(me.h) * a - Math.sin(me.h) * b; me.y = p.y - Math.sin(me.h) * a + Math.cos(me.h) * b; me.u = me.d.speed * .8 * (1 - q) ** 1.1; }
// the game can be closed between tying up and coming ashore. Then the arrival, with its gold for the cave, still happens when it is opened again
const tiedUp = () => me.docked ? { p: PORT(me.docked) || HOME, t: 9, L: 330, on: me.docked === 'cove' && save.in !== 'cove' ? 0 : 1 } : null;
let coveNews = [];
function quay(dt) {
  if (!dock) dock = { p: PORT(me.docked) || HOME, t: 9, on: 1 }; dock.t += dt;
  if (!dock.on) { glide(Math.min(1, dock.t / GLIDE)); if (D.path?.length && !onShip(...D.path[D.path.length - 1])) { D.path = null; D.goal = null; } if (dock.t >= GLIDE) arrived(); return; } me.u = 0;
  if (helm && me.thr > 0) castOff();
}
function arrived() {
  dock.on = 1; me.u = 0; coveNews = []; const p = dock.p; save.in = me.docked; me.x = p.x; me.y = p.y; sfx('bell'); sfx('thud'); if (!p.home) { big(p.name.toUpperCase(), p.wild ? p.line : '', 2.4); keep(); return; }
  const got = save.gold, dmg = maxHp() - me.hp, said = []; save.bank += got; save.gold = 0; if (got > 0) { said.push('safe in the treasure cave'); sfx('coins'); }
  if (dmg > 0) { const cost = Math.min(save.bank, Math.round(dmg * .5)); save.bank -= cost; me.hp = save.hp = maxHp(); said.push(cost ? `hull mended for ${num(cost)}` : 'hull mended'); }
  if (save.wanted > 0) save.wanted = Math.max(0, save.wanted - 2); const line = said.join(', '); big(got > 0 ? `+${gp(got)}` : 'GULL COVE', line && line[0].toUpperCase() + line.slice(1), 2.6); keep();
}
function castOff() { if (!helm) view.keep(0); dock = null; pilot.dock = 0; me.docked = save.docked = save.in = ''; setAshore(false); closeDrawer(); keep(); toast('CAST OFF!', '', 1.5); }
// the treasure cave: pick an amount, then put it in or take it out. What is in the cave is never lost
let caveAmt = 0; // 0 is everything
function coveDrawer() {
  closeDrawer(); text($('#cove h2'), 'Treasure Cave'); const b = $('#coveBody'), room = Math.max(0, holdCap() - save.gold), want = caveAmt || Infinity, put = Math.min(want, save.gold), out = Math.min(want, save.bank, room), tabs = el('div', 'tabs'); tabs.style.gridTemplateColumns = 'repeat(5, minmax(0, 1fr))';
  for (const n of [100, 500, 1000, 5000, 0]) tabs.append(btn(n ? num(n) : 'ALL', () => { caveAmt = n; sfx('tick'); coveDrawer(); }, n === caveAmt ? 'on' : ''));
  const move = n => () => { save.gold -= n; save.bank += n; sfx('coins'); keep(); coveDrawer(); }, dep = btn(put ? `Deposit ${gp(put)}` : 'No gold aboard to deposit', move(put), 'brass'), take = btn(out ? `Take out ${gp(out)}` : save.bank ? 'Your ship can carry no more gold' : 'No gold in the cave yet', move(-out), 'brass'); dep.disabled = !put; take.disabled = !out;
  b.replaceChildren(el('p', 'big', `${gp(save.bank)} in the cave`), el('p', '', `${gp(save.gold)} aboard. Your ship can carry ${gp(holdCap())}. If she sinks, the gold aboard is lost.`), tabs, dep, take); $('#cove').hidden = false;
}
// the shipwright: ships, parts and tuning, one tab each, in one sheet that scrolls
const yardTabs = k => { const t = el('div', 'tabs'); for (const [q, s, f] of [['ships', 'SHIPS', yard], ['parts', 'PARTS', fitOut], ['tune', 'TUNING', () => sheet('ship', 1)]]) t.append(btn(s, () => { sfx('tick'); f(); $('#coveBody').scrollTop = 0; }, q === k ? 'on' : '')); return t; };
const fact = (k, v) => { const s = el('span'); s.append(el('i', '', k), el('b', '', v)); return s; };
function yard() {
  const cards = SHIPS.map(d => { const own = save.fleet.includes(d.id), now = save.ship === d.id, a = el('article', 'vessel' + (now ? ' now' : '')), cv = el('canvas'), t = el('div'), st = el('div', 'facts'); cv.width = 84; cv.height = 64; const g = cv.getContext('2d'); g.fillStyle = '#145074'; g.fillRect(0, 0, 84, 64); const s = seaPix(dressed(d, dressFor(d)), 1.25, Math.min(74, shipPx(d))); g.drawImage(s.cv, 42 - s.ox | 0, 42 - s.oy | 0);
    st.append(fact('Guns a side', String(d.guns)), fact('Hull', num(d.hp)), fact('Gold hold', num(d.hold)), fact('Speed', `${d.kn} kn`), fact('Crew', String(Math.round(d.len * d.beam / 14 + 2)))); t.append(el('h3', '', d.name), el('p', 'off', `${TRAITS[d.id].name}: ${TRAITS[d.id].good}`)); a.append(cv, t, st);
    if (now) a.append(el('p', 'mine', '\u2693 You sail this one')); else { const short = !own && save.bank < d.price, b = btn(!me.docked ? 'Dock at Gull Cove first' : own ? 'Sail this one' : short ? `${gp(d.price)}, ${num(d.price - save.bank)} short` : `Buy for ${gp(d.price)}`, () => { if (own) { helmShip(d); yard(); } else buy(d); }, 'brass'); b.disabled = !me.docked || short; a.append(b); } return a; });
  drawer('SHIPWRIGHT', [yardTabs('ships'), el('p', '', `${gp(save.bank)} in the treasure cave. Everything you have placed aboard moves with you.`), ...cards]); $('#coveBody').scrollTop = 0; reading = true;
}
// the fitting-out list: what is on the ship, what you own and what you could buy or win
const partIcon = id => { const c = el('canvas', 'pic'); c.width = c.height = 24; const g = c.getContext('2d'), R = (col, x, y, a, b) => { g.fillStyle = col; g.fillRect(x, y, a, b); }, I = '#1a1422', gun = (x, y, l, t, col = '#5a5a6a') => { R(I, x - 1, y - 1, l + 2, t + 2); R(col, x, y, l, t); R('#8a8a9a', x, y, l, 1); };
  ({ long: () => { gun(2, 9, 20, 4); R('#7a4a2a', 4, 14, 9, 3); }, carron: () => { gun(5, 7, 13, 8); R('#7a4a2a', 5, 16, 12, 3); }, double: () => { gun(4, 5, 15, 4); gun(4, 13, 15, 4); R('#7a4a2a', 5, 18, 9, 3); }, ram: () => { for (let i = 0; i < 9; i++) { R(I, 3 + i * 2, 4 + i - 1, 3, 18 - i * 2 + 2); R('#9aa0b0', 3 + i * 2, 4 + i, 2, 18 - i * 2); } }, chaser: () => { gun(10, 6, 5, 13); R('#ffb02a', 9, 1, 7, 4); R('#fff0a0', 11, 2, 3, 3); }, harpoon: () => { for (let i = 0; i < 15; i++) R('#c8a070', 4 + i, 19 - i, 2, 2); R('#d8dce8', 17, 2, 5, 2); R('#d8dce8', 20, 2, 2, 5); R('#e8dcc0', 3, 19, 4, 3); },
    studding: () => { R('#6a4430', 11, 2, 2, 20); R('#f4ecd8', 3, 4, 18, 6); R('#f4ecd8', 1, 12, 22, 6); }, storm: () => { R('#f4ecd8', 5, 9, 14, 9); R('#6a4430', 11, 3, 2, 19); R('#7fd8f4', 2, 2, 7, 2); R('#7fd8f4', 14, 5, 8, 2); R('#ffd24a', 17, 12, 3, 4); R('#ffd24a', 15, 15, 3, 5); }, black: () => { R('#6a4430', 11, 2, 2, 20); R('#3a3442', 3, 5, 18, 12); R('#fff', 9, 8, 6, 4); R('#fff', 10, 12, 4, 2); R(I, 10, 9, 1, 2); R(I, 13, 9, 1, 2); },
    carpenter: () => { R('#a8703c', 10, 8, 3, 14); R('#9aa0b0', 5, 3, 13, 6); }, surgeon: () => { R('#f4f4f4', 3, 6, 18, 14); R('#d92a1c', 10, 8, 4, 10); R('#d92a1c', 7, 11, 10, 4); }, kegs: () => { R('#7a4a2a', 5, 6, 14, 15); R('#4a4a58', 5, 9, 14, 2); R('#4a4a58', 5, 16, 14, 2); R('#ffb02a', 12, 1, 3, 5); }, mortar: () => { R('#4a4a58', 6, 9, 12, 9); R(I, 8, 8, 8, 3); R('#7a4a2a', 3, 18, 18, 4); R('#2a2630', 9, 1, 6, 6); }, mermaid: () => { R('#e8b088', 9, 3, 6, 6); R('#d86a3a', 7, 2, 3, 9); R('#e8b088', 9, 9, 6, 4); R('#5ebcbc', 9, 13, 6, 5); R('#5ebcbc', 12, 18, 7, 3); }, lion: () => { R('#a8662a', 4, 3, 16, 15); R('#e8b04a', 7, 6, 10, 10); R(I, 9, 9, 2, 2); R(I, 13, 9, 2, 2); R(I, 11, 13, 2, 2); }, sun: () => { for (let a = 0; a < 8; a++) R('#ffb02a', 11 + Math.round(Math.cos(a * .785) * 9), 11 + Math.round(Math.sin(a * .785) * 9), 3, 3); R('#ffd24a', 6, 6, 12, 12); }, gull: () => { R('#2a2630', 9, 8, 7, 9); R('#2a2630', 1, 6, 9, 3); R('#2a2630', 14, 6, 9, 3); R('#fff', 10, 5, 4, 4); R('#ffc23a', 14, 7, 4, 2); } }[id] || (() => {}))(); return c; };
function fitOut() {
  const g = gear(), kids = [yardTabs('parts')], m = mounts(), used = SLOTS.filter(([k]) => g.fit[k]).length, sail = el('p', 'now', `${me.d.name}: ${Math.min(used, m)} of ${m} places used`);
  kids.push(el('p', '', `${gp(save.bank)} banked. Fit one part of each kind and swap them whenever you are docked at Gull Cove. Parts move with you to a new ship, and bigger ships have more places.`), sail);
  for (const [slot, title] of [...SLOTS, ['figure', 'FIGUREHEAD']]) { kids.push(el('h3', 'sub', title)); for (const p of PARTS.filter(q => q.slot === slot)) { const own = g.own.includes(p.id), on = g.fit[slot] === p.id, a = el('div', 'part' + (on ? ' on' : '')), t = el('div'), full = slot !== 'figure' && !g.fit[slot] && used >= m; t.append(el('b', '', p.name), el('p', '', p.good)); if (p.bad) t.append(el('p', 'bad', p.bad));
    const go = f => () => { if (!me.docked) return; f(); refit(); keep(); const y = $('#coveBody').scrollTop; fitOut(); $('#coveBody').scrollTop = y; }; let b;
    if (on) b = btn('TAKE OFF', go(() => { delete g.fit[slot]; sfx('tick'); }), 'brass'); else if (own) { b = btn(full ? 'NO PLACE' : 'FIT', go(() => { g.fit[slot] = p.id; sfx('clash'); }), 'brass'); b.disabled = full; } else if (p.win) { t.append(el('p', 'how', `${p.win} to win it.`)); b = null; }
    else { b = btn(num(p.cost), go(() => { if (save.bank < p.cost) return; save.bank -= p.cost; g.own.push(p.id); if (!full) g.fit[slot] = p.id; sfx('buy'); }), 'brass'); b.disabled = save.bank < p.cost; }
    if (b && !me.docked) b.disabled = true; a.append(partIcon(p.id), t); if (b) a.append(b); kids.push(a); } }
  drawer('SHIPWRIGHT', kids); reading = true;
}
function buy(d) { if (save.bank < d.price || save.fleet.includes(d.id) || !me.docked) return; save.bank -= d.price; save.fleet.push(d.id); sfx('buy'); helmShip(d); big('NEW SHIP!', d.name, 2.4); yard(); }
function helmShip(d) { D.build = null; view.rigs?.clear(); view.rigsH?.clear(); view.rigNear?.clear();  const was = D && !onShip(D.x, D.y) ? D.near?.k || 'yard' : null; save.ship = d.id; me.d = d; refit(); me.hp = save.hp = maxHp(); D = makeDeck(d); setAshore(!!me.docked); if (was && D.ashore) { const dd = D.cove.doors.find(o => o.k === was) || D.cove.doors[1]; D.x = dd.x * PPM; D.y = -dd.z * PPM; D.h = D.cove.gy(dd.x, dd.z); D.armed = true; } walkMode(!helm); if (view.zoom) view.size(true); view.spr = {}; carryOver(); palsClear(); keep(); } // ships are drawn at a new size for a new ship
function closeDrawer() { reading = false; liveView = null; for (const id of ['#menu', '#cove']) $(id).hidden = true; }
function wrecked() { endRaid();
  closeDrawer(); closeMap();
  const lost = save.gold; save.gold = 0; save.sunk++; save.st.ease = Math.min(2.5, (save.st.ease || 0) + .75); save.hands = Math.max(4, crewN() - 4); setTimeout(crewSync, 100); save.wanted = 0; big('SHIPWRECKED!', lost ? `${gp(lost)} went to the bottom` : 'Your crew swam home and rebuilt her', 3); sfx('splash');
  w.ships = w.ships.filter(s => !s.navy); w.balls = []; w.kegs = []; w.bombs = []; w.loot = []; w.danger = []; me.hook = null; me.holes = []; me.flood = 0; me.x = save.x = HOME.x; me.y = save.y = HOME.y; me.u = 0; me.thr = 0; me.hp = save.hp = maxHp(); me.docked = save.docked = save.in = 'cove'; dock = { p: HOME, t: 9, on: 1 }; me.h = dockH(HOME);
  coveNews = []; setAshore(true); leaveHelm(); keep();
}

/* ---------- the story: one long trail of clues to Captain Isla Marrow's buried hoard, your crew racing Silas Crane's ---------- */
const CAST = {
  mags: { name: 'Old Mags', port: 'cove', look: { shirt: '#8a4a8a', pants: '#3a2a22', hat: '#3a2a22', band: '#c8963a', skin: '#e8b088' }, idle: 'Still here? Crane won\u2019t wait for you, captain.' },
  ezra: { name: 'Ezra Quill', port: 'tortuga', look: { shirt: '#3a6a9a', pants: '#2a2234', hat: null, band: '#e8c23a', skin: '#8a5a3a' }, idle: 'Charts, captain? Mind the ink. Give Crane my regards, from the end of a cannon.' },
  ben: { name: 'Old Ben', port: 'havana', look: { shirt: '#e8dcc0', pants: '#3a3a4a', hat: '#2a2234', band: '#3f8fe0', skin: '#c08860' }, idle: 'Forty years I\u2019ve watched ships come and go from this harbour. None like Isla\u2019s.' },
  dorrit: { name: 'Tom Dorrit', port: 'charlestown', look: { shirt: '#5a7a4a', pants: '#4a3a2a', hat: null, band: '#c8963a', skin: '#f0c8a0' }, idle: 'I was Isla\u2019s cabin boy. Best years of my life, and the worst.' },
  rosa: { name: 'Sister Rosa', port: 'sanjuan', look: { shirt: '#2a2234', pants: '#2a2234', hat: '#f4f4f4', band: '#2a2234', skin: '#e8b088' }, idle: 'Go in peace, captain. Or at least go quietly.' },
  lune: { name: 'Ma Lune', port: 'bridgetown', look: { shirt: '#d9a03a', pants: '#6a3a5a', hat: '#d92a1c', band: '#ffc23a', skin: '#6a4430' }, idle: 'Rum\u2019s on the house for Isla\u2019s heirs, captain. Only the first one.' },
  joao: { name: 'Jo\u00e3o the Pilot', port: 'azores', look: { shirt: '#a8c8e8', pants: '#2a2a34', hat: '#5a3a28', band: '#c8963a', skin: '#c08860' }, idle: 'The ocean is wide, captain, but every wave knows the way home.' },
  isla: { name: 'Isla Marrow\u2019s letter' }, crane: { name: 'Silas Crane' }, harrow: { name: 'Commodore Harrow' }
};
const RED = { ...SHIPS[3], id: 'redwake', name: 'Red Wake', hull: '#4a2a2a', band: '#d92a1c', sail: '#b8483a', hp: 240, gold: [2200, 3200], speed: .72, turn: 1.05, flag: '#d92a1c' };
const JACKAL = { ...SHIPS[1], id: 'jackal', name: 'Jackal', hull: '#4a2a2a', band: '#d92a1c', sail: '#b8483a', gold: [300, 500], flag: '#d92a1c' };
const RAIDERS = ['Cutlass', 'Black Dog', 'Viper', 'Gravedigger', 'Saltwolf'];
const STORY = [
  { giver: 'mags', report: 'mags', goal: 'Plunder 2 merchant ships', need: 2, count: () => save.plundered - save.st.base, reward: 150,
    start: ['So you\u2019re the new captain with the little sloop. I\u2019m Mags. I\u2019ve run this cove longer than anyone can remember.', 'Before I tell you anything worth knowing, I want to see what you and your crew can do. Take two merchant ships.', 'Fire until they strike their colours, then lay alongside and board them. Bank the gold in the cave when you\u2019re home.'],
    done: ['Not bad at all. Sit down, captain. I\u2019ll tell you a story, and every word of it is true.', 'Fifty years ago Captain Isla Marrow sailed out of this very cove in a ship called the Black Gull. She took more gold than any pirate before or since.', 'Before the navy caught her, she buried all of it and tore her map into four pieces. Nobody has ever put them back together.'] },
  { giver: 'mags', report: 'ezra', goal: 'Find Ezra Quill in Tortuga', talk: 'ezra',
    start: ['Here\u2019s the trouble. Silas Crane of the Red Wake has started asking about Isla\u2019s map, and Crane doesn\u2019t ask twice.', 'If he finds that hoard, he\u2019ll own every crew in the Caribbean, mine included.', 'Ezra Quill draws charts in Tortuga, and he knew Isla when he was a boy. Get to him before Crane does.'],
    done: ['Mags sent you? Then you\u2019re late. Silas Crane sat in that very chair yesterday, waving a pistol at me.', 'I told him nothing true. But he\u2019s no fool, and his crew is big.'] },
  { giver: 'ezra', report: 'ezra', goal: 'Dig up the first piece of the map near Santo Domingo', dig: 'santodomingo', race: 1, reward: 250,
    start: ['Isla gave the first piece to an old friend near Santo Domingo, and he buried it in the shallows off the point.', 'I\u2019ve marked the spot on your chart. Crane will have worked it out by now, so don\u2019t stop for a drink.', 'If his crew gets there first, run them down and take it back.'],
    done: ['That\u2019s Isla\u2019s hand, no doubt. See the little gull she drew in the corner?', 'There\u2019s writing on the back: \u201cBen in Havana keeps my log.\u201d Old Ben is the harbourmaster there. He must be eighty by now.'] },
  { giver: 'ezra', report: 'ben', goal: 'Find Old Ben in Havana', talk: 'ben',
    start: ['Go and see Old Ben. If anyone still has Isla\u2019s logbook, it\u2019s him.', 'Havana is a Spanish town, so keep your nose clean or the fort will open fire before you can drop anchor.'],
    done: ['Isla\u2019s log? Aye, I have it. I promised her I\u2019d keep it safe until someone worthy came asking.', 'Plenty have asked. Crane\u2019s men asked with knives last month, and I told them it burned.'] },
  { giver: 'ben', report: 'ben', goal: 'Bring 800 gold aboard to Old Ben in Havana', pay: 800, check: () => save.gold >= 800,
    start: ['Here\u2019s my price. The harbour taxes ruined me, and I\u2019m too old to work. Bring me 800 gold, aboard your ship.', 'That little sloop can\u2019t carry that much. The shipwright at Gull Cove sells bigger ships with deeper holds, or you could build her a few gold chests.', 'Come back with the gold and the log is yours.'],
    done: ['That\u2019s a fair price, captain. Here\u2019s the log. Mind the pages, they\u2019re fifty years old.', 'Look at the last page. Isla traded the second piece to a rum merchant for passage. That merchant\u2019s brig is called the Barrel Queen.', 'And here\u2019s the bad news. Crane bought the Barrel Queen last year. She carries his rum near Port Royal.'] },
  { giver: 'ben', report: 'mags', goal: 'Take the Barrel Queen near Port Royal', ship: { near: 'portroyal', kind: 'merchant', name: 'Barrel Queen', hpK: 1.4, guns: -1 }, reward: 500, crew: 4,
    start: ['If the piece is still aboard, it\u2019ll be locked in her captain\u2019s strongbox.', 'Take her, board her and open that box. Then take it home to Mags.'],
    done: ['Two pieces! I haven\u2019t seen Isla\u2019s gull since I was a girl.', 'And you left Crane\u2019s men without their rum. Four of them came here this morning asking to join your crew, so I sent them aboard.'] },
  { giver: 'mags', report: 'mags', goal: 'Grow your crew to 14 sailors', check: () => crewN() >= 14, prog: () => `${crewN()}/14`, reward: 300,
    start: ['Don\u2019t get comfortable. Crane has sixty cutthroats on the Red Wake, and you have a handful.', 'Hire sailors in the taverns until you have at least fourteen. A small ship hasn\u2019t room for them, so see the shipwright too.', 'More hands load the guns faster and fight harder when you board. This race won\u2019t be won by a small crew.'],
    done: ['Now that\u2019s a crew! They look like they\u2019d follow you through a hurricane.'] },
  { giver: 'mags', report: 'dorrit', goal: 'Find Tom Dorrit in Charles Town', talk: 'dorrit', ambush: 1,
    start: ['Ben\u2019s log says Isla sailed north on her last voyage. Only one of her crew is still alive: Tom Dorrit, her cabin boy.', 'He keeps a chandler\u2019s shop in Charles Town. Ask him where she went.', 'Crane\u2019s raiders are out hunting for you now, so keep your guns loaded.'],
    done: ['You found Isla\u2019s pieces? Then I\u2019ll tell you what I\u2019ve told no one in fifty years.', 'On her last voyage we ran from the navy past Bermuda. Our sister ship, the Grey Tern, went down there with Isla\u2019s sea chest aboard.'] },
  { giver: 'dorrit', report: 'isla', auto: 1, goal: 'Search the wreck of the Grey Tern near St. George\u2019s', dig: 'bermuda', search: 1, reward: 600,
    start: ['The wreck lies in the shallows off St. George\u2019s. On a calm day you can see her ribs from the deck.', 'Isla never trusted a lock. She sealed her letters in bottles. Look for those.'],
    done: ['To whoever finds this: I am Isla Marrow, and the navy is close behind me.', 'The third piece of my map I left with the sisters at San Juan, who owe me a kindness. Ask for it by my name.'] },
  { giver: 'isla', report: 'rosa', goal: 'Find Sister Rosa in San Juan', talk: 'rosa', ambush: 1, start: [],
    done: ['Isla Marrow? We still pray for her every spring. Yes, she left a sealed packet with us.', 'But I\u2019m sorry. Ten years ago the old bishop sold it to a navy officer to pay for the new roof.', 'The officer\u2019s name was Harrow. He\u2019s a commodore now.'] },
  { giver: 'rosa', report: 'mags', goal: 'Tell Mags about Commodore Harrow', talk: 'mags',
    start: ['Take this news back to your friends. And please, captain, nobody needs to get hurt.'],
    done: ['Harrow! That old shark has had the third piece all along and never knew what it was.', 'He keeps it in his cabin aboard his flagship, the Resolute.'] },
  { giver: 'mags', report: 'mags', goal: 'Sail a Brigantine or bigger with 22 crew', check: () => tierOf(me.d) >= 2 && crewN() >= 22, prog: () => `${crewN()}/22 crew`, reward: 600,
    start: ['You can\u2019t take on the Resolute in what you\u2019re sailing now. She\u2019d sink you in two broadsides.', 'Buy a Brigantine or bigger from the shipwright, and fill her with at least ten sailors.', 'The refits help too. Stronger hulls and faster guns win fights before they start.'],
    done: ['Now that\u2019s a ship worth fearing. Harrow won\u2019t laugh at that.'] },
  { giver: 'mags', report: 'ezra', goal: 'Beat the Resolute near Nassau', ship: { near: 'nassau', kind: 'navy', name: 'Resolute', hpK: 1.6, guns: 0 }, reward: 1500,
    start: ['Harrow has the Resolute hunting near Nassau. Beat her, board her and take the third piece from his cabin.', 'Then take all three pieces to Ezra. He\u2019s the only one who can read them together.'],
    done: ['You took it from Harrow himself? All of Tortuga is talking about you.', 'Three pieces. Let me lay them side by side... There. Isla buried the last one herself, and wrote a riddle where the X should be.', '\u201cWhere the moon woman pours the rum.\u201d That has to be Ma Lune\u2019s tavern in Bridgetown.'] },
  { giver: 'ezra', report: 'lune', goal: 'Find Ma Lune in Bridgetown', talk: 'lune', ambush: 1,
    start: ['Crane has spies in every tavern from here to Cartagena, so he\u2019ll know about the riddle soon enough.', 'Get to Bridgetown fast.'],
    done: ['Isla Marrow! My mother poured her rum at this very bar.', 'Mother always said Isla went out to the lighthouse rocks one night with a shovel and came back without it.', 'And captain, Crane\u2019s men left here this morning in a fast little ship called the Jackal. They were asking about the lighthouse too.'] },
  { giver: 'lune', report: 'isla', auto: 1, goal: 'Dig up the last piece near Bridgetown', dig: 'bridgetown', race: 1, reward: 800,
    start: ['The lighthouse rocks are just off the harbour. Run, captain!'],
    done: ['If you hold all four pieces, you are my true heir.', 'They don\u2019t show where the gold lies. They show where my compass is. Find my old pilot in Ponta Delgada, across the ocean. His family will have it.'] },
  { giver: 'isla', report: 'mags', goal: 'Take all four pieces to Mags', talk: 'mags', start: [],
    done: ['All four pieces. And she sends us across the ocean! That\u2019s Isla all over.', 'Ponta Delgada is in the Azores, weeks of open sea from here.'] },
  { giver: 'mags', report: 'mags', goal: 'Sail a Barque or bigger with 28 crew', check: () => tierOf(me.d) >= 3 && crewN() >= 28, prog: () => `${crewN()}/28 crew`, reward: 1000,
    start: ['You won\u2019t cross the ocean in that. You need a ship with a deep hold for supplies and the hands to sail her through the storms.', 'Buy a Barque or bigger and get at least twelve sailors aboard.'],
    done: ['Three masts and a full crew. You\u2019re ready for the ocean, captain.'] },
  { giver: 'mags', report: 'joao', goal: 'Find Jo\u00e3o the Pilot in Ponta Delgada', talk: 'joao', ambush: 1,
    start: ['Sail east past Bermuda and keep going until you find the islands. Ask for Isla\u2019s old pilot\u2019s family.', 'Crane will follow you. He always does.'],
    done: ['Isla Marrow\u2019s heir? My grandfather sailed with her! He kept her compass in a chest for fifty years.', 'But you are a week too late. Crane\u2019s ship, the Hangman, came here and took the chest by force.', 'She is still in these waters, waiting for the wind.'] },
  { giver: 'joao', report: 'joao', goal: 'Take back Isla\u2019s chest from the Hangman', ship: { near: 'azores', kind: 'raider', name: 'Hangman', hpK: 1.5, guns: 0, hunter: 1 }, reward: 2000,
    start: ['Take back the chest, captain, and my grandfather can rest easy.'],
    done: ['The chest! And here is Isla\u2019s compass inside. Look, the needle doesn\u2019t point north. It points west, to the Gulf.', 'Take it to your friends at Gull Cove. They will know what it means.'] },
  { giver: 'joao', report: 'mags', goal: 'Bring Isla\u2019s compass home to Mags', talk: 'mags', start: [],
    done: ['Isla\u2019s compass! Hold the four pieces under it and the lines meet on a reef off Veracruz.', 'And here\u2019s worse news. Harrow has a new flagship, the Vengeance, and Crane has every ship he owns. They both know where you\u2019re going.'] },
  { giver: 'mags', report: 'mags', goal: 'Sail a Pirate Frigate or bigger', check: () => tierOf(me.d) >= 4, reward: 2500,
    start: ['You\u2019ll have to fight the navy and Crane, one after the other. Only a real warship will live through that.', 'Buy a Pirate Frigate or bigger, and give her every refit the shipwright has.'],
    done: ['Black sails and ten guns a side. Now go and finish what Isla started.'] },
  { giver: 'mags', report: 'harrow', auto: 1, goal: 'Beat the Vengeance off Havana', ship: { near: 'havana', kind: 'navy', name: 'Vengeance', hpK: 1.6, guns: 0, hunter: 1 },
    start: ['Harrow is waiting for you off Havana in the Vengeance. You have to get past him to reach the Gulf.', 'Repair first, and give him a broadside at every chance.'],
    done: ['Enough! You\u2019ve beaten me twice now.', 'Crane is waiting at the Veracruz reef with the Red Wake. If anyone is going to sink that villain, I\u2019d rather it was you.'] },
  { giver: 'harrow', report: 'crane', auto: 1, goal: 'Beat Silas Crane\u2019s Red Wake near Veracruz', ship: { near: 'veracruz', kind: 'red', name: 'Red Wake', hpK: 1.8, guns: 0, hunter: 1 }, crew: 8, start: [],
    done: ['You again! You\u2019ve beaten my ship, and half my crew have jumped across to yours.', 'Go on then, dig up Isla\u2019s gold. It was never going to be mine, was it?'] },
  { giver: 'crane', report: 'mags', goal: 'Dig up Isla Marrow\u2019s hoard near Veracruz', dig: 'veracruz', hoard: 1, reward: 12000, crew: 8, start: [],
    done: ['You found it. Isla\u2019s hoard, the Black Gull\u2019s gold, after fifty years in the sand.', 'Crane is locked in the cove\u2019s cellar, his crew sails with you, and every captain here answers to you now.', 'Welcome home, Captain of Gull Cove. Isla would have liked you.'] }
];
const chap = () => STORY[save.st?.ch ?? 0];
// how dangerous the sea is: it grows as the story goes on, and eases off a little after a wreck
const threat = () => Math.max(0, Math.min(12, (save.st?.ch ?? 0) * .5 - (save.st?.ease || 0)));
const expT = ch => ch < 4 ? 0 : ch < 11 ? 1 : ch < 16 ? 2 : ch < 20 ? 3 : 4;
// the person the story needs you to see next, and where they are
function questWho() { const c = chap(), st = save.st; if (!c) return null; const k = st.phase === 'offer' ? c.giver : st.phase === 'back' ? c.report : c.talk, v = CAST[k]; if (!v?.port) return null; const p = PORT(v.port); return { k, name: v.name, look: v.look, port: p, here: me.docked === p.id }; }
function face(who, size = 44) { const c = el('canvas', 'face'); c.width = c.height = 16; c.style.width = c.style.height = size + 'px'; drawFace(c.getContext('2d'), who.look); return c; }
function drawFace(g, look) { g.clearRect(0, 0, 16, 16); g.fillStyle = '#2a4a5e'; g.fillRect(0, 0, 16, 16); pirate(g, 8, 23, 0, 0, false, look, look === ME_LOOK); }
function follow() { if (!save.hunt || save.course !== 'hunt') if (save.course !== 'job') save.course = 'story'; } // the course bar points at the next step
function storyNews(who) { const c = chap(), st = save.st; if (!c) return false; return (st.phase === 'offer' && c.giver === who) || (st.phase === 'back' && c.report === who) || (st.phase === 'go' && c.talk === who); }
function storyGoal() { const c = chap(), st = save.st; if (!c) return 'Captain of Gull Cove'; if (st.phase === 'offer') return `${CAST[c.giver].name} wants a word`; if (st.phase === 'back' && c.auto) return `Read ${c.report === 'isla' ? 'Isla\u2019s letter' : 'what ' + CAST[c.report].name + ' has to say'}`; if (st.phase === 'back') return `${c.dig || c.ship || c.pay ? 'Take it to' : 'Go back to'} ${CAST[c.report].name}`; if (c.dig && st.lost) return 'Catch the Jackal and take the piece back'; return c.need ? `${c.goal} (${Math.min(c.need, c.count())}/${c.need})` : c.prog ? `${c.goal} (${c.prog()})` : c.pay ? `${c.goal} (${num(Math.min(save.gold, c.pay))}/${num(c.pay)})` : c.goal; }
function storySpotNear(p) { for (let n = 0; n < 2500; n++) { const a = Math.random() * 6.283, r = 3 + Math.random() * 5, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r, f = field(x, y); if (!isLand(x, y) && f > 30 && f < 80 && PORTS.every(q => Math.hypot(q.x - x, q.y - y) > 1.2)) return [x, y]; } return [p.x + 1, p.y + 1]; }
// a ship of Crane's or the navy's, as strong as the ship you should have by now
function storyFoe(kind, at, name) { const E = SHIPS[expT(save.st.ch)], base = kind === 'navy' ? 'navy' : kind === 'red' ? RED : kind === 'merchant' ? PREY[2] : JACKAL, s = spawnShip(base, at[0], at[1], Math.atan2(me.x - at[0], -(me.y - at[1]))); s.name = name; if (base !== 'navy') s.flag = base.flag; s.ease = save.st.ease || 0; return [s, E]; }
let letterT = 0; // nobody hands you a letter twice, so one that was closed, knocked away by a hit or left when the game was shut opens again once things are calm
function storyTick() { const c = chap(), st = save.st; if (!c) return; if (st.phase === 'offer' && !CAST[c.giver].port) return begin(c);
  if (st.phase === 'back' && c.auto) { if (!$('#cove').hidden || !$('#menu').hidden || mapOpen || D.boarding || D.build || battleT > 0 || T < 3) letterT = 0; else if ((letterT += 1 / 60) > 1.2) { letterT = 0; readLetter(c); } return; } if (st.phase !== 'go') return;
  if ((c.need && c.count() >= c.need) || (c.check && c.check())) return goalMet();
  if (c.ship) storySpawn(c);
  if (c.ambush && !st.amb && !me.docked && Math.hypot(HOME.x - me.x, HOME.y - me.y) > 4 && !w.ships.some(s => s.raider && !s.sink)) { const at = offscreen(); if (at) { st.amb = 1; const [s, E] = storyFoe('raider', at, pick(RAIDERS)); s.max = s.hp = Math.round(E.hp * 1.6 * (1 - .08 * s.ease)); s.guns = Math.max(2, E.guns - 1); s.hunter = 1; s.angry = 1; s.raider = 1; s.story = 0; s.tag = s.name; w.ships.push(s); toast(`CRANE\u2019S RAIDER, THE ${s.name.toUpperCase()}, IS HUNTING YOU!`, 'warn', 4); sfx('bell'); } }
  if (c.dig) { if (st.x == null) { [st.x, st.y] = storySpotNear(PORT(c.dig)); keep(); }
    if (c.race && !st.raced && !me.docked && Math.hypot(st.x - me.x, st.y - me.y) < 5) { const at = offscreen(); if (at) { st.raced = 1; const s = spawnShip(JACKAL, at[0], at[1], Math.atan2(st.x - at[0], -(st.y - at[1]))); s.name = 'Jackal'; s.flag = JACKAL.flag; s.story = 1; s.race = { x: st.x, y: st.y }; s.d = { ...s.d, speed: me.d.speed * spdK() * .88 }; s.guns = Math.max(2, SHIPS[expT(st.ch)].guns - 1); w.ships.push(s); toast('CRANE\u2019S CREW IS RACING YOU TO THE X IN THE JACKAL!', 'warn', 4); sfx('bell'); } }
    if (st.lost && !w.ships.some(s => s.story && !s.sink)) { const at = offscreen(); if (at) { const s = spawnShip(JACKAL, at[0], at[1], 0); s.name = 'Jackal'; s.flag = JACKAL.flag; s.story = 1; s.flee = 1; s.d = { ...s.d, speed: me.d.speed * spdK() * .8 }; w.ships.push(s); } } } }
function storyDigHere() { const c = chap(), st = save.st; return c && st.phase === 'go' && c.dig && !st.lost && st.x != null && !me.docked && Math.hypot(st.x - me.x, st.y - me.y) < .45; }
function storyDig() { const c = chap(); sfx('coins'); setTimeout(() => sfx('coins'), 300); for (let i = 0; i < 16; i++) w.foam.push({ x: me.x + (Math.random() - .5) * .1, y: me.y + (Math.random() - .5) * .1, vx: 0, vy: 0, t: 1, life: 1, big: 1 });
  if (c.hoard) { takeGold(5000); big('ISLA\u2019S HOARD!', 'The Black Gull\u2019s gold is yours', 3.5); } else if (c.search) big('A SEALED BOTTLE!', 'There\u2019s a letter inside', 2.6); else big('A PIECE OF THE MAP!', 'Isla\u2019s gull in the corner', 2.6);
  for (const s of w.ships) if (s.race) { s.race = null; s.story = 0; s.hunter = 1; s.angry = 1; toast('CRANE\u2019S CREW ARE FURIOUS. THEY\u2019RE COMING FOR YOU!', 'warn', 3.5); } goalMet(); }
function readLetter(c) { const ch = save.st.ch; scene(c.done.map(l => [c.report, l]), () => { if (save.st.ch === ch && save.st.phase === 'back') finish(c, true); }); }
function goalMet() { const c = chap(), st = save.st; st.phase = 'back'; st.x = st.y = null; st.raced = st.lost = st.amb = 0; follow(); sfx('buy'); keep();
  if (c.auto) return readLetter(c);
  toast(`DONE! NOW ${c.dig || c.ship || c.pay ? 'TAKE IT' : 'GO BACK'} TO ${CAST[c.report].name.toUpperCase()}`, 'good', 4); }
function storySpawn(c) { if (w.ships.some(s => s.story && !s.sink)) return; const sp = c.ship, p = PORT(sp.near); if (Math.hypot(p.x - me.x, p.y - me.y) > 6) return; const at = offscreen(); if (!at) return;
  const [s, E] = storyFoe(sp.kind, at, sp.name); s.max = s.hp = Math.round(E.hp * sp.hpK * 1.25 * (1 - .08 * s.ease)); s.guns = Math.max(2, E.guns + sp.guns); s.gold = Math.round(s.gold * 1.5); if (sp.hunter) s.hunter = 1; if (sp.kind === 'merchant') s.d = { ...s.d, speed: s.d.speed * 1.2 };
  s.story = 1; s.angry = 1; w.ships.push(s); toast(`THERE SHE IS: THE ${s.name.toUpperCase()}!`, 'warn', 3.5); sfx('bell'); }
function storyTarget() { const c = chap(), st = save.st; if (!c) return null; const s = w.ships.find(q => q.story && !q.sink); if (st.phase === 'go' && s) return s;
  if (st.phase === 'go' && c.dig && st.x != null) return { x: st.x, y: st.y, name: c.hoard ? 'Isla\u2019s X' : c.search ? 'The wreck' : 'Map piece X', story: 1 };
  const who = st.phase === 'go' ? null : st.phase === 'offer' ? c.giver : c.report, p = PORT(st.phase === 'go' ? (c.ship ? c.ship.near : c.talk ? CAST[c.talk].port : null) : CAST[who]?.port); return p ? Object.assign(Object.create(p), { story: 1 }) : null; }
function storyShipDone(s) { const c = chap(), st = save.st; s.story = 0; if (st.phase !== 'go') return; if (c?.ship || (c?.dig && st.lost)) { if (c.dig) big('THE PIECE IS YOURS!', 'Taken back from Crane\u2019s crew', 2.6); goalMet(); } }
function storyLost(s) { const st = save.st; st.lost = 1; s.race = null; s.flee = 1; keep(); toast('CRANE\u2019S CREW DUG IT UP FIRST! CATCH THE JACKAL BEFORE SHE GETS AWAY', 'warn', 4.5); sfx('bell'); }
// rewards, then the next part of the story starts at once
function finish(c, auto) { const st = save.st; if (c.pay) save.gold -= c.pay; if (c.reward) { save.bank += c.reward; big(`+${gp(c.reward)}`, `Banked, from ${CAST[c.report].name}`, 2.4); } if (c.crew) save.hands = Math.min(crewCap(), crewN() + c.crew); crewSync(); st.ch++; st.phase = 'offer'; follow(); st.ease = Math.max(0, (st.ease || 0) - .5); sfx('coins'); keep();
  const n = chap(); if (!n) { toast('YOU ARE THE CAPTAIN OF GULL COVE!', 'good', 5); return; } if (n.giver === c.report && (auto || !n.start.length)) { begin(n); return; } if (n.giver === c.report) setTimeout(() => talk(n.giver), 50); else toast(`${CAST[n.giver].name.toUpperCase()} WANTS A WORD`, 'good', 3); }
function begin(c) { const st = save.st; st.phase = 'go'; st.base = save.plundered; if (c.ship || c.talk || c.dig) save.course = 'story'; toast(c.goal.toUpperCase(), 'good', 4); keep(); storyTick(); }
function scene(pages, fn) { let i = 0, used = false; const show = () => { const [w0, line] = pages[i], last = i === pages.length - 1; drawer(CAST[w0].name.toUpperCase(), [el('p', 'line', `\u201c${line}\u201d`), btn(last ? (fn ? 'Aye!' : 'Farewell') : 'Go on', () => { if (used) return; if (last) { used = true; closeDrawer(); fn?.(); } else { i++; show(); } }, 'brass')]); }; show(); }
// a conversation with someone ashore
function talk(who) {
  const c = chap(), st = save.st, ch0 = st.ch, ph0 = st.phase, once = f => () => { if (st.ch === ch0 && st.phase === ph0) f(); };
  if (c && st.phase === 'back' && c.report === who && c.pay && save.gold < c.pay) { st.phase = 'go'; keep(); return scene([[who, `That\u2019s not ${num(c.pay)} gold, captain. Come back when your hold has it.`]]); }
  if (c && ((st.phase === 'back' && c.report === who) || (st.phase === 'go' && c.talk === who))) return scene(c.done.map(l => [who, l]), once(() => finish(c)));
  if (c && st.phase === 'offer' && c.giver === who) return scene(c.start.map(l => [who, l]), once(() => begin(c)));
  scene([[who, !c ? 'The cove is yours, captain. Fair winds.' : who === 'mags' && st.phase === 'go' ? `${storyGoal()}, captain. Crane won\u2019t wait.` : CAST[who].idle]]);
}

/* ---------- cargo and markets, jobs, treasure maps, refits, pardons ---------- */
const GOODS = { sugar: 18, rum: 28, tobacco: 36, cacao: 30, hides: 16, ginger: 26, indigo: 44, timber: 14, wine: 32, cloth: 40, silk: 80, spices: 64 }, GK = Object.keys(GOODS);
const crates = () => GK.reduce((a, k) => a + (save.cargo?.[k] || 0), 0), cargoCap = () => Math.round([10, 16, 24, 34, 46, 60, 80][tierOf(me.d)]);
const makes = p => GK.filter(k => (p.goods || '').includes(k) || (k === 'sugar' && /molasses/.test(p.goods)) || (k === 'timber' && /cedar/.test(p.goods)));
function price(p, k) { const pi = PORTS.indexOf(p), gi = GK.indexOf(k); return Math.max(4, Math.round(GOODS[k] * (makes(p).includes(k) ? .55 : .9 + hash(pi * 31 + gi * 7) * .7) * (1 + .16 * Math.sin(Date.now() / 6e5 + pi * 1.7 + gi)))); }
function addCargo(k, n) { save.cargo = save.cargo || {}; const room = cargoCap() - crates(), got = Math.max(0, Math.min(n, room)); save.cargo[k] = (save.cargo[k] || 0) + got; return got; }
function drawer(title, kids) { closeDrawer(); text($('#cove h2'), tc(title)); $('#coveBody').replaceChildren(...kids); $('#cove').hidden = false; }
function market() {
  const p = D.cove.port, rows = GK.map(k => { const have = save.cargo?.[k] || 0, sell = price(p, k), buy = Math.round(sell * 1.15), r = el('div', 'good' + (makes(p).includes(k) ? ' local' : ''));
    r.append(el('b', '', k.toUpperCase()), el('i', '', have ? `${have} aboard` : makes(p).includes(k) ? 'made here' : ''), btn(`SELL ${sell}`, have ? () => { save.cargo[k]--; takeGold(sell); sfx('coins'); market(); } : null, 'brass'), btn(`BUY ${buy}`, save.gold >= buy && crates() < cargoCap() ? () => { save.gold -= buy; addCargo(k, 1); sfx('tick'); market(); } : null, 'brass'));
    r.querySelectorAll('button').forEach(b => { if (!b.onclick) b.disabled = true; }); return r; });
  const all = GK.reduce((a, k) => a + (save.cargo?.[k] || 0) * price(p, k), 0), sellAll = btn(all ? `Sell all cargo for ${gp(all)}` : 'No cargo to sell', all ? () => { for (const k of GK) save.cargo[k] = 0; takeGold(all); sfx('coins'); keep(); market(); } : null, 'brass'); sellAll.disabled = !all;
  drawer(`${p.name.toUpperCase()} MARKET`, [el('p', '', `${gp(save.gold)} aboard · ${crates()} of ${cargoCap()} crates. Goods made here are cheap; carry them where they are dear.`), sellAll, btn('Supplies: wood, stone, ore, cloth', supplies, 'brass'), el('div', 'goods', null), btn('Back to town', closeDrawer, 'brass')]); $('#coveBody .goods').replaceChildren(...rows); keep();
}
function governor() {
  const stars = Math.floor(save.wanted), cost = Math.round(300 * stars * (1 + tierOf(me.d) * .4)), kids = [el('p', 'big', `Governor of ${D.cove.port.name}`)];
  if (stars < 1) kids.push(el('p', '', '"I have no quarrel with you, captain. See that it stays that way."'));
  else { kids.push(el('p', '', `"${stars} ${stars > 1 ? 'warships are' : 'warship is'} out looking for you. For ${gp(cost)}, I could sign a pardon."`)); const b = btn(save.gold >= cost ? `Pay ${gp(cost)} for a pardon` : `A pardon costs ${gp(cost)} aboard`, () => { save.gold -= cost; save.wanted = 0; sfx('coins'); toast('PARDONED! THE NAVY CALLS OFF THE HUNT', 'good', 3); w.ships = w.ships.filter(s => !s.navy); governor(); }, 'brass'); b.disabled = save.gold < cost; kids.push(b); }
  kids.push(btn('Back to town', closeDrawer, 'brass')); drawer('GOVERNOR', kids);
}
function townYard() {
  const dmg = maxHp() - me.hp, cost = Math.round(dmg * .8), kids = [el('p', '', dmg > 0 ? `Your hull is down ${Math.round(dmg)} points.` : 'Your hull is sound.')];
  if (dmg > 0) { const b = btn(save.gold >= cost ? `Repair for ${gp(cost)}` : `Repairs cost ${gp(cost)} aboard`, () => { save.gold -= cost; me.hp = save.hp = maxHp(); sfx('buy'); townYard(); }, 'brass'); b.disabled = save.gold < cost; kids.push(b); }
  kids.push(el('p', '', 'New ships and refits are sold at Gull Cove, for gold banked in your cave.'), btn('Back to town', closeDrawer, 'brass')); drawer('SHIPWRIGHT', kids);
}
function treasureSpot() { for (let n = 0; n < 3000; n++) { const a = Math.random() * 6.283, r = (5 + Math.random() * 16) * WS, x = me.x + Math.cos(a) * r, y = me.y + Math.sin(a) * r, f = field(x, y); if (x > 2 && y > 2 && x < 70 * WS && y < 62 * WS && !isLand(x, y) && f > 45 && f < 115 && PORTS.every(p => Math.hypot(p.x - x, p.y - y) > 1.6)) return [x, y]; } return null; }
function shoreName(x, y) { let best = PORTS[1], bd = 1e9; for (const p of PORTS) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } } return `${num(nm(bd))} nm from ${best.name}`; }
const NAMES = ['Merry Widow', 'Golden Hind', 'Silver Swan', 'Lady Margaret', 'San Felipe', 'Good Fortune', 'Santa Rosa', 'Hopewell', 'Blessed Ann', 'Constant Mary', 'Nuestra Paloma', 'Seaflower'];
function dig() { const h = save.hunt; if (!h) return; if (save.gold >= holdCap()) { toast('YOUR HOLD IS FULL OF GOLD. BANK IT AT GULL COVE, THEN COME BACK', 'warn', 3.5); return; } const got = takeGold(h.gold); h.gold -= got; if (h.gold <= 0) { winPart('gull'); save.hunt = null; if (save.course === 'hunt') save.course = 'cove'; } sfx('coins'); setTimeout(() => sfx('coins'), 300); big(`+${gp(got)}`, 'Buried treasure!', 2.6); for (let i = 0; i < 16; i++) w.foam.push({ x: me.x + (Math.random() - .5) * .1, y: me.y + (Math.random() - .5) * .1, vx: 0, vy: 0, t: 1, life: 1, big: 1 }); keep(); }
// a bounty ship appears when you sail near where she was seen
function jobs() { const j = save.job; if (!j) return; const p = PORT(j.near); if (!p) { save.job = null; return; } if (!w.ships.some(s => s.mark && !s.sink) && Math.hypot(p.x - me.x, p.y - me.y) < 6) { const at = offscreen(); if (!at) return; const s = spawnShip(PREY[3], at[0], at[1], Math.random() * 6.283); s.mark = 1; s.guns = 4 + tierOf(me.d) * 2; s.angry = 1; s.name = j.name; w.ships.push(s); toast(`THERE SHE IS: THE ${j.name.toUpperCase()}!`, 'warn', 3); sfx('bell'); } }
// a town's fort fires on you when you are wanted
const fortT = {}; function forts(dt) { if (save.wanted < 2) return; for (const p of PORTS) { if (p.home) continue; const d = Math.hypot(p.x - me.x, p.y - me.y); if (d > 1.45) continue; fortT[p.id] = (fortT[p.id] || 1) - dt; if (fortT[p.id] > 0) continue; fortT[p.id] = 3.4; const fort = { x: p.x, y: p.y, h: Math.atan2(me.y - p.y, me.x - p.x), u: 0, d: NAVY, guns: 2 + Math.floor(save.wanted / 2), dmgK: .55 }; fire(fort, 1, false); } }

/* ---------- the course bar and the map ---------- */
$('#cMid').addEventListener('click', openMap); $('#map').addEventListener('click', openMap);
// the chart itself: depths, coast lines, hills and the colour of each land, drawn once and kept
let chartImg = {}; function chartBase(k = 4) { if (chartImg[k]) return chartImg[k]; const W = Math.round(MW / WS * k), H = Math.round(MH / WS * k), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H), o = new Uint32Array(im.data.buffer), L = new Uint8Array(W * H), Q = new Float32Array(W * H), t = tones;
  const SEA = t(['#0f2f4e', '#13395c', '#19486d', '#22607f', '#3a8198']), INKC = rgb(hex('#1a1422')), GRID = t(['#1c4a6c'])[0], LAND = { green: t(['#8f9a5c', '#a9b06c', '#c2c481', '#d5d298']), jungle: t(['#7f9455', '#98aa62', '#b2bd74', '#c8cc8c']), desert: t(['#c09a62', '#d4b078', '#e4c48c', '#f0d6a4']), tundra: t(['#a8b0a4', '#c0c6ba', '#d8dcd0', '#eceee6']), dry: t(['#aa9a60', '#c0b074', '#d4c488', '#e4d8a0']) };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = j * W + i, x = (i + .5) / k * WS, y = (j + .5) / k * WS; L[q] = field(x, y) > 128 ? 1 : 0; Q[q] = field(x, y, S); }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = j * W + i, d = (BY[(j & 3) * 4 + (i & 3)] - .5) * .5, s = Q[q];
    if (!L[q]) { const near = L[q - 1] || L[q + 1] || L[q - W] || L[q + W]; if (near) { o[q] = INKC; continue; } const v = s / 15 + d, b = clamp(v | 0, 0, 4); o[q] = SEA[b]; if (b < 3 && (i % (k * 10) === 0 || j % (k * 10) === 0) && (i + j) % 3) o[q] = GRID; continue; }
    const wob = (NZ[((i / k * 5) & 255) + ((j / k * 5) & 255) * 256] - 128) / 22 + d * 3, lat = LAT1 - j / k + wob, lon = i / k + LON0 + wob, n = (NZ[((i / k * 22) & 255) + ((j / k * 22) & 255) * 256] - 128) / 100, e = k >> 1, sl = ((Q[q - e] ?? s) - (Q[q + e] ?? s) + (Q[q - e * W] ?? s) - (Q[q + e * W] ?? s)) / -38, P = lat > 57 || lat < -40 ? LAND.tundra : (lat > 14 && lat < 32 && lon > -18) || (lat > 26 && lat < 33 && lon < 36 && lon > -18) || (lat > 24 && lat < 36 && lon < -98) ? LAND.desert : (lat > 30 && lat < 37 && lon > -10) || lat < -30 ? LAND.dry : Math.abs(lat) < 22 ? LAND.jungle : LAND.green;
    o[q] = P[clamp((2.1 + n * .8 + clamp(sl, -1.4, 1.2) + d) | 0, 0, 3)]; }
  g.putImageData(im, 0, 0); return chartImg[k] = c; }
const shipDot = s => s.prize ? '#ffc23a' : s.navy ? '#3f8fe0' : s.struck ? '#ffe08a' : '#ffffff';
function minimap() { const g = $('#map').getContext('2d'), k = 2, t = w.target; g.imageSmoothingEnabled = false; g.drawImage(chartBase(2 * WS), me.x * k - 42, me.y * k - 32, 84, 64, 0, 0, 84, 64);
  for (const q of ISLES) { const x = Math.round((q.x - me.x) * k + 42), y = Math.round((q.y - me.y) * k + 32); if (x < 0 || y < 0 || x > 84 || y > 64) continue; g.fillStyle = '#3fae5a'; g.fillRect(x - 1, y - 1, 2, 2); }
  for (const q of PORTS) { const x = Math.round((q.x - me.x) * k + 42), y = Math.round((q.y - me.y) * k + 32); if (x < 0 || y < 0 || x > 84 || y > 64) continue; g.fillStyle = q === t ? '#ffc23a' : q.home ? '#d92a1c' : '#8a7a60'; g.fillRect(x - 1, y - 1, 3, 3); }
  for (const s of w.ships) { if (s.sink) continue; const x = Math.round((s.x - me.x) * k + 42), y = Math.round((s.y - me.y) * k + 32); g.fillStyle = shipDot(s); g.fillRect(x - 1, y, 2, 2); }
  g.fillStyle = '#d92a1c'; g.fillRect(40, 30, 4, 4); g.fillStyle = '#fff'; g.fillRect(41 + Math.round(Math.sin(me.h) * 4), 31 - Math.round(Math.cos(me.h) * 4), 2, 2); }
// the chart opens close in on your ship: pinch or scroll to zoom, drag to move, tap a place to pick it
let mapSel = null, mapK = 1, mapFit = 1, mapX = 0, mapY = 0, mapW = 1, mapH = 1, mapDirty = false; const mcv = $('#chartCv');
function sizeMap() { const dpr = Math.min(2, devicePixelRatio || 1); const wide = innerWidth >= innerHeight * 1.2, notch = $('#left').offsetLeft - 8; mapW = Math.round(wide ? Math.max(260, Math.min(innerWidth - 2 * notch - 330, 1100)) : Math.min(innerWidth - 16, 560)); mapH = Math.round(wide ? Math.max(180, innerHeight - 92) : Math.max(150, Math.min(innerHeight - 290, mapW * 1.15))); mapFit = Math.min(mapW / MW, mapH / MH); mcv.width = mapW * dpr; mcv.height = mapH * dpr; mcv.style.width = mapW + 'px'; mcv.style.height = mapH + 'px'; mcv.dpr = dpr; }
function moveMap(x, y, k) { mapK = clamp(k, mapFit, mapFit * 7); const hw = mapW / mapK / 2, hh = mapH / mapK / 2; mapX = hw * 2 >= MW ? MW / 2 : clamp(x, hw, MW - hw); mapY = hh * 2 >= MH ? MH / 2 : clamp(y, hh, MH - hh); mapDirty = true; }
const mapAt = (x, y) => [mapX + (x - mapW / 2) / mapK, mapY + (y - mapH / 2) / mapK];
function zoomMap(k, x, y) { const [wx, wy] = mapAt(x, y); k = clamp(k, mapFit, mapFit * 7); moveMap(wx - (x - mapW / 2) / k, wy - (y - mapH / 2) / k, k); }
function openMap() { wake(); closeDrawer(); mapOpen = true; mapSel = save.course === 'story' ? null : w.target || null; $('#chart').hidden = false; fingers.clear(); sizeMap(); moveMap(me.x, me.y, mapFit * 2.6); drawMap(); pickCard(); }
function closeMap() { mapOpen = false; $('#chart').hidden = true; last = 0; }
function mapText(g, s, x, y, fs, col, ink = '#1a1422') { g.font = `${fs * 1.2}px "Jersey 15", monospace`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; if (ink) { g.strokeStyle = ink; g.lineWidth = fs * .28; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); }
const SEAS = [['CARIBBEAN SEA', -73, 14.4, 1, 1.6], ['GULF OF MEXICO', -91, 25.5, 1, 1.6], ['ATLANTIC OCEAN', -42, 32, 1.5, 0], ['SARGASSO SEA', -58, 29.5, 1, 1.6], ['NEW ENGLAND', -80, 44, .9, 1.6, 1], ['FLORIDA', -82.4, 30.6, .8, 3, 1], ['CUBA', -78.6, 21.7, .8, 3, 1], ['HISPANIOLA', -70.8, 19, .7, 4, 1], ['NEW SPAIN', -100, 19, 1, 1.6, 1], ['SPANISH MAIN', -66, 7, 1, 1.6, 1], ['BRAZIL', -50, -8, 1.2, 0, 1], ['AFRICA', 5, 18, 1.5, 0, 1], ['SPAIN', -4, 40, .9, 1.6, 1], ['ENGLAND', -1.6, 53, .8, 1.6, 1]];
function seaNames(g, k, ox, oy) { const u = mcv.dpr, zoom = mapK / mapFit; for (const [s, lon, lat, big, from, land] of SEAS) { if (zoom < from) continue; const x = (lon - LON0) * WS * k, y = (LAT1 - lat) * WS * k, fs = Math.min(24, 8.5 * big * Math.sqrt(zoom)) * u; g.font = `italic ${fs}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = land ? 'rgba(70,52,36,.6)' : 'rgba(170,214,232,.42)'; try { g.letterSpacing = fs * .16 + 'px'; } catch {} g.fillText(s, x, y); } try { g.letterSpacing = '0px'; } catch {}
  const X = (-38 - LON0) * WS * k, Y = (LAT1 - 9) * WS * k, R = 5.2 * WS * k, tri = (a, r, wd, c1, c2) => { const cx = Math.sin(a), cy = -Math.cos(a), nx = -cy, ny = cx; for (const [s, c] of [[1, c1], [-1, c2]]) { g.fillStyle = c; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + cx * r, Y + cy * r); g.lineTo(X + cx * wd + nx * wd * s, Y + cy * wd + ny * wd * s); g.fill(); } }; g.strokeStyle = 'rgba(239,226,192,.35)'; g.lineWidth = u; g.beginPath(); g.arc(X, Y, R * .72, 0, 6.2832); g.stroke(); for (let i = 0; i < 4; i++) tri(i * 1.5708 + .7854, R * .62, R * .13, 'rgba(200,150,58,.6)', 'rgba(120,88,40,.6)'); for (let i = 0; i < 4; i++) tri(i * 1.5708, R, R * .17, i ? '#efe2c0' : '#d92a1c', i ? '#a89468' : '#8a1a14'); mapText(g, 'N', X, Y - R * 1.12, Math.max(9 * u, R * .32), '#efe2c0', null); }
// a town is a little house with its nation's roof, bigger where trade is busy; your cove flies the black flag
// a wild island: a palm on a green mound
function mapIsle(g, p, x, y, u, on) { if (on) { g.fillStyle = '#ffc23a'; g.beginPath(); g.arc(x, y, 12 * u, 0, 6.2832); g.fill(); } const s = view.spr['isle' + p.id] || (view.spr['isle' + p.id] = isleSea(p)), k = 32 * u / s.w; g.drawImage(s.cv, Math.round(x - s.w * k / 2), Math.round(y - s.h * k * .62), Math.round(s.w * k), Math.round(s.h * k)); }
function mapTown(g, p, x, y, u, on) { const s = (p.home ? 7 : 4.2 + p.pax * 3) * u, B = (c, a, b, wd, h) => { g.fillStyle = c; g.fillRect(Math.round(x + a), Math.round(y + b), Math.round(wd), Math.round(h)); }, ink = '#1a1422';
  if (on) { g.strokeStyle = '#1a1422'; g.lineWidth = 5 * u; g.beginPath(); g.arc(x, y, s * 1.9, 0, 6.2832); g.stroke(); g.strokeStyle = '#ffc23a'; g.lineWidth = 2.5 * u; g.stroke(); }
  if (p.home) { B(ink, -s - u, -s * 1.1 - u, 2 * u + s * .3 + u, s * 2.2 + 2 * u); B('#8a5a34', -s, -s * 1.1, s * .3, s * 2.2); B('#efe2c0', -s * .7 - u, -s * 1.1 - u, s * 1.9 + 2 * u, s * 1.35 + 2 * u); B(ink, -s * .7, -s * 1.1, s * 1.9, s * 1.35); B('#ffffff', -s * .1, -s * .9, s * .7, s * .55); B('#ffffff', s * .08, -s * .35, s * .34, s * .25); B(ink, s * .03, -s * .7, s * .16, s * .18); B(ink, s * .31, -s * .7, s * .16, s * .18); return; }
  const roof = FLAGC[nationOf(p)], tri = (d, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - s * 1.15 - d, y + d * .4); g.lineTo(x, y - s * 1.15 - d * 1.2); g.lineTo(x + s * 1.15 + d, y + d * .4); g.fill(); }; B(ink, -s * .85 - 1.5 * u, -1.5 * u, s * 1.7 + 3 * u, s + 3 * u); tri(2 * u, ink); B('#f4ead0', -s * .85, 0, s * 1.7, s); tri(0, roof); B('#5a3a26', -s * .22, s * .35, s * .44, s * .65); }
function mapShip(g, x, y, u, col) { g.fillStyle = '#1a1422'; g.beginPath(); g.moveTo(x - 5 * u, y + u); g.lineTo(x - u, y - 6.5 * u); g.lineTo(x + 5.5 * u, y + u); g.lineTo(x + 3.5 * u, y + 4.5 * u); g.lineTo(x - 3.5 * u, y + 4.5 * u); g.fill(); g.fillStyle = col; g.beginPath(); g.moveTo(x - .6 * u, y - 4.4 * u); g.lineTo(x + 3.4 * u, y + .4 * u); g.lineTo(x - .6 * u, y + .4 * u); g.fill(); g.fillStyle = '#a8703c'; g.fillRect(Math.round(x - 3 * u), Math.round(y + 1.5 * u), Math.round(6 * u), Math.round(1.8 * u)); }
function drawMap() { const g = mcv.getContext('2d'), k = mapK * mcv.dpr, t = w.target; ox = Math.round(mcv.width / 2 - mapX * k), oy = Math.round(mcv.height / 2 - mapY * k); mapDirty = false; g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = '#0a1c32'; g.fillRect(0, 0, mcv.width, mcv.height); g.translate(ox, oy); g.drawImage(chartBase(10), 0, 0, MW * k, MH * k); seaNames(g, k, ox, oy);
  g.fillStyle = 'rgba(10,10,30,.45)'; for (const st of w.storms) { g.beginPath(); g.arc(st.x * k, st.y * k, st.r * k, 0, 6.2832); g.fill(); }
  if (t) { g.beginPath(); g.moveTo(me.x * k, me.y * k); g.lineTo(t.x * k, t.y * k); const u = mcv.dpr; g.lineCap = 'round'; for (const [col, lw] of [['rgba(12,16,32,.75)', 5], ['#ffc23a', 2.5]]) { g.strokeStyle = col; g.lineWidth = lw * u; g.setLineDash([7 * u, 7 * u]); g.stroke(); } g.setLineDash([]); g.lineCap = 'butt'; }
  for (const s of w.ships) if (!s.sink) mapShip(g, s.x * k, s.y * k, mcv.dpr, shipDot(s));
  for (const p of ISLES) mapIsle(g, p, p.cx * k, p.cy * k, mcv.dpr, p === mapSel || p.id === t?.id);
  for (const p of PORTS) mapTown(g, p, p.x * k, p.y * k, mcv.dpr, p === mapSel || p.id === t?.id);
  const near = mapK > mapFit * 1.9, put = []; for (const p of new Set([mapSel, t, HOME, ...(near ? [...PORTS, ...ISLES] : [])])) { if (!p || !p.name) continue; const px = p.x * k + ox, py = p.y * k + oy; if (px < 0 || py < 0 || px > mcv.width || py > mcv.height) continue; // close in, every town with room for it gets its name
    const fs = (p === mapSel || p.home ? 14 : 12) * mcv.dpr; g.font = `${fs * 1.2}px "Jersey 15", monospace`; const w2 = g.measureText(p.name.toUpperCase()).width / 2 + 3 * mcv.dpr, x = clamp(px, w2, mcv.width - w2), y = Math.max(fs, py - 12 * mcv.dpr); if (put.some(q => x - w2 < q[0] + q[2] && q[0] - q[2] < x + w2 && y - fs < q[1] && q[1] - q[3] < y)) continue; put.push([x, y, w2, fs]); mapText(g, p.name.toUpperCase(), x - ox, y - oy, fs, p === mapSel || p.id === t?.id ? '#ffc23a' : '#ffffff'); }
  if (save.hunt) { const x = save.hunt.x * k, y = save.hunt.y * k, r = 7 * mcv.dpr; g.lineWidth = 5 * mcv.dpr; g.strokeStyle = '#1a1422'; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); g.lineWidth = 3 * mcv.dpr; g.strokeStyle = '#d92a1c'; g.stroke(); }
  w.who = questWho(); if (w.who) { const q = w.who, u = mcv.dpr, x = q.port.x * k, y = q.port.y * k - 34 * u, R = 17 * u, fc = document.createElement('canvas'); fc.width = fc.height = 16; drawFace(fc.getContext('2d'), q.look); g.fillStyle = '#1a1422'; g.fillRect(x - R - 4 * u, y - R - 4 * u, R * 2 + 8 * u, R * 2 + 8 * u); g.fillStyle = '#ffc23a'; g.fillRect(x - R - 2 * u, y - R - 2 * u, R * 2 + 4 * u, R * 2 + 4 * u); g.beginPath(); g.moveTo(x - 6 * u, y + R + 1.5 * u); g.lineTo(x, y + R + 9 * u); g.lineTo(x + 6 * u, y + R + 1.5 * u); g.fill(); g.drawImage(fc, x - R, y - R, R * 2, R * 2); mapText(g, `MEET ${q.name.toUpperCase()}`, clamp(x + ox, 60 * u, mcv.width - 60 * u) - ox, y - R - 7 * u, 13 * u, '#ffc23a'); }
  else { const q = storyTarget(); if (q) { const x = q.x * k, y = q.y * k, r = 9 * mcv.dpr; g.fillStyle = '#1a1422'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 - Math.PI / 2, rr = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rr * 1.3, y + Math.sin(a) * rr * 1.3); } g.fill(); g.fillStyle = '#ffc23a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 - Math.PI / 2, rr = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); } }
  if (save.job) { const s = w.ships.find(q => q.mark && !q.sink), q = s || PORT(save.job.near); if (q) { g.strokeStyle = '#ffc23a'; g.lineWidth = 3 * mcv.dpr; g.beginPath(); g.arc(q.x * k, q.y * k, 12 * mcv.dpr, 0, 6.2832); g.stroke(); } }
  const X = me.x * k, Y = me.y * k, R = 9 * mcv.dpr, fx = Math.sin(me.h), fy = -Math.cos(me.h); for (const [q, col] of [[1.5, '#1a1422'], [1.2, '#ffffff'], [.85, '#d92a1c']]) { g.fillStyle = col; g.beginPath(); g.moveTo(X + fx * R * q, Y + fy * R * q); g.lineTo(X - fx * R * .7 * q - fy * R * .7 * q, Y - fy * R * .7 * q + fx * R * .7 * q); g.lineTo(X - fx * R * .35 * q, Y - fy * R * .35 * q); g.lineTo(X - fx * R * .7 * q + fy * R * .7 * q, Y - fy * R * .7 * q - fx * R * .7 * q); g.fill(); } }
function pickCard() { const b = $('#pick'), p = mapSel; if (!p && chap()) { const q = storyTarget(); b.replaceChildren(el('h3', '', '★ THE RACE FOR ISLA’S HOARD'), el('p', '', `${storyGoal()}. ${w.who ? `Look for the face on the map: ${w.who.name} is in ${w.who.port.name}.` : 'The gold star on the map marks where to go.'} Or tap any place.`), btn(save.course === 'story' ? 'Course set. Close map' : w.who ? `Set course for ${w.who.name}` : 'Set course for the star', () => { save.course = 'story'; keep(); closeMap(); }, 'brass')); if (!q) b.lastChild.remove(); return; }
  if (!p) { b.replaceChildren(el('h3', '', 'TAP A PLACE'), el('p', '', 'The black flag is Gull Cove, your hideout. Bigger houses are busier towns, where more merchants sail. The small landmarks are wild islands, each with things to gather and a cave. White sails are merchants, gold is a treasure galleon and blue is the navy.')); return; }
  const isShip = !!p.d, d = Math.hypot(p.x - me.x, p.y - me.y), kids = [el('h3', '', isShip ? 'TREASURE GALLEON' : p.name.toUpperCase())];
  if (p.job) { b.replaceChildren(el('h3', '', `BOUNTY: THE ${p.name.toUpperCase()}`), el('p', '', `Last seen near ${PORT(save.job.near)?.name}, ${num(nm(d))} nm away. Reward ${gp(save.job.reward)} when you board her.`), btn(save.course === 'job' ? 'Course set. Close map' : 'Set course for the bounty', () => { save.course = 'job'; keep(); closeMap(); }, 'brass')); return; }
  if (p.hunt) { b.replaceChildren(el('h3', '', 'BURIED TREASURE'), el('p', '', `X marks the spot, ${num(nm(d))} nm away. Sail onto it and tap DIG.`), btn(save.course === 'hunt' ? 'Course set. Close map' : 'Set course for the X', () => { save.course = 'hunt'; keep(); closeMap(); }, 'brass')); return; }
  if (isShip) kids.push(el('p', 'gold', `Bound for ${p.dest?.name || 'Spain'} with a hold full of silver. ${num(nm(d))} nm away. She carries six guns a side.`)); else { kids.push(el('p', '', `${p.place} · ${num(nm(d))} nm away`), el('p', '', p.home ? 'Bank your gold, repair, and buy bigger ships.' : p.wild ? `${p.line} Land here to gather ${Object.keys(p.grow).sort((a, b) => p.grow[b] - p.grow[a]).slice(0, 3).map(k => Object.keys(NODE[k].get)[0]).filter((k, i, a) => a.indexOf(k) === i).map(k => MATS[k][0].toLowerCase()).join(', ')}.` : `${p.line} ${p.pax > .75 ? 'Busy sea lanes: lots of merchants.' : p.pax > .5 ? 'Steady trade nearby.' : 'Quiet waters.'} Dock here to trade while you have fewer than two wanted stars.`)); }
  kids.push(btn(save.course === (isShip ? 'galleon' : p.id) ? 'Course set. Close map' : `Set course for ${isShip ? 'the galleon' : p.name}`, () => { save.course = isShip ? 'galleon' : p.id; keep(); sfx('tick'); closeMap(); toast(`COURSE SET FOR ${isShip ? 'THE GALLEON' : p.name.toUpperCase()}`, '', 1.8); }, 'brass'));
  b.replaceChildren(...kids); }
function tapMap(sx, sy) { const [x, y] = mapAt(sx, sy); let best = null, bd = 26 / mapK; for (const p of [...PORTS, ...ISLES, ...w.ships.filter(s => s.prize && !s.sink), ...(save.hunt ? [{ hunt: 1, name: 'Buried treasure', x: save.hunt.x, y: save.hunt.y }] : []), ...(save.job ? [(q => ({ job: 1, name: save.job.name, x: q.x, y: q.y }))(w.ships.find(q => q.mark && !q.sink) || PORT(save.job.near))] : [])]) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } } if (best) { mapSel = best; sfx('tick'); drawMap(); pickCard(); } }
const fingers = new Map(), mapPt = e => { const r = mcv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * mapW, (e.clientY - r.top) / r.height * mapH]; }; let mapTap = null;
mcv.addEventListener('pointerdown', e => { e.preventDefault(); try { mcv.setPointerCapture(e.pointerId); } catch {} const p = mapPt(e); fingers.set(e.pointerId, p); mapTap = fingers.size === 1 ? p : null; });
mcv.addEventListener('pointermove', e => { const a = fingers.get(e.pointerId); if (!a) return; const b = mapPt(e); if (mapTap) { if (Math.hypot(b[0] - mapTap[0], b[1] - mapTap[1]) < 8) return; mapTap = null; }
  if (fingers.size === 1) moveMap(mapX - (b[0] - a[0]) / mapK, mapY - (b[1] - a[1]) / mapK, mapK);
  else { const o = [...fingers].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(b[0] - o[0], b[1] - o[1]); moveMap(mapX - (b[0] - a[0]) / 2 / mapK, mapY - (b[1] - a[1]) / 2 / mapK, mapK); if (d0 > 10) zoomMap(mapK * d1 / d0, (b[0] + o[0]) / 2, (b[1] + o[1]) / 2); }
  fingers.set(e.pointerId, b); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) mcv.addEventListener(t, e => { if (!fingers.delete(e.pointerId)) return; if (t === 'pointerup' && mapTap) tapMap(...mapTap); mapTap = null; });
mcv.addEventListener('wheel', e => { e.preventDefault(); zoomMap(mapK * Math.exp(-clamp(e.deltaY, -60, 60) * .006), ...mapPt(e)); }, { passive: false });
$('#chartX').addEventListener('click', closeMap);

/* ---------- panels ---------- */
const ui = { gold: $('#gold'), bank: $('#bank'), hull: $('#hull'), hullU: $('#hull u'), wanted: $('#wanted'), sname: $('#sname'), cName: $('#cName'), cInfo: $('#cInfo'), sailT: $('#sailT'), knots: $('#knots'), act: $('#act'), hint: $('#hint'), quest: $('#quest'), fireL: $('#fireL'), fireR: $('#fireR') };
let frame = 0, panelsNow = 0, actFn = null, wDrawn = 99;
let hintS = '', hintT = 0; function setHint(s) { if (s !== hintS) { hintS = s; hintT = 7; text(ui.hint, s); ui.hint.classList.remove('gone'); } }
function setAct(label, fn) { actFn = fn; if (!label) { ui.act.hidden = true; return; } text(ui.act, label); ui.act.hidden = false; }
function panels(dt) {
  hintT -= dt; if (hintT < 0 && hintS) ui.hint.classList.add('gone');
  bigT -= dt; if (bigT <= 0 && $('#big').textContent) $('#big').textContent = '';
  goldShow = Math.abs(save.gold - goldShow) < 1 ? save.gold : lerp(goldShow, save.gold, Math.min(1, dt * 6)); text(ui.gold, `${num(goldShow)} GOLD`);
  if (helm && Math.abs(wheelA - wDrawn) > .02) { wDrawn = wheelA; drawWheel(wheelA); }
  // the one button that matters right now
  if (helm) { D.sel = null; if (w.boardable) setAct('BOARD!', () => boardShip(w.boardable)); else if (w.ring && !me.docked && (w.ring.home || w.ring.wild || save.wanted < 2)) setAct(w.ring.wild ? `LAND ON ${w.ring.name.toUpperCase()}` : `DOCK AT ${w.ring.name.toUpperCase()}`, dockAt); else if (storyDigHere()) setAct(chap().hoard ? 'DIG UP THE HOARD' : chap().search ? 'SEARCH THE WRECK' : 'DIG FOR THE MAP PIECE', storyDig); else if (save.hunt && !me.docked && Math.hypot(save.hunt.x - me.x, save.hunt.y - me.y) < .32) setAct('DIG FOR TREASURE', dig); else setAct(''); }
  else { const o = D.near, ashore = !onShip(D.x, D.y), la = lifeAct(); if (la) setAct(...la); else if (D.build) setAct(''); else if (pilot.done && deckAct()) setAct(...deckAct()); else if (o?.k === 'node') setAct(''); else if (o?.k === 'built') setAct(BUILD(o.b.id).use || BUILD(o.b.id).name.toUpperCase(), () => useBuilt(o)); else if (o?.k === 'loot') setAct(`OPEN THE ${o.l.name}`, () => lootView(o)); else if (D.boarding) setAct(''); else if (o?.k === 'gun' && !me.docked) setAct(o.side < 0 ? '◀ FIRE LEFT GUNS' : 'FIRE RIGHT GUNS ▶', () => fireMe(o.side)); else if (o?.k === 'gold') setAct('OPEN YOUR CHEST', () => useThing(o)); else if (o?.label) setAct(o.label, () => useThing(o)); else { const q = deckAct(); q ? setAct(...q) : setAct(''); }
    const said = ui.act.hidden ? '' : ui.act.textContent; D.sel = o && said && !D.build && said === (o.k === 'built' ? BUILD(o.b.id).use || BUILD(o.b.id).name.toUpperCase() : o.k === 'loot' ? `OPEN THE ${o.l.name}` : o.k === 'gun' ? o.side < 0 ? '◀ FIRE LEFT GUNS' : 'FIRE RIGHT GUNS ▶' : o.k === 'gold' ? 'OPEN YOUR CHEST' : o.label) ? o : null;
    setHint(D.raid && !D.lv ? raidHint() : D.bucket ? 'Carry the bucket up to the deck and dump it over the side.' : D.lv ? me.holes?.length ? 'Stand by a hole and hammer a patch over it, or fill a bucket.' : 'Open your BAG to build and place things here. Your gold is in the cabin at the stern.' : save.seen === 0 && !ashore ? 'Tap anywhere on deck to walk there, or drag. Tap the wheel to sail.' : ashore ? D.inCave === 2 ? 'Walk up to anyone and talk. A gold mark means they are looking for work.' : D.cove.wild ? D.inCave ? 'Walk up to ore to mine it. Walk to the daylight to go out.' : 'Walk up to a tree or a rock to work on it. The best ore is in the cave.' : D.cove.town ? 'Tap the market, tavern, shipwright or governor. Tap your ship to go back aboard.' : 'Tap the tavern, the shipwright or the cave. Tap your ship to go back aboard.' : me.docked ? `Tap the wheel to sail, or walk down the gangplank to ${D.cove?.town || D.cove?.wild ? D.cove.port.name : 'the cove'}.` : pilot.on ? pilot.mode === 'course' && w.target ? `${MATE.name} is sailing you to ${goalName()}. Tap the wheel to take over.` : `${MATE.name} has the wheel and is keeping clear of land. Tap the wheel to take over.` : `Tap the wheel to steer, or tap ${MATE.name} beside it to give orders.`); }
  for (const [b, s] of [[ui.fireL, -1], [ui.fireR, 1]]) { const k = clamp(1 - reload[s] / reloadMax(), 0, 1), hot = !!aimT[s] && !me.docked; b.classList.toggle('cool', k < 1 || !!me.docked); b.classList.toggle('ready', k >= 1 && hot); b.style.setProperty('--p', Math.round(k * 100) + '%'); text(b.lastChild, me.docked ? 'AT ANCHOR' : k < 1 ? 'LOADING' : hot ? dead(s, aimT[s]) ? 'PERFECT!' : 'IN RANGE!' : 'NO TARGET'); }
  const foe = helm && !me.docked ? w.lock || (battleT > 0 ? nearFoe(2) : null) : null, fp = $('#foe'); fp.hidden = !foe; if (foe) { text(fp.firstChild, (foe.name || foe.d.name).toUpperCase()); const bars = fp.querySelectorAll('s'); [foe.hp / foe.max, foe.rig ?? 1, foe.men ?? 1].forEach((v, i) => { bars[i].style.width = clamp(v, 0, 1) * 100 + '%'; }); }
  if (helm) { const [a, b] = SHOTS[shot()], sb = $('#shot'); text(sb.firstChild, a); text(sb.lastChild, b); const ids = fitNow.filter(q => PART(q)?.act); if (have('kit') > 0 && !me.docked) ids.push('kit'); const box = $('#acts'); if (box.dataset.ids !== ids.join()) { box.dataset.ids = ids.join(); box.replaceChildren(...ids.map(id => { const q = el('button', 'hb small ab'); q.append(el('b', '', id === 'kit' ? 'PATCH KIT' : PART(id).act)); q.dataset.key = ids.indexOf(id) + 1; q.addEventListener('pointerdown', e => { wake(); e.preventDefault(); id === 'kit' ? useKit() : useAct(id); }); return q; })); } ids.forEach((id, i) => { const k = id === 'kit' ? 1 : 1 - (cool[id] || 0) / PART(id).cd, q = box.children[i]; q.style.setProperty('--p', Math.round(k * 100) + '%'); q.classList.toggle('ready', k >= 1 && !me.docked); }); }
  if (frame++ % 4 && !panelsNow) return; panelsNow = 0; const d = me.d;
  { const q = w.who, fc = $('#qface'); fc.hidden = !q; if (q && fc.dataset.k !== q.k) { fc.dataset.k = q.k; drawFace(fc.getContext('2d'), q.look); } text($('#qhead'), q ? 'MEET' : '★ QUESTS'); text(ui.quest, q ? `${q.name}, ${q.here ? D.ashore && !onShip(D.x, D.y) ? 'follow the gold trail' : 'ashore here' : `in ${q.port.name}`}` : storyGoal()); } $('#quests').classList.toggle('news', save.st.phase !== 'go' && !!chap()); text(ui.bank, `BANKED ${num(save.bank)}`); ui.hullU.style.width = clamp(me.hp / maxHp(), 0, 1) * 100 + '%'; ui.hull.classList.toggle('low', me.hp < maxHp() * .3); text(ui.wanted, save.wanted >= 1 ? `WANTED ${'★'.repeat(Math.min(5, Math.floor(save.wanted)))}` : ''); text(ui.sname, d.name.toUpperCase());
  text(ui.sailT, me.docked ? 'AT ANCHOR' : SAILS[me.thr]); text(ui.knots, `${Math.round(Math.max(0, me.u) / d.speed * d.kn)} KN`);
  const t = w.target; if (t) { const Dd = Math.hypot(t.x - me.x, t.y - me.y), meet = save.course === 'story' && w.who; const job = save.course === 'job'; text(ui.cName, meet ? `MEET ${w.who.name.toUpperCase()}` : save.course === 'story' ? `★ ${(t.name || '').toUpperCase()}` : t.hunt ? 'TREASURE X' : job ? `THE ${save.job.name.toUpperCase()}` : t.d ? 'TREASURE GALLEON' : t.name.toUpperCase()); text(ui.cInfo, meet ? w.who.here ? `ASHORE IN ${t.name.toUpperCase()}` : `${t.name.toUpperCase()} · ${num(nm(Dd))} NM` : `${num(nm(Dd))} NM` + (t.hunt ? ' · DIG WHEN YOU GET THERE' : job ? (t.d ? ' · BOUNTY IN SIGHT' : ` · NEAR ${t.name.toUpperCase()}`) : t.d ? ` · TO ${t.dest?.name.toUpperCase()}` : t.home ? ' · YOUR HIDEOUT' : t.pax > .75 ? ' · BUSY LANES' : ' · TRADE ROUTES')); } else { text(ui.cName, 'NO COURSE'); text(ui.cInfo, 'CHOOSE WHERE TO SAIL'); }
  { const h = me.holes?.length || 0, f = me.flood || 0, b = $('#flood'); b.hidden = !h && f <= 0; if (!b.hidden) { b.classList.toggle('on', !!me.all); b.style.setProperty('--f1', Math.round(f * 100) + '%'); text(b.firstChild, h ? `${h} HOLE${h > 1 ? 'S' : ''}, ${Math.round(f * 100)}% FLOODED` : `${Math.round(f * 100)}% FLOODED`); text(b.lastChild, me.all ? 'ALL HANDS BAILING' : 'TAP: ALL HANDS BAIL'); } $('#crewB').classList.toggle('hungry', hungry()); }
  $('#buildbar').hidden = !D.build; document.body.classList.toggle('placing', !!D.build); if (D.build) { text($('#bInfo'), D.build.ok ? `${BUILD(D.build.id).name.toUpperCase()}: DRAG TO MOVE` : D.build.why); $('#buildbar').classList.toggle('bad', !D.build.ok); $('#bYes').disabled = !D.build.ok; }

  minimap();
}

/* ---------- the ship's wheel ---------- */
const wheel = $('#wheel'), wg = wheel.getContext('2d');
wheel.width = wheel.height = 104;
// carved and brass-bound: turned spokes with rounded grips, a jointed rim with brass rings and studs, and a rope whipping on the king spoke. The light stays put while the wheel turns
const WC = { wood: ramp('#9a6236'), pale: ramp('#b87c46'), dark: ramp('#5e3a22'), brass: ramp('#d89c34'), rope: ramp('#e4d2a4'), iron: ramp('#5a5260') };
function wheelAt(X, Y, r, t) { // [colour, which way its surface faces: along the radius and across it] at a spot on the wheel as carved, king spoke up
  const s = Math.PI / 4, k = Math.round(t / s), off = (t - k * s) * r, king = ((k % 8) + 8) % 8 === 0, grain = Math.sin(r * 2.1 + k * 5) * .06;
  if (r < 3.4) return [WC.brass, 0, 0, .35 - r * .06]; if (r < 4.2) return [WC.dark, 0, 0, -.3]; if (r < 7.6) return [WC.brass, (r - 5.9) / 2.4, 0, .05]; if (r < 8.3) return [WC.dark, 0, 0, -.35];
  if (r < 12.4) { const b = Math.abs(off) < 1 && r > 9.3 && r < 11.4; return b ? [WC.brass, 0, off, .35] : [WC.wood, (r - 10.4) / 3, 0, Math.sin(X * 1.4 + Y * .3) * .07]; } if (r < 13.2) return [WC.dark, 0, 0, -.2];
  if (r > 30 && r < 39.6) { const j = Math.abs(((t + s / 2) % s + s) % s - s / 2 + 0) * r, stud = Math.abs(off) < 1.15 && Math.abs(r - 34.8) < 1.15; if (stud) return [WC.brass, (r - 34.8) * .6, off * .6, .4]; if (r < 31.2 || r > 38.5) return [WC.brass, r < 31.2 ? -.5 : .5, 0, .05]; if (r < 31.9 || r > 37.8) return [WC.dark, 0, 0, -.1]; const seam = Math.abs(((t % s) + s) % s - s / 2) * r; if (seam < .45) return [WC.dark, 0, 0, -.35]; return [WC.pale, (r - 34.8) / 4.2, 0, Math.sin(t * 46 + Math.sin(r * 1.7)) * .08 + (Math.abs(r - 34.8) < .5 ? -.12 : 0)]; }
  let w = 0, c = WC.wood; if (r < 30) { const u = (r - 13) / 17; w = 1.35 + .95 * Math.sin(u * 3.14) ** 2 + (Math.abs(u - .16) < .05 || Math.abs(u - .84) < .05 ? .9 : 0); if (Math.abs(u - .16) < .05 || Math.abs(u - .84) < .05) c = WC.brass; } else if (r < 50.4) { const u = (r - 39.6) / 10.8; w = u < .12 ? 2.1 : u < .24 ? 1.2 : 1.3 + 1.35 * Math.sin((u - .2) * 3.4) ** .8; if (u < .12) c = WC.brass; if (!(w > 0)) w = .8; if (king && u > .3 && u < .86) c = Math.floor((r + off * .5) * 1.1) % 2 ? WC.rope : WC.dark; else if (king) c = WC.brass; }
  return Math.abs(off) < w ? [c, 0, off / w, grain] : null;
}
let wheelBuf = null;
function drawWheel(a) {
  const n = 104, h = n / 2, im = wheelBuf || (wheelBuf = wg.createImageData(n, n)), px = new Uint32Array(im.data.buffer); px.fill(0);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x + .5 - h, Y = y + .5 - h, r = Math.hypot(X, Y); if (r > 51.5) continue; const at = Math.atan2(Y, X), q = wheelAt(X, Y, r, at - a + Math.PI / 2); if (!q) continue; const [c, nr, nt, lift] = q, ux = X / (r || 1), uy = Y / (r || 1), nx = ux * nr - uy * nt, ny = uy * nr + ux * nt, v = .5 - (nx * .62 + ny * .78) * .55 + lift; px[y * n + x] = c[clamp((v * 3.4 + BAYER[(y & 3) * 4 + (x & 3)] * .45) | 0, 0, 3)]; }
  const ink = rgb(INK), src = px.slice(); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * n + x; if (src[k]) continue; if (x && src[k - 1] || x < n - 1 && src[k + 1] || y && src[k - n] || y < n - 1 && src[k + n]) px[k] = ink; } wg.putImageData(im, 0, 0);
}
let wp0 = 0, wid = null;
const wAng = e => { const r = wheel.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
wheel.addEventListener('pointerdown', e => { wake(); e.preventDefault(); wid = e.pointerId; wheel.setPointerCapture?.(e.pointerId); wheelHeld = true; wp0 = wAng(e); });
wheel.addEventListener('pointermove', e => { if (e.pointerId !== wid) return; let d = wAng(e) - wp0; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; wp0 += d; wheelA = clamp(wheelA + d, -3.2, 3.2); rudIn = clamp(wheelA / 2.4, -1, 1); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) wheel.addEventListener(t, e => { if (e.pointerId !== wid) return; wid = null; wheelHeld = false; rudIn = 0; });
for (const [id, side] of [['#fireL', -1], ['#fireR', 1]]) $(id).addEventListener('pointerdown', e => { wake(); e.preventDefault(); fireMe(side); });
$('#sailUp').addEventListener('click', () => setSail(me.thr + 1)); $('#sailDn').addEventListener('click', () => setSail(me.thr - 1)); $('#leave').addEventListener('click', leaveHelm); $('#shot').addEventListener('pointerdown', e => { wake(); e.preventDefault(); const k = Object.keys(SHOTS); save.shot = k[(k.indexOf(shot()) + 1) % 3]; sfx('tick'); }); $('#act').addEventListener('click', () => actFn?.());

/* ---------- walking: tap where to go, or drag anywhere to steer your feet ---------- */
const stickEl = $('#stick'), cv = $('#c');
cv.addEventListener('pointerdown', e => { wake(); if (helm || mapOpen) return; e.preventDefault(); if (D.build) { D.build.drag = e.pointerId ?? 1; cv.setPointerCapture?.(e.pointerId); dragBuild(e); return; } stick = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: false }; cv.setPointerCapture?.(e.pointerId); });
cv.addEventListener('pointermove', e => { if (D?.build?.drag != null && D.build.drag === (e.pointerId ?? 1)) { dragBuild(e); return; } if (!stick || e.pointerId !== stick.id) return; const dx = e.clientX - stick.x, dy = e.clientY - stick.y, m = Math.hypot(dx, dy);
  if (!stick.drag && m > 14) { stick.drag = true; D.path = null; D.goal = null; D.tap = null; stickEl.style.left = stick.x + 'px'; stickEl.style.top = stick.y + 'px'; stickEl.hidden = false; }
  if (!stick.drag) return; const k = Math.min(1, m / 44); walkIn = m > 6 ? [dx / m * k, dy / m * k] : [0, 0]; stickEl.firstChild.style.transform = `translate(${dx / Math.max(1, m) * Math.min(m, 30)}px,${dy / Math.max(1, m) * Math.min(m, 30)}px)`; });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { if (D?.build && D.build.drag != null) { D.build.drag = null; return; } if (!stick || e.pointerId !== stick.id) return; if (!stick.drag && t === 'pointerup' && !helm && !mapOpen) tapAt(e.clientX, e.clientY); stick = null; walkIn = [0, 0]; stickEl.hidden = true; stickEl.firstChild.style.transform = ''; });

/* ---------- quests: everything you are after, in one list ---------- */
let reading = false;
function quests() {
  const c = chap(), st = save.st, kids = [], tgt = storyTarget(), bar = v => { const b = el('div', 'bar'), u = el('u'); u.style.width = clamp(v, 0, 1) * 100 + '%'; b.append(u); return b; }, card = (side, title, ...k) => { const q = el('div', side ? 'q side' : 'q'); q.append(el('h3', '', title), ...k.filter(Boolean)); kids.push(q); };
  const go = (key, label) => { const b = btn(save.course === key ? 'Course is set' : label, () => { save.course = key; keep(); closeDrawer(); toast('COURSE SET. FOLLOW THE YELLOW ARROW', 'good', 2.6); }, 'brass'); b.disabled = save.course === key; return b; }, far = p => `${num(nm(Math.hypot(p.x - me.x, p.y - me.y)))} nm away`;
  if (c) { const who = st.phase === 'offer' ? c.giver : st.phase === 'back' ? c.report : c.talk, port = who && PORT(CAST[who]?.port), here = port && me.docked === port.id;
    const how = who && port ? here ? `${CAST[who].name} is ashore here, by the tavern. Go ashore and follow the gold trail.` : `Dock at ${port.name} and look for ${CAST[who].name} by the tavern.` : who ? 'Stay at sea. They will find you.' : c.dig ? st.lost ? 'The Jackal is running. Catch her and board her.' : `Sail onto the gold star on the map, then tap ${c.search ? 'SEARCH' : 'DIG'}.` : c.ship ? `She sails near ${PORT(c.ship.near).name}. Go there and she will show herself.` : c.pay ? 'Gold counts only while it is aboard your ship, so don\u2019t bank it.' : c.need && c.goal.startsWith('Plunder') ? 'Fire until a merchant gives up, then sail alongside and tap BOARD!' : 'Buy ships at Gull Cove and hire crew in any tavern.';
    const line = st.phase === 'go' && c.start?.length ? el('p', 'say', `\u201c${c.start[c.start.length - 1]}\u201d ${CAST[c.giver].name}`) : null;
    const nowP = el('p', 'now', w.who ? `Meet ${w.who.name} in ${w.who.port.name}` : storyGoal()); let top = nowP; if (w.who) { top = el('div', 'who'); top.append(face(w.who, 64), nowP); } card(0, 'THE RACE FOR ISLA\u2019S HOARD', top, el('p', '', how), line, bar(st.ch / STORY.length), tgt && !here ? el('p', '', `${tgt.name}: ${far(tgt)}`) : null, tgt && !here ? go('story', 'Set course') : null); }
  else card(0, 'THE RACE FOR ISLA\u2019S HOARD', el('p', 'now', 'You found the hoard'), el('p', '', 'You are the Captain of Gull Cove.'), bar(1));
  if (save.job) { const s = w.ships.find(q => q.mark && !q.sink), p = PORT(save.job.near); card(1, `BOUNTY: THE ${save.job.name.toUpperCase()}`, el('p', '', `Take her near ${p.name}, ${far(s || p)}. Reward ${gp(save.job.reward)} if you board her, half if she sinks.`), go('job', 'Set course')); }
  if (save.hunt) card(1, 'BURIED TREASURE', el('p', '', `X marks a spot ${save.hunt.where}, ${far(save.hunt)}. Sail onto it and tap DIG.`), go('hunt', 'Set course'));
  const gal = w.ships.find(s => s.prize && !s.sink && !s.looted); if (gal) card(1, 'TREASURE GALLEON', el('p', '', `A galleon full of silver is bound for ${gal.dest?.name || 'Spain'}, ${far(gal)}. She carries six guns a side.`), go('galleon', 'Give chase'));
  if (!save.job || !save.hunt) card(1, 'LOOKING FOR WORK', el('p', '', `Town taverns ${!save.job && !save.hunt ? 'offer bounties and sell treasure maps' : save.job ? 'sell treasure maps' : 'offer bounties'}.`));
  const nx = SHIPS.find(s => !save.fleet.includes(s.id) && s.price > 0); if (nx) card(1, `NEXT SHIP: ${nx.name.toUpperCase()}`, el('p', '', `${num(Math.min(save.bank, nx.price))} of ${gp(nx.price)} banked. Buy her from the shipwright at Gull Cove.`), bar(save.bank / nx.price));
  if (st.ch) { const ul = el('ul', 'qdone'); for (const d of STORY.slice(0, st.ch).reverse()) ul.append(el('li', '', d.goal)); kids.push(el('h3', 'sub', 'DONE'), ul); }
  drawer('QUESTS', kids); $('#coveBody').scrollTop = 0; reading = true;
}
$('#flood').addEventListener('pointerdown', e => { wake(); e.preventDefault(); allHands(); }); $('#crewB').addEventListener('click', () => { wake(); reading ? closeDrawer() : sheet(); });
$('#bagB').addEventListener('click', () => { wake(); reading ? closeDrawer() : bagView(); }); $('#bNo').addEventListener('click', () => endBuild(false)); $('#bTurn').addEventListener('click', () => { if (D.build) { D.build.f *= -1; sfx('tick'); } }); $('#bYes').addEventListener('click', () => endBuild(true));
$('#quests').addEventListener('click', () => { wake(); reading ? closeDrawer() : quests(); });

/* ---------- settings ---------- */
function settings() {
  closeDrawer(); const b = $('#menuBody'), dl = el('dl'); for (const [k, v] of [['Gold aboard', gp(save.gold)], ['Banked', gp(save.bank)], ['Fleet', `${save.fleet.length} ship${save.fleet.length > 1 ? 's' : ''}`], ['Ships plundered', num(save.plundered)], ['Shipwrecks', num(save.sunk)], ['Plunder in all', gp(save.earned)]]) dl.append(el('dt', '', k), el('dd', '', v));
  const keysP = document.body.classList.contains('keyed') ? [el('p', '', 'Keys: W and S raise and lower the sails, A and D turn the wheel, Q and E fire left and right, R changes shot, 1 to 9 use your gear, X leaves the wheel. On foot, W A S D walks and Space or E uses what is outlined. M map, J quests, B bag, C crew, F all hands bail, Esc closes. The mouse wheel sets the sails.')] : [];
  const how = el('p', '', 'On deck or ashore, tap where to walk, or drag. Tap the wheel to sail; tap LEAVE WHEEL to walk again. At the wheel, drag it to steer and set your sails. Quill, your first mate, takes over when you leave the wheel: tap Quill to give orders. Walk into a tavern and talk to people to hire them. When a ship sits in the gold band beside you, tap FIRE on that side. Wait until she is square in the middle of the band for a perfect broadside, and fire along the length of a ship to rake her. Tap the shot button to choose round shot for hulls, chain shot for sails or grapeshot for crews. When an enemy\u2019s band glows red she is about to fire, so turn or slow down. A ship only stops when chain shot has cut her sails. Then sail alongside, tap BOARD, cross the plank with your whole crew, beat hers and search her boxes. Bring gold home to Gull Cove and it goes into the treasure cave by itself: if you sink, the gold aboard is lost. Big hits punch holes in the hull and the sea pours in: your crew bails and patches, and tapping the blue box sends all hands. Land anywhere on a wild island to gather. Walk up to a tree or a rock, or tap it, and your axe or pickaxe comes out by itself. Each island has a cave with better ore for better tools. Open your BAG to craft, and to place what you make on either deck. Tap CREW to give sailors jobs and tune the ship. Plundered ships carry cargo too: sell it at a town market, where prices differ from town to town. While you have fewer than two wanted stars you can dock at any town to trade, buy treasure maps and take bounties in the tavern, repair, or pay the governor for a pardon. Banked gold buys new ships and refits at Gull Cove. Plunder makes you wanted, and navy frigates come hunting. To choose where to sail, tap the bar at the top or the little map in the corner, tap a place, then Set course. Keys: arrows or WASD, Q and E to fire, Space for the gold button, X to leave the wheel, M for the map.');
  const snd = btn(save.mute ? 'Sound: off' : 'Sound: on', () => { save.mute = save.mute ? 0 : 1; setSound(!save.mute); snd.textContent = save.mute ? 'Sound: off' : 'Sound: on'; keep(); }, 'brass'), reset = btn('New game', () => { if (reset.dataset.sure) { const m = save.mute; save = start0(); save.mute = m; save.seen = 4; save.moved = 1; keep(1); w.ships = []; board(); dock = { p: HOME, t: 9, on: 1 }; closeDrawer(); toast('A FRESH START IN A SLOOP', 'good'); } else { reset.dataset.sure = 1; reset.textContent = 'Tap again to lose every ship and all your gold'; } }, 'brass');
  const pic = btn(GFX.on ? 'Graphics: full' : 'Graphics: simple', () => { GFX.on = !GFX.on && GFX.ok; save.plain = GFX.on ? 0 : 1; keep(); pic.textContent = GFX.on ? 'Graphics: full' : 'Graphics: simple'; }, 'brass'); pic.disabled = !GFX.ok;
  b.replaceChildren(dl, ...keysP, how, snd, pic, reset); $('#menu').hidden = false; capTaps = 0;
}
/* The captain's own save, for whoever knows where it is: tap the word Settings seven times. loot.json, the best ship with the story finished,
   takes the place of the save in this browser. The old save is put by first and can be put back the same way */
const OLD_LS = KEY_LS + '-old'; let capTaps = 0;
const oldSave = () => { try { const o = JSON.parse(localStorage.getItem(OLD_LS) || 'null'); return o?.v === 3 ? o : null; } catch { return null; } };
function swapSave(n) { save = { ...start0(), ...rescale(n) }; w.ships = []; w.balls = []; pilot.on = 0; pilot.dock = 0; me.hook = null; board(); if (view.zoom) view.size(true); view.spr = {}; dock = tiedUp(); goldShow = save.gold; closeDrawer(); crewSync(); keep(1); }
const inFight = () => { if (!D.boarding && !D.raid && battleT <= 0) return false; toast('FINISH THE FIGHT FIRST', 'warn', 2.6); return true; };
async function maxOut() {
  if (inFight()) return; let r = null; try { const q = await fetch('loot.json?t=' + Date.now(), { cache: 'no-store' }); if (q.ok) r = await q.json(); } catch { /* no signal */ } if (r?.v !== 3) return toast('COULD NOT FETCH IT. CHECK YOUR CONNECTION AND TRY AGAIN', 'warn', 4); if (inFight()) return;
  keep(); if (!save.maxed) try { localStorage.setItem(OLD_LS, JSON.stringify(save)); } catch { return toast('NO ROOM TO KEEP YOUR OLD SAVE, SO NOTHING WAS CHANGED', 'warn', 4); }
  const o = save; for (const k of ['mute', 'plain', 'shot', 'tips', 'plundered', 'sunk']) if (o[k] != null) r[k] = o[k]; r.earned = Math.max(r.earned || 0, o.earned || 0); swapSave(r); big('CAPTAIN OF GULL COVE', 'The best ship on the sea is yours', 4); sfx('buy');
}
function putBack() { if (inFight()) return; const o = oldSave(); if (!o) return; swapSave(o); try { localStorage.removeItem(OLD_LS); } catch { /* fine */ } toast('YOUR OLD SAVE IS BACK', 'good', 4); }
const askTwice = (label, sure, f) => { const b = btn(label, () => { if (b.dataset.sure) f(); else { b.dataset.sure = 1; b.textContent = sure; } }, 'brass'); return b; };
$('#menu h2').addEventListener('pointerdown', () => { if (++capTaps !== 7) return; sfx('bell'); const k = [askTwice('Load the maxed-out captain', 'Tap again to replace your save', maxOut)]; if (oldSave()) k.push(askTwice('Put my old save back', 'Tap again to go back to it', putBack)); const tb = btn(TIMING.on ? 'Timing readout: on' : 'Timing readout: off', () => { TIMING.set(!TIMING.on); tb.textContent = TIMING.on ? 'Timing readout: on' : 'Timing readout: off'; }, 'brass'); k.push(tb); $('#menuBody').prepend(...k); $('#menuBody').scrollTop = 0; });
$('#gear').addEventListener('click', () => { wake(); $('#menu').hidden ? settings() : closeDrawer(); }); $('#menuX').onclick = closeDrawer; $('#coveX').onclick = closeDrawer;

/* ---------- saving: this browser at once, your Claude account when it answers ---------- */
let cloudIn = 0, db = null, dbBusy = 0, dbWant = 0, dbAt = 0;
let ready; const booted = new Promise(f => ready = f); // kept when the world and your ship are there
let settled = 0; // nothing is written until the game has started and any earlier save has been read
function keep(now) { if (!settled) return; save.t = Date.now(); save.away = awayPlan(); if (me) { save.x = me.x; save.y = me.y; save.h = me.h; save.hp = me.hp; } try { localStorage.setItem(KEY_LS, JSON.stringify(save)); } catch { /* fine */ } dbWant = 1; if (now) pushDb(); }
async function pushDb() { if (!db || dbBusy || !dbWant) return; dbBusy = 1; dbWant = 0; dbAt = Date.now(); try { await db.set(JSON.parse(JSON.stringify(save))); } catch { dbWant = 1; } dbBusy = 0; }
// everyone starts with nothing. Only the captain's own link, the one ending in ?captain, starts from loot.json
async function loadLoot() { if (hadSave || !/^\?captain\b/.test(location.search)) return; let q; for (let n = 0; n < 4 && !q?.ok; n++) { if (n) await new Promise(f => setTimeout(f, 700 * n)); q = await fetch('loot.json').catch(() => null); } /* leaving the page cuts the first try short, and that must not count as a new game */ if (!q?.ok) return; const r = await q.json(); if (r?.v !== 3) return; save = { ...start0(), ...rescale(r) }; w.ships = []; board(); dock = tiedUp(); settled = 1; keep(); }
(async () => { try { booted.then(() => { if (window.claude?.use) settled = 1; }); if (!window.claude?.use) { await booted; return void await loadLoot(); } const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!d || !u) return; const id = await u.id(); if (!id) return; const ref = d.doc(`data/users/${id}/pirate`), snap = await ref.get(); await booted;
  if (snap.exists && !snap.metadata?.fromCache) { const r = JSON.parse(JSON.stringify(snap.data())); if (r && r.v === 3 && (r.t || 0) > (save.t || 0) + 2000 && (T < 30 || (save.plundered === 0 && save.bank < 1))) { const m = save.mute; save = { ...start0(), ...rescale(r) }; save.mute = m; if (save.st?.v !== 3) save.st = { v: 3, ch: 0, phase: 'offer', base: 0 }; w.ships = []; const a0 = save.away, t0 = save.t; board(); dock = tiedUp(); try { sailOn(a0, (Date.now() - t0) / 1000); } catch (e) { console.error(e); } try { localStorage.setItem(KEY_LS, JSON.stringify(save)); } catch { /* fine */ } } } db = ref; dbWant = 1; pushDb(); } catch { /* play on with this browser's save */ } finally { await booted; settled = 1; cloudIn = 1; try { makeGood(); rehome(); } catch (e) { console.error(e); } } })();
window.claude?.hot?.snapshot?.(() => ({ save }));

/* ---------- keys, gestures, no zooming, no magnifier ---------- */
document.addEventListener('pointerdown', () => wake(), { capture: true });
document.addEventListener('touchstart', e => { if (!e.target.closest?.('button, .drawer, #chart, #pick, #toasts, #map')) e.preventDefault(); }, { passive: false }); document.addEventListener('selectstart', e => e.preventDefault());
document.addEventListener('touchmove', e => { if (e.touches.length > 1 || e.scale && e.scale !== 1 || !e.target.closest?.('.drawer, #pick')) e.preventDefault(); }, { passive: false });
for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
let tapT = 0; document.addEventListener('touchend', e => { const now = e.timeStamp; if (now - tapT < 320 && !e.target.closest?.('button')) e.preventDefault(); tapT = now; }, { passive: false }); document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) e.preventDefault(); }, { passive: false }); addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && /^(Equal|Minus|NumpadAdd|NumpadSubtract|Digit0|Numpad0)$/.test(e.code)) e.preventDefault(); }, { capture: true }); addEventListener('contextmenu', e => e.preventDefault());
const KM = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' };
// the keys, shown on the buttons themselves once there is a keyboard about
const keyed = on => document.body.classList.toggle('keyed', on); keyed(matchMedia('(hover: hover) and (pointer: fine)').matches); addEventListener('touchstart', () => keyed(false), { capture: true, passive: true });
for (const [id, k] of [['fireL', 'Q'], ['fireR', 'E'], ['sailUp', 'W'], ['sailDn', 'S'], ['shot', 'R'], ['leave', 'X'], ['act', 'SPACE'], ['crewB', 'C'], ['bagB', 'B'], ['quests', 'J'], ['flood', 'F'], ['bYes', 'ENTER'], ['bTurn', 'T'], ['bNo', 'ESC']]) $('#' + id).dataset.key = k;
const sheetOpen = () => ['#cove', '#menu'].map($).find(q => !q.hidden), toggle = f => reading || sheetOpen() ? closeDrawer() : f();
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; wake(); keyed(true); const c = e.code, sh = sheetOpen(), go = (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') && !e.repeat, done = () => e.preventDefault();
  if (c === 'Escape') { if (D.build) endBuild(false); else if (sh || mapOpen) { closeDrawer(); closeMap(); } else settings(); return done(); }
  if (c === 'KeyM') { mapOpen ? closeMap() : openMap(); return done(); } if (c === 'KeyJ') { toggle(quests); return done(); } if (!mapOpen && c === 'KeyC') { toggle(() => sheet()); return done(); } if (!mapOpen && c === 'KeyB') { toggle(bagView); return done(); }
  if (mapOpen) { if (go && document.activeElement?.tagName !== 'BUTTON') { $('#pick .brass')?.click(); done(); } else if (KM[c]) { const s = 46 / mapK, q = KM[c]; moveMap(mapX + (q === 'right' ? s : q === 'left' ? -s : 0), mapY + (q === 'down' ? s : q === 'up' ? -s : 0), mapK); drawMap(); done(); } else if (c === 'Equal' || c === 'Minus') { zoomMap(mapK * (c === 'Equal' ? 1.3 : .77), mapW / 2, mapH / 2); done(); } return; }
  if (sh) { if (go && document.activeElement?.tagName !== 'BUTTON') { const p = $('#coveBody .line') && $('#coveBody').lastElementChild; if (p?.tagName === 'BUTTON') p.click(); done(); } else if (KM[c] === 'up' || KM[c] === 'down') { sh.lastElementChild.scrollBy(0, KM[c] === 'down' ? 90 : -90); done(); } return; } // Space turns the page when somebody is speaking
  if (D.build) { if (go) endBuild(true); else if (c === 'KeyT') $('#bTurn').click(); else if (KM[c]) { const B = D.build, q = KM[c], g = B.lv ? D.bl : D.g; B.z = clamp(B.z + (q === 'up' ? .25 : q === 'down' ? -.25 : 0), -g.L / 2, g.L / 2); B.x = clamp(B.x + (q === 'right' ? .25 : q === 'left' ? -.25 : 0), -g.B / 2, g.B / 2); if (BUILD(B.id).rail) B.x = railAt(g, q === 'left' ? -1 : q === 'right' ? 1 : B.x, B.z); B.drag = null; buildTick(); } else return; return done(); }
  if (KM[c]) { keys[KM[c]] = 1; if (helm && !e.repeat) { if (KM[c] === 'up') setSail(me.thr + 1); if (KM[c] === 'down') setSail(me.thr - 1); } }
  else if (c === 'KeyQ' && helm) fireMe(-1); else if (c === 'KeyE') { if (helm) fireMe(1); else if (!e.repeat) actFn?.(); } else if (c === 'KeyR' && helm) { const k = Object.keys(SHOTS); save.shot = k[(k.indexOf(shot()) + 1) % 3]; } else if (/^Digit[1-9]$/.test(c) && helm) $('#acts').children[c.slice(5) - 1]?.dispatchEvent(new PointerEvent('pointerdown', { cancelable: true }));
  else if (c === 'KeyF') { if (!$('#flood').hidden) allHands(); } else if (c === 'KeyX') leaveHelm(); else if (go) { if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur(); actFn?.(); } else return; done();
});
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
let rollT = 0; $('#c').addEventListener('wheel', e => { if (!helm || Math.abs(e.deltaY) < 4 || e.timeStamp - rollT < 260) return; rollT = e.timeStamp; setSail(me.thr + (e.deltaY < 0 ? 1 : -1)); }, { passive: true }); // the mouse wheel sets the sails too
addEventListener('keyup', e => { const k = KM[e.code]; if (k) keys[k] = 0; });
addEventListener('resize', () => { view.fit(); if (mapOpen) { sizeMap(); moveMap(mapX, mapY, mapK); drawMap(); } });
let hiddenAt = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { hiddenAt = Date.now(); keep(1); AC?.suspend?.(); } else { AC?.resume?.(); last = 0; if (hiddenAt && Date.now() - hiddenAt > 4000) try { sailOn(save.away, (Date.now() - hiddenAt) / 1000); } catch (e) { console.error(e); } if (hiddenAt && Date.now() - hiddenAt > 3e4 && !D?.boarding && battleT <= 0) FRESH(); hiddenAt = 0; } });
addEventListener('pagehide', () => keep(1));

// the world moves in even steps of 1/60 s; the picture shows the moment in between, so nothing judders when the phone's frames come unevenly
const movers = () => [[me, .2], [D, 6], ...w.ships.map(s => [s, .2])];
const mark = () => { for (const [o] of movers()) { o.x0 = o.x; o.y0 = o.y; } };
function between(f) { const back = []; for (const [o, far] of movers()) if (o && o.x0 != null && Math.hypot(o.x - o.x0, o.y - o.y0) < far) { back.push([o, o.x, o.y]); o.x = lerp(o.x0, o.x, f); o.y = lerp(o.y0, o.y, f); } return () => { for (const [o, x, y] of back) { o.x = x; o.y = y; } }; }
/* A hidden timing readout, off unless turned on: in Settings tap the word Settings seven times, then Timing readout. It shows how long frames take and what took the time,
   and what the last change between the wheel and the deck cost, so a screenshot from the phone itself says where any stall comes from. It is kept in this browser only, never in the save */
const TIMING = (() => {
  const K = 'black-gull-timing', T = { on: false, part: {}, sw: null, last: '' }; try { T.on = localStorage.getItem(K) === '1' || /[?&]timing\b/.test(location.search); } catch { /* fine */ }
  let box = null, gaps = [], show = 0; const now = () => performance.now(), ms = v => v < 10 ? v.toFixed(1) : Math.round(v) + '';
  T.add = (k, v) => { T.part[k] = (T.part[k] || 0) + v; };
  T.time = (k, f) => { if (!T.on) return f(); const t = now(); try { return f(); } finally { T.add(k, now() - t); } };
  T.set = on => { T.on = on; try { on ? localStorage.setItem(K, '1') : localStorage.removeItem(K); } catch { /* fine */ } if (!on && box) { box.remove(); box = null; } };
  T.switched = (to, cost) => { if (!T.on) return; T.sw = { to, cost, t0: now(), worst: 0, slow: 0, n: 0, why: {} }; };
  T.frame = (gap, work) => { if (!T.on) return; const t = now(); gaps.push([t, gap, work]); while (gaps.length && gaps[0][0] < t - 3000) gaps.shift(); const s = T.sw; if (s && t - s.t0 < 3000) { s.n++; if (gap > 20) s.slow++; if (gap > s.worst) { s.worst = gap; s.why = { ...T.part }; } } else if (s && !s.done) { s.done = 1; T.last = `last change to ${s.to}: ${ms(s.cost)} ms to change, then longest frame ${ms(s.worst)} ms, ${s.slow} of ${s.n} frames over 20 ms. Longest frame spent: ${Object.entries(s.why).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => k + ' ' + ms(v)).join(', ')}`; }
    const parts = T.part; T.part = {}; if (t - show < 500) return; show = t; if (!box) { box = document.createElement('div'); box.id = 'timing'; document.body.append(box); }
    const n = gaps.length, fps = n > 1 ? (n - 1) / ((gaps[n - 1][0] - gaps[0][0]) / 1000) : 0, worst = Math.max(...gaps.map(g => g[1])), slow = gaps.filter(g => g[1] > 20).length, wk = gaps.reduce((a, g) => a + g[2], 0) / Math.max(1, n);
    box.textContent = `${fps.toFixed(0)} fps, longest ${ms(worst)} ms, ${slow} slow in 3 s, work ${ms(wk)} ms a frame\nthis frame: ${Object.entries(parts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => k + ' ' + ms(v)).join(', ')}\n${GFX.on ? 'fine graphics' + (G_Q() < 1 ? ' (lighter)' : '') : 'plain graphics'}, ${view.W}x${view.H} at ${devicePixelRatio}x\n${T.last || 'no change of view yet'}`; };
  const G_Q = () => GFX.q ?? 1; return T;
})();
const camF = [0, 0];
function loop(now) {
  requestAnimationFrame(loop); const tStart = performance.now(), gapMs = last ? now - last : 16.7; const dt = last ? Math.min(.1, (now - last) / 1000) : 1 / 60; last = now;
  TIMING.time('game', () => { acc = Math.min(acc + dt, .1); while (acc >= 1 / 60) { mark(); step(1 / 60); acc -= 1 / 60; } });
  const settle = between(clamp(acc * 60, 0, 1));
  const c = view.cam, lead = helm ? 1.4 : 0, z = helm ? me.d.zoom : deckZoom(), rot = helm ? 0 : me.h, q = 1 - Math.exp(-dt * 3); let tx = me.x + Math.sin(me.h) * me.u * lead, ty = me.y - Math.cos(me.h) * me.u * lead;
  const foe = helm && battleT > 0 ? w.lock || nearFoe(1.9) : null; camF[0] = lerp(camF[0], foe ? clamp((foe.x - me.x) * .4, -.55, .55) : 0, dt * 1.6); camF[1] = lerp(camF[1], foe ? clamp((foe.y - me.y) * .4, -.6, .6) : 0, dt * 1.6); if (helm) { tx += camF[0]; ty += camF[1]; const [ax, ay] = aheadFit(tx - me.x, ty - me.y, z, dt); tx = me.x + ax; ty = me.y + ay; }
  if (!helm) { // on foot the view follows you along a long deck, and anywhere ashore
    const off = !onShip(D.x, D.y), Ls = D.g.L * PPM * DS, Bs = D.g.B * PPM, f = off ? 1 : clamp((Ls - view.H * (view.W > view.H ? .9 : .45)) / Ls, 0, 1), ox = off ? D.x : D.x * clamp((Bs - view.W * .7) / Bs, 0, 1), oy = Math.min((D.y * DS - (D.h || 0) * DC * PPM) * f, D.inCave === 1 ? -D.cove.room.z0 * PPM * DS - D.cove.hq * DC * PPM - view.H * .3 : 1e9), co = Math.cos(c.rot), si = Math.sin(c.rot);
    const B = D.build; if (B && !B.drag) { const q = clamp((Ls - view.H * .3) / Ls, 0, 1); D.camX = lerp(D.camX || 0, 0, Math.min(1, dt * 4)); D.camY = lerp(D.camY || 0, (-B.z * PPM * DS - (B.lv ? D.bl.fl : 0) * DC * PPM) * q, Math.min(1, dt * 4)); } else if (!B) D.camX = lerp(D.camX || 0, ox, Math.min(1, dt * 4)); if (!B) D.camY = lerp(D.camY || 0, oy, Math.min(1, dt * 4)); tx += (D.camX * co - D.camY * si) / c.z; ty += (D.camX * si + D.camY * co) / c.z; }
  let qh = q; if (helm) { const cx = c.x - me.x, cy = c.y - me.y, f = aheadFit(cx, cy, z, dt, 1); qh = 1 - Math.exp(-dt * (3 + Math.min(9, Math.hypot(f[0] - cx, f[1] - cy) * z * .35))); } // where the camera still lags a fast turn and her stern nears the edge or the buttons, it catches up faster
  c.x = lerp(c.x, tx, helm ? qh : 1); c.y = lerp(c.y, ty, helm ? qh : 1); c.z = Math.exp(lerp(Math.log(c.z), Math.log(z), q)); c.rot += angDiff(c.rot, rot) * q; if (Math.abs(c.z - z) < .02) c.z = z;
  // the picture leans and lifts with the deck, a little larger than the screen so no edge shows
  { const s = view.sway, on = view.swayK = clamp((view.swayK || 0) + (s && !calm ? dt : -dt) * 1.2, 0, 1), sw = view.swayV || (view.swayV = [0, 0, 0, 0]); for (let i = 0; i < 4; i++) sw[i] = s ? s[i] : sw[i] * Math.exp(-dt * 4); let x = sw[0] * view.k * on, y = sw[1] * view.k * on, t = '', zk = 0; const W2 = cv.clientWidth / 2 || 1, H2 = cv.clientHeight / 2 || 1, th = Math.abs(sw[2] * on), cover = on > 0 ? 1.004 + Math.max((Math.abs(x) + H2 * th) / W2, (Math.abs(y) + W2 * th) / H2) : 1; /* large enough that no edge ever shows, however far she leans or lifts */ { const R = D?.raid, e = R?.eye; if (R?.zk > .01 && e) { zk = R.zk * .42; const H = cv.clientHeight, W = cv.clientWidth, px = view.deckAt[0] + e.x, py = view.deckAt[1] + e.y * DS - (e.h || 0) * DC * PPM - 10, mx = W / 2 * zk * .92, my = H / 2 * zk * .92; x += clamp((.5 - px / view.W) * W * (1 + zk), -mx, mx); y += clamp((.46 - py / view.H) * H * (1 + zk), -my, my); } } if (view.shake > .2 && !calm) { x += (Math.random() - .5) * view.shake * 2; y += (Math.random() - .5) * view.shake * 2; view.shake *= Math.pow(.02, dt); } else view.shake = 0;
    if (on > 0 || view.shake || zk) t = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${(sw[2] * on).toFixed(4)}rad) scale(${(Math.max(cover, 1 + on * .078 + sw[3] * on * .0024) + zk).toFixed(4)})`; if (cv.style.transform !== t) cv.style.transform = view.tc.style.transform = t; }
  w.smelt = fireLit() ? 1 : 0; if (reading) { fireView?.tick(dt); liveView?.(); } else fireView = null; if (mapOpen && (chartT += dt) > .4) { chartT = 0; mapDirty = true; } w.gold = save.gold; w.cap = holdCap(); w.capBase = holdBase(); w.capChest = cofferCap(); w.crates = crates(); w.ccap = cargoCap(); w.calmSky = battleT > 0; GFX.watch(dt); warmShore(); if (!mapOpen) { TIMING.time('draw', () => view.draw(w)); TIMING.time('fade', () => view.blend(dt)); TIMING.time('words', () => view.words()); } else if (mapDirty) drawMap(); settle(); panels(dt); soundTick(Math.max(0, me.u) / me.d.speed, me.thr, me.docked ? 'cove' : D.raid ? D.raid.go && !D.raid.won ? 'battle' : 'sea' : battleT > 0 || w.ships.some(s => s.navy && !s.sink && Math.hypot(s.x - me.x, s.y - me.y) < 2.5) ? 'battle' : 'sea');
  saveT += dt; if (saveT > 5) { saveT = 0; TIMING.time('save', () => keep()); } if (db && dbWant && Date.now() - dbAt > 20e3) pushDb(); TIMING.frame(gapMs, performance.now() - tStart);
}
async function boot(data) {
  await LOAD.step(.2, 'Drawing the coastlines'); buildWorld(); if (!hadSave) save = start0(); /* the cove's own place is only known once the world is made */ await LOAD.step(.45, 'Filling the sea'); GFX.init(); await LOAD.step(.6, 'Rigging your ship');
  const h = data?.save; if (h && h.v === 3 && (h.t || 0) >= (save.t || 0)) save = { ...save, ...h }; setSound(!save.mute); if (save.plain) GFX.on = false; const a0 = save.away, t0 = save.t; board(); dock = tiedUp(); drawWheel(0); if (cloudIn) { makeGood(); rehome(); } try { sailOn(a0, (Date.now() - t0) / 1000); } catch (e) { console.error(e); }
  ready(); await LOAD.step(.78, 'Waking the crew'); chartBase(2 * WS); await LOAD.step(.88, 'Raising the anchor'); try { view.draw(w); } catch (e) { console.error(e); } LOAD.done();
  requestAnimationFrame(loop); document.fonts?.load('16px "Jersey 15"').then(() => { view.spr = {}; labels.clear(); mapDirty = true; });
}
window.claude?.hot?.ready ? window.claude.hot.ready(d => void start(d)) : start(window.claude?.hot?.data ?? {});
function start(d) { boot(d).catch(e => { console.error(e); LOAD.fail(); }); }
