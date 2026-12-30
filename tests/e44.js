const F=require('./e1.js');for(const k in F)delete F[k];
rep('deck.js',"across = w > l, R = rng(o.n * 31 + 7),","across = w > l, R = rng(o.n * 31 + 7), hump = (a, b, x, y, z, q, e) => { box(p, a, x, y, z, q, .13, e, 1); box(p, b, x, y + .13, z, q * .7, .05, e * .6, 1); },");
rep('deck.js',"p.ball(c, -s * w * .1, y + .28, 0, w * .28, .16, .85); } }","hump(c, c, -s * w * .12, y + .26, 0, w * .56, l * .46); } }");
rep('deck.js',"p.ball(c, 0, y + .28, 0, w * .3, .16, .85); } }","hump(c, c, 0, y + .26, -l * .12, w * .5, l * .56); } }");
rep('deck.js',"0, .17, .15, .9);","0, .19, .16, .95); p.ball(['#3a2620', '#6a4a30', '#8a5a3a'][R() * 3 | 0], s * w * .38, y + .4, 0, .13, .12, .8);");
rep('deck.js',"l * .32, .17, .15, .9);","l * .32, .19, .16, .95); p.ball(['#3a2620', '#6a4a30', '#8a5a3a'][R() * 3 | 0], 0, y + .42, l * .37, .14, .12, .8);");
save();
