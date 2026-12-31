/* Your bag and the barrels aboard, gathering ashore, and placing what you build: drag it about, green where it fits, red where it doesn't. */
const NODE = {
  tree: { tool: 'axe', hits: 7, get: { wood: 6 }, c: ['#d8b078', '#8a5a34', '#4a9440'] }, giant: { tool: 'axe', lv: 1, hits: 14, get: { wood: 18 }, c: ['#d8b078', '#8a5a34', '#2a6630'] }, palm: { tool: 'axe', hits: 5, get: { wood: 3, fruit: 2 }, c: ['#c8a070', '#3a8a40'] }, drift: { tool: 'axe', hits: 4, get: { wood: 4 }, c: ['#b49c7c'] },
  rock: { tool: 'pick', hits: 6, get: { stone: 5 }, c: ['#b0a498', '#7a726c'] }, ore: { tool: 'pick', hits: 8, get: { ore: 3, stone: 2 }, c: ['#e08a3a', '#8a6458'] }, copper: { tool: 'pick', hits: 7, get: { copper: 3, stone: 1 }, c: ['#f0904a', '#5e6a62'] }, vein: { tool: 'pick', lv: 1, hits: 11, get: { ore: 7 }, c: ['#c86a4a', '#e8ecf8'] }, moon: { tool: 'pick', lv: 2, hits: 16, get: { moon: 2 }, c: ['#8fd0ff', '#eafaff'] },
  flax: { hits: 2, get: { cloth: 2 }, c: ['#f4f0ff', '#7a9a4a'] }, bush: { hits: 2, get: { fruit: 3 }, c: ['#ff7a3a', '#4a8a3a'] }
};
const BARREL = () => 8 + (TRAITS[me.d.id].barrel || 0), BAG = () => save.tools?.satchel ? 18 : 12, stackOf = k => k === 'barrel' ? 5 : BUILD(k) ? 1 : k === 'shot' ? 30 : 10, nameOf = k => MATS[k]?.[0] || BUILD(k)?.name || k;
const padTo = (a, n) => { while (a.length < n) a.push(null); return a; };
const maxOf = id => BUILD(id).many === 1 ? 1e9 : BUILD(id).max || 1;
const placed = () => { const b = save.put || (save.put = {}); return b[me.d.id] || (b[me.d.id] = []); }, builds = id => placed().reduce((a, o) => a + (o.id === id), 0);
function bag() { // an older save kept one number for each supply: it all goes in the bag, and what doesn't fit goes in barrels later
  if (!save.inv) { save.inv = []; padTo(save.inv, BAG()); if (save.mat) for (const k in save.mat) { if (MATS[k]) save.mat[k] = stash(save.inv, k, save.mat[k] || 0); else delete save.mat[k]; } } const a = padTo(save.inv, BAG()); while (a.length > BAG() && !a[a.length - 1]) a.pop(); return a; // extra pockets, made so nothing was lost, go once they are empty
}
const casks = () => placed().filter(o => o.id === 'barrel').map(o => padTo(o.inv || (o.inv = []), BARREL())), holds = () => [bag(), ...casks()];
const countIn = (inv, k) => inv.reduce((a, s) => a + (s?.k === k ? s.n : 0), 0), have = k => holds().reduce((a, i) => a + countIn(i, k), 0);
const roomIn = (inv, k) => inv.reduce((a, s) => a + (!s ? stackOf(k) : s.k === k ? Math.max(0, stackOf(k) - s.n) : 0), 0);
// put n of a thing away, topping up stacks first. Gives back what didn't fit
function stash(inv, k, n) { const m = stackOf(k); for (const s of inv) if (n > 0 && s?.k === k && s.n < m) { const q = Math.min(n, m - s.n); s.n += q; n -= q; } for (let i = 0; i < inv.length && n > 0; i++) if (!inv[i]) { const q = Math.min(n, m); inv[i] = { k, n: q }; n -= q; } return n; }
const give = (k, n, to = holds()) => { for (const i of to) if (n > 0) n = stash(i, k, n); return n; };
// what comes out of the furnace: on top of what your bag already holds, else in a barrel that has some, else in an empty barrel, else in your bag. Any gap at all comes last
const topUp = (inv, k, n) => { const m = stackOf(k); for (const s of inv) if (n > 0 && s?.k === k && s.n < m) { const q = Math.min(n, m - s.n); s.n += q; n -= q; } return n; };
function putAway(k, n) { const b = casks(); n = topUp(bag(), k, n); for (const c of b) if (n > 0) n = topUp(c, k, n); for (const c of b) if (n > 0 && countIn(c, k)) n = stash(c, k, n); for (const c of b) if (n > 0 && !c.some(Boolean)) n = stash(c, k, n); return give(k, n); }
function take(k, n) { for (const inv of holds()) for (let i = inv.length - 1; i >= 0 && n > 0; i--) { const s = inv[i]; if (s?.k !== k) continue; const q = Math.min(n, s.n); s.n -= q; n -= q; if (!s.n) inv[i] = null; } return n; }
const costText = c => Object.entries(c).map(([k, n]) => `${have(k)}/${n} ${MATS[k][0].toLowerCase()}`).join(', '), canPay = c => Object.entries(c).every(([k, n]) => have(k) >= n), pay = c => { for (const k in c) take(k, c[k]); };
function gain(k, n, x, y) { const got = n - give(k, n); if (x != null) w.fx.push({ k: 'word', x, y, t: 0, life: 1.2, s: got ? `+${got} ${MATS[k][0].toUpperCase()}` : 'NO ROOM', col: got ? '#8fe8a0' : '#ffc23a' }); if (!got) once('full', 'YOUR BAG AND BARRELS ARE FULL', 'warn', 3, 60); return got; }
function make(r, id, n) { if (!canPay(r.cost)) return 0; const was = JSON.stringify([save.inv, save.put]); pay(r.cost); if (give(id, n)) { [save.inv, save.put] = JSON.parse(was); syncBuilt(); toast('NO ROOM IN YOUR BAG FOR THAT', 'warn', 2.4); return 0; } keep(); return 1; }

