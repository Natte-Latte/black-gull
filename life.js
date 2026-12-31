/* Life aboard: who does what among the crew, officers you hire in taverns, tuning a ship, what you build below decks,
   crafting and smelting, food and water, and the sea coming in through holes in the hull. */
const TRAITS = {
  sloop: { name: 'Nimble', good: 'Turns 12% faster, and shot rarely holes her.', k: { turn: .12, tight: .3 } },
  schooner: { name: 'Runner', good: 'Sails 8% faster than her size.', k: { speed: .08 } },
  brig: { name: 'Raider', good: 'Boarders hit 25% harder and find 8% more gold.', k: { board: .25, plunder: .08 } },
  barque: { name: 'Merchantman', good: 'Holds 25% more gold, and her barrels take 4 more stacks.', k: { hold: .25 }, barrel: 4 },
  frigate: { name: 'Gun deck', good: 'Guns load 12% faster.', k: { load: .12 } },
  galleon: { name: 'Fortress', good: 'Thick oak: half the holes from the same hits.', k: { tight: 1 } },
  manowar: { name: 'Flagship', good: 'Room for two more officers.', k: {}, officers: 2 }
};
// what a number means, for every list and sheet. up: a higher figure is always better
const STATS = { speed: 'Speed', turn: 'Turning', hull: 'Hull', load: 'Loading', dmg: 'Gun damage', reach: 'Gun reach', board: 'Boarding', patch: 'Patching', bail: 'Bailing', plunder: 'Plunder', hold: 'Gold hold', tight: 'Hole resistance', find: 'Gathering' };
const JOBS = [
  { id: 'gunner', name: 'Gunners', w: .32, k: { load: .6 }, color: '#d86a3a' }, { id: 'rigger', name: 'Riggers', w: .2, k: { speed: .22, turn: .3 }, color: '#7fd8f4' },
  { id: 'carp', name: 'Carpenters', w: .18, k: { patch: 2, bail: 2, tight: .2 }, color: '#c8963a' }, { id: 'fighter', name: 'Fighters', w: .18, k: { board: .9 }, color: '#d92a1c' },
  { id: 'scout', name: 'Foragers', w: .12, k: { plunder: .5, find: 1.5 }, color: '#3fae5a' }
];
const TUNE = [
  { id: 'sails', name: 'Canvas', k: { speed: .04 } }, { id: 'keel', name: 'Keel', k: { turn: .07 } }, { id: 'oak', name: 'Oak', k: { hull: .07 } }, { id: 'crews', name: 'Gun crews', k: { load: .06 } },
  { id: 'powder', name: 'Powder', k: { dmg: .05 } }, { id: 'barrel', name: 'Gun barrels', k: { reach: .05 } }, { id: 'hold', name: 'Hold', k: { hold: .14 } }, { id: 'berths', name: 'Berths', k: { berths: .1 } }
];
const look = (shirt, pants, hat, band, skin, o = {}) => ({ shirt, pants, hat, band, skin, ...o });
const OFFICERS = [
  { id: 'nell', name: 'Iron Nell', job: 'Master gunner', port: 'tortuga', cost: 350, good: 'Guns load 14% faster.', k: { load: .14 }, look: look('#d86a3a', '#2a2234', null, '#1a1422', '#c08860') },
  { id: 'finch', name: 'Finch', job: 'Topman', port: 'nassau', cost: 250, good: '7% faster under sail.', k: { speed: .07 }, look: look('#7fd8f4', '#f4f4f4', null, '#d92a1c', '#8a5a3a') },
  { id: 'ox', name: 'The Ox', job: 'Boarder', port: 'portroyal', cost: 400, good: 'Boarders hit 35% harder.', bad: 'Eats for three: food runs down faster.', k: { board: .35, eat: .25 }, look: look('#8a3a4a', '#3a3a4a', null, '#ffc23a', '#6a4430', { beard: '#3a2620' }) },
  { id: 'wren', name: 'Wren Ashby', job: 'Carpenter', port: 'havana', cost: 450, good: 'Holes are patched 50% faster.', k: { patch: .5 }, look: look('#c8963a', '#5a3a28', '#5a3a26', '#f4f4f4', '#f0c8a0') },
  { id: 'pike', name: 'Salty Pike', job: 'Pump master', port: 'santodomingo', cost: 300, good: 'Water is bailed out 60% faster.', k: { bail: .6 }, look: look('#2a6a6a', '#c8b088', null, '#3f8fe0', '#e8b088', { beard: '#a8a0a0' }) },
  { id: 'dove', name: 'Dove', job: 'Purser', port: 'sanjuan', cost: 600, good: '15% more gold from every ship.', k: { plunder: .15 }, look: look('#6a4a8a', '#e8dcc0', '#2a2a3a', '#ffc23a', '#8a5a3a') },
  { id: 'hawk', name: 'Hawkeye Jun', job: 'Gun layer', port: 'bridgetown', cost: 700, good: 'Guns reach 12% further.', bad: 'Takes their time: loading is 4% slower.', k: { reach: .12, load: -.04 }, look: look('#3a4a7a', '#4a3024', null, '#f4f4f4', '#e8b088', { patch: 1 }) },
  { id: 'brine', name: 'Mother Brine', job: 'Cook', port: 'cartagena', cost: 350, good: 'Food and water last twice as long.', k: { eat: -.5 }, look: look('#e8dcc0', '#8a3a4a', '#f4f4f4', '#d92a1c', '#c08860') },
  { id: 'ash', name: 'Red Ash', job: 'Powder mixer', port: 'portobelo', cost: 900, good: 'Guns hit 12% harder.', bad: 'Careless with powder: the hull is 5% weaker.', k: { dmg: .12, hull: -.05 }, look: look('#d92a1c', '#1a1422', null, '#ffb02a', '#f0c8a0') },
  { id: 'doc', name: 'Doc Marsh', job: 'Surgeon', port: 'veracruz', cost: 600, good: 'You never lose sailors in a boarding fight.', k: { doc: 1 }, look: look('#f4f4f4', '#4a4a5a', '#1a1422', '#3fae5a', '#e8b088') },
  { id: 'moss', name: 'Moss', job: 'Fisher', port: 'charlestown', cost: 250, good: 'Catches a fish every half minute at sea.', k: { fish: 1 }, look: look('#7aa84a', '#2a2234', '#5a3a26', '#c8963a', '#6a4430') },
  { id: 'tolly', name: 'Tolly Vane', job: 'Helmsman', port: 'boston', cost: 500, good: '14% quicker to turn.', k: { turn: .14 }, look: look('#3f8fe0', '#2a3a5a', '#2a2a3a', '#f4f4f4', '#c08860') },
  { id: 'slate', name: 'Slate', job: 'Shipwright', port: 'bermuda', cost: 1200, good: 'The hull is 12% tougher.', bad: 'Loads her heavy: 3% slower.', k: { hull: .12, speed: -.03 }, look: look('#4a4a5a', '#8a6a48', null, '#c8963a', '#8a5a3a', { beard: '#3a2620' }) },
  { id: 'magpie', name: 'Magpie', job: 'Forager', port: 'nassau', cost: 300, good: 'Gathers twice as much from every tree and rock.', k: { find: 1 }, look: look('#1a1422', '#f4f4f4', null, '#7fd8f4', '#f0c8a0') },
  { id: 'ember', name: 'Ember', job: 'Smith', port: 'cadiz', cost: 900, good: 'The furnace runs hotter and twice as fast, and often gives a bonus bar.', k: { smith: 1 }, look: look('#a85a2a', '#3a2a22', null, '#4a4a5a', '#6a4430') },
  { id: 'grin', name: 'Grinning Tam', job: 'Bosun', port: 'cove', cost: 200, good: 'Loading, speed and patching all 4% better.', k: { load: .04, speed: .04, patch: .04 }, look: look('#5a8ac8', '#5a4a3a', '#3a2a22', '#d92a1c', '#e8b088', { beard: '#a85a2a' }) }
], OFFICER = id => OFFICERS.find(o => o.id === id);
// supplies: name, colour, price and what it is for. The last two are made at the work bench
const MATS = {
  wood: ['Wood', '#a8703c', 4, 'From trees and driftwood. Builds almost everything, and patches holes.'], stone: ['Stone', '#9a9086', 3, 'From rocks. For furnaces and stoves.'], ore: ['Ore', '#e08a3a', 9, 'From red rocks. Smelt it into iron in a furnace.'], iron: ['Iron', '#b8c0d0', 24, 'Smelted from ore. For the best gear.'],
  copper: ['Copper', '#f0904a', 14, 'Mined in island caves. Makes your first good tools.'], moon: ['Moonstone', '#8fd0ff', 60, 'Glows deep in a few caves. For moonsteel tools.'],
  cloth: ['Cloth', '#efe2c0', 7, 'Spun from flax. For sails, hammocks and bandages.'], fish: ['Fish', '#7fb8d8', 3, 'Cook it on a stove to feed the crew.'], fruit: ['Fruit', '#ff8a2a', 3, 'Eat it for food and a little water.'], shot: ['Heavy shot', '#4a4a58', 0, 'Each broadside of round shot uses one and hits 20% harder.'], kit: ['Patch kit', '#c8963a', 0, 'Closes every hole at once and mends the hull.'] }, RAW = ['wood', 'stone', 'ore', 'iron', 'cloth', 'fish', 'fruit'];
