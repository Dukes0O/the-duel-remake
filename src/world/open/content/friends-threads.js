import {whoseTools} from './whose-tools-places.js';

import {nightMail} from './night-mail-places.js';

const definitions = [whoseTools, nightMail];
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
