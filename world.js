'use strict';
// Shared static world definition for Aurelia (M1 district). Tile units unless noted.
const TILE = 32, W = 48, H = 34;

const roads = [
  { x: 0, y: 11, w: 48, h: 2, name: 'Harbor Road' },
  { x: 0, y: 23, w: 48, h: 2, name: 'Maple Lane' },
  { x: 23, y: 0, w: 2, h: 28, name: 'Cedar Street' },
];

const buildings = [
  { id: 'home', name: 'Our Apartment', x: 3, y: 4, w: 7, h: 5, color: '#c98b6b', door: { x: 6, y: 9 } },
  { id: 'hospital', name: 'Aurelia General', x: 13, y: 3, w: 8, h: 6, color: '#dfe8ee', door: { x: 16, y: 9 } },
  { id: 'cafe', name: 'Little Ember Cafe', x: 27, y: 4, w: 7, h: 5, color: '#b5654a', door: { x: 30, y: 9 } },
  { id: 'tech', name: 'Bit & Byte', x: 37, y: 4, w: 7, h: 5, color: '#4d6b8a', door: { x: 40, y: 9 } },
  { id: 'shack', name: "Tomas' Shack", x: 14, y: 26, w: 3, h: 2, color: '#8a7355', door: { x: 16, y: 28 } },
];

// Houses: two rows. Row A faces Harbor Road, row B faces Maple Lane. Both have a number 12 so the street matters.
const houseColors = ['#d9a066', '#8fb09a', '#c27c8c', '#9aa5c9'];
const houses = [];
[26, 31, 36, 41].forEach((x, i) => {
  const na = [5, 9, 12, 15][i], nb = [4, 8, 12, 16][i];
  houses.push({ id: 'harbor-' + na, street: 'Harbor Road', number: na, x, y: 14, w: 4, h: 4, color: houseColors[i], door: { x: x + 1, y: 13 } });
  houses.push({ id: 'maple-' + nb, street: 'Maple Lane', number: nb, x, y: 19, w: 4, h: 3, color: houseColors[(i + 2) % 4], door: { x: x + 1, y: 22 } });
});

const fountain = { x: 10, y: 16, w: 3, h: 3 };
const trees = [[1, 22], [5, 21], [16, 15], [19, 19], [20, 15], [21, 21], [2, 13], [8, 14], [15, 19], [45, 26], [40, 26], [30, 26]];
const garden = { x: 1, y: 14, w: 7, h: 6 }; // hedge ring
const gate = [[3, 19], [4, 19]];            // closed until two players stand on both plates
const plates = [{ x: 9, y: 20 }, { x: 14, y: 20 }];
const sign = { x: 11, y: 20 };
const seed = { x: 4, y: 16 };
const pier = { x: 23, y: 28, w: 2, h: 5 };

// Walking graph used by NPCs (tile coords, float).
const nodes = {
  h_west: [1.5, 12], h_home: [6.5, 12], h_park: [11.5, 12], h_bench: [14.5, 12], h_hosp: [16.5, 12],
  j1: [24, 12], h_cafe: [30.5, 12], h_tech: [40.5, 12], h_east: [46.5, 12],
  c_mid: [24, 18], j2: [24, 24],
  m_west: [1.5, 24], m_mid: [10.5, 24], m_beach: [18.5, 24], m_depot: [45.5, 24], m_east: [46.5, 24],
  pier_a: [24, 28], pier_b: [24, 31],
  home: [6.5, 10], hospital: [16.5, 10], cafe: [30.5, 10], bench: [14.5, 13.5], plaza: [11.5, 13.5],
  shack: [18.5, 27.5], depot: [45.5, 22.5],
  h_flor: [20.5, 12], florist: [20.5, 10], cottage: [2.5, 10], beach: [10.5, 27.5],
};
const chains = [
  ['h_west', 'h_home', 'h_park', 'h_bench', 'h_hosp', 'h_flor', 'j1', 'h_cafe', 'h_tech', 'h_east'],
  ['m_west', 'm_mid', 'm_beach', 'j2', 'm_depot', 'm_east'],
  ['j1', 'c_mid', 'j2', 'pier_a', 'pier_b'],
  ['home', 'h_home'], ['hospital', 'h_hosp'], ['cafe', 'h_cafe'], ['bench', 'h_bench'],
  ['plaza', 'h_park'], ['shack', 'm_beach'], ['depot', 'm_depot'], ['florist', 'h_flor'], ['cottage', 'h_west'], ['beach', 'm_mid'],
];
const adj = {};
for (const n in nodes) adj[n] = [];
for (const c of chains) for (let i = 0; i + 1 < c.length; i++) {
  const a = c[i], b = c[i + 1];
  const d = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]);
  adj[a].push([b, d]); adj[b].push([a, d]);
}
function route(from, to) {
  if (from === to) return [];
  const dist = {}, prev = {}, todo = new Set(Object.keys(nodes));
  for (const n of todo) dist[n] = Infinity;
  dist[from] = 0;
  while (todo.size) {
    let u = null;
    for (const n of todo) if (u === null || dist[n] < dist[u]) u = n;
    if (dist[u] === Infinity) break;
    todo.delete(u);
    if (u === to) break;
    for (const [v, d] of adj[u]) if (dist[u] + d < dist[v]) { dist[v] = dist[u] + d; prev[v] = u; }
  }
  if (dist[to] === Infinity) return [];
  const out = [];
  for (let n = to; n !== from; n = prev[n]) out.unshift(n);
  return out;
}

