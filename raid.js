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
    c.x = r.x1; c.y = r.y1; c.h = r.h1; c.rope = null; c.moving = false; c.re = 0; R.loose.push({ r, t: 0 }); view.shake = Math.max(view.shake || 0, 1.6); sfx('thud'); D.fx.push({ x: c.x, y: c.y, t: 0 }); puff(c.x, c.y, c.h, 8, '#d8c8a0', 24, 1.4, .4); const o = foes.find(f => !f.down && !f.capt && Math.hypot(f.x - c.x, f.y - c.y) < 1.6 * PPM); if (o) { o.hp -= 5; o.cd = 1; o.jolt = .3; o.jx = 1; o.jy = 0; if (o.hp <= 0) { o.down = 1; o.path = null; o.moving = false; fling(o, { x: r.x0, y: o.y }, 1.5); } say_('hit', .1); if (!R.boot) { R.boot = 1; moment(c, .45, .9); } } }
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
  D.lv = 0; D.dn = 0; D.raid = { s, nd, g: hg, off, items, loot, go: 0, won: 0, drops: [], loose: [], bits: [], shots: [] }; D.boarding = s; D.build = null; D.chop = null; D.goal = null; D.path = null; D.stick = null; D.fx = []; D.says = []; D.armed = false; D.hp = D.hpMax = max; me.u = me.thr = 0; me.hook = null; w.boardable = null;
  // she lies right alongside, heading the same way
  { const k = shipHW(s) + shipHW(me) + .02, x = me.x + Math.cos(me.h) * k, y = me.y + Math.sin(me.h) * k; s.h = me.h; s.u = 0; s.wind = null; if (!isLand(x, y)) { s.x = x; s.y = y; } }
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
  const s = D.boarding; if (!s) return; if (across(D)) { D.x = (D.g.iw(0) - 1) * PPM; D.y = 0; } s.foes = foesUp(); s.u = 0; for (const c of D.crew) if (c.ally) { if (c.rope && c.role !== 'nest') [c.x, c.y] = deckSpot(); c.rope = null; if (across(c)) { const q = nearOpen(D.grid, ...cellOf(D.grid, (D.g.iw(0) - 1.6) * PPM, 12), 14); if (q) { c.x = D.grid.x0 + (q[0] + .5) * CELL; c.y = D.grid.y0 + (q[1] + .5) * CELL; } c.h = 0; } c.ally = 0; c.down = c.sit = c.lie = c.kneel = 0; c.fly = null; c.path = null; c.swing = c.jolt = 0; }
  clearTimeout(D.raid.barT); cine(0); D.boarding = null; D.raid = null; D.npcs = []; D.says = []; D.path = null; D.goal = null; D.near = null; D.fx = []; buildWalk(D); D.needSync = 0; crewSync(); if (s.looted) { s.leave = 2.5; s.rig = Math.max(s.rig ?? 1, .45); s.hold = null; } view.fade = .3; sfx('thud'); keep();
}
// beaten down on her deck: two sailors drag you home while the rest fight on. If the whole crew goes down, everyone is carried back to try again
const fewer = () => { if (has('surgeon') || mateHas('doc')) return 1; save.hands = Math.max(4, crewN() - 2); D.needSync = 1; return 0; };
function knocked() {
  const safe = fewer(); D.x = (D.g.iw(0) - 1.2) * PPM; D.y = 0; D.h = 0; D.path = D.goal = null; D.hp = D.hpMax * .5; view.fade = .6; toast(`HER CREW DROVE YOU BACK. ${safe ? 'YOUR SURGEON SAVED EVERYONE.' : 'YOU LOST TWO SAILORS.'} YOUR CREW FIGHTS ON! CATCH YOUR BREATH`, 'warn', 3.6);
}
function routed() {
  const safe = fewer(); D.raid.go = 0; view.fade = .6; D.crew.filter(c => c.ally).forEach(c => { [c.x, c.y] = deckSpot(); c.h = 0; c.down = c.sit = c.lie = 0; c.fly = null; c.path = null; c.rope = null; c.hp = c.max * .8; }); mountRopes(); toast(`YOUR CREW IS BEATEN BACK. ${safe ? 'YOUR SURGEON PATCHES THEM UP.' : 'YOU LOST TWO SAILORS.'} CROSS AGAIN WHEN YOU\u2019RE READY`, 'warn', 4);
}
/* ---------- making a scene of it ---------- */
// at most a few blade sounds a second however many are fighting, so each one can be heard
const say_ = (k, gap = .16) => { const R = D.raid; if (!R || (R.snd?.[k] || 0) > T) return; (R.snd || (R.snd = {}))[k] = T + gap * (.7 + Math.random() * .6); if ((R.sndAll || 0) > T && gap < .5) return; R.sndAll = T + .07; sfx(k); };
const puff = (x, y, h, n, c, v = 14, up = 3, l = .5) => { const q = D.raid.bits; for (let i = 0; i < n && q.length < 320; i++) { const a = Math.random() * 6.283, k = v * (.4 + Math.random()); q.push({ x, y, h, vx: Math.cos(a) * k, vy: Math.sin(a) * k * .8, vh: up * (.3 + Math.random()), t: 0, l: l * (.6 + Math.random() * .8), c }); } };
// time slows, the picture closes in on somebody and the edges darken like a stage
function moment(who, slow, zoom = 1, bars = 1) { const R = D.raid; R.slow = Math.max(R.slow || 0, slow); R.eye = who; R.zoom = zoom; if (bars) { cine(1); clearTimeout(R.barT); R.barT = setTimeout(() => cine(0), slow * 1000 + 500); } }
function cine(on) { let e = $('#cine'); if (!e) { e = el('div'); e.id = 'cine'; e.append(el('i'), el('i')); $('#ui').before(e); } document.body.classList.toggle('cine', !!on); }
function pace(dt) { const R = D.raid; if (R.slow > 0) R.slow -= dt; const on = R.slow > 0; R.pace = lerp(R.pace ?? 1, on ? .26 : 1, 1 - Math.exp(-dt * (on ? 22 : 7))); R.zk = lerp(R.zk || 0, on && !calm ? R.zoom || 0 : 0, 1 - Math.exp(-dt * (on ? 7 : 3))); return dt * R.pace; }
const bubble = (who, s, t = 2.2) => { D.says = D.says.filter(b => b.who !== who); D.says.push({ who, s, t }); };
// sent flying: over the deck in an arc, and over the side if the rail is close
function fling(o, from, k = 1) {
  const R = D.raid, a = Math.atan2(o.y - from.y, o.x - from.x) + (Math.random() - .5) * .7, v = (32 + Math.random() * 34) * k; o.fly = { vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: 4.4 + Math.random() * 2.6 * k, spin: (Math.random() < .5 ? -1 : 1) * (5 + Math.random() * 5), a: 0 }; o.lie = 0; o.sit = 0; o.h = o.h || 0; o.side = Math.cos(a) < 0 ? -1 : 1;
  const x = o.x / PPM - R.off, e = R.g.hw(-o.y / PPM) - x; if (e < 3.2 && !o.ally && Math.random() < .7 && Math.cos(a) > -.3) { o.fly.over = 1; o.fly.vx = Math.max(o.fly.vx, 34 + e * 9); o.fly.vh = 6.2; } }
