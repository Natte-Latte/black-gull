/* Raids. A ship with her sails cut lies still, so you come alongside and lay a plank across. You see both decks at once, walk over yourself with your whole crew behind you,
   beat her crew, then search her strongbox, crates and barrels for what you want. To leave, walk home over the plank and take your wheel. */
const cutDown = s => (s.rig ?? 1) <= .15, GAP = 1.5; // GAP: metres of water between the two rails
// how many men she has for each one your ship would usually bring. Quill stays behind to mind your wheel; everyone else goes
const FOE_N = { ketch: .75, trader: .95, mbrig: .95, indiaman: 1, treasure: 1.05, navy: 1.05, redwake: 1.15, jackal: .95, cutter: .8 }, usualCrew = () => Math.min(44, Math.ceil(HOMEBERTHS(me.d) * .7));
const foesUp = () => D.raid ? D.npcs.filter(c => c.foe && !c.down).length : 0, across = c => !c.lv && c.x > (D.g.hw(0) + .3) * PPM;

// armed ships that aren't the navy's: all in dark red, so you can tell them from your own in a crowd
const GUARDS = [['#8a2430', '#e8b088'], ['#7a1f2a', '#8a5a3a'], ['#9a2c34', '#c08860']].map(([shirt, skin]) => ({ shirt, pants: '#2a2234', hat: '#1a1422', band: '#e8c23a', skin }));

