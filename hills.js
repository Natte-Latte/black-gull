/* The lie of the land. Islands rise from the beach in terraces, up to the foot of the cliff at their head, with rock faces between them and trodden ways up. The ground is painted flat first, then lifted: every spot moves up the picture by its height, bare rock fills each drop, and the light and shadows follow the slope. */
const HILL = { // where the terraces stand and how high each is, in metres. s: the ways up, by how far along the terrace they are
  wild: [{ z: -7, w: 13, e: 39, up: 1.9, s: [30.5] }, { z: 7, w: 14, e: 38, up: 2.1, s: [20.5] }, { z: 19.5, w: 15, e: 37, up: 2.2, s: [24] }], cove: [{ z: 0, w: 12, e: 99, up: 2.3, s: [24] }]
};
const hstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hnz = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = (p, q) => NZ[(p & 255) + (q & 255) * 256] / 255; return lerp(lerp(a(i, j), a(i + 1, j), u), lerp(a(i, j + 1), a(i + 1, j + 1), u), v); };
function hillPlan(c) { // gives c.up: metres above the beach at any spot
  c.up = () => 0; c.way = () => 9; if (c.town) return; const seed = c.port.id.length * 7 + c.port.id.charCodeAt(1), xw = c.xw, wild = c.wild, L = HILL[wild ? 'wild' : 'cove'].map((q, i) => ({ ...q, z: wild ? q.z : c.cliff - 5, i }));
  for (const q of L) { const line = a => q.z + (hnz(a * 5 + seed * 3, q.i * 31 + 7) - .5) * (wild ? 5 : 1.4) + (hnz(a * 13 + seed, q.i * 17 + 60) - .5) * .7 + 9 * Math.max(0, (q.w - a) / 5) ** 2 + 9 * Math.max(0, (a - q.e) / 4) ** 2; q.at = {}; q.line = a => { const k = Math.round(a * 10); return q.at[k] ?? (q.at[k] = line(k / 10)); }; q.ramps = q.s.map(a => [a, q.line(a)]); }
  if (wild) { const q = L[0]; let a = 14; while (a > 4 && q.line(a) < 0) a -= .1; q.ramps.unshift([a, 0]); } // the way up from your landing
  c.up = (x, z) => { const a = x - xw; let h = 0; for (const q of L) { const l = q.line(a), sl = (q.line(a + .4) - q.line(a - .4)) / .8, d = (z - l) / Math.sqrt(1 + sl * sl); if (d < -4) continue; if (d > 4) { h += q.up; continue; } let m = 0; for (const [ra, rz] of q.ramps) m = Math.max(m, hstep(3.5, 2.5, Math.hypot(a - ra, z - rz))); h += q.up * hstep(-.5, .5, d / lerp(.4, 5, m)); }
    if (wild) { const e = Math.min(a - 6, (c.far ? c.far(z) - x : 9) - 2, c.cliff - 2 - z); if (e > 0) h += (hnz(x * 1.9 + seed, z * 1.9) - .32) * .55 * hstep(0, 6, e); } return h; };
  if (wild) { const [r1, r2, r3] = [L[0].ramps[0], L[1].ramps[0], L[2].ramps[0]], way = [[1.2, 0], [r1[0] - 2.6, 0], [r1[0] + 2.6, .3], [r2[0] - 1, r2[1] - 4.5], r2, [r2[0] + .6, r2[1] + 4], [r3[0], r3[1] - 4], r3, [24, c.cliff - 1]]; const near = (a, z, p, q) => { const dx = q[0] - p[0], dz = q[1] - p[1], t = clamp(((a - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(a - p[0] - dx * t, z - p[1] - dz * t); };
    c.way = (x, z) => { const a = x - xw; let d = 9; for (let i = 1; i < way.length; i++) d = Math.min(d, near(a, z, way[i - 1], way[i])); return d; }; }
}
// too steep to stand something on
const steepAt = (c, x, z) => !c.town && (Math.abs(c.up(x, z + .9) - c.up(x, z - .9)) > .5 || Math.abs(c.up(x + .9, z) - c.up(x - .9, z)) > .5);
const HILLROCK = { palmkey: '#a08e70', ironisle: '#a4614a', skullrock: '#9c948a', turtlecay: '#9a9674', tallwood: '#7c6a54', coralcay: '#b4949a', ember: '#5c4a50', whalebone: '#a69c88', greenhook: '#7e8a74', stonehaven: '#868c94', cove: '#a08c74' };
const hillTone = {}; const toneOf = col => hillTone[col] || (hillTone[col] = (h => [.82, .66, .48, .3, .13, 0, -.2, -.45].map(t => rgb((t > 0 ? mix(h, [24, 16, 52], t) : mix(h, [255, 244, 204], -t)).map(Math.round))))(hex(col)));
/* lifts the painted ground p of scene c. base: the row of z = 0 at beach height */
function* liftGround(p, c, base) {
  const { w, h } = p, m = PPM * DS, up = PPM * DC, src = p.c.slice(), si = p.i.slice(), rows = Math.ceil(h / 2) + 2, cols = Math.ceil(w / 2) + 2, G = new Float32Array(cols * rows), X = x => (x + .5 - p.ox) / PPM, Zz = y => (base - y) / m, xs = Math.max(0, Math.floor(p.ox + (c.xw + 5.6) * PPM)), T = toneOf(HILLROCK[c.port.id] || '#a08c74'), dirt = rgb(hex(c.port.bare ? '#8a7868' : '#b89868')), lim = c.cliff;
  for (let j = 0; j < rows; j++) { const z = Math.min(lim, Zz(j * 2)); for (let i = Math.max(0, (xs >> 1) - 1); i < cols; i++) G[j * cols + i] = c.up(X(i * 2), z); }
  const hill = (x, y, d) => (at(x, y) - at(x, y + d)) / d * m;
  const at = (x, y) => { x = clamp(x / 2, 0, cols - 1.01); y = clamp(y / 2, 0, rows - 1.01); const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * cols + i; return (G[k] * (1 - u) + G[k + 1] * u) * (1 - v) + (G[k + cols] * (1 - u) + G[k + cols + 1] * u) * v; };
  const land = k => src[k] && (si[k] === 230 || si[k] === 231), grass = c.port.bare ? 0 : 1, top = Math.max(0, Math.round(base - lim * m));
  for (let x = xs; x < w; x++) { if ((x - xs) % 48 === 47) yield; for (let y = 0; y < h; y++) p.c[y * w + x] = 0, p.i[y * w + x] = 0;
    const xm = X(x); let H0 = at(x, 0), n0 = Math.round(-H0 * up);
    for (let y = 0; y < h; y++) { const k = y * w + x, H1 = y + 1 < h ? at(x, y + 1) : H0, n1 = Math.round(y + 1 - H1 * up), y0 = n0, gap = n1 - y0; let v = src[k]; const steep = y >= top && (hill(x, y, 1) > .95 || hill(x, y - 1, 2) > 1.1), g = v && !steep && land(k) && y >= top, zm = Zz(y);
      if (g) { const hx = (at(x + 4, y) - at(x - 4, y)) / .8, hz = (at(x, y - 4) - at(x, y + 4)) / (8 / m), foot = Math.max(at(x, y - 5) - H0, at(x - 5, y) - H0, at(x + 5, y) - H0); let f = 1 + clamp(hx * .34 + hz * .16, -.3, .24), sh = 0; for (let t = .3; t < 5.4; t += .3) if (at(x - t * SUNX * PPM, y + t * SUNZ * m) > H0 + t + .06) { sh = 1; break; }
        const d = c.way(xm, zm) + (hnz(xm * 9, zm * 9) - .5) * .9; if (d < .95) { const step = Math.hypot(hx, hz) > .16 && Math.abs(hz) > Math.abs(hx) * .8, r = hash(x * 7919 + y * 104729), wd = d > .78 ? .84 : 1; v = lit(dirt, (.9 + hnz(xm * 14, zm * 20) * .22 + (r < .06 ? -.16 : 0)) * wd); if (Math.hypot(hx, hz) > .22 && d < .82) { const q = step ? ((y % 6) + 6) % 6 : (((x + (y >> 2)) % 7) + 7) % 7; v = q === 0 ? T[1] : q === 1 ? T[6] : lit(v, .96); } }
        if (at(x, y) - at(x, y + 4) > .55) f *= 1.13; v = lit(v, f); if (sh) v = darkTo(v, .42); else if (foot > .5 && ((x + y) & 1 || foot > .8)) v = darkTo(v, .32); }
      if (!steep || !v) { for (let q = y0; q < Math.max(n1, y0 + 1); q++) if (q >= 0 && q < h && v) { p.c[q * w + x] = v; p.i[q * w + x] = si[k]; } }
      else { const topH = at(x, y - 7), botH = at(x, y + 7), lip = grass ? 1 + (hnz(x * .9, 5) * 4 | 0) : 1, side = clamp((at(x + 3, y) - at(x - 3, y)) * .5, -.25, .16);
        for (let r = 0; r < Math.max(1, gap); r++) { const Y = y0 + r, hh = lerp(H0, H1, r / Math.max(1, gap)), q = (topH - hh) * up | 0, left = (hh - botH) * up; if (Y < 0 || Y >= h) continue; const [f, e, id] = ROCK.blocks(xm + 60 + Math.sin(Y * .13) * .15, (base - Y) / PPM + 40, 1.15), [f2] = ROCK.blocks(xm + 9, (base - Y) / PPM + 5, .5); let b = .5 + f * .34 + f2 * .1 + side + (hnz(x * 3, Y * 4) - .5) * .22 - (e < .09 ? .26 : 0) - Math.max(0, 1 - left / 5) * .2 - (q < lip + 3 && q >= lip ? .2 : 0); let u = T[clamp((b * 8 + BAYER[(Y & 3) * 4 + (x & 3)] * .95) | 0, 0, 7)];
          if (q < lip) u = lit(v, q < 1 ? 1.14 : .88 - q * .04); else if (grass && f > .32 && hnz(x * 1.3 + 40, Y * 1.6) > .66) u = lit(rgb(hex(c.port.soil ? c.port.soil[1] : '#5a9a44')), .72 + f * .4); p.c[Y * w + x] = u; p.i[Y * w + x] = 230; } }
      H0 = H1; n0 = n1; } }
}
/* Grain: the small unevenness of real stuff. Every painted thing gets a little, in clumps and single specks, so nothing is a flat wash of color */
const grainAt = (x, y) => (hnz(x * .37 + 11, y * .37 + 5) - .5) * .13 + (hnz(x * 1.9, y * 2.3) - .5) * .13 + (hash(x * 7919 + y * 104729) - .5) * .09;
function grain(o, i, w, h, k = 1) { const ink = rgb(INK); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = y * w + x, v = o[q]; if (!v || v === ink || i[q] >= 254) continue; o[q] = lit(v, 1 + grainAt(x, y) * k); } }
