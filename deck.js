/* Your own ship up close. The deck is drawn in three-quarter view from behind the stern, so rails, raised decks, masts and guns stand up off the planks.
   Docked at Gull Cove, a gangplank leads ashore to the wharf, the tavern, the shipwright and the treasure cave. You walk by tapping where to go, or by dragging.
   Deck units: metres, x to starboard, z towards the bow, h up from the main deck. On screen: x right, and up the screen for both z and h. */
const DP = .82, DS = Math.sin(DP), DC = Math.cos(DP), PPM = 10, CELL = 4;

/* ---------- the shape of each ship's deck ---------- */
// every ship's own deck: sloop golden pine, schooner pale pine, brigantine weathered grey, barque honey, frigate dark teak, galleon red cedar, man-o'-war holystoned white oak (main deck, quarterdeck, forecastle)
const DECKS = [['#c89c64', '#d6ac72', '#cfa36a'], ['#d4b282', '#e0c092', '#d9b888'], ['#a89478', '#b8a588', '#b09c80'], ['#c8955a', '#d6a468', '#cf9c60'], ['#9a6c48', '#aa7c56', '#a2744e'], ['#a8684a', '#b87a58', '#b07050'], ['#b8955e', '#c4a26a', '#be9c64']];
function shipGeo(d, bk = 1.18) { // a little slimmer than her beam on paper, so she reads as a ship and not a raft
  const t = Math.max(0, d.base ? SHIPS.findIndex(q => q.id === d.base) : SHIPS.indexOf(d)), L = d.len, B = d.beam * bk, g = { d, t, L, B, up: d.up, dh: d.deck, bh: t < 2 ? .85 : 1.05 };
  g.qz = t ? -L / 2 + L * (t >= 4 ? .25 : .21) : -1e9; g.qh = t ? (t >= 4 ? 1.45 : 1.15) : 0; // the raised quarterdeck at the stern
  g.fz = t >= 2 ? L / 2 - L * .15 : 1e9; g.fh = t >= 2 ? 1 : 0; // the forecastle at the bow
  g.hw = z => hullW(clamp(z / (L / 2), -1, 1), B); g.iw = z => Math.max(0, g.hw(z) - .34);
  g.lv = z => z < g.qz ? g.qh : z > g.fz ? g.fh : 0;
  g.masts = (d.masts === 1 ? [.06] : d.masts === 2 ? [.2, -.08] : [.26, .04, -.15]).map(f => f * L);
  g.mastH = Math.min(12, 7 + L * .07);
  if (!g.deckC) g.deckC = DECKS[Math.min(t, DECKS.length - 1)];
  return g;
}
// how high you stand at a spot on deck, or null where you can't stand
function deckH(g, x, z, gang) {
  if (z < -g.L / 2 + .8 || z > g.L / 2 - 1) return null;
  const ax = Math.abs(x), iw = g.iw(z) - .3, o = g.hole;
  if (o && ax < 1.05 && z > o.z0 - .3 && z <= o.z1) return ax < .6 && z > o.z0 ? stairH(o, z) : null; // the stairwell, with a rail round three sides
  if (gang && x > 0 && Math.abs(z) < .55 && x < g.hw(z) + .3) return 0; // the entry port
  const W = g.waist; if (W && ax < W.wx + .3 && z > W.z0 - .3 && z < W.z1 + .3) return null; // the open waist, with a coaming round it
  if (ax > iw) return null;
  if (g.t && z >= g.qz && z < g.qz + 1.4 && ax < 1) return g.qh * (1 - (z - g.qz) / 1.4);
  if (g.t >= 2 && z <= g.fz && z > g.fz - 1.3 && ax < .9) return g.fh * (1 - (g.fz - z) / 1.3);
  return g.lv(z);
}
// the stairwell: a real opening in the main deck, with stairs down to the lower deck (top at z1, foot at z0)
const lowerH = g => clamp(g.dh - .1, 2.2, 2.7);
const stairH = (o, z) => -o.LH * clamp((o.z1 - z) / (o.z1 - o.z0), 0, 1);
const onStairs = (o, x, z) => !!o && Math.abs(x) < .8 && z > o.z0 && z <= o.z1;
function deckItems(g, foe) {
  const { L, t, d } = g, R = rng(t * 13 + 5), it = [];
  g.masts.forEach((z, i) => it.push({ k: 'mast', i, x: 0, z, r: .55, block: 1 }));
  const z0 = Math.max(g.qz + 2.2, -L * .32), z1 = Math.min(g.fz - 1.9, L * .3), n = Math.max(1, Math.min(d.guns, Math.floor((z1 - z0) / 2.5) + 1));
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const z = n === 1 ? (z0 + z1) / 2 : z0 + (z1 - z0) * i / (n - 1); if (s > 0 && Math.abs(z) < 1.5) continue; it.push({ k: 'gun', side: s, x: s * (g.iw(z) - .72), z, r: .62, block: 1 }); }
  const wz = t ? Math.max(-L / 2 + 2.4, g.qz - 2.3) : -L / 2 + 2.8; it.push({ k: 'wheel', x: 0, z: wz, r: .5, block: 1 }); g.wz = wz;
  const free = (x, z, r) => { const h = deckH(g, x, z); return h != null && deckH(g, x - r - .3, z) === h && deckH(g, x + r + .3, z) === h && deckH(g, x, z - r - .3) === h && deckH(g, x, z + r + .3) === h && it.every(o => Math.hypot(o.x - x, o.z - z) > o.r + r + .6) && Math.abs(z - wz) > 1.6 && !(Math.abs(z) < 1.4 && x > 0); };
  const place = (k, r, zr, xr, extra = {}) => { for (let n = 0; n < 160; n++) { const z = lerp(zr[0], zr[1], R()), x = (R() < .5 ? -1 : 1) * lerp(xr[0], xr[1], R()) * g.iw(z); if (free(x, z, r) && deckH(g, x, z) === 0) { it.push({ k, x, z, r, block: 1, ...extra }); return 1; } } return 0; };
  const ms = [...g.masts].sort((a, b) => a - b); let hz = ms.length > 1 ? (ms[0] + ms[1]) / 2 : ms[0] - 3.4; if (!(deckH(g, 0, hz) === 0)) hz = ms[0] - 3; if (!foe) { const LH = lowerH(g), run = LH * 1.15; hz -= g.t ? 0 : .1; g.hole = { z0: hz - run / 2, z1: hz + run / 2, LH }; it.push({ k: 'hatch', x: 0, z: hz, r: 1.7 }); }
  place('chest', .6, [-L * .22, L * .18], [.62, .72]); // against the rails, not loose in the middle of the deck
  for (let i = 0; i < 2 + t; i++) place('barrel', .42, [-L * .3, L * .36], [.68, .82]);
  for (let i = 0; i < 1 + (t >> 1); i++) place('crate', .55, [-L * .3, L * .36], [.62, .74]);
  for (let i = 0; i < 2; i++) place('rope', .45, [-L * .3, L * .36], [.3, .7], { flat: 1, block: 0 });
  if (t >= 2) place('capstan', .55, [-L * .1, L * .1], [0, .05]);
  { const c = it.find(o => o.k === 'capstan'); if (c) for (const m of g.masts) if (Math.abs(c.z - m) < 2.5 && Math.abs(c.x) < 1.2) { const z = m + Math.sign(c.z - m || 1) * 2.5; if (deckH(g, c.x, z) === 0 && it.every(o => o === c || Math.hypot(o.x - c.x, o.z - z) > (o.r || .5) + .55 + .6)) c.z = z; } } // room to walk between the capstan and the mast
  // the ship's boats, stowed on skids amidships between the fore and main masts: one on a brigantine, two side by side on the great ships
  if (t >= 2) { const bl = t >= 5 ? 5.6 : t >= 3 ? 4.8 : 4, bw = t >= 5 ? 1.75 : 1.55, xs = t >= 5 ? [-1.25, 1.25] : [0], ms2 = [...g.masts].sort((a, b) => b - a), zc0 = ms2.length > 1 ? (ms2[0] + ms2[1]) / 2 : L * .2;
    let done = 0; for (const xo of t >= 5 ? [0] : [0, -1.3, 1.3]) for (const dz of done ? [] : [0, -1.5, 1.5, -3, 3, -4.5, 4.5, 6]) { const zc = zc0 + dz, ok = xs.every(x0 => { const x = x0 + xo; return [-bl / 2, 0, bl / 2].every(u => { const z = zc + u; return deckH(g, x, z) === 0 && deckH(g, x + bw, z) === 0 && deckH(g, x - bw, z) === 0 && it.every(o => Math.hypot(o.x - x, o.z - z) > (o.r || .5) + 1) && (!g.hole || z < g.hole.z0 - 1.2 || z > g.hole.z1 + 1.2) && Math.abs(z - wz) > 2; }); });
      if (!ok || done) continue; done = 1; for (const x0 of xs) { const x = x0 + xo; it.push({ k: 'boat', x, z: zc, r: .95, block: 1, bl, bw }); for (let u = -.42; u <= .43; u += .14) it.push({ k: 'boatb', x, z: zc + u * bl, r: bw / 2 + .12, block: 1, flat: 1 }); } } } // the boat sits on the roof of a low deckhouse, so the house's length is walled off
  // the great ships' open waist: the middle of the main deck between the fore and main masts left open, so you look straight down into the gun deck, with gangways along both sides
  g.waist = null; if (!foe && t >= 5) { const ms2 = [...g.masts].sort((a, b) => a - b), mz = ms2[ms2.length - 2], fz2 = ms2[ms2.length - 1], cap = it.filter(o => o.k === 'capstan' && o.z > mz && o.z < fz2).reduce((m, o) => Math.max(m, o.z + o.r + .9), -1e9);
    const z0 = Math.max(mz + 1.8, cap), z1 = Math.min(fz2 - 2, g.fz - 2); let wx = 3.2; for (let z = z0; z <= z1; z += .5) wx = Math.min(wx, g.iw(z) - 2.6);
    if (z1 - z0 > 4 && wx > 1.8 && (!g.hole || z0 > g.hole.z1 + 1.5) && it.every(o => ['boat', 'boatb', 'gun', 'chest', 'barrel', 'crate', 'rope'].includes(o.k) || o.z < z0 - 1 || o.z > z1 + 1 || Math.abs(o.x) > wx + 1)) g.waist = { z0, z1, wx, LH: lowerH(g) }; }
  if (foe) return it; const mine = (typeof save !== 'undefined' && save.put?.[d.id]) || []; // a boat never lands on anything you have already put on deck
  if (g.waist && mine.some(o => !o.lv && Math.abs(o.x) < g.waist.wx + 1.2 && o.z > g.waist.z0 - 1.2 && o.z < g.waist.z1 + 1.2)) g.waist = null; // nor is the waist opened under anything of yours
  if (mine.some(o => !o.lv && it.some(b => (b.k === 'boat' || b.k === 'boatb') && Math.hypot(b.x - o.x, b.z - o.z) < 2.2))) { for (let i = it.length; i--;) if (it[i].k === 'boat' || it[i].k === 'boatb') it.splice(i, 1); }
  bigPieces(g, it, mine.filter(o => !o.lv));
  return it.filter(o => !['chest', 'barrel', 'crate', 'rope'].includes(o.k)); // the only barrels aboard are ones you placed, so every one opens
}
// the big pieces that give each deck its shape: on the bigger ships a chart house across the quarterdeck behind the wheel, and on every ship a raised cargo hatch with the cargo lashed down on it under a tarpaulin.
// Each one is walled off on the walk grid by a row of hidden posts, and none goes where you have put something
function bigPieces(g, it, mine) {
  const { L, t } = g, iw = z => g.iw(z), wz = g.wz, ho = g.hole, span = h => { if (h <= .5) return [0]; const n = Math.ceil((h * 2 - .9) / .6) + 1, a = []; for (let i = 0; i < n; i++) a.push(-h + .45 + (h * 2 - .9) * i / (n - 1)); return a; }, posts = (o, ax, az) => { for (const x of span(ax)) for (const z of span(az)) it.push({ k: 'boatb', x: o.x + x, z: o.z + z, r: Math.min(.45, Math.max(ax, .3)), block: 1, flat: 1 }); };
  const clear = (x, z, ax, az, lv) => { for (const [a, b] of [[-ax, -az], [ax, -az], [-ax, az], [ax, az], [0, 0], [-ax, 0], [ax, 0], [0, -az], [0, az]]) if (deckH(g, x + a, z + b) !== lv) return false; const near = (o, m) => Math.max(Math.abs(o.x - x) - ax, 0) ** 2 + Math.max(Math.abs(o.z - z) - az, 0) ** 2 < m * m;
    if (it.some(o => !['rope', 'chest', 'barrel', 'crate'].includes(o.k) && near(o, (o.r || .5) + (o.k === 'gun' ? .5 : o.k === 'wheel' ? 1.4 : o.k === 'mast' ? .6 : .85)))) return false; if (mine.some(o => near(o, BUILD(o.id).r + 1.1))) return false;
    const mid = Math.abs(x) - ax < 2; if (mid && ho && z + az > ho.z0 - 1.4 && z - az < ho.z1 + 1.4) return false; if (mid && (g.t && Math.abs(z - g.qz) < az + 2.8 || t >= 2 && Math.abs(z - g.fz) < az + 2.8)) return false; if (!mid && (g.t && Math.abs(z - g.qz) < az + .8 || t >= 2 && Math.abs(z - g.fz) < az + .8)) return false; if (x + ax > 0 && Math.abs(z) < az + 2 && x + ax > iw(0) - 3.4) return false; return true; };
  // the chart house, aft of the wheel, with room left to stand at the wheel and to walk round it
  if (t >= 2) { const gap = 2.6, az = Math.min(t >= 4 ? 1.7 : t >= 3 ? 1.45 : 1.1, (wz - gap + L / 2 - 1.1) / 2), z = wz - gap - az, ax = Math.min(3.4, iw(z) * .6); if (az >= .75 && clear(0, z, ax, az, g.qh)) { const o = { k: 'struct', v: 'chart', x: 0, z, r: Math.min(ax, az), ax, az, block: 1 }; it.push(o); posts(o, ax, az); } }
  // the cargo hatch: in the widest free stretch of the main deck's middle; the capstan makes way and goes elsewhere if it must
  { const ax = [.9, 1, 1.15, 1.3, 1.4][Math.min(4, t)], cap = it.find(o => o.k === 'capstan'); let az = [1.1, 1.2, 1.4, 1.6, 1.8][Math.min(4, t)], best = null, bd = -1;
    for (const tryCap of cap ? [false, true] : [false]) { if (best != null) break; if (tryCap) it.splice(it.indexOf(cap), 1);
      for (let a = az; a >= .84 && best == null; a -= .15) for (let z = -L / 2 + 2; z < L / 2 - 2; z += .25) { if (!clear(0, z, ax, a, 0)) continue; const room = Math.min(...it.filter(o => o.block && !o.flat).map(o => Math.hypot(o.x, o.z - z))); if (room > bd) { bd = room; best = z; az = a; } }
      if (tryCap && best == null) it.push(cap); }
    if (best != null) { const o = { k: 'struct', v: 'cargo', x: 0, z: best, r: Math.min(ax, az), ax, az, block: 1 }; it.push(o); posts(o, ax, az);
      if (cap && !it.includes(cap)) for (let n = 0; n < 600 && !it.includes(cap); n++) { const z = (n % 200 / 200 - .5) * L * .7, x = [0, -1.6, 1.6][n / 200 | 0]; if (clear(x, z, .75, .75, 0)) { cap.x = x; cap.z = z; it.push(cap); } } } }
  // racks of spare spars and shot along the sides of the waist, a pair at a time, matched, inboard of the guns with a walkway between them and the middle
  if (t >= 2) { let n = 0; const want = t >= 4 ? 3 : t >= 3 ? 2 : 1, az = t >= 3 ? 1.6 : 1.3, ax = .5;
    for (let z = -L / 2 + 3; z < L / 2 - 3 && n < want; z += .5) { const w0 = Math.min(iw(z - az), iw(z), iw(z + az)), x = w0 - 3.1; if (x - ax < (t >= 3 ? 1.8 : 1.25)) continue; if (![-1, 1].every(s2 => clear(s2 * x, z, ax, az, 0))) continue;
      for (const s2 of [-1, 1]) { const o = { k: 'struct', v: 'rack', x: s2 * x, z, r: ax, ax, az, side: s2, block: 1 }; it.push(o); posts(o, ax, az); } n++; z += az * 2 + 2.5; } }
}

