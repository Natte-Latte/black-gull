// your captain standing on each terrace, as the phone shows it, and one view from the wheel
(async()=>{const id=process.argv[2]||'greenhook';const g=await require('./b')({h:723,gl:true});const {E,w,shot}=g;await w(2000);
await E(`Object.assign(save,{ship:'brig',seen:4,docked:'${id}',moved:1,wanted:0,tips:{cave:1,ashore:1,wild:1,town:1,bag:1}});{const q=PORT('${id}');save.x=q.x;save.y=q.y}board();void 0`);
let i=0;for(const [a,z] of [[7,0],[18,3],[24,14],[24,28]]){await E(`{const c=D.cove;D.x=(c.xw+${a})*PPM;D.y=${-z}*PPM;D.h=c.gy(D.x/PPM,${z});D.path=null;D.stick=null}void 0`);await w(1500);await shot('w'+i++)}
await E(`{const q=PORT('${id}');save.docked='';save.x=q.x-q.lx*.8;save.y=q.y-q.ly*.8;board();takeHelm();w.ships=[]}void 0`);await w(3500);await shot('w4');await g.end()})().catch(e=>{console.log(String(e).slice(0,700));process.exit(1)})
