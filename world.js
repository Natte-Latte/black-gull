/* The Atlantic world of the pirate age: coastlines, ports, the ships you can own, and a land mask the sea is drawn from.
   Positions are in units of sea, WS of them to a degree: x = east of 100°W, y = south of 67°N. The map is squeezed and simplified for play. */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const WS = 4, LON0 = -100, LAT1 = 67, MW = 138 * WS, MH = 109 * WS, RES = 16 / WS; // the map is 138° wide and 109° tall. WS: how many units of sea there are to a degree. A ship keeps her size, so a bigger number makes the land bigger beside her
const toXY = (lon, lat) => [(lon - LON0) * WS, (LAT1 - lat) * WS];

function blob(lon, lat, rx, ry) { const r = rng(Math.round(lon * lat * 10)); return Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.2832, k = .8 + r() * .35; return [lon + Math.cos(a) * rx * k, lat + Math.sin(a) * ry * k]; }); }
// coastlines as [lon, lat] rings, drawn clockwise or not, it doesn't matter
const LAND = [
  // the Americas, from the Arctic down the east coast, round the Gulf and Caribbean, down South America and back up the Pacific side
  [[-104, 72], [-70, 72], [-64, 60], [-61, 56], [-56.5, 52], [-60, 50.2], [-66, 50], [-64.5, 48.8], [-64.6, 47.6], [-61.5, 45.8], [-60, 46], [-59.8, 45.6], [-61, 45], [-65.5, 43.5], [-66.2, 44.3], [-67, 44.6], [-68.5, 44.2], [-70.2, 43.6], [-70.7, 42.6], [-70.9, 42.2], [-70.4, 41.9], [-69.95, 41.8], [-69.95, 41.6], [-70.6, 41.5], [-71.5, 41.4], [-72.5, 41.25], [-72, 40.95], [-73.6, 40.6], [-73.95, 40.62], [-74.05, 40.45], [-74, 40], [-74.4, 39.4], [-74.95, 38.93], [-75.1, 38.8], [-75.05, 38.4], [-75.6, 37.5], [-75.9, 37.1], [-76, 36.9], [-75.6, 35.9], [-75.5, 35.25], [-76.5, 34.7], [-77.9, 33.9], [-79.2, 33.2], [-79.9, 32.75], [-81.1, 32], [-81.4, 30.7], [-81.3, 29.9], [-80.6, 28.4], [-80.05, 26.7], [-80.1, 25.8], [-80.5, 25.2], [-81.1, 25.15], [-81.8, 26.1], [-82.7, 27.5], [-82.8, 28.6], [-83.6, 29.9], [-84.3, 30], [-85.4, 29.7], [-86.5, 30.4], [-88, 30.5], [-89.4, 30.1], [-89.2, 29.1], [-90.2, 29.1], [-91.5, 29.4], [-93.8, 29.7], [-94.8, 29.3], [-97.2, 27.6], [-97.4, 25.9], [-97.7, 22.3], [-97.2, 20.5], [-96.1, 19.1], [-94.8, 18.5], [-92, 18.6], [-90.7, 19.5], [-90.4, 21], [-87.1, 21.5], [-86.8, 20.5], [-87.5, 19.5], [-88.2, 18.4], [-88.3, 16.3], [-87.6, 15.8], [-84, 15.9], [-83.2, 15.2], [-83.6, 13], [-83.7, 11], [-83, 10], [-81.5, 9], [-79.9, 9.35], [-79, 9.5], [-77.4, 8.6], [-76, 9.4], [-75.5, 10.6], [-74.2, 11.3], [-71.9, 12.4], [-71, 11.2], [-70, 11.6], [-68, 10.6], [-66, 10.6], [-64, 10.6], [-61.8, 10.5], [-61.5, 9.8], [-60, 8.6], [-57.5, 6.1], [-54, 5.8], [-52, 4.9], [-50, 1.8], [-49.5, 0], [-48, -1], [-44.3, -2.5], [-41.8, -2.9], [-38.5, -3.7], [-35.2, -5.4], [-34.8, -7.2], [-35.1, -9], [-37, -11], [-38.5, -13], [-39, -15.5], [-39.6, -18.5], [-40.3, -20.3], [-41, -22], [-42, -22.9], [-43.1, -22.85], [-44.5, -23.3], [-46.3, -24], [-48.5, -25.8], [-48.6, -28.3], [-50, -30.5], [-52.3, -32.2], [-53.4, -33.7], [-54.9, -34.9], [-56.2, -34.9], [-57.6, -34.45], [-58.5, -34.25], [-58.5, -34.75], [-57.3, -35.3], [-57.3, -36.3], [-56.7, -36.4], [-57.5, -38], [-58.8, -38.6], [-62.2, -38.8], [-62.2, -41], [-65, -41], [-65, -46], [-74, -46], [-73.5, -42], [-73.5, -37], [-71.6, -33], [-71.4, -30], [-70.3, -18.5], [-76.2, -14], [-79.5, -7], [-81.2, -5], [-80, -2], [-80, .8], [-78.8, 1.8], [-77.3, 4], [-77.5, 7], [-78.2, 8.3], [-79.5, 8.95], [-80.5, 8.2], [-82.9, 8.2], [-85.7, 10], [-87.5, 13], [-91.5, 13.9], [-94.5, 16.1], [-96.5, 15.7], [-104, 17]],
  // Europe, Africa and Asia: Norway, the Baltic, the North Sea coast, Iberia, the Mediterranean, round Africa
  [[44, 72], [15, 69], [12.5, 66], [10.5, 64.5], [8, 63], [5, 62], [4.9, 60.8], [5, 60], [5.5, 59], [6.5, 58], [8, 58], [10, 59], [10.6, 59.3], [11.2, 58.4], [11.9, 57.5], [12.2, 56.6], [12.9, 55.6], [14.3, 55.4], [16, 56.2], [16.6, 57.5], [18.5, 59.4], [17.2, 61], [17.4, 62.4], [19.6, 63.6], [21.5, 64.8], [24, 65.8], [25, 64.9], [21.5, 62.8], [21.3, 61], [22.9, 59.9], [26, 60.4], [29.8, 60.1], [28, 59.5], [23.4, 59.2], [23.5, 58], [24.4, 57.2], [21, 57], [21, 56], [21.1, 55], [19.6, 54.4], [18.6, 54.4], [16, 54.2], [14.2, 53.9], [12.5, 54.4], [11, 54], [10.4, 54.6], [10.6, 55.6], [10.6, 56.6], [10.6, 57.7], [9.9, 57.6], [8.6, 57.1], [8.1, 56.3], [8.6, 55.5], [8.6, 54.9], [8.9, 54], [8.5, 53.6], [7, 53.4], [5, 53.3], [4.7, 52.5], [4.1, 51.9], [3.4, 51.4], [2.5, 51.1], [1.6, 50.95], [1.6, 50.2], [.2, 49.7], [-.1, 49.4], [-1.2, 49.4], [-1.3, 49.7], [-1.9, 49.7], [-1.6, 48.7], [-3, 48.8], [-4.7, 48.4], [-4.3, 47.8], [-2.5, 47.3], [-1.2, 46.2], [-1.2, 44.6], [-1.5, 43.4], [-3.8, 43.45], [-8, 43.7], [-9.3, 43.1], [-8.9, 42.2], [-8.7, 41], [-9.4, 39.4], [-9.5, 38.75], [-8.8, 38.5], [-8.8, 37.9], [-9, 37], [-7.4, 37.2], [-6.4, 36.8], [-5.7, 36.2], [-5.3, 36.25], [-4.4, 36.7], [-2, 36.7], [-.5, 37.6], [.2, 38.8], [-.3, 39.5], [.9, 41], [3.2, 41.9], [3.1, 43.1], [4.5, 43.4], [5.4, 43.15], [7.5, 43.8], [8.9, 44.35], [10.2, 43.9], [10.5, 42.9], [12.2, 41.7], [13.6, 41.2], [14.2, 40.75], [15.6, 40], [15.7, 38.2], [16.1, 38], [16.6, 38.4], [17.1, 39], [16.6, 39.6], [17.2, 40.4], [18.5, 40.1], [18, 40.6], [16, 41.4], [14, 42.6], [12.4, 44.2], [12.3, 45.3], [13.8, 45.6], [13.6, 45], [15.2, 44.2], [17.4, 43], [19.4, 41.9], [19.4, 40.4], [20.2, 39.5], [21.1, 38.3], [21.7, 36.8], [22.5, 36.4], [23.2, 36.5], [23, 37.5], [23.5, 37.85], [24, 37.7], [24, 38.2], [22.9, 39.4], [22.6, 40.4], [24, 40.8], [26, 40.8], [26.2, 39.5], [26.8, 38.4], [27.3, 37], [28.2, 36.7], [30, 36.3], [32, 36.1], [36, 36.8], [35.8, 35], [35, 33], [34.5, 31.5], [32.3, 31.2], [30, 31.4], [29, 30.9], [25, 31.6], [23, 32.6], [20, 32], [19, 30.3], [15.5, 31.5], [15, 32.5], [11.5, 33.2], [10.2, 34.5], [11, 35.5], [10.3, 36.9], [9.8, 37.3], [8.6, 36.9], [6, 37], [3, 36.8], [0, 35.9], [-2, 35.1], [-5.3, 35.8], [-5.9, 35.7], [-6.8, 34.1], [-8.5, 33.3], [-9.8, 31], [-9.7, 29.8], [-11.3, 28.1], [-13, 27.7], [-14.5, 26], [-16, 23.8], [-17, 21], [-16.1, 19], [-16.5, 16], [-17.4, 14.7], [-16.7, 13], [-16.8, 12], [-15.2, 11], [-13.3, 9.4], [-11.5, 7], [-9, 5], [-7.5, 4.4], [-4, 5.2], [-1, 5], [1.5, 6.1], [3, 6.4], [4.5, 6.2], [6, 4.4], [7.5, 4.5], [9, 4], [9.7, 3], [9.4, 1], [9, -1], [11.5, -3.5], [12.2, -6], [13.3, -8.8], [13.7, -11], [12.5, -13.5], [11.8, -17], [14.5, -22.5], [15, -26.6], [16.5, -28.6], [18.1, -31.8], [18.3, -33.6], [18.5, -34.3], [20, -34.8], [22, -34], [25.6, -34], [27.5, -33.2], [30, -31.3], [32, -28.8], [36, -25], [46, -25], [46, 72]],
  [[-5.7, 50.05], [-3.5, 50.3], [-1.3, 50.65], [1.4, 51.2], [1.75, 52.6], [.3, 53.4], [-.1, 54.3], [-1.4, 55], [-2, 55.9], [-3, 56], [-2.5, 56.5], [-1.8, 57.6], [-3.3, 57.7], [-4, 58.6], [-5, 58.6], [-6.2, 57.4], [-5.7, 56.5], [-5.6, 55.4], [-4.9, 55.5], [-5.1, 54.8], [-3.4, 54.9], [-3.2, 54.2], [-2.9, 53.6], [-3.1, 53.3], [-4.6, 53.3], [-4.2, 52.8], [-4.1, 52.3], [-5.2, 51.8], [-4.2, 51.6], [-3, 51.5], [-4.2, 51.2]], // Great Britain
  [[-6.1, 52.2], [-6, 53.3], [-6.2, 54.1], [-5.6, 54.6], [-5.9, 55.2], [-7.2, 55.3], [-8.4, 55.2], [-8.7, 54.3], [-10, 54.2], [-9.9, 53.4], [-9.3, 52.6], [-10.4, 52], [-9.8, 51.5], [-8.4, 51.7], [-6.4, 52.2]], // Ireland
  [[-24, 65.5], [-22, 66.4], [-16, 66.5], [-13.5, 65.3], [-14.6, 64.3], [-18, 63.4], [-22.5, 63.8]], // Iceland
  [[-56, 72], [-55, 66], [-52, 64], [-49, 61.5], [-44, 59.8], [-42, 61], [-40, 65], [-37, 66], [-30, 68], [-30, 72]], // Greenland
  [[-59.4, 47.6], [-58, 49.5], [-57.3, 50.8], [-55.6, 51.6], [-55.5, 50], [-53.5, 49.3], [-53, 48], [-52.6, 47.5], [-53.4, 46.6], [-55.9, 46.9], [-56.3, 47.6]], // Newfoundland
  [[-84.9, 21.9], [-84, 22.8], [-82.6, 23.05], [-80.5, 23.1], [-77.5, 21.8], [-75.6, 21.1], [-74.1, 20.2], [-74.3, 20.05], [-77.1, 19.9], [-77.7, 20.6], [-78.5, 21.5], [-80.5, 22], [-81.8, 22.2], [-82.9, 22.4], [-84.4, 21.8]], // Cuba
  [[-74.4, 18.4], [-72.8, 19.9], [-71, 19.9], [-69.9, 19.6], [-68.4, 18.6], [-69.9, 18.2], [-71.4, 17.6], [-72.4, 18.2], [-74.3, 18]], // Hispaniola
  [[-67.25, 18.45], [-65.6, 18.4], [-65.6, 18], [-67.2, 17.95]], [[-78.4, 18.45], [-77, 18.5], [-76.2, 18.1], [-76.9, 17.85], [-78.3, 18.2]], // Puerto Rico, Jamaica
  [[-78, 26.8], [-77.2, 26.6], [-77.6, 25.9], [-77.9, 26.3]], [[-78.2, 25.2], [-77.6, 24.6], [-77.8, 24], [-78.4, 24.6]], [[-75.8, 23.6], [-75.2, 23.1], [-75.4, 22.9]], // Bahamas
  [[-71.78, 23.1], [-72.1, 23.22], [-72.3, 23.55], [-72.2, 23.92], [-71.85, 24.15], [-71.45, 24.2], [-71.05, 24.08], [-70.78, 23.78], [-70.75, 23.42], [-70.95, 23.15], [-71.22, 23.05], [-71.3, 23.18], [-71.12, 23.4], [-71.1, 23.66], [-71.3, 23.86], [-71.55, 23.9], [-71.82, 23.8], [-71.95, 23.55], [-71.85, 23.28], [-71.68, 23.16]], // Gull Cove: a horseshoe island round a lagoon
  blob(-77.4, 25.2, .32, .16), blob(-72.8, 20.55, .26, .09), blob(-59.55, 13.18, .16, .22), // New Providence, Tortuga, Barbados
  blob(-64.75, 32.38, .34, .2), // Bermuda, drawn larger than life so you can find it
  blob(-25.5, 37.85, .6, .24), blob(-27.2, 38.72, .36, .16), blob(-28.4, 38.5, .32, .15), // Azores
  blob(-23.6, 15.12, .3, .32), blob(-24.3, 16.62, .26, .16), blob(-22.9, 16.15, .2, .2), // Cape Verde
  blob(-16.95, 32.75, .36, .16), blob(-15.6, 28, .3, .3), blob(-16.6, 28.3, .36, .2), blob(-13.8, 28.8, .25, .4), // Madeira, Canaries
  [[12.4, 38.1], [13.35, 38.2], [15.3, 38.25], [15.6, 38.0], [15.1, 36.7], [12.5, 37.6]], [[8.2, 40.9], [9.8, 41.1], [9.6, 39.1], [8.4, 39]], [[8.6, 43], [9.4, 43], [9.5, 41.4], [8.7, 41.7]], // Sicily, Sardinia, Corsica
  [[23.5, 35.6], [26.3, 35.3], [24.5, 35]], [[32.3, 35.1], [34.6, 35.7], [33.9, 34.7]], [[2.4, 39.9], [3.4, 39.9], [3.1, 39.3]], [[12.3, 56.1], [12.6, 55.5], [11.2, 55.2], [11.0, 55.8]] // Crete, Cyprus, Mallorca, Zealand
];