// what you can make and place aboard. r: how much floor it needs, hand: no work bench needed, many: you can have more than one
const BUILDS = [
  { id: 'barrel', name: 'Barrel', r: .5, hand: 1, cost: { wood: 6 }, many: 1, use: 'OPEN THE BARREL', good: 'Stores 8 stacks of anything. Place as many as fit.' },
  { id: 'coffer', name: 'Gold chest', r: .6, cost: { wood: 8, iron: 2 }, max: 10, use: 'OPEN THE GOLD CHEST', get good() { return `Holds ${num(cofferCap())} more gold on this ship. A bigger ship\u2019s chests hold more. Place up to 10, on deck or below.`; } },
  { id: 'bench', name: 'Work bench', r: .65, hand: 1, cost: { wood: 10 }, use: 'USE THE WORK BENCH', good: 'Makes furniture, heavy shot, patch kits and lasting gear.' },
  { id: 'furnace', at: 'low', name: 'Furnace', r: .65, cost: { stone: 12, wood: 4 }, use: 'USE THE FURNACE', good: 'Melts ore into iron, bronze and steel, bakes charcoal, and can be built up into a forge.' },
  { id: 'stove', at: 'low', name: 'Galley stove', r: .6, cost: { stone: 8, iron: 2 }, use: 'USE THE STOVE', good: 'Cooks fish into meals that fill the crew.' },
  { id: 'bunk', at: 'low', name: 'Hammocks', r: .65, cost: { wood: 5, cloth: 4 }, max: 5, good: 'Berths for 3 more sailors. Up to 5 aboard each ship.' },
  { id: 'butt', at: 'deck', name: 'Rain barrel', r: .55, cost: { wood: 8, iron: 2 }, good: 'Collects drinking water, and fills fast in a storm.' },
  { id: 'line', name: 'Fishing lines', r: .55, rail: 1, max: 4, cost: { wood: 4, cloth: 5 }, good: 'Clips onto the rail and hangs over the side. Catches a fish now and then while you sail. Place up to 4: each one brings in its own.' },
  { id: 'pump', at: 'low', name: 'Bilge pump', r: .55, cost: { wood: 6, iron: 8 }, good: 'Pumps water out by itself, all the time.' },
  { id: 'med', at: 'low', name: 'Medicine chest', r: .5, cost: { wood: 4, cloth: 8 }, good: 'You and your boarders have 25% more health.' },
  { id: 'rack', at: 'low', name: 'Weapon rack', r: .6, cost: { wood: 4, iron: 6 }, good: 'Boarders hit 20% harder.', k: { board: .2 } },
  { id: 'locker', at: 'low', name: 'Powder locker', r: .55, cost: { wood: 6, iron: 6 }, good: 'Guns load 7% faster.', bad: 'The hull is 4% weaker.', k: { load: .07, hull: -.04 } }
], BUILD = id => BUILDS.find(b => b.id === id);
for (const b of BUILDS) if (b.at) b.good += b.at === 'deck' ? ' Stands on deck, out in the rain.' : ' Goes below deck.';
const RECIPES = [
  { id: 'shot', name: 'Heavy shot, 6', cost: { iron: 1 }, n: 6, good: 'Each broadside of round shot uses one and hits 20% harder.' },
  { id: 'kit', name: 'Patch kit', cost: { wood: 3, cloth: 1 }, n: 1, good: 'Closes every hole at once and mends 12% of the hull.' },
  { id: 'satchel', name: 'Bigger bag', cost: { cloth: 10 }, tool: 1, k: {}, good: '6 more pockets in your bag.' },
  { id: 'buckets', name: 'Iron-bound buckets', cost: { wood: 4, iron: 2 }, tool: 1, k: { bail: .35 }, good: 'Bailing is 35% faster.' },
  { id: 'ballast', name: 'Stone ballast', cost: { stone: 24 }, tool: 1, k: { turn: .04, hull: .03 }, good: 'Turns 4% faster, and the hull is 3% tougher.' },
  { id: 'sailcloth', name: 'Double-stitched sails', cost: { cloth: 14 }, tool: 1, k: { speed: .04 }, good: '4% faster.' },
  { id: 'rudder', name: 'Iron rudder bands', cost: { iron: 8, wood: 2 }, tool: 1, k: { turn: .06 }, good: 'Turns 6% faster.' },
  { id: 'axes', name: 'Boarding axes', cost: { iron: 8, wood: 4 }, tool: 1, k: { board: .15 }, good: 'Boarders hit 15% harder.' },
  { id: 'glass', name: 'Gun sights', cost: { iron: 6, cloth: 2 }, tool: 1, k: { reach: .06 }, good: 'Guns reach 6% further.' },
  { id: 'plates', name: 'Iron plating', cost: { iron: 16, wood: 8 }, tool: 1, k: { hull: .08, tight: .15 }, good: 'The hull is 8% tougher and harder to hole.' }
];

