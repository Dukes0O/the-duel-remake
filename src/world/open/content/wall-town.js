// Ratchet's measured ground. Metres from the Rats' Nest centre, x east and z south.
// No people, pay, locks or persistent state: those belong to the following cards.
export const WALL_TOWN = Object.freeze({
  west: -60, east: 180, north: -80, south: 80, depth: 8,
  backDoor: {x: 24, z: -16, width: 4},
  street: {from: [24, -16], to: [174, -16], width: 10},
  ledge: {x: 138, z: 71, halfX: 26, halfZ: 7, rise: 8},
  stair: {from: [98, 48], to: [118, 64], width: 3, rise: 8},
  stores: {west: 28, east: 102, north: 16, south: 62, gate: 84, width: 6},
});

// Dunk's lamp on its crate on its stand by the armoury door (WALL-ASKS-LOOK): the middle of the stand, its half width
// and the top of the lamp's handle above the floor. Drawn by wall-town-detail.js; a car meets it as one box, sent with
// Dunk's chair (townDunkPostRequest in wall-town-people-rule.js) so that the town's drawing of its solids leaves it out.
export const DUNK_LAMP = Object.freeze({x: 52.6, z: 39, half: .225, height: 1.65});

// Chain's steps, foot then head, in metres from the Nest centre: from the gate yard floor up the south bank to the east
// edge of his porch (RATCHET-WALKS-LEFT). The walkers' rule aims at the same two points.
export const CHAIN_STEPS = Object.freeze([Object.freeze([-15, 34.6]), Object.freeze([-27, 34.6])]);

// Finished buggy-line roof, including the overhang at its open end.
export function buggyLineRoof(row) {
  const [x,z] = row.at, [width,depth,height] = row.size;
  return {west:x-width/2-.3, east:x+width/2+2.5, z, halfZ:depth/2+1,
    eave:row.floor+height+.12, ridge:row.floor+height+1.35};
}

// The same fires are drawn in Ratchet and used to find treatment.
export const WALL_TOWN_FIRES = Object.freeze([
  Object.freeze({x: -30, z: 27, naturalGround: true, approachSouth: 2, caregiver: 'nan-sprocket', alternate: 'ma-clutch'}),
  Object.freeze({x: 143, z: -10, naturalGround: false, approachSouth: 2, caregiver: 'ma-clutch', alternate: 'nan-sprocket'}),
]);

const door = (id, side, offset = 0, more = {}) => ({id, side, offset, width: 1.6, bottom: 0, top: 2.7, ...more});
const window = (id, side, offset = 0) => door(id, side, offset, {kind: 'window', bottom: .6, top: 3.3});
const roof = (id, x = 0, z = 0) => ({id, side: 'roof', x, z, width: 1.8, depth: 1.8, kind: 'hatch'});
const room = (id, name, district, x, z, w, d, ways, more = {}) => ({
  id, name, district, at: [x, z], size: [w, d, 3.6], ways,
  room: {spots: {}, things: []}, services: [], finds: [], ...more,
});

