// The places the chapters stand on, kept in a table of their own beside src/story/chapters.js (STORY-EVERBURN-UNHOOK).
//
// Night 1 begins where the Everburn's first job began: the yard's back gate, Cinder, her braziers and the Girder Bridge. These
// places used to be read out of the Everburn's job table. They live here now, so that Night 1, the Everburn's own first job
// and the realism trial's job starts all read one set of numbers, and removing the Everburn moves none of them.
//
// Every position is a place of the land (src/world/scablands-names.js) plus an offset in metres, as in everburn.js. A land is
// a parameter, so a test can build the places for any land (tools/test-scablands-size.mjs).
import {LAND} from '../world/scablands-names.js';
import {ROAD_NET} from '../world/scablands-road.js';
import {scablandsSurfaceHeightAt} from '../world/scablands-ground.js';
import {yardPlan} from '../world/scablands-yard-look.js';
import {bridgeAshPlan} from '../world/jobs/ember-rule.js';
import {NIGHT_2_SITES} from '../world/jobs/night-2-sites.js';
import {CHAPTERS} from './chapters.js';

const path = (...places) => Object.freeze(places);
const place = (id, point, radius = 12) => Object.freeze({id, position: Object.freeze({x: point.x, y: 0, z: point.z}), radius});

// The shared places of the yard's back gate and the road to Tin Town: the yard, Cinder and her figure, the car's start, the
// three braziers and the Girder Bridge's falling ash. `net` is the land's road net (ROAD_NET for the game's own land).
export function firstNightPlaces(land, net) {
  const {at} = land;
  const yard = place('yard-gate', land.yard), tinTown = place('tin-town', at('tin-town'), 18);
  const safeRoad = place('safe-road', at('safe-road'), 16);
  const gate = yardPlan(net.roads).gate;
  const forward = {x: Math.sin(gate.bearing), z: Math.cos(gate.bearing)};
  const gatePoint = at('yard', gate.x, gate.z);
  const gateStart = at('yard', gate.x - forward.x * 40, gate.z - forward.z * 40);
  // The stop, Cinder and her brazier share the road's line through the gate.
  const pickupAt = at('yard', gate.x - forward.x * 16, gate.z - forward.z * 16);
  const cinderAt = {x: pickupAt.x - forward.z * 4, z: pickupAt.z + forward.x * 4};
  const yardBrazierAt = {x: cinderAt.x - forward.x * 6 - forward.z * 4, z: cinderAt.z - forward.z * 6 + forward.x * 4};
  const beside = (from, toward) => {
    const dx = toward.x - from.x, dz = toward.z - from.z, length = Math.hypot(dx, dz) || 1;
    return {x: from.x + dz / length * 9, z: from.z - dx / length * 9};
  };
  const brazier = (id, point) => Object.freeze({id, position: Object.freeze({
    x: point.x, y: scablandsSurfaceHeightAt(point.x, point.z), z: point.z,
  })});
  const braziers = path(brazier('yard-brazier', yardBrazierAt),
    brazier('halfway-brazier', beside(safeRoad.position, tinTown.position)),
    brazier('wash-brazier', at('the-wash')));
  // The car starts 40 m back from the gate, on open ground, facing it.
  const carStart = Object.freeze({x: gateStart.x, z: gateStart.z,
    heading: Math.atan2(gatePoint.x - gateStart.x, gatePoint.z - gateStart.z)});
  return Object.freeze({
    yard, tinTown, safeRoad, carStart, braziers,
    cinder: Object.freeze({place: place('cinder', pickupAt, 6), figure: place('cinder-figure', cinderAt)}),
    bridgeAsh: Object.freeze(bridgeAshPlan(at('girder-bridge'), net, at('the-steps'))),
  });
}

export const FIRST_NIGHT_PLACES = firstNightPlaces(LAND, ROAD_NET);

// What the open land keeps clear for the chapters (src/world/scablands-things.js reads it beside the Everburn's job places).
// Each place keeps a ring of 30 m clear of small and large things, as a job place does; a start keeps 6 m.
// A place is listed only where listing it takes nothing off the land that stands there today. Left out, because each would
// take small things, poles, posts or boulders off the land: Cinder's place and figure and the yard and halfway braziers, the
// Steps, Night 1's diner, oven and Wash tracks, Night 2's camp, Wash approach, west cut, west gap and scout wall, Day 3's
// forge yard, Day 4's west fence and bridge-rise towers, and Night 5's smoke stops and ash lamp. The note in
// docs/changes/STORY-EVERBURN-UNHOOK.md counts them.
const CLEARED_FIRST_SCENES = ['story-day-4', 'story-night-5'];
const firstScenes = CHAPTERS.filter(row => CLEARED_FIRST_SCENES.includes(row.id)).map(row => row.firstScene.position);
const night2 = ['hearth', 'gate', 'gateOutside', 'store', 'storeApproach', 'carHome', 'hearthApproach', 'pump', 'watchPost']
  .map(name => NIGHT_2_SITES[name].position ?? NIGHT_2_SITES[name]);
export const CHAPTER_CLEAR_PLACES = Object.freeze([...firstScenes, ...night2,
  LAND.at('girder-bridge'), FIRST_NIGHT_PLACES.braziers.find(brazier => brazier.id === 'wash-brazier').position]);
export const CHAPTER_CLEAR_STARTS = Object.freeze([FIRST_NIGHT_PLACES.carStart]);
