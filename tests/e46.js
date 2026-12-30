const F=require('./e1.js');for(const k in F)delete F[k];
// --- ships at sea: weathered colours, soft edges, grain and a cast shadow, like the towns
rep('pix.js',"c[q] && i[q] !== 255)) o[k] = ink; }","c[q] && i[q] !== 255)) o[k] = line === 'soft' ? (q => { const v = c[q]; return (0xd8000000 | (v >> 16 & 255) * .36 + 12 << 16 | (v >> 8 & 255) * .32 + 6 << 8 | (v & 255) * .34 + 4) >>> 0; })(n.find(q => q >= 0 && c[q] && i[q] !== 255)) : ink; }");
rep('deck.js',"  const out = p.done(); out.ppm = ppm; return out;\n}",`  const out = p.done('soft'); out.ppm = ppm; return weather(out);
}
// sun-bleached and salt-worn: less colour, less contrast and a rougher grain, so she sits in the same light as the shore. sh: the shadow she throws on the water
function weather(s) {
  const { w, h, cv } = s, g = cv.getContext('2d', { willReadFrequently: true }), im = g.getImageData(0, 0, w, h), d = im.data, [c2, g2] = [document.createElement('canvas')].map(c => [c, (c.width = w, c.height = h, c.getContext('2d'))])[0], sh = g2.createImageData(w, h);
  for (let k = 0; k < w * h; k++) { const o = k * 4; if (!d[o + 3]) continue; const x = k % w, y = k / w | 0, R = d[o], G = d[o + 1], B = d[o + 2], L = R * .3 + G * .59 + B * .11, m = (.86 + (NZ[(x * 3 & 255) + (y * 3 & 255) * 256] / 255 - .5) * .3) * (L > 175 ? .93 : 1); d[o] = Math.min(255, (L + (R - L) * .74 + 7) * m); d[o + 1] = Math.min(255, (L + (G - L) * .74 + 5) * m); d[o + 2] = Math.min(255, (L + (B - L) * .74 + 4) * m); sh.data[o] = 6; sh.data[o + 1] = 16; sh.data[o + 2] = 26; sh.data[o + 3] = 100; }
  g.putImageData(im, 0, 0); g2.putImageData(sh, 0, 0); s.sh = c2; return s;
}`);
rep('deck.js',"g.deckC = ['#a07a4c', '#ae8656', '#a88050'];","g.deckC = ['#8c7050', '#9a7c58', '#927454'];");
cut('view.js',"      g.save(); g.fillStyle = 'rgba(4,12,32,.3)'; g.beginPath(); g.ellipse(x + (2","      this.sprite(sp, x, y + bob, k); s.sp = sp;","      { const q = Math.max(3, shipPx(s.d) * .07) * k, a = 1 + up * .5; g.drawImage(sp.sh, Math.round(x - sp.ox * k + q * a), Math.round(y - sp.oy * k + q * 1.1 * a), sp.w * k, sp.h * k); }\n");
// --- she moves under you
rep('view.js',"hv = hv0 * .5 - up * 5,","hv = hv0 * .8 - up * 6,");
rep('view.js',"      if (!m.docked) { const [ro, hv] = this.rock(m, T, w.storms), a = ro * 26, b = hv * 1.8,","      this.sway = null; if (!m.docked) { const [ro, hv] = this.rock(m, T, w.storms), mv = .45 + .55 * clamp(m.u / m.d.speed, 0, 1.6), dx = STILL ? 0 : ro * 34 * mv, dy = STILL ? 0 : hv * 2.6 * mv + ro * 5, th = STILL ? 0 : ro * .11 * mv; this.sway = [dx, dy, th]; cam.rot += th; const a = ro * 9 + dx, b = hv * .7 + dy, // the whole picture moves with the hull and the sea is moved back by as much, so it is she that rolls and lifts, not the sea\n        ");
rep('view.js',"T = w.T, cx0 = cam.x, cy0 = cam.y;","T = w.T, cx0 = cam.x, cy0 = cam.y, rot0 = cam.rot;");
rep('view.js',"cam.x = cx0; cam.y = cy0;","cam.x = cx0; cam.y = cy0; cam.rot = rot0; if (!w.deck) this.sway = null;");
rep('view.js',"const ME_LOOK","const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;\nconst ME_LOOK");
cut('game.js',"  if (view.shake > .2 && !calm) {","  w.myD = myD;",`  // the picture leans and lifts with the deck, a little larger than the screen so no edge shows
  { const s = view.sway, on = view.swayK = clamp((view.swayK || 0) + (s && !calm ? dt : -dt) * 1.2, 0, 1), sw = view.swayV || (view.swayV = [0, 0, 0]); for (let i = 0; i < 3; i++) sw[i] = s ? s[i] : sw[i] * Math.exp(-dt * 4); let x = sw[0] * view.k * on, y = sw[1] * view.k * on, t = ''; if (view.shake > .2 && !calm) { x += (Math.random() - .5) * view.shake * 2; y += (Math.random() - .5) * view.shake * 2; view.shake *= Math.pow(.02, dt); } else view.shake = 0;
    if (on > 0 || view.shake) t = \`translate(\${x.toFixed(2)}px,\${y.toFixed(2)}px) rotate(\${(sw[2] * on).toFixed(4)}rad) scale(\${(1 + on * .055).toFixed(4)})\`; if (cv.style.transform !== t) cv.style.transform = view.tc.style.transform = t; }
`);
save();