/* ---------- pictures of things ---------- */
const matPics = {};
function matPix(k) {
  if (matPics[k]) return matPics[k]; const p = new Pix(26, 26, 13, 13, 18, DP), R = rng(k.length * 31 + 7);
  if (k === 'wood') { for (const [y, z] of [[.18, -.3], [.18, .3], [.5, 0]]) { p.bone('#a8703c', [-.75, y, z], [.65, y, z], .24); p.ball('#e0b880', .72, y, z, .17, .19, .9); } }
  else if (k === 'stone') for (const [x, y, z, r] of [[-.4, .25, 0, .42], [.4, .22, .1, .38], [0, .6, 0, .4], [.1, .2, -.5, .3]]) p.ball(['#9a9086', '#7f776f', '#aaa095'][x * 9 + 9 & 1], x, y, z, r);
  else if (k === 'ore') { for (const [x, y, z, r] of [[-.35, .25, 0, .45], [.4, .25, .05, .4], [0, .55, 0, .42]]) p.ball('#7a5a50', x, y, z, r); for (let i = 0; i < 8; i++) p.ball(i % 3 ? '#e8923a' : '#ffd08a', (R() - .5) * 1.2, .2 + R() * .7, -.5, .1, undefined, .95); }
  else if (k === 'copper' || k === 'moon') { const [a, b, hi] = CAVEORE[k]; if (k === 'moon') for (let i = 0; i < 7; i++) p.bone(i % 3 ? b : hi, [(i - 3) * .16, .05, -(i % 2) * .2], [(i - 3) * .34, .8 + R() * .7, 0], .22, .06); else { for (const [x, y, z, r] of [[-.35, .25, 0, .45], [.4, .25, .05, .4], [0, .55, 0, .42]]) p.ball(a, x, y, z, r); for (let i = 0; i < 10; i++) p.ball(i % 3 ? b : hi, (R() - .5) * 1.2, .2 + R() * .7, -.5, .13, undefined, .95); } }
  else if (k === 'coal') for (const [x, y, z, r] of [[-.4, .25, 0, .4], [.4, .22, .1, .36], [0, .6, 0, .38], [.1, .2, -.5, .3]]) { p.ball('#3a3442', x, y, z, r); p.ball('#6e6680', x - .1, y + .12, z - .3, .1, undefined, .9); }
  else if (k === 'iron' || k === 'bronze' || k === 'steel') for (const [x, y, z] of [[-.38, 0, 0], [.38, 0, 0], [0, .34, 0]]) { box(p, { iron: '#97a1b6', bronze: '#d0842e', steel: '#c4d4f0' }[k], x, y, z, .66, .3, .9, 1); box(p, { iron: '#c8d0e0', bronze: '#ffc872', steel: '#ffffff' }[k], x, y + .3, z, .5, .04, .7, 1); }
  else if (k === 'cloth') { p.bone('#efe2c0', [-.7, .35, .1], [.7, .35, .1], .36); p.ball('#c8b48c', .74, .35, .1, .2, .28, .9); p.quad('#d8c8a0', [-.7, .1, -.3], [.55, .1, -.3], [.55, .06, -.75], [-.7, .06, -.75], .95); p.bone('#d92a1c', [-.1, .35, .1], [.08, .35, .1], .38); }
  else if (k === 'fish') { p.ball('#7fb8d8', -.05, .3, 0, .62, .32); p.ball('#cfe8f4', -.05, .18, -.18, .45, .16); p.quad('#5a98c0', [.45, .3, 0], [.95, .62, 0], [.85, .3, 0], [.95, 0, 0], .9); p.ball('#1a1422', -.45, .38, -.24, .07); }
  else if (k === 'fruit') { for (const [x, y, z, c] of [[-.36, .32, 0, '#ff8a2a'], [.36, .3, .05, '#e83a3a'], [0, .36, -.35, '#ffb02a']]) p.ball(c, x, y, z, .36); p.bone('#5a3a26', [0, .7, 0], [.08, .95, 0], .05); p.ball('#4a9440', .24, .9, 0, .24, .1, .9); }
  else if (k === 'shot') for (const [x, y, z] of [[-.38, .3, -.1], [.38, .3, -.1], [0, .3, .4], [0, .78, .08]]) { p.ball('#4a4a58', x, y, z, .34); p.ball('#9aa0b4', x - .1, y + .14, z - .2, .08, undefined, 1); }
  else if (k === 'kit') { box(p, '#c8963a', 0, 0, 0, 1.3, .6, .8, 1); box(p, '#8a5a34', 0, .24, -.41, 1.32, .1, .02, 1); p.bone('#a8703c', [-.4, .7, 0], [.35, .8, -.1], .07); box(p, '#9aa0b0', .4, .7, -.1, .2, .3, .34, 1); }
  return matPics[k] = p.done();
}
const thingPix = k => BUILD(k) ? belowItemPix('b_' + k, (D.bl || D.g), { side: 1 }, 0) : matPix(k);
const buildIcon = k => { const c = el('canvas', 'pic'), s = thingPix(k), n = BUILD(k) ? 34 : 26; c.width = c.height = n; const g = c.getContext('2d'), x0 = s.w / 2, d = g; d.imageSmoothingEnabled = false; const f = Math.min(1, n / Math.max(s.w, s.h)); d.drawImage(s.cv, Math.round((n - s.w * f) / 2), Math.round((n - s.h * f) / 2), Math.round(s.w * f), Math.round(s.h * f)); return c; };

/* ---------- looking in the bag and in barrels ---------- */
let bagSel = -1;
const slotBtn = (s, on, f) => { const b = el('button', 'slot' + (on ? ' on' : '') + (s ? '' : ' none')); b.type = 'button'; b.setAttribute('aria-label', s ? `${s.n} ${nameOf(s.k)}` : 'Empty'); if (s) { b.append(buildIcon(s.k)); if (s.n > 1 || !BUILD(s.k)) b.append(el('span', '', String(s.n))); } b.addEventListener('click', f); return b; };
const grid = (inv, sel, f) => { const g = el('div', 'slots'); inv.forEach((s, i) => g.append(slotBtn(s, i === sel, () => f(s, i)))); return g; };
const aboard = () => onShip(D.x, D.y), usedIn = inv => inv.filter(Boolean).length;
const craftCard = (title, r, id, n, again) => { const own = r.tool && save.tools?.[r.id], q = btn(own ? 'MADE' : 'MAKE', () => { if (r.tool) { if (!canPay(r.cost)) return; pay(r.cost); (save.tools || (save.tools = {}))[r.id] = 1; refit(); keep(); } else if (!make(r, id, n)) return; tally(); sfx(BUILD(id) ? 'thud' : 'clash'); toast(BUILD(id) ? `${r.name.toUpperCase()} ${countIn(bag(), id) ? 'IS IN YOUR BAG. TAP IT TO PLACE IT' : 'IS IN A BARREL, YOUR BAG IS FULL. TAKE IT OUT TO PLACE IT'}` : r.tool ? `${r.name.toUpperCase()} MADE. IT GOES WITH YOU TO EVERY SHIP` : `${r.name.toUpperCase()} MADE`, 'good', 2.4); keepScroll(again); }, 'brass'); q.disabled = own || !canPay(r.cost); return card(title, [[r.good], [r.bad, 'bad'], [`You have ${costText(r.cost)}`, 'how']], q, own, BUILD(id) || MATS[id] ? buildIcon(id) : null); };
function bagView() {
  tally(); const inv = bag(), s = inv[bagSel], kids = [el('p', '', `${usedIn(inv)} of ${BAG()} pockets full. A pocket holds 10 of one thing.`), grid(inv, bagSel, (q, i) => { if (bagSel >= 0 && inv[bagSel] && bagSel !== i && !(q && q.k !== inv[bagSel].k)) { const a = inv[bagSel]; if (!q) { inv[i] = a; inv[bagSel] = null; } else { const m = Math.min(a.n, stackOf(a.k) - q.n); q.n += m; a.n -= m; if (!a.n) inv[bagSel] = null; } bagSel = -1; keep(); } else bagSel = q && bagSel !== i ? i : -1; sfx('tick'); keepScroll(bagView); })];
  if (s) { const b = BUILD(s.k), row = el('div', 'acts2'), add = (t, f) => row.append(btn(t, f, 'brass')); if (b) add('PLACE IT', () => startBuild(s.k)); if (s.k === 'fruit') add('EAT ONE', () => { if ((save.fed ?? 100) >= 99 && (save.wet ?? 100) >= 99) return toast('NOBODY IS HUNGRY', '', 1.6); if (!--s.n) inv[bagSel] = null; save.fed = Math.min(100, (save.fed ?? 100) + 8); save.wet = Math.min(100, (save.wet ?? 100) + 5); sfx('buy'); keep(); keepScroll(bagView); }); if (s.k === 'kit' && !me.docked) add('USE IT', () => { useKit(); closeDrawer(); });
    if (casks().length && aboard()) add('STOW IT', () => { s.n = give(s.k, s.n, casks()); if (!s.n) { inv[bagSel] = null; bagSel = -1; } else toast('YOUR BARRELS ARE FULL', 'warn', 2); sfx('thud'); keep(); keepScroll(bagView); }); add('THROW AWAY', e => { inv[bagSel] = null; bagSel = -1; sfx('splash'); keep(); keepScroll(bagView); });
    const c = el('div', 'picked'); c.append(el('b', '', `${nameOf(s.k)}${s.n > 1 ? ' \u00d7' + s.n : ''}`), el('p', '', b ? b.good : MATS[s.k][3]), row); kids.push(c); }
  const cs = casks(); kids.push(el('p', '', cs.length ? `${cs.length} barrel${cs.length > 1 ? 's' : ''} aboard, ${cs.reduce((a, i) => a + usedIn(i), 0)} of ${cs.length * BARREL()} places full. Crafting uses what is in them too.` : 'No barrels aboard yet. Make one below, then place it on your ship to store more.'));
  kids.push(el('h3', 'sub', 'YOUR TOOLS'), ...toolCards(bagView), el('h3', 'sub', 'MAKE BY HAND')); for (const b of BUILDS.filter(q => q.hand)) kids.push(craftCard(b.name, b, b.id, 1, bagView)); kids.push(el('p', '', builds('bench') ? 'Tap your work bench to make everything else.' : 'Place a work bench on your ship to make everything else.')); pause('YOUR BAG', kids);
}
function cask(o) {
  const inv = padTo(o.b.inv || (o.b.inv = []), BARREL()), mine = bag(), move = (from, i, to, msg) => { const s = from[i]; if (!s) return; s.n = stash(to, s.k, s.n); if (!s.n) from[i] = null; else toast(msg, 'warn', 1.8); sfx('thud'); keep(); keepScroll(() => cask(o)); }, all = (from, to, msg) => { let left = 0; from.forEach((s, i) => { if (!s) return; s.n = stash(to, s.k, s.n); if (!s.n) from[i] = null; else left = 1; }); if (left) toast(msg, 'warn', 1.8); sfx('thud'); keep(); keepScroll(() => cask(o)); };
  const row = el('div', 'acts2'); row.append(btn('PUT ALL IN', () => all(mine, inv, 'THE BARREL IS FULL'), 'brass'), btn('TAKE ALL', () => all(inv, mine, 'YOUR BAG IS FULL'), 'brass'));
  pause('BARREL', [el('p', '', 'Tap a stack to move it across.'), el('h3', 'sub', `IN THE BARREL, ${usedIn(inv)} OF ${inv.length}`), grid(inv, -1, (s, i) => move(inv, i, mine, 'YOUR BAG IS FULL')), row, el('h3', 'sub', `IN YOUR BAG, ${usedIn(mine)} OF ${mine.length}`), grid(mine, -1, (s, i) => move(mine, i, inv, 'THE BARREL IS FULL')), moveRow(o)]);
}