// the ship's stores and gear, set along the bulwarks between the guns, at the foot of the masts and on the raised decks, so no stretch of her is bare.
// Each ship has her own mix, laid out by her own seed; nothing goes where you have put something, in a gunner's way, or across the paths to the wheel, the stairs and the gangway
const PROPS = [['kegs', 'crates', 'chest', 'butt', 'crates', 'kegs'], ['coop', 'chest', 'kegs'], ['shot', 'buckets', 'crates'], ['shot', 'tubs'], ['lantern', 'shot', 'buckets'], ['kegs', 'shot', 'chest'], ['lantern', 'drum', 'shot']];
function deckProps(g, items, d) {
  const { L, t } = g, mine = ((typeof save !== 'undefined' && save.put?.[d.id]) || []).filter(o => !o.lv), want = 4 + t * 3, out = [], W = g.waist, ho = g.hole;
  const free = (x, z, r) => { const h = deckH(g, x, z); if (h == null || [[r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => deckH(g, x + a, z + b) !== h)) return false; if (Math.abs(z - (g.wz ?? -1e9)) < 2 || (ho && Math.abs(x) < 2.2 && z > ho.z0 - 1.8 && z < ho.z1 + 1.8) || (W && Math.abs(x) < W.wx + 1 + r && z > W.z0 - 1 && z < W.z1 + 1) || (x > 0 && Math.abs(z) < 2) || behindWall(g, x, z)) return false;
    if (g.t && Math.abs(z - g.qz) < 2 && Math.abs(x) < 2) return false; if (g.t >= 2 && Math.abs(z - g.fz) < 2 && Math.abs(x) < 2) return false; // the stairs up to the raised decks stay clear
    return [...items, ...out].every(o => Math.hypot(o.x - x, o.z - z) > (o.k === 'gun' ? (t < 2 ? .95 : 1.35) : o.k === 'mast' ? 1.1 : o.r || .5) + r + (t < 2 ? .25 : .45)) && mine.every(o => Math.hypot(o.x - x, o.z - z) > r + 2.1); }; // and room left round anything of yours to walk up to it
  // stores set out with a reason, the same on both sides: shot racks between the guns, fire buckets and kegs in racks along the rails in the waist, benches and sea chests aft, the hen coop and tubs forward, cargo lashed by the hatch and at the masts' feet
  const has = PROPS.slice(0, t + 1).flat(), ok = v => has.includes(v) || ['stack', 'kegrack', 'bench'].includes(v) && t >= 1, run = (list, n) => { const l = list.filter(ok); return l.length ? l[n % l.length] : null; };
  const zone = z => g.t && z < g.qz ? 'aft' : z > Math.min(g.fz ?? 1e9, L * .3) - .5 ? 'fore' : 'waist', KIND = { rowaft: ['chest', 'kegs'], rowwaist: ['shot', 'stack', 'kegrack', 'shot'], rowfore: ['coop', 'tubs', 'buckets'], aft: ['bench', 'chest', 'bench', 'kegrack'], waist: ['kegrack', 'buckets', 'kegrack', 'butt'], fore: ['coop', 'tubs', 'kegs', 'lantern'], gun: ['shot', 'buckets'], mast: ['stack', 'kegs'], hatch: ['stack', 'crates'] }, n = {};
  const spots = [];
  { const gz = items.filter(o => o.k === 'gun' && o.side < 0).map(o => o.z).sort((a, b) => a - b); for (let i = 0; i + 1 < gz.length; i++) if (gz[i + 1] - gz[i] > 2.6) spots.push([(gz[i] + gz[i + 1]) / 2, 'gun', 5]); }
  if (ho && t >= 2) spots.push([(ho.z0 + ho.z1) / 2, 'hatch', 4]);
  for (const m of g.masts) spots.push([m - (t < 2 ? 1.3 : 1.7), 'mast', 3], [m + (t < 2 ? 1.2 : 1.7), 'mast', 3]);
  for (let z = -L / 2 + 2; z < L / 2 - 2.2; z += 1.6) spots.push([z, 'rail', 1]);
  spots.sort((a, b) => b[2] - a[2] || a[0] - b[0]);
  for (const [z, k] of spots) { if (out.length >= want) break; const zk = k === 'rail' ? zone(z) : k === 'row' ? 'row' + zone(z) : k, v = run(KIND[zk], n[zk] || 0); if (!v) continue; const r = v === 'lantern' ? .3 : .5;
    const xOf = s => k === 'mast' ? s * Math.min(1.9, Math.max(1.35, g.iw(z) * .45)) : k === 'hatch' ? s * Math.min(2.75, g.iw(z) - .8) : k === 'row' ? s * Math.max(g.iw(z) * .48, g.iw(z) - 3) : s * (g.iw(z) - (v === 'bench' ? .5 : .62));
    if (![-1, 1].every(s => free(xOf(s), z, r))) continue; n[zk] = (n[zk] || 0) + 1; // both sides, or neither
    for (const s of [-1, 1]) out.push({ k: 'prop', v, side: s, x: xOf(s), z, r, block: 1 }); }
  items.push(...out); return out;
}
/* ---------- painting the ship ---------- */
const shade = (v, k) => 0xff000000 | Math.min(255, (v >> 16 & 255) * k) << 16 | Math.min(255, (v >> 8 & 255) * k) << 8 | Math.min(255, (v & 255) * k);
const hash = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return ((n ^ n >>> 15) >>> 0) / 4294967296; };
// the hull, bulwarks and planking between z = zA and zB
function drawHull(p, g, zA, zB) {
  const { L, d, dh, bh } = g, Z = [], N = Math.max(20, Math.round(L * .9)), iron = g.up?.plates, rail = '#6a4430', inner = '#a8784c', deckC = g.deckC || ['#c89c64', '#d6ac72', '#cfa36a'];
  for (let i = 0; i <= N; i++) Z.push(-L / 2 + L * i / N); for (const q of [g.qz, g.fz, -.6, .6, ...(g.hole ? [g.hole.z0, g.hole.z1] : [])]) if (q > -L / 2 && q < L / 2) Z.push(q - .002, q + .002);
  if (g.waist) Z.push(g.waist.z0 - .002, g.waist.z0 + .002, g.waist.z1 - .002, g.waist.z1 + .002);
  const zs = [...new Set(Z.concat([zA, zB]).filter(z => z >= zA - 1e-6 && z <= zB + 1e-6).map(z => Math.round(z * 1e4) / 1e4))].sort((a, b) => a - b);
  for (let i = 0; i < zs.length - 1; i++) {
    const a = zs[i], b = zs[i + 1]; if (b - a < 1e-4) continue; const m = (a + b) / 2, la = g.lv(m), wa = g.hw(a), wb = g.hw(b), ia = Math.max(0, wa - .34), ib = Math.max(0, wb - .34), ta = wa * .965, tb = wb * .965;
    const lk = la === 0 ? 0 : la === g.qh ? 1 : 2;
    for (const s of [-1, 1]) { const q = s < 0 ? 0 : 1;
      if (g.fine) { const n = 5, f = u => 1 + .13 * (1 - u) ** 1.3 + (u > .55 && u < .8 ? .012 : 0), y = u => lerp(-dh, la - .5, u); // the sides swell out below the rail, plank by plank, with a painted stripe along the guns
        for (let k = 0; k < n; k++) { const u = k / n, v = (k + 1) / n; p.fix = (k === 3 ? 230 : 210) + q; p.quad(k === 3 ? d.band : k === 0 && g.up?.sheath ? '#9a7440' : iron && (k === 1 || k === 2) ? ironed(d) : d.hull, [s * wa * f(u), y(u), a], [s * wb * f(u), y(u), b], [s * wb * f(v), y(v), b], [s * wa * f(v), y(v), a], (s < 0 ? .5 : .24) + k * .07 - (k & 1) * .12); } }
      else { if (g.up?.sheath) { p.fix = 208 + q; p.quad('#a87e44', [s * wa * .85, -dh, a], [s * wb * .85, -dh, b], [s * wb * .93, -dh * .55, b], [s * wa * .93, -dh * .55, a], s < 0 ? .7 : .42); } p.fix = 210 + q; p.quad(iron ? ironed(d) : d.hull, [s * wa * .84, -dh, a], [s * wb * .84, -dh, b], [s * wb, la - .5, b], [s * wa, la - .5, a], s < 0 ? .62 : .34); }
      p.fix = 212 + q; p.quad(d.band, [s * wa, la - .5, a], [s * wb, la - .5, b], [s * wb, la, b], [s * wa, la, a], s < 0 ? .74 : .42);
      if (s > 0 && Math.abs(m) < .6) continue; // the entry port: a gap in the starboard rail
      p.fix = 214 + q + lk * 6; p.quad(d.hull, [s * wa, la, a], [s * wb, la, b], [s * tb, la + bh, b], [s * ta, la + bh, a], s < 0 ? .68 : .38);
      p.fix = 216 + q + lk * 6; p.quad(rail, [s * ta, la + bh, a], [s * tb, la + bh, b], [s * (tb - .3), la + bh, b], [s * (ta - .3), la + bh, a], .9);
      p.fix = 218 + q + lk * 6; p.quad(inner, [s * (ta - .3), la + bh, a], [s * (tb - .3), la + bh, b], [s * ib, la, b], [s * ia, la, a], s < 0 ? .4 : .76);
    }
    p.fix = 240 + lk; p.tv = lk + 1; const o = g.hole;
    const Wt = g.waist; if (Wt && m > Wt.z0 && m < Wt.z1) { for (const s of [-1, 1]) p.quad(deckC[lk], [s * Wt.wx, la, a], [s * ia, la, a], [s * ib, la, b], [s * Wt.wx, la, b], .66); p.tv = 0; waistFloor(p, g, a, b); p.tv = lk + 1; }
    else if (o && m > o.z0 && m < o.z1) for (const s of [-1, 1]) p.quad(deckC[lk], [s * .78, la, a], [s * ia, la, a], [s * ib, la, b], [s * .78, la, b], .66); else p.quad(deckC[lk], [-ia, la, a], [ia, la, a], [ib, la, b], [-ib, la, b], la ? .74 : .66); p.tv = 0; p.fix = 0;
  }
  if (zA <= -L / 2 + 1e-6) { // the stern, with windows on the bigger ships and a lantern
    if (g.fine) sternPix(p, g, rail); else {
    const z = -L / 2, w = g.hw(z), lz = g.lv(z + .01), top = lz + bh + (g.t >= 3 ? .5 : .2);
    p.quad(iron ? ironed(d) : d.hull, [-w * .84, -dh, z], [w * .84, -dh, z], [w, lz - .5, z], [-w, lz - .5, z], .52); p.quad(d.band, [-w, lz - .5, z], [w, lz - .5, z], [w, lz, z], [-w, lz, z], .6);
    p.quad(d.hull, [-w, lz, z], [w, lz, z], [w * .965, top, z], [-w * .965, top, z], .58); p.quad(rail, [-w * .965, top, z], [w * .965, top, z], [w * .965 - .1, top, z + .3], [-w * .965 + .1, top, z + .3], .9);
    if (g.t >= 2) { const n = g.t >= 4 ? 5 : 3; for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * w * 1.4 / n; box(p, '#3a2a22', x, lz - 1.9, z - .04, .62, .9, .06, 1); box(p, '#ffd27a', x, lz - 1.82, z - .09, .42, .7, .04, 1); } }
    p.bone('#4a3024', [0, top, z + .15], [0, top + 1, z - .25], .06); p.ball('#ffc23a', 0, top + 1, z - .32, .2); p.ball('#ffe8a8', 0, top + .98, z - .38, .1, .1, 1);
  } }
  if (g.fine) { trimPix(p, g, zA, zB); if (g.up) dressTrim(p, g, zA, zB); }
  if (zB >= L / 2 - 1e-6) { const lz = g.lv(L / 2 - .1); if (g.fine) { for (const s of [-1, 1]) p.bone('#3a2a22', [s * .9, lz + bh, L / 2 - 2.6], [0, lz + 2, L / 2 + L * .15], .04); for (const f of [.05, .1]) p.bone('#d8c090', [0, lz + .5 + f * 9, L / 2 + L * f], [0, lz + .56 + f * 9, L / 2 + L * f + .3], .26); } p.bone('#6a4430', [0, lz + .5, L / 2 - 1.5], [0, lz + 2.3, L / 2 + L * .2], .22, .12); p.ball('#ffc23a', 0, lz - .2, L / 2 + .15, .32); }
}
// the carved stern: rows of lit windows in gold frames, a name board, the rudder and lanterns
function sternPix(p, g, rail) {
  const { L, d, dh, bh, t } = g, z = -L / 2, w = g.hw(z), lz = g.lv(z + .01), top = lz + bh + (t >= 3 ? .55 : .25), gold = '#e0a83a', F = (x, y, wd, h, col, l, k = 1) => { p.part(); p.quad(col, [x - wd / 2, y, z - .05 * k], [x + wd / 2, y, z - .05 * k], [x + wd / 2, y + h, z - .05 * k], [x - wd / 2, y + h, z - .05 * k], l); }, wat = y => w * (1 + .13 * clamp((lz - .5 - y) / (lz - .5 + dh), 0, 1) ** 1.3);
  const n = Math.max(5, Math.round((lz - .5 + dh) / .5)); for (let k = 0; k < n; k++) { const y0 = lerp(-dh, lz - .5, k / n), y1 = lerp(-dh, lz - .5, (k + 1) / n), a = wat(y0) * (k ? 1 : .8), b = wat(y1); p.fix = 206; p.quad(g.up?.plates && k > 0 && k < n * .6 ? ironed(d) : d.hull, [-a, y0, z], [a, y0, z], [b, y1, z], [-b, y1, z], .42 + (k & 1) * .13); }
  p.fix = 207; p.quad(d.band, [-w * 1.01, lz - .5, z], [w * 1.01, lz - .5, z], [w * 1.01, lz - .12, z], [-w * 1.01, lz - .12, z], .62); p.fix = 206; p.quad(d.hull, [-w, lz - .12, z], [w, lz - .12, z], [w * .97, top, z], [-w * .97, top, z], .58); p.fix = 0;
  box(p, '#4a3024', 0, -dh, z - .2, .3, dh + lz - .9, .3, 1); if (g.up?.rudder) { box(p, '#5a4030', 0, -dh, z - .24, .62, dh + lz - .9, .3, 1); for (const u of [.12, .42, .72, .94]) { const y = -dh + (dh + lz - .9) * u; box(p, '#828b9c', 0, y - .08, z - .28, .74, .16, .34, 1); for (const s of [-1, 1]) p.ball('#b4bcc8', s * .27, y, z - .48, .06, .06, 1); } } // the rudder, bound in iron once you make the bands
  const rows = t >= 4 ? 2 : 1, cnt = t >= 5 ? 6 : t >= 2 ? 4 : 2, sp = w * 1.66 / cnt; for (let r = 0; r < rows; r++) { const y = lz - 1.85 - r * 1.55; if (y < -dh + .4) continue; for (let k = 0; k < cnt; k++) { const x = (k - (cnt - 1) / 2) * sp; F(x, y, sp * .82, 1.12, '#2a1c18', .3); F(x, y + .1, sp * .62, .86, '#ffcf6a', 1, 2); F(x, y + .1, .1, .86, '#6a4430', .6, 3); F(x, y + .48, sp * .62, .1, '#6a4430', .6, 3); } F(0, y - .16, w * 1.8, .14, gold, .9, 3); F(0, y + 1.14, w * 1.84, .14, gold, .9, 3); }
  F(0, lz + .02, w * 1.5, .5, '#2a1c18', .3, 1); for (let x = -w * .62; x <= w * .62; x += .5) F(x, lz + .15, .26, .24, gold, .95, 2); // the name in gilded letters, too small to read
  for (const s of [-1, 1]) { p.bone(gold, [s * w * 1.0, lz - 1.9, z - .08], [s * w * .95, top + .1, z - .08], .13, .1); p.ball(gold, s * w * .95, top + .22, z, .2); }
  for (let k = 0; k < 8; k++) { const x0 = (k / 4 - 1) * w * .95, x1 = ((k + 1) / 4 - 1) * w * .95, y = x => top + (1 - (x / w) ** 2) * (t ? .5 : .25); p.fix = 208; p.quad(d.hull, [x0, top - .1, z], [x1, top - .1, z], [x1, y(x1), z], [x0, y(x0), z], .6); p.fix = 0; p.bone(gold, [x0, y(x0), z], [x1, y(x1), z], .1); }
  const lam = t >= 4 ? [-.6, 0, .6] : t >= 2 ? [-.5, .5] : [0]; for (const f of lam) { const x = f * w, y = top + (1 - f * f) * .4; p.bone('#3a2a22', [x, y, z], [x, y + .5, z - .2], .06); box(p, '#c8862a', x, y + .5, z - .25, .42, .1, .42, 1); p.ball('#ffd86a', x, y + .86, z - .25, .24, .3, 1); p.bone('#c8862a', [x, y + 1.1, z - .25], [x, y + 1.35, z - .25], .16, .04); }
}
// timber heads, belaying pins and coiled lines along the rails, and gunports with their lids up
function trimPix(p, g, zA, zB) {
  const { L, d, bh } = g; let i = 0; for (let z = -L / 2 + 1; z < L / 2 - 1.6; z += 1.1, i++) { if (z < zA || z > zB || g.hw(z) < 1) continue; const h = g.lv(z), w = g.hw(z) * .965; for (const s of [-1, 1]) { if (s > 0 && Math.abs(z) < 1) continue; box(p, '#7e5636', s * (w - .36), h, z, .16, bh, .2, 1); if (i % 3 === 1) p.ball('#d8c090', s * (w - .46), h + bh * .62, z, .17, .26, .72); else p.bone('#e0b070', [s * (w - .16), h + bh, z + .5], [s * (w - .16), h + bh + .26, z + .5], .05); } }
  for (const z of g.ports || []) if (z >= zA && z <= zB) for (const s of [-1, 1]) { const w = g.hw(z); box(p, '#1e1620', s * w * 1.05, -1.15, z, .3, .6, .7, 1); const U = g.up || 0, l = U.long ? 1.5 : U.carron ? .8 : 1, r = U.carron ? .32 : .2, c = U.long ? ['#5e6070', '#b98f4a'] : U.carron ? ['#3a3e4e', '#7f8a9c'] : ['#5e6070', '#7e8296']; for (const y of U.double ? [-.42, -1.02] : [-.7]) { p.bone(c[0], [s * w, y, z], [s * (w + l), y + .02, z], r, r * .76); p.bone(c[1], [s * (w + l - .1), y + .02, z], [s * (w + l + .02), y + .02, z], r * .95); p.ball('#14101a', s * (w + l + .08), y + .02, z, r * .4, r * .4, .1); } }
}
// the gun deck seen down through the open waist: dark planks in the shade of the deck above, lit where the sun reaches past the port edge
function waistFloor(p, g, a, b) {
  const { wx, LH } = g.waist, y = -LH, n = Math.ceil(wx * 2 / .3);
  for (let i = 0; i < n; i++) { const x0 = -wx + i * wx * 2 / n, x1 = x0 + wx * 2 / n, u = (x0 + wx) / (wx * 2), lit = u > .38 ? 1 : .55 + u * 1.1, c = i % 3 === 0 ? '#5e4430' : i % 3 === 1 ? '#664a34' : '#614632';
    p.quad(c, [x0, y, a], [x1, y, a], [x1, y, b], [x0, y, b], .16 + .3 * lit); }
}
function drawWaist(p, g) { // the far wall of the opening, the coaming round it, the skids the boats sit on and the life of the gun deck below
  const W = g.waist; if (!W) return; const { z0, z1, wx, LH } = W, y = -LH, wood = '#6a4428';
  p.quad('#7a5638', [-wx, 0, z1], [wx, 0, z1], [wx, y, z1], [-wx, y, z1], .42); for (let k = 1; k < 5; k++) p.quad('#5a3e28', [-wx, y * k / 5 + .03, z1 - .01], [wx, y * k / 5 + .03, z1 - .01], [wx, y * k / 5 - .03, z1 - .01], [-wx, y * k / 5 - .03, z1 - .01], .4);
  for (const s of [-1, 1]) p.slab('#8a5a34', s * (wx + .08), 0, (z0 + z1) / 2, .2, .32, z1 - z0 + .4); for (const z of [z0 - .1, z1 + .1]) p.slab('#8a5a34', 0, 0, z, wx * 2 + .36, .32, .2);
  for (let z = z0 + .6; z < z1 - .3; z += 1.6) for (const s of [-1, 1]) { p.bone('#5a3a26', [s * (wx + .08), .3, z], [s * (wx + .08), 1.05, z], .045); } for (const s of [-1, 1]) for (const h of [.65, 1.02]) p.bone('#c8b088', [s * (wx + .08), h, z0 + .6], [s * (wx + .08), h, z0 + .6 + Math.floor((z1 - z0 - .9) / 1.6) * 1.6], .028);
  for (const z of [z0 + (z1 - z0) * .28, z0 + (z1 - z0) * .72]) { p.slab(wood, 0, -.12, z, wx * 2 + .6, .3, .34); p.slab('#4a3020', 0, -.12, z + .2, wx * 2 + .6, .3, .04); }
  // below: mess tables slung between the guns, a few men at them, kegs and shot, and the pillars
  const R = rng(g.t * 31 + 7); for (let z = z0 + 1.6; z < z1 - .6; z += 2.4) for (const s of [-1, 1]) { const x = s * (wx - 1.1); p.slab('#8a6040', x, y + .7, z, 1.6, .08, .7); for (const q of [-.6, .6]) p.bone('#4a3020', [x + q, y, z], [x + q, y + .7, z], .05); p.slab('#6a4428', x, y + .42, z - .62, 1.5, .06, .24); p.slab('#6a4428', x, y + .42, z + .62, 1.5, .06, .24);
    if (R() < .6) { const sx = x + (R() - .5) * .8; p.ball(['#a83a2c', '#3a6a9a', '#d8c8a0', '#4a7a4a'][R() * 4 | 0], sx, y + .9, z - .7, .26, .32, .5); p.ball('#e0b090', sx, y + 1.32, z - .7, .17, .17, .7); }
    if (R() < .5) { p.ball('#d8d0b8', x + .3, y + .8, z, .1, .06, .8); p.ball('#d8d0b8', x - .4, y + .8, z + .1, .1, .06, .8); } }
  for (let i = 0; i < 4; i++) { const z = lerp(z0 + .8, z1 - .8, R()), x = (R() - .5) * wx * .8; p.bone('#7a5a3a', [x, y, z], [x, y + .9, z], .34, .3); p.ball('#8a6a48', x, y + .92, z, .3, .3 * DS, .7); }
  for (let i = 0; i < 3; i++) { const z = lerp(z0 + 1, z1 - 1, R()), x = (R() < .5 ? -1 : 1) * (wx - .25); for (let k = 0; k < 6; k++) p.ball('#3a3a46', x + (k % 3) * .2 - .2, y + .12 + (k > 2) * .16, z + (k > 2) * .05, .1); }
}
function drawStairs(p, g) {
  if (g.t) { const { qz, qh } = g; p.tv = 4; for (let k = 0; k < 4; k++) box(p, '#c39a66', 0, 0, qz + (k + .5) * .35, 1.9, qh * (4 - k) / 5, .35, 1); p.tv = 0; for (const s of [-1, 1]) p.bone('#6a4430', [s, qh + .85, qz - .05], [s, .8, qz + 1.4], .07); }
  if (g.t >= 2) { const { fz, fh } = g, w = g.iw(fz); p.quad('#a8784c', [-w, 0, fz], [w, 0, fz], [w, fh, fz], [-w, fh, fz], .5); box(p, '#4a3024', -w * .55, 0, fz - .02, .9, .85 * fh, .04, 1);
    p.tv = 4; for (let k = 0; k < 4; k++) box(p, '#c39a66', 0, 0, fz - 1.3 + (k + .5) * .325, 1.7, fh * (k + 1) / 5, .325, 1); p.tv = 0;
    for (let x = -w + .15; x < w; x += .45) if (Math.abs(x) > .95) p.bone('#e4d4b0', [x, fh, fz + .06], [x, fh + .75, fz + .06], .05); for (const s of [-1, 1]) p.bone('#6a4430', [s * .95, fh + .8, fz + .06], [s * (w - .1), fh + .8, fz + .06], .07); }
}
function drawQrail(p, g) { // the white balusters along the front of the quarterdeck
  const { qz, qh } = g, w = g.iw(qz); for (let x = -w + .12; x < w; x += .42) if (Math.abs(x) > 1.05) p.bone('#e4d4b0', [x, qh, qz - .06], [x, qh + .8, qz - .06], .055);
  for (const s of [-1, 1]) p.bone('#6a4430', [s * 1.05, qh + .85, qz - .06], [s * (w - .05), qh + .85, qz - .06], .08);
}
// planks, seams and the shadows that the rails, masts and guns throw on the deck
// the working gear of a real deck, laid on the planks so nothing new stands in anyone's way: gratings over the hold, pin rails and coiled falls at every mast,
// ringbolts beside the guns, a skylight over the great cabin and the ship's bell at the forecastle. The bigger the ship, the more of it, each laid out by her own seed
function deckDress(p, g, items, zA, zB) {
  const { L, t } = g, R = rng(t * 97 + 11), on = z => z > zA + .3 && z < zB - .3, ho = g.hole, wood = '#6a4428', dark = '#2a1a12';
  const busy = (x, z, r) => items.some(o => Math.hypot(o.x - x, o.z - z) < (o.r || .5) + r) || (ho && Math.abs(x) < 1.8 && z > ho.z0 - 1.4 && z < ho.z1 + 1.4) || Math.abs(z - (g.wz ?? -1e9)) < 1.5 || (g.waist && Math.abs(x) < g.waist.wx + 1.2 + r && z > g.waist.z0 - 1.2 - r && z < g.waist.z1 + 1.2 + r);
  p.tv = 0; p.fix = 0;
  const grating = (z, w, l, y) => { p.slab(wood, 0, y, z - l / 2 + .07, w, .16, .14); p.slab(wood, 0, y, z + l / 2 - .07, w, .16, .14); p.slab(wood, -w / 2 + .07, y, z, .14, .16, l); p.slab(wood, w / 2 - .07, y, z, .14, .16, l);
    p.quad(dark, [-w / 2 + .14, y + .1, z - l / 2 + .14], [w / 2 - .14, y + .1, z - l / 2 + .14], [w / 2 - .14, y + .1, z + l / 2 - .14], [-w / 2 + .14, y + .1, z + l / 2 - .14], .5);
    for (let u = -w / 2 + .3; u < w / 2 - .2; u += .26) p.slab('#9a6c44', u, y + .1, z, .07, .05, l - .28); for (let v = -l / 2 + .3; v < l / 2 - .2; v += .26) p.slab('#8a5e3a', 0, y + .1, z + v, w - .28, .04, .06); };
  // gratings down the middle, between the masts
  if (t >= 1) { const n = t >= 5 ? 3 : t >= 3 ? 2 : 1, gw = t >= 4 ? 1.9 : 1.4, gl = t >= 4 ? 1.5 : 1.15; let made = 0; for (let k = 0; k < 60 && made < n; k++) { const z = lerp(-L * .2, L * .3, R()); if (!on(z) || g.lv(z) !== 0 || deckH(g, 0, z) !== 0 || busy(0, z, gl) || items.some(o => o.k === 'grate' && Math.abs(o.z - z) < gl + .6)) continue; grating(z, gw, gl, 0); items.push({ k: 'grate', x: 0, z, r: 0 }); (g.grates ||= []).some(q => q.z === z) || g.grates.push({ z, gw, gl }); made++; } items.splice(0, items.length, ...items.filter(o => o.k !== 'grate')); }
  // pin rails along the bulwarks at each mast, with belaying pins, and the falls coiled down on deck beside them
  for (const m of g.masts) for (const s of [-1, 1]) { const z = m, y = g.lv(z); if (!on(z) || deckH(g, s * (g.iw(z) - .6), z) == null) continue; const x = s * (g.iw(z) - .02), n = Math.round(2 + t * .5);
    p.slab('#7a4e30', x, y + .5, z, .14, .07, 2.2); for (let i = 0; i < n; i++) { const zz = z - .9 + 1.8 * (i + .5) / n; p.bone('#d8b078', [x, y + .45, zz], [x, y + .66, zz], .035); }
    for (const dz of [-1.5, 1.5]) { const cz = z + dz, cx = s * (g.iw(cz) - .48); if (!on(cz) || deckH(g, cx, cz) == null || busy(cx, cz, .35)) continue; p.ball('#5a4a32', cx + .05, y + .01, cz - .04, .36, .36 * DS, .4); p.ball('#c8b088', cx, y + .03, cz, .33, .33 * DS, .75); p.ball('#9a8460', cx, y + .05, cz, .2, .2 * DS, .55); p.ball('#6a5838', cx, y + .06, cz, .08, .08 * DS, .4); } }
  // a rammer and a sponge lying along the bulwark beside every gun
  for (const o of items) if (o.k === 'gun' && on(o.z)) { const x = o.x + o.side * .05, y = g.lv(o.z) + .06; if (deckH(g, x - o.side * .3, o.z + 1) == null) continue; p.bone('#9a6a40', [x - o.side * .25, y, o.z + .7], [x - o.side * .25, y, o.z + 1.9], .04); p.ball('#3a3a46', x - o.side * .25, y + .02, o.z + 1.95, .09, .07, .6); p.bone('#9a6a40', [x - o.side * .45, y, o.z - .7], [x - o.side * .45, y, o.z - 1.8], .04); p.ball('#d8c8a0', x - o.side * .45, y + .03, o.z - 1.85, .11, .08, .6); }
  { const free2 = (x, z, w, l) => [[-w, -l], [w, -l], [-w, l], [w, l], [0, 0]].every(([a, b]) => deckH(g, x + a / 2, z + b / 2) === g.lv(z)) && !busy(x, z, Math.max(w, l) / 2) && on(z - l / 2) && on(z + l / 2);
    // sailcloth spread out for mending, with the seams, a palm and needle and the sailmaker's bench beside it
    if (t >= 1) for (let k = 0; k < 40; k++) { const z = lerp(-L * .3, L * .32, R()), x = (R() - .5) * g.iw(z) * .9, w = 2 + t * .12, l = 1.6 + t * .1; if (!free2(x, z, w + .6, l + .6)) continue; const y = g.lv(z) + .02, c = g.d.sail || '#ece0c4'; p.quad(c, [x - w / 2, y, z - l / 2], [x + w / 2 - .2, y, z - l / 2 + .1], [x + w / 2, y, z + l / 2], [x - w / 2 + .15, y, z + l / 2 - .05], .9); for (let u = 1; u < 4; u++) p.bone('#b8a888', [x - w / 2 + u * w / 4, y + .01, z - l / 2 + .05], [x - w / 2 + u * w / 4 + .05, y + .01, z + l / 2 - .05], .015); p.bone('#8a6a40', [x + w / 2 - .4, y + .02, z - .2], [x + w / 2 - .2, y + .02, z - .1], .04); box(p, '#7a4e30', x - w / 2 - .45, y, z, .5, .4, 1.1, 1); items.push({ k: 'sail', x, z, r: Math.max(w, l) / 2 }); break; }
    // spare spars lashed along one side, out of everyone's way
    if (t >= 2) { const s = R() < .5 ? -1 : 1; for (let k = 0; k < 30; k++) { const z = lerp(-L * .25, L * .25, R()), x = s * (g.iw(z) - .45), l = 3.5 + t * .4; if (!free2(x, z, .5, l)) continue; const y = g.lv(z) + .08; for (const dx of [-.12, .1]) p.bone('#b08048', [x + dx, y + (dx > 0 ? .14 : 0), z - l / 2], [x + dx, y + (dx > 0 ? .14 : 0), z + l / 2], .09 - (dx > 0 ? .02 : 0)); for (const u of [-.35, 0, .35]) p.bone('#c8b088', [x - .25, y + .02, z + u * l], [x + .25, y + .2, z + u * l], .03); items.push({ k: 'sail', x, z, r: l / 2 }); break; } }
    // a hatch battened down under a tarpaulin
    if (t >= 3) for (let k = 0; k < 40; k++) { const z = lerp(-L * .3, L * .3, R()), x = (R() - .5) * 2, w = 1.7, l = 1.4; if (!free2(x, z, w + .4, l + .4)) continue; const y = g.lv(z); p.slab('#6a4428', x, y, z, w + .2, .22, l + .2); p.quad('#4a5a48', [x - w / 2, y + .26, z - l / 2], [x + w / 2, y + .26, z - l / 2], [x + w / 2, y + .26, z + l / 2], [x - w / 2, y + .26, z + l / 2], .7); for (const u of [-.3, .3]) p.slab('#3a2a1e', x, y + .26, z + u * l, w + .1, .04, .08); items.push({ k: 'sail', x, z, r: 1.1 }); break; }
    // the small ships carry their fishing net, piled with its cork floats
    if (t <= 1) for (let k = 0; k < 30; k++) { const z = lerp(-L * .3, L * .2, R()), x = (R() < .5 ? -1 : 1) * (g.iw(z) - .9); if (!free2(x, z, 1.2, 1.2)) continue; const y = g.lv(z); for (let i = 0; i < 9; i++) p.ball(i & 1 ? '#7a6a4a' : '#8a7a58', x + (R() - .5) * .9, y + .05, z + (R() - .5) * .9, .3, .12, .4); for (let i = 0; i < 5; i++) p.ball('#d8b070', x + (R() - .5) * 1, y + .14, z + (R() - .5) * 1, .07, .06, .8); items.push({ k: 'sail', x, z, r: .7 }); break; }
    items.splice(0, items.length, ...items.filter(o => o.k !== 'sail')); }
  // ringbolts for the gun tackles, either side of every gun
  for (const o of items) if (o.k === 'gun' && on(o.z)) for (const dz of [-.62, .62]) p.ball('#3a3a44', o.x + o.side * .12, g.lv(o.z) + .02, o.z + dz, .07, .05, .7);
  // scuppers: dark notches at the foot of the bulwark, all along
  for (let z = -L / 2 + 2; z < L / 2 - 2; z += 2.3) if (on(z)) for (const s of [-1, 1]) { if (s > 0 && Math.abs(z) < 1) continue; p.slab('#1e140e', s * (g.iw(z) + .02), g.lv(z) - .02, z, .1, .1, .32); }
  // a skylight over the great cabin, on the quarterdeck of the bigger ships
  if (t >= 3) { const z = g.qz - 4.4 - (t >= 5 ? .4 : 0), y = g.qh; if (on(z) && deckH(g, 0, z) === y && !busy(0, z, 1)) { const w = t >= 5 ? 1.5 : 1.2, l = 1.1; p.slab('#5a3a26', 0, y, z, w, .3, l); p.quad('#5a7890', [-w / 2 + .1, y + .42, z - l / 2 + .12], [0, y + .55, z - l / 2 + .12], [0, y + .55, z + l / 2 - .12], [-w / 2 + .1, y + .42, z + l / 2 - .12], .9); p.quad('#7a9ab0', [0, y + .55, z - l / 2 + .12], [w / 2 - .1, y + .42, z - l / 2 + .12], [w / 2 - .1, y + .42, z + l / 2 - .12], [0, y + .55, z + l / 2 - .12], .5); p.slab('#c8963a', 0, y + .53, z, .06, .04, l - .2); } }
  // the ship's bell, in a small belfry at the forecastle's front edge
  if (t >= 2) { const z = g.fz + .45, y = g.fh, x = -1.4; if (on(z) && deckH(g, x, z) === y) { p.bone('#6a4428', [x - .28, y, z], [x - .28, y + 1, z], .07); p.bone('#6a4428', [x + .28, y, z], [x + .28, y + 1, z], .07); p.slab('#6a4428', x, y + 1, z, .7, .1, .16); p.ball('#d8a838', x, y + .78, z, .17, .19, .9); g.bell = { x, z }; } }
}
// which pixels are deck planks, so rain lies on them and not on the hull, rails or cabin fronts
function deckMask(p) { const m = new Uint8Array(p.w * p.h); for (let k = 0; k < m.length; k++) { const t = p.tg[k]; if (t >= 1 && t <= 3 && p.c[k]) m[k] = 1; } return m; }
function texture(p, g, shadows) {
  const { w, h, c, tg, ox, oy } = p, lv = [0, 0, g.qh, g.fh];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x, t = tg[k]; if (!t || !c[k]) continue;
    if (t === 4) { c[k] = shade(c[k], (y & 1) ? .96 : 1); continue; }
    const hm = lv[t] || 0, xm = (x + .5 - ox) / PPM, zm = ((oy - y - .5) / PPM - hm * DC) / DS, pw = g.t >= 5 ? .4 : .3, sm = g.t >= 5 ? .8 : .56, pv = g.t >= 5 ? .36 : .24, j = Math.floor(xm / pw), off = hash(j + 99) * 5, fr = ((xm / pw) % 1 + 1) % 1;
    let f = 1 + (hash(j * 7 + 3) - .5) * pv + (hash(j * 13 + Math.floor((zm + off) / 5) * 7) - .5) * .1;
    if (Math.floor((xm - 1 / PPM) / pw) !== j) f *= sm; else if (Math.floor((xm - 2 / PPM) / pw) !== j) f *= 1.14; else if (Math.floor((zm + off) / 5) !== Math.floor((zm + off + 1 / (PPM * DS)) / 5)) f *= .74; else if (((zm + off) % 5 + 5) % 5 < .18 && fr > .3 && fr < .5) f *= .82;
    if (g.fine) { const e = (zm + off) % 5, en = e < 0 ? e + 5 : e; if ((en < .32 || en > 4.68) && (fr > .15 && fr < .4 || fr > .66 && fr < .9) && Math.abs(en < 1 ? en - .22 : en - 4.78) < .07) f *= .62; const gr = hash(j * 131 + Math.floor((zm + off) * 2.3)); if (gr > .8) f *= .92; else if (gr < .1) f *= 1.06; f *= .88 + .16 * Math.cos(clamp(xm / Math.max(1, g.iw(zm)), -1, 1) * 1.5); } // the deck is crowned: high and bright down the middle, falling away into shade at the sides
    const rw = .7 + g.t * .09; if (xm < -g.iw(zm) + rw) f *= .66 + .34 * clamp((xm + g.iw(zm)) / rw, 0, 1) ** .8; // the port rail's shadow, deeper under a big ship's high bulwarks
    else if (xm > g.iw(zm) - rw * .7) f *= .8 + .2 * clamp((g.iw(zm) - xm) / (rw * .7), 0, 1); // and the starboard waterway, in its own shade
    if (t === 1 && g.t && zm > g.qz && zm < g.qz + 2.7) { const u = clamp((zm - g.qz) / 2.7, 0, 1); f *= .58 + .42 * u * u; if (Math.abs(xm) > 1.1 && ((xm - (zm - g.qz) * .55) % .42 + .42) % .42 < .1 && zm < g.qz + 2.2) f *= .82; } // the quarterdeck stands high: its break and its balusters throw a long shadow forward
    if (t === 1 && g.t >= 2 && zm > g.fz - 1.1 && zm < g.fz) f *= .66 + .34 * clamp((g.fz - zm) / 1.1, 0, 1); // the forecastle stands above the deck, and throws its shadow back on it
    for (const s of shadows) { if (s.h !== hm) continue; const dx = s.x1 - s.x0, dz = s.z1 - s.z0, L2 = dx * dx + dz * dz || 1e-6, q = clamp(((xm - s.x0) * dx + (zm - s.z0) * dz) / L2, 0, 1), ex = xm - s.x0 - dx * q, ez = zm - s.z0 - dz * q; if (ex * ex + ez * ez < s.r * s.r) { f *= .72; break; } }
    if (t === 1 && g.t && zm > g.qz && zm < g.qz + .9 && Math.abs(xm) > 1.05) f *= .8;
    c[k] = shade(c[k], f); }
}
function shadowsOf(g, items) {
  const S = []; for (const o of items) { const h = g.lv(o.z); if (o.k === 'mast') S.push({ h, x0: o.x + .3, z0: o.z, x1: o.x + 5.5, z1: o.z + 3.6, r: .22 });
  } // everything else has a shadow of its own, drawn under it as the frame is drawn (shadowOf)
  return S;
}
// a thing's shadow: a dark patch where it stands, and a lighter one cast the way the masts' shadows fall, to starboard and forward, longer the taller it is
const SUN = [.85, .42], SHADOWS = new Map(); // metres of shadow across and forward for each metre of height
const FOOT = { kegs: [.55, .5, 1.35], crates: [.5, .45, 1.25], chest: [.58, .36, .7], butt: [.45, .45, 1.5], shot: [.62, .3, .7], coop: [.64, .4, .85], buckets: [.66, .2, 1], tubs: [.58, .36, .5], lantern: [.16, .16, 2], drum: [.38, .38, .8], stack: [.72, .52, 1.45], kegrack: [.45, .85, .8], bench: [.28, .95, .55] };
const BUILT_H = { barrel: .95, coffer: .75, bunk: 1.1, line: 1, butt: 1.2, rack: 1.4, locker: 1.3, furnace: 1.2, stove: 1.1, loom: 1.3, still: 1.3 };
function footOf(o) {
  if (o.flat || ['mast', 'hatch', 'rope', 'boatb', 'stairs', 'lamp', 'gold'].includes(o.k)) return null;
  if (o.k === 'prop') return FOOT[o.v] || [.5, .4, .9]; if (o.k === 'boat') return [o.bw / 2 + .3, o.bl / 2 + .3, 2.1]; if (o.k === 'struct') return [o.ax, o.az, o.v === 'chart' ? 2.1 : o.v === 'rack' ? 1.2 : 1.5];
  if (o.k === 'built') { const r = (typeof BUILD === 'function' && BUILD(o.b?.id)?.r) || o.r || .5; return [r * .8, r * .8, BUILT_H[o.b?.id] ?? .9]; }
  return { chest: [.58, .38, .75], barrel: [.34, .34, .95], crate: [.5, .5, .9], capstan: [.45, .45, 1], wheel: [.42, .3, 1.3], gun: [.62, .34, .55], part: [(o.r || .5) * .8, (o.r || .5) * .7, .8] }[o.k] || [(o.r || .5) * .8, (o.r || .5) * .8, .8];
}
function shadowOf(o, low) {
  const f = footOf(o); if (!f) return null; const [ax, az] = f, h = low ? 0 : f[2], key = ax + '/' + az + '/' + h; let s = SHADOWS.get(key); if (s) return s;
  const sx = h * SUN[0], sz = h * SUN[1], u0 = Math.floor(-ax * PPM) - 2, u1 = Math.ceil((ax + sx) * PPM) + 2, v0 = Math.floor(-(az + sz) * PPM * DS) - 2, v1 = Math.ceil(az * PPM * DS) + 2, w = u1 - u0, hh = v1 - v0;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = hh; const c = cv.getContext('2d'), im = c.createImageData(w, hh), d = im.data, R = Math.min(ax, az) * .55;
  const inside = (x, z, k) => { const qx = Math.abs(x) - (ax * k - R), qz = Math.abs(z) - (az * k - R); return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) < R; }; // a rounded box
  for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const x = (i + u0 + .5) / PPM, z = -(j + v0 + .5) / (PPM * DS); let a = 0;
    if (inside(x, z, 1.1)) a = low ? .34 : .5; else if (h) for (let t = .1; t <= 1; t += .1) if (inside(x - sx * t, z - sz * t, .95)) { a = t < .6 ? .44 : .32; break; }
    if (a) { const k = (j * w + i) * 4; d[k] = 14; d[k + 1] = 10; d[k + 2] = 28; d[k + 3] = a * 255; } }
  c.putImageData(im, 0, 0); s = { cv, ox: -u0, oy: -v0 }; SHADOWS.set(key, s); return s;
}
// one ship as two layers: the waist and bow, then the raised stern drawn over whoever stands in front of it
function deckPix(g, items) {
  g.fine = 1; g.ports = items.filter(o => o.k === 'gun' && o.side < 0).map(o => o.z);
  const { L, B } = g, W = Math.ceil(B * PPM * 1.14 + 60), oy = Math.ceil(10 + ((g.fh + 3.4) * DC + .72 * L * DS) * PPM), H = Math.ceil(oy + (g.dh * DC + L / 2 * DS) * PPM + 16), sh = shadowsOf(g, items);
  const base = new Pix(W, H, PPM, W / 2, oy, DP); drawHull(base, g, g.t ? g.qz : -L / 2, L / 2); drawStairs(base, g); drawWaist(base, g); texture(base, g, sh); const wmB = deckMask(base); deckDress(base, g, items, g.t ? g.qz : -L / 2, L / 2);
  const out = { base: base.done(), W, H, ox: W / 2, oy }; out.base.wm = wmB; if (g.t) { const aft = new Pix(W, H, PPM, W / 2, oy, DP); drawHull(aft, g, -L / 2, g.qz); drawQrail(aft, g); texture(aft, g, sh); const wmA = deckMask(aft); deckDress(aft, g, items, -L / 2, g.qz); out.aft = aft.done(); out.aft.wm = wmA; }
  return out;
}
/* ---------- the things on deck, each its own little sprite so you can walk behind them ---------- */
function itemPix(k, g, o, st = 0) {
  const P = (w, h, oy) => new Pix(w, h, PPM, w / 2, oy, DP);
  if (k === 'mast') { // st: 0 sails furled, 1 half sail, 2 full sail
    const { B } = g, Hm = g.mastH, U = g.up || {}, w = Math.ceil(B * PPM * (U.studding ? 1.75 : 1.12) + 30), hh = Math.ceil(Hm * DC * PPM + 74), p = P(w, hh, hh - 22), r = .24 + g.t * .025, yard = Hm * .64, top = Hm * .8, tg = Hm * .97, ya = B * .5, hw = g.hw(o.z), sail = sailCol(g.d, U), wood = '#8a5a38', gold = '#c8963a';
    // the shrouds, with rope ladders woven between them
    for (const s of [-1, 1]) { const S = [-.9, -1.7, -2.5], f = (q, u) => [s * lerp(hw - .1, .45, u), lerp(g.bh, top, u), lerp(S[q], -.1, u)]; for (let q = 0; q < 3; q++) p.bone('#2e221e', f(q, 0), f(q, 1), .04); for (let u = .06; u < .9; u += .075) p.bone('#5a4636', f(0, u), f(2, u), .025); for (let q = 0; q < 3; q++) p.ball('#3a2a22', ...f(q, .02), .13); }
    box(p, '#5a3a26', 0, 0, 0, 1.2, .3, 1.2, 1); for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) p.bone('#d8b070', [s * .62, .3, i * .35], [s * .62, .62, i * .35], .05);
    p.bone(wood, [0, 0, 0], [0, top, 0], r, r * .8); p.bone(wood, [0, top - .6, .2], [0, Hm * 1.04, .2], r * .7, r * .4); for (const y of [.9, 2, 3.1, yard - .5]) p.bone('#d8c090', [0, y, 0], [0, y + .16, 0], r * 1.12); p.ball(gold, 0, Hm * 1.05, .2, .18);
    // the crow's nest, a round platform with a rail
    p.ball('#7a5238', 0, top, 0, .95, .95 * DS, .8); for (let i = 0; i < 9; i++) { const t0 = i / 9 * 6.283, t1 = (i + 1) / 9 * 6.283, q = t => [Math.cos(t) * .95, top + .62, Math.sin(t) * .95]; p.bone('#5a3a26', [Math.cos(t0) * .9, top, Math.sin(t0) * .9], q(t0), .05); p.bone('#a8703c', q(t0), q(t1), .06); }
    // canvas that fills with wind: cut from strips, round in the middle, light where it faces the sun
    const cloth = (y0, y1, half, bel, zy) => { const N = 14, M = 9, q = (i, j) => { const u = i / N * 2 - 1, v = j / M; return [u * half * (1 + .07 * v - .05 * Math.sin(v * 3.14)), lerp(y0, y1, v) + (v > .5 ? (v - .5) * u * u * -.5 + (v - .5) * .5 : 0), zy + bel * Math.sin(v * 2.5 + .12) * (1 - u * u * .72)]; };
      p.fix = 220 + (zy > 0 ? 1 : 0); for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const u = (i + .5) / N * 2 - 1, v = (j + .5) / M; p.quad(U.storm && j % 4 === 2 ? '#bd9d70' : U.sailcloth && (!i || i === N - 1 || j === M - 1) ? '#c9ae7c' : sail, q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), clamp(.93 - u * .16 - Math.abs(u) ** 3 * .16 - (v - .3) ** 2 * .75 - (i & 1) * .055, .2, 1)); } p.fix = 0;
      for (const v of [1 / 3, 2 / 3]) for (let i = 1; i < N; i++) { const a = q(i, Math.round(v * M)); p.bone('#a8906a', [a[0], a[1], a[2] - .08], [a[0], a[1] - .26, a[2] - .08], .035); } for (let i = 0; i < N; i++) { const a = q(i, M), b = q(i + 1, M); p.bone('#a8906a', a, b, .055); } if (U.sailcloth) for (const i of [4, 10]) for (let j = 0; j < M; j++) { const a = q(i, j + .15), b = q(i, j + .75); for (const o of [-.07, .09]) p.bone('#a07c50', [a[0] + o, a[1], a[2] - .1], [b[0] + o, b[1], b[2] - .1], .035); } for (const i of [0, N]) p.bone('#3a2a22', q(i, M), [Math.sign(i - 1) * (hw - .2), g.bh, zy - 1.2], .03); };
    // furled: the sail gathered along the yard and tied
    const furl = (y, half, rr) => { const n = 12; for (let i = 0; i < n; i++) { const a = (i / n * 2 - 1) * half, b = ((i + 1) / n * 2 - 1) * half, m = 1 - Math.abs((i + .5) / n * 2 - 1) * .35; p.fix = 222; p.bone(sail, [a, y - .16, -.16], [b, y - .16, -.16], rr * m); p.fix = 0; if (i) p.bone('#7a5c3c', [a, y + .1, -.3], [a, y - .16 - rr * m, -.34], .05); } };
    if (st) { const low = yard - (yard - 1.9) * (st === 1 ? .42 : .68); cloth(yard - .1, low, ya * .95, st === 2 ? 1.5 : .8, .05); cloth(tg - .1, top + .55, ya * .66, st === 2 ? .9 : .5, -.01); } else { furl(yard, ya * .92, .3); furl(tg, ya * .62, .2); if (U.sailcloth) for (const [y, h, r] of [[yard, ya * .92, .32], [tg, ya * .62, .22]]) for (const s of [-.8, -.45, .45, .8]) p.bone('#b8935c', [s * h, y - .16, -.18], [s * h + .16, y - .16, -.18], r); }
    if (U.studding) for (const s of [-1, 1]) { p.bone('#6a4430', [s * ya * .8, yard + .12, -.14], [s * ya * 1.6, yard + .2, -.14], .08); p.ball(gold, s * ya * 1.6, yard + .2, -.14, .11); if (st) { p.fix = 226; p.quad(sail, [s * ya * 1.04, yard, 0], [s * ya * 1.55, yard + .1, 0], [s * ya * 1.58, yard - (yard - 1.9) * .55, .7], [s * ya * 1.08, yard - (yard - 1.9) * .6, .8], .9); p.fix = 0; } else p.bone(sail, [s * ya * .95, yard - .02, -.2], [s * ya * 1.5, yard + .05, -.2], .17); }
    for (const [y, h] of [[yard, ya], [tg, ya * .72]]) { p.bone('#6a4430', [0, y, -.12], [-h, y, -.12], .15, .08); p.bone('#6a4430', [0, y, -.12], [h, y, -.12], .15, .08); for (const s of [-1, 1]) { p.ball(gold, s * h, y, -.12, .11); p.bone('#2e221e', [0, Math.min(Hm, y + 1.5), 0], [s * h * .9, y + .1, -.1], .028); } }
    if (o.i === (g.masts.length === 3 ? 1 : 0)) { const n = 6, ca = .55, sa = .84, F = (u, y) => [u * 1.35 * ca, Hm + .95 - y + Math.sin(u * 5 + .5) * .1 * u, u * 1.35 * sa]; // the Jolly Roger flies forward and to starboard, so you see it at an angle and it hides little of the deck below
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; p.fix = 224; p.quad('#1a1422', F(a, 0), F(b, 0), F(b, .78), F(a, .78), .35 + (i % 2) * .2); p.quad('#1a1422', F(a, .78), F(b, .78), F(b, 0), F(a, 0), .3); }
      p.fix = 0; p.bone(wood, [0, Hm, 0], [0, Hm + 1.05, 0], .07); p.ball('#f4f4f4', ...F(.5, .34), .17, .15, .95); for (const s2 of [-1, 1]) p.bone('#f4f4f4', F(.32, .52 + s2 * .1), F(.68, .52 - s2 * .1), .05); }
    return p.done();
  }
  if (k === 'gun') { const p = P(50, 40, 27), s = o.side, X = x => s * x; // iron barrel with bands, stepped carriage, trucks, tackle and a rack of shot
    for (const b of [-1, 1]) { box(p, '#8a5630', X(-.15), .16, b * .3, 1.25, .26, .16, 1); box(p, g.up?.sleeves ? '#b98a48' : '#8a5630', X(.05), .42, b * .3, .8, .16, .16, 1); for (const a of [-.62, .3]) { p.ball('#3a2620', X(a), .18, b * .44, .2, .2, .45); p.ball('#c8963a', X(a), .18, b * .44 - .1, .07, .07, .9); } } box(p, '#6a4226', X(-.15), .16, 0, 1.1, .1, .5, 1);
    const U = g.up || 0, l = U.long ? 1.6 : U.carron ? .8 : 1.15, th = U.carron ? 1.5 : 1, bar = U.long ? '#5e6070' : U.carron ? '#3a3e4e' : '#5e6070', ring = U.long ? '#b98f4a' : U.carron ? '#8a94a6' : '#7e8296'; // long nines are slim and brass, carronades short and fat, a double battery has two barrels
    for (const [y, z] of U.double ? [[.62, -.2], [.62, .2], [.98, 0]] : [[.66, 0]]) { const k = U.double ? .78 : th; p.bone(bar, [X(-.62), y, z], [X(l), y + .06, z], .25 * k, .16 * k); for (const [u, r] of [[0, .29], [.3, .26], [.6, .22], [.98, .2]]) { const a = lerp(-.55, l, u); p.bone(ring, [X(a), y + .01, z], [X(a + .08), y + .01, z], r * k); } p.ball(bar, X(-.78), y, z, .13 * k); p.ball('#14101a', X(l + .07), y + .06, z, .1 * k, .1 * k, .1); }
    if (U.glass) { const y = .66 + .3 * th + (U.double ? .34 : 0); p.bone('#8a6420', [X(-.3), y - .1, 0], [X(-.3), y + .16, 0], .05); p.bone(BRASS, [X(-.55), y + .2, 0], [X(.2), y + .22, 0], .1, .13); p.ball('#bfe8ff', X(.24), y + .22, 0, .1, .1, 1); }
    for (const b of [-1, 1]) p.bone('#d8c090', [X(-.5), .5, b * .3], [X(.95), .55, b * .85], .045); for (let i = 0; i < 4; i++) p.ball('#3a3a48', X(-.95 + (i & 1) * .24), .12, -.75 + (i >> 1) * -.22, .13); return p.done(); }
  if (k === 'wheel') { const p = P(40, 48, 38), c = [0, 1.25, -.12], R = .62, a = st; box(p, '#6a4430', 0, 0, 0, .34, 1.05, .3, 1); box(p, '#5a3a26', 0, 0, 0, .6, .18, .6, 1);
    for (let i = 0; i < 18; i++) { const t0 = i / 18 * 6.2832, t1 = (i + 1) / 18 * 6.2832; p.bone('#8a5a34', [Math.cos(t0) * R, c[1] + Math.sin(t0) * R, c[2]], [Math.cos(t1) * R, c[1] + Math.sin(t1) * R, c[2]], .07); }
    for (let i = 0; i < 8; i++) { const t = a + i * Math.PI / 4, ex = [Math.cos(t) * R * 1.35, c[1] + Math.sin(t) * R * 1.35, c[2]]; p.bone(i ? '#a8703c' : '#ffc23a', c, ex, .045); p.ball(i ? '#a8703c' : '#ffc23a', ...ex, .07); } p.ball('#c8963a', ...c, .12); return p.done(); }
  if (k === 'chest') { const p = P(30, 30, 20); box(p, '#8a5228', 0, 0, 0, 1.1, .55, .7, 1); box(p, '#9a6232', 0, .55, 0, 1.1, .18, .7, 1); box(p, '#ffc23a', 0, .3, -.36, .16, .24, .02, 1); for (const x of [-.38, .38]) box(p, '#c8963a', x, 0, 0, .08, .74, .72, 1);
    if (st) for (let i = 0; i < 9; i++) p.ball('#ffd24a', (i % 3 - 1) * .26, .78 + (i > 5 ? .1 : 0), ((i / 3 | 0) - 1) * .16, .12, .12, .9); return p.done(); }
  if (k === 'hatch') { const { z0, z1 } = g.hole, a = z0 - o.z, b = z1 - o.z, p = P(34, Math.ceil((b - a) * DS * PPM + 26), Math.ceil(b * DS * PPM + 16)); // a low coaming, and a handrail round the head of the stairs
    for (const s of [-1, 1]) { box(p, '#6a4a30', s * .86, 0, (a + b) / 2, .16, .34, b - a, 1); box(p, '#8a6040', s * .86, .34, (a + b) / 2, .2, .05, b - a + .04, 1); for (let z = a; z <= b + .01; z += (b - a) / Math.max(3, Math.round((b - a) / .32))) p.bone('#5a3a26', [s * .9, .38, z], [s * .9, .95, z], .035); for (const z of [a, b]) { p.bone('#4a3024', [s * .9, 0, z], [s * .9, 1.02, z], .07); p.ball('#c8963a', s * .9, 1.06, z, .07); } p.bone('#8a5a34', [s * .9, .95, a], [s * .9, .95, b], .07); } // a companionway: panelled sides, turned balusters, a handrail and brass knobs at the corners
    box(p, '#6a4a30', 0, 0, a - .08, 1.88, .34, .16, 1); box(p, '#8a6040', 0, .34, a - .08, 1.92, .05, .2, 1); for (let x = -.6; x <= .61; x += .3) p.bone('#5a3a26', [x, .38, a], [x, .95, a], .035); p.bone('#8a5a34', [-.9, .95, a], [.9, .95, a], .07); return p.done(); }
  if (k === 'barrel') { const p = P(16, 22, 16); p.bone('#9a6a3c', [0, 0, 0], [0, .9, 0], .33, .3); for (const y of [.18, .72]) p.bone('#4a3024', [0, y, 0], [0, y + .07, 0], .345); p.ball('#b8844c', 0, .92, 0, .3, .3 * DS, .85); return p.done(); }
  if (k === 'crate') { const p = P(22, 22, 16); box(p, '#b08a58', 0, 0, 0, .95, .85, .95, 1); box(p, '#8a6a40', 0, .85, 0, .95, .04, .14, 1); box(p, '#8a6a40', 0, .85, 0, .14, .04, .95, 1); return p.done(); }
  if (k === 'prop') { const p = ['stack', 'kegrack', 'bench'].includes(o.v) ? P(40, 50, 34) : P(34, 46, 32), s = o.side || 1, v = o.v, X = x => -s * x; // X turns each prop to face inboard
    if (v === 'kegs') for (const [x, y, z] of [[-.3, 0, .22], [.3, 0, .22], [0, 0, -.3], [0, .7, .05]]) { p.bone('#8a5a34', [x, y, z], [x, y + .66, z], .29, .27); for (const q of [.1, .5]) p.bone('#5a5a6a', [x, y + q, z], [x, y + q + .07, z], .3); p.ball('#9a6a40', x, y + .67, z, .25, .25 * DS, .85); }
    if (v === 'crates') { box(p, '#a8784a', X(.05), 0, .1, .9, .7, .8, 1); box(p, '#b88a58', X(-.05), .7, .05, .7, .55, .6, 1); for (const y of [.25, .95]) box(p, '#c8b088', 0, y, .1, .95, .06, .85, 1); box(p, '#8a5a34', X(.05), .3, -.31, .7, .08, .02, 1); }
    if (v === 'chest') { box(p, '#6a3a22', 0, 0, 0, 1.1, .5, .62, 1); box(p, '#7a4428', 0, .5, 0, 1.1, .16, .62, 1); for (const x of [-.36, .36]) box(p, '#3a3a44', x, 0, 0, .1, .68, .66, 1); box(p, '#d8a838', 0, .3, -.32, .14, .14, .02, 1); }
    if (v === 'butt') { p.bone('#8a5a34', [0, 0, 0], [0, 1.1, 0], .42, .38); for (const q of [.15, .55, .95]) p.bone('#5a5a6a', [0, q, 0], [0, q + .07, 0], .43); p.ball('#2a4a6a', 0, 1.1, 0, .3, .3 * DS, .9); p.bone('#c8b088', [.15, 1.12, 0], [.5, 1.5, 0], .03); p.ball('#a8a8b4', .52, 1.52, 0, .08, .06, .9); }
    if (v === 'shot') { box(p, '#7a4e30', 0, 0, 0, 1.2, .2, .55, 1); for (let i = 0; i < 4; i++) for (const z of [-.13, .13]) p.ball('#3a3a46', -.45 + i * .3, .32, z, .14); for (let i = 0; i < 3; i++) p.ball('#4a4a58', -.3 + i * .3, .55, 0, .14); }
    if (v === 'coop') { box(p, '#9a6a40', 0, 0, 0, 1.2, .7, .7, 1); for (let i = 0; i < 6; i++) box(p, '#5a3a22', -.5 + i * .2, .05, -.36, .04, .6, .02, 1); for (const x of [-.3, .1, .4]) { p.ball('#f4ecdc', x, .45, -.3, .1, .1, .9); p.ball('#d83a2a', x, .56, -.33, .03, .04, .9); } box(p, '#7a4e30', 0, .7, 0, 1.3, .06, .8, 1); }
    if (v === 'buckets') { box(p, '#6a4428', 0, .9, 0, 1.3, .08, .12, 1); for (const x of [-.45, -.15, .15, .45]) { p.bone('#8a3a2a', [x, .3, 0], [x, .75, 0], .13, .15); p.bone('#5a3a2a', [x, .75, 0], [x, .9, 0], .02); p.ball('#e8d8a0', x, .57, -.14, .05, .04, .9); } for (const x of [-.6, .6]) p.bone('#5a3a22', [x, 0, 0], [x, .95, 0], .04); }
    if (v === 'tubs') for (const [x, z] of [[-.25, .1], [.3, -.05]]) { p.bone('#8a6040', [x, 0, z], [x, .45, z], .3, .34); p.bone('#5a5a6a', [x, .3, z], [x, .36, z], .35); p.ball('#7fb8d8', x, .44, z, .28, .28 * DS, .8); }
    if (v === 'lantern') { p.bone('#4a3020', [0, 0, 0], [0, 1.6, 0], .06); box(p, '#3a3a44', 0, 1.55, 0, .3, .05, .3, 1); box(p, '#ffd27a', 0, 1.6, 0, .24, .3, .24, 1); box(p, '#3a3a44', 0, 1.9, 0, .32, .06, .32, 1); p.ball('#3a3a44', 0, 2, 0, .1); }
    if (v === 'stack') { box(p, '#a8784a', X(.3), 0, -.18, .62, .62, .6, 1); box(p, '#9a6c40', X(-.32), 0, -.16, .6, .58, .62, 1); box(p, '#b88a58', X(0), .6, -.18, .7, .5, .56, 1); box(p, '#8a6a40', X(.3), 0, .3, .56, .44, .3, 1); // lashed cargo: crates two high, a bale behind, ropes over the top
      for (const z of [-.3, .02]) p.bone('#d8c090', [X(-.66), .05, z], [X(-.36), 1.12, z], .025), p.bone('#d8c090', [X(-.36), 1.12, z], [X(.36), 1.12, z], .025), p.bone('#d8c090', [X(.36), 1.12, z], [X(.64), .05, z], .025); for (const x of [-.4, .4]) p.ball('#5a3a26', X(x * 1.6), .04, -.18, .06); }
    if (v === 'kegrack') { for (const x of [-.32, .32]) box(p, '#5a3a26', X(x), 0, 0, .1, .22, 1.7, 1); for (const z of [-.56, 0, .56]) { p.bone('#8a5a34', [X(-.26), .4, z], [X(.26), .4, z], .24, .24); for (const q of [-.14, .14]) p.bone('#5a5a6a', [X(q), .4, z], [X(q + .05), .4, z], .25); p.ball('#a87444', X(-.27), .4, z, .2, .2, .8); } } // kegs on their sides in a timber rack
    if (v === 'bench') { for (const z of [-.75, 0, .75]) box(p, '#5a3a26', X(.05), 0, z, .1, .42, .1, 1); box(p, '#a8784a', X(.05), .42, 0, .42, .07, 1.85, 1); box(p, '#8a6040', X(.25), .49, 0, .08, .36, 1.85, 1); } // a bench along the rail
    if (v === 'drum') { p.bone('#c8303a', [0, .1, 0], [0, .6, 0], .3); for (const y of [.12, .58]) p.bone('#f0e0b0', [0, y, 0], [0, y + .05, 0], .31); for (const x of [-.15, .15]) p.bone('#7a4e30', [x, .62, 0], [x * 2.2, .8, -.2], .03); box(p, '#5a3a22', 0, 0, 0, .7, .1, .7, 1); }
    return p.done(); }
  if (k === 'boatb') return P(2, 2, 1).done(); // the boat's ends: nothing to draw, only room it takes
  if (k === 'boat') { // a low deckhouse amidships, planked, with a door aft and a window each side, and the ship's boat on chocks on its roof: white sides over the ship's colour, a brown gunwale, thwarts and oars inside
    const { bl, bw } = o, Y = 1.05, w = Math.ceil(bw * PPM + 24), oy = Math.ceil((bl / 2 * DS + (Y + 1.1) * DC) * PPM + 8), p = P(w, Math.ceil(oy + (bl / 2 + .4) * DS * PPM + 10), oy), N = 16, hb = bw / 2, hw = hb + .3, hl = bl / 2 + .25;
    box(p, '#8a6040', 0, 0, 0, hw * 2, Y - .08, hl * 2, 1); for (let y = .2; y < Y - .1; y += .22) { p.fix = 200; p.quad('#6e4a30', [-hw - .002, y, -hl], [-hw - .002, y, hl], [-hw - .002, y + .03, hl], [-hw - .002, y + .03, -hl], .5); p.quad('#6e4a30', [-hw, y, -hl - .002], [hw, y, -hl - .002], [hw, y + .03, -hl - .002], [-hw, y + .03, -hl - .002], .7); } p.fix = 0; // the planking
    box(p, '#5a3a26', 0, Y - .1, 0, hw * 2 + .22, .12, hl * 2 + .22, 1); for (const s2 of [-1, 1]) box(p, '#3a2a20', s2 * (hw - .12), 0, 0, .14, Y, hl * 2 + .04, 1); // the roof's edge, and corner posts
    box(p, '#4a3020', 0, 0, -hl - .02, .62, .82, .04, 1); box(p, '#d8a838', .2, .42, -hl - .05, .06, .06, .02, 1); // the door, aft
    for (const s2 of [-1, 1]) { box(p, '#2a3448', s2 * (hw + .01), .5, 0, .03, .3, .5, 1); box(p, '#c8963a', s2 * (hw + .02), .48, 0, .03, .04, .58, 1); }
    p.bone('#3a3a44', [hw - .3, Y, -hl + .35], [hw - .3, Y + 1.15, -hl + .35], .1); box(p, '#2a2a34', hw - .3, Y + 1.15, -hl + .35, .34, .08, .34, 1); // the cookhouse's stovepipe
    const half = u => hb * (u > 0 ? Math.pow(Math.max(0, 1 - u * u), .6) : .6 + .4 * Math.pow(Math.max(0, 1 - u * u), .45)), U = i => i / N * 1.96 - .98, zz = u => u * bl / 2, B = Y + .14;
    const both = (c, A, B2, C, D2, l) => { p.quad(c, A, B2, C, D2, l); p.quad(c, D2, C, B2, A, l); };
    for (const s of [-1, 1]) { p.slab('#4a3020', 0, Y, s * bl * .26, bw + .2, .16, .28); }
    for (let i = 0; i < N; i++) { const a = U(i), b = U(i + 1), za = zz(a), zb = zz(b), ha = half(a), hb2 = half(b);
      for (const s of [-1, 1]) { p.fix = 196; both(g.d.band || '#a8342a', [s * ha * .7, B, za], [s * hb2 * .7, B, zb], [s * hb2 * .92, B + .24, zb], [s * ha * .92, B + .24, za], s < 0 ? .45 : .3);
        p.fix = 197; both('#ece6d6', [s * ha * .92, B + .24, za], [s * hb2 * .92, B + .24, zb], [s * hb2, B + .54, zb], [s * ha, B + .54, za], s < 0 ? .75 : .5);
        p.fix = 198; both('#8a5a36', [s * ha, B + .54, za], [s * hb2, B + .54, zb], [s * (hb2 - .11), B + .55, zb], [s * (ha - .11), B + .55, za], .9);
        p.fix = 199; both('#9a7048', [0, B + .2, za], [0, B + .2, zb], [s * (hb2 - .12), B + .2, zb], [s * (ha - .12), B + .2, za], .62); } } // the boat's inside, light planking you can see into
    p.fix = 197; both('#ece6d6', [-half(-.98), B + .24, zz(-.98)], [half(-.98), B + .24, zz(-.98)], [half(-.98), B + .54, zz(-.98)], [-half(-.98), B + .54, zz(-.98)], .55); p.fix = 0;
    p.bone('#8a5a36', [0, B + .54, bl / 2 - .1], [0, B + .74, bl / 2 + .05], .06);
    for (const u of [-.55, -.15, .25, .6]) p.slab('#c89a68', 0, B + .26, zz(u), half(u) * 2 - .26, .07, .22);
    for (const s of [-1, 1]) p.bone('#e0bc84', [s * .28, B + .38, -bl * .34], [s * .24, B + .38, bl * .3], .04); p.ball('#c8b088', .12, B + .34, -bl * .33, .2, .12, .7);
    for (const s of [-1, 1]) p.bone('#c8b088', [s * (hw + .02), Y + .02, -bl * .2], [s * half(-.2) * .9, B + .5, -bl * .2], .025), p.bone('#c8b088', [s * (hw + .02), Y + .02, bl * .22], [s * half(.22) * .9, B + .5, bl * .22], .025); // lashings down to the roof
    return p.done(); }
  if (k === 'struct') { const { ax, az, v } = o, H = v === 'chart' ? 2.8 : 1.7, w = Math.ceil(ax * 2 * PPM + 26), oy = Math.ceil((az * DS + H * DC) * PPM + 10), p = P(w, Math.ceil(oy + az * DS * PPM + 12), oy);
    if (v === 'chart') { // a cabin across the quarterdeck: planked walls, windows with gilt frames, benches and lockers along its sides, a ladder to its roof, and on the roof a rail, a skylight, a lantern and a coil of rope
      const aw = ax - .45; box(p, '#8a5c3a', 0, 0, 0, aw * 2, 1.7, az * 2, 1); for (let y = .25; y < 1.6; y += .24) { p.fix = 200; p.quad('#6e4a30', [-aw, y, -az - .003], [aw, y, -az - .003], [aw, y + .035, -az - .003], [-aw, y + .035, -az - .003], .7); p.quad('#6e4a30', [-aw - .003, y, -az], [-aw - .003, y, az], [-aw - .003, y + .035, az], [-aw - .003, y + .035, -az], .5); p.quad('#6e4a30', [aw + .003, y, -az], [aw + .003, y, az], [aw + .003, y + .035, az], [aw + .003, y + .035, -az], .5); } p.fix = 0;
      for (const sx of [-1, 1]) box(p, '#4a2e1e', sx * (aw - .09), 0, -az + .09, .18, 1.72, .18, 1); box(p, '#4a2e1e', 0, 0, -az, aw * 2, .16, .06, 1);
      const nw = Math.max(2, Math.round(aw * 1.2)); for (let i = 0; i < nw; i++) { const x = -aw + (i + .5) * aw * 2 / nw; box(p, '#c8963a', x, .78, -az - .02, .62, .6, .03, 1); box(p, '#2a3448', x, .82, -az - .04, .5, .5, .02, 1); box(p, '#c8963a', x, 1.06, -az - .05, .5, .04, .02, 1); }
      for (const sx of [-1, 1]) { box(p, '#c8963a', sx * (aw + .02), .9, az * .35, .03, .5, .8, 1); box(p, '#2a3448', sx * (aw + .04), .94, az * .35, .02, .4, .66, 1); // a window each side, over a bench, with a locker at the after corner
        for (const z of [-az * .35, az * .55]) box(p, '#4a2e1e', sx * (aw + .25), 0, z, .08, .4, .08, 1); box(p, '#a8784a', sx * (aw + .24), .4, az * .1, .4, .07, az * 1.3, 1); box(p, '#8a5c3a', sx * (aw + .24), 0, -az + .3, .42, .62, .5, 1); box(p, '#c8963a', sx * (aw + .03 + .42), .3, -az + .3, .02, .08, .12, 1); }
      for (const y of [.3, .6, .9, 1.2, 1.5]) box(p, '#a8784a', aw * .45, y, az + .08, .5, .05, .06, 1); for (const sx of [aw * .45 - .25, aw * .45 + .25]) box(p, '#6a4428', sx, 0, az + .1, .06, 1.95, .06, 1); // the ladder up to the roof, on its forward face
      box(p, '#7a5236', 0, 1.7, 0, aw * 2 + .2, .1, az * 2 + .2, 1); for (let x = -aw; x < aw - .05; x += .28) box(p, '#5e3e28', x + .14, 1.8, 0, .03, .012, az * 2 + .16, 1); // the roof, planked fore and aft
      box(p, '#3a2618', 0, 1.8, -az - .07, aw * 2 + .2, .12, .06, 1); box(p, '#3a2618', 0, 1.8, az + .07, aw * 2 + .2, .12, .06, 1); for (const sx of [-1, 1]) box(p, '#3a2618', sx * (aw + .07), 1.8, 0, .06, .12, az * 2 + .2, 1); // a raised edge round it
      for (const [a2, b2] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.bone('#4a2e1e', [a2 * (aw + .06), 1.8, b2 * (az + .06)], [a2 * (aw + .06), 2.3, b2 * (az + .06)], .03); for (const sx of [-1, 1]) p.bone('#8a5a34', [sx * (aw + .06), 2.3, -az - .06], [sx * (aw + .06), 2.3, az + .06], .035); p.bone('#8a5a34', [-aw - .06, 2.3, -az - .06], [aw + .06, 2.3, -az - .06], .035); // and a light rail
      box(p, '#5a3a26', 0, 1.8, 0, 1.2, .26, .9, 1); for (const sz of [-1, 1]) { p.fix = 202; p.quad('#9ab8c8', [-.55, 2.06, sz * .42], [.55, 2.06, sz * .42], [.55, 2.28, 0], [-.55, 2.28, 0], sz < 0 ? .8 : .55); p.fix = 0; } p.bone('#c8963a', [-.6, 2.28, 0], [.6, 2.28, 0], .03); for (const x of [-.2, .2]) p.bone('#3a2618', [x, 2.07, -.42], [x, 2.28, 0], .015); // a skylight with a glazed ridge
      p.bone('#3a2a22', [-aw + .25, 1.8, -az + .25], [-aw + .25, 2.5, -az + .25], .04); box(p, '#ffd27a', -aw + .25, 2.5, -az + .25, .2, .24, .2, 1); box(p, '#3a3a44', -aw + .25, 2.74, -az + .25, .24, .05, .24, 1); // a lantern
      p.ball('#c8b088', aw - .45, 1.86, az - .45, .32, .32 * DS, .7); p.ball('#8a7450', aw - .45, 1.9, az - .45, .12, .12 * DS, .5); } // a coil of rope
    else if (v === 'rack') { const sd = o.side || 1, X = x => sd * x; // a rack of spare spars in two tiers on timber frames, and a shot locker along its inboard side
      box(p, '#4a2e1e', X(.05), 0, 0, ax * 1.7, .16, az * 2, 1); for (const z of [-az + .22, 0, az - .22]) { box(p, '#5a3a26', X(ax * .55), 0, z, .14, 1.15, .14, 1); for (const y of [.5, .9]) box(p, '#6a4428', X(ax * .1), y, z, ax * 1.1, .08, .12, 1); }
      for (const [x, y, r] of [[.3, .62, .1], [.08, .62, .11], [-.14, .62, .1], [.24, 1.02, .09], [.02, 1.02, .1]]) p.bone('#c8a070', [X(x), y, -az + .04], [X(x), y, az - .04], r); for (const z of [-az * .5, az * .5]) p.bone('#d8c090', [X(.4), 1.12, z], [X(-.2), .58, z], .02);
      box(p, '#7a5034', X(-ax * .62), 0, 0, .34, .42, az * 2 - .1, 1); box(p, '#5a3a26', X(-ax * .62), .42, 0, .38, .04, az * 2 - .06, 1); for (let z = -az + .3; z < az - .25; z += .28) p.ball('#3a3a46', X(-ax * .62), .52, z, .12); }
    else { // a raised hatch with a deep coaming, and on it the cargo lashed down as one load under a tarpaulin, with ropes over it to ring bolts
      box(p, '#5a3a26', 0, 0, 0, ax * 2, .42, az * 2, 1); box(p, '#8a6040', 0, .42, 0, ax * 2 - .08, .05, az * 2 - .08, 1);
      box(p, '#a8784a', -ax * .45, .47, -az * .4, ax * .9, .6, az * .9, 1); box(p, '#9a6c40', ax * .45, .47, -az * .4, ax * .9, .55, az * .9, 1); box(p, '#b88a58', 0, .47, az * .45, ax * 1.7, .7, az * .9, 1);
      box(p, '#7a6a48', 0, 1.02, 0, ax * 1.85, .32, az * 1.85, 1); for (const sx of [-1, 1]) { p.fix = 203; p.quad('#8a7a54', [sx * ax * .92, 1.34, -az * .92], [0, 1.6, -az * .92], [0, 1.6, az * .92], [sx * ax * .92, 1.34, az * .92], sx < 0 ? .85 : .6); p.fix = 0; } p.quad('#6a5c3e', [-ax * .92, 1.34, -az * .92], [ax * .92, 1.34, -az * .92], [0, 1.6, -az * .92], [0, 1.6, -az * .92], .5); for (const f of [-.6, -.2, .2, .6]) p.bone('#5e5038', [-ax * .9, 1.35, f * az], [0, 1.6, f * az + .1], .015); // a canvas cover pitched over the load like a roof, with its folds
      for (const f of [-.5, 0, .5]) { const zz = f * az * 1.6; p.bone('#d8c090', [-ax + .06, .44, zz], [-ax * .92, 1.42, zz], .03); p.bone('#d8c090', [-ax * .92, 1.38, zz], [0, 1.64, zz], .03); p.bone('#d8c090', [0, 1.64, zz], [ax * .92, 1.38, zz], .03); p.bone('#d8c090', [ax * .92, 1.42, zz], [ax - .06, .44, zz], .03); }
      for (const f of [-.45, .45]) { const xx = f * ax * 1.6; p.bone('#d8c090', [xx, .44, -az + .06], [xx, 1.44, -az * .92], .03); p.bone('#d8c090', [xx, 1.36 + (1 - Math.abs(f) * 1.6) * .24, -az * .92], [xx, 1.36 + (1 - Math.abs(f) * 1.6) * .24, az * .92], .03); }
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.ball('#3a3a44', a * (ax - .06), .44, b * (az - .06), .07); }
    return p.done(); }
  if (k === 'rope') { const p = P(16, 12, 7); p.ball('#c8b088', 0, .06, 0, .42, .42 * DS, .7); p.ball('#8a7450', 0, .1, 0, .16, .16 * DS, .5); return p.done(); }
  if (k === 'capstan') { const p = P(24, 24, 16); p.bone('#7a5238', [0, 0, 0], [0, .95, 0], .36, .3); p.ball('#8a5a34', 0, .95, 0, .4, .4 * DS, .8); for (let i = 0; i < 4; i++) { const t = i * .785; p.bone('#a8703c', [0, .8, 0], [Math.cos(t) * .95, .8, Math.sin(t) * .95], .05); p.bone('#a8703c', [0, .8, 0], [-Math.cos(t) * .95, .8, -Math.sin(t) * .95], .05); } return p.done(); }
  return null;
}

