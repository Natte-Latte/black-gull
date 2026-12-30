// she sails on while the game is shut. node away.js
(async()=>{const g=await require('./b')({w:430,h:860,gl:1});const {E,w,p,shot}=g;await w(300);
const under=(off,to,more='')=>`(()=>{Object.assign(save,{ship:'brig',fleet:['brig'],seen:9,docked:'cove',x:HOME.x,y:HOME.y,wanted:0,hp:90,gold:300,moved:1,tips:{},put:{},mates:${off?'[OFF1]':'[]'},hunt:null,job:null,course:'${to}'});board();dock={p:HOME,t:9,on:1};w.ships=[];w.storms=[];spawnT=navyT=1e9;w.target=PORT('${to}');pilotGo('course');for(let i=0;i<60*8;i++){w.ships=[];step(1/60)}${more};settled=1;keep();return JSON.stringify(save.away)+' at '+me.x.toFixed(1)+','+me.y.toFixed(1)})()`;
await E("globalThis.OFF1=(typeof OFFICERS!=='undefined'?OFFICERS:MATES)[0].id;void 0");
// the page is shut and opened later: shift the saved time back, load again
const again=async(secs,label)=>{await E(`{const k=KEY_LS,s=JSON.parse(localStorage.getItem(k));s.t-=${secs*1000};globalThis.keep=()=>{};settled=0;localStorage.setItem(k,JSON.stringify(s))}void 0`);await p.reload();await p.waitForFunction(()=>!document.querySelector('#load'),null,{timeout:20000});await w(600);console.log(label.padEnd(26),await E("(me.docked?'docked at '+me.docked:'at sea '+me.x.toFixed(1)+','+me.y.toFixed(1)+' to go '+(w.target?Math.hypot(w.target.x-me.x,w.target.y-me.y).toFixed(1):'?'))+' | pilot '+pilot.on+' '+pilot.mode+' u '+me.u.toFixed(2)+' land '+isLand(me.x,me.y)+' | gold '+save.gold+' bank '+save.bank+' | '+(D.says.map(s=>s.s).join()||'')+' | '+$('#toasts').textContent"));await E("globalThis.OFF1=(typeof OFFICERS!=='undefined'?OFFICERS:MATES)[0].id;GFX.on=false;void 0")};
console.log(await E(under(1,'boston')));await again(25,'officer, 25 s');await shot('aw_mid');
console.log(await E("(()=>{for(let i=0;i<60*20;i++){w.ships=[];w.storms=[];step(1/60)}return 'sails on by herself: to go '+Math.hypot(PORT('boston').x-me.x,PORT('boston').y-me.y).toFixed(1)+' pilot '+pilot.on})()"));
await E(under(1,'boston'));await again(7200,'officer, 2 hours');await shot('aw_there');await w(5000);console.log('after the glide', await E("me.docked+' '+dock.on"));
await E(under(0,'boston'));await again(7200,'no officer');
await E(under(1,'havana',"save.wanted=3"));await again(7200,'wanted');
await E(under(1,'palmkey'));await again(7200,'an island');
await E(under(1,'havana',"pilotStop();me.thr=0"));await again(7200,'sails furled');
await E(under(1,'havana',"w.target=null;save.course=''"));await again(7200,'no course');
await E(under(1,'havana').replace("pilotGo('course')","castOff();save.x=me.x=HOME.x+4;save.y=me.y=HOME.y+3;pilotGo('course')").replace("wanted:0","wanted:0").replace("PORT('havana');","PORT('havana');"));
// home with gold: it is banked. All ports: does every one get reached, never on land
console.log(await E("(()=>{const bad=[];let worst=0;for(const p of [...PORTS,...ISLES]){for(const secs of [40,1e5]){save.docked='';save.wanted=0;save.x=HOME.x+4;save.y=HOME.y+3;for(let r=0;isLand(save.x,save.y)&&r<60;r++)save.x+=.5;save.course=p.id;board();w.target=p;const t=performance.now();const q=sailOn({to:p.id,sail:2,off:1},secs);worst=Math.max(worst,performance.now()-t);if(secs>1e4?me.docked!==p.id:!me.docked&&isLand(me.x,me.y))bad.push(p.id+' '+secs+' '+q+' '+me.docked);dock=null;me.docked=save.docked=''}}return 'every port and island: '+(bad.join(', ')||'all reached')+' | slowest '+(worst|0)+' ms'})()"));
await g.end()})().catch(e=>{console.log(String(e).slice(0,700));process.exit(1)})
