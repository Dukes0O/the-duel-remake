// The open Scablands finds (OPEN-T-FINDS). Each storyline is one row in `definitions`. The threads part and the people
// part call this file once for each thing they need, so a new find adds its row here and nothing there.
import {HANGAR_FIND} from './the-hangar-places.js';
import {DOG_FIND} from './dog-came-back-places.js';
import {threadRule} from '../../../story/threads/thread-rule.js';
import {applyEffects} from '../open-effects.js';
import {sitePosition} from '../site-rule.js';

const definitions = [HANGAR_FIND, DOG_FIND];
export const FIND_STORIES = definitions.map(row => row.story);
const byId = new Map(definitions.map(row => [row.story.id, row]));
export const findStory = id => byId.get(id);

// A find's own site names resolve only with story choices on. Names it shares with the rest of the land, such as the
// Tin Town yard, are the row's `stepPlace` and resolve only inside its own step.
export function findsPlace(place, view, position) {
  if (view?.checkpointsEnabled !== true) return null;
  for (const row of definitions) {
    const point = row.place?.(place, position);
    if (point) return point;
  }
  return null;
}

export function findsPeople(world, view = {}) {
  const position = id => sitePosition(id, world.open.landSeed);
  return definitions.flatMap(row => world.open.threads[row.story.id] && row.people ? row.people(world, position, view) : []);
}

// The people a find waits on at their own posts (Parrot in the Pocket while the dog's family waits on her release).
export function findsWaitAtPost(world) {
  return definitions.flatMap(row => world.open.threads[row.story.id] && row.waitsAtPost ? row.waitsAtPost(world) : []);
}

// The journal position tells apart two visits to the same beat, even on the same night.
export function findVisit(story, world, beat) {
  const visit = world.open.journal.findLastIndex(change => change.type === 'thread' && change.key === story.id);
  return beat + '/' + Math.max(0, visit);
}

// A beat reached only by an expiry writes its effects when the expiry happens, at the hearth or out in the land.
// Entering it afterwards plays its lines and moves on, so that nothing is written twice.
export const expiryTarget = (story, id) => Object.values(story.beats).some(beat => beat.notes?.expiry?.to === id);
export function findExpiry(story, world, record) {
  const expiry = record && !record.end && story.beats[record.beat]?.notes?.expiry;
  if (!expiry || !threadRule(story, {world}, record).ask(expiry.when)) return null;
  return {id: story.id + '/expiry/' + findVisit(story, world, record.beat),
    effects: [...(story.beats[expiry.to].effects ?? []), {type: 'thread', id: story.id, to: expiry.to}]};
}

export function findsAtBankedHearth(world, threads) {
  for (const row of definitions) {
    if (!threads.includes(row.story)) continue;
    const expiry = findExpiry(row.story, world, world.open.threads[row.story.id]);
    if (expiry) world = applyEffects(world, expiry).world;
  }
  return world;
}

// What a find keeps standing in the land from frame to frame: its solids, what the car carries for it, and the dog.
export function findsFrame(context, previous = {}, activeMission = null) {
  const {world, view} = context;
  const position = id => sitePosition(id, world.open.landSeed);
  const state = {}, requests = [];
  for (const row of definitions) {
    if (!row.frame) continue;
    const record = view.checkpointsEnabled === true ? world.open.threads[row.story.id] ?? null : null;
    const out = row.frame(record, context, previous[row.story.id] ?? {}, activeMission, position);
    state[row.story.id] = out.state;
    requests.push(...out.requests);
  }
  return {state, requests};
}