/* ---------- what she carries ---------- */
// one list for each thing you can open: { k, n }. Trade goods are g_sugar and so on, and gold is gold
function herHold(s) {
  if (s.hold) return s.hold; const big = Math.max(0, PREY.indexOf(s.d)), size = clamp(Math.round(s.d.len / 9), 2, 6), R = Math.random, pack = l => { const o = []; for (const [k, n] of l) { const q = o.find(e => e.k === k); if (q) q.n += n; else if (n > 0) o.push({ k, n }); } return o; };
  const kinds = ['sugar', 'rum', 'tobacco', 'cacao', 'hides', 'indigo', 'cloth', 'silk', 'spices', 'wine'].sort(() => R() - .5), loot = [];
  loot.push({ k: 'chest', name: s.navy ? 'PAY CHEST' : 'STRONGBOX', in: pack([['gold', Math.round(s.gold * (1 + .012 * crewN()) * (has('sun') ? 1.2 : 1) * K('plunder') * (.85 + .4 * clamp(s.hp / s.max, 0, 1)))], ...(s.d.len > 40 && R() < .35 ? [['moon', 1 + (R() * 2 | 0)]] : [])]) });
  let goods = s.navy ? 2 : Math.round((2 + R() * 4) * (1 + big * .6)); const nc = Math.ceil(size / 2), nb = size - nc + 1;
  for (let i = 0; i < nc; i++) { const n = i === nc - 1 ? goods : Math.ceil(goods / nc); goods -= n; loot.push({ k: 'crate', name: 'CRATE', in: pack(n > 3 ? [['g_' + kinds[i], Math.ceil(n / 2)], ['g_' + kinds[i + 4], n >> 1]] : [['g_' + kinds[i], Math.max(1, n)]]) }); }
  const stores = s.navy ? [['shot', 12], ['iron', 3], ['wood', 5], ['cloth', 3]] : [['wood', 5], ['cloth', 4], ['fruit', 5], ['fish', 5], ['shot', 8], ['iron', 2], ['stone', 4]];
  for (let i = 0; i < nb; i++) { const a = [...stores].sort(() => R() - .5).slice(0, 2); loot.push({ k: 'barrel', name: 'BARREL', in: pack(a.map(([k, n]) => [k, Math.max(1, Math.round(n * (.6 + R() * .7)))])) }); }
  return s.hold = loot;
}
const lootName = k => k === 'gold' ? 'gold' : k.startsWith('g_') ? `${k.slice(2)} crates` : nameOf(k).toLowerCase();
const GOODC = { sugar: '#f8f4ea', rum: '#8a4a22', tobacco: '#9a7038', cacao: '#5a3222', hides: '#b88a5c', ginger: '#d8b070', indigo: '#4a4ac0', timber: '#b08050', wine: '#8a2040', cloth: '#d8c8a0', silk: '#e86aa0', spices: '#e8742a' };
// little pictures for the loot list: a pile of coins, or an open crate with the goods heaped in it
function lootIcon(k) {
  const p = new Pix(26, 26, 13, 13, 18, DP), R = rng(k.length * 17 + 3);
  if (k === 'gold') for (let i = 0; i < 26; i++) { const a = R() * 6.283, t = R(); p.ball(i % 4 ? '#ffc23a' : '#fff0a0', Math.cos(a) * (1 - t) * .75, .1 + t * .6, Math.sin(a) * (1 - t) * .5, .15, .1, .95); }
  else { box(p, '#8a6238', 0, 0, 0, 1.35, .6, .9, 1); box(p, '#5e4024', 0, .26, -.46, 1.37, .07, .02, 1); for (let i = 0; i < 16; i++) p.ball(GOODC[k.slice(2)] || '#d8b078', (R() - .5) * 1, .62 + R() * .2, (R() - .5) * .55, .2, undefined, .7 + R() * .3); }
  return p.done();
}
// the things on her deck, shut and full or open and empty
const boxPix = (k, open) => boxPix[k + open] || (boxPix[k + open] = (() => {
  const p = new Pix(34, 40, PPM, 17, 28, DP);
  if (k === 'barrel') { p.bone('#8a5a30', [0, 0, 0], [0, 1, 0], .46, .43); for (const y of [.18, .52, .84]) for (let i = 0; i < 8; i++) { const a = i / 8 * 3.142, b = (i + 1) / 8 * 3.142; p.bone('#5a5a6a', [Math.cos(a) * .46, y, -Math.sin(a) * .46], [Math.cos(b) * .46, y, -Math.sin(b) * .46], .055); } if (open) p.ball('#22140e', 0, 1.02, 0, .36, .36 * DS, .8); else p.ball('#b8844c', 0, 1.04, 0, .42, .42 * DS, .85); return p.done(); }
  const [w, l, h, c, band] = k === 'chest' ? [1.35, .9, .62, '#7a3a20', '#ffc23a'] : [1.2, 1.1, .85, '#a87c4a', '#6e4a2a'];
  box(p, c, 0, 0, 0, w, h, l, 1); for (const x of k === 'chest' ? [-.5, 0, .5] : [-w / 2 + .1, w / 2 - .1]) box(p, band, x, 0, 0, .12, h + .02, l + .04, 1); if (k === 'crate') box(p, band, 0, h * .42, 0, w + .04, .1, l + .04, 1);
  if (open) { box(p, '#1c100c', 0, h, 0, w - .2, .03, l - .2, 1); if (k === 'chest') box(p, c, 0, h, l / 2 + .08, w, .55, .12, 1); else box(p, '#b88a56', w * .45, h, .1, .3, .08, l, 1); }
  else { box(p, k === 'chest' ? '#8e4828' : '#b88a56', 0, h, 0, w + .04, k === 'chest' ? .24 : .08, l + .04, 1); if (k === 'chest') { box(p, '#ffc23a', 0, h, 0, .14, .26, l + .08, 1); box(p, '#ffe88a', 0, h - .2, -l / 2 - .04, .26, .26, .03, 1); } }
  return p.done(); })());
// take one thing out of a box. Gold goes to the captain's chest, trade goods to the hold, supplies to the bag and then the barrels
function lootOne(o, e, quiet) {
  const got = e.k === 'gold' ? takeGold(e.n) : e.k.startsWith('g_') ? addCargo(e.k.slice(2), e.n) : e.n - give(e.k, e.n); e.n -= got; if (e.n <= 0) o.in.splice(o.in.indexOf(e), 1); if (o.k === 'chest' && !D.boarding.looted) lootShip(D.boarding);
  if (got) { (D.pops || (D.pops = [])).push({ x: o.ox, y: o.oy, t: -.2 * D.pops.length, s: `+${num(got)} ${lootName(e.k).toUpperCase()}`, c: e.k === 'gold' ? '#ffc23a' : '#8fe8a0' }); sfx(e.k === 'gold' ? 'coins' : 'thud'); }
  if (e.n > 0 && !quiet && e.k !== 'gold') toast(e.k.startsWith('g_') ? 'YOUR CARGO HOLD IS FULL. SELL SOME IN A TOWN' : 'YOUR BAG AND BARRELS ARE FULL', 'warn', 2.4); keep(); return got; }
