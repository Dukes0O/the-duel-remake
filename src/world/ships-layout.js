// Deck Town's open-land placement and terrain. Pure data: no view or save access.
import {LAND} from './scablands-names.js';
import {OPEN_DECK_PLATES, OPEN_DECK_LADDERS, insideOutline} from './deck-plates.js';
import {IRON_LINE_PLACES} from './iron-line-layout.js';

export const shipsPoint = ({x, z, y}) => ({...LAND.at('ships-in-sand', x, z + 466), ...(y === undefined ? {} : {y})});
export const SHIPS = Object.freeze([
  {id: 'good-hope', x: -45, z: -415, heading: Math.PI / 2},
  {id: 'marigold', x: 45, z: -440, heading: Math.PI / 2},
  {id: 'patience', x: 8.5, z: -466, heading: Math.atan2(7, 8)},
].map(row => Object.freeze({...row, ...shipsPoint(row)})));
export const SHIPS_PLATES = OPEN_DECK_PLATES;
export const SHIPS_LADDERS = OPEN_DECK_LADDERS;
export const SHIPS_LIGHTHOUSE = Object.freeze(shipsPoint({x: 170, y: -.5, z: -394.5}));
export const SHIPS_BOAT_START = Object.freeze(shipsPoint({x: 158, y: -.5, z: -378}));
export const SHIPS_BOAT_HOME = Object.freeze({...LAND.at('yard', 0, -205), y: .2});
export const SHIPS_LOCKUP = Object.freeze({...LAND.at('yard', 6, 96), y: .3});
const place = (id, position) => Object.freeze({id, position: Object.freeze(position)});
// Combined story-place list, keeping the MULE-SCENE list and its positions intact.
export const SHIPS_PLACES = Object.freeze([...IRON_LINE_PLACES,
  ...SHIPS.map(p => place(p.id, {x: p.x, y: 4, z: p.z})),
  place('deck-town', shipsPoint({x: 0, y: -2, z: -430})),
  place('lighthouse-door', SHIPS_LIGHTHOUSE), place('pilot-boat-trailer', SHIPS_BOAT_START),
  place('town-north-gate', SHIPS_BOAT_HOME), place('dome-lockup-door', SHIPS_LOCKUP),
]);

const smooth = value => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
export function shipsTerrainHeightAt(x, z, natural, railDistance = Infinity) {
  let height = natural;
  // Individual pads stop before the loop and Imre, rather than levelling the whole region.
  for (const ship of SHIPS) {
    const angle = ship.heading - Math.PI / 2, c = Math.cos(angle), s = Math.sin(angle);
    const dx = x - ship.x, dz = z - ship.z;
    const distance = Math.max(Math.abs(dx * c - dz * s) - 39, Math.abs(dx * s + dz * c) - 9);
    height += (-2 - height) * (1 - smooth(distance / 10));
  }
  for (const [p, radius] of [[SHIPS_LIGHTHOUSE, 13], [SHIPS_BOAT_START, 10], [SHIPS_BOAT_HOME, 10], [SHIPS_LOCKUP, 5]]) {
    height += (p.y - height) * (1 - smooth((Math.hypot(x - p.x, z - p.z) - radius) / 8));
  }
  // Preserve the physical track and blend its shoulder into the ship pads.
  return natural + (height - natural) * smooth((railDistance - 4) / 10);
}

export function shipsFloorsAt(x, z) {
  return SHIPS_PLATES.filter(p => insideOutline(p.outline, x, z)).map(p => p.y).sort((a, b) => b - a);
}

export function shipsSceneState(world) {
  const marks = world?.ledger?.marks ?? [];
  return {boatHome: marks.includes('ships/pilot-boat-at-gate')};
}

export const SHIPS_RESERVED = Object.freeze([
  ...SHIPS.map(p => ({id: 'ships-' + p.id, type: 'footprint', x: p.x, z: p.z,
    west: -40, east: 40, north: -10, south: 10, heading: p.heading - Math.PI / 2})),
  ...[[SHIPS_LIGHTHOUSE, 14, 'lighthouse'], [SHIPS_BOAT_START, 12, 'boat-start'],
    [SHIPS_BOAT_HOME, 12, 'boat-home'], [SHIPS_LOCKUP, 5, 'lockup']].map(([p, r, id]) =>
    ({id: 'ships-' + id, type: 'ellipse', x: p.x, z: p.z, halfWidth: r, halfDepth: r})),
].map(Object.freeze));

// A cut steel bulkhead laid on its side; thin plating closes its deep return.
// These parts and the scene's fittings supply the generated collision skin.
export const LOCKUP_PARTS = Object.freeze([
  {id: 'left', x: -1.5, y: 1.55, z: -.12, w: .7, h: 3.1, d: .18},
  {id: 'right', x: 1.5, y: 1.55, z: -.12, w: .7, h: 3.1, d: .18},
  {id: 'lintel', x: 0, y: 2.85, z: -.12, w: 3.7, h: .5, d: .18},
  {id: 'back', x: 0, y: 1.55, z: 2.2, w: 3.7, h: 3.1, d: .14},
  ...[-1, 1].map(side => ({id: 'return-' + side, x: side * 1.78, y: 1.55, z: 1.05, w: .14, h: 3.1, d: 2.3})),
  {id: 'roof', x: 0, y: 3.05, z: 1.05, w: 3.7, h: .12, d: 2.3},
  ...Array.from({length: 9}, (_, i) => ({id: 'bar-' + i, x: (i - 4) * .26, y: 1.35, z: 0, w: .065, h: 2.6, d: .08, steel: true})),
  ...[.5, 2.1].map((y, i) => ({id: 'strap-' + i, x: 0, y, z: -.05, w: 2.3, h: .1, d: .12, steel: true})),
].map(Object.freeze));