/* ---------- adding it all up ---------- */
let MODS = {}; const K = s => Math.max(.3, 1 + (MODS[s] || 0));
const tuneOf = (id = me.d.id) => { const t = save.tune || (save.tune = {}); return t[id] || (t[id] = {}); }, tuneMax = () => 3 + tierOf(me.d), tuneUsed = () => TUNE.reduce((a, q) => a + (tuneOf()[q.id] || 0), 0);
const mateMax = () => 2 + tierOf(me.d) + (TRAITS[me.d.id].officers || 0), mates = () => (save.mates || (save.mates = [])).map(OFFICER).filter(Boolean), onDuty = () => mates().slice(0, mateMax()), mateHas = k => onDuty().some(m => m.k[k]);
const berthCap = () => Math.round((me.d.len * me.d.beam / 14 + 2) * (1 + (tuneOf().berths || 0) * .1)) + builds('bunk') * 3; // the bigger the deck, the more sailors she takes
// every sailor has a job. New hands go where they are fewest, and leavers come from the biggest group
function jobs_() {
  const j = save.jobs || (save.jobs = {}), n = crewN(), sum = () => JOBS.reduce((a, q) => a + (j[q.id] || 0), 0); for (const q of JOBS) j[q.id] = Math.max(0, Math.round(j[q.id] || 0));
  for (let s = sum(); s < n; s++) { const q = JOBS.reduce((a, b) => (j[b.id] + 1) / b.w < (j[a.id] + 1) / a.w ? b : a); j[q.id]++; } for (let s = sum(); s > n; s--) { const q = JOBS.reduce((a, b) => j[b.id] / b.w > j[a.id] / a.w ? b : a); j[q.id]--; } return j;
}
const share = id => (save.jobs?.[id] || 0) / Math.max(1, Math.round(me.d.len * me.d.beam / 14 + 2));
function tally() {
  const k = {}, add = (o, m = 1) => { for (const s in o || {}) k[s] = (k[s] || 0) + o[s] * m; }; add(TRAITS[me.d.id].k); jobs_(); for (const j of JOBS) add(j.k, share(j.id)); for (const t of TUNE) add(t.k, tuneOf()[t.id] || 0);
  for (const m of onDuty()) add(m.k); for (const b of placed()) add(BUILD(b.id)?.k); for (const r of RECIPES) if (r.tool && save.tools?.[r.id]) add(r.k); if (hungry()) add({ speed: -.1, load: -.15, bail: -.2, patch: -.2 }); MODS = k; if (me.hp > maxHp()) me.hp = save.hp = maxHp();
}
const hungry = () => (save.fed ?? 100) <= 0 || (save.wet ?? 100) <= 0;

