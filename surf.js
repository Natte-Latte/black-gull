/* Where the sea meets the land when you are ashore. Every beach slopes down under the water, all the way round, and waves roll in along it: a face,
   a lip that breaks, foam that tears into lace, a thin sheet that runs up the sand and drains away, and spray where it hits rocks, pilings and quays.
   The shore is measured once, when the ground is painted. After that only the strip of water beside it is worked out for each picture. */
const SURF = (() => {
  const RISE = 10, OUT = 32, P = 5.8, N = 128, LACE = new Float32Array(N * N);
  { const R = rng(71), pts = []; for (let i = 0; i < 330; i++) pts.push([R() * N, R() * N]); const near = Array.from({ length: 256 }, () => []); for (const q of pts) near[(q[1] >> 3) * 16 + (q[0] >> 3)].push(q);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 99, b = 99; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) for (const q of near[((y >> 3) + j & 15) * 16 + ((x >> 3) + i & 15)]) { let dx = Math.abs(q[0] - x), dy = Math.abs(q[1] - y); if (dx > 64) dx = N - dx; if (dy > 64) dy = N - dy; const d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } LACE[y * N + x] = b - a; } }
  const lace = (x, y) => LACE[(y & 127) << 7 | x & 127], h1 = n => { n = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return n - Math.floor(n); }, nz2 = (x, y, s) => { x = x / s & 255; y = y / s & 255; return NZ[y << 8 | x] / 255; };
  const soft = (x, y, s) => { const X = x / s + 900, Y = y / s + 900, i = X | 0, j = Y | 0, u = X - i, v = Y - j, q = (a, b) => NZ[(b & 255) << 8 | a & 255] / 255; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  // which land each bit of water is nearest to, and how far off
  function* measure(w, h, solid) {
    const sx = new Int16Array(w * h).fill(-1), sy = new Int16Array(w * h), d2 = new Float32Array(w * h).fill(1e9); for (let k = 0; k < w * h; k++) if (solid[k]) { sx[k] = k % w; sy[k] = k / w | 0; d2[k] = 0; }
    const try_ = (k, x, y, q) => { if (sx[q] < 0) return; const dx = x - sx[q], dy = y - sy[q], e = dy > 0 ? dy * .78 : dy * 1.25, d = dx * dx + e * e; if (d < d2[k]) { d2[k] = d; sx[k] = sx[q]; sy[k] = sy[q]; } };
    for (let y = 0; y < h; y++) { if (y % 70 === 69) yield; for (let x = 0; x < w; x++) { const k = y * w + x; if (!d2[k]) continue; if (x) try_(k, x, y, k - 1); if (y) { try_(k, x, y, k - w); if (x) try_(k, x, y, k - w - 1); if (x < w - 1) try_(k, x, y, k - w + 1); } } for (let x = w - 2; x >= 0; x--) { const k = y * w + x; if (d2[k]) try_(k, x, y, k + 1); } }
    for (let y = h - 1; y >= 0; y--) { if (y % 70 === 69) yield; for (let x = w - 1; x >= 0; x--) { const k = y * w + x; if (!d2[k]) continue; if (x < w - 1) try_(k, x, y, k + 1); if (y < h - 1) { try_(k, x, y, k + w); if (x) try_(k, x, y, k + w - 1); if (x < w - 1) try_(k, x, y, k + w + 1); } } for (let x = 1; x < w; x++) { const k = y * w + x; if (d2[k]) try_(k, x, y, k - 1); } }
    return { sx, sy, d2 };
  }
  function rockPix(v) { const p = new Pix(26, 24, PPM, 13, 16, DP), R = rng(400 + v), n = 3 + v % 3; for (let i = 0; i < n; i++) p.ball(['#7d746c', '#8f867c', '#6d655f'][i % 3], (R() - .5) * 1.1, -.05 + R() * .1, (R() - .5) * .7, .34 + R() * .34, .3 + R() * .3); p.keep = 1; return p.done(); }
  // paint the slope onto the finished ground and remember the strip where the waves are drawn
  function* build(p, c, out) {
    const { w, h } = p, solid = new Uint8Array(w * h), kind = new Uint8Array(w * h); for (let k = 0; k < w * h; k++) if (p.c[k]) solid[k] = 1;
    const xw = p.ox + c.xw * PPM, m = yield* measure(w, h, solid); yield; const g = out.cv.getContext('2d'), px = out.raw, im = new ImageData(new Uint8ClampedArray(px.buffer), w, h); out.raw = null; let R = 0, G = 0, B = 0, n = 0; for (let k = 0; k < w * h && n < 4000; k += 7) if (p.i[k] === 230) { const v = p.c[k]; R += v & 255; G += v >> 8 & 255; B += v >> 16 & 255; n++; } n ||= 1; R /= n; G /= n; B /= n;
    const X = [], Y = [], U = [], N1 = [], N2 = [], K = [], row = new Int32Array(h + 1), em = [], used = new Set(), beach = !c.town;
    for (let y = 0; y < h; y++) { if (y % 70 === 69) yield; for (let x = 0; x < w; x++) { const k = y * w + x; if (solid[k] || m.sx[k] < 0) continue; const d = Math.sqrt(m.d2[k]); if (d > RISE + OUT) continue; const q = m.sy[k] * w + m.sx[k], id = p.i[q]; kind[k] = beach && (id === 230 || id === 231) ? 1 : m.sx[k] >= xw - 4 && !c.wild && m.sy[k] <= y + 2 ? 3 : 0; if (kind[k] !== 1) continue;
      const a = soft(x, y, 5), b = hash(x * 7919 + y * 104729), t = d / RISE; let f, al = 1; // sand, dry at the top, darker where the last wave reached, then going under
      if (d < RISE) { const wet = clamp((t - .28 - (soft(m.sx[k], m.sy[k], 9) - .5) * .5) * 5, 0, 1); f = .97 - t * .1 - wet * .2 + (a - .5) * .1; if (b < .07) f *= .88; else if (b > .97) f *= 1.09; if (!wet && t > .16 && b > .45 && b < .47) f *= .6; const cool = wet * .1; px[k] = 0xff000000 | Math.min(255, B * f * (1 + cool)) << 16 | Math.min(255, G * f) << 8 | Math.min(255, R * f * (1 - cool)); if (b > .9985) px[k] = 0xffe8ecf8; }
      else { const s = (d - RISE) / 17; al = s < 1 ? (1 - s) ** 1.4 * .86 : 0; if (al > .02) { f = .66 - s * .08 + (a - .5) * .12; const e = clamp(s * 1.5 + .28, 0, 1); px[k] = (al * 255 | 0) << 24 | (B * f * (1 - e) + 168 * e) << 16 | (G * f * (1 - e) + 160 * e) << 8 | (R * f * (1 - e) + 74 * e); } else px[k] = 0; } } }
    yield; g.putImageData(im, 0, 0); yield;
    // a few rocks awash, clear of where the ship lies
    const hit = new Uint8Array(w * h); if (beach) { const Q = rng(c.port.id.length * 97 + 13), got = []; for (let t = 0; t < 900 && got.length < (c.wild ? 11 : 5); t++) { const x = 20 + Q() * (w - 40) | 0, y = 20 + Q() * (h - 40) | 0, k = y * w + x; if (kind[k] !== 1) continue; const d = Math.sqrt(m.d2[k]), z = (p.oy - y) / (PPM * DS); if (d < RISE - 2 || d > RISE + 9 || x < xw + 10 && Math.abs(z) < c.dockL + 6 || got.some(q => Math.hypot(q[0] - x, q[1] - y) < 46)) continue; got.push([x, y]); const s = rockPix(got.length), sg = s.raw, x0 = Math.round(x - s.ox), y0 = Math.round(y - s.oy); g.fillStyle = 'rgba(12,24,48,.25)'; g.beginPath(); g.ellipse(x + 3, y + 1, 9, 4, 0, 0, 6.2832); g.fill(); g.drawImage(s.cv, x0, y0); for (let b = 0; b < s.h; b++) for (let a = 0; a < s.w; a++) if (sg[b * s.w + a] >>> 24 > 99) hit[(y0 + b) * w + x0 + a] = 1; em.push({ x, y: y - 3, nx: -.5, k: 2, n: soft(m.sx[k], m.sy[k], 7), j: em.length }); } }
    yield; for (let y = 0; y < h; y++) { if (y % 70 === 69) yield; row[y] = X.length; for (let x = 0; x < w; x++) { const k = y * w + x, t = kind[k]; if (!t || hit[k]) continue; const u = Math.sqrt(m.d2[k]) - (t === 1 ? RISE : 0); if (u > (t === 1 ? OUT : 22)) continue; let r = 0; if (beach) for (let q = 1; q < 5 && !r; q++) if (x > q && x < w - q && y > q && y < h - q && (hit[k - q] || hit[k + q] || hit[k - w * q] || hit[k + w * q])) r = 5 - q; const n1 = soft(m.sx[k], m.sy[k], 7); X.push(x); Y.push(y); U.push(u); N1.push(n1); N2.push(soft(x, y, 1.7)); K.push(t + r * 4);
      if (Math.abs(u - (t === 1 ? 0 : .8)) < .7) { const cell = (x / 9 | 0) + ',' + (y / 9 | 0); if (!used.has(cell)) { used.add(cell); const dx = x - m.sx[k]; em.push({ x, y, nx: clamp(dx / 8, -1, 1), k: t, n: n1, j: em.length }); } } } } row[h] = X.length;
    return { X: Int16Array.from(X), Y: Int16Array.from(Y), U: Float32Array.from(U), N1: Float32Array.from(N1), N2: Float32Array.from(N2), K: Uint8Array.from(K), row, em, h };
  }
  const PAD = 8; let cv, cg, im, buf, bw = 0, bh = 0, was = {}; const WHITE = 0xfffbf4, FOAM = 0xf2f0dc, PALE = 0xe0dab0;
  // ox, oy: where the ground's top left corner is on the screen
  function draw(g, s, ox, oy, W, H, T) {
    if (!s) return; const dx = ox - was.ox, dy = oy - was.oy; if (was.s !== s || was.W !== W || was.H !== H || Math.abs(T - was.T) > .038 || Math.abs(dx) > PAD || Math.abs(dy) > PAD) { was = { s, ox, oy, W, H, T }; paint(s, ox + PAD, oy + PAD, W + PAD * 2, H + PAD * 2, T); g.drawImage(cv, -PAD, -PAD); } else g.drawImage(cv, dx - PAD, dy - PAD);
  }
  function paint(s, ox, oy, W, H, T) {
    if (bw !== W || bh !== H) { cv = document.createElement('canvas'); cv.width = bw = W; cv.height = bh = H; cg = cv.getContext('2d'); im = cg.createImageData(W, H); buf = new Uint32Array(im.data.buffer); }
    const y0 = clamp(-oy, 0, s.h), y1 = clamp(H - oy, 0, s.h), { X, Y, U, N1, N2, K } = s, a0 = s.row[y0], a1 = s.row[y1]; buf.fill(0); const drift = T * 2.2 | 0;
    const base = T / P; for (let i = a0; i < a1; i++) {
      const x = X[i] + ox; if (x < 0 || x >= W) continue; const u = U[i], n1 = N1[i], n2 = N2[i], kd = K[i] & 3, rk = K[i] >> 2; let al = 0, col = PALE;
      if (kd === 1) for (let k = 0; k < 2; k++) {
        const ph = base + n1 * 1.5 + k * .5, id = Math.floor(ph), t = ph - id, amp = .62 + .38 * h1(id * 3.7 + k * 9.1); let c = 0, a = 0;
        if (t < .56) { const q = t / .56, f = 27 * (1 - q) ** 1.2, v = u - f + (n2 - .5) * 5; if (u < -1) continue;
          if (v < 0) { if (v > -5) { c = 0xc8c078; a = (.1 + .3 * q) * (1 + v / 5) * amp; } }
          else if (v < 1 + q * 1.3 && n2 + q * .95 * amp > .66) { c = WHITE; a = .45 + .55 * q; }
          else { const tail = 4 + 15 * q, r = v / tail; if (r < 1) { if (lace(X[i] + drift, Y[i] - drift) < (.35 + 1.75 * q) * amp * (1 - r) ** .7) { c = FOAM; a = .35 + .5 * q; } else if (r < .5) { c = 0xb8b468; a = .2 * q * (1 - r * 2); } } } }
        else { const q = (t - .56) / .44, reach = 9.5 * amp, f = q < .32 ? -reach * (1 - (1 - q / .32) ** 2) : lerp(-reach, 2.5, ((q - .32) / .68) ** 1.3), v = u - f + (n2 - .5) * 3.6; if (v > 0 && u < 15) { const s = 1 - q, far = clamp(1 - (u - 4) / 11, 0, 1);
          if (v < (q < .32 ? 1.7 : 1)) { c = WHITE; a = q < .32 ? .95 : .7 * s; } else if (lace(X[i] - (q * 9 | 0), Y[i] + drift) < 2.5 * amp * s * far + (u < 0 ? .1 : .25) * s) { c = FOAM; a = (.45 + .5 * s) * (q > .8 ? (1 - q) * 5 : 1); } else { c = 0xccc488; a = .42 * s * far; } } }
        if (a > al) { al = a; col = c; } }
      else { const lv = .5 + .5 * Math.sin(T * 1.25 + n1 * 17), l2 = .5 + .5 * Math.sin(T * 2.1 + n1 * 31 + 2); if (u < 1.2 + lv && n2 + lv * .5 > .45) { al = .85; col = WHITE; } else if (u < 8 && lace(X[i], Y[i] - drift) < (.5 + 2 * lv) * (1 - u / 8)) { al = .75; col = FOAM; } else { const r = ((u - T * 3.6 - n1 * 26 + n2 * 2) % 9 + 9) % 9; if (r < 1.1 && n2 + l2 * .3 > .55) { al = .34 * (1 - u / 22); col = PALE; } } }
      if (rk && lace(X[i] + drift, Y[i]) < rk * (.55 + .5 * Math.sin(T * 1.7 + n1 * 9))) { al = Math.max(al, .85); col = WHITE; }
      if (al > .03) buf[(Y[i] + oy) * W + x] = (Math.min(1, al) * 255 | 0) << 24 | col & 0xffffff;
    }
    const dot = (x, y, a, c = WHITE) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = (a * 255 | 0) << 24 | c; };
    for (const e of s.em) { const ex = e.x + ox, ey = e.y + oy; if (ex < -20 || ex > W + 20 || ey < -5 || ey > H + 40) continue; for (let k = 0; k < 2; k++) {
      const ph = base * (e.k === 3 ? .8 : 1) + e.n * (e.k === 3 ? 5 : 1.5) + k * .5 + (e.k === 2 ? .12 : 0), id = Math.floor(ph), tau = (ph - id - .53) * P; if (tau < 0 || tau > 1.15 || h1(id * 31.7 + e.j * 17.3 + k * 5) > (e.k === 1 ? .2 : e.k === 2 ? .85 : .3)) continue;
      const big = e.k === 1 ? .55 : .85 + .4 * h1(id + e.j), n = e.k === 1 ? 7 : 26; for (let i = 0; i < n; i++) { const r = h1(id * 7.1 + e.j * 3.3 + i * 1.91), r2 = h1(i * 5.77 + e.j + id), late = r2 * .12, q = tau - late; if (q < 0) continue; const vy = (12 + 27 * r) * big, up = vy * q - 27 * q * q; if (up < 0) continue; const xx = ex + ((r2 - .5) * 20 + e.nx * 5) * big * q + (r - .5) * 4, yy = ey - up; dot(xx, yy, 1 - q * .45); if (r > .55 && q < .5) { dot(xx + 1, yy, .8); if (r > .8) dot(xx, yy - 1, .7); } }
      if (e.k !== 1 && tau < .5) { const R = 3 + tau * 12, a = .5 * (1 - tau * 2); for (let y = -R; y <= 1; y++) for (let x = -R; x <= R; x++) if (x * x + y * y < R * R && lace(e.x + x * 2 | 0, e.y + y * 2 | 0) > 1.4) { const X_ = Math.round(ex + x), Y_ = Math.round(ey + y); if (X_ >= 0 && Y_ >= 0 && X_ < W && Y_ < H && !(buf[Y_ * W + X_] >>> 24 > 150)) dot(X_, Y_, a, FOAM); } } } }
    cg.putImageData(im, 0, 0);
  }
  return { build, draw };
})();