/* ---------- the lower deck: the crew's hammocks, the cargo and the captain's cabin with the gold ----------
   It lies under the main deck at its true depth, in the same places: x and z mean the same thing on both decks, and h is -LH at the foot of the stairs.
   The hull curves in below the main deck, so the floor down here is narrower and shorter. */
function belowGeo(g) {
  const { L, B, hole } = g, LH = hole.LH, L2 = L * .93, top = z => Math.max(0, g.hw(z) - .2), hw = z => Math.abs(z) > L2 / 2 + .01 && z > 0 ? 0 : hullW(clamp(z / (L2 / 2), -1, 1), B * .77);
  const b = { ...g, hole, LH, fl: -LH, top, hw, iw: hw, side: (z, u) => lerp(top(z), hw(z), u ** 2.2), cabZ: -L / 2 + Math.max(3.4, L * .2), zs: -L / 2 + .5, qh: -LH, t: 0, T: g.t }; b.berths = berthPlan(b);
  // a real gun deck on the bigger ships: a battery down both sides amidships, each gun at a port that lets the daylight in
  b.ports = []; if (g.t >= 3) { const zb = Math.min(L * .3, ...b.berths.map(o => o.z0)) - 1.2; for (let z = b.cabZ + 2.2; z < zb; z += 3.3) for (const s of [-1, 1]) if (b.iw(z) > 2.4) b.ports.push({ s, z, x: s * (b.iw(z) - .78) }); }
  return b;
}
// the crew's own beds, forward: bunks three high along both sides, enough for every sailor she has room for as she comes from the yard. They lie across the ship where she is wide and along her side where she narrows
const HOMEBERTHS = d => Math.round(d.len * d.beam / 14 + 2);
function berthPlan(b) {
  const o = b.hole, out = [], want = Math.ceil(HOMEBERTHS(b.d) / 3), at = { '-1': b.L / 2 - 2.4, 1: b.L / 2 - 2.4 }, free = (z0, z1, inner) => inner >= (z1 > o.z0 - 1.1 && z0 < o.z1 + .9 ? 1.75 : b.masts.some(m => m > z0 - .9 && m < z1 + .9) ? 1.2 : .8);
  while (out.length < want) { const s = at[1] >= at[-1] ? 1 : -1, z1 = at[s]; if (z1 < b.cabZ + 3) break; let put = 0;
    for (const [l, w, gap] of [[1.4, .85, .3]]) { const z0 = z1 - l, side = Math.min(b.iw(z0), b.iw(z1)) - .12, inner = side - w; if (!free(z0, z1, inner)) continue; out.push({ s, x: s * (side - w / 2), z: (z0 + z1) / 2, w, l, x0: inner, x1: side, z0, z1 }); at[s] = z0 - gap; put = 1; break; }
    if (!put) at[s] -= .25; }
  return out;
}
const berthAt = (b, x, z, r = 0) => (b.berths || []).find(o => { const a = x * o.s; return a > o.x0 - r && a < o.x1 + r + .3 && z > o.z0 - r && z < o.z1 + r; });
function belowH(b, x, z) {
  const ax = Math.abs(x), o = b.hole; if (z < b.zs + .5 || z > b.L / 2 - 1.8 || ax > b.iw(z) - .35) return null;
  if (Math.abs(z - b.cabZ) < .18 && ax > .62) return null; // the cabin wall, with its door
  if (berthAt(b, x, z)) return null;
  if (ax < 1.05 && z > o.z0 && z < o.z1 + .1) return ax < .6 ? stairH(o, z) : null; // the stairs
  return b.fl;
}
function belowItems(b, g) {
  const { L, hole } = b, it = [], open = (x, z, r) => it.every(o => Math.hypot(o.x - x, o.z - z) > o.r + r + .3);
  g.masts.forEach(z => { if (belowH(b, 0, z) === b.fl) it.push({ k: 'post', x: 0, z, r: .35, block: 1 }); });
  it.push({ k: 'wall', x: 0, z: b.cabZ, r: 0 }, { k: 'stairs', x: 0, z: (hole.z0 + hole.z1) / 2, h: b.fl / 2, r: 0 });
  // in the cabin: the gold chest, a table with the chart, the captain's bed and a lamp
  const cz = (b.cabZ + b.zs) / 2, cw = b.iw(cz);
  it.push({ k: 'gold', x: 0, z: b.zs + 1.05, r: .55, block: 1 }, { k: 'table', x: -cw * .58, z: cz + .5, r: .55, block: 1 }, { k: 'bed', x: cw - .75, z: cz + .1, r: .6, block: 1 });
  // the crew's hammocks slung from the ribs along both sides, and the cargo forward
  for (const o of b.berths) it.push({ k: 'berth', side: o.s, x: o.x, z: o.z, w: o.w, l: o.l, r: 0, men: 0, n: it.length });
  const room = (x, z, r) => open(x, z, r) && !berthAt(b, x, z, r), zb = Math.min(...b.berths.map(o => o.z0)); b.oldSlots = []; for (let z = b.cabZ + 1.4, n = 0; z < L / 2 - 2.6; z += 1.5, n++) for (const s of [-1, 1]) { if (z <= L * .3) { if (n % 2) continue; const x = s * (b.iw(z) - .55); if (Math.abs(x) > 1.15 && room(x, z, .5)) b.oldSlots.push({ x, z }); continue; } const x = s * (b.iw(z) - .55); if (Math.abs(x) > 1.15 && room(x, z, .5)) it.push({ k: 'cargo', side: s, x, z, r: .5, block: 1 }); }
  for (let z = zb - .75, n = it.filter(o => o.k === 'cargo').length; n < 2 && z > b.cabZ + 2; z -= .5) for (const s of [-1, 1]) { const x = s * (b.iw(z) - .55); if (Math.abs(x) > 1.6 && room(x, z, .5)) { it.push({ k: 'cargo', side: s, x, z, r: .5, block: 1 }); n++; } }
  it.filter(o => o.k === 'cargo').forEach((o, i) => { o.i = i; });
  // the battery and the galley go only where nothing of yours already stands
  const mine = ((typeof save !== 'undefined' && save.put?.[b.d.id]) || []).filter(o => o.lv), clear = (x, z, r) => room(x, z, r) && belowH(b, x, z) === b.fl && belowH(b, x - r, z) === b.fl && belowH(b, x + r, z) === b.fl && mine.every(o => Math.hypot(o.x - x, o.z - z) > r + 1.2) && (z < hole.z0 - r - .6 || z > hole.z1 + r + .4 || Math.abs(x) > 1.05 + r + .3);
  for (const q of b.ports) if (clear(q.x - q.s * .5, q.z, .3) && room(q.x, q.z, .62)) it.push({ k: 'lgun', side: q.s, x: q.x, z: q.z, r: .62, block: 1 });
  if (b.T >= 2) { const zg = Math.max(...g.masts), sp = [[0, zg - 2.2], [0, zg + 2], [0, zg - 3.6], [0, (hole.z1 + zg) / 2]]; for (const [x, z] of sp) if (z < L / 2 - 3 && clear(x, z, .85)) { it.push({ k: 'galley', x, z, r: .85, block: 1, label: 'COOK IN THE GALLEY' }); break; } }
  it.push({ k: 'lamp', x: 0, z: cz, r: 0 }, { k: 'lamp', x: -1.25, z: (b.cabZ + hole.z0) / 2, r: 0 }, { k: 'lamp', x: 0, z: (hole.z1 + L / 2) / 2, r: 0 });
  for (const o of it) o.h ??= b.fl; return it;
}
// daylight laid on a plank: lift it toward warm sunlit wood, keeping its grain
const sunOn = (v, a) => { const r = v & 255, g = v >> 8 & 255, b = v >> 16 & 255, m = 1 + a * .9; return (0xff000000 | Math.min(255, b * m + a * 18) << 16 | Math.min(255, g * m + a * 52) << 8 | Math.min(255, r * m + a * 78)) >>> 0; }; // pixels are stored a, b, g, r
// the hull cut open at the level of the main deck: its sides curve in and down to the lower deck, with the ribs showing
function belowPix(b) {
  const { L, B, d, dh, LH, fl, hole } = b, W = Math.ceil(B * PPM + 50), oy = Math.ceil(10 + (1.5 * DC + L / 2 * DS) * PPM), H = Math.ceil(oy + (dh * DC + L / 2 * DS) * PPM + 12), p = new Pix(W, H, PPM, W / 2, oy, DP);
  const Z = [], N = Math.max(24, Math.round(L * 1.1)), U = 6, full = z => b.top(z) + .2; for (let i = 0; i <= N; i++) Z.push(-L / 2 + L * i / N);
  for (let i = 0; i < N; i++) { const a = Z[i], c = Z[i + 1], wa = full(a), wc = full(c);
    for (const s of [-1, 1]) { const q = s < 0 ? 0 : 1;
      p.fix = 210 + q; p.quad(d.hull, [s * wa * .84, -dh, a], [s * wc * .84, -dh, c], [s * wc, -.5, c], [s * wa, -.5, a], s < 0 ? .62 : .34);
      p.fix = 212 + q; p.quad(d.band, [s * wa, -.5, a], [s * wc, -.5, c], [s * wc, 0, c], [s * wa, 0, a], s < 0 ? .74 : .42);
      p.fix = 214 + q; p.quad('#a8784c', [s * wa, 0, a], [s * wc, 0, c], [s * b.top(c), 0, c], [s * b.top(a), 0, a], .95); // the cut edge of the hull
      p.fix = 216 + q; p.tv = 4; for (let k = 0; k < U; k++) { const u = k / U, v = (k + 1) / U; p.quad('#7a5638', [s * b.side(a, u), fl * u, a], [s * b.side(c, u), fl * u, c], [s * b.side(c, v), fl * v, c], [s * b.side(a, v), fl * v, a], (s < 0 ? .3 : .5) + v * .16); } p.tv = 0; }
    { p.fix = 240; p.tv = 2; p.quad('#8a6440', [-b.hw(a), fl, a], [b.hw(a), fl, a], [b.hw(c), fl, c], [-b.hw(c), fl, c], .62); p.tv = 0; } }
  p.fix = 0; const z = -L / 2, w = full(z); // the stern is cut away too, so you can see into the cabin
  p.quad(d.hull, [-w * .84, -dh, z], [w * .84, -dh, z], [b.hw(z) + .1, fl + .12, z], [-b.hw(z) - .1, fl + .12, z], .5); p.quad('#a8784c', [-b.hw(z), fl + .12, z], [b.hw(z), fl + .12, z], [b.hw(z), fl + .02, b.zs], [-b.hw(z), fl + .02, b.zs], .9);
  const rib = (z, col, r) => { for (const s of [-1, 1]) for (let k = 0; k < U; k++) { const u = k / U, v = (k + 1) / U; p.bone(col, [s * (b.side(z, u) - .04), fl * u, z], [s * (b.side(z, v) - .04), fl * v, z], r); } };
  p.fix = 209; for (let z = -L / 2 + 1.2; z < L / 2 - 1; z += 1.5) rib(z, '#5a3c26', .1); p.fix = 208; rib(-L / 2 + .06, '#a8784c', .12); p.fix = 0;
  texture(p, b, []);
  // daylight through every gunport: a bright square in the side and a warm pool on the planks beneath
  for (const q of b.ports || []) { const s = q.s, z = q.z, u = .55, sx = s * (b.side(z, u) - .02), y = fl * u; const A = [sx, y - .2, z - .34], B = [sx, y - .2, z + .34], C = [sx, y + .22, z + .34], E = [sx, y + .22, z - .34]; p.quad('#fff0c8', A, B, C, E, 1); p.quad('#fff0c8', E, C, B, A, 1); }
  { const { w, h, c, tg, ox, oy: OY } = p; for (const q of b.ports || []) { const cx = q.x - q.s * 1.5, cz = q.z, x0 = Math.max(0, Math.floor(ox + (cx - 1.6) * PPM)), x1 = Math.min(w, Math.ceil(ox + (cx + 1.6) * PPM)), yc = OY - (fl * DC + cz * DS) * PPM, y0 = Math.max(0, Math.floor(yc - 1.3 * DS * PPM)), y1 = Math.min(h, Math.ceil(yc + 1.3 * DS * PPM));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const k = y * w + x; if (tg[k] !== 2 || !c[k]) continue; const ex = ((x + .5 - ox) / PPM - cx) / 1.5, ez = ((OY - y - .5) / PPM - fl * DC) / DS - cz, e = 1 - (ex * ex + (ez / 1.15) ** 2); if (e <= 0) continue; c[k] = sunOn(c[k], .62 * e * e); } } }
  // sunlight falling through the gratings in the deck above, laid out on the planks in a bright checker
  { const { w, h, c, tg, ox, oy: OY } = p; for (const q of b.grates || []) { const cz = q.z - .5, sx = .35; for (let y = 0; y < h; y++) { const zm = ((OY - y - .5) / PPM - fl * DC) / DS; if (Math.abs(zm - cz) > q.gl / 2) continue; for (let x = 0; x < w; x++) { const k = y * w + x; if (tg[k] !== 2 || !c[k]) continue; const xm = (x + .5 - ox) / PPM - sx; if (Math.abs(xm) > q.gw / 2) continue; const bar = ((xm + 5) % .26 < .07) || ((zm + 5) % .26 < .06), ed = Math.min(q.gw / 2 - Math.abs(xm), q.gl / 2 - Math.abs(zm - cz)); c[k] = sunOn(c[k], bar ? .08 : ed < .08 ? .3 : .62); } } } }
  const n = 8, run = (hole.z1 - hole.z0) / n; for (let k = 0; k < n; k++) box(p, ['#7a5a3a', '#86623e', '#926c44', '#9e764a', '#aa8052', '#b68a5a', '#c29462', '#ce9e6a'][k], 0, fl, hole.z0 + (k + .5) * run, 1.36, LH * (k + 1) / n - .04, run, 1); // up towards the bow, to the main deck
  for (const s of [-1, 1]) { p.bone('#5a3a26', [s * .74, fl, hole.z0], [s * .74, fl + 1, hole.z0], .07); p.bone('#8a5a34', [s * .74, fl + 1, hole.z0], [s * .74, .75, hole.z1 - .2], .06); }
  return { base: p.done(), W, H, ox: W / 2, oy, rim: Z.map(z => [full(z), z]) };
}
function belowItemPix(k, b, o, st = 0) {
  const P = (w, h, oy) => new Pix(w, h, PPM, w / 2, oy, DP);
  if (k === 'galley') { // the ship's galley: a brick hearth under a copper hood, the fire showing at the front, a kettle on top and the flue going up through the deck
    const p = P(36, 64, 50); box(p, '#8a4a36', 0, 0, 0, 1.5, .95, 1.2, 1); for (let i = 0; i < 4; i++) box(p, '#7a3e2e', 0, .2 + i * .22, -.61, 1.5, .03, .02, 1); box(p, '#2a1810', 0, .12, -.62, .8, .5, .02, 1); box(p, '#ff9a30', 0, .14, -.64, .62, .26, .02, 1); box(p, '#ffd060', 0, .16, -.66, .3, .12, .02, 1);
    box(p, '#3a3a46', 0, .95, 0, 1.6, .1, 1.3, 1); p.bone('#c87a44', [.3, 1.05, .1], [.3, 1.45, .1], .32, .3); p.ball('#e09a5a', .3, 1.47, .1, .3, .22, .9); p.bone('#5a5a68', [-.35, 1.05, .2], [-.35, 3, .2], .17); p.bone('#8a8a98', [-.35, 1.9, .2], [-.35, 1.98, .2], .2);
    for (const x of [-.55, -.2]) p.bone('#a8a8b4', [x, .95, -.62], [x, .62, -.72], .03); return p.done(); }
  if (k === 'post') { const p = P(16, 40, 34); p.bone('#6a4430', [0, 0, 0], [0, 2.6, 0], .3, .28); box(p, '#4a3024', 0, 0, 0, .8, .2, .8, 1); return p.done(); }
  if (k === 'wall') { const w = b.iw(o.z) * 2, ww = Math.ceil(b.top(o.z) * 2 * PPM + 16), p = P(ww, 34, 24), wl = '#6a4a30'; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const y = k * .3875, y1 = y + .3875, e = q => s * (b.side(o.z, 1 - q / b.LH) - .05); p.fix = s < 0 ? 5 : 6; p.quad(wl, [s * .62, y, -.07], [e(y), y, -.07], [e(y1), y1, -.07], [s * .62, y1, -.07], .5); if (k === 3) p.quad(wl, [s * .62, y1, -.07], [e(y1), y1, -.07], [e(y1), y1, .07], [s * .62, y1, .07], .95); p.fix = 0; } box(p, '#4a3024', 0, 1.42, 0, 1.3, .14, .16, 1); for (const s of [-1, 1]) box(p, '#4a3024', s * .64, 0, 0, .1, 1.56, .18, 1);
    box(p, '#ffc23a', -w * .3, .8, -.09, .7, .4, .02, 1); return p.done(); }
  if (k === 'bunk') { const p = P(30, 26, 18), s = o.side; for (const z of [-.45, .45]) p.bone('#5a3a26', [s * .4, 0, z], [s * .4, 1.1, z], .05); p.bone('#5a3a26', [s * .4, 1.05, -.5], [s * .4, 1.05, .5], .05);
    const c = st ? '#8a7a68' : '#c8b898'; p.quad(c, [s * .4, 1, -.45], [s * .4, 1, .45], [-s * .45, .55, .4], [-s * .45, .55, -.4], .7); p.quad(c, [-s * .45, .55, -.4], [-s * .45, .55, .4], [s * .4, .72, .45], [s * .4, .72, -.45], .9); if (st) p.ball('#3a6a9a', -s * .05, .72, 0, .28, .18, .35); return p.done(); }
  // things you build. st: 1 when the furnace burns
  if (k === 'b_bench') { const p = P(34, 30, 20), s = o.side; box(p, '#8a5a34', 0, .75, 0, 1, .14, 1.3, 1); for (const [x, z] of [[-.4, -.55], [.4, -.55], [-.4, .55], [.4, .55]]) box(p, '#5a3a26', x, 0, z, .12, .75, .12, 1); box(p, '#6a6a78', -s * .15, .89, -.35, .3, .26, .34, 1); p.bone('#a8703c', [-.2, .95, .1], [.25, .95, .45], .05); box(p, '#9aa0b0', .28, .92, .45, .2, .14, .16, 1); box(p, '#c8a070', 0, .2, .1, .6, .1, .9, 1); return p.done(); }
  if (k === 'b_furnace') { const p = P(38, 50, 38), lv = st >> 1 || 1, on = st & 1, C = [null, ['#7a5e58', '#94746a', '#6a504c'], ['#625e6c', '#7e7a8a', '#524e5c'], ['#584858', '#746070', '#463a48']][lv]; box(p, C[0], 0, 0, 0, 1.3, 1.25, 1.1, 1); for (let i = 0; i < 12; i++) { const r = i / 4 | 0; box(p, C[1 + (i + r & 1)], (i % 4 - 1.5) * .33 + (r & 1) * .04, .06 + r * .4, -.56, .3, .34, .03, 1); } box(p, '#120c12', 0, .14, -.6, .66, .6, .04, 1); if (on) { box(p, '#e8501e', 0, .16, -.63, .56, .44, .03, 1); box(p, '#ffa03a', 0, .16, -.65, .4, .32, .03, 1); box(p, '#fff0a0', 0, .16, -.67, .22, .18, .03, 1); } if (lv > 1) for (const y of [.02, 1.1]) box(p, lv > 2 ? '#d8923a' : '#4a4a58', 0, y, -.6, 1.36, .12, .08, 1); box(p, C[2], 0, 1.25, 0, 1, .35, .85, 1); p.bone('#3a3a44', [0, 1.6, 0], [0, 2.8, .1], .24, .2); if (lv > 2) p.bone('#d8923a', [0, 2.1, .03], [0, 2.2, .04], .27); p.bone('#7a4a2a', [.75, .35, -.1], [1.15, .35, -.1], .26, .3); p.bone('#a8703c', [.95, .62, -.1], [1.35, .75, -.1], .06); return p.done(); }