// towns of the Caribbean and the Atlantic around 1715, and your hideout. trade: how busy its sea lanes are
const PORTS = [
  ['cove', 'Gull Cove', 'Your hideout', -71.55, 23.52, 0, '', 'A hidden anchorage with a rum shack, a shipwright and your treasure cave.'],
  ['nassau', 'Nassau', 'Bahamas', -77.35, 24.95, .6, 'rum and salvage', 'A rough town of wreckers and free traders.'],
  ['havana', 'Havana', 'Cuba', -82.36, 23.25, .9, 'sugar and silver', 'Treasure fleets gather under the castle guns.'],
  ['portroyal', 'Port Royal', 'Jamaica', -76.85, 17.8, .8, 'sugar and rum', 'A rich harbour full of sugar ships.'],
  ['tortuga', 'Tortuga', 'Hispaniola', -72.8, 20.4, .4, 'hides and tobacco', 'An old haven for buccaneers.'],
  ['santodomingo', 'Santo Domingo', 'Hispaniola', -69.9, 18.35, .6, 'hides and cacao', 'The oldest city in the Indies.'],
  ['sanjuan', 'San Juan', 'Puerto Rico', -66.1, 18.6, .6, 'ginger and sugar', 'Stone forts watch the harbour mouth.'],
  ['bridgetown', 'Bridgetown', 'Barbados', -59.7, 13.0, .7, 'sugar and molasses', 'Sugar ships leave here every week.'],
  ['cartagena', 'Cartagena', 'New Granada', -75.65, 10.45, .9, 'emeralds and gold', 'A walled city of the treasure fleets.'],
  ['portobelo', 'Portobelo', 'Panama', -79.7, 9.7, 1, 'Peruvian silver', 'The great silver fair is held here.'],
  ['veracruz', 'Veracruz', 'New Spain', -96, 19.3, .9, 'silver and cochineal', 'Mexican silver comes down to the sea here.'],
  ['charlestown', 'Charles Town', 'Carolina', -79.8, 32.6, .6, 'rice and indigo', 'A busy colonial port with a nervous governor.'],
  ['boston', 'Boston', 'Massachusetts', -70.8, 42.3, .5, 'fish and timber', 'Yankee traders sail south from here.'],
  ['bermuda', 'St. George’s', 'Bermuda', -64.7, 32.1, .3, 'cedar sloops', 'Fast Bermuda sloops are built here.'],
  ['azores', 'Ponta Delgada', 'Azores', -25.67, 37.6, .5, 'wine and wheat', 'Ships stop here on the way home to Europe.'],
  ['cadiz', 'Cádiz', 'Spain', -6.5, 36.4, 1, 'silver from the Indies', 'Home port of the Spanish treasure fleets.'],
  ['lisbon', 'Lisbon', 'Portugal', -9.4, 38.55, .7, 'Brazilian gold', 'Gold from Brazil lands on these quays.'],
  ['bristol', 'Bristol', 'England', -3.6, 51.35, .6, 'cloth and tools', 'English merchants fit out for the Indies here.'],
  ['salvador', 'Salvador', 'Brazil', -38.3, -13.1, .7, 'sugar and gold', 'The capital of Brazil and its gold trade.']
].map(([id, name, place, lon, lat, pax, goods, line]) => { const [x, y] = toXY(lon, lat); return { id, name, place, x, y, pax, goods, line, shut: false, home: id === 'cove' }; });
const HOME = PORTS[0], NY = HOME;
// wild islands with nobody on them: go ashore to cut wood, break rocks and dig ore. grow: how much of each thing is there
const SHAPE = { palmkey: [[0, 0, .34, .17]], ironisle: [[0, 0, .24, .27]], skullrock: [[0, 0, .25, .25]], turtlecay: [[0, 0, .28, .22], [.27, .06, .1, .08], [-.2, -.17, .09, .08]], coralcay: [[-.08, 0, .24, .13], [.12, .1, .18, .13]], ember: [[0, 0, .29, .27]], whalebone: [[-.12, 0, .24, .13], [.14, .02, .2, .16]], greenhook: [[-.1, 0, .16, .27], [.08, .19, .22, .1]], stonehaven: [[0, 0, .3, .19], [.02, .12, .16, .16]] };
const ISLES = [
  ['palmkey', 'Palm Key', -69.9, 22.35, { palm: 9, tree: 4, rock: 4, bush: 3, drift: 4, flax: 2 }, 'Palms, driftwood and sweet fruit.'],
  ['ironisle', 'Iron Isle', -67.9, 21.1, { ore: 10, rock: 8, tree: 3, drift: 2, bush: 1 }, 'Red cliffs, thick with iron ore.', ['#c89a78', '#9a6a4a', '#a87a5a']],
  ['skullrock', 'Skull Rock', -74.3, 25.1, { rock: 12, ore: 4, drift: 5, palm: 2, bush: 1 }, 'Bare stone and old wrecks.', ['#c8c0b0', '#8f8a80', '#a8a090']],
  ['turtlecay', 'Turtle Cay', -80, 24.1, { bush: 8, palm: 6, flax: 5, drift: 4, rock: 2 }, 'Fruit, flax and quiet beaches.'],
  ['tallwood', 'Tallwood', -76.2, 14.9, { tree: 14, bush: 4, rock: 4, flax: 2, palm: 2 }, 'Old forest, the best timber in these seas.'],
  ['coralcay', 'Coral Cay', -81.6, 19.2, { palm: 7, flax: 7, drift: 5, rock: 3, bush: 3 }, 'Flax grows wild above the reef.'],
  ['ember', 'Ember Isle', -62.4, 14.4, { ore: 12, rock: 9, drift: 2, tree: 2 }, 'A sleeping volcano, full of ore.', ['#6a5e60', '#4e4446', '#564a4c']],
  ['whalebone', 'Whalebone Key', -73.2, 28.3, { drift: 9, rock: 6, flax: 4, tree: 4, bush: 2 }, 'Everything lost at sea washes up here.'],
  ['greenhook', 'Green Hook', -90.2, 24.6, { tree: 8, flax: 8, bush: 6, palm: 4, rock: 3 }, 'A green hook of land in the Gulf.'],
  ['stonehaven', 'Stonehaven', -59.6, 18.9, { rock: 9, ore: 7, tree: 6, bush: 3, drift: 2 }, 'Timber, stone and ore together.']
].map(([id, name, lon, lat, grow, line, soil]) => { LAND.push(...(SHAPE[id] || [[0, 0, .3, .22]]).map(([a, b, rx, ry]) => blob(lon + a, lat + b, rx, ry))); const [x, y] = toXY(lon, lat - .34), [cx, cy] = toXY(lon, lat); return { id, name, place: 'Wild island', x, y, cx, cy, pax: 0, goods: '', line, wild: 1, grow, soil }; });

