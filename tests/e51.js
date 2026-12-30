const F=require('./e1.js');for(const k in F)delete F[k];
rep('game.js',"function keep(now) { save.t","let settled = 0; // nothing is written until the game has started and any earlier save has been read\nfunction keep(now) { if (!settled) return; save.t");
rep('game.js',"board(); dock = me.docked ? { p: PORT(me.docked) || HOME, t: 9, on: 1 } : null; keep(); }","board(); dock = me.docked ? { p: PORT(me.docked) || HOME, t: 9, on: 1 } : null; settled = 1; keep(); }");
rep('game.js',"finally { cloudIn = 1;","finally { await booted; settled = 1; cloudIn = 1;");
rep('game.js',"if (!window.claude?.use) { await booted;","booted.then(() => { if (window.claude?.use) settled = 1; }); if (!window.claude?.use) { await booted;");
save();
