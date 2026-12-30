const F=require('./e1.js');for(const k in F)delete F[k];
rep('deck.js',"  return { ...g, hole, LH, fl: -LH, top, hw, iw: hw, side: (z, u) => lerp(top(z), hw(z), u ** 2.2), cabZ: -L / 2 + Math.max(3.4, L * .2), zs: -L / 2 + .5, qh: -LH, t: 0 };",
`  const b = { ...g, hole, LH, fl: -LH, top, hw, iw: hw, side: (z, u) => lerp(top(z), hw(z), u ** 2.2), cabZ: -L / 2 + Math.max(3.4, L * .2), zs: -L / 2 + .5, qh: -LH, t: 0 }; b.berths = berthPlan(b); return b;`);
rep('deck.js',"function belowH(b, x, z) {",`// the crew's own beds, forward: bunks three high along both sides, enough for every sailor she has room for as she comes from the yard. They lie across the ship where she is wide and along her side where she narrows
const HOMEBERTHS = d => Math.round(d.len * d.beam / 14 + 2);
function berthPlan(b) {
  const o = b.hole, out = [], want = Math.ceil(HOMEBERTHS(b.d) / 3), at = { '-1': b.L / 2 - 2.4, 1: b.L / 2 - 2.4 }, free = (z0, z1, inner) => inner >= (z1 > o.z0 - 1.1 && z0 < o.z1 + .9 ? 1.75 : b.masts.some(m => m > z0 - .9 && m < z1 + .9) ? 1.2 : .8);
  while (out.length < want) { const s = at[1] >= at[-1] ? 1 : -1, z1 = at[s]; if (z1 < b.cabZ + 3) break; let put = 0;
    for (const [l, w, gap] of [[1, 1.85, .45], [1.85, .9, .15]]) { const z0 = z1 - l, side = Math.min(b.iw(z0), b.iw(z1)) - .12, inner = side - w; if (!free(z0, z1, inner)) continue; out.push({ s, x: s * (side - w / 2), z: (z0 + z1) / 2, w, l, x0: inner, x1: side, z0, z1 }); at[s] = z0 - gap; put = 1; break; }
    if (!put) at[s] -= .25; }
  return out;
}
const berthAt = (b, x, z, r = 0) => (b.berths || []).find(o => { const a = x * o.s; return a > o.x0 - r && a < o.x1 + r + .3 && z > o.z0 - r && z < o.z1 + r; });
function belowH(b, x, z) {`);
rep('deck.js',"  if (ax < 1.05 && z > o.z0 && z < o.z1 + .1) return ax","  if (berthAt(b, x, z)) return null;\n  if (ax < 1.05 && z > o.z0 && z < o.z1 + .1) return ax");
rep('deck.js',"b.oldSlots = []; for","for (const o of b.berths) it.push({ k: 'berth', side: o.s, x: o.x, z: o.z, w: o.w, l: o.l, r: 0, men: 0, n: it.length });\n  const room = (x, z, r) => open(x, z, r) && !berthAt(b, x, z, r), zb = Math.min(...b.berths.map(o => o.z0)); b.oldSlots = []; for");
rep('deck.js',"if (Math.abs(x) > 1.15 && open(x, z, .5)) b.oldSlots","if (Math.abs(x) > 1.15 && room(x, z, .5)) b.oldSlots");
rep('deck.js',"if (Math.abs(x) > 1.15 && open(x, z, .5)) it.push({ k: 'cargo'","if (Math.abs(x) > 1.15 && room(x, z, .5)) it.push({ k: 'cargo'");
rep('deck.js',"  it.filter(o => o.k === 'cargo').forEach(","  for (let z = zb - .75, n = it.filter(o => o.k === 'cargo').length; n < 2 && z > b.cabZ + 2; z -= .5) for (const s of [-1, 1]) { const x = s * (b.iw(z) - .55); if (Math.abs(x) > 1.6 && room(x, z, .5)) { it.push({ k: 'cargo', side: s, x, z, r: .5, block: 1 }); n++; } }\n  it.filter(o => o.k === 'cargo').forEach(");
rep('deck.js',"  if (k === 'bunk') { const p = P(30, 26, 18)",`  if (k === 'berth') { // st: how many of the three are asleep in it
    const { w, l } = o, s = o.side, p = P(Math.ceil(w * PPM + 10), Math.ceil(l * DP * PPM + 32), Math.ceil(l * DP * PPM / 2 + 22)), across = w > l, R = rng(o.n * 31 + 7), wool = ['#4a6078', '#7a4a44', '#5a6a4c', '#8a7048', '#5c5070'];
    for (const y of [.12, .68, 1.24]) { const c = wool[R() * 5 | 0], up = 2.6 - y; box(p, '#5a3e2a', 0, y, 0, w, .12, l, 1); box(p, '#c4b698', 0, y + .12, 0, w - .12, .1, l - .12, 1);
      if (across) { box(p, c, -s * w * .14, y + .2, 0, w * .66, .08, l - .08, 1); box(p, '#ddd2b8', s * w * .36, y + .2, 0, w * .18, .1, l * .66, 1); if (st > (y > 1 ? 0 : y > .5 ? 1 : 2)) { p.ball(['#e8b088', '#c08860', '#8a5a3a'][R() * 3 | 0], s * w * .32, y + .36, 0, .17, .15, .9); p.ball(c, -s * w * .1, y + .28, 0, w * .28, .16, .85); } }
      else { box(p, c, 0, y + .2, -l * .14, w - .08, .08, l * .66, 1); box(p, '#ddd2b8', 0, y + .2, l * .36, w * .66, .1, l * .18, 1); if (st > (y > 1 ? 0 : y > .5 ? 1 : 2)) { p.ball(['#e8b088', '#c08860', '#8a5a3a'][R() * 3 | 0], 0, y + .36, l * .32, .17, .15, .9); p.ball(c, 0, y + .28, 0, w * .3, .16, .85); } } }
    for (const a of [-1, 1]) for (const z of [-1, 1]) box(p, '#6a4a30', a * (w / 2 - .05), 0, z * (l / 2 - .05), .1, 1.55, .1, 1); return p.done(); }
  if (k === 'bunk') { const p = P(30, 26, 18)`);
rep('view.js',"      else if (o.k === 'cargo') {","      else if (o.k === 'berth') { const f = 'e' + o.n + '_' + o.men; s = D.bF[f] || (D.bF[f] = belowItemPix('berth', b, o, o.men)); }\n      else if (o.k === 'cargo') {");
cut('game.js',"const b = D.bItems.filter(o => o.k === 'bunk'), n","function crewSync() {","const b = D.bItems.filter(o => o.k === 'berth'); if (!b.length) return; let n = Math.min(b.length * 3, Math.ceil(crewN() / 3)); for (const o of b) o.men = 0; for (let i = 0; n > 0; i++, n--) b[(i * 5 + (i / b.length | 0)) % b.length].men++; for (const o of b) o.men = Math.min(3, o.men); }\n");
// what stood where the beds now are finds another spot
rep('bag.js',"a === 'low' ? !o.lv : false; };","a === 'low' ? !o.lv : false; }, inBeds = o => o.lv > 0 && D.bl && berthAt(D.bl, o.x, o.z, BUILD(o.id).r - .1);");
rep('bag.js',"placed().filter(wrongLevel))","placed().filter(o => wrongLevel(o) || inBeds(o)))");
rep('bag.js',"  if (Math.abs(x) + r > Math.min(g.iw(z), g","  if (low && berthAt(g, x, z, r)) return 'THE CREW SLEEP THERE'; if (Math.abs(x) + r > Math.min(g.iw(z), g");
save();
