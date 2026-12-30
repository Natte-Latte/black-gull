/* Sea hiss, creaking rigging, cannon fire, a ship's bell and a pirate band, all made on the spot. */
let AC, out, hiss, sea, musicG, nextT = 0, beatN = 0, soundOn = 1, thumpT = 0; const plucks = {};
function wake() { if (AC) { AC.resume?.(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; AC = new C(); out = AC.createGain(); out.gain.value = soundOn ? .7 : 0; out.connect(AC.destination); hiss = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = AC.createBufferSource(), f = AC.createBiquadFilter(); sea = AC.createGain(); sea.f = f; s.buffer = hiss; s.loop = true; f.type = 'lowpass'; f.frequency.value = 300; sea.gain.value = .04; s.connect(f); f.connect(sea); sea.connect(out); s.start(); musicG = AC.createGain(); musicG.gain.value = .5; musicG.connect(out); }
function setSound(v) { soundOn = v; if (out) out.gain.value = v ? .7 : 0; }
function noise(t, len, vol, freq, type = 'bandpass', q = .8, to) { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = hiss; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + len + .02); }
function tone(f, t, len, vol, type = 'square', to, att = 0) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); if (att) { g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); } else g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02); }
function pluck(m, t, vol) { let b = plucks[m]; if (!b) { const r = AC.sampleRate, n = r * 1.1 | 0, p = Math.round(r / (440 * 2 ** ((m - 69) / 12))), l = new Float32Array(p).map(() => Math.random() * 2 - 1); b = plucks[m] = AC.createBuffer(1, n, r); const d = b.getChannelData(0); let i = 0; for (let k = 0; k < n; k++) { const v = l[i], w = (i + 1) % p; d[k] = v; l[i] = (v + l[w]) * .4965; i = w; } } const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(musicG); s.start(t); }
// a crowd shouting: rough voices through a throat-shaped filter
function voices(t, n, len, vol, up) { for (const [fq, q, v] of [[620, 5, 1], [1080, 7, .7]]) { const f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(fq * .8, t); f.frequency.linearRampToValueAtTime(fq * 1.1 * up, t + len * .4); f.frequency.linearRampToValueAtTime(fq * .85, t + len); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(vol * v * 5, t + len * .2); g.gain.exponentialRampToValueAtTime(.001, t + len); f.connect(g); g.connect(out); for (let i = 0; i < n; i++) { const o = AC.createOscillator(), b = 100 + Math.random() * 90, a = t + Math.random() * .12, h = AC.createGain(); h.gain.value = .16; o.type = 'sawtooth'; o.frequency.setValueAtTime(b * .85, a); o.frequency.linearRampToValueAtTime(b * 1.35 * up, a + len * .35); o.frequency.linearRampToValueAtTime(b * .8, t + len); o.connect(h); h.connect(f); o.start(a); o.stop(t + len + .02); } } noise(t, len, vol * 1.2, 1300, 'bandpass', .7); }
// the band breaks straight into the fighting tune
function strikeUp() { if (AC) { mood = wantMood = 'battle'; formI = barI = stepI = 0; } }
const SFX = {
  bell: t => { for (const i of [0, .16]) { tone(1320, t + i, .5, .06, 'triangle'); tone(1980, t + i, .3, .03, 'sine'); } },
  horn: t => { const f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.22, t + .12); g.gain.setValueAtTime(.22, t + 1.1); g.gain.exponentialRampToValueAtTime(.001, t + 1.5); f.connect(g); g.connect(out); for (const q of [110, 138.6, 164.8]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = q; o.connect(f); o.start(t); o.stop(t + 1.55); } noise(t, 1.4, .08, 700, 'bandpass', .6); },
  thud: t => { tone(80, t, .4, .45, 'triangle', 34); noise(t, .35, .35, 400, 'lowpass', .7, 120); },
  coins: t => [988, 1319, 1568, 1976].forEach((f, i) => { tone(f, t + i * .06, .22, .08, 'triangle'); tone(f * 2, t + i * .06, .08, .02, 'square'); }),
  buy: t => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * .09, .35, .1, 'triangle')),
  tick: t => tone(660, t, .07, .05, 'square'),
  splash: t => noise(t, .5, .3, 1400, 'lowpass', .5, 300),
  boom: t => { noise(t, .9, .8, 1100, 'lowpass', .7, 80); tone(64, t, .5, .55, 'sine', 28); noise(t + .02, .25, .3, 2600, 'bandpass', .5, 700); },
  crack: t => { noise(t, .25, .5, 2400, 'bandpass', .6, 500); tone(140, t, .15, .25, 'triangle', 60); },
  // a fight up close: one blade at a time, each a little different, with weight under it
  slash: t => noise(t, .13, .13, 1500 + Math.random() * 900, 'bandpass', 1.1, 420),
  parry: t => { const f = 1500 + Math.random() * 1100; tone(f, t, .34, .045, 'triangle', f * .97); tone(f * 1.51, t, .22, .022, 'sine'); noise(t, .04, .16, 4200, 'highpass'); },
  hit: t => { noise(t, .1, .3, 700, 'lowpass', .8, 160); tone(150, t, .12, .22, 'triangle', 60); },
  heavy: t => { noise(t, .16, .26, 1200, 'bandpass', .9, 300); noise(t + .07, .3, .5, 500, 'lowpass', .8, 90); tone(96, t + .06, .35, .5, 'triangle', 36); },
  shot: t => { noise(t, .22, .42, 1900, 'bandpass', .5, 260); noise(t, .5, .14, 700, 'lowpass', .5, 120); tone(110, t, .14, .28, 'triangle', 44); },
  fall: t => { tone(92, t, .16, .3, 'triangle', 44); noise(t, .14, .2, 340, 'lowpass', .7, 110); },
  drum: t => { tone(58, t, 1.3, .7, 'sine', 30); noise(t, .5, .3, 260, 'lowpass', .7, 60); tone(116, t, .3, .2, 'triangle', 50); },
  roar: t => { voices(t, 9, 1.5, .05, 1); },
  cheer: t => { for (const i of [0, .75, 1.5]) voices(t + i, 9, .6, .055, 1.25); },
  clash: t => { for (let i = 0; i < 5; i++) { const a = t + i * .09 + Math.random() * .04; tone(1800 + Math.random() * 900, a, .12, .05, 'square', 900); noise(a, .06, .2, 3000, 'highpass'); } }
};
function sfx(k) { if (AC && soundOn && AC.state === 'running') SFX[k](AC.currentTime); }
/* ---------- the music: an original jig in D minor, in 6/8 ----------
   A fiddle plays the tune, a squeezebox pumps the off-beats, a plucked bass walks under it and a frame drum keeps time.
   At the cove the band plays softly with a mandolin and no drum; at sea everyone plays; in a fight it speeds up into a harder tune. */
