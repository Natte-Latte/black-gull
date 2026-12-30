'use strict';
/* Everything special you make or fit shows on your ship, out at sea and on deck, whichever ship you sail.
   d.up lists what is aboard, like { plates: 1, ram: 1 }. The gear you craft and the parts you own belong to you and not to one hull, so they come along when you change ships. */
const ironed = (d, k = .5) => d['iron' + k] || (d['iron' + k] = '#' + mix(hex(d.hull), [112, 120, 136], k).map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('')), BRASS = '#d9a640'; // plating: her own paint, cooled towards iron
const FIG = { mermaid: '#5ebcbc', lion: '#d9a03a', sun: '#ffd24a', gull: '#2a2630' };
function dress() { const up = {}; for (const r of RECIPES) if (r.tool && save.tools?.[r.id]) up[r.id] = 1; for (const id of fitNow) up[id] = 1; return up; }
const dressKey = up => Object.keys(up).sort().join(), dressed = (d, up = dress()) => { const k = dressKey(up); return k ? { ...d, id: d.id + '+' + k, base: d.id, up, sail: sailCol(d, up) } : d; };
const sailCol = (d, up) => up.black ? '#3a3442' : up.storm ? '#d0b284' : d.sail;
// where things sit along the rails: a repeating pattern, clear of the guns and the entry port, so every hull carries the same gear however long she is
function railSpots(g, step, f) { const pat = ['ballast', 'axes', 'cutlass', 'buckets'], guns = g.ports || []; let i = 0; for (let z = -g.L * .43; z < g.L * .36; z += step, i++) { if (g.t && Math.abs(z - g.qz) < .5 || Math.abs(z - g.fz) < .5) continue; const k = pat[i % 4]; if (!g.up[k]) continue; for (const s of [-1, 1]) if (!(s > 0 && Math.abs(z) < 1.5) && !guns.some(q => Math.abs(q - z) < .75)) f(k, s, z, i); } }