// The source table names fifteen rooms. Keep every name, including the House of Doors.
export const WALL_TOWN_ROOMS = Object.freeze([
  room('chain-hut', "Chain's hut", 'gate-yard', -34, 35, 5, 4,
    [door('door', 'east'), window('road-hatch', 'north')], {existingGround: true}),
  room('sump-shack', "Sump's shack", 'gate-yard', -13.135410359501838, -6, 4.2, 5.2,
    [door('door', 'east'), door('loose-board', 'west', 0, {width: 1.4, kind: 'board'})], {existingGround: true}),
  room('flat-tyre', 'The Flat Tyre', 'market', 160, -16, 16, 18,
    [door('street-door', 'west'), door('yard-door', 'south', 3),
      door('loft-window', 'north', 0, {kind: 'window', bottom: 4, top: 6.7}),
      {id: 'cellar-hatch', side: 'cellar', x: 6, z: 13, width: 1.8, depth: 1.8}],
    {size: [16, 18, 7.2], loft: 4, cellar: -3}),
  room('magpie-shed', "Magpie's shed", 'market', 72, -3, 12, 8,
    [door('counter', 'north', 0, {width: 3}), door('alley-door', 'south')]),
  room('wash-house', 'The wash-house', 'rows', 50, -60, 12, 9,
    [door('door', 'south'), window('hen-window', 'east')]),
  room('nan-bus', "Nan Sprocket's bus", 'rows', 35, -40, 10, 5,
    [door('door', 'south', 2), window('back-window', 'west')], {style: 'bus', home: true}),
  room('rattlings-den', "The Rattlings' den", 'rows', 59, -40, 9, 5,
    [door('ladder', 'south'), door('plank-road', 'east')], {rise: 3.6, size: [9, 5, 3], home: true}),
  room('buggy-line', 'The buggy line', 'works', 135, -58, 32, 16,
    [door('door-1', 'south', -10, {width: 3}), door('door-2', 'south', 0, {width: 3}),
      door('door-3', 'south', 10, {width: 3}), door('open-end', 'east', 0, {width: 14})], {size: [32, 16, 5]}),
  room('tyre-shop', 'The tyre shop', 'works', 151, -36, 12, 10,
    [door('door', 'south'), roof('roof-light')]),
  room('tappet-office', "Tappet's office", 'works', 113, -36, 8, 8, [door('door', 'south')]),
  room('armoury', 'The armoury', 'stores', 54, 47, 14, 12,
    [door('iron-door', 'north'), roof('roof-vent'), door('loose-bars', 'south', 0, {kind: 'bars', width: 1.4})], {style: 'block'}),
  room('show-night-box', 'The Show Night box', 'stores', 81, 49, 16, 9,
    [door('doors', 'north', 0, {width: 3}), roof('roof-hatch')], {style: 'steel'}),
  room('loot-store', 'The loot store', 'stores', 69, 27, 14, 10,
    [door('padlocked-door', 'north'), door('loose-sheet', 'south', 0, {kind: 'sheet', width: 1.8})]),
  room('counting-house', 'The counting house', 'stores', 93, 29, 10, 10,
    [door('door', 'west'), window('window', 'east')]),
  room('house-of-doors', 'The House of Doors', 'ledge', 138, 71, 19, 10,
    [door('door-1', 'north', -6), door('door-2', 'north'), door('door-3', 'north', 6)],
    {rise: 8, style: 'doors', doorCount: 41}),
]);

// Twelve homes: Nan, the den, and these ten. The existing bays remain where they are.
export const WALL_TOWN_SOLID_BUILDINGS = Object.freeze([
  ...Array.from({length: 10}, (_, i) => ({id: 'home-' + (i + 1), name: 'Rows home ' + (i + 1), district: 'rows',
    at: [i < 5 ? -42 + i * 16 : 38 + (i - 5) * 14, i < 5 ? -65 : -28], size: [10, 5, 3.6],
    style: i % 2 ? 'lean-to' : 'bus', home: true})),
  {id: 'stall-row', name: 'Eight stalls', district: 'market', at: [104, -5], size: [48, 6, 3], style: 'stalls'},
  {id: 'buggy-bays', name: 'The six bays', district: 'gate-yard', at: [2.4, 35.3], size: [20, 5.5, 2.8], existing: true},
  {id: 'fuel-dump', name: 'The fuel dump', district: 'works', at: [160, -70], size: [14, 7, 2.7], style: 'fence'},
  {id: 'hen-house', name: 'The hen house', district: 'rows', at: [72, -63], size: [5, 4, 2.1], style: 'lean-to'},
  {id: 'scrap-shed', name: 'The scrap shed', district: 'works', at: [105, -69], size: [10, 8, 3.6], style: 'lean-to'},
  {id: 'tool-lean-to', name: 'The tool lean-to', district: 'works', at: [170, -45], size: [6, 8, 3.6], style: 'lean-to'},
]);

export const WALL_TOWN_SPOTS = Object.freeze({
  'tunnel-door-1': {x: 149, z: -36, building: 'tyre-shop'},
  'tunnel-door-2': {x: 48, z: -61, building: 'wash-house'},
  'tunnel-door-3': {x: 81, z: 56, building: 'show-night-box'},
  'guard-gate': {x: -39, z: 29}, 'guard-back-door': {x: 26, z: -16},
  'guard-stores': {x: 84, z: 14}, 'guard-armoury': {x: 55, z: 38.7},
  bell: {x: 103, z: -10},
  'trader-1': {x: 38, z: -7}, 'trader-2': {x: 49, z: -7}, 'trader-3': {x: 60, z: -7},
  'hen-run': {x: 65, z: -62}, 'scrap-heap': {x: 101, z: -54}, 'hook-crane': {x: 167, z: -59},
  'magpie-alley': {x: 72, z: 4},
});
