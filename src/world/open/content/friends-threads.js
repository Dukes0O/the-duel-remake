import {whoseTools} from './whose-tools-places.js';
import {nightMail} from './night-mail-places.js';
import {LIGHTS_PEOPLE} from './lights-on-the-whites-places.js';
import {MARKET_FIGURES} from './market-day-places.js';
import {theBeacon, beaconFlare} from './the-beacon-places.js';
import {saltMile} from './salt-mile-places.js';
import {longHaul} from './long-haul-places.js';
import {rollingRoadblock} from './rolling-roadblock-places.js';
import {ashWagon} from './ash-wagon-places.js';
import {isHeld, NO_HOLDS} from '../holds.js';
import {distanceBetween} from '../../../story/threads/cast.js';

// Each storyline here is one row: its own file under content/ holds its places, scenes and rules.
const definitions = [whoseTools, nightMail, theBeacon, saltMile, longHaul, rollingRoadblock, ashWagon];
const figures = {
  gasket: MARKET_FIGURES.gasket,
  'captain-imre': MARKET_FIGURES['captain-imre'],
  ...Object.fromEntries(LIGHTS_PEOPLE.map(({id, figure}) => [id, figure])),
};
export const FRIEND_STORIES = definitions.map(row => row.story);
const byId = new Map(definitions.map(row => [row.story.id, row]));
export const friendStory = id => byId.get(id);
// While the player is near a storyline's fight (the ash wagon's camp at dark, the long haul's stop at the axle), a radio
// call from another storyline waits until the player has gone, so its words do not run over the fight's opening
// (OPEN-T-ROAD-SECOND-DRIVE). A scene asks for this with `quiet: true`, and the call waits within QUIET_METRES of its place.
export const QUIET_METRES = 300;
export function friendsQuiet(world, view = {}, except) {
  const here = view.carPosition ?? view.player?.position ?? view.player;
  return !!here && definitions.some(row => {
    const record = row.story.id !== except && world.open.threads[row.story.id];
    const scene = record && !record.end && row.scenes?.[record.beat];
    const at = scene?.quiet && row.place(scene.at, world);
    return !!at && distanceBetween(here, at) <= QUIET_METRES;
  });
}
export function friendsPlace(place, world) {
  if (!Array.isArray(place)) return null;
  for (const row of definitions) {
    const point = row.place(place, world);
    if (point) return point;
  }
  return null;
}
export function friendsPeople(world, view) {
  const player = view.player?.position ?? view.player;
  const byPerson = new Map();
  for (const row of definitions) {
    const record = world.open.threads[row.story.id];
    if (!record || !row.people) continue;
    for (const role of row.people(world, record, view)) {
      const other = byPerson.get(role.id);
      const afterStory = !!record.end && view.threadMission?.thread !== row.story.id;
      if (!other || (other.afterStory === afterStory ?
        distanceBetween(player, role.position) < distanceBetween(player, other.position) : !afterStory))
        byPerson.set(role.id, {...role, afterStory, figure: figures[role.id] ?? role.figure});
    }
  }
  return [...byPerson.values()];
}

export function friendsExtraSigns({world, holds = NO_HOLDS, view = {}}) {
  if (isHeld(holds, 'signs') || !beaconFlare(world, view)) return [];
  const {story, place} = theBeacon;
  return [{id: story.id, sign: story.sign, at: place(story.sign.at, world)}];
}
