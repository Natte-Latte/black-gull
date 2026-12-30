// standing on the raised stern deck and pushing into its rail, from every ship: nobody may slip behind it
(async()=>{const g=await require('./b')({h:723});const {E,w,shot}=g;await w(3500);
for(const s of (process.argv[2]||'brig').split(',')){await E(`Object.assign(save,{ship:'${s}',seen:4,docked:'',hands:30,moved:1});{const q=PORT('palmkey');save.x=q.x+2.6;save.y=q.y-2.6}board();w.ships=[];spawnT=1e9;void 0`);
const r=await E(`(()=>{const G=D.g,out=[];let worst=-9;for(const x0 of [-1,-.6,.6,.85])for(const st of [[0,-1],[-.5,-1],[.5,-1]]){D.x=x0*(G.iw(G.qz-2)-.6)*PPM;D.y=-(G.qz-1.6)*PPM;D.h=G.qh;for(let i=0;i<140;i++){D.stick=st;stepWalker(D,D,1/60,40)}if(Math.abs(D.x)>PPM*1.1&&D.h>G.qh*.6)worst=Math.max(worst,-D.y/PPM-G.qz)}
let cw=-9,cl=-9,b=D.bl;for(let i=0;i<2400;i++){w.ships=[];step(1/60);for(const c of D.crew)if(!c.lv&&c.role!=='nest'&&c.h>G.qh*.6&&Math.abs(c.x)>PPM*1.1&&-c.y/PPM<G.qz+1)cw=Math.max(cw,-c.y/PPM-G.qz)}
D.lv=D.dn=1;D.h=b.fl;for(const x of [-1.5,1.5]){D.x=x*PPM;D.y=-(b.cabZ-1)*PPM;for(let i=0;i<140;i++){D.stick=[0,-1];stepWalker(D,D,1/60,40)}cl=Math.max(cl,-D.y/PPM-b.cabZ)}D.stick=null;D.lv=D.dn=0;
D.x=-.6*(G.iw(G.qz-2)-.6)*PPM;D.y=-(G.qz-1.6)*PPM;D.h=G.qh;for(let i=0;i<140;i++){D.stick=[0,-1];stepWalker(D,D,1/60,40)}D.stick=null;const up=!!findPath(D,D.x,D.y,0,-2*PPM);return 'you past the rail '+worst.toFixed(2)+', crew '+cw.toFixed(2)+', cabin wall '+cl.toFixed(2)+' (below 0 is right), way down '+up})()`);console.log(s,r);}
await w(700);await shot('rail');await g.end()})().catch(e=>{console.log(String(e).slice(0,500));process.exit(1)})