/* ---------- gathering ashore ---------- */
const nodeGone = (c, n) => (save.gone?.[c.port.id]?.[n.i] || 0) > Date.now();
function chopTick(dt) {
  D.chips = (D.chips || []).filter(c => (c.t += dt) < c.life); for (const c of D.chips) { c.x += c.vx * dt; c.y += c.vy * dt; c.h += c.vh * dt; c.vh -= 14 * dt; if (c.h < c.g) { c.h = c.g; c.vx *= .8; c.vy *= .8; } } D.pops = (D.pops || []).filter(q => (q.t += dt) < 1.3);
  if (D.air > 0) D.air -= dt; if (D.out > 0) D.out -= dt; if (D.chop && toolOf(D.chop)) { D.out = .5; D.tool = toolOf(D.chop); } if (D.ashore) for (const n of D.cove.nodes) if (n.hit > 0) n.hit -= dt; const n = D.chop; if (!n) return; if (D.path || D.stick || D.goal || !D.ashore || nodeGone(D.cove, n) || Math.hypot(n.x - D.x / PPM, n.z + D.y / PPM) > 2.6) { D.chop = null; return; }
  D.dir = n.x * PPM > D.x ? 3 : 2; if ((D.chopT -= dt) > 0) return; const K0 = NODE[n.k], inv = bag(), main = Object.keys(K0.get)[0]; if (!roomIn(inv, main)) { D.chop = null; toast('YOUR BAG IS FULL. STOW THINGS IN A BARREL ABOARD', 'warn', 3); sfx('tick'); return; }
  const tl = K0.tool, tr = tl ? tierIn(tl) : 0; if (tl) D.tool = tl; if (tl && tr < (K0.lv || 0)) { D.chop = null; D.air = .4; n.hit = .22; sfx('clash'); once('hard' + n.k, `TOO HARD FOR A ${TIER[tr].toUpperCase()} ${TOOLS[tl].name.toUpperCase()}. YOU NEED ${['', 'COPPER', 'IRON', 'MOONSTEEL'][K0.lv]}`, 'warn', 3, 3); return; }
  D.chopT = .42; n.hit = .22; n.done = (n.done || 0) + (tl ? TIERK[tr] : 1); sfx(tl === 'pick' ? 'clash' : n.k === 'flax' || n.k === 'bush' ? 'tick' : 'thud'); const last = n.done >= K0.hits;
  for (let i = 0; i < (last ? 16 : 6); i++) { const a = Math.random() * 6.28, v = 8 + Math.random() * 22; D.chips.push({ x: n.x * PPM, y: -n.z * PPM + 1, g: D.cove.gy(n.x, n.z), h: D.cove.gy(n.x, n.z) + .7, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, vh: 2 + Math.random() * 4, t: 0, life: .5 + Math.random() * .5, c: pick(K0.c) }); }
  if (!last) return; n.done = 0; D.chop = null; ((save.gone || (save.gone = {}))[D.cove.port.id] || (save.gone[D.cove.port.id] = {}))[n.i] = Date.now() + 8 * 60e3; let i = 0;
  for (const k in K0.get) { const want = Math.round(K0.get[k] * K('find') * (1 + .25 * tr)), got = want - stash(inv, k, want); if (got) D.pops.push({ x: n.x * PPM, y: -n.z * PPM, t: -.18 * i++, s: `+${got} ${MATS[k][0].toUpperCase()}` }); } keep(); D.near = null; tip('bag', 'IT GOES IN YOUR BAG', 3);
}

/* ---------- placing things on your ship ---------- */
const railAt = (g, x, z) => (x < 0 ? -1 : 1) * Math.round((g.hw(z) - .16) * 20) / 20;
function toRail(o) { // lines placed before they had a rail to sit on move to the nearest free stretch
  const g = D.g, B = { id: 'line', lv: 0 }, s = o.x < 0 ? -1 : 1; for (let d = 0; d < g.L; d += .25) for (const q of [1, -1]) for (const e of [s, -s]) { const z = Math.round((o.z + d * q) * 4) / 4, x = railAt(g, e, z); if (!why(B, x, z, o)) { Object.assign(o, { x, z, f: e, lv: 0, rail: 1 }); return; } } placed().splice(placed().indexOf(o), 1); give('line', 1); }