// NPCs. Schedule hours are [from, to) in 24h. hide = goes indoors on arrival.
const npcs = [
  { id: 'pim', name: 'Pim', role: 'Baker', color: '#e58fb0', hat: 'chef', sched: [[0, 6, 'cafe', 1], [6, 17, 'cafe'], [17, 20, 'plaza'], [20, 24, 'cafe', 1]] },
  { id: 'tomas', name: 'Old Tomas', role: 'Fisherman', color: '#7f8c8d', hat: 'fish', sched: [[0, 4, 'shack', 1], [4, 9, 'pier_b'], [9, 12, 'bench'], [12, 17, 'pier_b'], [17, 21, 'bench'], [21, 24, 'shack', 1]] },
  { id: 'lin', name: 'Dr. Lin', role: 'Doctor', color: '#f4f4f4', hat: 'none', sched: [[0, 7, 'hospital', 1], [7, 19, 'hospital'], [19, 21, 'plaza'], [21, 24, 'hospital', 1]] },
  { id: 'juno', name: 'Juno', role: 'Courier', color: '#f2c744', hat: 'cap', sched: [[0, 7, 'depot', 1], [7, 10, 'depot'], [10, 13, 'plaza'], [13, 17, 'depot'], [17, 20, 'bench'], [20, 24, 'depot', 1]] },
  { id: 'ada', name: 'Ada', role: 'Retired Electrician', color: '#b39ddb', hat: 'none', sched: [[0, 7, 'cottage', 1], [7, 10, 'cafe'], [10, 14, 'bench'], [14, 18, 'plaza'], [18, 24, 'cottage', 1]] },
  { id: 'rosa', name: 'Rosa', role: 'Florist', color: '#ff8a80', hat: 'flower', sched: [[0, 8, 'florist', 1], [8, 17, 'florist'], [17, 24, 'florist', 1]] },
  { id: 'dev', name: 'Dev', role: 'Street Musician', color: '#4fc3f7', hat: 'beanie', sched: [[0, 10, 'depot', 1], [10, 14, 'pier_b'], [14, 17, 'bench'], [17, 22, 'plaza'], [22, 24, 'depot', 1]] },
  { id: 'miko', name: 'Miko', role: 'Kite Kid', color: '#aed581', hat: 'cap', sched: [[0, 8, 'cottage', 1], [8, 12, 'beach'], [12, 16, 'plaza'], [16, 18, 'beach'], [18, 24, 'cottage', 1]] },
];

const landmarks = [
  { name: 'the hospital', x: 16.5, y: 6 }, { name: 'our apartment', x: 6.5, y: 6 }, { name: 'Little Ember Cafe', x: 30.5, y: 6 },
  { name: 'Bit & Byte', x: 40.5, y: 6 }, { name: 'the park', x: 11, y: 17 }, { name: 'the old pier', x: 24, y: 30 },
  { name: 'the beach', x: 12, y: 29 }, { name: 'Maple Lane', x: 36, y: 24 }, { name: 'Harbor Road', x: 36, y: 12 }, { name: 'Cedar Street', x: 24, y: 18 },
];