const emptied = () => { if (D.raid && D.raid.loot.every(o => !o.in.length) && !D.raid.clean) { D.raid.clean = 1; toast('SHE\u2019S PICKED CLEAN. CROSS BACK AND TAKE YOUR WHEEL', 'good', 3.5); } };
function takeAll(list) { let left = 0; if (list.length > 1) for (const q of D.raid.drops) { takeGold(q.g); q.got = 1; } for (const o of list) for (const e of [...o.in]) { lootOne(o, e, 1); if (e.n > 0) left = 1; } if (left) toast('NO ROOM FOR THE REST', 'warn', 2.6); emptied(); }
function lootView(o) {
  if (!D.raid) return; const l = o.l, redo = () => { if (l.in.length) keepScroll(() => lootView(o)); else closeDrawer(); emptied(); }, kids = []; l.ox = o.px; l.oy = o.y; o.seen = 1;
  if (!l.in.length) return toast('NOTHING LEFT IN IT', '', 1.4);
  const g = el('div', 'slots lootgrid'); for (const e of [...l.in]) { const b = el('button', 'slot'); b.type = 'button'; b.setAttribute('aria-label', `Take ${e.n} ${lootName(e.k)}`); const c = e.k === 'gold' || e.k.startsWith('g_') ? (() => { const c = el('canvas', 'pic'), s = lootIcon(e.k); c.width = c.height = 26; c.getContext('2d').drawImage(s.cv, 0, 0); return c; })() : buildIcon(e.k); b.append(c, el('span', '', num(e.n)), el('em', '', lootName(e.k))); b.addEventListener('click', () => { lootOne(l, e); redo(); }); g.append(b); }
  const row = el('div', 'acts2'); row.append(btn('TAKE ALL', () => { takeAll([l]); closeDrawer(); }, 'brass')); if (!foesUp() && D.raid.loot.filter(q => q.in.length).length > 1) row.append(btn('CREW, TAKE THE LOT', () => { for (const q of D.raid.items) if (q.l) { q.l.ox = q.px; q.l.oy = q.y; } takeAll(D.raid.loot); closeDrawer(); }, 'brass'));
  kids.push(el('p', '', 'Tap what you want.'), g, row, el('p', '', `Room for ${num(Math.max(0, holdCap() - save.gold))} gold and ${Math.max(0, cargoCap() - crates())} crates. ${bag().filter(q => !q).length} of ${BAG()} pockets are empty.`)); pause(l.name, kids); sfx('tick');
}

/* ---------- swinging over on ropes ---------- */
// some of the crew stand up on the rail with a rope in hand, and the lookouts stay aloft with theirs. When you step on the plank they all swing over
function mountRopes() {
  const R = D.raid, g = D.g, H = R.g, lim = Math.min(g.L, H.L) * .34, spots = []; for (let z = 1.9; z < lim; z += 1.7) spots.push(z, -z); const crew = D.crew.filter(c => c.ally), up = crew.filter(c => c.role === 'nest'), low = crew.filter(c => c.role !== 'nest'); let n = 0;
  const rig = (c, x0, z0, h0, life) => { const z1 = clamp(z0 + (Math.random() - .5) * 1.6, -lim, lim), q = nearOpen(D.grid, ...cellOf(D.grid, (R.off - H.hw(z1) + 1.6 + Math.random() * 1.6) * PPM, -z1 * PPM), 9); if (!q) return; const x1 = D.grid.x0 + (q[0] + .5) * CELL, y1 = D.grid.y0 + (q[1] + .5) * CELL; if (x1 < (R.off - H.hw(0)) * PPM) return;
    c.rope = { x0, y0: -z0 * PPM, h0, x1, y1, h1: cellH(D.grid, ...q), t: -.1 - n * .13 - Math.random() * .12, life, top: Math.max(7.5, h0 + 3) }; n++; Object.assign(c, { x: c.rope.x0, y: c.rope.y0, h: h0, path: null, moving: false, dir: 3 }); };
  low.sort(() => Math.random() - .5).slice(0, Math.min(spots.length, 12, Math.max(1, Math.round(low.length * .4)))).forEach((c, i) => { const z = spots[i]; rig(c, (g.hw(z) - .1) * PPM, z, g.lv(z) + g.bh + .05, 1.3); });
  up.forEach(c => rig(c, 0, -c.y / PPM, c.h, 1.7));
}
const swingAt = (r, k) => { const a = .5 - .5 * Math.cos(k * 3.1416), half = Math.hypot(r.x1 - r.x0, 1) / 2 / PPM, len = Math.hypot(half, r.top - r.h0 * .5), u = (a - .5) * 2 * half, arc = r.top - Math.sqrt(Math.max(1, len * len - u * u)); return [lerp(r.x0, r.x1, a), lerp(r.y0, r.y1, a), lerp(r.h0, r.h1 + 1.2, a) + arc - r.h0 * .5 + Math.sin(k * 3.1416) * .75]; };
function ropeTick(dt, foes) {
  const R = D.raid; for (const c of D.crew) { const r = c.rope; if (!r) continue; c.path = null; if (!R.go) { [c.x, c.y, c.h] = [r.x0, r.y0, r.h0]; c.dir = 3; c.moving = false; continue; }
    const was = r.t; r.t += dt; if (r.t < 0) continue; if (was < 0) sfx('tick'); const k = r.t / r.life; if (k < 1) { [c.x, c.y, c.h] = swingAt(r, k); c.dir = 3; c.moving = true; c.walkT = .3; continue; }
    // boots first into whoever is standing there
    c.x = r.x1; c.y = r.y1; c.h = r.h1; c.rope = null; c.moving = false; c.re = 0; R.loose.push({ r, t: 0 }); view.shake = Math.max(view.shake || 0, 1.6); sfx('thud'); D.fx.push({ x: c.x, y: c.y, t: 0 }); const o = foes.find(f => !f.down && Math.hypot(f.x - c.x, f.y - c.y) < 1.6 * PPM); if (o) { o.hp = Math.max(.5, o.hp - 2.5); o.cd = 1; sfx('clash'); } }
  R.loose = R.loose.filter(q => (q.t += dt) < 1.4);
}

