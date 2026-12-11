'use strict';
// Interior maps (home apartment, cafe) and the furniture catalog. Tile units.
const T = 32;
const CATALOG = {
  // starter set
  sofa:   { name: 'Sofa', w: 2, h: 1, solid: true, seats: 2, color: '#7a8fc4', start: 1 },
  bed:    { name: 'Double Bed', w: 2, h: 2, solid: true, color: '#d98a8a', start: 1 },
  table:  { name: 'Table', w: 2, h: 1, solid: true, color: '#a67c52', start: 1 },
  plant:  { name: 'Plant', w: 1, h: 1, solid: true, color: '#4caf50', start: 2 },
  lamp:   { name: 'Floor Lamp', w: 1, h: 1, solid: true, color: '#ffd54f', start: 1 },
  rug:    { name: 'Rug', w: 3, h: 2, solid: false, under: true, color: '#b0564b', start: 1 },
  frame:  { name: 'Photo Frame', w: 1, h: 1, wall: true, photo: true, color: '#8d6e63', start: 3 },
  // unlockables
  bookshelf:    { name: 'Bookshelf', w: 2, h: 1, solid: true, color: '#7b5b3a' },
  tv:           { name: 'Television', w: 2, h: 1, solid: true, color: '#37474f' },
  string_lights:{ name: 'String Lights', w: 3, h: 1, wall: true, color: '#ffe082' },
  trophy_shelf: { name: 'Memory Shelf', w: 3, h: 1, solid: true, shelf: true, color: '#8d6e63' },
  cushion:      { name: 'Floor Cushion', w: 1, h: 1, solid: false, color: '#ef9a9a' },
  framed_print: { name: 'Framed Print', w: 2, h: 1, wall: true, color: '#90a4ae' },
  coffee_set:   { name: 'Coffee Set', w: 1, h: 1, solid: true, color: '#6d4c41' },
  lantern:      { name: 'Lantern', w: 1, h: 1, solid: false, color: '#ffb74d' },
  garden_pot:   { name: 'Seed Pot', w: 1, h: 1, solid: true, color: '#66bb6a' },
  wall_clock:   { name: 'Wall Clock', w: 1, h: 1, wall: true, color: '#eceff1' },
  cake_stand:   { name: 'Cake Stand', w: 1, h: 1, solid: true, color: '#f8bbd0' },
  fish_trophy:  { name: 'Fish Trophy', w: 1, h: 1, wall: true, color: '#78909c' },
  parcel_stack: { name: 'Parcel Stack', w: 1, h: 1, solid: true, color: '#bcaaa4' },
  old_radio:    { name: 'Old Radio', w: 1, h: 1, solid: true, color: '#8d6e63' },
  flower_vase:  { name: 'Flower Vase', w: 1, h: 1, solid: true, color: '#f48fb1' },
  guitar:       { name: 'Guitar', w: 1, h: 1, solid: false, color: '#d7a86e' },
  kite:         { name: 'Red Kite', w: 1, h: 1, wall: true, color: '#e53935' },
  telescope:    { name: 'Telescope', w: 1, h: 1, solid: true, color: '#455a64' },
};

const rects = {
  home: [[0, 0, 14, 1], [0, 0, 1, 10], [13, 0, 1, 10], [0, 9, 6, 1], [8, 9, 6, 1]],
  cafe: [[0, 0, 16, 1], [0, 0, 1, 11], [15, 0, 1, 11], [0, 10, 7, 1], [9, 10, 7, 1],
    [2, 2, 7, 1], [10, 1, 1, 4], [10, 7, 1, 3], [11, 1, 4, 1], [3, 5, 1, 1], [7, 5, 1, 1], [3, 8, 1, 1], [7, 8, 1, 1]],
};
const interiors = {
  home: { id: 'home', name: 'Our Apartment', W: 14, H: 10, spawn: { x: 7 * T, y: 8 * T }, exit: { x: 7 * T, y: 8.8 * T }, solid: rects.home,
    floor: [1, 1, 12, 8], outside: { x: 6.5 * T, y: 10.5 * T } },
  cafe: { id: 'cafe', name: 'Little Ember Cafe', W: 16, H: 11, spawn: { x: 8 * T, y: 9 * T }, exit: { x: 8 * T, y: 9.8 * T }, solid: rects.cafe,
    outside: { x: 30.5 * T, y: 10.5 * T },
    counter: { x: 5.5 * T, y: 2.6 * T },
    stations: [{ id: 'crate', name: 'Ingredient Crate', x: 11.5 * T, y: 1.5 * T }, { id: 'board', name: 'Chopping Board', x: 12.5 * T, y: 1.5 * T },
      { id: 'stove', name: 'Stove', x: 13.5 * T, y: 1.5 * T }, { id: 'bin', name: 'Compost Bin', x: 14.5 * T, y: 1.5 * T }, { id: 'window', name: 'Serving Window', x: 10.5 * T, y: 4.5 * T }],
    seats: [['cafe_t1', 2, 5], ['cafe_t1', 4, 5], ['cafe_t2', 6, 5], ['cafe_t2', 8, 5], ['cafe_t3', 2, 8], ['cafe_t3', 4, 8], ['cafe_t4', 6, 8], ['cafe_t4', 8, 8]]
      .map(s => ({ group: s[0], x: (s[1] + 0.5) * T, y: (s[2] + 0.5) * T })) },
};
const grids = {};
for (const k in interiors) {
  const it = interiors[k], g = new Uint8Array(it.W * it.H);
  it.solid.forEach(r => { for (let j = r[1]; j < r[1] + r[3]; j++) for (let i = r[0]; i < r[0] + r[2]; i++) g[j * it.W + i] = 1; });
  grids[k] = g;
}
function furnitureSolid(state, tx, ty) {
  for (const it of state.apt.items) {
    const c = CATALOG[it.type]; if (!c || !c.solid || c.wall) continue;
    if (tx >= it.x && tx < it.x + c.w && ty >= it.y && ty < it.y + c.h) return true;
  }
  return false;
}
function solidTile(state, loc, tx, ty) {
  const it = interiors[loc]; if (!it) return true;
  if (tx < 0 || ty < 0 || tx >= it.W || ty >= it.H) return true;
  if (grids[loc][ty * it.W + tx]) return true;
  return loc === 'home' && furnitureSolid(state, tx, ty);
}
function hit(state, loc, x, y, r) {
  const a = Math.floor((x - r) / T), b = Math.floor((x + r) / T), c = Math.floor((y - r) / T), d = Math.floor((y + r) / T);
  return solidTile(state, loc, a, c) || solidTile(state, loc, b, c) || solidTile(state, loc, a, d) || solidTile(state, loc, b, d);
}
const publicInteriors = {};
for (const k in interiors) { const i = interiors[k]; publicInteriors[k] = { id: i.id, name: i.name, W: i.W, H: i.H, solid: i.solid, floor: i.floor, stations: i.stations, counter: i.counter, seats: i.seats, exit: i.exit }; }
const publicCatalog = {}; for (const k in CATALOG) publicCatalog[k] = CATALOG[k];
module.exports = { T, CATALOG, interiors, publicInteriors, publicCatalog, hit, solidTile };