if (k === 'b_barrel') { const p = P(22, 30, 22); p.bone('#9a6a3c', [0, 0, 0], [0, 1.05, 0], .46, .42); for (const [y, r] of [[.2, .47], [.55, .47], [.9, .44]]) for (let i = 0; i < 8; i++) { const a = i / 8 * 3.142, b = (i + 1) / 8 * 3.142; p.bone('#5a5a6a', [Math.cos(a) * r, y, -Math.sin(a) * r], [Math.cos(b) * r, y, -Math.sin(b) * r], .055); } p.ball('#b8844c', 0, 1.08, 0, .42, .42 * DS, .85); p.bone('#7a5230', [-.3, 1.1, 0], [.3, 1.1, 0], .05); return p.done(); }
  if (k === 'b_bunk' || k === 'berth') { // hammocks slung two high between posts. The crew's own look just like the ones you place, and st says how many are asleep in them
    const p = P(30, 36, 26), s = o.side, full = k === 'berth' ? st : 3; for (const z of [-.62, .62]) p.bone('#5a3a26', [s * .3, 0, z], [s * .3, 1.7, z], .07); for (const y of [.5, 1.2]) { for (let i = 0; i < 6; i++) { const a = i / 6 * 1.2 - .6, b = (i + 1) / 6 * 1.2 - .6, q = v => y - .22 * (1 - (v / .6) ** 2); p.quad(y > 1 ? '#d8c8a8' : '#c8b898', [s * .35, q(a) + .12, a], [s * .35, q(b) + .12, b], [-s * .35, q(b), b], [-s * .35, q(a), a], .85 - Math.abs(a) * .2); } if (full > (y > 1 ? 0 : 1)) p.ball('#3a6a9a', 0, y - .1, .05, .26, .16, .5); } return p.done(); }
  if (k === 'b_stove') { const p = P(32, 40, 28); box(p, '#3e3e4a', 0, 0, 0, 1.1, .8, 1, 1); box(p, '#ff8a2a', 0, .15, -.52, .5, .24, .03, 1); box(p, '#5a5a68', 0, .8, 0, 1.2, .08, 1.1, 1); p.bone('#7a7a88', [-.2, .9, 0], [-.2, 1.2, 0], .3, .32); p.ball('#d8a060', -.2, 1.24, 0, .26, .2, .8); p.bone('#4a4a56', [.35, .9, .25], [.35, 2.2, .3], .14); return p.done(); }
  if (k === 'b_coffer') { const p = P(34, 36, 24), W = 1.25, H = .62, Z = .8; box(p, '#7a3a2a', 0, 0, 0, W, H, Z, 1); for (const x of [-.42, .42]) box(p, '#6a6a7c', x, 0, 0, .12, H + .02, Z + .04, 1); box(p, '#e0a83a', 0, H - .1, 0, W + .04, .08, Z + .04, 1);
    if (!st) { box(p, '#8a4632', 0, H, 0, W, .2, Z, 1); box(p, '#96503a', 0, H + .2, 0, W - .04, .12, Z * .6, 1); for (const x of [-.42, .42]) { box(p, '#7c7c90', x, H, 0, .12, .22, Z + .04, 1); box(p, '#7c7c90', x, H + .2, 0, .12, .14, Z * .62, 1); } }
    else { p.quad('#8a4632', [-W / 2, H, Z / 2], [W / 2, H, Z / 2], [W / 2, H + .62, Z / 2 + .16], [-W / 2, H + .62, Z / 2 + .16], .7); for (const x of [-.42, .42]) p.quad('#7c7c90', [x - .06, H, Z / 2 - .02], [x + .06, H, Z / 2 - .02], [x + .06, H + .63, Z / 2 + .13], [x - .06, H + .63, Z / 2 + .13], .85); for (let i = 0; i < 10 + st * 9; i++) p.ball(i % 4 ? '#ffd24a' : '#ffe88a', ((i * 37) % 11 / 11 - .45) * 1.02, H - .06 + st * .05 + (i / 40) * .12 * st, ((i * 53) % 7 / 7 - .45) * .56, .13, .1, .9); }
    box(p, '#ffc23a', 0, H - .3, -Z / 2 - .02, .2, .24, .03, 1); box(p, '#3a2018', 0, H - .24, -Z / 2 - .05, .06, .1, .02, 1); return p.done(); }
  if (k === 'b_butt') { const p = P(28, 34, 24); p.bone('#7a5a3a', [0, 0, 0], [0, 1.25, 0], .5, .46); for (const y of [.25, .95]) for (let i = 0; i < 8; i++) { const a = i / 8 * 3.142, b = (i + 1) / 8 * 3.142; p.bone('#5a6070', [Math.cos(a) * .5, y, -Math.sin(a) * .5], [Math.cos(b) * .5, y, -Math.sin(b) * .5], .055); } p.ball('#3f9fd0', 0, 1.28, 0, .42, .42 * DS, .7); p.ball('#bfe8ff', -.12, 1.3, -.06, .1, .06, 1); return p.done(); }
  if (k === 'b_line') { const s = o.side < 0 ? -1 : 1, p = P(64, 70, 36), wl = -b.dh - .1; box(p, '#6a4a30', 0, .74, 0, .34, .26, .95, 1); for (const [z, a] of [[-.3, 1.25], [.3, 1.6]]) { p.bone('#4a4a58', [0, .8, z], [s * .06, 1.08, z], .08); if (st === 1) continue; /* at sea the rods and lines are drawn live */ if (st) { p.bone('#c8a070', [-s * .3, .85, z], [s * a, 1.6, z * 1.2], .06, .04); p.bone('#f4ecd8', [s * a, 1.6, z * 1.2], [s * (a + .2), wl, z * 1.3], .02); p.ball('#d92a1c', s * (a + .2), wl, z * 1.3, .15, .13); p.ball('#ffffff', s * (a + .2), wl + .11, z * 1.3 - .1, .1, .06, 1); } else p.bone('#c8a070', [s * .05, .8, z], [-s * .12, 2, z], .06, .04); } return p.done(); }
  if (k === 'b_pump') { const p = P(30, 38, 28); box(p, '#6a4430', 0, 0, 0, .9, .2, .9, 1); p.bone('#5a6474', [0, .2, 0], [0, 1.4, 0], .22, .2); p.bone('#8a94a8', [0, 1.3, 0], [0, 1.42, 0], .28); p.bone('#a8703c', [-.7, 1.75, -.1], [.6, 1.4, 0], .07); p.bone('#5a6474', [0, 1, 0], [.5, .85, -.2], .11); return p.done(); }
  if (k === 'b_med') { const p = P(30, 28, 20); box(p, '#f0ead8', 0, 0, 0, .95, .7, .75, 1); box(p, '#d8ccb0', 0, .7, 0, 1, .1, .8, 1); box(p, '#d92a1c', 0, .82, 0, .5, .03, .16, 1); box(p, '#d92a1c', 0, .82, 0, .16, .03, .5, 1); box(p, '#d92a1c', 0, .2, -.39, .34, .12, .02, 1); return p.done(); }
  if (k === 'b_rack') { const p = P(30, 36, 26); box(p, '#6a4430', 0, 0, 0, .5, .16, 1.3, 1); box(p, '#6a4430', .1, 1, 0, .16, .12, 1.3, 1); for (const z of [-.45, -.15, .15, .45]) { p.bone('#d8dce8', [-.1, .3, z], [.12, 1.5, z], .06); p.bone('#c8963a', [-.12, .22, z - .1], [-.08, .32, z + .1], .06); } return p.done(); }
  if (k === 'b_locker') { const p = P(30, 32, 24); box(p, '#5a2a22', 0, 0, 0, 1, 1, .9, 1); box(p, '#4a4a58', 0, .3, -.46, 1.02, .08, .02, 1); box(p, '#4a4a58', 0, .7, -.46, 1.02, .08, .02, 1); box(p, '#ffc23a', 0, .46, -.48, .16, .16, .02, 1); p.bone('#7a4a2a', [-.2, 1, 0], [-.2, 1.4, 0], .2); p.bone('#7a4a2a', [.25, 1, .1], [.25, 1.4, .1], .2); return p.done(); }
  if (k === 'cargo') { const p = P(26, 30, 22), n = st; for (let i = 0; i < n; i++) { const x = (i % 2 - .5) * .55, y = (i >> 1) * .52; box(p, i % 3 ? '#b08a58' : '#9a7a4c', x, y, 0, .5, .5, .6, 1); } if (!n) p.ball('#5a4a38', 0, .02, 0, .3, .1, .3); return p.done(); }
  if (k === 'table') { const p = P(30, 26, 18); box(p, '#7a4a2a', 0, .7, 0, 1.2, .1, .8, 1); for (const [x, z] of [[-.5, -.3], [.5, -.3], [-.5, .3], [.5, .3]]) box(p, '#5a3a26', x, 0, z, .08, .7, .08, 1); p.quad('#e8d8b0', [-.4, .81, -.25], [.4, .81, -.25], [.4, .81, .25], [-.4, .81, .25], 1); p.ball('#ffc23a', .3, .86, .15, .08); return p.done(); }
  if (k === 'bed') { const p = P(30, 24, 16); box(p, '#6a4430', 0, 0, 0, .9, .45, 1.8, 1); box(p, '#a83a3a', 0, .45, .1, .8, .12, 1.4, 1); box(p, '#e8dcc0', 0, .45, -.6, .7, .16, .4, 1); return p.done(); }
  if (k === 'gold') { const p = P(48, 44, 28); box(p, '#8a5228', 0, 0, 0, 1.8, .8, 1, 1); for (const x of [-.6, .6]) box(p, '#c8963a', x, 0, 0, .1, .82, 1.02, 1); p.quad('#9a6232', [-.9, .8, .5], [.9, .8, .5], [.9, 1.6, .7], [-.9, 1.6, .7], .7); box(p, '#ffc23a', 0, .5, -.51, .2, .26, .02, 1); // the lid stands open
    for (let i = 0; i < st * 9; i++) p.ball(i % 4 ? '#ffd24a' : '#ffe88a', ((i * 37) % 11 / 11 - .5) * 1.5, .8 + (i / 36) * .45, ((i * 53) % 7 / 7 - .5) * .75, .16, .12, .9); return p.done(); }
  return null;
}