/* ---------- both decks, side by side ---------- */
function boardShip(s) {
  if (!s || s.looted || D.boarding || me.docked) return; if (reading) closeDrawer(); const nd = makeDeck(s.d, 1), hg = nd.g, g = D.g, off = g.hw(0) + hg.hw(0) + GAP; pilot.on = pilot.done = pilot.dock = 0; minding = 0;
  // her deck: no big things in the way of the plank, and her own boxes in place of the plain ones
  const items = nd.items.filter(o => !['wheel', 'chest', 'crate', 'barrel'].includes(o.k) && !(o.k === 'gun' && o.side < 0 && Math.abs(o.z) < 2)), wheel = nd.items.find(o => o.k === 'wheel'); if (wheel) items.push(wheel);
  const loot = herHold(s), clear = (x, z, r) => deckH(hg, x, z) === 0 && [[r + .4, 0], [-r - .4, 0], [0, r + .9], [0, -r - .9]].every(([a, b]) => deckH(hg, x + a, z + b) === 0) && items.every(o => Math.hypot(o.x - x, o.z - z) > (o.r || .4) + r + (o.k === 'gun' ? .5 : .9)) && !(Math.abs(z) < 1.5 && x < .8), Q = rng(s.d.len * 7 + 1);
  loot.forEach((l, i) => { let at = null; for (let n = 0; n < 400 && !at; n++) { const z = i ? (Q() - .5) * hg.L * .76 : -hg.L * (.16 + Q() * .16), x = (Q() - .5) * 2 * hg.iw(z) * .82, r = n < 260 ? .6 : .45; if (clear(x, z, r)) at = [x, z]; } if (!at) at = [0, -hg.L * .1 - i * 1.6]; const o = { k: 'loot', l, x: at[0], z: at[1], r: .5, block: 1, h: 0 }; o.px = o.x * PPM; o.y = -o.z * PPM; items.push(o); });
  for (const o of items) { o.ax = o.x; o.x += off; o.px += off * PPM; }
  const L = threat(), med = builds('med') ? 1.25 : 1, max = Math.round((14 + tierOf(me.d) * 6) * (has('surgeon') ? 1.7 : 1) * med); if (helm) walkMode(true);
  D.lv = 0; D.dn = 0; D.raid = { s, nd, g: hg, off, items, loot, go: 0, won: 0, drops: [], loose: [] }; D.boarding = s; D.build = null; D.chop = null; D.goal = null; D.path = null; D.stick = null; D.fx = []; D.says = []; D.armed = false; D.hp = D.hpMax = max; me.u = me.thr = 0; me.hook = null; w.boardable = null;
  // she lies right alongside, heading the same way
  { const k = (shipR(s) + shipR(me)) * .74, x = me.x + Math.cos(me.h) * k, y = me.y + Math.sin(me.h) * k; s.h = me.h; s.u = 0; s.wind = null; if (!isLand(x, y)) { s.x = x; s.y = y; } }
  buildWalk(D); D.x = (g.iw(0) - 1.1) * PPM; D.y = .1 * PPM; { const q = nearOpen(D.grid, ...cellOf(D.grid, D.x, D.y), 12); if (q) { D.x = D.grid.x0 + (q[0] + .5) * CELL; D.y = D.grid.y0 + (q[1] + .5) * CELL; } } D.h = 0; D.dir = 3;
  // all hands: everyone on deck, below and aloft draws a cutlass and comes to the plank
  D.crew.filter(c => c.role !== 'mate').forEach(c => { const away = c.lv || c.role !== 'nest' && c.h < -.2; Object.assign(c, { ally: 1, hp: (6 + tierOf(me.d) * 1.5) * med, cd: Math.random(), re: Math.random() * .5, down: 0, sit: 0, kneel: 0, idle: 0, lv: 0, go: null, path: null, task: null }); c.max = c.hp; if (away) { [c.x, c.y] = deckSpot(); c.h = 0; } });
  if (s.foes == null) s.foes = Math.max(2, Math.min(34, Math.round(s.d.len * s.d.beam / 11), Math.round((usualCrew() + 1) * (FOE_N[s.d.id] || .9) * (1 + L * .012) * (.4 + .6 * clamp(s.men ?? 1, 0, 1)))));
  const fhp = 8 + L * .22, capt = s.foes > 1 && !s.capDown; D.npcs = []; for (let i = 0; i < s.foes; i++) { let x = 0, z = 0; for (let n = 0; n < 60; n++) { z = (Math.random() - .5) * hg.L * .7; x = (Math.random() * 1.1 - .35) * hg.iw(z) * .8; if (deckH(hg, x, z) === 0 && !isNaN(cellH(D.grid, ...cellOf(D.grid, (x + off) * PPM, -z * PPM)))) break; } D.npcs.push({ x: (x + off) * PPM, y: -z * PPM, h: 0, dir: 2, v: 0, re: Math.random() * .5, look: s.navy ? SOLDIER : s.guns ? GUARDS[i % 3] : TOWNSFOLK[i % 5], foe: 1, hp: fhp, max: fhp, cd: 1 + Math.random(), dmg: 1.7 + L * .02 }); }
  if (capt) { const c = D.npcs[0]; Object.assign(c, { capt: 1, look: s.navy ? { shirt: '#2a3a78', pants: '#f4f4f4', hat: '#1a1422', band: '#ffc23a', skin: '#e8b088' } : { shirt: '#3a2a4a', pants: '#2a2234', hat: '#1a1422', band: '#d92a1c', skin: '#c08860' }, hp: fhp * 1.9, dmg: c.dmg * 1.4 }); c.max = c.hp; }
  mountRopes(); view.fade = .45; sfx('thud'); setTimeout(() => sfx('clash'), 250); toast(s.foes ? `ALONGSIDE THE ${(s.name || s.d.name).toUpperCase()}! CROSS THE PLANK AND ALL HANDS FOLLOW YOU` : 'NOBODY LEFT TO STOP YOU. CROSS OVER AND SEARCH HER', 'warn', 4); if (!s.foes) D.raid.won = 1;
}
// your wheel, the end of your ship or a drawn-out fight: cast off and leave her
function endRaid() {
  const s = D.boarding; if (!s) return; if (across(D)) { D.x = (D.g.iw(0) - 1) * PPM; D.y = 0; } s.foes = foesUp(); s.u = 0; for (const c of D.crew) if (c.ally) { if (c.rope && c.role !== 'nest') [c.x, c.y] = deckSpot(); c.rope = null; if (across(c)) { const q = nearOpen(D.grid, ...cellOf(D.grid, (D.g.iw(0) - 1.6) * PPM, 12), 14); if (q) { c.x = D.grid.x0 + (q[0] + .5) * CELL; c.y = D.grid.y0 + (q[1] + .5) * CELL; } c.h = 0; } c.ally = 0; c.down = c.sit = 0; c.path = null; c.swing = 0; }
  D.boarding = null; D.raid = null; D.npcs = []; D.path = null; D.goal = null; D.near = null; D.fx = []; buildWalk(D); D.needSync = 0; crewSync(); if (s.looted) { s.leave = 2.5; s.rig = Math.max(s.rig ?? 1, .45); s.hold = null; } view.fade = .3; sfx('thud'); keep();
}
// beaten down on her deck: two sailors drag you home while the rest fight on. If the whole crew goes down, everyone is carried back to try again
const fewer = () => { if (has('surgeon') || mateHas('doc')) return 1; save.hands = Math.max(4, crewN() - 2); D.needSync = 1; return 0; };
function knocked() {
  const safe = fewer(); D.x = (D.g.iw(0) - 1.2) * PPM; D.y = 0; D.h = 0; D.path = D.goal = null; D.hp = D.hpMax * .5; view.fade = .6; toast(`HER CREW DROVE YOU BACK. ${safe ? 'YOUR SURGEON SAVED EVERYONE.' : 'YOU LOST TWO SAILORS.'} YOUR CREW FIGHTS ON! CATCH YOUR BREATH`, 'warn', 3.6);
}
function routed() {
  const safe = fewer(); D.raid.go = 0; view.fade = .6; D.crew.filter(c => c.ally).forEach(c => { [c.x, c.y] = deckSpot(); c.h = 0; c.down = c.sit = 0; c.path = null; c.rope = null; c.hp = c.max * .8; }); mountRopes(); toast(`YOUR CREW IS BEATEN BACK. ${safe ? 'YOUR SURGEON PATCHES THEM UP.' : 'YOU LOST TWO SAILORS.'} CROSS AGAIN WHEN YOU\u2019RE READY`, 'warn', 4);
}
// everyone near an enemy swings; your party follows you over the plank, and her crew holds its own deck
function raidTick(dt) {
  let routes = 2; const go_ = (c, x, y) => { if (lineOk(D.grid, c.x, c.y, x, y)) { c.path = [[x, y]]; c.re = .25 + Math.random() * .15; } else if (routes > 0) { routes--; c.path = findPath(D, c.x, c.y, x, y); c.re = .7 + Math.random() * .4; } };
  const s = D.boarding, R = D.raid; me.u = me.thr = 0; s.u = 0; const mine = [D, ...D.crew.filter(c => c.ally && !c.down && !c.rope)], foes = D.npcs.filter(c => !c.down), over = across(D), near = (c, l) => { let b = null, bd = 1e9; for (const o of l) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < bd) { bd = d; b = o; } } return [b, bd]; }; if (!R.go && D.x > (D.g.hw(0) + .1) * PPM && !D.lv) { R.go = 1; sfx('bell'); } ropeTick(dt, foes);
  if (!over && !D.lv) D.hp = Math.min(D.hpMax, D.hp + D.hpMax * .06 * dt);
  const swing = (c, o, dmg, wait) => { c.cd = wait; o.hp -= dmg; c.swing = .18; sfx(Math.random() < .5 ? 'clash' : 'tick'); D.fx.push({ x: (c.x + o.x) / 2, y: (c.y + o.y) / 2, t: 0 }); if (o.hp > 0) return; if (o === D) { knocked(); return 1; } o.down = 1; o.sit = 1; o.path = null; o.moving = false; if (o.capt) { s.capDown = 1; toast('HER CAPTAIN IS DOWN!', 'good', 2.2); } if (o.foe && s.gold) R.drops.push({ x: o.x + 5, y: o.y + 2, g: Math.max(3, Math.round(s.gold * (o.capt ? .05 : .015))), t: 0 }); }, face = (c, o) => { c.dir = Math.abs(o.x - c.x) > Math.abs(o.y - c.y) ? (o.x > c.x ? 3 : 2) : o.y > c.y ? 0 : 1; };
  for (const c of mine) { if (c.lv) continue; c.cd = (c.cd || 0) - dt; if (c.swing) c.swing = Math.max(0, c.swing - dt); const [o, d] = near(c, foes.filter(f => !f.down)), me_ = c === D;
    if (o && d < 1.15 * PPM) { if (!me_) { c.path = null; c.moving = false; face(c, o); } if (c.cd <= 0) swing(c, o, me_ ? (1.6 + tierOf(me.d) * .1) * Math.sqrt(K('board')) : K('board'), me_ ? .55 : .9 + Math.random() * .3); }
    else if (!me_) { c.re = (c.re || 0) - dt; const go = o && (R.go || d < 3 * PPM), i = D.crew.indexOf(c), a = i * 2.4, q = 7 + Math.sqrt(i) * 5.5, tx = go ? o.x : D.x + Math.cos(a) * q, ty = go ? o.y : D.y + Math.sin(a) * q, far = Math.hypot(tx - c.x, ty - c.y); if (c.re <= 0 && (go || far > (q + 14) * .8)) go_(c, tx, ty); stepWalker(D, c, dt, (go ? 2.9 : 3.8) * PPM); c.arrived = 0; } }
  for (const c of foes) { if (c.down) continue; c.cd -= dt; if (c.swing) c.swing = Math.max(0, c.swing - dt); const [o, d] = near(c, mine.filter(m => !m.down && !m.lv && (across(m) || Math.hypot(m.x - c.x, m.y - c.y) < 1.4 * PPM)));
    if (o && d < 1.15 * PPM) { c.path = null; c.moving = false; face(c, o); if (c.cd <= 0 && swing(c, o, c.dmg, .9 + Math.random() * .3)) return; }
    else if (o) { c.re = (c.re || 0) - dt; if (c.re <= 0) go_(c, o.x, o.y); stepWalker(D, c, dt, 2.2 * PPM); c.arrived = 0; } else { c.path = null; c.moving = false; c.dir = 2; } }
  // nobody stands on top of anybody else
  { const all = [...mine, ...foes].filter(c => !c.down && !c.lv); for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .1; if (d > 7 || Math.abs(dx) > 7) continue; const k = (7 - d) * Math.min(1, dt * 7) / d / 2, push = (c, x, y) => { if (c === D) return; const h = cellH(D.grid, ...cellOf(D.grid, c.x + x, c.y + y)); if (Math.abs(h - (c.h || 0)) < .3) { c.x += x; c.y += y; } }; push(a, -dx * k - dy * k * .3, -dy * k); push(b, dx * k + dy * k * .3, dy * k); } }
  if (R.go && !R.won && !over && !D.crew.some(c => c.ally && !c.down)) routed();
  if (!R.won) { const up = D.npcs.filter(c => !c.down); if (up.length && D.npcs.length > 3 && up.length <= D.npcs.length * .25 && !up.some(c => c.capt)) for (const c of up) { c.down = 1; c.sit = 1; c.path = null; } if (!foesUp()) { R.won = 1; s.foes = 0; s.men = 0; sfx('bell'); toast('SHE\u2019S YOURS! SEARCH HER STRONGBOX, CRATES AND BARRELS', 'good', 4); for (const c of D.crew) if (c.ally && c.down) { c.down = c.sit = 0; c.hp = 2; } } }
  D.fx = D.fx.filter(e => (e.t += dt) < .25); for (const q of R.drops) { q.t += dt; const qd = Math.hypot(q.x - D.x, q.y - D.y); if (R.won && !D.lv && qd < 4 * PPM && qd > 1) { q.x += (D.x - q.x) / qd * 45 * dt; q.y += (D.y - q.y) / qd * 45 * dt; } if (q.t > .5 && !D.lv && Math.hypot(q.x - D.x, q.y - D.y) < 1.1 * PPM) { q.got = 1; const g = takeGold(q.g); if (g) { D.pops.push({ x: q.x, y: q.y, t: 0, s: `+${g} GOLD`, c: '#ffc23a' }); sfx('coins'); } } } R.drops = R.drops.filter(q => !q.got);
}
// the box beside you, if nobody is trying to stop you
function lootNear() { const R = D.raid; if (!R || D.lv) return null; let b = null, bd = 1.7; for (const o of R.items) if (o.l && o.l.in.length) { const d = Math.hypot(o.x - D.x / PPM, o.z + D.y / PPM); if (d < bd) { bd = d; b = o; } } return b && !D.npcs.some(c => !c.down && Math.hypot(c.x - D.x, c.y - D.y) < 3 * PPM) ? b : null; }
const raidHint = () => D.raid.won ? 'Walk up to a box and open it. When you have enough, cross back and take your wheel to cast off.' : D.raid.go ? 'Walk up to her crew to fight them. Step back over the plank to catch your breath.' : 'Walk over the plank. The whole crew follows you.';
