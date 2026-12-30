const F=require('./e1.js');for(const k in F)delete F[k];
rep('coast.js',"  function lay(p, z) {","  function* layer(p, z) { // done in small slices as you come near, so the picture never stops");
rep('coast.js',"for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = X + (i","for (let j = 0; j < N; j++) { if (j % 12 === 0) yield; for (let i = 0; i < N; i++) { const x = X + (i");
rep('coast.js',"d[o + 3] = a * 255; }\n","d[o + 3] = a * 255; } }\n    yield;\n");
rep('coast.js',"rows.forEach((u, r) => { for (let s = -wide;","for (const [r, u] of rows.entries()) { yield; for (let s = -wide;");
rep('coast.js',"store ? 'store' : '')); } });","store ? 'store' : '')); } }");
rep('coast.js',"i < (big ? 150 : 110); i++) { const a","i < (big ? 150 : 110); i++) { if (i % 20 === 0) yield; const a");
rep('coast.js',"} else { const L = new Pix(","} else { yield; const L = new Pix(");
rep('coast.js',"for (const [k, n] of [['tree', 5], ['palm', 5], ['bush', 4], ['rock', 3], ['ore', 2]]) for (let i = 0; i < (G[k] || 0) * n; i++) for","for (const [k, n] of [['tree', 5], ['palm', 5], ['bush', 4], ['rock', 3], ['ore', 2]]) for (let i = 0; i < (G[k] || 0) * n; i++) { if (i % 12 === 0) yield; for");
rep('coast.js',": tree(R, z * (k === 'tree' ? 1.25 : 1), k) }); break; } }",": tree(R, z * (k === 'tree' ? 1.25 : 1), k) }); break; } } }");
rep('coast.js',"  // the flat ground turns with",`  const lay = (p, z) => { const q = layer(p, z); let r; while (!(r = q.next()).done); return r.value; }; let job = null;
  function warm(v, me) { // the nearest place not yet drawn, a few thousandths of a second at a time
    const z = me.d.zoom; if (job && (job.spr !== v.spr || job.z !== z || v.spr[job.key])) job = null; if (!job) { let b = null, bd = 16; for (const p of [...PORTS, ...ISLES]) { if (v.spr['coast' + p.id]) continue; const d = Math.hypot(p.x - me.x, p.y - me.y); if (d < bd) { bd = d; b = p; } } if (!b) return; job = { key: 'coast' + b.id, spr: v.spr, z, q: layer(b, z) }; }
    const t = performance.now(); while (performance.now() - t < 3) { const r = job.q.next(); if (r.done) { v.spr[job.key] = r.value; job = null; return; } } }
  // the flat ground turns with`);
rep('coast.js',"(v.spr[key] = lay(p, z)), g","(v.spr[key] = finish(p, z, key)), g");
rep('coast.js',"  const lay = (p, z)","  const finish = (p, z, key) => { if (job && job.key === key && job.z === z) { let r; while (!(r = job.q.next()).done); job = null; return r.value; } return lay(p, z); };\n  const lay = (p, z)");
rep('coast.js',"return { draw, lay };","return { draw, lay, warm };");
rep('view.js',"    // towns and your cove\n","    // towns and your cove\n    if (!moored && w.me) COAST.warm(this, w.me);\n");
save();
