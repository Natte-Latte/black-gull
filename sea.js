'use strict';
/* The sea round your own ship, up close. When you walk the deck this water is worked out on its own, at the deck's scale and in metres: a set of swells that run with the wind,
   each with its own length and speed, lit by the sun and dithered into a few blues so it keeps the pixel look. In calm weather the swells are short and gentle;
   in a squall or a storm the long ones rise, the crests break white and spray streaks run down the wind. The waves are only for looking at: the ship sails the same.
   Near land the chart shows through: shallows turn green-blue, waves break on the sand, and the beach and the hills beyond come into view. */
// how much bigger the world looks round your ship when you walk the deck: the ship seems smaller in it
const DECKK = 1.35;
const SEA = (() => {
  const N = 1024, PK = new Float32Array(N), DK = new Float32Array(N); for (let i = 0; i < N; i++) { const a = i / N * 6.2832, p = Math.exp(Math.sin(a) - 1); PK[i] = p; DK[i] = Math.cos(a) * p; } // a swell's shape: round troughs, sharper crests
  const hexc = s => { const n = parseInt(s.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, pack = ([r, g, b]) => (0xff000000 | b << 16 | g << 8 | r) >>> 0, mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  // from the dark side of a swell to its lit face, out in deep water and over the shallows
  const ramp = (cs, n) => { const c = cs.map(hexc), out = []; for (let i = 0; i < n; i++) { const t = i / (n - 1) * (c.length - 1), k = Math.min(c.length - 2, Math.floor(t)); out.push(pack(mix(c[k], c[k + 1], t - k))); } return Uint32Array.from(out); };
  const DEEP = ramp(['#0a2c4a', '#0e3d60', '#155276', '#1d6688', '#2c7c9a', '#4592ac'], 12), SHAL = ramp(['#14607a', '#1b768c', '#26909e', '#3aa8ae', '#5cc0bc', '#86d4cc'], 12), STORM = ramp(['#0c2234', '#13324a', '#1c445c', '#29586e', '#3a6c80', '#527e90'], 12);
  const MID = ramp(['#0e4866', '#135a78', '#1a6e8a', '#24829a', '#3896aa', '#52a8b6'], 12);
  const FOAM = [pack(hexc('#6fa8b8')), pack(hexc('#93c4cc')), pack(hexc('#b6d8da')), pack(hexc('#cfe6e4'))];
  const SAND = ramp(['#b89a64', '#cdb07a', '#dcc48e', '#e8d6a4'], 6), WET = ramp(['#8a7450', '#9e865c', '#b0966a'], 4), GRASS = ramp(['#2a5a30', '#33693a', '#3e7c40', '#4e8c48', '#5e9a52'], 8), ROCK = ramp(['#5a5048', '#6e645a', '#867a6e'], 4);
  const B4 = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], v => (v + .5) / 16 - .5);
  let NT = null; const nzs = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = (j & 255) << 8, b = ((j + 1) & 255) << 8, p = i & 255, q = (i + 1) & 255; return ((NT[a + p] * (1 - u) + NT[a + q] * u) * (1 - v) + (NT[b + p] * (1 - u) + NT[b + q] * u) * v) * .0039216; };
  const S_ = { strength: 1, on: true, rows: [STORM, DEEP, MID, SHAL] };
  // how rough the sea is at a spot: a slow change from calm to fresh and back, much rougher in a storm or a squall, glassy in a fog bank
  S_.rough = (x, y, T) => { let a = .78 + .3 * Math.sin(T / 190 + 1.3) + .14 * Math.sin(T / 61); for (const s of w.storms) { const d = Math.hypot(s.x - x, s.y - y), f = 1 - smooth01((d - s.r * .55) / (s.r * .75)); if (f > 0) a = Math.max(a, lerp(a, 2.7, f)); }
    for (const s of WX.squalls) { const d = Math.hypot(s.x - x, s.y - y), f = 1 - smooth01((d - s.r * .5) / (s.r * .7)); if (f > 0) a = Math.max(a, lerp(a, 1.85, f)); }
    for (const s of WX.fogs) { const d = Math.hypot(s.x - x, s.y - y), f = 1 - smooth01((d - s.r * .5) / (s.r * .7)); if (f > 0) a = Math.min(a, lerp(a, .42, f)); } return a; };
  // the swells: length in metres, how far off the wind, and how tall for their length
  const SWELL = [[38, 0, .9, 1.9], [23, .35, 1, 1.2], [14, -.4, 1, .65], [8.6, .7, 1, .3], [5.3, -.9, 1, .14], [3.2, .2, 1, .06]];
  S_.paint = (v, w, moored) => { const t0 = performance.now(); S_.draw(v, w, moored); const ms = performance.now() - t0; S_.ms = lerp(S_.ms ?? ms, ms, .03); if (S_.ms > 16 && w.T > 6) S_.on = false; }; // a phone that can't keep up goes back to the chart's own sea
  S_.draw = (v, w, moored) => {
    NT = NZ; const field_ = field, S0 = S, clamp_ = clamp, PS = PPM * DECKK; const { W, H, px, cam: c } = v, T = w.T, z = c.z, mpu = z / PS, co = Math.cos(c.rot), si = Math.sin(c.rot);
    const A = S_.strength = lerp(S_.strength, moored ? .3 : S_.rough(w.me.x, w.me.y, T), .02), big = clamp((A - .9) / 1.5, 0, 1), wind = WX.wind;
    // each swell, turned into screen terms: its phase at the top left, and how fast it changes across and down the screen
    const L = []; for (const [lam, off, , amp] of SWELL) { const grow = lam > 20 ? clamp((A - .7) / 1.4, 0, 1.4) : lam > 10 ? clamp(A * .8, .25, 1.3) : clamp(.55 + A * .35, .4, 1.2), a = amp * grow * (moored ? .25 : 1); if (a < .005) continue; const k = 6.2832 / lam, dir = wind + off, kx = Math.sin(dir) * k, ky = -Math.cos(dir) * k, om = Math.sqrt(9.8 * k) * .55,
      sx = (kx * co + ky * si) / PS, sy = (-kx * si + ky * co) / PS, cx = c.x * mpu, cy = c.y * mpu, p0 = ((kx * cx + ky * cy - om * T) - sx * W / 2 - sy * H / 2) / 6.2832 * N; L.push([((p0 % N) + N) % N, sx / 6.2832 * N, sy / 6.2832 * N, a * k]); }
    const n = L.length, P0 = new Float64Array(n), DX = new Float64Array(n), DY = new Float64Array(n), AK = new Float64Array(n), GX = new Float64Array(n), GY = new Float64Array(n), PR = new Float64Array(n), WK = Float64Array.from([1, .75, .5, .3, .1, 0]); L.forEach((q, i) => { P0[i] = q[0]; DX[i] = q[1]; DY[i] = q[2]; AK[i] = q[3]; GX[i] = q[3] * q[1] * 6.2832 / N * PS; GY[i] = q[3] * q[2] * 6.2832 / N * PS; });
    // where the land is near: a quick look at the chart first, so open sea skips the work
    let landNear = false; if (!moored) for (let b = 0; b <= 6 && !landNear; b++) for (let a = 0; a <= 6; a++) { const sx = (a / 6 - .5) * W * 1.3, sy = (b / 6 - .5) * H * 1.3; if (field(c.x + (sx * co - sy * si) / z, c.y + (sx * si + sy * co) / z, S) > 6) { landNear = true; break; } }
    // the chart's land and shallows, looked up every fourth pixel and blended between
    const GW = (W >> 2) + 2, GH = (H >> 2) + 2, FE = S_.fe && S_.fe.length >= GW * GH ? S_.fe : (S_.fe = new Float32Array(GW * GH)), SE = S_.se && S_.se.length >= GW * GH ? S_.se : (S_.se = new Float32Array(GW * GH));
    if (landNear) for (let b = 0; b < GH; b++) for (let a = 0; a < GW; a++) { const sx = a * 4 - W / 2, sy = b * 4 - H / 2, wx = c.x + (sx * co - sy * si) / z, wy = c.y + (sx * si + sy * co) / z; FE[b * GW + a] = field_(wx, wy); SE[b * GW + a] = field_(wx, wy, S0); }
    const lx = -.46, ly = -.50, fw = clamp_((A - 1.05) / 1.3, 0, 1), Wv = Math.sin(wind), Wh = -Math.cos(wind), sWx = (Wv * co + Wh * si) / PS, sWy = (-Wv * si + Wh * co) / PS, ROWS = S_.rows;
    for (let j = 0; j < H; j++) { const dy = j - H / 2, row = j * W, by = (j & 3) << 2;
      const wx0 = c.x + (-W / 2 * co - dy * si) / z, wy0 = c.y + (-W / 2 * si + dy * co) / z, ax = co / z, ay = si / z;
      for (let q = 0; q < n; q++) PR[q] = P0[q] + DY[q] * j + 1048576;
      for (let i = 0; i < W; i++) { let h = 0, gx = 0, gy = 0;
        const wxm = (wx0 + i * ax) * mpu, wym = (wy0 + i * ay) * mpu, wp = (nzs(wxm * .16, wym * .16) - .5) * 300; let cr = 0; // where this pixel is, in metres on the sea; the swells bend a little, so no crest runs dead straight
        for (let q = 0; q < n; q++) { const m = (PR[q] + DX[q] * i + wp * WK[q] | 0) & 1023, pk = PK[m], d = DK[m]; h += pk * AK[q]; gx += d * GX[q]; gy += d * GY[q]; if (q < 2 && pk > cr) cr = pk; }
        const dth = B4[by | (i & 3)];
        let e = 0, shal = 0;
        if (landNear) { const ga = i >> 2, gb = j >> 2, fu = (i & 3) * .25, fv = (j & 3) * .25, k0 = gb * GW + ga, f = (FE[k0] * (1 - fu) + FE[k0 + 1] * fu) * (1 - fv) + (FE[k0 + GW] * (1 - fu) + FE[k0 + GW + 1] * fu) * fv;
          if (f > 50) e = f + (nzs(wxm * .35, wym * .35) - .5) * 34 + (nzs(wxm * 1.6 + 40, wym * 1.6) - .5) * 10; shal = clamp_(((SE[k0] * (1 - fu) + SE[k0 + 1] * fu) * (1 - fv) + (SE[k0 + GW] * (1 - fu) + SE[k0 + GW + 1] * fu) * fv) / 90, 0, 1); }
        if (e > 128) { // the shore and the land behind it
          const t = (e - 128) / 127, sh = clamp_(.5 + (nzs(wxm * 1.4, wym * 1.4) - .5) * 1.3 + (nzs(wxm * .3, wym * .3) - .5) * .6 + dth * .45, 0, .999);
          px[row + i] = t < .03 ? WET[Math.floor(sh * WET.length)] : t < .14 ? SAND[Math.floor(clamp_(sh + (t - .03) * 2.5, 0, .999) * SAND.length)] : t > .6 && nzs(wxm * .3 + 9, wym * .3) > .6 ? ROCK[Math.floor(sh * ROCK.length)] : GRASS[Math.floor(sh * GRASS.length)]; continue; }
        // the light on the water: the slope of the swell against the sun, darker in the troughs, and a ripple pattern on top that flows with the wind. Deep, storm-dark and shallow water blend through the dither
        const rp = nzs(wxm * 2.2 + nzs(wxm * .5 + T * .3, wym * .5) * 5 + T * 1.3 * Wv, wym * 2.2 + nzs(wxm * .5 + 50, wym * .5 - T * .3) * 5 + T * 1.3 * Wh), lit = .5 + (gx * lx + gy * ly) * 3.4 + (h - .3) * .16 + (rp - .5) * (.2 + .03 * A), idx = clamp_(Math.floor(lit * 11 + .5 + dth * .9 + shal * 1.5 + (rp > .78 + dth * .1 && lit > .5 ? 1 : 0)), 0, 11), rw = clamp_(Math.floor(1.4 + shal * 2.4 - big * 1.3 + dth * .9), 0, 3);
        let col = ROWS[rw][idx];
        // white water when the sea gets up: broken crests, and in a gale spray streaking down the wind. Kept soft, never pure white
        if (fw > 0 && cr > .86) { const cap = fw * smooth01((cr - .86) / .12) * (nzs(wxm * 5 + T * 1.5, wym * 5) * 1.5 - .35) + (rp - .5) * .3; if (cap > .3 + dth * .2) col = FOAM[cap > .75 ? 2 : cap > .5 ? 1 : 0]; }
        if (big > .45) { const u = i * sWx + j * sWy, vv = i * sWy - j * sWx; if (nzs(u * 2.6 + T * 6, vv * 20) > .9 - big * .04 + dth * .04 && nzs(u * .4 + T, vv * 1.5 + 11) > .62) col = FOAM[0]; }
        // waves running up the beach: a line of foam that rises and slides back, with lace behind it
        if (e > 96) { const run = 121 + Math.sin(T * 1.05 + nzs(wxm * .7, wym * .7) * 7) * 4.5, d = e - run; if (d > -1.6 && d < 1.3) col = FOAM[d > 0 ? 2 : 1]; else if (d > -6 && d < -1.6 && ((i + j) & 1) && nzs(wxm * 3, wym * 3) > .45) col = FOAM[0]; else if (e > 110) col = ROWS[3][clamp_(idx + 2, 0, 11)]; }
        px[row + i] = col; } }
    v.g.putImageData(v.img, 0, 0);
  };
  return S_;
})();
const smooth01 = x => (x = clamp(x, 0, 1), x * x * (3 - 2 * x));
/* ---------- the weather beyond the storms: rain squalls and fog banks that drift with the wind, and the wind itself, which veers slowly ---------- */
const WX = { squalls: [], fogs: [], wind: .5,
  tick(dt, T) { this.wind = .5 + Math.sin(T / 420) * .5 + Math.sin(T / 137 + 2) * .15; const vx = Math.sin(this.wind) * .03, vy = -Math.cos(this.wind) * .03;
    if (!this.squalls.length) { const R = rng(91); for (let i = 0; i < 12; i++) this.squalls.push(this.spawn(R, 'squall')); for (let i = 0; i < 9; i++) this.fogs.push(this.spawn(R, 'fog')); }
    for (const L of [this.squalls, this.fogs]) L.forEach((s, i) => { s.x += vx * dt; s.y += vy * dt; s.age += dt; if (s.age > s.life || s.x < 0 || s.y < 0 || s.x > MW || s.y > MH) L[i] = this.spawn(Math.random, s.k); }); },
  fogAt(x, y) { let f = 0; for (const s of this.fogs) { const d = Math.hypot(s.x - x, s.y - y); f = Math.max(f, 1 - smooth01((d - s.r * .5) / (s.r * .7))); } return f; },
  // a tile of drifting mist, made once from the noise
  tex() { if (this.fogT) return this.fogT; const n = 96, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = NZ[(x * 256 / n & 255) + ((y * 256 / n) & 255) * 256] / 255, b = NZ[((x * 512 / n + 70) & 255) + (((y * 512 / n) + 30) & 255) * 256] / 255, v = clamp((a * .7 + b * .3 - .42) * 2.4, 0, 1), k = (y * n + x) * 4, dt = BAYER[(y & 3) * 4 + (x & 3)]; d[k] = 228; d[k + 1] = 234; d[k + 2] = 238; d[k + 3] = v + dt * .35 > .5 ? Math.round(110 + v * 100) : 0; } g.putImageData(im, 0, 0); return this.fogT = c; },
  spawn(R, k) { for (let n = 0; n < 40; n++) { const [x, y] = k === 'fog' ? toXY(-80 + R() * 70, 20 + R() * 34) : toXY(-95 + R() * 85, 8 + R() * 36); if (field(x, y) < 60) return { x, y, k, r: k === 'fog' ? 1.6 + R() * 2.2 : 1 + R() * 1.4, age: 0, life: 300 + R() * 500 }; } return { x: MW / 2, y: MH / 2, k, r: 1.5, age: 0, life: 100 }; }
};
