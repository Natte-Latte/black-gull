'use strict';
/* The water a ship pushes about as she sails, worked out pixel by pixel around her hull: a wave that curls off the bow and spreads, foam that boils along her sides,
   lace left lying on the water as she slides past it, and a churned road behind her. At rest there is only the sea lapping at her planks. */
const WAKE = {
  bufs: {},
  // the shape of it, by how far aft of the bow: worked out once for each ship, speed and scale
  lay(g, go, k, wide) { const key = g.d.len + '/' + Math.round(go * 12) + '/' + k, c = this.cache || (this.cache = new Map()); let q = c.get(key); if (q) return q; go = Math.round(go * 12) / 12; const { L } = g, N = Math.ceil((L * 2.1 + 6) * 4), t = { N, h: new Float32Array(N), dc: new Float32Array(N), wd: new Float32Array(N), A: new Float32Array(N), bd: new Float32Array(N), st: new Float32Array(N), out: new Float32Array(N) }, hs = g.hw(-L / 2 + .3) * wide;
    for (let i = 0; i < N; i++) { const a = i / 4 - 3, z = L / 2 - a, on = a >= 0 && a <= L, ta = Math.max(0, a - L), u = Math.max(0, a); t.h[i] = on ? g.hw(z) * wide : a < 0 ? 0 : hs; t.st[i] = ta;
      t.dc[i] = (.5 * clamp(u * .8, 0, 1) + u * (.085 + .07 * go)) * (.8 + k * .2) + ta * .06; t.wd[i] = k * (.32 + u * .022 + go * .16); t.A[i] = a < -.4 ? 0 : Math.min(1.25, go * 1.25) * Math.exp(-u / (L * .62)) * clamp((a + .5) * 1.4, 0, 1); t.bd[i] = k * (.22 + go * (.42 + u * .028)); t.out[i] = t.h[i] + t.dc[i] + t.wd[i] * 1.9 + .3; }
    if (c.size > 60) c.delete(c.keys().next().value); c.set(key, t); return t; },
  // cx, cy: the middle of her waterline on screen. ppm: pixels to a metre. sy: how much depth is squashed. a: where the bow points, 0 is up. k: how big the foam's pattern is, in metres
  paint(ctx, o) {
    const { g, cx, cy, ppm, sy, a, k, T, W, H } = o, go = clamp(o.go, 0, 1.4), L = g.L, t = this.lay(g, go, k, o.wide || 1.13), si = Math.sin(a), co = Math.cos(a), aft = L * (.5 + (o.tail ?? .9) * clamp(go * 1.5, 0, 1)) + 1, side = t.out[Math.min(t.N - 1, Math.floor((aft + L / 2 + 3) * 4))] + .5;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, z] of [[-side, L / 2 + 2], [side, L / 2 + 2], [-side, -aft], [side, -aft]]) { const X = cx + (x * co + z * si) * ppm, Y = cy + (x * si - z * co) * ppm * sy; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1)); const w = x1 - x0, h = y1 - y0; if (w < 2 || h < 2) return;
    const id = o.id || 'a', b = this.bufs[id] || (this.bufs[id] = { cv: document.createElement('canvas') }); if (b.w !== w || b.h !== h) { b.cv.width = b.w = w; b.cv.height = b.h = h; b.g = b.cv.getContext('2d'); b.im = b.g.createImageData(w, h); b.px = new Uint32Array(b.im.data.buffer); }
    const px = b.px, f1 = 7 / k, f2 = 15 / k, D = o.dist || 0, bend = o.bend || 0, ip = 1 / ppm, iq = 1 / (ppm * sy), bump = 1 + (o.dip || 0) * .35, white = 0xffffffff, pale = 0xf0f8f2de, aqua = 0xb8dccf9e, faint = 0x6ec8b478, dark = 0x5c3c1c0a, face = 0x4a502808;
    for (let j = 0; j < h; j++) { const dy = (y0 + j + .5 - cy) * iq; let n = j * w; for (let i = 0; i < w; i++, n++) { const dx = (x0 + i + .5 - cx) * ip, z = dx * si - dy * co; let x = dx * co + dy * si; const u = L / 2 - z, m = Math.floor((u + 3) * 4); if (m < 0 || m >= t.N) { px[n] = 0; continue; }
      if (bend && u > L / 2) x += bend * (u - L / 2) * (u - L / 2); const ax = x < 0 ? -x : x, hw = t.h[m], ta = t.st[m]; if (ax > t.out[m] || !ta && ax < hw - .25) { px[n] = 0; continue; }
      const s = x < 0 ? 91 : 0, zz = z + D, n1 = NZ[((ax * f1 + s + T * 1.1) & 255) + ((zz * f1 * .62) & 255) * 256] / 255, n2 = NZ[((ax * f2 + s * 2 - T * 2.2) & 255) + ((zz * f2 * .55 + T * 1.3) & 255) * 256] / 255, lace = 1 - Math.abs(n1 * 2 - 1) * 1.5, A = t.A[m] * bump, d = ax - hw + (n1 - .5) * .22 * k, e = (d - t.dc[m]) / t.wd[m]; let v = 0, shade = 0;
      if (A > .02) { if (e > -1 && e < .3) v = A * (e > -.35 ? 1.55 : (1 + e) * 2.1); else if (e >= .3 && e < 1.5 && A > .12) shade = 1; if (e < -.2) v = Math.max(v, A * .62); const c = Math.sin(u * 1.5 / k - d * 2.1 / k); if (c > .55 && e < -.6) v += A * (c - .55) * 1.3; } // the bow wave: bright along its lip, torn into lace behind it, with a dark face ahead
      if (ta > 0) { const q = ax / (hw * (1 + ta * .012)), r = go * Math.exp(-ta / (L * .55)); if (q < 1.15) v = Math.max(v, r * (q > .78 && q < 1.05 ? 1.35 : 1.02 - q * .25)); } else if (d < t.bd[m]) { const q = 1 - Math.max(0, d) / t.bd[m]; v = Math.max(v, go * .3 + go * q * .92); } // the churn along her sides and behind her
      if (go < .35 && !ta) { const lap = Math.sin(T * 1.5 + z * .8 / k + n1 * 5) * .5 + .5; if (d < k * (.12 + lap * .26)) v = Math.max(v, (1 - go * 2.8) * (.5 + lap * .55)); }
      const q = v + (lace - .55) * .62 + (n2 - .5) * .7; px[n] = v < .04 ? (shade ? face : !ta && d < .22 * k ? dark : 0) : q > 1.2 ? white : q > .84 ? pale : q > .58 ? aqua : q > .36 ? faint : shade ? face : !ta && d < .22 * k ? dark : 0; } }
    b.g.putImageData(b.im, 0, 0); ctx.drawImage(b.cv, x0, y0);
  },
  // how far the water has slid past her, in metres, so the foam stays where it was left while she sails on
  run(s, T, pps) { const dt = clamp(T - (s.wkT ?? T), 0, .1); s.wkT = T; return s.wkD = ((s.wkD || 0) + pps * dt) % 100000; }
};
