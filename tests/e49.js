const F=require('./e1.js');for(const k in F)delete F[k];
rep('load.js',"return { at(p)","return { fail() { cap.textContent = 'She wouldn\\u2019t set sail. Close the game and open it again'; }, at(p)");
rep('game.js',"window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});","window.claude.hot.ready(d => void start(d)) : start(window.claude?.hot?.data ?? {});\nfunction start(d) { boot(d).catch(e => { console.error(e); LOAD.fail(); }); }");
save();
