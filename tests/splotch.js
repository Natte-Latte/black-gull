// the same quay with the clouds as thick as they get: on foot there must be no shadows drifting over the ground
(async()=>{const g=await require('./b')({h:723,gl:true});const {E,w,shot}=g;await w(1500);
await E(`Object.assign(save,{ship:'brig',seen:4,docked:'havana',moved:1,wanted:0});{const q=PORT('havana');save.x=q.x;save.y=q.y}board();D.x=(D.cove.xw+4)*PPM;D.y=60;void 0`);await w(3500);console.log(await E("GFX.on+' '+GFX.over"));await shot('sp0');
await E("save.docked='';board();w.ships=[];takeHelm();void 0");await w(3500);console.log(await E("GFX.on+' '+GFX.over"));await shot('sp1');await g.end()})().catch(e=>{console.log(String(e).slice(0,500));process.exit(1)})