/* ---------- on deck, up close: painted into the hull ---------- */
function dressTrim(p, g, zA, zB) {
  const up = g.up, { L, bh, dh } = g, inn = z => z >= zA && z <= zB;
  if (up.straps) for (let z = -L / 2 + 1.6; z < L / 2 - 2; z += 4.6) if (inn(z)) for (const s of [-1, 1]) { const w = g.hw(z), y = u => lerp(-dh, g.lv(z) - .5, u), f = u => 1.006 + .13 * (1 - u) ** 1.3; for (let k = 0; k < 4; k++) p.bone('#7d8799', [s * w * f(k / 4), y(k / 4), z], [s * w * f((k + 1) / 4), y((k + 1) / 4), z], .06); }
  if (up.plates) for (let z = -L / 2 + .9; z < L / 2 - 1.2; z += 1.6) if (inn(z) && g.hw(z) > 1) for (const s of [-1, 1]) { const w = g.hw(z), y = u => lerp(-dh, g.lv(z) - .5, u), f = u => 1 + .13 * (1 - u) ** 1.3; for (const u of [.3, .5]) p.ball('#a4acba', s * w * f(u) * 1.005, y(u), z, .075, .075, 1); }
  if (zB >= L / 2 - 1e-6) dressBow(p, g, 1);
}
// the ram and the figurehead. fine: seen from the deck
function dressBow(p, g, fine) {
  const { L, B, up } = g, lz = g.lv(L / 2 - .1), z = L / 2;
  if (up.ram) { const r = fine ? .62 : B * .17; p.bone('#5e6878', [0, -.5, z - 1.2], [0, -.55, z + .6], r, r * .8); p.bone('#aab4c4', [0, -.55, z + .5], [0, -.75, z + (fine ? 2.8 : L * .13)], r * .85, .12); for (const q of fine ? [.1, .7] : [.3]) p.bone('#d6dde8', [0, -.53, z + q], [0, -.54, z + q + .22], r * 1.08); }
  const id = ['mermaid', 'lion', 'sun', 'gull'].find(q => up[q]); if (!id) return; const k = fine ? 1 : Math.max(1.5, B * .2), y = lz + .3, q = z + .75 * (fine ? 1 : k * .5), b = (c, x, a, d, r, ry) => p.ball(c, x * k, y + a * k, q + d * k, r * k, (ry || r) * k), l = (c, a, e, r, r2) => p.bone(c, [a[0] * k, y + a[1] * k, q + a[2] * k], [e[0] * k, y + e[1] * k, q + e[2] * k], r * k, (r2 || r) * k);
  if (id === 'mermaid') { l('#3f9ca0', [0, -.9, -.5], [0, 0, .1], .16, .32); l('#e8b088', [0, 0, .1], [0, .5, .35], .27, .25); b('#e8b088', 0, .85, .45, .26); b('#d86a3a', 0, .86, .3, .33); l('#d86a3a', [0, .8, .2], [0, .1, 0], .26, .14); for (const s of [-1, 1]) l('#e8b088', [s * .25, .45, .3], [s * .62, .15, .1], .1); }
  if (id === 'lion') { l('#d9a03a', [0, -.6, -.3], [0, .2, .2], .34); b('#a8662a', 0, .55, .3, .52); b('#e8b04a', 0, .55, .62, .36); for (const s of [-1, 1]) { b('#a8662a', s * .36, .98, .3, .16); l('#d9a03a', [s * .3, 0, .1], [s * .42, -.1, .75], .15); } }
  if (id === 'sun') { for (let a = 0; a < 10; a++) l('#ffb02a', [0, .4, .2], [Math.cos(a * .628) * .95, .4 + Math.sin(a * .628) * .95, .2], .16, .04); b('#ffd24a', 0, .4, .25, .5); b('#fff0a0', -.08, .5, .3, .24); }
  if (id === 'gull') { l('#2a2630', [0, -.3, -.4], [0, .5, .45], .32, .26); b('#f4f4f4', 0, .72, .55, .24); l(BRASS, [0, .7, .7], [0, .62, 1.05], .1, .03); for (const s of [-1, 1]) { l('#3a3644', [s * .2, .3, .1], [s * .85, .72, -.05], .2, .15); l('#2a2630', [s * .85, .72, -.05], [s * 1.45, .38, -.45], .15, .05); } }
}
/* ---------- the parts that stand on deck ---------- */
const SEAT = { carpenter: .75, surgeon: .7, kegs: .65, mortar: .75, chaser: .5, harpoon: .5 };
// somewhere clear to stand: never on the stairs, by the wheel, behind a gun or on top of what you have placed
function seat(g, items, id, mine) {
  const r = SEAT[id], { L } = g, bow = id === 'chaser' || id === 'harpoon', spots = [];
  if (bow) for (let z = L / 2 - 2.6; z > L / 2 - 8; z -= .4) for (const x of [.9, -.9, 1.3, -1.3, 0]) spots.push([x, z]);
  else { const row = z => { for (const f of [0, .5, 1]) for (const s of [-1, 1]) spots.push([s * Math.max(0, g.iw(z) - r - .12 - f), z]); }; if (g.t) for (let z = -L / 2 + 1.4 + r; z < g.qz - .6; z += .4) row(z); for (let z = L * .34; z > -L * .4; z -= .4) row(z); }
  for (const gap of [.55, .25, .02]) for (const [x, z] of spots) {
    const h = deckH(g, x, z); if (h == null || behindWall(g, x, z) || x > 0 && Math.abs(z) < 1.8 + r) continue; let ok = 1;
    for (let i = 0; i < 10 && ok; i++) { const a = i / 10 * 6.2832, q = deckH(g, clamp(x + Math.cos(a) * (r + .15), -g.iw(z) + .32, g.iw(z) - .32), z + Math.sin(a) * (r + .3)); if (q == null || Math.abs(q - h) > .05) ok = 0; }
    if (g.t && Math.abs(x) < 1 + r && Math.abs(z - g.qz - .6) < 1.5 + r || g.t >= 2 && Math.abs(x) < 1 + r && Math.abs(z - g.fz + .5) < 1.3 + r) ok = 0;
    if (ok) for (const o of items) { const d = Math.hypot(o.x - x, o.z - z); if (o.k === 'rope') continue; if (o.k === 'hatch' ? Math.abs(x) < 1 + r + gap && z > g.hole.z0 - r - .5 && z < g.hole.z1 + r + 1.2 : d < o.r + r + (o.k === 'wheel' ? 1.3 : gap) || o.k === 'wheel' && Math.hypot(o.x - x, o.z - 1 - z) < r + .9 || o.k === 'gun' && Math.hypot(o.x - o.side * 1.25 - x, o.z - z) < r + .5) { ok = 0; break; } }
    if (ok && !mine.some(o => !o.lv && Math.hypot(o.x - x, o.z - z) < BUILD(o.id).r + r + .1)) return { k: 'part', id, x, z, r, block: 1, side: x < 0 ? -1 : 1 };
  }
  return { k: 'part', id, x: bow ? 0 : -g.iw(-L * .4) + r, z: bow ? L / 2 - 2 : -L * .4, r, block: 0, side: -1 }; // no room at all: it still shows, out of the way
}
// a pile of ballast stones, fire buckets, a rack of axes, a stand of cutlasses: one each side of the ship
const RAILS = [['ballast', -.14, .2], ['buckets', .2, -.12], ['axes', .07, -.24], ['cutlass', -.24, .1]];
function railItems(g, items) { const guns = items.filter(o => o.k === 'gun' || o.k === 'part'), busy = [...guns, ...placed().filter(o => !o.lv).map(o => ({ x: o.x, z: o.z, r: BUILD(o.id).r }))], out = [];
  for (const [id, a, b] of RAILS) if (g.up[id]) for (const [s, f] of [[-1, a], [1, b]]) { let best = null, bd = 1e9; for (let z = -g.L * .42; z < g.L * .32; z += .25) { const x = s * (g.iw(z) - .42); if (s > 0 && Math.abs(z) < 2.1 || g.t && Math.abs(z - g.qz) < 1.1 || Math.abs(z - g.fz) < 1.1) continue; if ([...busy, ...out].some(o => Math.abs(o.z - z) < (o.r || .5) + .62 && Math.abs(o.x - x) < 2)) continue; const d = Math.abs(z - f * g.L); if (d < bd) { bd = d; best = { k: 'part', id, x, z, r: .5, block: 0, side: s }; } } if (best) out.push(best); }
  return out; }
