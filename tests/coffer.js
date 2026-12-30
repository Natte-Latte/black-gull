(async()=>{const g=await require('./b')({h:723});const {E,w,shot,p}=g;await w(500);
await E("Object.assign(save,{ship:'sloop',fleet:['sloop'],seen:9,docked:'',hp:999,gold:0,inv:[{k:'wood',n:10},{k:'iron',n:10},{k:'wood',n:10},{k:'wood',n:10}],put:{sloop:[{id:'bench',x:-1.5,z:0,f:-1,lv:1}]},moved:1,tips:{}});{const q=PORT('cove');save.x=q.x+14;save.y=q.y+6;for(let r=0;isLand(save.x,save.y)&&r<50;r++)save.x+=1}board();w.ships=[];w.storms=[];spawnT=navyT=1e9;walkMode(true);useBuilt({b:placed()[0]});void 0");
await w(300);console.log('cap',await E('holdCap()'));const mk=()=>E(`(()=>{const c=[...document.querySelectorAll('#coveBody .part')].find(q=>/Gold chest/.test(q.textContent));c.scrollIntoView();c.querySelector('button').click();return c.textContent})()`);
console.log(await mk());await w(250);await shot('c_bench');await mk();await w(100);await mk();console.log('made',await E("have('coffer')+' wood '+have('wood')+' iron '+have('iron')"));
await E("closeDrawer();D.x=0;D.y=0;startBuild('coffer');void 0");for(let i=0;i<3;i++){await w(400);if(await E('!!D.build')){if(!i)await shot('c_place');await p.tap('#bYes')}else console.log('no build',i,await E("$('#toasts').textContent"))}await w(400);
console.log('placed',await E("builds('coffer')+' cap '+holdCap()"));for(const n of [0,650,760,960]){console.log('take',n,await E(`save.gold=0;takeGold(${n})+' in chests '+placed().filter(o=>o.id==='coffer').map(cofferGold)`))}
await w(400);await E("$('#toasts').replaceChildren();void 0");await shot('c_deck');
await E("useBuilt({b:placed().find(o=>o.id==='coffer')});void 0");await w(250);await shot('c_open');
console.log('pick up when full',await E(`(()=>{const b=[...document.querySelectorAll('#coveBody button')].find(q=>/PICK IT UP/.test(q.textContent));b.click();const a=builds('coffer');save.gold=100;b.click();return a+' then '+builds('coffer')+' bag '+have('coffer')})()`));
await E("closeDrawer();goldChest();void 0");await w(200);console.log(await E("$('#coveBody').textContent"));await E("closeDrawer();save.gold=0;void 0");
for(const s of ['brig','manowar'])console.log(s,await E(`save.fleet.push('${s}');save.docked=me.docked='cove';helmShip(SHIP('${s}'));builds('coffer')+' cap '+holdCap()+' base '+holdBase()`));
console.log('eleventh',await E("(()=>{for(let i=0;i<30&&builds('coffer')<10;i++)settle({id:'coffer',x:2,z:0,lv:1});return builds('coffer')+' cap '+holdCap()})()"));
await E("save.gold=holdBase()+cofferCap()*5.4;save.docked=me.docked='';setAshore(false);D.lv=D.dn=1;D.h=D.bl.fl;{const q=D.bItems.find(o=>o.b?.id==='coffer');D.x=0;D.y=-q.z*PPM}void 0");await w(1200);await E("$('#toasts').replaceChildren();void 0");await shot('c_low');
// what an old and a new save keep
await E('keep(1);void 0');await w(200);await p.reload();await w(4500);console.log('after reload',await E("save.ship+' '+builds('coffer')+' gold '+save.gold"));
await g.end()})().catch(e=>{console.log(String(e).slice(0,600));process.exit(1)})
