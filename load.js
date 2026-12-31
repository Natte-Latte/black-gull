/* The loading screen: the Black Gull under sail at sunset while the world is made. The sky, sea and ship are paintings made ahead of time (ld-up.webp or ld-side.webp, and ld-ship.webp);
   the page shows a sunset gradient at once, fades the paintings in as they arrive, and only moves things with CSS, so it costs nothing while the game works */
const FRESH = (() => {
  const v = +(document.currentScript?.src.match(/[?&]v=(\d+)/) || [])[1]; if (!v) return () => {};
  const look = async late => { try { const q = await fetch('index.html?t=' + Date.now(), { cache: 'no-store' }); if (!q.ok) return; const n = +((await q.text()).match(/load\.js\?v=(\d+)/) || [])[1]; if (!(n > v) || sessionStorage.fresh === String(n) || !late && performance.now() > 7000) return; sessionStorage.fresh = n; location.replace(location.pathname + (/^\?captain\b/.test(location.search) ? '?captain&u=' : '?u=') + n); } catch {} };
  look(); return () => look(1);
})();
// where the paintings go. Pure arithmetic, so it can be checked away from a browser: w, h the screen; tb the box round the title and its line; safe the phone's safe-area insets; dpr its pixel density
const LDFIT = ({ w, h, tb, safe, dpr }) => {
  const side = w > h, B = side ? { W: 2556, H: 1179, hz: .62, sun: .55 } : { W: 1179, H: 2556, hz: .55, sun: .42 }, S = { W: 1500, WL: 1000, x0: 60, x1: 1486, y0: 26, sun: 540 }, m = 10, gap = 14, up = 14; // up: room for her rise on the swell
  const s = Math.max(w / B.W, h / B.H), ox = (w - B.W * s) / 2, oy = (h - B.H * s) * B.hz, hzY = oy + B.hz * B.H * s, sunX = ox + B.sun * B.W * s, wl = hzY + 3; // her waterline just below the horizon
  const across = S.x1 - S.x0, tall = S.WL - S.y0 + up, left0 = safe.l + m, right0 = w - safe.r - m;
  const stack = Math.min((wl - tb.b - gap) / tall, (right0 - left0) / across); // under the title
  const beside = tb.r < w * .6 ? Math.min((wl - safe.t - m) / tall, (right0 - tb.r - gap) / across) : -1; // to the right of a title kept to the left
  const useBeside = beside > stack, k = Math.max(.05, Math.min(useBeside ? beside : stack, .92 / dpr, h * .66 / tall)); // never blown up past the painting's own pixels, never taller than two thirds of the screen
  const lo = (useBeside ? tb.r + gap : left0) - S.x0 * k, hi = right0 - S.x1 * k, x = lo <= hi ? Math.min(hi, Math.max(lo, sunX - S.sun * k)) : (lo + hi) / 2; // the sun behind her sails where there is room for it
  return { side, back: { x: ox, y: oy, w: B.W * s, h: B.H * s }, ship: { x, y: wl - S.WL * k, w: S.W * k, k }, beside: useBeside };
};
const LOAD = (() => {
  const box = document.getElementById('load'), bar = document.getElementById('ldBar'), cap = document.getElementById('ldCap'), t0 = performance.now(), $ = id => document.getElementById(id);
  const back = $('ldBack'), ship = $('ldShipBox'), img = $('ldShipImg'), safeEl = $('ldSafe');
  const LAMPS = [[161, 803, 12], [183, 803, 12], [205, 803, 12], [227, 803, 12], [164, 835, 12], [186, 835, 12], [208, 835, 12], [230, 835, 12], [130, 730, 26], [210, 730, 26]]; // her lit stern windows and two lanterns, in the painting's own units (1500 by 1320)
  for (const [x, y, r] of LAMPS) { const l = document.createElement('i'); l.className = 'ldLamp'; l.style.left = (x - r * 1.6) / 15 + '%'; l.style.top = (y - r * 1.6) / 13.2 + '%'; l.style.width = r * 3.2 / 15 + '%'; l.style.height = r * 3.2 / 13.2 + '%'; l.style.animationDelay = (-x % 7) * .37 + 's'; ship.append(l); }
  let side = null;
  const fit = () => { const w = innerWidth, h = innerHeight, cs = getComputedStyle(safeEl), px = k => parseFloat(cs[k]) || 0, safe = { t: px('paddingTop'), r: px('paddingRight'), b: px('paddingBottom'), l: px('paddingLeft') };
    const rs = [...box.querySelectorAll('#ldTop span')].map(e => e.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0), tb = rs.length ? { l: Math.min(...rs.map(r => r.left)) - 4, r: Math.max(...rs.map(r => r.right)) + 4, b: Math.max(...rs.map(r => r.bottom)) + 8 } : { l: 0, r: 0, b: 0 }; // the title's shadows reach a few pixels past its letters
    const f = LDFIT({ w, h, tb, safe, dpr: devicePixelRatio || 1 });
    if (f.side !== side) { side = f.side; back.classList.remove('on'); back.onload = () => back.classList.add('on'); back.src = side ? 'ld-side.webp' : 'ld-up.webp'; if (back.complete && back.naturalWidth) back.classList.add('on'); }
    Object.assign(back.style, { left: f.back.x + 'px', top: f.back.y + 'px', width: f.back.w + 'px', height: f.back.h + 'px' }); Object.assign(ship.style, { left: f.ship.x + 'px', top: f.ship.y + 'px', width: f.ship.w + 'px' }); };
  img.onload = () => ship.classList.add('on'); img.src = 'ld-ship.webp'; if (img.complete && img.naturalWidth) ship.classList.add('on');
  fit(); addEventListener('resize', fit); document.fonts?.ready?.then(fit); setTimeout(fit, 400); // again once the title's own font has arrived, since it changes the title's size
  const paint = () => new Promise(f => { let n = 0; const go = () => { if (!n++) setTimeout(f, 0); }; requestAnimationFrame(go); setTimeout(go, 60); });
  return { fail() { cap.textContent = 'She wouldn\u2019t set sail. Close the game and open it again'; }, at(p) { bar.style.transform = `scaleX(${p})`; }, step(p, s) { bar.style.transform = `scaleX(${p})`; if (s) cap.textContent = s; return paint(); }, async done() { await this.step(1, 'Anchors aweigh!'); await new Promise(f => setTimeout(f, Math.max(450, 2400 - (performance.now() - t0)))); box.classList.add('gone'); removeEventListener('resize', fit); setTimeout(() => box.remove(), 900); } };
})();