function dressItems(g, items) { for (const id in SEAT) if (g.up[id]) { const o = seat(g, items, id, placed()); o.px = o.x * PPM; o.y = -o.z * PPM; o.h = g.lv(o.z); o.spr = partPix(id, o.side); items.push(o); } for (const o of railItems(g, items)) { o.px = o.x * PPM; o.y = -o.z * PPM; o.h = g.lv(o.z); o.spr = partPix(o.id, o.side); items.push(o); } return items; }
// after you make, fit or win something: the deck is painted again
function dressDeck() {
  if (!D || D.raid || D.boarding || D.build || !D.sp) return; const up = dress(), k = dressKey(up); if (k === D.dress) return; D.dress = k; const g = D.g; g.up = up; D.items = dressItems(g, D.items.filter(o => o.k !== 'part' && o.k !== 'built')); for (const o of D.items) if (o.k === 'gun') o.spr = itemPix('gun', g, o);
  D.sp = deckPix(g, D.items); D.mast = {}; me.skin = k ? dressed(me.d, up) : null; ME_LOOK.bag = up.satchel; FOLK.delete(ME_LOOK); SHADED.delete(ME_LOOK); syncBuilt();
}
function partPix(id, s) {
  const p = new Pix(id === 'chaser' || id === 'harpoon' ? 40 : 34, 48, PPM, id === 'chaser' || id === 'harpoon' ? 20 : 17, 34, DP);
  if (id === 'carpenter') { for (const x of [-.6, .6]) for (const z of [-.25, .25]) p.bone('#6a4430', [x, 0, z], [x, .75, z], .07); box(p, '#c08a52', 0, .72, 0, 1.5, .14, .75, 1); box(p, '#e8c078', -.2, .86, .15, .95, .12, .2, 1); box(p, '#d8ac64', -.1, .86, -.1, .95, .1, .16, 1); p.tri('#dfe6f0', [.1, .92, -.32], [.68, .92, -.2], [.66, 1.12, -.28], .95); p.bone('#8a3a24', [.62, .95, -.26], [.74, 1.12, -.26], .07); for (let i = 0; i < 4; i++) box(p, i & 1 ? '#d8ac64' : '#e8c078', .02 * i, i * .13, -.52, 1.35, .11, .28, 1); p.bone('#8a5630', [-.6, .86, -.2], [-.4, 1.15, -.2], .04); p.ball('#7f8a9c', -.38, 1.18, -.2, .11); }
  if (id === 'surgeon') { box(p, '#f0ece0', 0, 0, 0, 1.2, .62, .8, 1); box(p, '#ffffff', 0, .62, 0, 1.3, .1, .9, 1); box(p, '#d92a1c', 0, .1, -.42, .16, .46, .03, 1); box(p, '#d92a1c', 0, .25, -.43, .5, .16, .03, 1); box(p, '#d92a1c', 0, .72, 0, .2, .02, .66, 1); box(p, '#d92a1c', 0, .72, 0, .72, .02, .22, 1);}
  if (id === 'kegs') for (const [x, y, z] of [[-.38, 0, .2], [.38, 0, .2], [0, 0, -.32], [0, .74, .1]]) { p.bone('#5a3a2a', [x, y, z], [x, y + .72, z], .31, .28); for (const q of [.12, .5]) p.bone('#a83a2c', [x, y + q, z], [x, y + q + .09, z], .325); p.ball('#7a5238', x, y + .73, z, .27, .27 * DS, .85); p.ball('#1a1422', x, y + .77, z, .08, .06, .1); }
  if (id === 'kegs') { p.bone('#e8dcc0', [0, 1.5, .1], [.16, 1.72, .1], .03); p.ball('#ffb02a', .18, 1.76, .1, .08, .08, 1); }
  if (id === 'mortar') { box(p, '#6a4430', 0, 0, 0, 1.4, .22, 1.2, 1); for (const s of [-1, 1]) box(p, '#7e5636', s * .5, .22, 0, .18, .4, .7, 1); p.bone('#4a4e5e', [0, .4, -.1], [0, 1.15, .4], .42, .4); for (const u of [.2, .62, .95]) p.bone('#7f8a9c', [0, .4 + .75 * u, -.1 + .5 * u], [0, .46 + .75 * u, -.06 + .5 * u], .47); p.ball('#14101a', 0, 1.24, .42, .3, .26, .05); for (const [x, z] of [[-.5, -.5], [-.24, -.62], [.5, -.5]]) p.ball('#3a3a48', x, .32, z, .17); }
  if (id === 'ballast') { for (const [x, y, z, r, c] of [[-.32, .2, -.1, .24, '#8f8f98'], [.3, .2, -.05, .25, '#a3a19c'], [0, .18, -.28, .22, '#7d7f8a'], [-.04, .22, .2, .25, '#96949a'], [0, .5, 0, .24, '#b0aea8']]) p.ball(c, x, y, z, r, r * .86); for (const q of [-1, 1]) p.bone('#c8a870', [q * .45, .06, -.3], [-q * .3, .5, .15], .03); }
  if (id === 'buckets') for (const [x, z] of [[-.27, 0], [.27, .06]]) { p.bone('#8a5a3a', [x, 0, z], [x, .5, z], .19, .25); for (const q of [.1, .36]) p.bone('#8d97a8', [x, q, z], [x, q + .07, z], .235 + q * .08); p.ball('#4a9cc4', x, .53, z, .2, .15, .9); p.bone('#8d97a8', [x - .22, .5, z], [x, .78, z], .03); p.bone('#8d97a8', [x + .22, .5, z], [x, .78, z], .03); }
  if (id === 'axes') { for (const x of [-.45, .45]) p.bone('#6a4430', [x, 0, .1], [x, .75, .1], .06); p.bone('#8a5a34', [-.5, .55, .1], [.5, .55, .1], .06); for (const x of [-.26, 0, .26]) { p.bone('#b07a48', [x, 0, -.05], [x, 1.05, .05], .045); p.bone('#c4ccd8', [x + .02, .95, .02], [x + .17, .97, .02], .1, .15); } }
  if (id === 'cutlass') { p.bone('#6a4430', [0, 0, 0], [0, .42, 0], .3, .34); p.bone('#8d97a8', [0, .28, 0], [0, .35, 0], .35); for (const [x, z] of [[-.2, .1], [0, -.12], [.2, .08]]) { p.bone('#dfe6f0', [x * .6, .4, z], [x * 1.7, 1.12, z], .055, .035); p.bone('#d9a640', [x * .7 - .1, .5, z - .04], [x * .7 + .1, .5, z - .04], .045); } }
  if (id === 'chaser') { box(p, '#8a5630', 0, .12, -.1, .7, .3, 1.1, 1); for (const x of [-.36, .36]) for (const z of [-.45, .25]) p.ball('#3a2620', x, .17, z, .19); p.bone('#c8963a', [0, .62, -.6], [0, .72, 1.35], .27, .18); for (const z of [-.45, .2, .8, 1.28]) p.bone('#ffe08a', [0, .63 + z * .05, z], [0, .63 + z * .05, z + .09], z > 1 ? .22 : .28); p.ball('#c8963a', 0, .62, -.72, .13); }
  if (id === 'harpoon') { p.bone('#6a4430', [0, 0, 0], [0, .8, 0], .16, .12); p.ball('#7f8a9c', 0, .85, 0, .2); p.bone('#8a5630', [0, .7, -.8], [0, 1.05, .4], .12); p.bone('#dfe6f0', [0, 1.05, .4], [0, 1.4, 1.6], .07); p.tri('#ffffff', [-.3, 1.3, 1.25], [.3, 1.3, 1.25], [0, 1.52, 2], 1); p.ball('#d92a1c', .45, .14, -.3, .34, .26); p.ball('#ff7a5a', .45, .22, -.3, .17, .13); p.bone('#d92a1c', [.45, .2, -.3], [0, .72, -.7], .04); }
  return p.done();
}
/* ---------- out at sea: the same gear, drawn bold enough to read at a distance ---------- */
function dressSea(p, g) {
  const { L, B, up } = g, z0 = Math.max(g.qz + 2, -L * .3), z1 = L * .28; g.ports = null;
  railSpots(g, Math.max(2, L * .085), (k, s, z) => { const h = g.lv(z) + g.bh, x = s * (g.hw(z) - .25); if (k === 'cutlass') { p.bone('#c4ccd8', [x, h, z - .3], [x, h + .9, z + .4], .16); } else if (k === 'ballast') { p.ball('#928f8a', x - s * .5, h - .1, z, .5, .42); } else if (k === 'buckets') { p.ball('#a8503a', x, h + .1, z, .4, .38); } else { p.bone('#8a5630', [x, h - .3, z], [x, h + .7, z], .12); p.ball('#c4ccd8', x, h + .75, z, .32, .28, 1); } });
  if (up.straps) for (let z = -L * .38; z < L * .36; z += L / 7) for (const s of [-1, 1]) p.bone('#98a2b2', [s * g.hw(z) * .88, -g.dh * .9, z], [s * g.hw(z), -.5, z], .22);
  if (up.rudder) { box(p, '#5a4030', 0, -g.dh, -L / 2 - .8, .5, g.dh + g.qh, 1.6); for (const u of [.25, .6, .95]) box(p, '#8f98a8', 0, -g.dh + (g.dh + g.qh) * u - .3, -L / 2 - .85, .7, .55, 1.8); }
  const n = Math.min(6, Math.max(2, g.d.guns)), gun = up.long || up.carron || up.double; for (let i = 0; i < n; i++) { const z = lerp(z0, z1, i / (n - 1)), w = g.hw(z); for (const s of [-1, 1]) { if (gun) { const l = up.long ? 1.7 : up.carron ? .8 : 1, r = up.carron ? .46 : .26; for (const y of up.double ? [-.9, .5] : [-.3]) { p.bone(up.long ? '#5e6070' : '#3a3e4e', [s * w * .95, y, z], [s * (w + l), y + .1, z], r, r * .85); p.ball(up.long ? '#c09a54' : '#9aa4b4', s * (w + l), y + .1, z, r); } } if (up.glass) p.ball(BRASS, s * (w - .3), g.lv(z) + g.bh + .35, z, .28, .28, 1); } }
  const bz = L / 2 - L * .07, by = g.lv(L / 2 - .1) + .9; if (up.chaser) { p.bone('#c8963a', [0, by, bz - L * .06], [0, by + .3, bz + L * .06], .45, .34); p.ball('#e0b860', 0, by + .3, bz + L * .06, .38); } if (up.harpoon) { p.bone('#6a4430', [0, by - .6, bz], [0, by + .6, bz], .4); p.bone('#b4bcc8', [0, by + .4, bz - L * .04], [0, by + 1, bz + L * .08], .22); p.tri('#dfe6f0', [-.6, by + .9, bz + L * .06], [.6, by + .9, bz + L * .06], [0, by + 1.2, bz + L * .12], 1); }
  const q = -L * .42, y = g.lv(q); // deck parts stand at the stern, clear of the sails
  if (up.carpenter) { box(p, '#e8c078', 0, y, q, B * .42, .7, 1.4); box(p, '#c08a52', 0, y + .7, q, B * .3, .7, 1); p.bone('#e8eef6', [-B * .12, y + 1.6, q], [B * .14, y + 1.6, q], .24); }
  if (up.surgeon) { box(p, '#e6e0d2', 0, y, q, B * .34, 1.7, 2); box(p, '#b83a2e', 0, y + 1.7, q, B * .28, .12, .6); box(p, '#b83a2e', 0, y + 1.7, q, .7, .14, 1.9); box(p, '#b83a2e', 0, y + .3, q - 1.02, .5, 1.2, .1); box(p, '#b83a2e', 0, y + .7, q - 1.03, 1.4, .45, .1); }
  if (up.kegs) for (const [x, a, h] of [[-.9, 0, 0], [.9, 0, 0], [0, .3, 1.2]]) { p.bone('#5a3a2a', [x, y + h, q + a], [x, y + h + 1.2, q + a], .75); p.bone('#b83a2e', [x, y + h + .4, q + a], [x, y + h + .75, q + a], .82); }
  if (up.mortar) { box(p, '#6a4430', 0, y, q, 2.6, .5, 2.4); p.bone('#3a3e4e', [0, y + .5, q], [0, y + 2.2, q + .9], 1, .95); p.ball('#9aa4b4', 0, y + 2.2, q + .9, .95, .8); p.ball('#14101a', 0, y + 2.4, q + .95, .55, .45, .05); }
  dressBow(p, g, 0);
}
const dressFor = d => { const up = dress(), g = gear(), n = [2, 3, 3, 4, 4, 4, 4][tierOf(d)]; for (const p of PARTS) delete up[p.id]; for (const id of [...SLOTS.map(([k]) => g.fit[k]).filter(Boolean).slice(0, n), g.fit.figure]) if (id) up[id] = 1; return up; }; // what she would carry if you sailed her
