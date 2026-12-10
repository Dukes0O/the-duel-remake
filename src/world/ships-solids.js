import {SHIPS, SHIPS_LIGHTHOUSE, SHIPS_BOAT_START, SHIPS_BOAT_HOME, SHIPS_LOCKUP} from './ships-layout.js';
import {featureFlags} from '../feature-flags.js';

let outlines, loading;
// DAY-3-LOOKS: Day 3 stands the three ships on its ships way with story-day-3 on, so their collision data loads then too.
// DAY-4-SHIPS: Day 4's ships outing ends beside them, so story-day-4 loads it as well.
export function prepareShipsSolids(flags = featureFlags) {
  if (flags.enabled('deck-town') !== true && flags.enabled('story-day-3') !== true &&
      flags.enabled('story-day-4') !== true) return Promise.resolve(false);
  return loading ??= import('./ships-outlines.js').then(module => {
    outlines = module.SHIPS_OUTLINES;
    return true;
  }).catch(error => { loading = null; throw error; });
}

export const shipsSolidsReady = () => outlines !== undefined;
// The page's entry (src/main.js) awaits this before the App can start a job; no module the game loads may
// have a top-level await (tools/test-manifest-await.mjs). Headless callers with their own switches await
// prepareShipsSolids(flags) before starting the synchronous sim.

export function shipsSolids({boatHome = false} = {}) {
  if (!shipsSolidsReady()) throw new Error('Await prepareShipsSolids(flags) before starting Deck Town');
  const places = new Map(SHIPS.map(p => ['ship-' + p.id, {...p, y: 0}]));
  places.set('lighthouse', {...SHIPS_LIGHTHOUSE, y: 0});
  places.set('pilot-boat', boatHome ? SHIPS_BOAT_HOME : SHIPS_BOAT_START);
  places.set('Dome lockup', SHIPS_LOCKUP);
  return outlines.map(([root, cell, x0, y0, z0, x1, y1, z1]) => {
    const p = places.get(root);
    return {id: `deck-town/${root}/${cell}`, placeId: root, kind: 'building', shape: 'box', heading: 0,
      x: p.x + (x0 + x1) / 2, z: p.z + (z0 + z1) / 2, base: p.y + y0,
      halfX: Math.max(.015, (x1 - x0) / 2), halfZ: Math.max(.015, (z1 - z0) / 2),
      height: y1 - y0, verticalClearance: true};
  });
}

// The three ships' hulls alone (Day 3 without Deck Town): no lighthouse, pilot boat or lockup.
export const shipsHullSolids = () => shipsSolids().filter(row => row.placeId.startsWith('ship-'));
