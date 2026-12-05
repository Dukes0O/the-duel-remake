import {TIN_TOWN_WALK} from './tin-town-walk-outlines.js';
import {townWalkVisible} from './tin-town-walk.js';
import {NIGHT_2_WALK, NIGHT_2_WALK_ATTACHMENTS} from './night-2-walk-outlines.js';
import {createSolidGrid} from './scablands-solids.js';
// Native headless games initialize synchronously. The browser imports this module behind story-choices.
import marketDay from '../story/threads/content/market-day.js';
import * as marketRules from './open/market-day-rule.js';

export {marketDay, marketRules};
export {installHomeWalking} from './home-walking.js';
export function onMarketReady(install) { install(marketDay, marketRules); }

let townWalkingGrid;
function measuredTown() {
  return townWalkingGrid ??= createSolidGrid(TIN_TOWN_WALK.map(([walkState,x0,y0,z0,x1,y1,z1], i) => ({
    id: 'town-walk-' + i, kind: 'walk-cell', walkState, shape: 'box', heading: 0,
    ownerId: walkState.startsWith('lamp/') ? 'town-lamp-' + walkState.slice(5) : walkState === 'toll/buggy' ? walkState : undefined,
    x: (x0+x1)/8, z: (z0+z1)/8, y: y0/4, halfX: (x1-x0)/8, halfZ: (z1-z0)/8,
    height: (y1-y0)/4, minY: y0/4, maxY: y1/4, verticalClearance: true,
  })), null, 2);
}

export function installWalkingTown(grid, job) {
  grid.setWalkingTown(job, measuredTown(), townWalkVisible(job));
}

const night2 = {camp: NIGHT_2_WALK, attachments: NIGHT_2_WALK_ATTACHMENTS};
export function night2Walking() { return night2; }
