const F=require('./e1.js');for(const k in F)delete F[k];
rep('game.js',"let ready; const booted = new Promise(f => ready = f);\n","");
rep('game.js',"let settled = 0; //","let ready; const booted = new Promise(f => ready = f); // kept when the world and your ship are there\nlet settled = 0; //");
save();