// M2 world additions
const lamp = { x: 32.5 * TILE, y: 10.5 * TILE };
const walkRoute = [{ x: 24, y: 12, name: 'the Cedar Street crossing' }, { x: 16.5, y: 10.5, name: 'the hospital steps' }, { x: 11.5, y: 13.5, name: 'the fountain' }, { x: 6.5, y: 10.5, name: 'our front door' }];
const benches = [{ id: 'bench1', seats: [{ x: 13.9 * TILE, y: 13.6 * TILE }, { x: 15.1 * TILE, y: 13.6 * TILE }] }];
const panel = { x: 44.5 * TILE, y: 6.5 * TILE }, generator = { x: 12.5 * TILE, y: 6.5 * TILE };
const treasures = [
  { id: 'shell', name: 'Spiral Shell', x: 12.5 * TILE, y: 28.5 * TILE, cond: () => true },
  { id: 'feather', name: 'Gull Feather', x: 24 * TILE, y: 30.5 * TILE, cond: (d, h) => h >= 5 && h < 10 },
  { id: 'maple_leaf', name: 'Red Maple Leaf', x: 19 * TILE, y: 17.5 * TILE, cond: (d, h, w, se) => se === 'autumn' },
  { id: 'clover', name: 'Four-Leaf Clover', x: 3.5 * TILE, y: 21.5 * TILE, cond: (d) => d % 4 === 0 },
  { id: 'sea_glass', name: 'Sea Glass', x: 6.5 * TILE, y: 28.5 * TILE, cond: (d, h, w) => w === 'rain' || w === 'fog' },
  { id: 'glow_stone', name: 'Glow Stone', x: 4.5 * TILE, y: 17.5 * TILE, cond: (d, h) => h >= 21 || h < 4, needsGarden: true },
];
const scenic = [
  { id: 'sunrise_pier', name: 'Sunrise at the pier', x: 24 * TILE, y: 30 * TILE, r: 5 * TILE, cond: (d, h) => h >= 5 && h < 8 },
  { id: 'dusk_fountain', name: 'Dusk at the fountain', x: 11.5 * TILE, y: 15 * TILE, r: 5 * TILE, cond: (d, h) => h >= 18 && h < 20 },
  { id: 'rainy_bench', name: 'Rain on the bench', x: 14.5 * TILE, y: 13.5 * TILE, r: 4 * TILE, cond: (d, h, w) => w === 'rain' },
];
const spawn = [{ x: 16.5 * TILE, y: 10.5 * TILE }, { x: 40.5 * TILE, y: 10.5 * TILE }];

// Collision grid
const grid = new Uint8Array(W * H);
const mark = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < W && j < H) grid[j * W + i] = 1; };
buildings.forEach(b => mark(b.x, b.y, b.w, b.h));
houses.forEach(b => mark(b.x, b.y, b.w, b.h));
mark(fountain.x, fountain.y, fountain.w, fountain.h);
trees.forEach(t => mark(t[0], t[1], 1, 1));
for (let i = garden.x; i < garden.x + garden.w; i++) for (let j = garden.y; j < garden.y + garden.h; j++) {
  const edge = i === garden.x || j === garden.y || i === garden.x + garden.w - 1 || j === garden.y + garden.h - 1;
  if (edge) mark(i, j, 1, 1);
}
for (let j = 30; j < H; j++) for (let i = 0; i < W; i++) if (!(i >= pier.x && i < pier.x + pier.w)) grid[j * W + i] = 1;
const gateSet = new Set(gate.map(g => g[1] * W + g[0]));
gate.forEach(g => { grid[g[1] * W + g[0]] = 0; });
function solid(tx, ty, gateOpen) {
  if (tx < 0 || ty < 0 || tx >= W || ty >= H) return true;
  if (!gateOpen && gateSet.has(ty * W + tx)) return true;
  return grid[ty * W + tx] === 1;
}

function hash(a, b) {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
function weatherAt(day, hour) {
  if (day % 40 === 13 && hour >= 5 && hour < 8) return 'aurora'; // the Green Dawn
  const r = hash(day, Math.floor(hour / 3)) % 100;
  return r < 55 ? 'clear' : r < 80 ? 'cloud' : r < 95 ? 'rain' : 'fog';
}
const seasonOf = d => ['spring', 'summer', 'autumn', 'winter'][Math.floor(((d - 1) % 120) / 30)];
const weekdayOf = d => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][(d - 1) % 7];

const publicWorld = { TILE, W, H, roads, buildings, houses, fountain, trees, garden, gate, plates, sign, seed, pier,
  npcs: npcs.map(n => ({ id: n.id, name: n.name, role: n.role, color: n.color, hat: n.hat })), landmarks, lamp, benches, panel, generator };

module.exports = { TILE, W, H, buildings, houses, plates, sign, seed, gate, nodes, npcs, landmarks, spawn, solid, route, weatherAt, seasonOf, weekdayOf, publicWorld, lamp, walkRoute, benches, panel, generator, treasures, scenic, pier };