// pirate ships you can own, smallest first. speed in degrees a second, hp is the hull, guns a side, hold is gold you can carry, off is gold an hour while away
// at the helm the bigger ships are seen closer in, so a man-o'-war fills the screen like the great ship she is; everything round her scales with her
const HELMK = d => 1.12 + .38 * Math.max(0, Math.min(1, (d.len - 22) / 50));
const SHIPS = [
  { id: 'sloop', name: 'Sloop', len: 22, beam: 6.5, deck: 2.4, kn: 10, speed: .62, turn: 1.7, hp: 60, guns: 2, hold: 600, price: 0, zoom: 66, hull: '#6a4a34', band: '#3a2a22', sail: '#ece0c4', masts: 1, tag: 'Quick and nimble, with two guns a side.' },
  { id: 'schooner', name: 'Schooner', len: 28, beam: 7, deck: 2.6, kn: 11, speed: .68, turn: 1.55, hp: 90, guns: 3, hold: 1200, price: 1500, zoom: 60, hull: '#3a6a5a', band: '#2a2a34', sail: '#e8dcc0', masts: 2, tag: 'The fastest thing on the water. Three guns a side.' },
  { id: 'brig', name: 'Brigantine', len: 36, beam: 9, deck: 3, kn: 11, speed: .7, turn: 1.3, hp: 140, guns: 5, hold: 2500, price: 5000, zoom: 54, hull: '#7a3a2a', band: '#c8963a', sail: '#e0d4b8', masts: 2, tag: 'A proper pirate ship with five guns a side.' },
  { id: 'barque', name: 'Barque', len: 44, beam: 10, deck: 3.4, kn: 12, speed: .74, turn: 1.1, hp: 200, guns: 7, hold: 5000, price: 15000, zoom: 48, hull: '#5a4a6a', band: '#c4282a', sail: '#d8ccb0', masts: 3, tag: 'Three masts and a deep hold for plunder.' },
  { id: 'frigate', name: 'Pirate Frigate', len: 54, beam: 12, deck: 4, kn: 13, speed: .8, turn: .95, hp: 300, guns: 10, hold: 10000, price: 45000, zoom: 42, hull: '#4a4a5a', band: '#c4282a', sail: '#6a6472', masts: 3, tag: 'Black sails and ten guns a side. Merchants strike on sight.' },
  { id: 'galleon', name: 'War Galleon', len: 62, beam: 14, deck: 4.8, kn: 11, speed: .78, turn: .8, hp: 420, guns: 14, hold: 20000, price: 120000, zoom: 38, hull: '#7a4a2a', band: '#ffc23a', sail: '#625c6c', masts: 3, tag: 'A captured treasure galleon with fourteen guns a side.' },
  { id: 'manowar', name: 'Man-o’-War', len: 72, beam: 16, deck: 5.4, kn: 12, speed: .82, turn: .7, hp: 600, guns: 20, hold: 40000, price: 300000, zoom: 34, hull: '#44445a', band: '#ffc23a', sail: '#5c5666', masts: 3, tag: 'Twenty guns a side. The navy itself steers clear.' }
];
for (const q of SHIPS) q.zoom = Math.round(q.zoom * HELMK(q) * 10) / 10;
// the ships you hunt, and the ships that hunt you
const PREY = [
  { id: 'ketch', name: 'fishing ketch', len: 18, beam: 5.5, deck: 2, hp: 30, gold: [60, 140], speed: .4, turn: 1.3, hull: '#6a4a34', band: '#3a2a22', sail: '#f0e8d8', masts: 1, flag: '#3f8fe0' },
  { id: 'trader', name: 'trading sloop', len: 24, beam: 6.5, deck: 2.4, hp: 50, gold: [200, 450], speed: .47, turn: 1.2, hull: '#7a5a3a', band: '#3a2a22', sail: '#f4ecd8', masts: 1, flag: '#d92a1c' },
  { id: 'mbrig', name: 'merchant brig', len: 34, beam: 8.5, deck: 3, hp: 90, gold: [500, 1100], speed: .5, turn: 1, hull: '#5a4030', band: '#e8c23a', sail: '#f4ecd8', masts: 2, flag: '#f4f4f4' },
  { id: 'indiaman', name: 'merchantman', len: 46, beam: 11, deck: 3.6, hp: 150, gold: [1200, 3000], speed: .5, turn: .8, hull: '#4a3a30', band: '#3f8fe0', sail: '#f4ecd8', masts: 3, flag: '#d92a1c' },
  { id: 'treasure', name: 'treasure galleon', len: 60, beam: 14, deck: 4.6, hp: 320, gold: [8000, 16000], speed: .46, turn: .6, hull: '#5a3020', band: '#ffc23a', sail: '#f4f0e0', masts: 3, flag: '#ffc23a' }
];
const NAVY = { id: 'navy', name: 'navy frigate', len: 50, beam: 12, deck: 4, hp: 260, guns: 8, gold: [400, 900], speed: .74, turn: .95, hull: '#2a3048', band: '#e8c23a', sail: '#f8f8f4', masts: 3, flag: '#3f6fd4' };
const FARE = .8, FREIGHT = .1;