/* ---------- Gull Cove up close: the wharf, the beach, the tavern, the shipwright, the cave, other crews ---------- */
const NATION = { havana: 'es', santodomingo: 'es', sanjuan: 'es', cartagena: 'es', portobelo: 'es', veracruz: 'es', cadiz: 'es', tortuga: 'fr', lisbon: 'pt', azores: 'pt', salvador: 'pt' }, FLAGC = { es: '#e8c23a', fr: '#f4f4f4', pt: '#3a8a4a', en: '#d92a1c' };
const nationOf = p => NATION[p.id] || 'en';
function coveGeo(g, port = HOME) {
  const wild = !!port.wild, town = !port.home && !wild, { L, B, dh } = g, xw = B / 2 + 3, hq = -Math.min(dh - 1.2, 2), zN = wild ? 3 : L / 2 + 12, pal = town ? PREY[2] : SHIPS[1], zP = -L / 2 - L * .06 - 9 - pal.len * .85, zS = wild ? -3 : zP - pal.len / 2 - 4;
  const c = { town, wild, port, xw, hq, zN, zS, z0: wild ? -Math.max(24, L / 2 + 10) : zS - 12, z1: wild ? 47 : zN + 17, x0: -pal.beam * .8 - 3, x1: xw + 46, pal, zP, flag: town ? FLAGC[nationOf(port)] : '#1a1422' };
  const bend = z => 44 * Math.max(0, (c.z0 + 15 - z) / 15) ** 2 + 40 * Math.max(0, (z - 37) / 11) ** 2; c.far = wild ? z => c.x1 - 2.5 + Math.sin(z * .31) * 1.4 + Math.sin(z * .13 + 2) * 1.6 - bend(z) * .7 : () => c.x1;
  c.edge = town ? () => xw + 5.5   : z => !wild && z > zS - 1 && z < zN + 1 ? xw + 5.4 : wild ? xw - .7 + Math.min(1, Math.abs(z) / 6) * (Math.sin(z * .23 + port.id.length) * .9 + Math.sin(z * .61) * .4) + bend(z) : xw + 5.5 + Math.sin(z * .23) * 1.2 + Math.sin(z * .61) * .5 + 54 * Math.max(0, (zS - 1.5 - z) / 10.5) ** 1.6; // where the sand meets the sea
  c.cliff = wild ? 33 : zN + 3; c.mouth = xw + 24; // the rock wall with the treasure cave in it, or a town's fort wall with its gate
  const R = (x0, x1, z0, z1) => ({ x0: xw + x0, x1: xw + x1, z0, z1 });
  if (wild) { c.blocks = []; c.palms = []; c.doors = [{ k: 'mine', x: c.mouth, z: c.cliff - 1.1, name: port.name2 || '', sign: -1.6 }]; c.spots = [[12, 0], [20, 8], [28, -6]]; }
  else if (!town) {
    c.blocks = [R(15.5, 26.5, .5, 8.5), R(15, 25, -19.3, -8.7), R(30.5, 35.5, -6.5, -1.5), R(31.5, 36.5, 10, 15), R(36, 40, -26, -22), R(10, 12.6, -4.3, -1.7), R(6.5, 10.5, -18.8, -16.6)];
    c.solid = [[3.4, 2.2, 0], [3.6, 1.3, 0], [3.3, 1.3, 0], [3.3, 1.3, 0], [7, .4, 0], [.3, 0, 0], [.5, 0, 0]];
    c.palms = [[8, -10], [9.2, 10], [13, 17], [27.5, -6.5], [29.5, 17.5], [31.5, -15], [13.5, -26], [41, 4], [7.5, zS + 4], [11.5, zN - 4], [40, 18], [25, 20], [22, -24], [42, -12]];
    c.doors = [{ k: 'tavern', x: xw + 21, z: -.6, label: 'ENTER THE TAVERN', name: 'TAVERN', sign: 5.4 }, { k: 'yard', x: xw + 20, z: -20.4, label: 'SHIPWRIGHT', name: 'SHIPWRIGHT', sign: 5.6 }, { k: 'cave', x: c.mouth, z: c.cliff - 1.1, label: 'TREASURE CAVE', name: 'TREASURE CAVE', sign: 3.4 }];
    c.spots = [[3, 2], [3, -12], [2.5, zN - 4], [9, -5.5], [14, 1], [9.5, 4], [21, -2.2], [20, -21.6], [24, c.cliff - 2.4], [29, 4], [18, 12], [33, -9], [12, -14], [3, zS + 4]];
  } else {
    townPlan(c);
    c.doors = [{ k: 'market', x: xw + 13, z: 2.2, label: 'GO TO THE MARKET', name: 'MARKET', sign: 4.2 }, { k: 'tavern', x: xw + 21, z: -16.8, label: 'ENTER THE TAVERN', name: 'TAVERN', sign: 5.4 }, { k: 'yard', x: xw + 12, z: -32.4, label: 'SHIPWRIGHT', name: 'SHIPWRIGHT', sign: 5.6 }, { k: 'governor', x: xw + 30, z: -1.4, label: 'SEE THE GOVERNOR', name: 'GOVERNOR', sign: 6.6 }];
    c.spots = [[3, 2], [3, -12], [2.5, zN - 4], [10, -4], [13, 0], [20, -18.5], [12, -33.5], [30, -3], [22, 10], [29, 12], [38, 0], [28, -22], [18, 1], [3, zS + 4], [24, c.cliff - 2.4]];
  }
  if (!wild) c.inn = innGeo(c);
  hillPlan(c); c.gy = (x, z) => hq + (z > c.cliff + 20 ? 0 : c.up(x, Math.min(z, c.cliff)));
  c.palms = c.palms.map(([a, z]) => [xw + a, z]).filter(([x, z]) => z < c.cliff - 2 && (town || x > c.edge(z) + 2) && !steepAt(c, x, z));
  c.spots = c.spots.map(([x, z]) => [xw + x, Math.min(z, c.cliff - 2.4)]);
  c.wharfJunk = wild ? [] : [['barrel', xw + 4.4, 7], ['barrel', xw + 4.3, 8.1], ['crate', xw + 4.2, -8.5], ['barrel', xw + 4.6, -24], ['crate', xw + 4.3, zN - 3]].filter(([, , z]) => z < zN - 1 && z > zS + 1);
  // what grows and lies about: trees to fell, rocks to break, ore to dig. The same spots every visit
  { const R = rng(port.id.split('').reduce((a, q) => a * 31 + q.charCodeAt(0) | 0, 7)), grow = port.grow || (town ? { tree: 3, rock: 2, bush: 2 } : { palm: 3, tree: 5, rock: 5, bush: 3, drift: 3, ore: 1, flax: 2 }), N = c.nodes = [], doors = c.doors;
    for (const k in grow) for (let q = 0; q < grow[k]; q++) for (let t = 0; t < 60; t++) { const beach = k === 'drift' || k === 'palm' && R() < .6, x = xw + (beach ? 7.2 + R() * 5 : (town ? 17 : 14.5) + R() * (town ? 26 : 28)), z = lerp(c.z0 + 3, c.cliff - 3, R()); if (Math.abs(z) < 2.4 && x < xw + 15 || town && c.road(x, z) < .9) continue; if (!town && x < c.edge(z) + 3) continue; if (wild && ( x > c.far(z) - 3.5 || Math.abs(x - c.mouth) < 9 && z > c.cliff - 7)) continue;
      if (N.some(n => Math.hypot(n.x - x, n.z - z) < 2.9) || c.blocks.some(b => x > b.x0 - 1.8 && x < b.x1 + 1.8 && z > b.z0 - 3 && z < b.z1 + 1.8) || c.palms.some(([a, b]) => Math.hypot(a - x, b - z) < 2.2) || doors.some(d => Math.hypot(d.x - x, d.z - z) < 4) || c.spots.some(([a, b]) => Math.hypot(a - x, b - z) < 1.8) || c.wharfJunk.some(([, a, b]) => Math.hypot(a - x, b - z) < 2) || Math.hypot(xw + 23.6 - x, -17.4 - z) < 3 || Math.hypot(xw + 24 - x, -1.2 - z) < 3 || [-1.2, 0, 1.2].some(q => steepAt(c, x + q, z)) || c.way(x, z) < 1.7) continue; N.push({ k, x, z, i: N.length, v: R() * 3 | 0 }); break; }
    c.bits = []; if (wild) { c.room = caveGeo(c); for (const n of c.room.nodes) { n.i = 200 + N.length; N.push(n); } let q = 0; for (const k in port.bits) for (let n = 0; n < port.bits[k]; n++) for (let t = 0; t < 60; t++) { const r = BITS[k][0], z = lerp(c.z0 + 5, c.cliff - 4, R()), x = xw + 5 + R() * 36; if (x < c.edge(z) + 2.5 + r || x > c.far(z) - 3 - r || Math.abs(z) < 2.6 + r && x < xw + 15 || N.some(o => !o.cave && Math.hypot(o.x - x, o.z - z) < 2 + r) || c.bits.some(o => Math.hypot(o[1] - x, o[2] - z) < 1.6 + r + BITS[o[0]][0]) || Math.abs(x - c.mouth) < 7 && z > c.cliff - 8 || Math.abs(x - c.mouth) < 2.5 + r && z > c.cliff - 16 || steepAt(c, x, z) || r && c.way(x, z) < 1.3 + r) continue; c.bits.push([k, x, z, q++]); break; } } }
  c.h = (x, z) => { // standing height ashore, or null
    if (c.inn && z > c.cliff + 20) return c.inn.h(x, z);
    if (c.room && z > c.cliff + 20) { if (!(c.room.inside(x, z) > .35) || c.room.block?.(x, z) || c.nodes.some(n => n.cave && Math.hypot(x - n.x, z - n.z) < .65)) return null; return hq; } if (wild && x > c.far(z) - 1) return null; for (const [k, a, b] of c.bits) if (BITS[k][0] && Math.hypot(x - a, z - b) < BITS[k][0] + .15) return null;
    if (z < c.z0 + 1 || z > c.cliff - (Math.abs(x - c.mouth) < 1.4 && !town ? .6 : wild && Math.abs(x - c.mouth) < 9 ? 3.4 : 2) || x > c.x1 - 1.5) return null;
    if (Math.abs(z) < .55 && x >= g.hw(z) && x < xw + .5) return lerp(0, hq, Math.min(1, (x - g.hw(z)) / (xw + .2 - g.hw(z)))); // the gangplank
    const onWharf = !wild && x >= xw + .3 && x < Math.max(xw + 5.6, c.edge(z) + .5) && z > zS + .3 && z < zN - .3; if (!onWharf && x < c.edge(z) + .4) return null;
    for (const b of c.blocks) if (x > b.x0 - .3 && x < b.x1 + .3 && z > b.z0 - .3 && z < b.z1 + .3) return null;
    for (const [px, pz] of c.palms) if (Math.hypot(x - px, z - pz) < .7) return null; for (const n of c.nodes) if (Math.hypot(x - n.x, z - n.z) < .65) return null;
    for (const [, px, pz] of c.wharfJunk) if (Math.hypot(x - px, z - pz) < .75) return null;
    return c.gy(x, z);
  };
  return c;
}
function palm(p, x, z, h0, R) { const h = 5 + R() * 2.5, lx = x + (R() - .5) * 2, lz = z + (R() - .5) * 1.2; p.bone('#8a6a48', [x, h0, z], [(x + lx) / 2 + .3, h0 + h * .55, (z + lz) / 2], .26, .2); p.bone('#8a6a48', [(x + lx) / 2 + .3, h0 + h * .55, (z + lz) / 2], [lx, h0 + h, lz], .2, .16);
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + R(); p.bone(k % 2 ? '#3f8a3a' : '#4fa040', [lx, h0 + h, lz], [lx + Math.cos(a) * 2.6, h0 + h - .9, lz + Math.sin(a) * 2.1], .32, .1); } p.ball('#6a4a2a', lx + .2, h0 + h - .3, lz - .2, .22); }
function hut(p, x, z, w, d, h, h0, wall, roof, stilts) {
  if (stilts) for (const a of [-1, 1]) for (const b of [-1, 1]) p.bone('#6a4a30', [x + a * w * .42, h0, z + b * d * .42], [x + a * w * .42, h0 + stilts, z + b * d * .42], .12);
  const o = { w, d, h, rise: d * .32, wall, roof, tw: 23, posts: TIMBER, shingle: stilts ? 1 : 0 }, py = p.py; p.py += h0 + (stilts || 0); p.tv = 23; box(p, wall, 0, 0, 0, w, h, d, 1); p.tv = 0; for (const s of [-1, 1]) box(p, TIMBER, s * (w / 2 - .12), 0, -d / 2 - .05, .26, h, .08, 1);
  if (stilts) { box(p, '#3a2a26', .5, 0, -d / 2 - .05, .9, 1.7, .06, 1); pane(p, -1.1, .7, -d / 2, { w: .6, h: .7 }); p.tv = 26; box(p, '#8a6844', 0, -.12, -d / 2 - .4, w, .14, .8, 1); p.tv = 0; for (let i = 0; i < 3; i++) box(p, '#7a5a3a', .5, -.35 - i * .3, -d / 2 - .9 - i * .25, .9, .1, .25, 1); } else door(p, 0, -d / 2, { w: 1.3 }); roofOn(p, o); if (!stilts) chimney(p, w * .32, h + d * .24, -.4); p.py = py;
}
// the ground layer: sea wall, sand, grass, the wharf and a friend's ship tied up astern of yours
function coveGround(g, c, slow) {
  const soil = c.port.soil || ['#e8d098', '#5a9a44', '#c8ac78'], { xw, hq } = c, W = Math.ceil((c.x1 - c.x0 + (c.wild ? 3 : 0)) * PPM), oy = Math.ceil((c.z1 * DS + 8 * DC) * PPM + 20), H = Math.ceil(oy + (-c.z0 * DS + (g.dh + 1) * DC) * PPM + 10), p = new Pix(W, H, PPM, -c.x0 * PPM, oy, DP), R = rng(21), dh = g.dh;
  if (c.wild) for (let z = c.z0; z < c.z1; z += .5) { const e0 = c.edge(z), e1 = c.edge(z + .5), f0 = c.far(z), f1 = c.far(z + .5); if (f0 - e0 < 1 || f1 - e1 < 1) continue; const lawn = q => 13.5 + Math.sin(q * .4) * 1.5; p.fix = 230; p.tv = 5; p.quad(soil[0], [e0, hq - .05, z], [f0, hq - .05, z], [f1, hq - .05, z + .5], [e1, hq - .05, z + .5], .7); const g0 = e0 + lawn(z), g1 = e1 + lawn(z + .5), h0 = f0 - 5 - Math.sin(z * .5), h1 = f1 - 5 - Math.sin(z * .5 + .25); if (h0 > g0 && h1 > g1 && z > c.z0 + 7) { p.fix = 231; p.tv = 6; p.quad(soil[1], [g0, hq - .02, z], [h0, hq - .02, z], [h1, hq - .02, z + .5], [g1, hq - .02, z + .5], .7); } p.tv = 0; p.fix = 0; }
  else for (let z = c.z0; z < c.z1; z += 1) { const e0 = c.edge(z), e1 = c.edge(z + 1), wv = c.town ? 0 : 1.5, lawn = (q, e) => Math.max(xw + 13 + Math.sin(q * .4) * wv, c.town ? 0 : e + 5.5 + Math.sin(q * 1.3) * .5), g0 = lawn(z, e0), g1 = lawn(z + 1, e1); if (e0 > c.x1 && e1 > c.x1) continue;
    p.fix = 230; p.tv = c.town ? 8 : 5; p.quad(c.town ? '#96704a' : soil[0], [e0, hq - .05, z], [c.x1, hq - .05, z], [c.x1, hq - .05, z + 1], [e1, hq - .05, z + 1], .7); p.fix = 231; p.tv = 6; p.quad(c.town ? '#bcae90' : soil[1], [g0, hq - .02, z], [c.x1, hq - .02, z], [c.x1, hq - .02, z + 1], [g1, hq - .02, z + 1], .7); p.tv = 0;
    p.fix = 232; if (c.town) p.quad('#5a3e2a', [e0 - .8, -dh, z], [e0, hq - .05, z], [e1, hq - .05, z + 1], [e1 - .8, -dh, z + 1], .5); p.fix = 0; }
  if (c.wild) for (let i = 0; i < 420; i++) { const x = xw + 14.5 + R() * (c.x1 - xw - 15), z = lerp(c.z0 + 1, c.cliff - .5, R()), q = i % 9, bare = c.port.bare, tf = c.port.tuft || ['#4a8a3a', '#6ab050', '#3f7a34']; if (x < c.edge(z) + 13 || x > c.far(z) - 6) continue; if (q < 6) for (let k = 0; k < 3; k++) p.bone(bare ? '#7a6a4a' : tf[k], [x + k * .14, hq, z], [x + k * .2 - .05, hq + .28 + R() * .2, z], .05); else if (q < 8 && !bare) p.ball(['#fff4d0', '#ffd24a', '#f08aa0', '#b8a8f0'][R() * 4 | 0], x, hq + .16, z, .1, .1, .95); else p.ball(bare ? '#4a4044' : '#8a8a80', x, hq + .05, z, .14 + R() * .12); }
  // the wharf, on pilings
  if (!c.wild) { p.tv = 8; p.quad('#a87e52', [xw, hq, c.zS], [xw + 5.5, hq, c.zS], [xw + 5.5, hq, c.zN], [xw, hq, c.zN], .72); p.tv = 0; p.quad('#7a5638', [xw, hq, c.zS], [xw + 5.5, hq, c.zS], [xw + 5.5, -dh, c.zS], [xw, -dh, c.zS], .5);
  p.bone('#6a4830', [xw + .12, hq + .06, c.zS], [xw + .12, hq + .06, c.zN], .16); p.bone('#7a5638', [xw + 5.4, hq + .03, c.zS], [xw + 5.4, hq + .03, c.zN], .1); // the beams that frame it
  for (let z = c.zS + .4; z < c.zN; z += 2.5) { p.bone('#5a3a26', [xw + .2, -dh, z], [xw + .2, hq + .5, z], .2); p.ball('#4a3020', xw + .2, hq + .5, z, .2, .2 * DS, .6); } }
  const tq = new Pix(Math.ceil((xw + 1.8) * PPM), Math.ceil(g.L * DS * PPM) + 60, PPM, 0, Math.ceil(g.L * DS * PPM / 2) + 30, DP); for (const z of c.wild ? [1.8, -1.8] : [g.L * .34, -g.L * .34]) { const hx = g.hw(z); p.bone('#6a4a30', [xw + .75, hq, z], [xw + .75, hq + .55, z], .22); p.ball('#d8b888', xw + .75, hq + .3, z, .3, .14, .9); for (let k = 0; k < 8; k++) { const a = k / 8, b = (k + 1) / 8, Y = t => lerp(.1, hq + .35, t) - Math.sin(t * 3.14) * .5; tq.bone('#d8b888', [lerp(hx, xw + .75, a), Y(a), z], [lerp(hx, xw + .75, b), Y(b), z], .06); } } // your mooring lines
  // the gangplank from your entry port
  tq.tv = 7; tq.quad('#b08a5a', [g.hw(-.55), -.05, -.55], [xw + .3, hq, -.55], [xw + .3, hq, .55], [g.hw(.55), -.05, .55], .74); tq.tv = 0; for (let k = 0; k < tq.c.length; k++) if (tq.tg[k] === 7) { const q = (k % tq.w) / PPM * 3.3; tq.c[k] = shade(tq.c[k], q % 1 < .14 ? .72 : 1 + (hash(Math.floor(q)) - .5) * .12); } for (const s of [-.55, .55]) tq.bone('#5a3a26', [g.hw(s) + .2, .9, s], [xw + .3, hq + .9, s], .05); const tie = tq.done();
  if (c.town) { // the town's fort wall, with a gate, guns on top and the town's flag
    p.fix = 234; p.tv = 24; p.quad('#8a8074', [xw + 4.7, -dh, c.z0], [c.x1, -dh, c.z0], [c.x1, hq - .05, c.z0], [xw + 5.5, hq - .05, c.z0], .42);
    const zc = c.cliff, cx = c.mouth; p.fix = 233; p.quad('#b0a898', [xw + 5, hq, zc], [c.x1, hq, zc], [c.x1, hq + 4.5, zc], [xw + 5, hq + 4.5, zc], .7); p.tv = 0; p.quad('#c8c0b0', [xw + 5, hq + 4.5, zc], [c.x1, hq + 4.5, zc], [c.x1, hq + 4.5, zc + 3], [xw + 5, hq + 4.5, zc + 3], .7); p.fix = 0; p.tv = 26; box(p, '#d8d0bc', (xw + 5 + c.x1) / 2, hq + 4.1, zc - .1, c.x1 - xw - 5, .3, .3, 1); p.tv = 24; for (let x = xw + 10; x < c.x1; x += 7) if (Math.abs(x - cx) > 4) box(p, '#a49c8c', x + 2.4, hq, zc - .4, 1.1, 3.6, .8, 1); for (const s of [-1, 1]) { p.tv = 24; box(p, '#bcb4a2', cx + s * 3, hq, zc - .5, 2.4, 5.4, 2.4, 1); p.tv = 0; for (const a of [-.8, 0, .8]) box(p, '#ccc4b2', cx + s * 3 + a, hq + 5.4, zc - 1.5, .5, .6, .4, 1); box(p, '#2a2434', cx + s * 3, hq + 2.6, zc - 1.73, .3, 1, .04, 1); } p.tv = 0; p.ball('#2a2026', cx, hq + 2.7, zc - .06, 1.6, 1.4 * DC, .1);
    for (let x = xw + 5.4; x < c.x1; x += 1.6) box(p, '#b8b0a0', x, hq + 4.5, zc + .3, .8, .7, .6, 1); for (let x = xw + 9; x < c.x1 - 2; x += 7) if (Math.abs(x - cx) > 3) p.bone('#4a4a58', [x, hq + 4.9, zc + .6], [x, hq + 4.6, zc - .6], .22);
    p.quad('#2a2026', [cx - 1.6, hq, zc - .05], [cx + 1.6, hq, zc - .05], [cx + 1.6, hq + 2.8, zc - .05], [cx - 1.6, hq + 2.8, zc - .05], .1); for (let x = cx - 1.4; x <= cx + 1.4; x += .5) p.bone('#5a5a68', [x, hq, zc - .1], [x, hq + 2.7, zc - .1], .05);
    p.bone('#5a3a26', [cx + 6, hq + 4.5, zc + 1], [cx + 6, hq + 10, zc + 1], .1); p.quad(c.flag, [cx + 6, hq + 10, zc + 1], [cx + 8.6, hq + 9.9, zc + 1], [cx + 8.6, hq + 8.3, zc + 1], [cx + 6, hq + 8.4, zc + 1], .6);
  } else {
  // the rock wall at the head of the cove, with the treasure cave
    const zc = c.cliff, cx = c.mouth, [ca, cb, cc] = c.wild ? [c.port.cave[0], c.port.soil[2], c.port.cave[1]] : ['#8a7a6e', '#a8988a', '#9a8a7a']; for (let x = xw + 5; x < (c.wild ? 0 : c.x1); x += 1.5) { const t = 5 + Math.sin(x * .7) * 1.2 + R() * 1.4; p.quad(ca, [x, hq, zc], [x + 1.6, hq, zc], [x + 1.6, hq + t, zc], [x, hq + t + .5, zc], .5 + R() * .12); p.quad(cb, [x, hq + t + .5, zc], [x + 1.6, hq + t, zc], [x + 1.6, hq + t, zc + 4], [x, hq + t + .5, zc + 4], .8); }
    for (let i = 0; i < (c.wild ? 0 : 18); i++) { const x = xw + 7 + R() * 38; if (Math.abs(x - cx) > 2.6) p.ball(i % 3 ? ca : cc, x, hq + R() * 1.2, zc - .3 - R() * .6, .6 + R() * .9); }
    if (!c.wild) { p.quad('#1a1218', [cx - 1.5, hq, zc - .05], [cx + 1.5, hq, zc - .05], [cx + 1.2, hq + 2.6, zc - .05], [cx - 1.2, hq + 2.6, zc - .05], .1); p.ball('#1a1218', cx, hq + 2.5, zc - .06, 1.2, 1.2 * DC, .1);
    for (let i = 0; i < 6; i++) p.ball('#ffd24a', cx - .8 + R() * 1.6, hq + .1 + R() * .3, zc - .1, .14, .14, .95); for (const s of [-1, 1]) { p.bone('#5a3a26', [cx + s * 2, hq, zc - .3], [cx + s * 2, hq + 1.9, zc - .3], .08); p.ball('#ff8a2a', cx + s * 2, hq + 2.05, zc - .3, .2); } }
  }
  // a friend's schooner, tied up astern of you
  if (!c.wild) { const pg = shipGeo(c.pal, c.town ? 1.05 : 1.18); p.pz = c.zP; drawHull(p, pg, -pg.L / 2, pg.L / 2); drawStairs(p, pg); drawQrail(p, pg); p.pz = 0;
  for (const z of pg.masts) { p.bone('#7a5238', [0, 0, z + c.zP], [0, pg.mastH * .8, z + c.zP], .2); p.bone(c.pal.sail, [-pg.B * .44, pg.mastH * .5, z + c.zP - .2], [pg.B * .44, pg.mastH * .5, z + c.zP - .2], .2); }
  p.quad(c.flag, [0, pg.mastH * .8, pg.masts[0] + c.zP], [1.5, pg.mastH * .8 - .1, pg.masts[0] + c.zP], [1.5, pg.mastH * .8 - 1, pg.masts[0] + c.zP], [0, pg.mastH * .8 - .9, pg.masts[0] + c.zP], .3); }
  // speckle the sand and grass, and the wharf's planks
  if (!c.wild) surface(p); const { w, h, tg } = p, land = new Uint8Array(w * h), zb = p.oy - hq * DC * PPM; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x, t = tg[k]; if (!t || t === 4 || t >= 20) continue; if (t === 5 || t === 6 || t === 8) land[k] = 1; if (c.town && t === 6) { p.c[k] = street(x, y, (x + .5 - p.ox) / PPM, (zb - y) / (PPM * DS), c, xw + 13); continue; } if (t < 4) { const xm = (x + .5 - p.ox) / PPM; if (Math.floor(xm / .3) !== Math.floor((xm - .1) / .3)) p.c[k] = shade(p.c[k], .72); continue; } const r = hash(x * 7919 + y * 104729);
    if (t === 8) { const zm = (p.oy - y) / (PPM * DS), xm = (x + .5 - p.ox) / PPM, row = Math.floor(zm / .42), part = zm / .42 - row, off = hash(row * 31 + 7) * 3.2, seg = Math.floor((xm + off) / 3.2), sx = (xm + off) / 3.2 - seg, j = part < .2 || sx < .035; p.c[k] = shade(p.c[k], j ? .68 : (part > .8 ? 1.08 : 1) * (.93 + hash(row * 131 + seg * 17) * .15) * ((sx > .06 && sx < .1) && part > .45 && part < .7 ? .75 : 1) * (r < .05 ? .9 : 1)); } // boards laid across the pier, with nails
    else if (t === 5) p.c[k] = shade(p.c[k], r < .08 ? .86 : r > .96 ? 1.08 : 1); else if (t === 6) p.c[k] = shade(p.c[k], r < .15 ? .82 : r > .9 ? 1.12 : 1);
    else { const xm = (x + .5 - p.ox) / PPM; p.c[k] = shade(p.c[k], ((xm * 3.3) % 1 + 1) % 1 < .14 ? .72 : 1 + (hash(Math.floor(xm * 3.3)) - .5) * .12); } }
  const dark = c.wild ? null : castShadows(p, c, land); const lift = c.town ? [] : liftGround(p, c, zb), end = () => { p.keep = 1; const out = p.done(!c.wild); out.tie = tie; out.dark = dark; c.dockL = g.L / 2; out.finish = function* () { out.surf = yield* SURF.build(p, c, out); if (!c.wild) { const u = out.cv.getContext('2d'); u.globalCompositeOperation = 'destination-over'; const X = m => Math.round(p.ox + m * PPM), Y = z => Math.round(zb - z * DS * PPM), lap = (x, y0, y1) => { for (let i = 0; i < 3; i++) { u.fillStyle = 'rgba(12,14,44,.17)'; u.fillRect(x - 3 - i * 3, y0 + i * 2, 6 + i * 3 + 4, y1 - y0); } }; lap(X(xw), Y(c.zN) + 8, Y(c.zS) + 16); if (c.town) { lap(X(xw + 4.7), Y(c.z1) + 10, Y(c.zN)); lap(X(xw + 4.7), Y(c.zS) + 16, Y(c.z0) + 14); } u.globalCompositeOperation = 'source-over'; } }; return out; }; if (slow) return { lift, end }; for (const _ of lift); const o = end(); for (const _ of o.finish()); return o;
}
// buildings, palms and props ashore, each a sprite for depth sorting (built at ground level 0, drawn at the cove's ground height)
function coveProps(g, c) {
  const { xw } = c, hq = 0, R = rng(33), list = [], add = (x, z, front, mk) => { const p = new Pix(mk.w, mk.h, PPM, mk.w / 2, mk.oy, DP); mk.f(p); surface(p); list.push({ x, z, key: front, h: c.hq, spr: p.done() }); };
  add(xw + 21, 4.5, .5, { w: 140, h: 120, oy: 80, f: p => { hut(p, 0, 0, 10, 7, 3.4, hq, '#c8a878', '#8a3a2a'); for (const x of [-3.2, 3.2]) box(p, '#ffd27a', x, hq + 1.4, -3.53, 1.2, .9, .04, 1); box(p, '#5a3a26', 0, hq + 3.3, -3.6, 4.4, 1.1, .12, 1); box(p, '#6a4430', -3.5, hq, -4.2, 1.6, .5, .5, 1); for (const s of [-1, 1]) p.ball('#9a6a3c', -3.5 + s * 1.2, hq + .4, -4.4, .32); } });
  add(xw + 20, -14, -19.3, { w: 150, h: 120, oy: 86, f: p => { for (const a of [-1, 1]) for (const b of [-1, 1]) p.bone('#6a4a30', [a * 4.6, hq, b * 4.8], [a * 4.6, hq + 3, b * 4.8], .16); p.quad('#4a3a38', [-4.6, 0, 1], [4.6, 0, 1], [4.6, 3.6, 1], [-4.6, 3.6, 1], .14); roofOn(p, { w: 9.6, d: 10, h: 3.6, rise: 1.3, roof: '#8a7862', shingle: 1 });
    for (let i = -3; i <= 3; i++) { p.bone('#c8a070', [-1.4, hq + .3, i * 1.1], [1.4, hq + .3, i * 1.1], .1); p.bone('#a8784c', [-1.4, hq + .3, i * 1.1], [-1.9, hq + 2, i * 1.1], .1); p.bone('#a8784c', [1.4, hq + .3, i * 1.1], [1.9, hq + 2, i * 1.1], .1); }
    for (let i = 0; i < 4; i++) box(p, '#b08a58', 3.6, hq + i * .3, -3.6, .5, .3, 3, 1); box(p, '#6a4a30', -3.4, hq, -3.8, 1.6, .9, .7, 1); } });
  add(xw + 33, -4, -6.5, { w: 70, h: 80, oy: 56, f: p => hut(p, 0, 0, 4.2, 4, 2.3, hq, '#a07850', '#c8a060', 1) });
  add(xw + 34, 12.5, 10, { w: 70, h: 80, oy: 56, f: p => hut(p, 0, 0, 4.2, 4, 2.3, hq, '#8a6a48', '#b08a50', 1) });
  add(xw + 38, -24, -26, { w: 50, h: 110, oy: 96, f: p => { for (const a of [-1, 1]) for (const b of [-1, 1]) p.bone('#6a4a30', [a * 1.5, hq, b * 1.5], [a * 1.1, hq + 7, b * 1.1], .14); box(p, '#8a6a48', 0, hq + 7, 0, 3, .3, 3, 1); box(p, '#a07850', 0, hq + 7.3, -1.45, 3, .7, .1, 1); p.bone('#5a3a26', [1, hq + 7.3, 1], [1, hq + 10.5, 1], .07); p.quad('#1a1422', [1, hq + 10.5, 1], [2.8, hq + 10.4, 1], [2.8, hq + 9.3, 1], [1, hq + 9.4, 1], .3); p.ball('#f4f4f4', 1.9, hq + 9.9, .95, .22, .22, .95); } });
  add(xw + 11.3, -3, -4.3, { w: 44, h: 30, oy: 18, f: p => { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; p.bone('#5a3a26', [Math.cos(a) * .7, hq + .1, Math.sin(a) * .5], [-Math.cos(a) * .2, hq + .4, -Math.sin(a) * .2], .1); } for (const s of [-1, 1]) p.bone('#7a5238', [s * 1.6 - .5, hq + .2, -1.2], [s * 1.6 + .5, hq + .2, 1.2], .22); } });
  add(xw + 8.5, -17.7, -18.8, { w: 50, h: 30, oy: 18, f: p => { for (let i = 0; i < 6; i++) { const a = i / 6 * 2 - 1, b = (i + 1) / 6 * 2 - 1, wa = hullW(a, 1.6), wb = hullW(b, 1.6); for (const s of [-1, 1]) p.quad('#6a8aa0', [s * wa * .8, hq, a * 2], [s * wb * .8, hq, b * 2], [s * wb, hq + .5, b * 2], [s * wa, hq + .5, a * 2], s < 0 ? .7 : .4); p.quad('#5a4030', [-wa + .1, hq + .2, a * 2], [wa - .1, hq + .2, a * 2], [wb - .1, hq + .2, b * 2], [-wb + .1, hq + .2, b * 2], .5); } p.bone('#c8a070', [-.9, hq + .4, .3], [1.6, hq + .7, -.4], .06); } });
  for (const [x, z] of c.palms) add(x, z, z, { w: 80, h: 110, oy: 96, f: p => palm(p, 0, 0, hq, R) });
  for (const [k, x, z] of c.wharfJunk) list.push({ x, z, key: z, h: c.hq, spr: itemPix(k, g, {}) });
  for (const [x, z] of [[xw + 5.2, c.zN - 1], [xw + 14.2, -1.6], [xw + 6, c.zS + 1]]) add(x, z, z, { w: 34, h: 100, oy: 90, f: p => { p.bone('#5a3a26', [0, hq, 0], [0, hq + 7.5, 0], .08); p.quad('#1a1422', [0, hq + 7.5, 0], [2.2, hq + 7.4, 0], [2.2, hq + 6, 0], [0, hq + 6.1, 0], .3); p.ball('#f4f4f4', 1.1, hq + 6.8, -.05, .28, .28, .95); for (const s of [-1, 1]) p.bone('#f4f4f4', [1.1 - .3, hq + 6.45, -.05], [1.1 + .3 * s, hq + 6.25 - .2 * s, -.05], .06); } });
  return list;
}