// whether a thing you built still fits where it stands: inside the rails, on level floor, clear of the ship's own fittings and your other things
// the way aboard: from the gangplank at the starboard entry port in to the open deck stays clear, so you can always come up it from the shore
const gangway = (g, x, z, r) => x > 0 && Math.abs(z) < 1.4 + r && x + r > g.iw(0) - Math.min(3.4, g.iw(0) * .75);
const entryOpen = () => { const M = reachMap(0); if (!M) return true; const [i, j] = cellOf(M.G, (D.g.iw(0) - .5) * PPM, 0); return !!M.R[j * M.G.gw + i]; }; // you can walk from the entry port to the wheel
function fits(id, lv, x, z, self) {
  const g = lv ? D.bl : D.g, r = BUILD(id).r, H = lv ? belowH : deckH; if (!g) return false; if (!lv && gangway(g, x, z, r)) return false; if (Math.abs(x) + r > Math.min(g.iw(z), g.iw(z + r * .7), g.iw(z - r * .7)) + .04 || z > g.L / 2 - 1.4 || z < (lv ? g.zs + .5 : -g.L / 2 + .8) + r * .5 || behindWall(g, x, z, lv)) return false;
  const h0 = H(g, x, z); if (h0 == null || lv && berthAt(g, x, z, r)) return false; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = H(g, Math.sign(px) * Math.min(Math.abs(px), g.iw(pz) - .45), pz); if (h == null || Math.abs(h - h0) > .05) return false; }
  for (const o of lv ? D.bItems : D.items) { if (o.k === 'built' || !o.block && !['gun', 'wheel'].includes(o.k)) continue; const rr = o.k === 'wheel' ? 1.3 : o.k === 'gun' ? Math.max(o.r || .6, .8) + .25 : o.r || .5; if (Math.hypot(o.x - x, o.z - z) < rr + r) return false; }
  return placed().every(o => o === self || !!o.lv !== !!lv || BUILD(o.id).rail || Math.hypot(o.x - x, o.z - z) >= BUILD(o.id).r + r + .1);
}
// after the ship changes shape (she was made slimmer, or new fittings came aboard) anything of yours left outside the rails moves inward to the nearest free floor; nothing is ever thrown away
function settleBuilt() {
  for (const o of [...placed()]) { if (BUILD(o.id)?.rail && o.rail && !o.lv) { o.x = railAt(D.g, o.f || (o.x < 0 ? -1 : 1), o.z); continue; } if (!BUILD(o.id) || BUILD(o.id).rail || fits(o.id, o.lv, o.x, o.z, o)) continue; let done = 0;
    for (let d = .25; d < 14 && !done; d += .25) for (let i = 0, n = Math.max(8, Math.round(d * 10)); i < n && !done; i++) { const a = i / n * 6.2832, x = Math.round((o.x * .9 + Math.cos(a) * d) * 4) / 4, z = Math.round((o.z + Math.sin(a) * d) * 4) / 4; if (fits(o.id, o.lv, x, z, o)) { o.x = x; o.z = z; done = 1; } }
    if (!done && !(o.inv || []).some(Boolean) && o.id !== 'coffer' && give(o.id, 1) === 0) placed().splice(placed().indexOf(o), 1); } // no room anywhere: back into your bag, unless it holds things, which then stay where they were
}
// every thing you built has to be somewhere you can walk up to and use it: a free square of floor, joined to the stairs or the wheel, from where it is the nearest thing to use
function reachMap(lv) {
  const G = lv ? D.low : D.grid; if (!G) return null; const g = lv ? D.bl : D.g, s = lv ? [0, -(g.hole.z0 - .5) * PPM] : [0, -((D.wheel?.z ?? -g.L / 2 + 3) + 1.5) * PPM], st = nearOpen(G, ...cellOf(G, ...s), 6); if (!st) return null;
  const R = new Uint8Array(G.gw * G.gh), q = [st[1] * G.gw + st[0]]; R[q[0]] = 1;
  while (q.length) { const k = q.pop(), i = k % G.gw, j = k / G.gw | 0, h = G.H[k]; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const ni = i + a, nj = j + b, nh = cellH(G, ni, nj); if (isNaN(nh) || Math.abs(nh - h) > .5 || a && b && (isNaN(cellH(G, i + a, j)) || isNaN(cellH(G, i, j + b)))) continue; const nk = nj * G.gw + ni; if (!R[nk]) { R[nk] = 1; q.push(nk); } } }
  return { G, R };
}
// the spot from which this thing would be the one picked to use, or null; it follows the same rule as walking up to things on deck and below
function useFrom(M, q, x, z, lv) {
  const { G, R } = M, list = lv ? D.bItems : D.items, gold = lv ? D.bItems.find(o => o.k === 'gold') : null, lim = lv ? 1.9 : 2.2, n = Math.ceil(lim * PPM / CELL); let best = null, bd = 1e9;
  const [ci, cj] = cellOf(G, x * PPM, -z * PPM), sx = x - Math.sign(x || 1) * (BUILD(q.b.id).r + .7); let any = null, ad = 1e9;
  for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) { const i = ci + a, j = cj + b; if (i < 0 || j < 0 || i >= G.gw || j >= G.gh || !R[j * G.gw + i]) continue; const px = (G.x0 + (i + .5) * CELL) / PPM, pz = -(G.y0 + (j + .5) * CELL) / PPM, me_ = Math.hypot(px - x, pz - z);
    if (Math.hypot(px - x, pz - z) < BUILD(q.b.id).r + .3) continue; const mine = lv ? me_ : me_ - .6; if (mine >= (lv ? 1.9 : 1.6)) continue;
    { const d = Math.hypot(px - sx, pz - z); if (d < ad) { ad = d; any = [Math.round(px * 100) / 100, Math.round(pz * 100) / 100]; } } // tapping it walks you here and opens it, even if something else is nearer
    if (lv && gold && Math.hypot(gold.x - px, gold.z - pz) < 1.7 && Math.hypot(gold.x - px, gold.z - pz) <= mine) continue;
    if (list.some(o => o !== q && (o.k === 'built' ? (lv ? Math.hypot(o.x - px, o.z - pz) : Math.hypot(o.x - px, o.z - pz) - .6) <= mine : o.k === 'gun' && !lv ? Math.hypot(o.x - px, o.z - pz) <= mine : o.k === 'galley' && lv ? Math.hypot(o.x - px, o.z - pz) - .5 <= mine : false))) continue;
    const d = Math.hypot(px - sx, pz - z); if (d < bd) { bd = d; best = [Math.round(px * 100) / 100, Math.round(pz * 100) / 100]; } }
  return best || any;
}
// a quick first look before the full check: is there floor you can get to right beside this spot?
function nearReach(M, x, z, r) { if (!M) return true; const { G, R } = M; if (!M.dt) { const W = G.gw, H = G.gh, d = M.dt = new Float32Array(W * H); for (let k = 0; k < d.length; k++) d[k] = R[k] ? 0 : 1e9; // how far each square is from floor you can get to, worked out once
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; let v = d[k]; if (i) v = Math.min(v, d[k - 1] + 1); if (j) { v = Math.min(v, d[k - W] + 1); if (i) v = Math.min(v, d[k - W - 1] + 1.414); if (i < W - 1) v = Math.min(v, d[k - W + 1] + 1.414); } d[k] = v; }
    for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) { const k = j * W + i; let v = d[k]; if (i < W - 1) v = Math.min(v, d[k + 1] + 1); if (j < H - 1) { v = Math.min(v, d[k + W] + 1); if (i < W - 1) v = Math.min(v, d[k + W + 1] + 1.414); if (i) v = Math.min(v, d[k + W - 1] + 1.414); } d[k] = v; } }
  const [i, j] = cellOf(G, x * PPM, -z * PPM); if (i < 0 || j < 0 || i >= G.gw || j >= G.gh) return false; return M.dt[j * G.gw + i] * CELL / PPM < 1.9 - r * .2; }
