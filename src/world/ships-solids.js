import {SHIPS, SHIPS_LIGHTHOUSE, SHIPS_BOAT_START, SHIPS_BOAT_HOME, SHIPS_LOCKUP} from './ships-layout.js';
import {SHIPS_OUTLINES} from './ships-outlines.js';

export function shipsSolids({boatHome = false} = {}) {
  const places = new Map(SHIPS.map(p => ['ship-' + p.id, {...p, y: 0}]));
  places.set('lighthouse', {...SHIPS_LIGHTHOUSE, y: 0});
  places.set('pilot-boat', boatHome ? SHIPS_BOAT_HOME : SHIPS_BOAT_START);
  places.set('Dome lockup', SHIPS_LOCKUP);
  return SHIPS_OUTLINES.map(([root, cell, x0, y0, z0, x1, y1, z1]) => {
    const p = places.get(root);
    return {id: `deck-town/${root}/${cell}`, placeId: root, kind: 'building', shape: 'box', heading: 0,
      x: p.x + (x0 + x1) / 2, z: p.z + (z0 + z1) / 2, base: p.y + y0,
      halfX: Math.max(.015, (x1 - x0) / 2), halfZ: Math.max(.015, (z1 - z0) / 2),
      height: y1 - y0, verticalClearance: true};
  });
}
