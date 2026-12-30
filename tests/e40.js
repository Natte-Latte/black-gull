const F=require('./e1.js');for(const k in F)delete F[k];
// ---- world
rep('world.js',"const LON0 = -100, LAT1 = 67, MW = 138, MH = 109, RES = 16; // map is 138° wide, 109° tall, 16 mask cells a degree\nconst toXY = (lon, lat) => [lon - LON0, LAT1 - lat];",
`const WS = 4, LON0 = -100, LAT1 = 67, MW = 138 * WS, MH = 109 * WS, RES = 16 / WS; // the map is 138° wide and 109° tall. WS: how many units of sea there are to a degree. A ship keeps her size, so a bigger number makes the land bigger beside her
const toXY = (lon, lat) => [(lon - LON0) * WS, (LAT1 - lat) * WS];`);
rep('world.js','   Positions are in degrees: x = east of 100°W, y = south of 67°N.','   Positions are in units of sea, WS of them to a degree: x = east of 100°W, y = south of 67°N.');
rep('world.js',"function buildWorld() {",`// long straight coasts are broken into bays and headlands, the same ones every time
const COVE_RING = 71.78; function rugged(ring) { if (Math.abs(ring[0][0] + COVE_RING) < .001) return ring; const R = rng(Math.round(Math.abs(ring[0][0] * 77 + ring[0][1] * 131))), out = [], cut = (a, b, n) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < .3 || n > 6) { out.push(a); return; } const k = (R() - .5) * Math.min(.34, .7 / l), m = [(a[0] + b[0]) / 2 - dy * k, (a[1] + b[1]) / 2 + dx * k]; cut(a, m, n + 1); cut(m, b, n + 1); }; ring.forEach((a, i) => cut(a, ring[(i + 1) % ring.length], 0)); return out; }
function buildWorld() {`);
rep('world.js',"for (const ring of LAND) { g.beginPath(); ring.forEach(","for (const ring of LAND) { g.beginPath(); rugged(ring).forEach(");
rep('world.js',"for (let r = 0; r < 40 && !best; r++) for (let a = 0; a < 24; a++) { const x = p.x + Math.cos(a / 24 * 6.283) * r / RES, y = p.y + Math.sin(a / 24 * 6.283) * r / RES;","for (let r = 0; r < 160 && !best; r++) for (let a = 0; a < 48; a++) { const x = p.x + Math.cos(a / 48 * 6.283) * r * .06, y = p.y + Math.sin(a / 48 * 6.283) * r * .06;");
rep('world.js',"field(p.x + u * .3, p.y + v * .3)","field(p.x + u * .9, p.y + v * .9)");
rep('world.js',"while (r < 1 && field(p.x + p.lx * r, p.y + p.ly * r) < 200) r += .03; r = Math.min(r + .04, 1);","while (r < 3 && field(p.x + p.lx * r, p.y + p.ly * r) < 200) r += .03; r = Math.min(r + .04, 3);");
rep('world.js',"const W0 = MW * RES, H0 = MH * RES;","const W0 = Math.round(MW * RES), H0 = Math.round(MH * RES);");
rep('world.js',"const G = 4, GW = MW * G, GH = MH * G;","const G = 4 / WS, GW = Math.round(MW * G), GH = Math.round(MH * G);");
rep('world.js',"p.sea = d > 1e8 ? Math.hypot(p.x - NY.x, p.y - NY.y) * 1.2 : d / G;","p.sea = d > 1e8 ? Math.hypot(p.x - NY.x, p.y - NY.y) / WS * 1.2 : d / 4;");
rep('world.js',"const nm = deg => Math.round(deg * 52);","const nm = u => Math.round(u / WS * 52);");
// ---- mate
rep('mate.js',"const NV = 5, NVW = MW * NV, NVH = MH * NV;","const NV = 5 / WS, NVW = Math.round(MW * NV), NVH = Math.round(MH * NV);");
rep('mate.js',"Math.hypot(p.x - tx, p.y - ty) > 2)","Math.hypot(p.x - tx, p.y - ty) > 4)");
rep('mate.js',"if (Math.abs(px - X) < 8 && Math.abs(py - Y) < 8) v += 12;","if (Math.abs(px - X) < 4 && Math.abs(py - Y) < 4) v += 12;");
rep('mate.js',"n = Math.ceil(d / .07); for (let i = 1","n = Math.ceil(d / .12); for (let i = 1");
rep('mate.js',"for (let q = .05; q <= L; q += .07) {","for (let q = .05; q <= L; q += L > 2 ? .13 : .07) {");
rep('mate.js',"x > MW - .5 || y > MH - .5 || field(x, y) > lim","x > MW - .5 || y > MH - .5 || field(x, y) > lim");
rep('mate.js',"/ (d.turn * K('turn')), .45, 2.2))","/ (d.turn * K('turn')), .45, 3.6))");
rep('mate.js',"nav.dist[c] : dist * 5;","nav.dist[c] : dist * NV;");
// ---- isles
rep('isles.js',"while (r < 1.2 && field(p.cx + ux * r, p.cy + uy * r) >= 40) r += .015;","while (r < 4.8 && field(p.cx + ux * r, p.cy + uy * r) >= 40) r += .02;");
// ---- view, gfx
rep('view.js',"lon = wx + LON0, lat = LAT1 - wy + (NZ","lon = wx / WS + LON0, lat = LAT1 - wy / WS + (NZ");
rep('view.js',"const r = (.36 + w.dockR) * this.cam.z,","const r = (.36 * WS + w.dockR) * this.cam.z,");
rep('gfx.js',"lon=w.x-100., lat=67.-w.y+wob,","lon=w.x/${WS}.-100., lat=67.-w.y/${WS}.+wob,");
rep('gfx.js',"F+(nz(w*64.)-.5)*115.","F+(nz(w*64.)-.5)*34.+(nz(w*21.+9.)-.5)*46.+(nz(w*6.+77.)-.5)*52.");
// ---- game: chart
rep('game.js',"const W = MW * k, H = MH * k, c = document.createElement('canvas'); c.width = W;","const W = Math.round(MW / WS * k), H = Math.round(MH / WS * k), c = document.createElement('canvas'); c.width = W;");
rep('game.js',"x = (i + .5) / k, y = (j + .5) / k; L[q]","x = (i + .5) / k * WS, y = (j + .5) / k * WS; L[q]");
rep('game.js',"k = 4, t = w.target; g.imageSmoothingEnabled = false; g.drawImage(chartBase(), me","k = 2, t = w.target; g.imageSmoothingEnabled = false; g.drawImage(chartBase(2 * WS), me");
rep('game.js',"const x = (lon - LON0) * k, y = (LAT1 - lat) * k, fs","const x = (lon - LON0) * WS * k, y = (LAT1 - lat) * WS * k, fs");
rep('game.js',"const X = (-38 - LON0) * k, Y = (LAT1 - 9) * k, R = 5.2 * k,","const X = (-38 - LON0) * WS * k, Y = (LAT1 - 9) * WS * k, R = 5.2 * WS * k,");
// distances over the map
rep('game.js',"Math.hypot(p.x - me.x, p.y - me.y) / 12))","Math.hypot(p.x - me.x, p.y - me.y) / (12 * WS)))");
rep('game.js',"for (let i = 0; i < 10; i++) w.bergs.push(","for (let i = 0; i < 26; i++) w.bergs.push(");
rep('game.js',"if (b.y > LAT1 - 38.5 ||","if (b.y > (LAT1 - 38.5) * WS ||");
rep('game.js',"const x = toXY(-56 + R() * 12, 0)[0], y = LAT1 - (42 + R() * 8);","const [x, y] = toXY(-56 + R() * 12, 42 + R() * 8);");
rep('game.js',"return { x: 55, y: 20, k: 0 }; }","return { x: 55 * WS, y: 20 * WS, k: 0 }; }");
rep('game.js',"r: 1.2 + R() * 1.4, k, flash","r: 2 + R() * 2.4, k, flash");
rep('game.js',"for (let i = 0; i < 6; i++) w.storms.push(","for (let i = 0; i < 14; i++) w.storms.push(");
rep('game.js',"s.x += .025 * dt; s.y -= .008 * dt;","s.x += .05 * dt; s.y -= .016 * dt;");
rep('game.js',"|| s.y < 5) w.storms","|| s.y < 5 * WS) w.storms");
rep('game.js',"for (let n = 0; n < 600; n++) { const a = Math.random() * 6.283, r = 1.4 + Math.random() * 2.2,","for (let n = 0; n < 2500; n++) { const a = Math.random() * 6.283, r = 3 + Math.random() * 5,");
rep('game.js',"for (let n = 0; n < 400; n++) { const a = Math.random() * 6.283, r = 5 + Math.random() * 16,","for (let n = 0; n < 3000; n++) { const a = Math.random() * 6.283, r = (5 + Math.random() * 16) * WS,");
rep('game.js',"x < 70 && y < 62 && !isLand","x < 70 * WS && y < 62 * WS && !isLand");
rep('game.js',"Math.hypot(p.cx - me.x, p.cy - me.y) - .36)","Math.hypot(p.cx - me.x, p.cy - me.y) - .36 * WS)");
rep('game.js',"const p = PORT(j.near); if (!p) { save.job = null; return; } if (!w.ships.some(s => s.mark && !s.sink) && Math.hypot(p.x - me.x, p.y - me.y) < 3.5)","const p = PORT(j.near); if (!p) { save.job = null; return; } if (!w.ships.some(s => s.mark && !s.sink) && Math.hypot(p.x - me.x, p.y - me.y) < 6)");
rep('game.js',"if (Math.hypot(p.x - me.x, p.y - me.y) > 3.5) return;","if (Math.hypot(p.x - me.x, p.y - me.y) > 6) return;");
rep('game.js',"if (!isLand(x, y) && field(x, y) < 50 && Math.hypot(x - HOME.x","if (!isLand(x, y) && field(x, y) < 50 && !(isLand((x + me.x) / 2, (y + me.y) / 2) && n < 40) && Math.hypot(x - HOME.x");
rep('game.js',"for (let n = 0; n < 12; n++) { const a = Math.random() * 6.283, r = vr","for (let n = 0; n < 60; n++) { const a = Math.random() * 6.283, r = vr");
// old saves were on the smaller map
rep('game.js',"docked: 'cove', course: 'story',","big: WS, docked: 'cove', course: 'story',");
rep('game.js',"let save = start0(); //",`function rescale(s) { const k = WS / (s.big || 1); if (k !== 1) for (const o of [s, s.hunt, s.st]) if (o && typeof o.x === 'number') { o.x *= k; o.y *= k; } s.big = WS; return s; } // a save from the smaller map: every place in it moves to where it is now
let save = start0(); //`);
rep('game.js',"save = { ...save, ...s }; hadSave = 1;","save = { ...save, ...rescale(s) }; hadSave = 1;");
rep('game.js',"save = { ...start0(), ...r }; w.ships = [];","save = { ...start0(), ...rescale(r) }; w.ships = [];");
rep('game.js',"save = { ...start0(), ...r }; save.mute = m;","save = { ...start0(), ...rescale(r) }; save.mute = m;");
// fair wind on the open sea
rep('game.js',"const want = SAILF[me.thr] * d.speed * spdK()",`const calmSea = me.thr === 2 && battleT <= 0 && !w.ring && !inStorm && !D.boarding && field(me.x, me.y, S) < 26 && field(me.x + Math.sin(me.h) * 4, me.y - Math.cos(me.h) * 4) < 8 && field(me.x + Math.sin(me.h) * 2, me.y - Math.cos(me.h) * 2) < 8 && !w.ships.some(s => !s.sink && !s.looted && !s.pal && Math.hypot(s.x - me.x, s.y - me.y) < 2.2) && !w.bergs.some(b => Math.hypot(b.x - me.x, b.y - me.y) < 5);
    me.fair = clamp((me.fair || 0) + (calmSea ? dt * .4 : -dt * 1.4), 0, 1); const fair = 1 + me.fair * 1.6; // clear water all round: she picks up a fair wind, and loses it near land or another ship
    const want = SAILF[me.thr] * d.speed * fair * spdK()`);
rep('game.js',"me.u += clamp(want - me.u, -dt * d.speed * .5, dt * d.speed * (.25","me.u += clamp(want - me.u, -dt * d.speed * (me.u > d.speed * 1.1 ? 1.7 : .5), dt * d.speed * (.25");
save();
