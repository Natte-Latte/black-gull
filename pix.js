/* Pixel-art sprite maker. Sprites are built from small shaded 3D parts, drawn at low resolution with four tones per color and a dark outline.
   Units are metres: x right, y up, z away from you. */
const INK = [26, 20, 34], hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgb = c => 0xff000000 | c[2] << 16 | c[1] << 8 | c[0];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - .47), ramps = {};
const ramp = c => ramps[c] || (ramps[c] = (h => [mix(mix(h, [30, 24, 70], .58), [0, 0, 0], .08), mix(h, [40, 30, 80], .28), h, mix(h, [255, 246, 200], .42)].map(rgb))(hex(c)));
class Pix {
  constructor(w, h, ppm, ox = w / 2, oy = h - 3, pitch = .1) { Object.assign(this, { w, h, ppm, ox, oy, id: 0, sp: Math.sin(pitch), cp: Math.cos(pitch), roll: 0, yaw: 0, px: 0, py: 0, tilt: 0 }); this.c = new Uint32Array(w * h); this.z = new Float32Array(w * h).fill(1e9); this.i = new Uint8Array(w * h); this.tg = new Uint8Array(w * h); this.tv = 0; this.pz = 0; this.wet = null; }
  at(x, y, z) { let a = x, b = y; if (this.roll) { const c = Math.cos(this.roll), s = Math.sin(this.roll); a = x * c + y * s; b = -x * s + y * c; } let d = z; if (this.tilt) { const c = Math.cos(this.tilt), s = Math.sin(this.tilt); const q = b * c + d * s; d = d * c - b * s; b = q; } if (this.yaw) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), q = a * c + d * s; d = d * c - a * s; a = q; } a += this.px; b += this.py; d += this.pz; return [this.ox + a * this.ppm, this.oy - (b * this.cp + d * this.sp) * this.ppm, (d * this.cp - b * this.sp) * this.ppm]; }
  dot(x, y, z, r, v) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const k = y * this.w + x; if (z >= this.z[k]) return; const t = clamp((v * 3.6 + BAYER[(y & 3) * 4 + (x & 3)] * .5) | 0, 0, 3); if (this.wet != null) { const Y = (this.oy - y) / this.ppm * this.cp - z / this.ppm * this.sp; if (Y < this.wet) { if (this.dry || (x + y) & 1) return; this.z[k] = z; this.c[k] = this.murk; this.i[k] = 255; return; } } this.z[k] = z; this.c[k] = r[t]; this.i[k] = this.id; this.tg[k] = this.tv; }
  part() { this.id = this.fix || this.id % 199 + 1; return this; } // fix: share one id so a smooth surface gets no seams
  ball(col, x, y, z, r, ry = r, flat) { this.part(); const [X, Y, Z] = this.at(x, y, z), R = ramp(col), a = r * this.ppm, b = ry * this.ppm; for (let j = Math.floor(Y - b); j <= Y + b; j++) for (let i = Math.floor(X - a); i <= X + a; i++) { const u = (i + .5 - X) / a, v = (j + .5 - Y) / b, q = 1 - u * u - v * v; if (q < 0) continue; const n = Math.sqrt(q); this.dot(i, j, Z - n * a, R, flat ?? .42 - u * .3 - v * .42 + n * .22); } return this; }
  bone(col, a, b, r, r2 = r) { this.part(); const [x0, y0, z0] = this.at(...a), [x1, y1, z1] = this.at(...b), R = ramp(col), p = this.ppm, m = Math.max(r, r2) * p + 1, dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1e-6; for (let j = Math.floor(Math.min(y0, y1) - m); j <= Math.max(y0, y1) + m; j++) for (let i = Math.floor(Math.min(x0, x1) - m); i <= Math.max(x0, x1) + m; i++) { const px = i + .5 - x0, py = j + .5 - y0, t = clamp((px * dx + py * dy) / L, 0, 1), q = Math.max(.62, (r + (r2 - r) * t) * p), ex = px - dx * t, ey = py - dy * t, d = (ex * ex + ey * ey) / (q * q); if (d > 1) continue; const n = Math.sqrt(1 - d); this.dot(i, j, z0 + (z1 - z0) * t - n * q, R, .42 - ex / q * .3 - ey / q * .42 + n * .2); } return this; }
  tri(col, a, b, c, light) { const A = this.at(...a), B = this.at(...b), C = this.at(...c), R = ramp(col), D = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (Math.abs(D) < .01) return this; if (light == null) { const u = B.map((v, i) => v - A[i]), v = C.map((q, i) => q - A[i]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l * (n[2] > 0 ? -1 : 1)); light = .4 - n[0] * .3 - n[1] * .5 - n[2] * .14; } for (let j = Math.floor(Math.min(A[1], B[1], C[1])); j <= Math.max(A[1], B[1], C[1]); j++) for (let i = Math.floor(Math.min(A[0], B[0], C[0])); i <= Math.max(A[0], B[0], C[0]); i++) { const x = i + .5, y = j + .5, u = ((x - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (y - A[1])) / D, v = ((B[0] - A[0]) * (y - A[1]) - (x - A[0]) * (B[1] - A[1])) / D; if (u < -.02 || v < -.02 || u + v > 1.02) continue; this.dot(i, j, A[2] + u * (B[2] - A[2]) + v * (C[2] - A[2]), R, light); } return this; }
  quad(col, a, b, c, d, l) { this.part(); this.tri(col, a, b, c, l); return this.tri(col, a, c, d, l); }
  slab(col, x, y, z, w, h, d) { const X = w / 2, D = d / 2; this.quad(col, [x - X, y, z - D], [x + X, y, z - D], [x + X, y + h, z - D], [x - X, y + h, z - D], .55); this.quad(col, [x - X, y + h, z - D], [x + X, y + h, z - D], [x + X, y + h, z + D], [x - X, y + h, z + D], .9); this.quad(col, [x + X, y, z - D], [x + X, y, z + D], [x + X, y + h, z + D], [x + X, y + h, z - D], .2); return this.quad(col, [x - X, y, z - D], [x - X, y, z + D], [x - X, y + h, z + D], [x - X, y + h, z - D], .75); }
  put(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) { const k = y * this.w + x; this.c[k] = typeof c === 'string' ? rgb(hex(c)) : c; this.i[k] = 254; this.z[k] = -1e6; } return this; }
  text(s, X, Y, size, col) { const [x, y] = [X, Y], c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = this.w; c.height = this.h; g.font = `${size * 1.2}px "Jersey 15", monospace`; g.textAlign = 'center'; const tw = g.measureText(s).width; if (tw > this.w * .84) g.font = `${Math.floor(size * this.w * .84 / tw)}px "Jersey 15", monospace`; g.fillText(s, x, y); const d = g.getImageData(0, 0, this.w, this.h).data; for (let k = 0; k < this.c.length; k++) if (d[k * 4 + 3] > 120) this.put(k % this.w, k / this.w, col); return this; }
  // materials: iron and gold catch the sun in a tight, bright glint, polished wood in a soft one, cloth hardly at all
  shine() { const { w, h, c, i, z } = this; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const k = y * w + x, p = i[k]; if (!c[k] || p >= 230 || i[k - 1] !== p || i[k + 1] !== p || i[k - w] !== p || i[k + w] !== p) continue; let nx = (z[k + 1] - z[k - 1]) * .5, ny = (z[k + w] - z[k - w]) * .5; if (!(Math.abs(nx) < 6 && Math.abs(ny) < 6)) continue; const l = Math.hypot(nx, ny, 1), v = c[k], R = v & 255, G = v >> 8 & 255, B = v >> 16 & 255, hi = Math.max(R, G, B), lo = Math.min(R, G, B), sat = (hi - lo) / (hi || 1), iron = sat < .22 && hi > 50 && hi < 190, gold = B < R * .42 && R > 165 && G > 100, cloth = hi > 205 && !gold; if (cloth) continue;
      const a = (iron || gold ? .34 : .56) ** 2, dn = Math.max(0, (nx * -.247 + ny * -.27 + .93) / l), q = dn * dn * (a * a - 1) + 1, D = a * a / (3.1416 * q * q), s = Math.floor(Math.min(iron || gold ? D * .32 : D * .07, .95) * 5 + BAYER[(y & 3) * 4 + (x & 3)] * .5 + .5) / 5; if (s <= 0) continue; const f = iron ? [225, 232, 245] : gold ? [255, 236, 160] : [255, 226, 180], m = t => Math.min(255, Math.round(t)), e = iron || gold ? .95 : .4; c[k] = (v & 0xff000000 | m(B + (f[2] - B) * s * e) << 16 | m(G + (f[1] - G) * s * e) << 8 | m(R + (f[0] - R) * s * e)) >>> 0; } }
  // materials, worked in when the picture is made so they cost nothing as she sails: a warm rim where the sun catches an edge, a grain along the wood, a cool bright edge on iron, and sails that fold softly and glow where the light comes through them
  mat() { const { w, h, c, i } = this, N = typeof NZ !== 'undefined' ? NZ : null, m = (v, f, t) => { const R = v & 255, G = v >> 8 & 255, B = v >> 16 & 255; return (v & 0xff000000 | Math.min(255, Math.round(B + (f[2] - B) * t)) << 16 | Math.min(255, Math.round(G + (f[1] - G) * t)) << 8 | Math.min(255, Math.round(R + (f[0] - R) * t))) >>> 0; }, sc = (v, k) => (v & 0xff000000 | Math.min(255, (v >> 16 & 255) * k) << 16 | Math.min(255, (v >> 8 & 255) * k) << 8 | Math.min(255, (v & 255) * k)) >>> 0;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const k = y * w + x, p = i[k], v = c[k]; if (!v || p >= 254) continue; const R = v & 255, G = v >> 8 & 255, B = v >> 16 & 255, hi = Math.max(R, G, B), lo = Math.min(R, G, B), sat = (hi - lo) / (hi || 1), cloth = p >= 225 && p <= 228, gold = B < R * .42 && R > 165 && G > 100, iron = !cloth && !gold && sat < .22 && hi > 40 && hi < 200, wood = !cloth && !gold && R > G && G >= B && R - B > 26 && hi < 236, rim = !c[k - w] || !c[k - 1] || (i[k - w] !== p && i[k - w] < 254 && c[k - w] && !c[k - w - w]);
      let o = v; const n = N ? N[((x * 5) & 255) + (((y * .45) | 0) & 255) * 256] / 255 - .5 : 0;
      if (wood) { o = sc(o, 1 + n * .2); if (rim) o = m(o, [255, 222, 160], .34); }
      else if (iron || gold) { const top = rim || i[k - w] !== p || i[k - 1] !== p, bot = !c[k + w] || !c[k + 1] || i[k + w] !== p; if (top) o = m(o, iron ? [232, 240, 255] : [255, 248, 200], .62); else if (bot) o = sc(o, .72); else if (i[k - w - w] !== p && y > 1) o = m(o, iron ? [200, 214, 236] : [255, 236, 170], .3); }
      else if (cloth) { const f = N ? N[((x * 2) & 255) + (((y * .3) | 0) & 255) * 256] / 255 - .5 : 0, fold = Math.sin(x * .9 + y * .25 + f * 6) * .1; o = sc(o, 1 + fold); if (hi < 175) o = m(o, [255, 214, 150], .1); if (rim) o = m(o, [255, 236, 200], .18); }
      c[k] = o; } }
  done(line = true) { if (this.w * this.h < 160000) { this.shine(); if (this.w * this.h > 400) this.mat(); } const { w, h, c, i, z } = this, o = new Uint32Array(c), ink = rgb(INK); if (line) { const soft = line === 'soft', thr = this.ppm * .05, N = [0, 0, 0, 0]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x, ik = i[k]; if (ik === 255) continue; N[0] = x ? k - 1 : -1; N[1] = x < w - 1 ? k + 1 : -1; N[2] = y ? k - w : -1; N[3] = y < h - 1 ? k + w : -1; // v56: the same outline as before, worked out without making new lists for every pixel, so a ship's picture is made faster
    if (!c[k]) { let q = -1; for (let e = 0; e < 4; e++) { const r = N[e]; if (r >= 0 && c[r] && i[r] !== 255) { q = r; break; } } if (q >= 0) { if (soft) { const v = c[q]; o[k] = (0xd8000000 | (v >> 16 & 255) * .36 + 12 << 16 | (v >> 8 & 255) * .32 + 6 << 8 | (v & 255) * .34 + 4) >>> 0; } else o[k] = ink; } }
    else if (ik < 254) for (let e = 0; e < 4; e++) { const q = N[e]; if (q >= 0 && c[q] && i[q] !== ik && i[q] < 254 && z[k] - z[q] > thr) { const v = c[k]; o[k] = 0xff000000 | (v >> 16 & 255) * .58 << 16 | (v >> 8 & 255) * .54 << 8 | (v & 255) * .6; break; } } } }
    grain(o, i, w, h, this.grit ?? (this.ppm < 6 ? .55 : 1)); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(o.buffer), w, h), 0, 0); const out = { cv, w, h, ox: this.ox, oy: this.oy, ppm: this.ppm }; if (this.keep) out.raw = o; return out; }
}