function flyTick(o, dt) {
  const f = o.fly, R = D.raid, G = D.grid, nx = o.x + f.vx * dt, ny = o.y + f.vy * dt, x = nx / PPM - R.off, z = -ny / PPM, out = f.over && Math.abs(x) > R.g.hw(z) + .1, c = cellH(G, ...cellOf(G, nx, ny)); f.a += f.spin * dt; f.vh -= 15 * dt; o.h += f.vh * dt;
  if (out || !isNaN(c) || f.over && o.h > .6) { o.x = nx; o.y = ny; } else { f.vx *= -.3; f.vy *= -.3; } const fl = out ? -R.g.dh : isNaN(c) ? 0 : c;
  if (o.h <= fl && f.vh < 0) { o.h = fl; o.fly = null; if (out) { o.gone = 1; sfx('splash'); puff(o.x, o.y, fl, 26, '#e4f6f6', 16, 7, .8); return; } o.lie = 1; say_('fall', .14); puff(o.x, o.y, o.h, 6, '#d8c8a0', 12, 1.2, .4); if (f.bang) { f.bang = 0; view.shake = Math.max(view.shake || 0, 4); } } }
// a pistol: a flash, a tongue of smoke, and somebody goes down
function shoot(c, o) { const R = D.raid, dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy) || 1; c.gun = 0; c.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 2) : dy > 0 ? 0 : 1; c.aim = .35; R.shots.push({ x: c.x + dx / d * 6, y: c.y + dy / d * 5, h: 1.15, x1: o.x, y1: o.y, t: 0 }); for (let i = 0; i < 9; i++) R.bits.push({ x: c.x + dx / d * (6 + i), y: c.y + dy / d * (5 + i), h: 1.1 + Math.random() * .3, vx: dx / d * (9 + Math.random() * 14) + (Math.random() - .5) * 7, vy: dy / d * (9 + Math.random() * 14) + (Math.random() - .5) * 7, vh: .5 + Math.random() * .8, t: 0, l: .9 + Math.random() * .9, c: 'smoke', r: 1 + Math.random() * 2 }); say_('shot', .2); return Math.random() < .7; }
// what the crew does once she is taken: cheer, put up their blades, and have a look round both ships
const herSpot = () => { const R = D.raid; for (let n = 0; n < 40; n++) { const z = (Math.random() - .5) * R.g.L * .8, x = (Math.random() - .5) * 1.7 * R.g.iw(z), q = cellH(D.grid, ...cellOf(D.grid, (x + R.off) * PPM, -z * PPM)); if (!isNaN(q)) return [(x + R.off) * PPM, -z * PPM]; } return [R.off * PPM, 0]; };
function strollers(dt, go_) {
  const R = D.raid; if (R.cheer > 0) { R.cheer -= dt; for (const c of D.crew) if (c.ally) { c.path = null; c.moving = false; c.dir = 0; } return; } const home = !across(D);
  for (const c of D.crew) { if (!c.ally || c.rope || c.fly) continue; if (!c.path) { c.wait = (c.wait ?? Math.random() * 2) - dt; c.moving = false; c.kneel = c.wait > 1 && c.poke; if (c.wait <= 0) { const [x, y] = home && Math.random() < .7 || Math.random() < .22 ? deckSpot() : herSpot(); go_(c, x, y); if (c.path) { c.wait = 1.2 + Math.random() * 4; c.poke = Math.random() < .35; } } } else c.kneel = 0; stepWalker(D, c, dt, 2 * PPM); if (c.arrived) { c.arrived = 0; if (Math.random() < .5) c.dir = pick([0, 0, 2, 3]); } }
}
const TAUNT = ['You\u2019ll hang for this, pirate!', 'Not while I draw breath!', 'Stand fast, lads! Drive them off!', 'Come and take her, then!'], CRY = ['For the Gull!', 'Over the side, lads!', 'Leave none standing!', 'Have at them!'];

