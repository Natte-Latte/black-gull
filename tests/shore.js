// the sea at the shore: from the wheel, on an island's beach, at the cove and at a town quay
(async()=>{const [,,tag='a',which='sail,isle,south,cove,town']=process.argv;const g=await require('./b')({gl:1,h:723});const {E,w,shot}=g;await w(500);
await E("Object.assign(save,{ship:'brig',seen:9,docked:'',hands:19,hp:999,tips:{}});keep=()=>{};globalThis.at=(id,ash)=>{const p=PORT(id);save.docked=ash?id:'';if(!ash){const s=ISLES.includes(p)?shoreSpot(p,p.cx+1,p.cy+.6):p;save.x=s.x;save.y=s.y;for(let r=0;isLand(save.x,save.y)&&r<50;r++)save.x+=.2}else{save.x=p.x;save.y=p.y}board();w.ships=[];w.storms=[];spawnT=navyT=1e9;GFX.watch=()=>{};GFX.on=true};void 0");
const go=async(k,js)=>{if(!which.includes(k))return;await E(js+';void 0');await w(1800);await E("$('#toasts').replaceChildren();document.querySelectorAll('body>*:not(canvas):not(#c)').forEach(e=>{if(!e.querySelector('canvas#sea,canvas')||e.tagName!=='MAIN')0});void 0");await shot(tag+'_'+k);await w(700);await shot(tag+'_'+k+'2')};
await go('sail',"at('palmkey');takeHelm()");
await go('isle',"at('palmkey',1);D.x=(D.cove.edge(6)+1.5)*PPM;D.y=-6*PPM");
await go('south',"at('whalebone',1);{let z=D.cove.z0+3;while(D.cove.far(z)-D.cove.edge(z)<8)z+=.5;D.x=(D.cove.edge(z)+D.cove.far(z))/2*PPM;D.y=-(z+2)*PPM}");
await go('cove',"at('cove',1);D.x=(D.cove.edge(-14)+2)*PPM;D.y=(D.cove.zS+4)*-PPM");
await go('town',"at('havana',1);D.x=(D.cove.edge(0)+2)*PPM;D.y=-4*PPM");
console.log(await E("GFX.on+' '+(GFX.why||'')"));await g.end()})().catch(e=>{console.log(String(e).slice(0,500));process.exit(1)})