function wetPix(o) { const { w, h } = o, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), src = o.cv.getContext('2d').getImageData(0, 0, w, h), d = src.data, out = g.createImageData(w, h), e = out.data, L = k => d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11;
  // where water lies: a smooth field drawn long along the planks, with ragged edges, only on the deck planks
  const nb = (x, y) => { if (typeof NZ === 'undefined') return 0; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, q = (a, b) => NZ[(a & 255) + (b & 255) * 256]; return ((q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v) / 255; };
  const P = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; if (o.wm && !o.wm[k]) continue; P[k] = nb(x * .34, y * .12 + 40) * .8 + nb(x * .9 + 9, y * .45) * .2; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = y * w + x, k = q * 4; if (!d[k + 3]) continue;
    // all wet wood goes darker and a touch richer brown
    let r = d[k] * .7, gg = d[k + 1] * .6, b = d[k + 2] * .54; const p = d[k + 3] < 250 ? 0 : P[q], wet = Math.min(1, Math.max(0, (p - .63) / .05));
    if (wet > 0) { const f = 1 - .32 * wet; r *= f; gg *= f * .97; b *= f * .95; r += (70 - r) * .12 * wet; gg += (88 - gg) * .12 * wet; b += (112 - b) * .16 * wet; // the puddle: deeper wet wood seen through still water
      const up2 = y > 1 ? q - w - w : q, edge = wet > .25 && (!o.wm || o.wm[up2]) && P[up2] < .6425 && ((x * 7 + y * 3) % 5); if (edge) { r += (190 - r) * .34; gg += (204 - gg) * .34; b += (222 - b) * .34; } } // a thin line of sky along its far edge
    else if (y < h - 1 && d[k + w * 4 + 3] && L(k) - L(k + w * 4) > 12 && (!o.wm || o.wm[q])) { r += (180 - r) * .16; gg += (190 - gg) * .16; b += (205 - b) * .16; } // the lit edge of a plank catches a little sheen
    e[k] = r; e[k + 1] = gg; e[k + 2] = b; e[k + 3] = d[k + 3]; }
  g.putImageData(out, 0, 0); return c; }