/* ---------- a day at sea: supplies, food and water, the furnace, floating finds ---------- */
let lifeT = 0;
function lifeTick(dt) {
  if ((lifeT -= dt) <= 0) { lifeT = 1; tally(); }
  const at = !me.docked && !D.boarding, eat = Math.max(.3, 1 + (MODS.eat || 0)); save.fed ??= 100; save.wet ??= 100;
  if (me.docked) { if (save.fed < 100 || save.wet < 100) { save.fed = Math.min(100, save.fed + dt * 25); save.wet = Math.min(100, save.wet + dt * 25); } }
  else if (at) { const was = hungry(); save.fed = Math.max(0, save.fed - dt * eat * .1); save.wet = Math.max(0, save.wet - dt * eat * .12); if (builds('butt')) save.wet = Math.min(100, save.wet + dt * (w.storms.some(s => Math.hypot(s.x - me.x, s.y - me.y) < s.r) ? 3 : .16));
    if (Math.min(save.fed, save.wet) < 25) once('hungry', save.fed < save.wet ? 'FOOD IS RUNNING LOW. COOK FISH, OR DOCK ANYWHERE' : 'WATER IS RUNNING LOW. DOCK ANYWHERE TO FILL UP', 'warn', 4, 120); if (!was && hungry()) toast('THE CREW IS HUNGRY AND THIRSTY. THEY WORK SLOWER', 'warn', 4);
    if (builds('line') && me.u > .05 && (me.lineT = (me.lineT ?? 40) - dt) <= 0) { me.lineT = 45 / builds('line'); me.lineN = (me.lineN || 0) + 1; me.lineAt = T; gain('fish', 1, me.x, me.y); } if (mateHas('fish') && (me.mossT = (me.mossT ?? 30) - dt) <= 0) { me.mossT = 30; gain('fish', 1, me.x, me.y); } }
  fireTick(dt);
  floodTick(dt);
}