const sceneProps = (g, c) => { const l = c.wild ? wildProps(g, c) : c.town ? townProps(g, c) : coveProps(g, c); for (const o of l) o.h += c.gy(o.x, o.z) - c.hq; return l; };
// things to gather, whole or used up. v: one of three shapes
const CAVEORE = { copper: ['#5e6a62', '#f0904a', '#ffd0a0'], vein: ['#54505c', '#c86a4a', '#e8ecf8'], moon: ['#4a4a62', '#8fd0ff', '#eafaff'] };
function nodePix(k, v, gone) {
  if (k === 'giant') { const R = rng(v * 7 + 3), p = new Pix(130, gone ? 60 : 190, PPM, 65, gone ? 40 : 168, DP), C = ['#6a4a30', '#5a3e28', '#7a5838']; for (let i = 0; i < 5; i++) p.bone(C[i % 3], [-.8 + i * .4, 0, -Math.sin(i / 4 * 3.14) * .5], [-.6 + i * .3, gone ? 1 : 9, 0], .5, .42); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; p.bone(C[i % 3], [Math.cos(a) * .7, .5, Math.sin(a) * .5], [Math.cos(a) * 2, 0, Math.sin(a) * 1.4], .35, .1); } if (gone) p.ball('#d8b078', 0, 1.1, 0, 1, .7, .85); else { const g = ['#1f5226', '#2a6630', '#357a3a', '#24592a']; for (let i = 0; i < 90; i++) { const a = R() * 6.283, t = R(), r = 4.2 * Math.sin(.4 + t * 2.4); p.ball(t > .6 ? ['#4a9444', '#3a8038'][i & 1] : g[i % 4], Math.cos(a) * r, 8 + t * 6, -Math.abs(Math.sin(a)) * r * .8, .9 + R() * .5); } } return p.done(); }
  const R = rng(v * 97 + k.length * 13 + 5), big = k === 'tree' || k === 'palm', p = new Pix(big ? 90 : 44, big && !gone ? 120 : 44, PPM, big ? 45 : 22, big && !gone ? 104 : 30, DP), rockC = ['#8a8078', '#7a726c', '#9a9086'];
  if (k === 'tree') { p.bone('#6a4a30', [0, 0, 0], [0, gone ? .6 : 3.4, 0], .42, gone ? .4 : .3); for (const s of [-1, 1]) p.bone('#5a3e28', [0, .15, 0], [s * .7, 0, -.25], .18, .08); if (gone) p.ball('#d8b078', 0, .62, 0, .4, .4 * DS, .85); else { const g = ['#2f7034', '#3a8038', '#4a9440', '#357a3a']; for (let i = 0; i < 9; i++) { const a = i * 2.4 + v, r = .3 + R() * 1.2; p.ball(g[i % 4], Math.cos(a) * r, 3.6 + R() * 1.9, Math.sin(a) * r * .8, 1 + R() * .35); } for (let i = 0; i < 46; i++) { const a = R() * 6.283, t = R(), y = 3.1 + t * 3.7, r = 2 * Math.sin(.5 + t * 2.3) * (.75 + R() * .35); p.ball(t > .6 ? ['#5aa84a', '#4a9440', '#6ab854'][i % 3] : g[i % 4], Math.cos(a) * r, y, -Math.abs(Math.sin(a) * r * .9), .3 + R() * .22); } } }
  else if (k === 'palm') { if (gone) { p.bone('#8a6a48', [0, 0, 0], [.1, .6, 0], .28, .25); p.ball('#d8b888', .1, .62, 0, .25, .25 * DS, .85); } else palm(p, 0, 0, 0, R); }
  else if (CAVEORE[k]) { const [a, b, hi] = CAVEORE[k]; if (gone) for (let i = 0; i < 7; i++) p.ball(a, (R() - .5) * 1.5, .06, (R() - .5) * 1, .1 + R() * .12); else { for (let i = 0; i < 7; i++) p.ball(a, (R() - .5) * 1.1, .25 + R() * .5, (R() - .5) * .7, .4 + R() * .3); if (k === 'moon') for (let i = 0; i < 9; i++) { const x = (i - 4) * .2; p.bone(i % 3 ? b : hi, [x, .4, -.4 - R() * .2], [x * 1.9, 1.1 + R() * 1, -.4], .19, .05); } else for (let i = 0; i < 15; i++) { const x = (R() - .5) * 1.5, y = .3 + R() * .85; p.ball(i % 3 ? b : hi, x, y, -.5 - (1.15 - y) * .5, .13 + R() * .1, undefined, .95); } } }
  else if (k === 'rock' || k === 'ore') { if (gone) for (let i = 0; i < 7; i++) p.ball(rockC[i % 3], (R() - .5) * 1.5, .06, (R() - .5) * 1, .1 + R() * .12); else { for (let i = 0; i < 7; i++) p.ball(k === 'ore' ? ['#7a5a50', '#8a6458', '#6a4e48'][i % 3] : rockC[i % 3], (R() - .5) * 1.1, .25 + R() * .55, (R() - .5) * .7, .42 + R() * .32); if (k === 'ore') for (let i = 0; i < 14; i++) { const x = (R() - .5) * 1.5, y = .35 + R() * .8; p.ball(i % 3 ? '#e8883a' : '#ffd08a', x, y, -.5 - (1.15 - y) * .5, .11 + R() * .08, undefined, .95); } } }
  else if (k === 'flax') { for (let i = 0; i < 13; i++) { const x = (R() - .5) * 1.3, z = (R() - .5) * .9, h = gone ? .25 : 1 + R() * .5; p.bone('#7a9a4a', [x, 0, z], [x + (R() - .5) * .25, h, z], .05); if (!gone) p.ball(i % 3 ? '#f4f0ff' : '#a8b8f0', x, h + .08, z, .12, .12, .95); } }
  else if (k === 'bush') { for (let i = 0; i < 8; i++) p.ball(['#3a7a34', '#4a8a3a', '#2f6a30'][i % 3], (R() - .5) * 1.2, .35 + R() * .45, (R() - .5) * .8, .38 + R() * .15); if (!gone) for (let i = 0; i < 10; i++) p.ball(i % 2 ? '#ff7a3a' : '#e83a3a', (R() - .5) * 1.4, .4 + R() * .7, -.55 - R() * .1, .11, undefined, .9); }
  else if (k === 'drift') { if (gone) p.bone('#9a8468', [-.3, .05, 0], [.3, .05, .1], .07); else for (let i = 0; i < 4; i++) p.bone(['#a08a6c', '#b49c7c', '#8a765a'][i % 3], [-.9 + R() * .3, .1 + i * .12, -.4 + i * .22], [.7 + R() * .3, .15 + i * .12, -.2 + i * .15], .15, .1); }
  return p.done();
}