/* ---------- ships, towns, ice and labels ---------- */
const VIEW = .82; // how steeply we look down on the sea
// a closed box: all five faces you can see, lit by their slope
function box(p, col, x, y, z, w, h, d, lit) { const X = w / 2, D = d / 2, c = [[x - X, y, z - D], [x + X, y, z - D], [x + X, y, z + D], [x - X, y, z + D]], t = c.map(([a, b, e]) => [a, b + h, e]), L = lit ? [.72, .5, .6, .82] : []; p.quad(col, t[0], t[1], t[2], t[3], lit ? .95 : undefined); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; p.quad(col, c[i], c[j], t[j], t[i], L[i]); } return p; }
function hullW(v, B) { let w = B / 2; if (v > .15) w *= Math.max(0, 1 - ((v - .15) / .85) ** 2) ** .75; if (v < -.78) w *= Math.sqrt(Math.max(0, 1 - ((-v - .78) / .22) ** 2 * .65)); return w; }
// a steamship of the 1910s seen from above at heading `yaw` (radians clockwise from north), `px` pixels long
function shipPix(d, yaw, px) {
  const L = d.len, B = d.beam * 1.45, ppm = px / L, S = Math.ceil(px * 1.12 + d.deck * ppm * 9 + 14), p = new Pix(S, S, ppm, S / 2, S / 2 + d.deck * ppm * 2, VIEW); p.yaw = yaw;
  const N = 14, ring = [], H = v => d.deck * (1 + .35 * Math.max(0, v) ** 2 + .1 * Math.max(0, -v) ** 2), band = d.deck * .28;
  for (let i = 0; i <= N; i++) { const v = i / N * 2 - 1; ring.push({ z: v * L / 2, w: hullW(v, B), h: H(v), v }); }
  for (let i = 0; i < N; i++) { const a = ring[i], b = ring[i + 1]; for (const s of [-1, 1]) { p.quad(d.band, [s * a.w, 0, a.z], [s * b.w, 0, b.z], [s * b.w, band, b.z], [s * a.w, band, a.z]); p.quad(d.hull, [s * a.w, band, a.z], [s * b.w, band, b.z], [s * b.w, b.h, b.z], [s * a.w, a.h, a.z]); } p.quad('#c8a878', [-a.w, a.h, a.z], [a.w, a.h, a.z], [b.w, b.h, b.z], [-b.w, b.h, b.z]); }
  const st = ring[0]; p.quad(d.hull, [-st.w, band, st.z], [st.w, band, st.z], [st.w, st.h, st.z], [-st.w, st.h, st.z]); p.quad(d.band, [-st.w, 0, st.z], [st.w, 0, st.z], [st.w, band, st.z], [-st.w, band, st.z]);
  const deckY = d.deck, tierH = Math.max(2.4, d.deck * .55), zc = -L * .04; let top = deckY, topLen = L * .3;
  if (d.holds) { for (const z of [L * .28, L * .14, -L * .2, -L * .32]) box(p, '#6a4a34', 0, deckY, z, B * .55, .8, L * .08); }
  for (let t = 0; t < d.house; t++) { const len = L * (d.holds ? .16 - t * .04 : [.5, .42, .34, .26][t] - (d.house === 1 ? .12 : 0)), w = B * (.74 - t * .06); box(p, t ? d.top : (d.house > 2 ? d.hull : d.top), 0, top, zc, w, tierH, len); top += tierH; topLen = len; }
  box(p, d.top, 0, top, zc + topLen * .44, B * .6, tierH * .8, Math.max(2.5, L * .03)); // the bridge
  const boats = Math.min(8, Math.round(L / 34)); for (let i = 0; i < boats; i++) for (const s of [-1, 1]) p.ball('#f4f4f4', s * B * .32, top + .3, zc - topLen * .4 + i * topLen * .8 / Math.max(1, boats - 1), Math.max(.9, B * .05), Math.max(.6, B * .03));
  const fun = []; for (let i = 0; i < d.funnels; i++) { const z = zc + (d.funnels === 1 ? 0 : topLen * (.3 - i * .6 / (d.funnels - 1))), r = Math.max(1.3, B * .11), h = Math.max(5, d.deck * 2); p.bone(d.fun, [0, top, z], [0, top + h * .82, z], r); p.bone('#1a1622', [0, top + h * .8, z], [0, top + h, z], r * 1.02); fun.push([z, top + h]); }
  const mh = d.deck * 3.4 + 6; if (d.masts) { p.bone('#7a5238', [0, deckY, L * .36], [0, deckY + mh, L * .36], Math.max(.3, B * .02)); p.bone('#7a5238', [-B * .25, deckY + mh * .75, L * .36], [B * .25, deckY + mh * .75, L * .36], Math.max(.2, B * .012)); } if (d.masts > 1) p.bone('#7a5238', [0, deckY, -L * .38], [0, deckY + mh * .9, -L * .38], Math.max(.3, B * .02));
  const s = p.done(); s.fun = fun; s.ppm = ppm; return s;
}
// a schooner for the traffic lanes
function sailPix(yaw, px, col = '#5a3a2a') {
  const L = 34, B = 7, ppm = px / L, S = Math.ceil(px * 1.5 + 30), p = new Pix(S, S, ppm, S / 2, S / 2 + 8 * ppm, VIEW); p.yaw = yaw;
  for (let i = 0; i < 10; i++) { const a = i / 10 * 2 - 1, b = (i + 1) / 10 * 2 - 1; for (const s of [-1, 1]) p.quad(col, [s * hullW(a, B), 0, a * L / 2], [s * hullW(b, B), 0, b * L / 2], [s * hullW(b, B), 2.2, b * L / 2], [s * hullW(a, B), 2.2, a * L / 2]); p.quad('#c8a070', [-hullW(a, B), 2.2, a * L / 2], [hullW(a, B), 2.2, a * L / 2], [hullW(b, B), 2.2, b * L / 2], [-hullW(b, B), 2.2, b * L / 2]); }
  for (const z of [6, -5]) { p.bone('#4a3024', [0, 2.2, z], [0, 22, z], .35); p.tri('#f4ecd8', [0, 21, z - .5], [0, 4, z - .5], [0, 4, z - 10]); } p.tri('#f4ecd8', [0, 20, 6], [0, 3.5, 17.5], [0, 3.5, 7]);
  return p.done();
}
// a small harbour town of brick, stone and red roofs
function townPix(seed, big) {
  const R = rng(seed), p = new Pix(big ? 90 : 64, big ? 70 : 52, 2.6, big ? 45 : 32, big ? 58 : 42, VIEW), n = big ? 16 : 8, walls = ['#e8dcc0', '#c8a888', '#a8604a', '#d8c8a8', '#f0e8d8'], roofs = ['#b8402a', '#8a3a2a', '#4a4a5a', '#c86a3a'];
  for (let i = 0; i < n; i++) { const x = (R() - .5) * (big ? 26 : 16), z = (R() - .5) * (big ? 14 : 9), w = 2.6 + R() * 2.4, h = 2 + R() * (big ? 6 : 3), d = 2.6 + R() * 2; box(p, walls[R() * 5 | 0], x, 0, z, w, h, d, 1); const rc = roofs[R() * 4 | 0]; p.quad(rc, [x - w / 2, h, z - d / 2], [x + w / 2, h, z - d / 2], [x + w / 2, h + 1.4, z], [x - w / 2, h + 1.4, z]); p.quad(rc, [x - w / 2, h + 1.4, z], [x + w / 2, h + 1.4, z], [x + w / 2, h, z + d / 2], [x - w / 2, h, z + d / 2]); }
  box(p, '#d8d0c0', (R() - .5) * 8, 0, 2, 2.2, 8, 2.2, 1); p.bone('#5a6a7a', [(0), 8, 2], [0, 11, 2], .5, .05); // church and spire
  for (let i = 0; i < (big ? 3 : 2); i++) p.bone('#7a5238', [(R() - .5) * 20, 0, -6], [(R() - .5) * 20, 9, -6], .25); // cranes on the quay
  return p.done();
}
// New York: Lower Manhattan's towers, the tallest with a green copper crown
function cityPix() {
  const R = rng(9), p = new Pix(120, 120, 2.2, 60, 104, VIEW), cols = ['#d8ccb0', '#b8a888', '#e8e0cc', '#a89880', '#c8b8a0'];
  for (let i = 0; i < 26; i++) { const x = (R() - .5) * 34, z = (R() - .5) * 18 + 4, h = 4 + R() ** 2 * 26 + (Math.abs(x) < 8 ? 8 : 0); box(p, cols[R() * 5 | 0], x, 0, z, 3 + R() * 3, h, 3 + R() * 3, 1); }
  box(p, '#e8e0d0', -2, 0, 0, 4, 34, 4, 1); box(p, '#e8e0d0', -2, 34, 0, 3, 6, 3, 1); p.bone('#5fae94', [-2, 40, 0], [-2, 46, 0], 1.4, .1); // the tall one
  return p.done();
}
// the Statue of Liberty on her island
function libertyPix() {
  const p = new Pix(44, 70, 1.9, 22, 62, .7); p.ball('#5a8a4a', 0, 0, 0, 7, 2.2); box(p, '#c8b8a0', 0, 0, 0, 7, 2, 7, 1); box(p, '#d8ccb4', 0, 2, 0, 4.6, 8, 4.6, 1); box(p, '#c8b8a0', 0, 10, 0, 5.2, 1, 5.2, 1);
  const g = '#6fc0a0'; p.bone(g, [0, 11, 0], [0, 22, 0], 2.2, 1.3); p.ball(g, 0, 23.4, 0, 1.4); p.bone(g, [1, 19, 0], [2.4, 27, 0], .55); p.ball('#ffc23a', 2.5, 28, 0, .9); p.bone(g, [-1, 18, 0], [-1.8, 15, -1], .5); for (let i = -2; i <= 2; i++) p.bone(g, [0, 24.3, 0], [i * .7, 25.8, -.4], .2);
  return p.done();
}
function bergPix(seed) { const R = rng(seed), p = new Pix(40, 34, 1.6, 20, 24, VIEW); for (let i = 0; i < 7; i++) p.ball(i % 3 ? '#e8f4f8' : '#b8dcec', (R() - .5) * 9, R() * 3, (R() - .5) * 6, 3 + R() * 3, 2 + R() * 4); return p.done(); }
// crisp pixel lettering with a dark outline
const labels = new Map();
function labelPix(s, size, col = '#ffffff', ink = '#1a1422') {
  const key = [s, size, col, ink].join(); if (labels.has(key)) return labels.get(key);
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); g.font = `${size * 1.2}px "Jersey 15", monospace`; const w = Math.ceil(g.measureText(s).width) + 4, h = size + 6; c.width = w; c.height = h; g.font = `${size * 1.2}px "Jersey 15", monospace`; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.fillText(s, 2, size + 2);
  const d = g.getImageData(0, 0, w, h).data, on = new Uint8Array(w * h); for (let i = 0; i < on.length; i++) on[i] = d[i * 4 + 3] > 110; const o = new Uint32Array(w * h), C = rgb(hex(col)), K = rgb(hex(ink));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; if (on[k]) o[k] = C; else if ((x && on[k - 1]) || (x < w - 1 && on[k + 1]) || (y && on[k - w]) || (y < h - 1 && on[k + w]) || (y && x && on[k - w - 1])) o[k] = K; }
  g.putImageData(new ImageData(new Uint8ClampedArray(o.buffer), w, h), 0, 0); const out = { cv: c, w, h }; labels.set(key, out); return out;
}