/* ---------- holes in the hull ---------- */
function crack(v) { if (me.docked) return; me.holes = me.holes || []; me.crack = (me.crack || 0) + v; const per = maxHp() * .1 * K('tight'); while (me.crack > per) { me.crack -= per; if (me.holes.length < 6) addHole(); } }
function addHole() {
  const slots = holeSpots(), free = slots.filter(s => !me.holes.some(h => h.x === s.x && h.z === s.z)); if (!free.length) return; me.holes.push({ ...pick(free), fix: 0 }); sfx('crack'); once('hole', 'WE\u2019RE HOLED! WATER IS COMING IN', 'warn', 3, 20); tip('flood', 'YOUR CREW BAILS AND PATCHES. TAP THE BLUE BOX TO SEND ALL HANDS', 6);
}
function holeSpots() { const dd = D; if (!dd?.bl) return []; if (dd.holeAt) return dd.holeAt; const b = dd.bl, out = []; for (let z = b.cabZ + 1.2; z < b.L / 2 - 3; z += 1.7) for (const s of [-1, 1]) { const x = s * (b.iw(z) - .2); if (Math.abs(x) > 1.4) out.push({ x, z, side: s }); } return dd.holeAt = out; }
const effort = () => .3 + 2.4 * share('carp') + .5 * share('scout') + .3 * Math.min(1, crewN() / berthCap());
function floodTick(dt) {
  me.holes = me.holes || []; me.flood = me.flood || 0; if (me.docked) { me.holes.length = 0; me.flood = 0; me.crack = 0; me.all = 0; return; } if (D.boarding && !me.holes.length && !me.flood) return;
  if (!me.holes.length && me.flood <= 0) { me.all = 0; return; }
  const W = effort() * (me.all ? 2.3 : 1); if (me.holes.length) { const h = me.holes[0], wood = have('wood') > 0; h.fix += dt * W * K("patch") / 16 * (wood ? 1 : .5); if (h.fix >= 1) patched(h); }
  me.flood = clamp(me.flood + dt * (me.holes.length * .0075 - .0055 * W * K('bail') - (builds('pump') ? .006 : 0)), 0, 1);
  if (me.flood > .6) once('sinking', 'WE\u2019RE GOING DOWN! ALL HANDS BAIL!', 'warn', 3, 15);
  if (me.flood >= 1) { me.hp -= maxHp() * .02 * dt; save.hp = me.hp; me.calmT = 0; if (me.hp <= 0) { me.holes = []; me.flood = 0; hurtMe(1); } } // the mermaid, or the end
  if (!me.holes.length && me.flood <= 0 && me.all) { me.all = 0; toast('SHE\u2019S DRY! BACK TO THE GUNS', 'good', 2.4); }
}
function patched(h) { me.holes = me.holes.filter(q => q !== h); take('wood', 1); sfx('thud'); if (!me.holes.length) toast('THE LAST HOLE IS PATCHED', 'good', 2); }
function useKit() { if (!have('kit') || me.docked) return; take('kit', 1); me.holes = []; me.hp = Math.min(maxHp(), me.hp + maxHp() * .12); save.hp = me.hp; sfx('thud'); toast('EVERY HOLE IS CLOSED', 'good', 2); keep(); }
function allHands() { if (!me.holes?.length && !(me.flood > 0)) return; me.all = me.all ? 0 : 1; sfx('bell'); toast(me.all ? 'ALL HANDS TO THE BUCKETS! THE GUNS LOAD SLOWER' : 'BACK TO THE GUNS!', me.all ? 'warn' : '', 2.4); }
const wetK = () => 1 - .22 * (me.flood || 0), loadK = () => K('load') * (me.all ? .6 : 1);
// what your feet and hands can do about it yourself
function lifeAct() {
  if (me.docked || D.boarding) return null; const x = D.x / PPM, z = -D.y / PPM;
  if (D.lv) { const h = (me.holes || []).find(q => Math.hypot(q.x - x, q.z - z) < 2); if (h) return ['HAMMER A PATCH', () => { h.fix += .22; sfx('thud'); if (h.fix >= 1) patched(h); }]; if (me.flood > .02 && !D.bucket) return ['FILL A BUCKET', () => { D.bucket = 1; sfx('splash'); }]; if (D.bucket) return null; }
  else if (D.bucket && Math.abs(x) > D.g.iw(z) - 1.3) return ['DUMP IT OVERBOARD', () => { D.bucket = 0; me.flood = Math.max(0, me.flood - .09); sfx('splash'); D.spl = { x: Math.sign(x), y: D.y, t: 0 }; }]; return null;
}
// the sailors you see leave their work, run below with buckets and hammers, and come back up to the rail
function hands(dt) {
  if (D.boarding || !D.bl) return; const wet = !me.docked && (me.holes?.length || me.flood > .01), pool = D.crew.filter(c => !c.lv && (c.role === 'hand' || me.all && c.role === 'gun')), want = wet ? Math.min(pool.length, me.all ? 10 : 5) : 0, on = D.crew.filter(c => c.task), o = D.g.hole, my = -(o.z0 + o.z1) / 2 * PPM;
  if (on.length < want) { const c = pool.find(q => !q.task); if (c) { c.task = { k: 'bail', s: 'down' }; c.path = findPath(D, c.x, c.y, 0, my); c.kneel = 0; } }
  for (const c of D.crew) { const q = c.task; if (!q) continue; if (c.lv === undefined) c.lv = 0;
    if (!c.path && !(q.t > 0)) {
      if (q.s === 'down') { const home = !wet; if (home && !c.lv) { back(c); continue; } c.lv = 1; const taken = D.crew.some(e => e !== c && e.task?.hole === me.holes[0]), h = !taken && me.holes[0]; q.hole = h || null; const gx = h ? h.x - h.side * .9 : (Math.random() - .5) * 2.4, gz = h ? h.z : o.z0 - 1.2 - Math.random() * 3; c.path = findPath(D, c.x, c.y, gx * PPM, -gz * PPM, D.low) || []; q.s = h ? 'fix' : 'fill'; }
      else if (q.s === 'fix') { if (me.holes.includes(q.hole)) { q.t = .7; q.work = 1; c.dir = q.hole.side > 0 ? 3 : 2; } else { q.work = 0; q.hole = null; q.s = 'fill'; q.t = .3; } }
      else if (q.s === 'fill') { q.full = 1; q.s = 'up'; c.path = findPath(D, c.x, c.y, 0, my, D.low) || []; }
      else if (q.s === 'up') { c.lv = 0; const s = Math.random() < .5 ? -1 : 1, z = o.z0 + (Math.random() - .5) * 6; c.path = findPath(D, c.x, c.y, s * (D.g.iw(z) - .5) * PPM, -z * PPM) || []; q.s = 'dump'; q.side = s; }
      else if (q.s === 'dump') { if (q.full) { D.spl = { x: q.side, y: c.y, t: 0 }; if (Math.hypot(c.x - D.x, c.y - D.y) < 60) sfx('splash'); } q.full = 0; if (wet) { q.s = 'down'; c.path = findPath(D, c.x, c.y, 0, my) || []; } else back(c); }
    }
    if (q.t > 0) q.t -= dt; stepWalker(D, c, dt, 3.4 * PPM); c.arrived = 0; }
  if (D.spl) { D.spl.t += dt; if (D.spl.t > .5) D.spl = null; }
}
function back(c) { c.task = null; c.lv = 0; c.path = null; c.wait = 1; if (c.role === 'gun' && c.x0g != null) c.path = findPath(D, c.x, c.y, c.x0g, c.y0g); }

