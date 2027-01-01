'use strict';
/* The sea's moods, shared by both views: how rough the water is at a spot (calm, fresh, squall, storm, glassy in fog), the wind,
   and the rain squalls and fog banks that drift with it. v58: the water itself is drawn again as it was in version 26, by the graphics chip
   (gfx.js) or the plain sea (view.sea) in both views. The deck's own pixel-by-pixel sea that lived here (version 27 to 57) is gone, so nothing
   of it runs at a change of view any more. */
// how much bigger the world looks round your ship when you walk the deck: the ship seems smaller in it
const DECKK = 1.35;
const SEA = (() => {
  const S_ = { on: false, reset() {} };
  // how rough the sea is at a spot: a slow change from calm to fresh and back, much rougher in a storm or a squall, glassy in a fog bank
  S_.rough = (x, y, T) => { let a = .78 + .3 * Math.sin(T / 190 + 1.3) + .14 * Math.sin(T / 61); for (const s of w.storms) { const d = Math.hypot(s.x - x, s.y - y), f = 1 - smooth01((d - s.r * .55) / (s.r * .75)); if (f > 0) a = Math.max(a, lerp(a, 2.7, f)); }
    for (const s of WX.squalls) { const d = Math.hypot(s.x - x, s.y - y), f = 1 - smooth01((d - s.r * .5) / (s.r * .7)); if (f > 0) a = Math.max(a, lerp(a, 1.85, f)); }
    for (const s of WX.fogs) { const d = Math.hypot(s.x - x, s.y - y), f = 1 - smooth01((d - s.r * .5) / (s.r * .7)); if (f > 0) a = Math.min(a, lerp(a, .42, f)); } return a; };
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