/* ---------- sailing ships of the pirate age ---------- */
// a wooden sailing ship: hull, deck, masts with square sails and a flag at the main top
function rigPix(d, yaw, px, flag = '#1a1422') {
  const L = d.len, B = d.beam * 1.5, ppm = px / L, mh = d.deck * 3.2 + L * .42, S = Math.ceil(px * 1.2 + mh * ppm * 1.6 + 16), p = new Pix(S, S, ppm, S / 2, S / 2 + mh * ppm * .45, VIEW); p.yaw = yaw;
  const N = 12, ring = [], H = v => d.deck * (1 + .5 * Math.max(0, v) ** 2 + .55 * Math.max(0, -v - .55) * 1.6), band = d.deck * .3;
  for (let i = 0; i <= N; i++) { const v = i / N * 2 - 1; ring.push({ z: v * L / 2, w: hullW(v, B) * (v < -.8 ? 1.05 : 1), h: H(v) }); }
  for (let i = 0; i < N; i++) { const a = ring[i], b = ring[i + 1]; for (const s of [-1, 1]) { p.fix = s < 0 ? 200 : 201; p.quad(d.band, [s * a.w, 0, a.z], [s * b.w, 0, b.z], [s * b.w, band, b.z], [s * a.w, band, a.z]); p.fix += 2; p.quad(d.hull, [s * a.w, band, a.z], [s * b.w, band, b.z], [s * b.w, b.h, b.z], [s * a.w, a.h, a.z]); } p.fix = 204; p.quad('#b08a5a', [-a.w, a.h, a.z], [a.w, a.h, a.z], [b.w, b.h, b.z], [-b.w, b.h, b.z]); } p.fix = 0;
  const st = ring[0]; p.quad(d.hull, [-st.w, 0, st.z], [st.w, 0, st.z], [st.w, st.h, st.z], [-st.w, st.h, st.z]);
  box(p, d.hull, 0, d.deck, -L * .38, B * .6, d.deck * .7, L * .16); // the quarterdeck cabin
  p.bone('#6a4a34', [0, d.deck * 1.2, L * .5], [0, d.deck * 2.2, L * .72], Math.max(.25, B * .02)); // bowsprit
  const masts = d.masts || 1, zs = masts === 1 ? [L * .08] : masts === 2 ? [L * .2, -L * .14] : [L * .26, 0, -L * .24];
  zs.forEach((z, i) => { const h = mh * (i === 1 || masts === 1 ? 1 : .86); p.bone('#5a3a28', [0, d.deck, z], [0, d.deck + h, z], Math.max(.3, B * .025));
    for (const [y0, y1, wd] of [[.3, .62, .5], [.66, .92, .36]]) { const a = d.deck + h * y0, b = d.deck + h * y1, wa = B * wd * 1.25, bel = B * .45; for (const sd of [-1, 1]) p.quad(d.sail, [0, b, z + bel * .6], [sd * wa, b, z], [sd * wa * 1.05, a, z + bel * .3], [0, a, z + bel], sd < 0 ? .82 : .62); }
    if (i === (masts === 3 ? 1 : 0)) p.quad(flag, [0, d.deck + h, z], [0, d.deck + h, z - B * .5], [0, d.deck + h * .92, z - B * .5], [0, d.deck + h * .92, z]); });
  p.tri(d.sail, [0, d.deck + mh * .8, zs[0] + .4], [0, d.deck + 1.2, zs[0] + L * .42], [0, d.deck + 1.2, zs[0] + 1], .75); // the jib
  const s = p.done(); s.ppm = ppm; return s;
}
// your hideout: shacks on stilts, palms, a jetty and a black flag
function covePix() {
  const R = rng(4), p = new Pix(110, 90, 2.4, 55, 74, VIEW);
  for (let i = 0; i < 5; i++) { const x = (R() - .5) * 30, z = (R() - .5) * 12, w = 4 + R() * 3, h = 3 + R() * 2.5, d = 4; box(p, ['#8a6a48', '#a07850', '#6a5038'][i % 3], x, 0, z, w, h, d, 1); p.quad('#c8a060', [x - w / 2 - .5, h, z - d / 2 - .5], [x + w / 2 + .5, h, z - d / 2 - .5], [x + w / 2, h + 1.6, z], [x - w / 2, h + 1.6, z]); p.quad('#b08a50', [x - w / 2, h + 1.6, z], [x + w / 2, h + 1.6, z], [x + w / 2 + .5, h, z + d / 2 + .5], [x - w / 2 - .5, h, z + d / 2 + .5]); }
  for (let i = 0; i < 5; i++) { const x = (R() - .5) * 40, z = (R() - .5) * 16 - 4, h = 7 + R() * 5, lx = x + (R() - .5) * 3; p.bone('#8a6a48', [x, 0, z], [lx, h, z], .45, .3); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; p.bone('#3f8a3a', [lx, h, z], [lx + Math.cos(a) * 3.4, h - 1.4, z + Math.sin(a) * 2.4], .55, .2); } }
  p.bone('#5a3a28', [14, 0, -8], [14, 16, -8], .3); p.quad('#1a1422', [14, 16, -8], [20, 16, -8], [20, 12.5, -8], [14, 12.5, -8], .3); p.ball('#f4f4f4', 17, 14.4, -8.3, .9, .9, .9); // the black flag
  return p.done();
}