/* ---------- what you build aboard ---------- */
const matRow = () => { const r = el('div', 'mats'); for (const k of Object.keys(MATS)) if (RAW.includes(k) || have(k)) { const q = el('span'); const d = el('i'); d.style.background = MATS[k][1]; q.append(d, el('b', '', String(have(k))), MATS[k][0]); const c = casks().reduce((a, i) => a + countIn(i, k), 0); if (c) q.append(el('small', '', `${c} in barrels`)); r.append(q); } return r; };
const card = (title, lines, b, on, pic) => { const a = el('div', 'part np' + (on ? ' on' : '')), t = el('div'); t.append(el('b', '', title)); for (const [s, c] of lines) if (s) t.append(el('p', c || '', s)); if (pic) { a.classList.remove('np'); a.append(pic); } a.append(t); if (b) a.append(b); return a; }, keepScroll = f => { const y = $('#coveBody').scrollTop; f(); $('#coveBody').scrollTop = y; };
function pause(title, kids) { drawer(title, kids); reading = true; }
function bench(o) {
  const again = () => bench(o); pause('WORK BENCH', [matRow(), el('h3', 'sub', 'YOUR TOOLS'), ...toolCards(again), el('h3', 'sub', 'FOR THE SHIP'), ...BUILDS.map(b => craftCard(b.name, b, b.id, 1, again)), el('h3', 'sub', 'SUPPLIES AND GEAR'), ...RECIPES.map(r => craftCard(r.name, r, r.id, r.n || 0, again)), moveRow(o)]);
}
function stove(o) {
  const c = { fish: 3, wood: 1 }, b = btn('Cook a meal: 3 fish, 1 wood', () => { if (!canPay(c)) return; pay(c); save.fed = Math.min(100, (save.fed ?? 100) + 35); sfx('buy'); tally(); keep(); stove(o); }, 'brass'); b.disabled = !canPay(c) || save.fed >= 99;
  if (o.k === 'galley') { const s = { fish: 3, fruit: 2, wood: 1 }, st = btn('Fish stew for all hands: 3 fish, 2 fruit, 1 wood', () => { if (!canPay(s)) return; pay(s); save.fed = Math.min(100, (save.fed ?? 100) + 60); sfx('buy'); sfx('bell'); tally(); keep(); stove(o); }, 'brass'); st.disabled = !canPay(s) || save.fed >= 99; // the ship's own galley: built into her, so it never moves, and it can make a proper stew
    pause('SHIP\u2019S GALLEY', [matRow(), el('p', 'big', `Food ${Math.round(save.fed ?? 100)}%`), el('p', '', 'A meal fills the crew by 35%. A stew fills them by 60%.'), b, st]); return; }
  pause('GALLEY STOVE', [matRow(), el('p', 'big', `Food ${Math.round(save.fed ?? 100)}%`), el('p', '', 'A meal fills the crew by 35%.'), b, moveRow(o)]);
}
// supplies for sale
function supplies() {
  const p = D.cove?.port, rows = RAW.map(k => { const base = MATS[k][2], near = p && (((k === 'wood') && makes(p).includes('timber')) || (k === 'cloth' && makes(p).includes('cloth'))), buy = Math.max(1, Math.round(base * (near ? .7 : 1) * 5)), sell = Math.round(base * .5 * 5), r = el('div', 'good'), room = holds().reduce((a, i) => a + roomIn(i, k), 0) >= 5, a = btn(`SELL 5: ${sell}`, () => { take(k, 5); earn(sell); sfx('coins'); supplies(); }, 'brass'), b = btn(`BUY 5: ${buy}`, () => { spend(buy); gain(k, 5); sfx('tick'); keep(); supplies(); }, 'brass'); a.disabled = have(k) < 5; b.disabled = cash() < buy || !room; r.append(el('b', '', MATS[k][0].toUpperCase()), el('i', '', `${have(k)} aboard`), a, b); return r; }), g = el('div', 'goods'); g.append(...rows);
  drawer('SUPPLIES', [el('p', '', `${gp(cash())} ${me.docked === 'cove' ? 'banked' : 'aboard'}. What you buy goes in your bag, then in your barrels. Gathering it yourself on an island is free.`), g, btn('Back', closeDrawer, 'brass')]);
}
/* ---------- the crew and ship sheet ---------- */
let tab = 'crew';
const pct = v => `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`, kText = (k, m) => Object.entries(k).filter(([s]) => STATS[s]).map(([s, v]) => `${STATS[s]} ${pct(v * m)}`).join(', ');
const step_ = (label, line, n, dn, up) => { const r = el('div', 'stepper'), t = el('div'), a = btn('\u2212', dn, 'brass'), b = btn('+', up, 'brass'); a.disabled = !dn; b.disabled = !up; a.setAttribute('aria-label', `Less: ${label}`); b.setAttribute('aria-label', `More: ${label}`); t.append(el('b', '', label), el('p', '', line)); r.append(t, a, el('strong', '', String(n)), b); return r; };
function sheet(t = tab, wright) {
  tab = t; tally(); const tabs = wright ? yardTabs('tune') : el('div', 'tabs'); if (!wright) for (const [k, s] of [['crew', 'CREW'], ['ship', 'SHIP'], ['stores', 'STORES']]) { const b = btn(s, () => sheet(k), k === t ? 'on' : ''); tabs.append(b); } const kids = [tabs], redo = () => { tally(); keep(); keepScroll(() => sheet(t, wright)); };
  if (t === 'crew') { const j = jobs_(); kids.push(el('p', 'now', `${crewN()} of ${crewCap()} sailors`), el('p', '', `The ${me.d.name} has room for ${crewCap()}. Tap + to move a sailor to a job from the fullest one.`));
    for (const q of JOBS) kids.push(step_(q.name, kText(q.k, share(q.id)) || 'Nobody yet', j[q.id], j[q.id] ? () => { const to = JOBS.filter(e => e !== q).reduce((a, b) => j[b.id] / b.w < j[a.id] / a.w ? b : a); j[q.id]--; j[to.id]++; sfx('tick'); redo(); } : null, j[q.id] < crewN() ? () => { const from = JOBS.filter(e => e !== q && j[e.id]).reduce((a, b) => j[b.id] / b.w > j[a.id] / a.w ? b : a); j[from.id]--; j[q.id]++; sfx('tick'); redo(); } : null));
    kids.push(btn('Balance the jobs', () => { save.jobs = {}; redo(); }, 'brass'), el('h3', 'sub', `OFFICERS, ${mates().length} OF ${mateMax()}`)); const M = mates(); if (!M.length) kids.push(el('p', '', 'Hire officers in taverns. Each one lives in a different town and has a skill of their own.'));
    M.forEach((m, i) => { const b = btn(i < mateMax() ? 'DISMISS' : 'NO ROOM', () => { if (b.dataset.sure) { save.mates = save.mates.filter(q => q !== m.id); crewSync(); redo(); } else { b.dataset.sure = 1; b.textContent = 'SURE?'; } }, 'brass'); kids.push(card(`${m.name}, ${m.job.toLowerCase()}`, [[m.good], [m.bad, 'bad']], b, i < mateMax(), face(m, 48))); }); }
  else if (t === 'ship') { const tr = TRAITS[me.d.id], left = tuneMax() - tuneUsed(), home = me.docked === 'cove', tn = tuneOf(), list = el('dl', 'stats');
    kids.push(el('p', 'now', `${me.d.name}: ${tr.name}`), el('p', '', tr.good)); for (const s in STATS) list.append(el('dt', '', STATS[s]), el('dd', (MODS[s] || 0) > .004 ? 'up' : (MODS[s] || 0) < -.004 ? 'down' : '', s === 'hull' ? `${num(maxHp())} (${pct(MODS[s] || 0)})` : s === 'hold' ? `${num(holdCap())} (${pct(MODS[s] || 0)})` : pct(MODS[s] || 0))); kids.push(list, el('h3', 'sub', `TUNING, ${left} POINT${left === 1 ? '' : 'S'} LEFT`), el('p', '', home ? 'Lower one thing to 2 below zero to spend the points somewhere else. Each ship keeps her own tuning.' : 'Dock at Gull Cove to change the tuning.'));
    for (const q of TUNE) { const n = tn[q.id] || 0, set = v => () => { tn[q.id] = v; const f = me.hp / maxHp(); tally(); if (q.id === 'oak') me.hp = save.hp = maxHp() * f; crewSync(); sfx('tick'); redo(); }; kids.push(step_(q.name, q.id === 'berths' ? `Room for sailors ${pct(n * .1)}` : kText(q.k, n) || '', n > 0 ? `+${n}` : n, home && n > -2 ? set(n - 1) : null, home && n < 5 && left > 0 ? set(n + 1) : null)); }
    if (home && !wright) kids.push(btn('Parts and figureheads', fitOut, 'brass')); }
  else { const bar = (s, v, c) => { const r = el('div', 'gauge'), u = el('u'), i = el('s'); i.style.width = v + '%'; i.style.background = c; u.append(i); r.append(el('b', '', s), u, el('span', '', Math.round(v) + '%')); return r; }; kids.push(bar('Food', save.fed ?? 100, '#ffb06a'), bar('Water', save.wet ?? 100, '#7fd8f4'), el('p', '', 'Both fill up whenever you dock. If either runs out, the crew works slower.'), matRow(), btn('Open your bag', bagView, 'brass'), el('h3', 'sub', 'BUILT ABOARD')); const got = placed().map(o => o.id); kids.push(el('p', '', got.length ? [...new Set(got)].map(b => `${BUILD(b).name}${builds(b) > 1 ? ' \u00d7' + builds(b) : ''}`).join(', ') + '.' : 'Nothing yet. Make a barrel or a work bench from your bag, then place it on either deck.'));
    const tl = RECIPES.filter(r => save.tools?.[r.id]); if (tl.length) kids.push(el('h3', 'sub', 'GEAR'), ...tl.map(r => el('p', '', `${r.name}: ${r.good}`))); }
  pause(wright ? 'SHIPWRIGHT' : 'CREW AND SHIP', kids);
}
