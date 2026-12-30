const F=require('./e1.js');for(const k in F)delete F[k];
rep('game.js',"const q = await fetch('loot.json'); if (!q.ok) return; const r = await q.json();","let q; for (let n = 0; n < 4 && !q?.ok; n++) { if (n) await new Promise(f => setTimeout(f, 700 * n)); q = await fetch('loot.json').catch(() => null); } /* leaving the page cuts the first try short, and that must not count as a new game */ if (!q?.ok) return; const r = await q.json();");
save();