/* ---------- the land mask ---------- */
const W0 = Math.round(MW * RES), H0 = Math.round(MH * RES);
let F, S; // F: land coverage blurred a little (0 sea, 255 land); S: a wider blur, for shallows and inland colour
function boxBlur(src, r) { const w = W0, h = H0, a = new Uint8Array(w * h), b = new Uint8Array(w * h), n = 2 * r + 1; for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let x = -r; x <= r; x++) s += src[o + clamp(x, 0, w - 1)]; for (let x = 0; x < w; x++) { a[o + x] = s / n; s += src[o + Math.min(x + r + 1, w - 1)] - src[o + Math.max(x - r, 0)]; } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += a[clamp(y, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { b[y * w + x] = s / n; s += a[Math.min(y + r + 1, h - 1) * w + x] - a[Math.max(y - r, 0) * w + x]; } } return b; }
// long straight coasts are broken into bays and headlands, the same ones every time
const COVE_RING = 71.78; function rugged(ring) { if (Math.abs(ring[0][0] + COVE_RING) < .001) return ring; const R = rng(Math.round(Math.abs(ring[0][0] * 77 + ring[0][1] * 131))), out = [], cut = (a, b, n) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < .3 || n > 6) { out.push(a); return; } const k = (R() - .5) * Math.min(.34, .7 / l), m = [(a[0] + b[0]) / 2 - dy * k, (a[1] + b[1]) / 2 + dx * k]; cut(a, m, n + 1); cut(m, b, n + 1); }; ring.forEach((a, i) => cut(a, ring[(i + 1) % ring.length], 0)); return out; }
function buildWorld() {
  const c = document.createElement('canvas'); c.width = W0; c.height = H0; const g = c.getContext('2d'); g.fillStyle = '#fff';
  for (const ring of LAND) { g.beginPath(); rugged(ring).forEach(([lo, la], i) => { const [x, y] = toXY(lo, la); i ? g.lineTo(x * RES, y * RES) : g.moveTo(x * RES, y * RES); }); g.closePath(); g.fill(); }
  const d = g.getImageData(0, 0, W0, H0).data, A = new Uint8Array(W0 * H0); for (let i = 0; i < A.length; i++) A[i] = d[i * 4 + 3];
  F = boxBlur(A, 1); S = boxBlur(boxBlur(A, 7), 7);
  for (const p of [...PORTS, ...ISLES]) { // nudge each port into open water
    let best = null; for (let r = 0; r < 160 && !best; r++) for (let a = 0; a < 48; a++) { const x = p.x + Math.cos(a / 48 * 6.283) * r * .06, y = p.y + Math.sin(a / 48 * 6.283) * r * .06; if (field(x, y) < 40 && (!best)) best = [x, y]; } if (best) [p.x, p.y] = best;
    if (p.wild) { p.rad = 0; for (let a = 0; a < 32; a++) { let r = 2.6; while (r > .3 && field(p.cx + Math.cos(a * .19635) * r, p.cy + Math.sin(a * .19635) * r) < 128) r -= .04; p.rad = Math.max(p.rad, r); } }
    else { let near = null; for (let r = .1; r < 12 && !near; r += .1) for (let a = 0; a < 48 && !near; a++) { const u = Math.cos(a / 48 * 6.283), v = Math.sin(a / 48 * 6.283); if (field(p.x + u * r, p.y + v * r) >= 150) near = [u, v, r]; } const far = near && !p.home && near[2] - 1.1; if (far > 0) { p.x += near[0] * far; p.y += near[1] * far; } } // a town that lies too far off her own shore moves in to it
    let gx = 0, gy = 0; for (let a = 0; a < 16; a++) { const u = Math.cos(a / 16 * 6.283), v = Math.sin(a / 16 * 6.283), q = field(p.x + u * 1.2, p.y + v * 1.2); gx += u * q; gy += v * q; } const l = Math.hypot(gx, gy) || 1; p.lx = gx / l; p.ly = gy / l; // direction of the shore
    let r = .05; while (r < 3 && field(p.x + p.lx * r, p.y + p.ly * r) < 200) r += .03; r = Math.min(r + .04, 3); p.tx = p.x + p.lx * r; p.ty = p.y + p.ly * r;
  }
  seaDistances();
}
// bilinear read of the mask, 0..255
function field(x, y, M = F) { const X = x * RES - .5, Y = y * RES - .5, i = Math.floor(X), j = Math.floor(Y); if (i < 0 || j < 0 || i >= W0 - 1 || j >= H0 - 1) return x < -1 || y < -1 || x > MW + 1 || y > MH + 1 ? 0 : 0; const u = X - i, v = Y - j, k = j * W0 + i; return lerp(lerp(M[k], M[k + 1], u), lerp(M[k + W0], M[k + W0 + 1], u), v); }
const isLand = (x, y) => field(x, y) > 128 || x < .3 || y < .3 || x > MW - .3 || y > MH - .3;

