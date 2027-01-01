'use strict';
/* The water a ship pushes about as she sails, worked out pixel by pixel around her hull. It is all one sheet: a single strength, highest at her planks and in the road behind her,
   falling away smoothly to nothing on every side, with one foam pattern running through the lot. So the bow wave, her sides and her wake have no edges where one stops and the next begins. */
const WAKE = {
  bufs: {},
  // from open water to thick foam, as [red, green, blue, how solid]. The steps are dithered into each other
  ramp: (() => { const S = [[50, 124, 156, 0], [58, 134, 164, .22], [76, 152, 180, .36], [100, 176, 194, .5], [130, 198, 210, .62], [166, 218, 224, .73], [214, 238, 238, .84]]; return Uint32Array.from(S, ([r, g, b, a]) => a ? (Math.round(a * 255) << 24 | b << 16 | g << 8 | r) >>> 0 : 0); })(),
  dots: Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], v => (v + .5) / 16 - .5),
  // the shape of it, by how far aft of the bow: worked out once for each ship, speed, scale and length of wake
  lay(g, go, k, wide, tail, tg = go) { const key = [g.d.len, Math.round(go * 12), Math.round(tg * 12), k, wide, tail].join('/'), c = this.cache || (this.cache = new Map()); let q = c.get(key); if (q) return q; go = Math.round(go * 12) / 12; tg = Math.round(tg * 12) / 12; const { L } = g, N = Math.ceil((L * 2.1 + 6) * 4), F = () => new Float32Array(N), t = { N, h: F(), wd: F(), I: F(), A: F(), dc: F(), aw: F(), out: F(), H: F() }, hs = g.hw(-L / 2 + .3) * wide, end = Math.max(2, L * tail * clamp(tg * 1.5, 0, 1)), ss = x => (x = clamp(x, 0, 1), x * x * (3 - 2 * x));
    for (let i = 0; i < N; i++) { const a = i / 4 - 3, u = Math.max(0, a), ta = Math.max(0, a - L), on = ss((a + 1.2 * k) / (2.4 * k)), fade = 1 - ss(ta / end), gg = ta > 0 ? lerp(go, tg, ss(ta / (L * .25 + 1))) : go; // behind her, the foam she left while she was still moving
      t.h[i] = a < 0 ? 0 : a <= L ? g.hw(L / 2 - a) * wide : hs; t.wd[i] = k * (.5 + gg * (.75 + Math.min(1.5, u * .05))) + ta * .16; // how far out the foam reaches before it is gone
      t.I[i] = gg * (.72 + .3 * Math.exp(-u / (L * .3))) * on * fade * Math.exp(-ta / (L * 1.6)); // how thick it lies
      t.dc[i] = (.4 * ss(u) + u * (.07 + .06 * go)) * (.8 + k * .2); t.aw[i] = k * (.45 + u * .035 + go * .2); t.A[i] = Math.min(1, go) * .95 * Math.exp(-u / (L * .5)) * on * fade; // the wave off the bow: where, how broad, how strong
    }
    // the foam's own outline: as wide as she has been so far, eased, so it never tucks in with her stern but runs straight on into the wake
    let top = 0; for (let i = 0; i < N; i++) { top = Math.max(top, t.h[i]); t.H[i] = top + Math.max(0, i / 4 - 3 - L) * .06; } for (let p = 0; p < 3; p++) { const q = t.H.slice(); for (let i = 0; i < N; i++) { let m = 0; for (let j = -5; j <= 5; j++) m += q[clamp(i + j, 0, N - 1)]; t.H[i] = m / 11; } }
    for (let i = 0; i < N; i++) t.out[i] = t.H[i] + Math.max(t.wd[i] * 1.25, t.dc[i] + t.aw[i] * 1.7) + .8 * k;
    if (c.size > 60) c.delete(c.keys().next().value); c.set(key, t); return t; },
  // cx, cy: the middle of her waterline on screen. ppm: pixels to a metre. sy: how much depth is squashed. a: where the bow points, 0 is up. k: how big the foam's pattern is, in metres
  paint(ctx, o) {
    const { g, cx, cy, ppm, sy, a, k, T, W, H } = o, go = clamp(o.go, 0, 1.4), tg = clamp(Math.max(go, o.tgo ?? go), 0, 1.4), L = g.L, tail = o.tail ?? .9, t = this.lay(g, go, k, o.wide || 1.13, tail, tg), si = Math.sin(a), co = Math.cos(a), aft = L * (.5 + tail * clamp(tg * 1.5, 0, 1)) + 1, bend = o.bend || 0;
    // the trail: the line her stern has sailed, so a turn of any size leaves a curved track behind her. Behind her stern each pixel is measured against that line instead of her keel
    const Q = o.path && o.path.length > 1 ? this.trailPath(o.path, L, a, ppm, sy, aft - L + 3) : null;
    const side = t.out[Math.min(t.N - 1, Math.floor((aft + L / 2 + 3) * 4))] + .5 + Math.abs(bend) * (aft - L / 2 + 1) ** 2;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, z] of [[-side, L / 2 + 2], [side, L / 2 + 2], [-side, -aft], [side, -aft]]) { const X = cx + (x * co + z * si) * ppm, Y = cy + (x * si - z * co) * ppm * sy; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    if (Q) { const r = t.out[t.N - 1] + 1; for (let q = 0; q < Q.n; q++) { const X = cx + Q.P[q * 2] * ppm, Y = cy + Q.P[q * 2 + 1] * ppm * sy; x0 = Math.min(x0, X - r * ppm); x1 = Math.max(x1, X + r * ppm); y0 = Math.min(y0, Y - r * ppm * sy); y1 = Math.max(y1, Y + r * ppm * sy); } }
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1)); const w = x1 - x0, h = y1 - y0; if (w < 2 || h < 2) return;
    const id = o.id || 'a', b = this.bufs[id] || (this.bufs[id] = { cv: document.createElement('canvas') });
    if (o.half && b.ok && Math.abs(b.w - w) < 8 && Math.abs(b.h - h) < 8 && (b.skip = !b.skip)) { ctx.drawImage(b.cv, Math.round(b.x0 + cx - b.cx), Math.round(b.y0 + cy - b.cy)); return; } b.ok = 0; if (b.w !== w || b.h !== h) { b.cv.width = b.w = w; b.cv.height = b.h = h; b.g = b.cv.getContext('2d'); b.im = b.g.createImageData(w, h); b.px = new Uint32Array(b.im.data.buffer); } // on deck her wake is worked out every other frame and moved with her in between: it is the costliest thing on deck at sea, and the foam changes slowly
    const px = b.px, f1 = 6 / k, f2 = 14 / k, D = o.dist || 0, rot = o.rot ?? null, cr = Math.cos(rot || 0), sr = Math.sin(rot || 0), PX0 = o.wx || 0, PY0 = o.wy || 0, ip = 1 / ppm, iq = 1 / (ppm * sy), bump = 1 + (o.dip || 0) * .35, { ramp, dots } = this, top = ramp.length - 1, still = clamp(1 - go * 2.8, 0, 1), dark = 0x4c3c1c0a;
    const GW = (w >> 2) + 2, GH = (h >> 2) + 2; let GS = null, GX = null; if (Q) { GS = this.gS && this.gS.length >= GW * GH ? this.gS : (this.gS = new Float32Array(GW * GH * 2)); GX = this.gX && this.gX.length >= GW * GH ? this.gX : (this.gX = new Float32Array(GW * GH * 2));
      for (let b2 = 0; b2 < GH; b2++) for (let a2 = 0; a2 < GW; a2++) { const r = this.near(Q, (x0 + a2 * 4 + .5 - cx) * ip, (y0 + b2 * 4 + .5 - cy) * iq); GS[b2 * GW + a2] = r[0]; GX[b2 * GW + a2] = r[1]; } }
    const ssb = v => (v = v < 0 ? 0 : v > 1 ? 1 : v, v * v * (3 - 2 * v));
    for (let j = 0; j < h; j++) { const dy = (y0 + j + .5 - cy) * iq; let n = j * w; for (let i = 0; i < w; i++, n++) { const dx = (x0 + i + .5 - cx) * ip, z = dx * si - dy * co; let x = dx * co + dy * si, u = L / 2 - z;
      if (GS && u > L) { const ga = i >> 2, gb = j >> 2, fu = (i & 3) * .25, fv = (j & 3) * .25, k0 = gb * GW + ga, sv = (GS[k0] * (1 - fu) + GS[k0 + 1] * fu) * (1 - fv) + (GS[k0 + GW] * (1 - fu) + GS[k0 + GW + 1] * fu) * fv, xv = (GX[k0] * (1 - fu) + GX[k0 + 1] * fu) * (1 - fv) + (GX[k0 + GW] * (1 - fu) + GX[k0 + GW + 1] * fu) * fv, bl = ssb((u - L) / (L * .35 + 2)); u += (L + sv - u) * bl; x += (xv - x) * bl; }
      const m = Math.floor((u + 3) * 4); if (m < 0 || m >= t.N) { px[n] = 0; continue; }
      if (!GS && bend && u > L) x += bend * (u - L) * (u - L); const ax = x < 0 ? -x : x, hw = t.h[m]; if (ax > t.out[m] || u < L - .5 && ax < hw * .7 - .4) { px[n] = 0; continue; }
      // the pattern lies on the water and runs right across, under her and out the other side, so left and right are never copies of each other. Each layer is laid at a slant, so no line in it ever lies square to the ship
      let px_ = x, zz = z + D; if (rot !== null) { const sxp = x0 + i + .5 - cx, syp = y0 + j + .5 - cy; px_ = PX0 + (sxp * cr - syp * sr) * ip; zz = PY0 + (sxp * sr + syp * cr) * ip; } // the foam's grain belongs to the water, so it stays put as she turns
      const n0 = NZ[(((px_ + zz * .35) * f1 * .33 + 40) & 255) + (((zz * .2 - px_ * .13) * f1 + T * .5) & 255) * 256] / 255, d = Math.max(0, ax - hw), dH = Math.max(0, ax - t.H[m]), r = dH / t.wd[m] + (n0 - .5) * .8, A = t.A[m] * bump, e = Math.abs(dH - t.dc[m] + (n0 - .5) * .7 * k) / (t.aw[m] * 1.7);
      let v = t.I[m] * (r <= 0 ? 1 : r >= 1 ? 0 : (1 - r) * (1 - r) * (1 + 2 * r)); if (e < 1) { const c = 1 - e * e; v += A * c * c; }
      const lap = still && u > 0 && u < L ? 1 - d / (k * (.2 + (Math.sin(T * 1.5 + z * .8 / k + n0 * 5) * .5 + .5) * .3)) : 0; if (lap > 0) v = Math.max(v, still * lap * .8);
      if (v < .03) { px[n] = u > 0 && u < L && d < .22 * k ? dark : 0; continue; }
      const n1 = NZ[(((px_ - zz * .3) * f1 + n0 * 9 + 90) & 255) + (((zz * .55 + px_ * .4) * f1 + T * .8) & 255) * 256] / 255, n2 = NZ[(((px_ + zz * .28) * f2 - n0 * 7) & 255) + (((zz * .5 - px_ * .45) * f2 - T * 1.5) & 255) * 256] / 255, lace = 1 - Math.abs(n1 * 2 - 1) * 1.6;
      const edge = Math.min(1, (t.out[m] - ax) / (.8 * k)), q = v * edge * (.24 + lace * .6 + n2 * .56), c = Math.min(top, Math.round(q * top + dots[(j + y0 & 3) << 2 | i + x0 & 3] * .8)); px[n] = c > 0 ? ramp[c] : u > 0 && u < L && d < .22 * k ? dark : 0; } }
    b.g.putImageData(b.im, 0, 0); ctx.drawImage(b.cv, x0, y0); b.ok = 1; b.cx = cx; b.cy = cy; b.x0 = x0; b.y0 = y0;
  },
  // the line her stern has sailed, in metres from her middle as the picture lies: her stern now, then where it was a moment ago, and so on back
  trailPath(path, L, a, ppm, sy, len) { const P = this.qP || (this.qP = new Float64Array(400)), S = this.qS || (this.qS = new Float64Array(200)), ip = 1 / ppm, iq = 1 / (ppm * sy); let n = 0, px = -Math.sin(a) * L / 2, py = Math.cos(a) * L / 2, s = 0; P[0] = px; P[1] = py; S[0] = 0; n = 1;
    for (const [ox, oy, ai] of path) { const x = ox * ip - Math.sin(ai) * L / 2, y = oy * iq + Math.cos(ai) * L / 2, d = Math.hypot(x - px, y - py); if (d < .35) continue; s += d; P[n * 2] = x; P[n * 2 + 1] = y; S[n] = s; px = x; py = y; n++; if (s > len || n >= 199) break; }
    return n > 1 ? { P, S, n } : null; },
  // the nearest place on that line to a point: how far along it, and how far to one side (the sign says which side)
  near(Q, x, y) { const { P, S, n } = Q; let best = 1e18, bs = 0, bx = 0; for (let k = 0; k < n - 1; k++) { const ax = P[k * 2], ay = P[k * 2 + 1], ex = P[k * 2 + 2] - ax, ey = P[k * 2 + 3] - ay, l2 = ex * ex + ey * ey; let f = ((x - ax) * ex + (y - ay) * ey) / l2; if (f < 0) f = 0; else if (f > 1 && k < n - 2) f = 1; const qx = x - ax - ex * f, qy = y - ay - ey * f, d = qx * qx + qy * qy; if (d < best) { best = d; const l = Math.sqrt(l2); bs = S[k] + f * l; bx = ex * qy - ey * qx < 0 ? -Math.sqrt(d) : Math.sqrt(d); } } return [bs, -bx]; },
  // where she has been lately, in world terms, and how hard she was going: the trail keeps its foam a while after she slows or stops
  remember(s, T, step) { const P = s.wkP || (s.wkP = []), dt = clamp(T - (s.wkPT ?? T), 0, .2); s.wkPT = T; const go = s.docked ? 0 : clamp(Math.max(0, s.u) / s.d.speed, 0, 1.4); s.wkGo = go > (s.wkGo || 0) ? lerp(s.wkGo || 0, go, Math.min(1, dt * 3)) : lerp(s.wkGo || 0, go, Math.min(1, dt * .22));
    if (s.docked) { P.length = 0; return; } const h = P[0]; if (!h || Math.hypot(h[0] - s.x, h[1] - s.y) > step) { P.unshift([s.x, s.y, T, s.h]); if (P.length > 160) P.pop(); } while (P.length && T - P[P.length - 1][2] > 40) P.pop(); },
  // how far the water has slid past her, in metres, so the foam stays where it was left while she sails on
  run(s, T, pps) { const dt = clamp(T - (s.wkT ?? T), 0, .1); s.wkT = T; return s.wkD = ((s.wkD || 0) + pps * dt) % 100000; }
};