function reachBuilt() { if (D.raid || D.boarding) return; const stuck = new Set();
  for (let pass = 0; pass < 240; pass++) { let fixed = 0;
    for (const lv of [0, 1]) { const M = reachMap(lv); if (!M) continue; const L = lv ? D.bItems : D.items;
      for (const q of L.filter(o => o.k === 'built')) { const o = q.b, u = useFrom(M, q, o.x, o.z, lv); if (u && !(!lv && gangway(D.g, o.x, o.z, BUILD(o.id).r))) { o.use = u; continue; } if (stuck.has(o)) continue;
        if (BUILD(o.id).rail) { const B = { id: o.id, lv: 0 }, sd = o.x < 0 ? -1 : 1; let to = null; for (let d = .25; d < D.g.L && !to; d += .25) for (const k of [1, -1]) for (const e of [sd, -sd]) { if (to) break; const z = Math.round((o.z + d * k) * 4) / 4, x = railAt(D.g, e, z); if (why(B, x, z, o)) continue; const ox = q.x, oz = q.z; q.x = x; q.z = z; if (useFrom(M, q, x, z, 0)) to = [x, z, e]; q.x = ox; q.z = oz; }
          if (to) { o.x = q.x = to[0]; o.z = q.z = to[1]; o.f = q.side = to[2]; q.px = o.x * PPM; q.y = -o.z * PPM; q.h = D.g.lv(o.z); fixed = 1; break; } stuck.add(o); continue; } // a fishing line moves along the rail to a stretch you can get to
        // it can't be reached: lift it and set it down again by the same rule as placing it by hand, so it can be reached and blocks nothing else
        L.splice(L.indexOf(q), 1); buildWalk(D, lv); let to = null; const lvs = [o.lv ? 1 : 0];
        for (const v of lvs) { if (to) break; const g = v ? D.bl : D.g; if (!g || !(v ? D.low : D.grid)) continue; const B = { id: o.id, lv: v }; B.keys = reachKeys(B); B.before = flood(B); const MV = reachMap(v), cx = v === (o.lv || 0) ? o.x : 0, cz = v === (o.lv || 0) ? o.z : 0;
          for (let d = 0; d < g.L && !to; d += .25) for (let k = 0, n = d ? Math.max(8, Math.round(d * 10)) : 1; k < n && !to; k++) { const a = k / n * 6.2832, x = Math.round((cx + Math.cos(a) * d) * 4) / 4, z = Math.round((cz + Math.sin(a) * d) * 4) / 4; if (nearReach(MV, x, z, BUILD(o.id).r) && !why(B, x, z)) to = [x, z, v]; } }
        if (to) { o.x = to[0]; o.z = to[1]; o.f = o.x < 0 ? -1 : 1; } else stuck.add(o);
        const nq = { ...q, x: o.x, z: o.z, px: o.x * PPM, y: -o.z * PPM, h: o.lv ? D.bl?.fl : D.g.lv(o.z), side: o.f }; (o.lv ? D.bItems : D.items).push(nq); buildWalk(D, lv); fixed = 1; break; }
      if (fixed) break; }
    if (!fixed) break; }
  // still some that can't be reached, because the others wall them in: lift everything on that deck and set it all down again, nearest to the stairs first, each by the hand-placing rule
  const shut = !entryOpen(); // something walls off the way in from the gangplank
  for (const lv of [0, 1]) { const L = lv ? D.bItems : D.items; if (![...stuck].some(o => !!o.lv === !!lv) && !(shut && !lv)) continue; const mine = L.filter(o => o.k === 'built' && !BUILD(o.b.id).rail); if (!mine.length) continue; const g = lv ? D.bl : D.g, sz = lv ? g.hole.z0 : g.hole?.z1 ?? 0;
    for (const q of mine) L.splice(L.indexOf(q), 1); buildWalk(D, lv); mine.sort((a, b) => Math.hypot(a.x, a.z - sz) - Math.hypot(b.x, b.z - sz));
    for (const q of mine) { const o = q.b, B = { id: o.id, lv }; B.keys = reachKeys(B); B.before = flood(B); const MV = reachMap(lv); let to = null;
      for (let d = 0; d < g.L && !to; d += .25) for (let k = 0, n = d ? Math.max(8, Math.round(d * 10)) : 1; k < n && !to; k++) { const a = k / n * 6.2832, x = Math.round((o.x + Math.cos(a) * d) * 4) / 4, z = Math.round((o.z + Math.sin(a) * d) * 4) / 4; if (nearReach(MV, x, z, BUILD(o.id).r) && !why(B, x, z)) to = [x, z]; }
      if (to) { o.x = to[0]; o.z = to[1]; o.f = o.x < 0 ? -1 : 1; stuck.delete(o); }
      L.push({ ...q, x: o.x, z: o.z, px: o.x * PPM, y: -o.z * PPM, side: o.f }); buildWalk(D, lv); } }
  // the last few: up or down to the other deck if they may stand there, then into your bag if they are empty; anything that holds goods or gold stays where it is
  for (const o of [...stuck]) { const at = BUILD(o.id).at, L0 = o.lv ? D.bItems : D.items, q = L0.find(e => e.b === o); if (!q || at === 'deck' || at === 'low' || BUILD(o.id).rail) { if (q && !(o.inv || []).some(Boolean) && o.id !== 'coffer' && give(o.id, 1) === 0) { placed().splice(placed().indexOf(o), 1); L0.splice(L0.indexOf(q), 1); buildWalk(D); } continue; }
    const v = o.lv ? 0 : 1, g = v ? D.bl : D.g; if (!g || !(v ? D.low : D.grid)) continue; L0.splice(L0.indexOf(q), 1); buildWalk(D); const B = { id: o.id, lv: v }; B.keys = reachKeys(B); B.before = flood(B); const MV = reachMap(v); let to = null;
    for (let d = 0; d < g.L && !to; d += .25) for (let k = 0, n = d ? Math.max(8, Math.round(d * 10)) : 1; k < n && !to; k++) { const a = k / n * 6.2832, x = Math.round(Math.cos(a) * d * 4) / 4, z = Math.round(Math.sin(a) * d * 4) / 4; if (nearReach(MV, x, z, BUILD(o.id).r) && !why(B, x, z)) to = [x, z]; }
    if (to) { o.x = to[0]; o.z = to[1]; o.f = o.x < 0 ? -1 : 1; if (v) o.lv = 1; else delete o.lv; stuck.delete(o); (v ? D.bItems : D.items).push({ ...q, x: o.x, z: o.z, px: o.x * PPM, y: -o.z * PPM, h: v ? D.bl.fl : D.g.lv(o.z), side: o.f }); }
    else if (!(o.inv || []).some(Boolean) && o.id !== 'coffer' && give(o.id, 1) === 0) { placed().splice(placed().indexOf(o), 1); stuck.delete(o); } else L0.push(q); buildWalk(D); }

}
function syncBuilt() {
  if (!D || D.d && me?.d && D.d.id !== me.d.id) return; const g = D.g, b = D.bl; bag(); // the old ship's deck is still up while a new ship is being made ready: nothing of the new ship's is laid out on it
  const old = save.built?.[me.d.id]; if (old && b) { delete save.built[me.d.id]; for (const i in old) { const s = b.oldSlots[i], id = old[i]; if (!BUILD(id)) continue; if (s) placed().push({ id, x: Math.round(s.x * 4) / 4, z: Math.round(s.z * 4) / 4, f: s.x < 0 ? -1 : 1, lv: 1 }); else give(id, 1); } }
  if (save.mat) { let left = 0; for (const k in save.mat) left += save.mat[k] = give(k, save.mat[k] || 0); if (!left) delete save.mat; }
  D.items = D.items.filter(o => o.k !== 'built'); if (b) D.bItems = D.bItems.filter(o => o.k !== 'built');
  settleBuilt(); for (const o of [...placed()]) if (BUILD(o.id).rail && !o.rail) toRail(o);
  for (const o of placed()) { const q = { k: 'built', b: o, x: o.x, z: o.z, px: o.x * PPM, y: -o.z * PPM, h: o.lv ? b?.fl : g.lv(o.z), r: BUILD(o.id).r, block: BUILD(o.id).rail ? 0 : 1, side: o.f }; if (!o.lv) D.items.push(q); else if (b) D.bItems.push(q); }
  buildWalk(D); reachBuilt(); if (D.grid) for (const c of [D, ...D.crew]) { if (c.role === 'nest' || c.role === 'mate') continue; const G = c.lv ? D.low : D.grid; if (!G) continue; const [i, j] = cellOf(G, c.x, c.y); if (isNaN(cellH(G, i, j))) { const q = nearOpen(G, i, j, 12); if (q) { c.x = G.x0 + (q[0] + .5) * CELL; c.y = G.y0 + (q[1] + .5) * CELL; } } }
}
/* Everything you placed comes along when you change ships. Each thing looks for a free spot near where it stood before. What a smaller ship has no room for waits aboard the old one and is fetched next time */
const wrongLevel = o => { const a = BUILD(o.id)?.at; return a === 'deck' ? o.lv > 0 : a === 'low' ? !o.lv : false; }, inBeds = o => o.lv > 0 && D.bl && berthAt(D.bl, o.x, o.z, BUILD(o.id).r - .1);
function rehome() { // things placed on the wrong deck before that mattered move to the right one, or into the bag
  if (!D || D.boarding || !D.grid) return; let n = 0; for (const o of placed().filter(o => wrongLevel(o) || inBeds(o))) { placed().splice(placed().indexOf(o), 1); syncBuilt(); if (settle(o) || !give(o.id, 1)) n++; else placed().push(o); } if (n) { syncBuilt(); tally(); crewSync(); keep(); }
}
const cofferGold = b => clamp(save.gold - holdBase() - placed().filter(o => o.id === 'coffer').indexOf(b) * cofferCap(), 0, cofferCap());
const FIRST = ['bench', 'furnace', 'stove', 'line', 'barrel'];
function settle(o) { // find o a place aboard this ship, on the deck it stood on if it can
  const rail = BUILD(o.id).rail; for (const lv of rail || BUILD(o.id).at === 'deck' ? [0] : BUILD(o.id).at === 'low' ? [1] : o.lv ? [1, 0] : [0, 1]) { const g = lv ? D.bl : D.g; if (!g || !(lv ? D.low : D.grid)) continue; const B = { id: o.id, lv }; if (!rail) { B.keys = reachKeys(B); B.before = flood(B); } const spots = [];
    for (let z = Math.ceil(-g.L / 2 * 2) / 2; z < g.L / 2; z += .5) { if (rail) { for (const s of [1, -1]) spots.push([railAt(D.g, s, z), z]); continue; } const m = Math.floor(D.g.B); for (let x = -m; x <= m; x += .5) spots.push([x, z]); for (const s of [1, -1]) spots.push([s * Math.floor((g.iw(z) - BUILD(o.id).r) * 4) / 4, z]); }
    // against the side if it can, so the middle stays clear to walk
    const s = o.x < 0 ? -1 : 1, off = ([x, z]) => Math.abs(z - o.z) + (Math.sign(x) === s ? 0 : 1.5) + (rail ? 0 : Math.max(0, g.iw(z) - Math.abs(x)) * 1.6); spots.sort((a, b) => off(a) - off(b));
    for (const [x, z] of spots) if (!why(B, x, z)) { Object.assign(o, { x, z, f: x < 0 ? -1 : 1, lv }); if (rail) o.rail = 1; placed().push(o); syncBuilt(); return 1; } }
  return 0;
}
// into the bag even past its size: used only where something would otherwise be lost
function keepSafe(k, n) { n = give(k, n, [bag()]); const inv = bag(); while (n > 0) { const q = Math.min(n, stackOf(k)); inv.push({ k, n: q }); n -= q; } }
// once, after the War Galleon and the Man-o'-War left the game: what stood aboard them is placed on this ship, and what doesn't fit goes in the bag with its contents. And never more than 5 hammocks aboard a ship
function fleetIn() {
  if (!D || D.boarding || !D.grid) return; const note = save.goneNote, list = save.comeOver || []; delete save.comeOver; let bagged = 0, extra = 0;
  for (const o of list) { if (!BUILD(o.id)) continue; if (placed().filter(q => q.id === o.id).length < maxOf(o.id) && settle(o)) continue; for (const s of o.inv || []) if (s) keepSafe(s.k, s.n); keepSafe(o.id, 1); bagged++; }
  for (const id in save.put || {}) { const L = save.put[id]; for (const o of L.filter(q => q.id === 'bunk').slice(maxOf('bunk'))) { L.splice(L.indexOf(o), 1); extra++; if (give('bunk', 1, [bag()])) for (const [k, v] of Object.entries(BUILD('bunk').cost)) keepSafe(k, v); } } // paid back in wood and cloth if the bag has no pocket for it
  if (!note && !list.length && !extra) return; if (list.length || extra) syncBuilt();
  if (note?.moved) { refit(); me.hp = save.hp = maxHp(); if (save.maxed) save.hands = crewCap(); }
  save.hands = Math.min(crewN(), crewCap()); jobs_(); crewSync(); if (save.gold > holdCap()) { save.bank += save.gold - holdCap(); save.gold = holdCap(); } // gold the smaller hold can't take goes to the bank
  delete save.goneNote; tally(); keep();
  const said = note ? (note.moved ? 'THE GALLEON AND MAN-O\u2019-WAR ARE GONE. YOU SAIL THE PIRATE FRIGATE NOW, WITH ALL YOUR THINGS' : 'THE GALLEON AND MAN-O\u2019-WAR ARE GONE FROM THE YARD') + (note.back ? `. ${gp(note.back).toUpperCase()} IS BACK IN YOUR BANK` : '') + (bagged ? '. WHAT DIDN\u2019T FIT IS IN YOUR BAG' : '') : 'HAMMOCKS ARE NOW 5 A SHIP. THE EXTRAS ARE IN YOUR BAG';
  setTimeout(() => toast(said, 'good', 7), 3400);
}
function carryOver() {
  if (!D || D.boarding || !D.grid) return 0; const put = save.put || (save.put = {}), here = placed(), all = []; for (const id in put) if (id !== me.d.id) for (const o of put[id]) if (BUILD(o.id)) all.push([o, id]); if (!all.length) return 0;
  const rank = o => { const i = FIRST.indexOf(o.id); return (i < 0 ? 9 : i) - ((o.inv || []).some(Boolean) ? 9 : 0); }; all.sort((a, b) => rank(a[0]) - rank(b[0])); let n = 0, left = 0;
  for (const [o, id] of all) { const twice = here.filter(q => q.id === o.id).length >= maxOf(o.id); if (twice ? give(o.id, 1) : !settle(o)) { left++; continue; } put[id].splice(put[id].indexOf(o), 1); n++; }
  for (const id in put) if (id !== me.d.id && !put[id].length) delete put[id]; tally(); crewSync(); keep();
  if (n || left) toast(left ? `${left} THING${left > 1 ? 'S' : ''} DIDN\u2019T FIT AND WAIT${left > 1 ? '' : 'S'} ABOARD YOUR OTHER SHIP` : 'EVERYTHING FROM YOUR OLD SHIP IS ABOARD', left ? 'warn' : 'good', 4); return n;
}
// ships changed before things came along: fetch it all once, make good what is missing, and fill the barrel with wood and stone
function makeGood() {
  if (save.moved || !D || D.boarding || !D.grid) return; const owed = save.fleet.length > 1; save.moved = 1; if (!owed) { keep(); return; } carryOver();
  for (const id of ['bench', 'furnace', 'barrel', 'line']) if (!builds(id)) settle({ id, x: id === 'bench' ? -2 : 2, z: 0, f: 1, lv: id === 'line' ? 0 : 1 }) || give(id, 1);
  const c = casks()[0]; if (c) { const was = c.splice(0); padTo(c, BARREL()); stash(c, 'wood', 15); stash(c, 'stone', 20); for (const s of was) if (s) { let left = give(s.k, s.n, [c, ...casks().slice(1), bag()]); if (left) { const o = { id: 'barrel', x: 2, z: 0, f: 1, lv: 1 }; if (settle(o)) left = give(s.k, left, casks()); } if (left) c.push({ k: s.k, n: left }); } }
  syncBuilt(); tally(); crewSync(); keep(1);
}
function startBuild(id, from) {
  closeDrawer(); if (D.boarding) return; if (helm) walkMode(true); if (!onShip(D.x, D.y)) return toast('GO ABOARD YOUR SHIP TO PLACE IT', 'warn', 2.6); if (!from && builds(id) >= maxOf(id)) return toast(`YOU ALREADY HAVE ${maxOf(id) > 1 ? maxOf(id) : 'A'} ${BUILD(id).name.toUpperCase()} ABOARD`, 'warn', 2.6);
  if (BUILD(id).rail && D.lv) return toast('FISHING LINES CLIP ONTO THE RAIL. TAKE THEM UP ON DECK', 'warn', 3); if (wrongLevel({ id, lv: D.lv || 0 })) return toast(`${BUILD(id).name.toUpperCase()} ${id === 'bunk' ? 'GO' : 'GOES'} ${BUILD(id).at === 'deck' ? 'UP ON DECK. TAKE IT UP THE STAIRS' : 'BELOW DECK. TAKE THE STAIRS DOWN'}`, 'warn', 3.2); if (from) { placed().splice(placed().indexOf(from), 1); syncBuilt(); } const lv = D.lv || 0, B = D.build = { id, lv, x: 0, z: 0, f: from?.f || (D.x < 0 ? -1 : 1), from }; D.path = null; D.goal = null; D.chop = null; tapped = null;
  B.keys = reachKeys(B); B.before = flood(B); const cx = from ? from.x : D.x / PPM, cz = from ? from.z : -D.y / PPM, q = v => Math.round(v * 4) / 4; let best = null, bd = 1e9; for (let r = 0; r <= 9 && !best; r += .5) for (let a = 0; a < (r ? 16 : 1); a++) { const z = q(cz + Math.sin(a / 16 * 6.283) * r), x0 = q(cx + Math.cos(a / 16 * 6.283) * r), x = BUILD(id).rail ? railAt(D.g, x0, z) : x0, d = Math.hypot(x - cx, z - cz); if (d < bd && !why(B, x, z)) { bd = d; best = [x, z]; } } if (!best) { const g = lv ? D.bl : D.g; for (let z = Math.ceil(-g.L / 2); z < g.L / 2; z += .5) for (let x = -Math.floor(g.B / 2); x <= g.B / 2; x += .5) { const X = BUILD(id).rail ? railAt(D.g, x, z) : x, d = Math.hypot(X - cx, z - cz); if (d < bd && !why(B, X, z)) { bd = d; best = [X, z]; } } } [B.x, B.z] = best || [BUILD(id).rail ? railAt(D.g, cx, q(cz)) : q(cx), q(cz)]; buildTick(); tip('build', 'DRAG IT ABOUT WITH YOUR FINGER. GREEN FITS, RED DOES NOT', 5);
}
let tapped = null;
// the places that must stay within reach: the wheel, the stairs, the guns, the gold and everything already standing here
const reachKeys = B => { const low = B.lv, o = (low ? D.bItems : D.items).filter(q => ['wheel', 'gun', 'gold', 'built', 'stairs', 'hatch'].includes(q.k)).map(q => [q.x, q.k === 'wheel' ? q.z - 1 : q.z, (q.r || .6) + 1.1]); if (!low) o.push([D.g.iw(0) - .6, 0, 1.2]); return o; };
function flood(B, x, z, self) { // everywhere you could still walk with the thing standing at x, z
  const G = B.lv ? D.low : D.grid, h = D.g.hole, seen = new Uint8Array(G.gw * G.gh), r = BUILD(B.id).r + .25, cut = (i, j) => x != null && Math.hypot((G.x0 + (i + .5) * CELL) / PPM - x, -(G.y0 + (j + .5) * CELL) / PPM - z) < r, s = nearOpen(G, ...cellOf(G, 0, -(B.lv ? h.z0 - .6 : h.z1 + .5) * PPM), 8), lim = Math.ceil((D.g.B / 2 * PPM - G.x0) / CELL) + 1; if (!s) return new Uint8Array(B.keys.length); const q = [s]; seen[s[1] * G.gw + s[0]] = 1;
  while (q.length) { const [i, j] = q.pop(), h0 = cellH(G, i, j); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a, J = j + b; if (I > lim) continue; const h1 = cellH(G, I, J); if (isNaN(h1) || Math.abs(h1 - h0) > .5 || seen[J * G.gw + I] || cut(I, J)) continue; seen[J * G.gw + I] = 1; q.push([I, J]); } }
  return Uint8Array.from(self ? [...B.keys, [x, z, r + .9]] : B.keys, ([kx, kz, kr]) => { const [ci, cj] = cellOf(G, kx * PPM, -kz * PPM), n = Math.ceil(kr * PPM / CELL); for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) { const I = ci + a, J = cj + b; if (I < 0 || J < 0 || I >= G.gw || J >= G.gh || !seen[J * G.gw + I]) continue; if (Math.hypot(a, b) * CELL <= kr * PPM) return 1; } return 0; });
}
// why it can't stand there, or nothing when it can
function why(B, x, z, self) {
  if (BUILD(B.id).rail) { const g = D.g; if (z > g.L / 2 - 4 || z < -g.L / 2 + 1.5) return 'NO RAIL TO HOLD IT THERE'; if (x > 0 && Math.abs(z) < 1.7) return 'THE GANGPLANK GOES THERE'; for (const o of D.items) if (o.k === 'gun' && o.side === Math.sign(x) && Math.abs(o.z - z) < 1.2) return 'THE GUN NEEDS ROOM'; for (const o of placed()) if (o !== self && !o.lv && Math.hypot(o.x - x, o.z - z) < BUILD(o.id).r + .75) return 'SOMETHING IS IN THE WAY'; return ''; }
  const low = B.lv, g = low ? D.bl : D.g, r = BUILD(B.id).r, H = low ? belowH : deckH, h0 = H(g, Math.sign(x) * Math.min(Math.abs(x), g.iw(z) - .45), z);
  if (low && berthAt(g, x, z, r)) return 'THE CREW SLEEP THERE'; if (!low && gangway(g, x, z, r)) return 'THE GANGPLANK GOES THERE'; if (Math.abs(x) + r > Math.min(g.iw(z), g.iw(z + r * .7), g.iw(z - r * .7)) + .04 || z > g.L / 2 - 1.4 || z < (low ? g.zs + .5 : -g.L / 2 + .8) + r * .5) return 'TOO CLOSE TO THE SIDE'; if (behindWall(g, x, z, low)) return 'THE WALL WOULD HIDE IT THERE'; if (h0 == null) return low || !g.hole ? 'THE WAY MUST STAY OPEN' : 'NOT OVER THE STAIRS';
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = H(g, Math.sign(px) * Math.min(Math.abs(px), g.iw(pz) - .45), pz); if (h == null) return low && Math.abs(pz - g.cabZ) < .5 ? 'A WALL IS IN THE WAY' : 'NOT OVER THE STAIRS'; if (Math.abs(h - h0) > .05) return 'THE FLOOR IS NOT LEVEL THERE'; }
  for (const o of low ? D.bItems : D.items) { if (!o.block && !['gun', 'wheel', 'hatch'].includes(o.k)) continue; const rr = o.k === 'wheel' ? 1.3 : o.k === 'gun' ? Math.max(o.r || .6, .8) + .25 : o.k === 'hatch' ? 0 : o.r || .5; if (rr && Math.hypot(o.x - x, o.z - z) < rr + r + .02) return o.k === 'gun' ? 'THE GUN NEEDS ROOM' : o.k === 'wheel' ? 'KEEP THE WHEEL CLEAR' : 'SOMETHING IS IN THE WAY'; if (o.k === 'wheel' && Math.hypot(o.x - x, o.z - 1 - z) < r + .8) return 'KEEP THE WHEEL CLEAR'; }
  if (!low) for (const c of D.crew) if (c.role === 'gun' && Math.hypot(c.x0g / PPM - x, -c.y0g / PPM - z) < r + .45) return 'A GUNNER STANDS THERE';
  const now = flood(B, x, z, 1); if (!now[now.length - 1]) return 'YOU COULD NOT REACH IT THERE'; for (let i = 0; i < now.length - 1; i++) if (B.before[i] && !now[i]) return 'THAT BLOCKS THE WAY'; return '';
}
function buildTick() { const B = D.build; if (!B) return; if (B.lv !== (D.lv || 0)) { endBuild(false); return; } const key = B.x + ',' + B.z; if (key !== B.key) { B.key = key; if (BUILD(B.id).rail) B.f = B.x < 0 ? -1 : 1; B.why = why(B, B.x, B.z); B.ok = !B.why; } D.path = null; }
function dragBuild(e) {
  const B = D.build, r = cv.getBoundingClientRect(), sx = (e.clientX - r.left) / r.width * view.W, sy = (e.clientY - r.top) / r.height * view.H, [ox, oy] = view.deckAt || view.at(me.x, me.y), fl = B.lv ? D.bl.fl : D.g.lv(B.z), at = [(sx - ox) / PPM, -((sy - oy + fl * DC * PPM) / DS) / PPM], g = B.lv ? D.bl : D.g;
  if (e.type === 'pointerdown') B.off = Math.hypot(at[0] - B.x, at[1] - B.z) < 2.4 ? [B.x - at[0], B.z - at[1]] : [0, 0]; const q = v => Math.round(v * 4) / 4, z = q(clamp(at[1] + B.off[1], -g.L / 2, g.L / 2)), x1 = q(clamp(at[0] + B.off[0], -g.B / 2, g.B / 2)), x = BUILD(B.id).rail ? railAt(g, x1, z) : x1; if (x !== B.x || z !== B.z) { B.x = x; B.z = z; buildTick(); }
}
function endBuild(yes) {
  const B = D.build; if (!B) return; if (yes) { buildTick(); if (!B.ok) return; const o = B.from || { id: B.id, lv: B.lv }; if (!B.from && take(B.id, 1)) { D.build = null; return; } Object.assign(o, { x: B.x, z: B.z, f: B.f, lv: B.lv }); if (BUILD(B.id).rail) o.rail = 1; placed().push(o); sfx('thud'); setTimeout(() => sfx('thud'), 180); toast(B.from ? 'MOVED' : `${BUILD(B.id).name.toUpperCase()} PLACED`, 'good', 1.8); }
  else if (B.from) placed().push(B.from); D.build = null; syncBuilt(); tally(); crewSync(); keep(); if (yes && !B.from && maxOf(B.id) > builds(B.id) && have(B.id) && B.id !== 'barrel') startBuild(B.id);
}
const moveRow = o => { const r = el('div', 'acts2'); r.append(btn('MOVE IT', () => startBuild(o.b.id, o.b), 'brass'), btn('PICK IT UP', () => { if ((o.b.inv || []).some(Boolean)) return toast('EMPTY THE BARREL FIRST', 'warn', 2); const to = [bag(), ...casks().filter(c => c !== o.b.inv)]; if (!to.some(i => roomIn(i, o.b.id))) return toast('YOUR BAG AND BARRELS ARE FULL', 'warn', 2); if (o.b.id === 'coffer' && save.gold > holdCap() - cofferCap()) return toast('YOUR GOLD NEEDS THIS CHEST. BANK SOME AT GULL COVE FIRST', 'warn', 3); placed().splice(placed().indexOf(o.b), 1); give(o.b.id, 1, to); if (o.b.id === 'furnace') emptyFurnace(); syncBuilt(); tally(); crewSync(); sfx('thud'); keep(); closeDrawer(); }, 'brass')); return r; };
function useBuilt(o) {
  const id = o.b.id; if (id === 'barrel') return cask(o); if (id === 'bench') return bench(o); if (id === 'furnace') return furnace(o); if (id === 'stove') return stove(o);
  if (id === 'coffer') return pause('GOLD CHEST', [el('p', 'big', `${num(cofferGold(o.b))} of ${gp(cofferCap())}`), el('p', '', cofferGold(o.b) ? 'It holds what your own chest has no room for.' : 'Empty for now. It fills by itself once the chest in your cabin is full.'), el('p', '', `${gp(save.gold)} aboard. She can carry ${gp(holdCap())} in all.`), moveRow(o)]);
  const b = BUILD(id), wet = el('p', 'big', `Water ${Math.round(save.wet ?? 100)}%`); pause(b.name.toUpperCase(), [el('p', '', b.good), ...(id === 'butt' ? [wet] : []), moveRow(o)]); if (id === 'butt') liveView = () => text(wet, `Water ${Math.round(save.wet ?? 100)}%`);
}