// everyone near an enemy swings; your party follows you over the plank, and her crew holds its own deck
function raidTick(dt) {
  dt = pace(dt); let routes = 2; const go_ = (c, x, y) => { if (lineOk(D.grid, c.x, c.y, x, y)) { c.path = [[x, y]]; c.re = .25 + Math.random() * .15; } else if (routes > 0) { routes--; c.path = findPath(D, c.x, c.y, x, y); c.re = .7 + Math.random() * .4; } };
  const s = D.boarding, R = D.raid; me.u = me.thr = 0; s.u = 0; const mine = [D, ...D.crew.filter(c => c.ally && !c.down && !c.rope && !c.fly)], foes = D.npcs.filter(c => !c.down), over = across(D), near = (c, l) => { let b = null, bd = 1e9; for (const o of l) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < bd) { bd = d; b = o; } } return [b, bd]; }; function fell_(o, c, k = 1) { o.down = 1; o.path = null; o.moving = false; o.hp = 0; fling(o, c, k); if (o.capt) { s.capDown = 1; o.fly.bang = 1; o.fly.vh = 7.5; o.fly.over = 0; sfx('drum'); big('CAPTAIN DOWN!', '', 1.6); moment(o, .95, 1); } if (o.foe && s.gold) R.drops.push({ x: o.x + 5, y: o.y + 2, g: Math.max(3, Math.round(s.gold * (o.capt ? .05 : .015))), t: 0 }); }
  if (!R.go && D.x > (D.g.hw(0) + .1) * PPM && !D.lv) { R.go = 1; if (!R.charged) { R.charged = 1; strikeUp(); sfx('drum'); sfx('roar'); big('CHARGE!', '', 1.5); moment(D, .55, .7); } for (const c of [...D.crew, ...D.npcs]) if (!c.down && (c.ally || c.foe)) { c.gun = !c.rope && Math.random() < .4; c.gunT = .3 + Math.random() * 2.6; } for (const c of D.crew.filter(c => c.ally && !c.rope).slice(0, 2)) bubble(c, pick(CRY)); const k = D.npcs.find(c => c.capt && !c.down); if (k) bubble(k, pick(TAUNT), 3); }
  if (R.go && !R.won) for (const [side, them] of [[mine, foes], [foes, mine]]) for (const c of side) { if (c === D || !c.gun || (c.gunT -= dt) > 0) continue; const [o, d] = near(c, them.filter(q => !q.down && !q.lv && q !== D)); if (o && d > 2.2 * PPM && d < 8 * PPM) { if (shoot(c, o)) { o.hp -= 3; puff(o.x, o.y, 1, 4, '#ffe9a0', 20, 3, .25); if (o.hp <= 0) fell_(o, c); } } else c.gunT = .4; }
  for (const o of [...D.npcs, ...D.crew]) if (o.fly) flyTick(o, dt); for (const c of [...mine, ...foes]) if (c.aim > 0) c.aim -= dt;
  for (const b of R.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.h += b.vh * dt; if (b.c === 'smoke') { b.vx *= 1 - dt * 2.4; b.vy *= 1 - dt * 2.4; b.vx += dt * 5; } else { b.vh -= 13 * dt; if (b.h < 0 && b.c !== '#e4f6f6') { b.h = 0; b.vh *= -.3; b.vx *= .6; b.vy *= .6; } } } R.bits = R.bits.filter(b => b.t < b.l); R.shots = R.shots.filter(b => (b.t += dt) < .12);
  ropeTick(dt, foes);
  if (!over && !D.lv) D.hp = Math.min(D.hpMax, D.hp + D.hpMax * .06 * dt);
  const swing = (c, o, dmg, wait) => { const d = Math.hypot(o.x - c.x, o.y - c.y) || 1, lx = (o.x - c.x) / d, ly = (o.y - c.y) / d, X = (c.x + o.x) / 2, Y = (c.y + o.y) / 2, mineHit = c === D; c.cd = wait; c.swing = .2; c.lx = lx; c.ly = ly;
      if (Math.random() < .22 && !mineHit && o.swing <= .02) { o.swing = .12; o.lx = -lx; o.ly = -ly; o.cd = Math.max(o.cd, .25); puff(X, Y, 1.1, 5, '#fff6c0', 26, 4, .22); say_('parry', .3); D.fx.push({ x: X, y: Y, t: 0, k: 'x' }); return; }
      o.hp -= dmg; o.jolt = .14; o.jx = lx; o.jy = ly; D.fx.push({ x: X, y: Y, t: 0, big: mineHit || c.capt, a: Math.atan2(ly, lx) }); puff(X, Y, 1, mineHit ? 6 : 3, '#ffd98a', 20, 3, .25); if (mineHit) { say_('heavy', .2); view.shake = Math.max(view.shake || 0, 1.2); } else if (o === D) { say_('hit', .15); view.shake = Math.max(view.shake || 0, 2); } else say_(Math.random() < .5 ? 'slash' : 'hit', .26);
      if (o.hp > 0) return; if (o === D) { knocked(); return 1; } fell_(o, c, mineHit ? 1.25 : 1); }, face = (c, o) => { c.dir = Math.abs(o.x - c.x) > Math.abs(o.y - c.y) ? (o.x > c.x ? 3 : 2) : o.y > c.y ? 0 : 1; };
  for (const c of [...mine, ...foes]) if (c.jolt > 0) c.jolt -= dt;
  if (R.won) strollers(dt, go_);
  for (const c of mine) { if (c.lv) continue; c.cd = (c.cd || 0) - dt; if (c.swing) c.swing = Math.max(0, c.swing - dt); if (R.won && c !== D) continue; const [o, d] = near(c, foes.filter(f => !f.down)), me_ = c === D;
    if (o && d < 1.15 * PPM) { if (!me_) { c.path = null; c.moving = false; face(c, o); } if (c.cd <= 0) swing(c, o, me_ ? (1.6 + tierOf(me.d) * .1) * Math.sqrt(K('board')) : K('board'), me_ ? .55 : .9 + Math.random() * .3); }
    else if (!me_) { c.re = (c.re || 0) - dt; const go = o && (R.go || d < 3 * PPM), i = D.crew.indexOf(c), a = i * 2.4, q = 7 + Math.sqrt(i) * 5.5, tx = go ? o.x : D.x + Math.cos(a) * q, ty = go ? o.y : D.y + Math.sin(a) * q, far = Math.hypot(tx - c.x, ty - c.y); if (c.re <= 0 && (go || far > (q + 14) * .8)) go_(c, tx, ty); stepWalker(D, c, dt, (go ? 2.9 : 3.8) * PPM); c.arrived = 0; } }
  const boss = R.go && foes.find(c => c.capt && !c.down); if (boss) { if (boss.wind > 0) { boss.wind -= dt; boss.path = null; boss.moving = false; if (boss.wind <= 0) { boss.swing = .3; boss.lx = boss.ly = 0; boss.cd = .9; R.ring = { x: boss.x, y: boss.y, t: 0 }; view.shake = Math.max(view.shake || 0, 4); sfx('heavy'); puff(boss.x, boss.y, .1, 22, '#d8c8a0', 46, 1.5, .5); for (const m of mine) { const d = Math.hypot(m.x - boss.x, m.y - boss.y); if (m.down || m.lv || d > 2 * PPM) continue; m.hp -= boss.dmg * 1.3; m.jolt = .3; m.jx = (m.x - boss.x) / (d || 1); m.jy = (m.y - boss.y) / (d || 1); for (let i = 0; i < 6; i++) { const h = cellH(D.grid, ...cellOf(D.grid, m.x + m.jx * 3, m.y + m.jy * 3)); if (isNaN(h) || Math.abs(h - (m.h || 0)) > .4) break; m.x += m.jx * 3; m.y += m.jy * 3; } m.path = null; if (m.hp <= 0) { if (m === D) { knocked(); return; } fell_(m, boss, 1.3); } } } } else if ((boss.sweep = (boss.sweep ?? 2.5) - dt) <= 0 && mine.some(m => !m.down && Math.hypot(m.x - boss.x, m.y - boss.y) < 1.5 * PPM)) { boss.sweep = 4 + Math.random() * 2; boss.wind = .65; } }
  if (R.ring && (R.ring.t += dt) > .35) R.ring = null;
  for (const c of foes) { if (c.down || c.wind > 0) continue; c.cd -= dt; if (c.swing) c.swing = Math.max(0, c.swing - dt); const [o, d] = near(c, mine.filter(m => !m.down && !m.lv && (across(m) || Math.hypot(m.x - c.x, m.y - c.y) < 1.4 * PPM)));
    if (o && d < 1.15 * PPM) { c.path = null; c.moving = false; face(c, o); if (c.cd <= 0 && swing(c, o, c.dmg, .9 + Math.random() * .3)) return; }
    else if (o) { c.re = (c.re || 0) - dt; if (c.re <= 0) go_(c, o.x, o.y); stepWalker(D, c, dt, 2.2 * PPM); c.arrived = 0; } else { c.path = null; c.moving = false; c.dir = 2; } }
  // nobody stands on top of anybody else
  { const all = [...mine, ...foes].filter(c => !c.down && !c.lv); for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .1; if (d > 7 || Math.abs(dx) > 7) continue; const k = (7 - d) * Math.min(1, dt * 7) / d / 2, push = (c, x, y) => { if (c === D) return; const h = cellH(D.grid, ...cellOf(D.grid, c.x + x, c.y + y)); if (Math.abs(h - (c.h || 0)) < .3) { c.x += x; c.y += y; } }; push(a, -dx * k - dy * k * .3, -dy * k); push(b, dx * k + dy * k * .3, dy * k); } }
  if (R.go && !R.won && !over && !D.crew.some(c => c.ally && !c.down)) routed();
  if (!R.won) { const up = D.npcs.filter(c => !c.down); if (up.length && D.npcs.length > 3 && up.length <= D.npcs.length * .25 && !up.some(c => c.capt)) for (const c of up) { c.down = 1; c.sit = 1; c.path = null; c.moving = false; c.yield = 1; } if (!foesUp()) { R.won = 1; s.foes = 0; s.men = 0; R.cheer = 2.8; sfx('drum'); sfx('cheer'); moment(D, .7, .6); big('SHE\u2019S YOURS!', `The ${s.name || s.d.name} is taken`, 2.6); setTimeout(() => { if (D.raid === R) toast('SEARCH HER STRONGBOX, CRATES AND BARRELS', 'good', 4); }, 2600); for (const c of D.crew) if (c.ally && c.down) { c.down = c.sit = c.lie = 0; c.fly = null; c.hp = 2; const q = nearOpen(D.grid, ...cellOf(D.grid, c.x, c.y), 12); if (q) { c.x = D.grid.x0 + (q[0] + .5) * CELL; c.y = D.grid.y0 + (q[1] + .5) * CELL; c.h = cellH(D.grid, ...q); } } D.crew.filter(c => c.ally && !c.rope).slice(0, 3).forEach(c => bubble(c, pick(['Huzzah!', 'She\u2019s ours!', 'Hurrah for the captain!']), 2.6)); } }
  D.fx = D.fx.filter(e => (e.t += dt) < .25); for (const q of R.drops) { q.t += dt; const qd = Math.hypot(q.x - D.x, q.y - D.y); if (R.won && !D.lv && qd < 4 * PPM && qd > 1) { q.x += (D.x - q.x) / qd * 45 * dt; q.y += (D.y - q.y) / qd * 45 * dt; } if (q.t > .5 && !D.lv && Math.hypot(q.x - D.x, q.y - D.y) < 1.1 * PPM) { q.got = 1; const g = takeGold(q.g); if (g) { D.pops.push({ x: q.x, y: q.y, t: 0, s: `+${g} GOLD`, c: '#ffc23a' }); sfx('coins'); } } } R.drops = R.drops.filter(q => !q.got);
}
// the box beside you, if nobody is trying to stop you
function lootNear() { const R = D.raid; if (!R || D.lv) return null; let b = null, bd = 1.7; for (const o of R.items) if (o.l && o.l.in.length) { const d = Math.hypot(o.x - D.x / PPM, o.z + D.y / PPM); if (d < bd) { bd = d; b = o; } } return b && !D.npcs.some(c => !c.down && Math.hypot(c.x - D.x, c.y - D.y) < 3 * PPM) ? b : null; }
const raidHint = () => D.raid.won ? 'Walk up to a box and open it. When you have enough, cross back and take your wheel to cast off.' : D.raid.go ? 'Walk up to her crew to fight them. Step back over the plank to catch your breath.' : 'Walk over the plank. The whole crew follows you.';