/* ---------- walking: a grid of where you can stand, and a path finder ---------- */
// one grid for the main deck and the shore, one for the lower deck; the stairs are in both, at the same heights
/* A wall that rises towards the stern hides whatever stands just forward of it, so nobody walks into that strip: the front of the quarterdeck with its rail, and the cabin wall below. The way through the middle stays open */
const wallGap = (g, low) => (low ? 2 : g.qh + .9) * DC / DS;
const behindWall = (g, x, z, low) => { const z0 = low ? g.cabZ : g.t ? g.qz : 1e9; return z >= z0 - (low ? .5 : .4) && z < z0 + wallGap(g, low) && Math.abs(x) > (low ? .55 : 1); };
// the carved rail across the stern stands between you and whoever is close behind it, so nobody walks in there: their feet would hang over the back of the ship
const behindStern = (g, x, z) => { const w = g.hw(-g.L / 2); return z < -g.L / 2 + .12 + (g.bh + (g.t >= 3 ? .55 : .25) + Math.max(0, 1 - (x / w) ** 2) * (g.t ? .5 : .25)) * DC / DS; };
function buildWalk(D, lv) { if (lv !== 1) D.grid = walkGrid(D, 0); if (lv !== 0) D.low = D.bl ? walkGrid(D, 1) : null; } // lv: only that deck
function walkGrid(D, low) {
  const g = low ? D.bl : D.g, c = D.ashore && !low ? D.cove : null; let x0 = -g.B / 2 * PPM - 8, x1 = g.B / 2 * PPM + 8, y0 = -g.L / 2 * PPM - 8, y1 = g.L / 2 * PPM + 8;
  if (c) { x1 = c.x1 * PPM; y0 = Math.min(y0, -(c.room ? c.room.z1 : c.inn ? c.inn.z1 : c.cliff) * PPM); y1 = Math.max(y1, -c.z0 * PPM); }
  const R = low ? null : D.raid; if (R) { x1 = (R.off + R.g.B / 2) * PPM + 8; y0 = Math.min(y0, -R.g.L / 2 * PPM - 8); y1 = Math.max(y1, R.g.L / 2 * PPM + 8); }
  const gw = Math.ceil((x1 - x0) / CELL), gh = Math.ceil((y1 - y0) / CELL), blocks = (low ? D.bItems : R ? [...D.items, ...R.items] : D.items).filter(o => o.block);
  // the floor itself is worked out once for each deck and kept; only the things standing on it are laid on afresh, so rearranging is quick
  const key = !R && !c ? (low ? 'b' : 'd') + gw + 'x' + gh : null, BC = D.wgBase || (D.wgBase = {}); let H;
  if (key && BC[key]) H = BC[key].slice(); else { H = new Float32Array(gw * gh).fill(NaN);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const x = (x0 + (i + .5) * CELL) / PPM, z = -(y0 + (j + .5) * CELL) / PPM; let h = low ? belowH(g, x, z) : deckH(g, x, z, !!(c || R)); if (h != null && !low && behindStern(g, x, z)) continue; if (h == null && R && x > 0) h = Math.abs(z) < .62 && x > g.hw(0) - .5 && x < R.off - R.g.hw(0) + .7 ? 0 : behindStern(R.g, x - R.off, z) ? null : deckH(R.g, x - R.off, z); if (h == null && c && x > g.hw(z) - .1) h = c.h(x, z); if (h == null || behindWall(g, x, z, low) && Math.abs(x) < g.hw(z)) continue; H[j * gw + i] = h; }
    if (key) BC[key] = H.slice(); }
  for (const o of blocks) { const rr = o.r + .25, i0 = Math.max(0, Math.floor(((o.x - rr) * PPM - x0) / CELL)), i1 = Math.min(gw - 1, Math.ceil(((o.x + rr) * PPM - x0) / CELL)), j0 = Math.max(0, Math.floor((-(o.z + rr) * PPM - y0) / CELL)), j1 = Math.min(gh - 1, Math.ceil((-(o.z - rr) * PPM - y0) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (x0 + (i + .5) * CELL) / PPM, z = -(y0 + (j + .5) * CELL) / PPM; if ((R || Math.abs(x) < g.B / 2 + .5) && Math.hypot(o.x - x, o.z - z) < rr) H[j * gw + i] = NaN; } }
  return { x0, y0, gw, gh, H };
}
const cellOf = (G, x, y) => [Math.floor((x - G.x0) / CELL), Math.floor((y - G.y0) / CELL)];
const cellH = (G, i, j) => i < 0 || j < 0 || i >= G.gw || j >= G.gh ? NaN : G.H[j * G.gw + i];
function nearOpen(G, i, j, r = 10) { if (!isNaN(cellH(G, i, j))) return [i, j]; for (let d = 1; d <= r; d++) { let best = null, bd = 1e9; for (let b = -d; b <= d; b++) for (let a = -d; a <= d; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== d || isNaN(cellH(G, i + a, j + b))) continue; const q = a * a + b * b; if (q < bd) { bd = q; best = [i + a, j + b]; } } if (best) return best; } return null; }
function lineOk(G, ax, ay, bx, by) { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / (CELL * .5)); let ph = cellH(G, ...cellOf(G, ax, ay)); for (let k = 1; k <= n; k++) { const h = cellH(G, ...cellOf(G, lerp(ax, bx, k / n), lerp(ay, by, k / n))); if (isNaN(h) || (!isNaN(ph) && Math.abs(h - ph) > .5)) return false; ph = h; } return true; }
function findPath(D, sx, sy, tx, ty, G = D.grid) {
  const s = nearOpen(G, ...cellOf(G, sx, sy), 3), t = nearOpen(G, ...cellOf(G, tx, ty), 14); if (!s || !t) return null;
  const N = G.gw * G.gh, sk = s[1] * G.gw + s[0], tk = t[1] * G.gw + t[0], gS = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), shut = new Uint8Array(N), heap = [[0, sk]]; gS[sk] = 0;
  const hu = k => { const dx = Math.abs(k % G.gw - t[0]), dy = Math.abs((k / G.gw | 0) - t[1]); return Math.max(dx, dy) + .414 * Math.min(dx, dy); };
  const push = e => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], end = heap.pop(); if (heap.length) { heap[0] = end; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  let found = false, n = 0; while (heap.length && n++ < 90000) { const [, k] = pop(); if (shut[k]) continue; shut[k] = 1; if (k === tk) { found = true; break; } const i = k % G.gw, j = k / G.gw | 0, h = G.H[k];
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const ni = i + a, nj = j + b, nh = cellH(G, ni, nj); if (isNaN(nh) || Math.abs(nh - h) > .5) continue; if (a && b && (isNaN(cellH(G, i + a, j)) || isNaN(cellH(G, i, j + b)))) continue; const nk = nj * G.gw + ni, c = gS[k] + (a && b ? 1.414 : 1); if (c < gS[nk]) { gS[nk] = c; from[nk] = k; push([c + hu(nk), nk]); } } }
  let end = tk; if (!found) { let bd = D.inCave === 1 ? 25 : 100; for (let k = 0; k < N; k++) if (shut[k]) { const dx = k % G.gw - t[0], dy = (k / G.gw | 0) - t[1], d = dx * dx + dy * dy; if (d < bd) { bd = d; end = k; found = true; } } if (!found) return null; } const pts = []; for (let k = end; k !== -1 && k !== sk; k = from[k]) pts.push([G.x0 + (k % G.gw + .5) * CELL, G.y0 + ((k / G.gw | 0) + .5) * CELL]); pts.reverse();
  const [ti, tj] = cellOf(G, tx, ty); if (t[0] === ti && t[1] === tj && pts.length) pts[pts.length - 1] = [tx, ty];
  if (!pts.length) return []; const out = []; let ax = sx, ay = sy, i = 0; while (i < pts.length) { let j = pts.length - 1; while (j > i && !lineOk(G, ax, ay, pts[j][0], pts[j][1])) j--; out.push(pts[j]); [ax, ay] = pts[j]; i = j + 1; } return out;
}
// a step for anyone walking: follow the path, or push with the stick, sliding along rails and walls
function stepWalker(D, c, dt, speed) {
  const G = c.lv ? D.low : D.grid; let vx = 0, vy = 0;
  if (c.stick) { vx = c.stick[0]; vy = c.stick[1]; c.path = null; }
  else if (c.path) { if (!c.path.length) { c.path = null; c.arrived = 1; } else { const [tx, ty] = c.path[0], dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy); if (d < 1.5) { c.x = tx; c.y = ty; c.path.shift(); if (!c.path.length) { c.path = null; c.arrived = 1; } } else { vx = dx / d; vy = dy / d; } } }
  const m = Math.hypot(vx, vy); c.v = lerp(c.v || 0, m > .1 ? Math.min(1, m) : 0, Math.min(1, dt * 12)); c.moving = c.v > .15; if (c.moving) c.walkT = (c.walkT || 0) + dt * c.v;
  if (m > .1) { const s = speed * Math.max(c.v, .35) * dt, ux = vx / m, uy = vy / m; c.dir = Math.abs(ux) > Math.abs(uy) * 1.15 ? (ux > 0 ? 3 : 2) : uy > 0 ? 0 : 1;
    if (c.path) { const [tx, ty] = c.path[0], d = Math.hypot(tx - c.x, ty - c.y); if (s >= d) { c.x = tx; c.y = ty; } else { c.x += ux * s; c.y += uy * s; } }
    else { const h0 = cellH(G, ...cellOf(G, c.x, c.y)), ok = (x, y) => { const h = cellH(G, ...cellOf(G, x, y)); return !isNaN(h) && (isNaN(h0) || Math.abs(h - h0) <= .5); };
      const L = Math.max(s * 1.5, CELL * .9), sd = c.slide || 1; let went = 0;
      for (const m of [0, .3, .6, .9, 1.2, 1.45, 1.62]) for (const e of m ? [sd, -sd] : [1]) { if (went) break; const a = m * e, vx2 = ux * Math.cos(a) - uy * Math.sin(a), vy2 = ux * Math.sin(a) + uy * Math.cos(a), k = m ? Math.max(.55, Math.cos(a) * .4 + .6) : 1;
        if (ok(c.x + vx2 * L, c.y + vy2 * L) && ok(c.x + vx2 * s * k, c.y + vy2 * s * k)) { c.x += vx2 * s * k; c.y += vy2 * s * k; went = 1; c.slide = m > .25 ? e : c.slide; c.straight = m ? 0 : (c.straight || 0) + dt; if (c.straight > .4) c.slide = 0; } }
      if (!went) for (const m of [.3, .6, .9, 1.2, 1.45]) for (const e of [sd, -sd]) { if (went) break; const a = m * e, vx2 = ux * Math.cos(a) - uy * Math.sin(a), vy2 = ux * Math.sin(a) + uy * Math.cos(a); if (ok(c.x + vx2 * s * .6, c.y + vy2 * s * .6)) { c.x += vx2 * s * .6; c.y += vy2 * s * .6; went = 1; c.slide = e; } } } } // slide round whatever is in the way: look a little ahead, keep to one side, and only stop when there is truly no way on
  const h = cellH(G, ...cellOf(G, c.x, c.y)); if (!isNaN(h)) c.h = c.h == null ? h : lerp(c.h, h, Math.min(1, dt * 14));
}

