import {collectionPoint} from '../world/open/home-collection-rule.js';
// Drawing and navigation places stay separate from the save's rules.
import {NIGHT_2_SITES} from '../world/jobs/night-2-sites.js';
import {LAND} from '../world/scablands-names.js';
import {sitePosition} from '../world/open/site-rule.js';
import {HOME_CORNER} from '../world/open/content/home-ground.js';
import {TIMBER} from '../world/open/content/home-timber.js';
import {MULE_HALT} from '../world/open/content/home-mule.js';
export const BOARD_PLACE = Object.freeze({...NIGHT_2_SITES.gate, x: NIGHT_2_SITES.gate.x + 9, z: NIGHT_2_SITES.gate.z + 22});
export function missionPlace(row, facts) {
  if (row.firstScene?.position) return row.firstScene.position;
  if (row.id === 'collection' && facts.open?.home?.collection) return collectionPoint(facts.open.home);
  if (row.id === 'rats') return sitePosition('rats-nest', facts.open?.landSeed ?? 0);
  return ({'tin-town': NIGHT_2_SITES.hearthFront.position, gate: NIGHT_2_SITES.gate,
    home: HOME_CORNER, timber: TIMBER.edge, halt: MULE_HALT.position, scrapdome: LAND.yard})[row.firstScene?.place ?? row.place];
}