const BARS = {
  A: [[[69, 2], [74, 1], [74, 2], [76, 1]], [[77, 2], [76, 1], [74, 2], [72, 1]], [[69, 2], [72, 1], [67, 2], [69, 1]], [[65, 3], [62, 3]], [[69, 2], [74, 1], [74, 2], [76, 1]], [[77, 2], [79, 1], [81, 2], [77, 1]], [[76, 2], [74, 1], [72, 2], [76, 1]], [[74, 3], [0, 1], [69, 1], [72, 1]]],
  B: [[[81, 2], [79, 1], [77, 2], [76, 1]], [[77, 2], [74, 1], [74, 3]], [[79, 2], [77, 1], [76, 2], [74, 1]], [[72, 2], [69, 1], [69, 3]], [[77, 1], [76, 1], [74, 1], [76, 2], [77, 1]], [[79, 2], [76, 1], [72, 2], [74, 1]], [[69, 2], [72, 1], [76, 2], [73, 1]], [[74, 3], [0, 3]]],
  C: [[[62, 1], [62, 1], [69, 1], [62, 1], [62, 1], [70, 1]], [[69, 1], [67, 1], [65, 1], [64, 1], [65, 1], [67, 1]], [[69, 2], [74, 1], [72, 2], [70, 1]], [[69, 3], [64, 3]], [[62, 1], [62, 1], [69, 1], [62, 1], [62, 1], [70, 1]], [[72, 1], [70, 1], [69, 1], [67, 1], [65, 1], [64, 1]], [[65, 2], [64, 1], [62, 2], [61, 1]], [[62, 3], [0, 3]]]
};
const CHORDS = { A: 'Dm Dm C Dm Dm F C Dm', B: 'F Dm C Am Dm C A Dm', C: 'Dm C Bb A Dm C A Dm' }, TRIAD = { Dm: [38, 62, 65, 69], C: [36, 60, 64, 67], F: [41, 60, 65, 69], Am: [45, 60, 64, 69], A: [45, 61, 64, 69], Bb: [46, 62, 65, 70] };
const FORM = { cove: ['A', 'B'], sea: ['A', 'B', 'A', 'B'], battle: ['C', 'C', 'A', 'C'] }, EIGHTH = { cove: .21, sea: .175, battle: .148 };
let mood = 'sea', wantMood = 'sea', formI = 0, barI = 0, stepI = 0, wet;
const mtof = m => 440 * 2 ** ((m - 69) / 12);
function reverb() { const r = AC.sampleRate, n = r * 1.8 | 0, b = AC.createBuffer(2, n, r); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2.6; } const cv = AC.createConvolver(); cv.buffer = b; wet = AC.createGain(); wet.gain.value = .3; musicG.connect(cv); cv.connect(wet); wet.connect(out); }
function voice(type, f, t, len, vol, cut, detune = 0, vib = 0) { // one note: two slightly detuned oscillators through a soft filter
  const g = AC.createGain(), fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; fl.Q.value = .7; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .018); g.gain.exponentialRampToValueAtTime(vol * .7, t + .1); g.gain.setValueAtTime(vol * .7, t + Math.max(.1, len - .05)); g.gain.exponentialRampToValueAtTime(.0001, t + len + .06);
  fl.connect(g); g.connect(musicG); for (const d of detune ? [-detune, detune] : [0]) { const o = AC.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = d; if (vib && len > .3) { const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(vib, t + .25); l.connect(lg); lg.connect(o.detune); l.start(t); l.stop(t + len + .1); } o.connect(fl); o.start(t); o.stop(t + len + .1); }
}
function drum(t, v) { tone(120, t, .22, .5 * v, 'sine', 50); const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = hiss; f.type = 'lowpass'; f.frequency.value = 520; g.gain.setValueAtTime(.32 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .09); s.connect(f); f.connect(g); g.connect(musicG); s.start(t, Math.random()); s.stop(t + .1); }
function shaker(t, v) { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = hiss; f.type = 'highpass'; f.frequency.value = 6500; g.gain.setValueAtTime(.09 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); s.connect(f); f.connect(g); g.connect(musicG); s.start(t, Math.random()); s.stop(t + .06); }
// play one eighth note of the band
function band(t) {
  const n8 = EIGHTH[mood], part = FORM[mood][formI % FORM[mood].length], bar = BARS[part][barI], ch = TRIAD[CHORDS[part].split(' ')[barI]], i = stepI, soft = mood === 'cove', hard = mood === 'battle', second = formI % 2 === 1;
  if (i === 0) { let at = 0; for (const [m, len] of bar) { if (m) { const tt = t + at * n8, L = len * n8 * .92; if (soft) { pluck(m, tt, .3); if (len > 1) pluck(m, tt + n8 * 1.5, .12); } else { voice('sawtooth', mtof(m), tt, L, hard ? .055 : .045, hard ? 3200 : 2400, 7, 9); if (second && !hard) voice('triangle', mtof(m + 12), tt, L, .02, 4000); } } at += len; } }
  // bass on the two big beats, root then fifth
  if (i === 0) pluck(ch[0], t, soft ? .38 : .5); else if (i === 3) pluck(ch[0] + 7, t, soft ? .26 : .36);
  // the squeezebox: oom-pa-pa, pa-pa
  if (i === 1 || i === 2 || i === 4 || i === 5) for (const m of ch.slice(1)) voice('square', mtof(m), t, n8 * .55, soft ? .008 : .013, soft ? 900 : 1500, 5);
  // the drum
  if (!soft) { if (i === 0) drum(t, 1); else if (i === 3) drum(t, .7); else if (i === 5 || (hard && (i === 2 || i === 4))) drum(t, .3); if (hard || second) shaker(t, i % 3 === 0 ? .6 : 1); }
  if (++stepI === 6) { stepI = 0; if (++barI === 8) { barI = 0; formI++; if (wantMood !== mood) { mood = wantMood; formI = 0; } } }
  return n8;
}
function soundTick(speed, thr, m = 'sea') {
  if (!AC || AC.state !== 'running') return; const t = AC.currentTime; if (!wet) reverb(); wantMood = m; if (m === 'battle' && mood !== 'battle' && barI % 4 === 0 && stepI === 0) { mood = 'battle'; formI = 0; barI = 0; }
  const rush = Math.min(1.2, speed); sea.gain.setTargetAtTime(.032 + rush * .03, t, .6); sea.f.frequency.setTargetAtTime(250 + rush * 330, t, .6);
  if (thr && thumpT < t) { thumpT = Math.max(thumpT, t) + 1.6 + Math.random() * 2; noise(thumpT, .3, .03, 600, 'bandpass', 6, 420); }
  if (nextT < t) nextT = t + .05; while (nextT < t + .25) nextT += band(nextT);
}
