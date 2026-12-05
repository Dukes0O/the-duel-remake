import {whoseTools} from './whose-tools-places.js';
import {nightMail} from './night-mail-places.js';
import {theBeacon, beaconFlare} from './the-beacon-places.js';
import {isHeld, NO_HOLDS} from '../holds.js';

const definitions = [whoseTools, nightMail, theBeacon];
export const FRIEND_STORIES = definitions.map(row => row.story);
const byId = new Map(definitions.map(row => [row.story.id, row]));
export const friendStory = id => byId.get(id);
export function friendsPlace(place, world) {
  if (!Array.isArray(place)) return null;
  for (const row of definitions) {
    const point = row.place(place, world);
    if (point) return point;
  }
  return null;
}
export const friendsPeople = (world, view) => definitions.flatMap(row => {
  const record = world.open.threads[row.story.id];
  return record && row.people ? row.people(world, record, view) : [];
});

export function friendsExtraSigns({world, holds = NO_HOLDS, view = {}}) {
  if (isHeld(holds, 'signs') || !beaconFlare(world, view)) return [];
  const {story, place} = theBeacon;
  return [{id: story.id, sign: story.sign, at: place(story.sign.at, world)}];
}
