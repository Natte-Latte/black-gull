const F=require('./e1.js');for(const k in F)delete F[k];
rep('world.js',"let gx = 0, gy = 0; for (let a = 0; a < 16; a++)",`if (p.wild) { p.rad = 0; for (let a = 0; a < 32; a++) { let r = 2.6; while (r > .3 && field(p.cx + Math.cos(a * .19635) * r, p.cy + Math.sin(a * .19635) * r) < 128) r -= .04; p.rad = Math.max(p.rad, r); } }
    else { let near = null; for (let r = .1; r < 12 && !near; r += .1) for (let a = 0; a < 48 && !near; a++) { const u = Math.cos(a / 48 * 6.283), v = Math.sin(a / 48 * 6.283); if (field(p.x + u * r, p.y + v * r) >= 150) near = [u, v, r]; } const far = near && !p.home && near[2] - 1.1; if (far > 0) { p.x += near[0] * far; p.y += near[1] * far; } } // a town that lies too far off her own shore moves in to it
    let gx = 0, gy = 0; for (let a = 0; a < 16; a++)`);
rep('world.js',"field(p.x + u * .9, p.y + v * .9)","field(p.x + u * 1.2, p.y + v * 1.2)");
rep('view.js',"(.36 * WS + w.dockR)","(p.rad + w.dockR)");
rep('game.js',"- .36 * WS)","- p.rad)");
rep('coast.js',"fan(x, y, r * 1.35, '#355c30'); g.lineWidth = 1; fan(x - .5, y - .7, r * 1.15, '#5e8644');","fan(x, y, r * 1.45, '#2f5a2c'); g.lineWidth = 1; fan(x - .5, y - .7, r * 1.3, '#86a852');");
rep('coast.js',"[['#274c2a', '#3c6a35', '#567f40'], ['#2c4e26', '#44682f', '#66863f'], ['#23472d', '#356239', '#4d7a48']]","[['#234828', '#447838', '#74a04c'], ['#2c4e26', '#507a34', '#84a44c'], ['#1f432b', '#3a6e40', '#649454']]");
save();