// sea-route distance from New York to every port, on a coarse grid (so pay follows the real way round)
const G = 4 / WS, GW = Math.round(MW * G), GH = Math.round(MH * G); let seaD;
function seaDistances() {
  const open = new Uint8Array(GW * GH), k = RES / G; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { let m = 255; for (let b = 0; b < k; b += 2) for (let a = 0; a < k; a += 2) m = Math.min(m, F[(j * k + b) * W0 + i * k + a]); open[j * GW + i] = m < 128; }
  const run = (sx, sy) => { const D = new Float32Array(GW * GH).fill(1e9), s = (sy * G | 0) * GW + (sx * G | 0); D[s] = 0; let q = [s]; const N = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]; // a small Dijkstra with a bucket queue
    const B = [[s]]; for (let b = 0; b < B.length; b++) { const L = B[b]; if (!L) continue; for (const c of L) { const d = D[c]; if (Math.floor(d * 2) !== b) continue; const x = c % GW, y = c / GW | 0; for (const [dx, dy, w] of N) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= GW || Y >= GH) continue; const n = Y * GW + X; if (!open[n]) continue; const nd = d + w; if (nd < D[n]) { D[n] = nd; const bb = Math.floor(nd * 2); (B[bb] || (B[bb] = [])).push(n); } } } } return D; };
  const D = run(NY.x, NY.y); for (const p of PORTS) { const i = clamp(p.y * G | 0, 0, GH - 1) * GW + clamp(p.x * G | 0, 0, GW - 1); let d = D[i]; if (d > 1e8) { d = 1e9; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) d = Math.min(d, D[i + b * GW + a] + 1.4); } p.sea = d > 1e8 ? Math.hypot(p.x - NY.x, p.y - NY.y) / WS * 1.2 : d / 4; }
  NY.sea = 0; seaD = { D, open };
}
const nm = u => Math.round(u / WS * 52); // nautical miles, near enough on this squeezed chart

