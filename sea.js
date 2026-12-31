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
  const FOAM = [pack(hexc('#6fa8b8')), pack(hexc('#93c4cc')), pack(hexc('#b6d8da')), pack(hexc('#cfe6e4')), pack(hexc('#e8f2ee'))], GLOW = ramp(['#14404a', '#1a5056', '#226260', '#2e7468'], 4);
  const SAND = ramp(['#b89a64', '#cdb07a', '#dcc48e', '#e8d6a4'], 6), WET = ramp(['#8a7450', '#9e865c', '#b0966a'], 4), GRASS = ramp(['#2a5a30', '#33693a', '#3e7c40', '#4e8c48', '#5e9a52'], 8), ROCK = ramp(['#5a5048', '#6e645a', '#867a6e'], 4);
  // the land's own things, as on the shores you go ashore on: an ink line at the water, rock faces between the terraces, round trees and palms with their shadows, boulders on the sand
  const INK = pack(hexc('#1a2622')), CLIFF = ramp(['#3e3832', '#544a42', '#6c6056', '#867868', '#a09080'], 6), TREE = [['#234828', '#447838', '#74a04c'], ['#2c4e26', '#507a34', '#84a44c'], ['#1f432b', '#3a6e40', '#649454']].map(p => p.map(c => pack(hexc(c)))), PALM = [pack(hexc('#2f5a2c')), pack(hexc('#5e8a3c')), pack(hexc('#86a852'))], STONE = ramp(['#4e4a46', '#6e6862', '#8e8880'], 3);
  // the water mirrors the sky on the wave backs that face away from you, and glows green-blue where the sun shines through a crest. Both are mixed into copies of the table, made again when the hour changes the sky
  let TX = null, skyKey = '', GOLD = [0, 0]; const TEAL = [40, 140, 128];
  const mkTX = sk => { const out = []; for (let f = 0; f < 3; f++) for (let t = 0; t < 2; t++) { const rows = []; for (let r = 0; r < 13; r++) { const row = new Uint32Array(24); for (let l = 0; l < 24; l++) { let c = unp(TAB[r][l]); c = mix(c, sk, f * .12); if (t) c = mix(c, TEAL, .1 + l / 23 * .06); row[l] = pack(c); } rows.push(row); } out.push(rows); } return out; };
  const B4 = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], v => (v + .5) / 16 - .5);
  let NT = null; const nzs = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = (j & 255) << 8, b = ((j + 1) & 255) << 8, p = i & 255, q = (i + 1) & 255; return ((NT[a + p] * (1 - u) + NT[a + q] * u) * (1 - v) + (NT[b + p] * (1 - u) + NT[b + q] * u) * v) * .0039216; };
  const S_ = { strength: 1, on: true, rows: [STORM, DEEP, MID, SHAL] };
  // the four waters blended into a finer table, 13 kinds by 24 lights, so the colour changes in small steps with no dither dots
  const unp = c => [c & 255, c >> 8 & 255, c >> 16 & 255], TAB = (() => { const t = []; for (let r = 0; r < 13; r++) { const q = r / 4, a = Math.min(2, Math.floor(q)), f = q - a, row = new Uint32Array(24); for (let l = 0; l < 24; l++) { const u = l / 23 * 11, b = Math.min(10, Math.floor(u)), g = u - b, at = R => mix(unp(R[b]), unp(R[b + 1]), g); row[l] = pack(mix(at(S_.rows[a]), at(S_.rows[a + 1]), f)); } t.push(row); } return t; })();
  // how rough the sea is at a spot: a slow change from calm to fresh and back, much rougher in a storm or a squall, glassy in a fog bank
  S_.rough = (x, y, T) => { let a = .78 + .3 * Math.sin(T / 190 + 1.3) + .14 * Math.sin(T / 61); for (const s of w.storms) { const d = Math.hypot(s.x - x, s.y - y), f = 1 - smooth01((d - s.r * .55) / (s.r * .75)); if (f > 0) a = Math.max(a, lerp(a, 2.7, f)); }
    for (const s of WX.squalls) { const d = Math.hypot(s.x - x, s.y - y), f = 1 - smooth01((d - s.r * .5) / (s.r * .7)); if (f > 0) a = Math.max(a, lerp(a, 1.85, f)); }
    for (const s of WX.fogs) { const d = Math.hypot(s.x - x, s.y - y), f = 1 - smooth01((d - s.r * .5) / (s.r * .7)); if (f > 0) a = Math.min(a, lerp(a, .42, f)); } return a; };
  // the swells: length in metres, how far off the wind, and how tall for their length
  const SWELL = [[38, 0, .9, 1.9], [23, .35, 1, 1.2], [14, -.4, 1, .65], [8.6, .7, 1, .3], [5.3, -.9, 1, .14], [3.2, .2, 1, .06]];
  // the sea is worked out at a size the phone can manage: on a big sideways screen at half size or less, scaled up, and coarser still for a while if a frame runs slow. Only if even that is too slow does the chart's own sea take over, until the screen next changes
  S_.lv = 1; S_.n = 0;
  S_.mem = {}; S_.reset = key => { S_.ms = null; S_.n = 0; const m = key && S_.mem[key]; if (m) { S_.lv = m.lv; S_.on = true; } else { const o = S_.key && S_.mem[S_.key], [a, b] = (key || '0x0').split('x').map(Number), [c, d] = (S_.key || '0x0').split('x').map(Number); S_.lv = o && c * d ? Math.max(1, Math.min(4, Math.round(o.lv * Math.sqrt(a * b / (c * d))))) : 1; S_.on = true; } if (key) S_.key = key; }; // a guess from the other view's level when this view is new
  S_.paint = (v, w, moored) => { const t0 = performance.now(), base = Math.max(1, Math.ceil(Math.sqrt(v.W * v.H / 72000) - .1)), s = Math.min(4, Math.max(base, S_.lv));
    if (s === 1) S_.draw(v, w, moored, 1);
    else { const ow = Math.ceil(v.W / s), oh = Math.ceil(v.H / s); let o = S_.buf; if (!o || o.W !== ow || o.H !== oh) { const cv = document.createElement('canvas'); cv.width = ow; cv.height = oh; const g = cv.getContext('2d'), img = g.createImageData(ow, oh); o = S_.buf = { W: ow, H: oh, cv, g, img, px: new Uint32Array(img.data.buffer), cam: {} }; }
      const c = v.cam, g = v.g, sm = g.imageSmoothingEnabled; o.cam.x = c.x; o.cam.y = c.y; o.cam.z = c.z / s; o.cam.rot = c.rot; S_.draw(o, w, moored, s); g.imageSmoothingEnabled = false; g.drawImage(o.cv, Math.round((v.W - ow * s) / 2), Math.round((v.H - oh * s) / 2), ow * s, oh * s); g.imageSmoothingEnabled = sm; }
    const ms = performance.now() - t0; if (++S_.n < 20) return; S_.ms = S_.ms == null ? ms : lerp(S_.ms, ms, .06); if (w.T < 6 || S_.n < 60) return; // the first frames after a change are left out: the browser is still warming up
    if (S_.ms > 13) { if (s < 4) { S_.lv = s + 1; S_.n = 0; S_.ms = null; } else if (S_.ms > 16) S_.on = false; } else if (s > base && S_.ms * s * s / ((s - 1) * (s - 1)) < 9) { S_.lv = s - 1; S_.n = 0; S_.ms = null; } if (S_.key) S_.mem[S_.key] = { lv: S_.lv, on: S_.on }; };
  S_.draw = (v, w, moored, rs = 1) => {
    NT = NZ; const field_ = field, S0 = S, clamp_ = clamp, PS = PPM * DECKK / rs; const { W, H, px, cam: c } = v, T = w.T, z = c.z, mpu = z / PS, co = Math.cos(c.rot), si = Math.sin(c.rot);
    const A = S_.strength = lerp(S_.strength, moored ? .3 : S_.rough(w.me.x, w.me.y, T), .02), big = clamp((A - .9) / 1.5, 0, 1), wind = WX.wind;
    // each swell, turned into screen terms: its phase at the top left, and how fast it changes across and down the screen
    const L = []; for (const [lam, off, , amp] of SWELL) { const grow = lam > 20 ? clamp((A - .7) / 1.4, 0, 1.4) : lam > 10 ? clamp(A * .8, .25, 1.3) : clamp(.55 + A * .35, .4, 1.2), a = amp * grow * (moored ? .25 : 1); if (a < .005 || lam < 4 && A > 1.9) continue; const k = 6.2832 / lam, dir = wind + off, kx = Math.sin(dir) * k, ky = -Math.cos(dir) * k, om = Math.sqrt(9.8 * k) * .55,
      sx = (kx * co + ky * si) / PS, sy = (-kx * si + ky * co) / PS, cx = c.x * mpu, cy = c.y * mpu, p0 = ((kx * cx + ky * cy - om * T) - sx * W / 2 - sy * H / 2) / 6.2832 * N; L.push([((p0 % N) + N) % N, sx / 6.2832 * N, sy / 6.2832 * N, a * k]); }
    const n = L.length, P0 = new Float64Array(n), DX = new Float64Array(n), DY = new Float64Array(n), AK = new Float64Array(n), GX = new Float64Array(n), GY = new Float64Array(n), PR = new Float64Array(n), WK = Float64Array.from([1, .75, .5, .3, .1, 0]); L.forEach((q, i) => { P0[i] = q[0]; DX[i] = q[1]; DY[i] = q[2]; AK[i] = q[3]; GX[i] = q[3] * q[1] * 6.2832 / N * PS; GY[i] = q[3] * q[2] * 6.2832 / N * PS; });
    // where the land is near: a quick look at the chart first, so open sea skips the work
    let landNear = false; if (!moored) for (let b = 0; b <= 6 && !landNear; b++) for (let a = 0; a <= 6; a++) { const sx = (a / 6 - .5) * W * 1.3, sy = (b / 6 - .5) * H * 1.3; if (field(c.x + (sx * co - sy * si) / z, c.y + (sx * si + sy * co) / z, S) > 6) { landNear = true; break; } }
    // the chart's land and shallows, looked up every fourth pixel and blended between
    const GW = (W >> 2) + 2, GH = (H >> 2) + 2, FE = S_.fe && S_.fe.length >= GW * GH ? S_.fe : (S_.fe = new Float32Array(GW * GH)), SE = S_.se && S_.se.length >= GW * GH ? S_.se : (S_.se = new Float32Array(GW * GH));
    if (landNear) for (let b = 0; b < GH; b++) for (let a = 0; a < GW; a++) { const sx = a * 4 - W / 2, sy = b * 4 - H / 2, wx = c.x + (sx * co - sy * si) / z, wy = c.y + (sx * si + sy * co) / z; FE[b * GW + a] = field_(wx, wy); SE[b * GW + a] = field_(wx, wy, S0); }
    // the slope of the land at each grid point, so it can be blended smoothly between them
    const GXa = S_.gxa && S_.gxa.length >= GW * GH ? S_.gxa : (S_.gxa = new Float32Array(GW * GH)), GYa = S_.gya && S_.gya.length >= GW * GH ? S_.gya : (S_.gya = new Float32Array(GW * GH)); if (landNear) for (let b = 0; b < GH; b++) for (let a = 0; a < GW; a++) { const k = b * GW + a; GXa[k] = (FE[k + (a < GW - 1 ? 1 : 0)] - FE[k - (a > 0 ? 1 : 0)]) * .5; GYa[k] = (FE[k + (b < GH - 1 ? GW : 0)] - FE[k - (b > 0 ? GW : 0)]) * .5; }
    { const nw = typeof GFX !== 'undefined' && GFX.now ? GFX.now : null, hz = nw ? nw.haze : [.52, .70, .90], wm = nw ? nw.warm * (1 - nw.night) : 0, nt = nw ? nw.night : 0, sk = hz.map((v, q) => Math.round(Math.min(1, v * .55 + [.42, .62, .92][q] * .5 * (1 - nt * .6)) * 255)), key = sk.map(v => v >> 3).join() + ':' + Math.round(wm * 8) + ':' + Math.round(nt * 8); if (key !== skyKey || !TX) { skyKey = key; TX = mkTX(sk); const gd = mix([228, 196, 128], [240, 158, 80], wm).map(v => v * (1 - nt * .7)); GOLD = [pack(mix([40, 100, 132], gd, .4)), pack(mix([255, 236, 170], gd, .6))]; } }
    const lx = -.46, ly = -.50, fw = clamp_((A - 1.05) / 1.3, 0, 1), Wv = Math.sin(wind), Wh = -Math.cos(wind);
    // a storm's big seas: long crests that come down the wind, each with a steep dark face, a lit top, and, where it breaks, white water spilling down the face and lace left behind on the sea. A crest stands up off the water, so its top is seen a little up the screen from where it stands
    const bb = clamp_((A - 1.25) / 1.35, 0, 1), bk = bb > .02, LB = 10 + bb * 5, cbT = Math.sqrt(9.8 * LB / 6.2832) * .8 * T, dAd = (-si * Wv + co * Wh) / PS, HP = 9 / (rs * LB);
    // how hard each crest is breaking along its length, and how the crests bend, worked out once a frame on a coarse grid rather than at every pixel
    let bMin = 1e9, bMax = -1e9, pMin = 1e9, pMax = -1e9; const WQ = S_.wq && S_.wq.length >= GW * GH ? S_.wq : (S_.wq = new Float32Array(GW * GH));
    if (bk) { for (let b = 0; b < GH; b++) for (let a = 0; a < GW; a++) { const sx = a * 4 - W / 2, sy = b * 4 - H / 2, wx = (c.x + (sx * co - sy * si) / z) * mpu, wy = (c.y + (sx * si + sy * co) / z) * mpu, A_ = wx * Wv + wy * Wh, B_ = wy * Wv - wx * Wh, q = WQ[b * GW + a] = (nzs(B_ * .22 + 7, A_ * .03) - .5) * 1.1 + (nzs(B_ * .9 + 40, A_ * .08) - .5) * .12, p = (A_ - cbT) / LB + q; if (B_ < bMin) bMin = B_; if (B_ > bMax) bMax = B_; if (p < pMin) pMin = p; if (p > pMax) pMax = p; } }
    const c0 = Math.floor(pMin) - 2, NB = bk ? Math.ceil((bMax - bMin) * 4) + 8 : 1, NC = bk ? Math.floor(pMax) - c0 + 4 : 1, SBT = S_.sbt && S_.sbt.length >= NB * NC ? S_.sbt : (S_.sbt = new Float32Array(NB * NC + 64)), b0 = bMin - 1;
    if (bk) for (let k = 0; k < NC; k++) for (let m = 0; m < NB; m++) { const ci = (c0 + k) & 63; SBT[k * NB + m] = nzs((b0 + m * .25) * .9 + ci * 13.7, ci * 5.3 + T * .12); }
    for (let j = 0; j < H; j++) { const dy = j - H / 2, row = j * W, by = (j & 3) << 2;
      const wx0 = c.x + (-W / 2 * co - dy * si) / z, wy0 = c.y + (-W / 2 * si + dy * co) / z, ax = co / z, ay = si / z;
      for (let q = 0; q < n; q++) PR[q] = P0[q] + DY[q] * j + 1048576;
      for (let i = 0; i < W; i++) { let h = 0, gx = 0, gy = 0;
        const wxm = (wx0 + i * ax) * mpu, wym = (wy0 + i * ay) * mpu, wp = (nzs(wxm * .16, wym * .16) - .5) * 300; let cr = 0; // where this pixel is, in metres on the sea; the swells bend a little, so no crest runs dead straight
        for (let q = 0; q < n; q++) { const m = (PR[q] + DX[q] * i + wp * WK[q] | 0) & 1023, pk = PK[m], d = DK[m]; h += pk * AK[q]; gx += d * GX[q]; gy += d * GY[q]; if (q < 2 && pk > cr) cr = pk; }
        const dth = B4[by | (i & 3)];
        let e = 0, shal = 0, lgx = 0, lgy = 0;
        if (landNear) { const ga = i >> 2, gb = j >> 2, fu = (i & 3) * .25, fv = (j & 3) * .25, k0 = gb * GW + ga, f = (FE[k0] * (1 - fu) + FE[k0 + 1] * fu) * (1 - fv) + (FE[k0 + GW] * (1 - fu) + FE[k0 + GW + 1] * fu) * fv;
          if (f > 50) { e = f + (nzs(wxm * .35, wym * .35) - .5) * 34 + (nzs(wxm * 1.6 + 40, wym * 1.6) - .5) * 10; if (f > 110) { lgx = (GXa[k0] * (1 - fu) + GXa[k0 + 1] * fu) * (1 - fv) + (GXa[k0 + GW] * (1 - fu) + GXa[k0 + GW + 1] * fu) * fv; lgy = (GYa[k0] * (1 - fu) + GYa[k0 + 1] * fu) * (1 - fv) + (GYa[k0 + GW] * (1 - fu) + GYa[k0 + GW + 1] * fu) * fv; } } shal = clamp_(((SE[k0] * (1 - fu) + SE[k0 + 1] * fu) * (1 - fv) + (SE[k0 + GW] * (1 - fu) + SE[k0 + GW + 1] * fu) * fv) / 90, 0, 1); }
        if (e > 128) { // the shore and the land behind it
          const t = (e - 128) / 127, gn = nzs(wxm * 1.4, wym * 1.4), sh = clamp_(.5 + (gn - .5) * 1.3 + (nzs(wxm * .3, wym * .3) - .5) * .6 + dth * .25, 0, .999); let col, cliff = false, dark = 0;
          // the lie of the land: slopes facing the sun lighter, the far sides darker; and streams cut down toward the sea, with darker valley floors and pale ridges between
          const lg = Math.hypot(lgx, lgy); let chv = 1; if (lg > .4 && t > .12) { const ux = lgx / lg, uy = lgy / lg, wdx = ux * co - uy * si, wdy = ux * si + uy * co, al = wxm * wdx + wym * wdy, ac = wym * wdx - wxm * wdy; chv = Math.abs(nzs(ac * .45 + nzs(al * .06 + 3, ac * .06) * 3, al * .07) - .5); }
          const shl = clamp_(sh + clamp_((lgx * lx + lgy * ly) * .03, -.28, .28) + (chv < .035 ? -.26 : chv < .07 ? -.12 : chv > .42 ? .1 : 0), 0, .999);
          if (t < .007) col = INK; else if (t < .03) col = nzs(wxm * 4 + T * .6, wym * 4 - T * .4) > .78 && nzs(wxm * 1.3, wym * 1.3) > .5 ? SAND[3] : WET[Math.floor(sh * WET.length)];
          else if (t < .15) { col = SAND[Math.floor(clamp_(sh + (t - .03) * 2.5, 0, .999) * SAND.length)]; dark = WET[1]; if (Math.abs(nzs(wxm * 2.6 + wym * .8, wym * .6) - .5) < .03) col = SAND[1]; }
          else { const q = (t - .15) * 4.2 + (nzs(wxm * .2, wym * .2) - .5) * .5, fr = q - Math.floor(q); if (t > .24 && fr < .13) { const f = fr / .13; cliff = true; col = f < .1 ? INK : CLIFF[clamp_(Math.floor(f * 5.4 + (gn - .5) * 2.2), 0, 5)]; }
            else { col = t > .6 && nzs(wxm * .3 + 9, wym * .3) > .6 ? ROCK[Math.floor(shl * ROCK.length)] : GRASS[Math.floor(clamp_(shl - (nzs(wxm * .9 + 5, wym * .9) > .6 ? .3 : 0), 0, .999) * GRASS.length)]; dark = GRASS[0]; } }
          if (!cliff && t > .04) { const CS = 3.4, gx_ = Math.floor(wxm / CS), gy_ = Math.floor(wym / CS), hh = Math.imul(gx_, 73856093) ^ Math.imul(gy_, 19349663), h1 = (Math.imul(hh, 2654435761) >>> 0) / 4294967296, h2 = (Math.imul(hh ^ 0x5bd1e995, 1597334677) >>> 0) / 4294967296, h3 = (Math.imul(hh ^ 0x27d4eb2f, 668265263) >>> 0) / 4294967296;
            const sand = t < .15, dens = sand ? (t > .08 ? .1 : 0) + .06 : (.3 + .5 * clamp_((t - .2) * 3, 0, 1)) * (nzs(wxm * .12, wym * .12) > .42 ? 1 : .25);
            if (h1 < dens) { const r = sand && h3 < .5 ? .35 + h2 * .25 : .6 + h2 * .4, cx = (gx_ + .3 + .4 * h2) * CS, cy = (gy_ + .3 + .4 * h3) * CS, dx = wxm - cx, dy = wym - cy, sx = dx * co + dy * si, sy = -dx * si + dy * co, d2 = sx * sx + sy * sy, rr = r * r;
              if (d2 < rr) { if (sand && h3 < .5) col = STONE[(sx + sy) / r < -.3 ? 2 : (sx + sy) / r < .4 ? 1 : 0];
                else if (h3 > .55 && t < .45) { const fr = Math.cos(Math.atan2(sy, sx) * 7 + h1 * 40); if (fr > Math.sqrt(d2) / r * 1.3 - .7) col = PALM[d2 < rr * .08 ? 0 : sx + sy < 0 ? 2 : 1]; else if ((sx - r * .4) ** 2 + (sy - r * .5) ** 2 < rr) col = dark; }
                else { const P = TREE[h2 * 3 | 0]; col = (sx + r * .32) ** 2 + (sy + r * .38) ** 2 < rr * .14 ? P[2] : (sx + r * .15) ** 2 + (sy + r * .2) ** 2 < rr * .6 ? P[1] : P[0]; } }
              else if (dark && (sx - r * .4) ** 2 + (sy - r * .45) ** 2 < rr * .75) col = dark; } }
          px[row + i] = col; continue; }
        // the light on the water: the slope of the swell against the sun, darker in the troughs, and a ripple pattern on top that flows with the wind. Deep, storm-dark and shallow water blend through the dither
        const rp = nzs(wxm * 2.2 + nzs(wxm * .5 + T * .3, wym * .5) * 5 + T * 1.3 * Wv, wym * 2.2 + nzs(wxm * .5 + 50, wym * .5 - T * .3) * 5 + T * 1.3 * Wh), bsh = 1 - big * .55; let lit = .5 + ((gx * lx + gy * ly) * 3.4 + (h - .3) * .16) * bsh + (rp - .5) * (.2 + .03 * A) * (1 - big * .4), fo = -1, gl = -1;
        if (bk) { const a = wxm * Wv + wym * Wh, b = wym * Wv - wxm * Wh, ga = i >> 2, gb = j >> 2, fu = (i & 3) * .25, fv = (j & 3) * .25, k0 = gb * GW + ga, p0 = (a - cbT) / LB + (WQ[k0] * (1 - fu) + WQ[k0 + 1] * fu) * (1 - fv) + (WQ[k0 + GW] * (1 - fu) + WQ[k0 + GW + 1] * fu) * fv; let ci = Math.floor(p0), x = p0 - ci;
          const bm = clamp_((b - b0) * 4 | 0, 0, NB - 1), sb = SBT[clamp_(ci + (x > .5 ? 1 : 0) - c0, 0, NC - 1) * NB + bm], Hh = bb * (.45 + .7 * sb), fF = .22 - .09 * sb; let hb = 0;
          for (let it = 0; it < 1; it++) { if (x < fF) { const f = x / fF; hb = 1 - f * f * (3 - 2 * f); } else { const t = (x - fF) / (1 - fF); hb = t * t * (1.6 - .6 * t); } const p2 = p0 + hb * Hh * HP * dAd; ci = Math.floor(p2); x = p2 - ci; }
          const s2 = SBT[clamp_(ci + (x > .5 ? 1 : 0) - c0, 0, NC - 1) * NB + bm], brk = clamp_((s2 - .45) / .15, 0, 1) * clamp_(bb * 1.7, 0, 1);
          if (x < fF) { const f = x / fF; lit -= Hh * (.95 - .55 * f * f) - .06; if (f > .05 && f < .5) gl = clamp_(Math.floor((1 - Math.abs(f - .2) / .3) * Hh * (s2 - .3) * 9 + (rp - .5) * 2 + dth * .4), -1, 3);
            const run = fF * 1.25 * brk; if (brk > 0 && x < run) { const nf = nzs(x * LB * .35 - T * 1.3 + (ci & 63) * 9.1, b * 2.2 + (ci & 63) * 3) * .5 + nzs(b * 5.5 + T * .4, x * LB * .9 + 4) * .5, m = brk * (1 - x / run) * .95 - .4 - (nf - .5) * 1.9; if (m > 0) fo = m > .5 ? 3 : m > .28 ? 2 : m > .12 ? 1 : 0; } }
          else { const t = (x - fF) / (1 - fF); lit += Hh * (.5 * smooth01((t - .72) / .28) - .32 * (1 - t) + .08) + .05; }
          if (brk > .1 && (x < .045 || x > .955)) { const dd = x < .5 ? x : x - 1, lm = brk * (1 - Math.abs(dd) / .045) - .3 - (nzs(b * 3 + 11 + dd * 60, T * .6 + (ci & 63) * 7) - .5) * 1.8; if (lm > 0) fo = Math.max(fo, lm > .4 ? 3 : lm > .18 ? 2 : 1); }
          else if (x > .5 && fo < 0) { const ah = brk * (x - .5) * 2; if (ah > .05 && rp > .38) { const ln = Math.abs(nzs(wxm * 1.7 + 3, wym * 1.7) - .5); if (ln < ah * .045) fo = ln < ah * .018 && ah > .4 ? 1 : 0; } } }
        const idx = clamp_(Math.floor(lit * 23 + .5 + dth * .3 + shal * 3 + (rp > .8 && lit > .5 ? 2 : 0)), 0, 23), rw = clamp_(Math.round((1.4 + shal * 2.4 - big * 1.3) * 4 - 2 + (rp - .5) * .9), 0, 12);
        const fl = clamp_((gy * 14 + .3 + (1 - j / H) * .9 + (rp - .5) * .6) | 0, 0, 2), tl = cr > .84 + (rp - .5) * .1 && cr < .97 && gx * lx + gy * ly < -.02 && bb < .5 ? 1 : 0; let col = gl >= 0 ? GLOW[gl] : TX[fl * 2 + tl][rw][idx];
        // the sun's path: gold glints on the wave faces that tip toward the sun, thickest up-screen toward it
        { const dxp = i / W - .34, dyp = j / H - .28, pw = 1 - dxp * dxp * 7 - dyp * dyp * 2.6; if (pw > 0 && gl < 0 && big < .6) { const sv = (.46 * gx + .25 * gy) * 9 + pw * .9 - big * .8; if (sv > .55) { const sp = sv * .6 + nzs(wxm * 38 + T * 2.6, wym * 38 - T * 1.7) * .9 + nzs(wxm * 11, wym * 11 + T) * .15; if (sp > 1.42) col = GOLD[sp > 1.5 ? 1 : 0]; } } }
        // white water when the sea gets up: broken crests, and in a gale spray streaking down the wind. Kept soft, never pure white
        if (fo >= 0) col = FOAM[fo]; else if (fw > 0 && cr > .88 && big < .8) { const cap = fw * (1 - big) * smooth01((cr - .88) / .1) * (nzs(wxm * 1.3 + T * .6, wym * 1.3) * 1.6 - .5) + (rp - .5) * .25; if (cap > .34) col = FOAM[cap > .7 ? 2 : cap > .5 ? 1 : 0]; }
        // the streaks lie on the sea itself, bend with it, come in patches and break up along their length, so none reads as a ruled line
        if (big > .45 && fo < 0 && gl < 0 && nzs(wxm * .3 + 7, wym * .3 - T * .15) > .56) { const bend = (nzs(wxm * .28 + 60, wym * .28) - .5) * 4, u = wxm * Wv + wym * Wh - T * 1.6, vv = wxm * Wh - wym * Wv + bend; const q = nzs(u * 1.1, vv * 13) * .8 + nzs(u * 4 + 20, vv * 16) * .2; if (q > .83 + dth * .05) col = q > .93 ? FOAM[0] : TAB[rw][Math.min(23, idx + (q > .87 ? 7 : 4))]; }
        // waves running up the beach: a line of foam that rises and slides back, with lace behind it
        if (e > 96) { const run = 121 + Math.sin(T * 1.05 + nzs(wxm * .7, wym * .7) * 7) * 4.5, d = e - run; if (d > -1.6 && d < 1.3) col = FOAM[d > 0 ? 2 : 1]; else if (d > -6 && d < -1.6 && Math.abs(nzs(wxm * 2.4, wym * 2.4) - .5) < .09 + d * .012) col = FOAM[0]; else if (e > 110) col = TAB[12][clamp_(idx + 4, 0, 23)]; }
        px[row + i] = col; } }
    v.g.putImageData(v.img, 0, 0);
  };
  // if this drawing ever fails, the chart's own sea takes over, never a black screen
  const paint0 = S_.paint; S_.paint = (v, w, moored) => { try { paint0(v, w, moored); } catch (e) { S_.on = false; S_.dead = true; console.error(e); v.sea(w.T, moored); } };
  const reset0 = S_.reset; S_.reset = key => { if (!S_.dead) reset0(key); };
  return S_;
})();
const smooth01 = x => (x = clamp(x, 0, 1), x * x * (3 - 2 * x));
/* ---------- the weather beyond the storms: rain squalls and fog banks that drift with the wind, and the wind itself, which veers slowly ---------- */
const WX = { squalls: [], fogs: [], wind: .5,
  tick(dt, T) { this.wind = .5 + Math.sin(T / 420) * .5 + Math.sin(T / 137 + 2) * .15; const vx = Math.sin(this.wind) * .03, vy = -Math.cos(this.wind) * .03;
    if (!this.squalls.length) { const R = rng(91); for (let i = 0; i < 12; i++) this.squalls.push(this.spawn(R, 'squall')); for (let i = 0; i < 9; i++) this.fogs.push(this.spawn(R, 'fog')); }
    for (const L of [this.squalls, this.fogs]) L.forEach((s, i) => { s.x += vx * dt; s.y += vy * dt; s.age += dt; if (s.age > s.life || s.x < 0 || s.y < 0 || s.x > MW || s.y > MH) L[i] = this.spawn(Math.random, s.k); }); },
  rainAt(x, y) { let f = 0; for (const s of w.storms) { const d = Math.hypot(s.x - x, s.y - y); f = Math.max(f, 1 - smooth01((d - s.r * .8) / (s.r * .35))); } for (const s of this.squalls) { const d = Math.hypot(s.x - x, s.y - y); f = Math.max(f, (1 - smooth01((d - s.r * .7) / (s.r * .4))) * .55); } return f; },
  fogAt(x, y) { let f = 0; for (const s of this.fogs) { const d = Math.hypot(s.x - x, s.y - y); f = Math.max(f, 1 - smooth01((d - s.r * .5) / (s.r * .7))); } return f; },
  // a tile of drifting mist, made once from the noise
  tex() { if (this.fogT) return this.fogT; const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data, bl = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, q = (a, b) => NZ[(a & 255) + (b & 255) * 256]; return ((q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v) / 255; };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = clamp((bl(x * .5, y * .5) * .65 + bl(x + 70, y + 30) * .35 - .3) * 1.5, 0, 1), k = (y * n + x) * 4; d[k] = 228; d[k + 1] = 234; d[k + 2] = 238; d[k + 3] = Math.round(v * v * (3 - 2 * v) * 140); } g.putImageData(im, 0, 0); return this.fogT = c; }, // soft, with no dots, and it tiles: the noise repeats every 256 cells
  spawn(R, k) { for (let n = 0; n < 40; n++) { const [x, y] = k === 'fog' ? toXY(-80 + R() * 70, 20 + R() * 34) : toXY(-95 + R() * 85, 8 + R() * 36); if (field(x, y) < 60) return { x, y, k, r: k === 'fog' ? 1.6 + R() * 2.2 : 1 + R() * 1.4, age: 0, life: 300 + R() * 500 }; } return { x: MW / 2, y: MH / 2, k, r: 1.5, age: 0, life: 100 }; }
};