/* ---------- ships at sea: the same hull, rails and decks, with sails set, seen from above at any heading ---------- */
function seaPix(d, yaw, px, flag = '#1a1422', st = 2, roll = 0, pitch = 0) {
  const g = shipGeo(d); g.deckC = DECKS[Math.min(g.t, DECKS.length - 1)].map(c => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * .76).toString(16).padStart(2, '0')).join('')); const { L, B } = g, ppm = px / L, Hm = g.mastH, S = Math.ceil(px * 1.3 + Hm * ppm * 1.3 + 16), p = new Pix(S, S, ppm, S / 2, S / 2 + Hm * ppm * .3, VIEW); // her own deck wood, a little darker seen from the helm
  p.yaw = yaw; p.roll = roll; p.tilt = pitch; p.py = g.dh * .62; p.wet = -Math.abs(Math.sin(pitch)) * L * .42; p.dry = 1;
  drawHull(p, g, -L / 2, L / 2); if (g.t) drawQrail(p, g);
  if (g.t >= 2) { const ms2 = [...g.masts].sort((a, b) => b - a), zc = ms2.length > 1 ? (ms2[0] + ms2[1]) / 2 : L * .2, bl = g.t >= 5 ? 5.6 : g.t >= 3 ? 4.8 : 4; for (const x of g.t >= 5 ? [-1.1, 1.1] : [0]) { box(p, d.band || '#a8342a', x, 0, zc, 1.3, .35, bl, 1); box(p, '#e6dfcc', x, .35, zc, 1.45, .3, bl * .96, 1); box(p, '#4a3424', x, .62, zc, 1.05, .04, bl * .8, 1); } } // the ship's boats on their skids
  if (g.t >= 2) { const z0 = Math.max(g.qz + 2.2, -L * .32), z1 = Math.min(g.fz - 1.9, L * .3), n = Math.max(1, Math.min(d.guns || 99, Math.floor((z1 - z0) / 2.5) + 1)); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const z = n === 1 ? (z0 + z1) / 2 : z0 + (z1 - z0) * i / (n - 1); box(p, '#2a2228', s * g.hw(z) * 1.002, -.75, z, .05, .45, .5, 1); } } // a gunport for each gun on her deck, where the guns stand
  const sail = d.sail, ya = B * .55, br = .32, c = Math.cos(br), sn = Math.sin(br); // yards braced round, so the sails catch the light from the side too
  g.masts.forEach((z, i) => { const h = Hm * (i === 1 || g.masts.length === 1 ? 1 : .88), yard = h * .62, top = h * .95, R = (x, y, dz) => [x * c + dz * sn, y, z - x * sn + dz * c];
    p.bone('#6a4430', [0, 0, z], [0, h, z], Math.max(.18, B * .025));
    if (st) { const low = st === 1 ? yard * .6 : .9, bel = B * (st === 2 ? .62 : .36); for (const s of [-1, 1]) { for (const [y0, y1, hf, bl] of [[yard, low, ya, bel * 1.15], [top, yard + .5, ya * .74, bel * .8]]) { const q = (i, j) => { const u = i / 4 * s, v = j / 4; return R(u * hf * (1 + .04 * v), lerp(y0, y1, v) + (v > .9 ? .5 * (1 - u * u) : 0), bl * Math.sin(v * 2.5 + .15) * (1 - u * u * .7)); }; for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) { p.fix = 225 + (s > 0 ? 1 : 0); p.quad(g.up?.sailcloth && j === 3 ? '#c9a46a' : g.up?.storm && j === 1 ? '#b8976a' : sail, q(k, j), q(k + 1, j), q(k + 1, j + 1), q(k, j + 1), (s < 0 ? .94 : .72) - Math.abs(j - 1.2) * .07 - k * .03); } p.fix = 0; } } }
    if (st && g.up?.studding) for (const s of [-1, 1]) { p.fix = 228; p.quad(sail, R(s * ya * 1.04, yard, .1), R(s * ya * 1.55, yard + .4, .1), R(s * ya * 1.6, yard * .5, .9), R(s * ya * 1.06, yard * .45, 1), .95); p.fix = 0; p.bone('#5a3a26', R(s * ya, yard, 0), R(s * ya * 1.6, yard + .4, 0), .09); }
    if (!st) { p.bone(sail, R(-ya * .9, yard, 0), R(ya * .9, yard, 0), .3); p.bone(sail, R(-ya * .65, top, 0), R(ya * .65, top, 0), .22); }
    p.bone('#5a3a26', R(-ya, yard, -.05), R(ya, yard, -.05), .09); p.bone('#5a3a26', R(-ya * .74, top, -.05), R(ya * .74, top, -.05), .07);
    if (i === (g.masts.length === 3 ? 1 : 0)) p.quad(flag, [0, h + .1, z], [0, h + .1, z - B * .7], [0, h - 1.3, z - B * .65], [0, h - 1.2, z], .4); });
  if (g.up) dressSea(p, g);
  if (st) p.tri(sail, [0, Hm * .75, g.masts[0] + .4], [0, g.lv(L / 2) + 1.6, L / 2 + L * .19], [0, g.lv(L / 2) + 1, g.masts[0] + 1], .8); // the jib
  const out = p.done('soft'); out.ppm = ppm; return weather(out);
}
// sun-bleached and salt-worn: less colour, less contrast and a rougher grain, so she sits in the same light as the shore. sh: the shadow she throws on the water
function weather(s) {
  const { w, h, cv } = s, g = cv.getContext('2d', { willReadFrequently: true }), im = g.getImageData(0, 0, w, h), d = im.data, [c2, g2] = [document.createElement('canvas')].map(c => [c, (c.width = w, c.height = h, c.getContext('2d'))])[0], sh = g2.createImageData(w, h);
  for (let k = 0; k < w * h; k++) { const o = k * 4; if (!d[o + 3]) continue; const x = k % w, y = k / w | 0, R = d[o], G = d[o + 1], B = d[o + 2], L = R * .3 + G * .59 + B * .11, m = (.93 + (NZ[(x * 3 & 255) + (y * 3 & 255) * 256] / 255 - .5) * .3) * (L > 175 ? .93 : 1); d[o] = Math.min(255, (L + (R - L) * .9 + 14) * m); d[o + 1] = Math.min(255, (L + (G - L) * .9 + 10) * m); d[o + 2] = Math.min(255, (L + (B - L) * .84 + 5) * m); sh.data[o] = 6; sh.data[o + 1] = 16; sh.data[o + 2] = 26; sh.data[o + 3] = 100; }
  g.putImageData(im, 0, 0); g2.putImageData(sh, 0, 0); s.sh = c2; return s;
}
