import {installCampWalking} from '../sites-walking.js';
import {OUTPOSTS_WORLD} from '../neighbours/content/outposts-world.js';
import {placeOutpost} from '../neighbours/town-outpost-world.js';
import {ROAD_NET} from '../scablands-road.js';
import {scablandsSurfaceHeightAt} from '../scablands-ground.js';
import {createJobSolidGrid, pushOutOfSolids, siteSolidRows, SOLID_GRID} from '../scablands-solids.js';
import {HOME_CORNER, HOME_SIZE} from './content/home-ground.js';
import {CAMP_SITES} from './content/sites.js';
import {gateOf, groundCentre, pieceInLand} from './home-rule.js';
import {TOWN_GATE_CHAIN} from './wall-town-bell-rule.js';
import {siteLookStage, sitePosition} from './site-rule.js';
import {wallTownEnabled} from './wall-town-ground.js';
import {EXILE_CAMP, insideTinTown} from '../tin-town-exile-places.js';
import {EXILE_HEARTH_SAVE, returningAfterAmends, tinTownGateShut} from './tin-town-exile.js';
import {NIGHT_2_SITES} from '../jobs/night-2-sites.js';

const row = (id, name, radius, positionFor, returnOnly = false) => Object.freeze({
  id, name, radius, returnOnly, positionFor,
  position: (job, flags) => positionFor(job?.open.world.open, {home: job?.open.parts.home?.on,
    ratchet: job?.wallTown?.origin, sites: job?.openSitePositions?.at, saved: job?.savedOpenAtStart?.open, flags}),
});
const home = row('home-ground', 'Home Ground', 15, (open, {home}) => {
  if (!home) return null;
  const record = open.home;
  const gate = gateOf(record);
  if (!gate) return {x: HOME_CORNER.x + HOME_SIZE + 6, z: HOME_CORNER.z + HOME_SIZE / 2};
  const at = pieceInLand(gate), centre = groundCentre(record);
  const x = at.x - centre.x, z = at.z - centre.z, length = Math.hypot(x, z) || 1;
  return {x: at.x + x * 6 / length, z: at.z + z * 6 / length};
});
const ratchet = row('ratchet-gate', 'Ratchet’s gate', 12, (_open, {ratchet}) =>
  ratchet ? {x: ratchet.x + TOWN_GATE_CHAIN.x - 8, z: ratchet.z + TOWN_GATE_CHAIN.z} : null);

const outpostPoints = OUTPOSTS_WORLD.map(outpost => {
  // The road-facing side leads through the fence. Stop outside it so the point
  // can also be used as an arrival location.
  let approach;
  return row(outpost.id, outpost.name, 16, (_open, {flags}) => {
    if (flags?.enabled('wasteland-town') !== true) return null;
    if (!approach) {
      const {x, z, faces} = placeOutpost(outpost);
      const distance = Math.hypot(faces.x - x, faces.z - z) || 1;
      approach = {x: x + (faces.x - x) * 14 / distance, z: z + (faces.z - z) * 14 / distance};
    }
    return approach;
  });
});

const campPoints = CAMP_SITES.map(site => row(site.id, site.name, 24, (open, {sites}) =>
  open.found.includes(site.id) ? sites?.[site.id] ?? sitePosition(site.id, open.landSeed) : null));

// Several roads end at the same place. They share the point and its saved ID.
export const ROAD_SAVE_POINTS = Object.freeze([
  {id: 'tin-town-east-road', name: 'Tin Town’s East Road entrance', roads: ['east-road'], returnOnly: true},
  {id: 'boneyard', name: 'The Boneyard', roads: ['boneyard-road', 'mall-boneyard-road']},
  {id: 'tin-road', name: 'The Tin Road turnoff', roads: ['tin-road']},
  {id: 'ships-in-sand', name: 'The Ships in the Sand', roads: ['salt-road']},
  {id: 'ridge', name: 'The Ridge', roads: ['ridge-spur']},
  {id: 'tin-town-ridge-road', name: 'Tin Town’s Ridge Road entrance', roads: ['ridge-road'], returnOnly: true},
  {id: 'iron-line', name: 'The Iron Line', roads: ['west-road']},
  {id: 'dry-dam', name: 'The Dry Dam', roads: ['dam-road']},
  {id: 'everburn', name: 'The Everburn', roads: ['burn-road', 'mall-burn-road']},
  {id: 'dead-mall', name: 'The Dead Mall', roads: ['mall-road']},
].map(point => Object.freeze({...point, roads: Object.freeze(point.roads)})));

const exileCamp = row(EXILE_CAMP.id, EXILE_CAMP.name, EXILE_CAMP.radius, (open, {flags}) =>
  tinTownGateShut(open, flags) ? EXILE_CAMP.fire : null);

const hearthAfterAmends = row(EXILE_HEARTH_SAVE, "Tin Town's hearth", 8, (open, {saved, flags}) =>
  returningAfterAmends(saved, open, flags) ? NIGHT_2_SITES.hearthFront.position : null);

export const SAVE_POINT_PLACES = Object.freeze([home, ratchet, exileCamp, hearthAfterAmends, ...outpostPoints, ...campPoints,
  ...ROAD_SAVE_POINTS.map(({id, name, roads, returnOnly}) =>
    row(id, name, 18, () => ROAD_NET.road(roads[0]).points.at(-1), returnOnly)),
]);

export function savedRoamPoint(open, flags) {
  const exile = tinTownGateShut(open, flags);
  if (!open?.savePointId || flags?.enabled('save-points') !== true) return exile ? EXILE_CAMP : null;
  const point = SAVE_POINT_PLACES.find(point => point.id === open.savePointId);
  const position = point?.positionFor(open, {home: flags.enabled('home-ground') === true,
    ratchet: wallTownEnabled(flags) ? sitePosition('rats-nest', open.landSeed) : null, flags});
  if (exile && (!position || point === exileCamp || insideTinTown(position))) return EXILE_CAMP;
  if (!position) return null;

  // Park outside camp buildings. Look for dry ground with room to board the car.
  const camp = campPoints.includes(point);
  const grid = camp ? createJobSolidGrid() : SOLID_GRID;
  if (camp) grid.setOpenSolids(point.id, siteSolidRows(point.id, position, open.stages[point.id] ?? 'camp'));
  if (camp && flags.enabled('story-choices')) {
    const stage = siteLookStage(point.id,open.stages[point.id] ?? 'camp');
    installCampWalking(grid,{open:{world:{open},parts:{}}},point.id,position,stage);
  }
  const clear = (at, radius, shapes = grid) => scablandsSurfaceHeightAt(at.x, at.z) > -15 &&
    !pushOutOfSolids(at.x, at.z, radius, shapes).hit;
  const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const distance of camp ? [19, 12, 6] : [0, 6, 9]) {
    for (const [dx, dz] of directions) {
      const car = {x: position.x + dx * distance, z: position.z + dz * distance};
      if (!clear(car, 3)) continue;
      for (const [fx, fz] of directions) {
        const foot = {x: car.x + fx * 3, z: car.z + fz * 3};
        if (!clear(foot, .4, grid.walking ?? grid)) continue;
        return {id: point.id, name: point.name,
          carStart: {...car, heading: Math.atan2(dx, dz)},
          footStart: {...foot, heading: Math.atan2(-fx, -fz)}};
      }
    }
  }
  return null;
}

export function savePointAt(job, player, currentId, flags) {
  let nearest = null, best = Infinity;
  for (const point of SAVE_POINT_PLACES) {
    if (flags?.enabled('save-points') !== true && point !== exileCamp && point !== hearthAfterAmends) continue;
    const position = point.position(job, flags);
    if (!position) continue;
    const current = point.id === currentId;
    const distance = Math.hypot(player.x - position.x, player.z - position.z);
    // Keep the current stop until the player leaves its buffer, even if a closer stop overlaps it.
    // Use the ground at the player to rule out roofs and tunnels.
    if (distance > point.radius + (current ? 4 : 0) ||
        Math.abs(player.y - scablandsSurfaceHeightAt(player.x, player.z)) > 3) continue;
    if (current) return point;
    if (distance < best) {
      nearest = point;
      best = distance;
    }
  }
  return nearest;
}

export function canSaveOpenArrival(state, job) {
  const {open, riderFight} = job;
  const {threads, missions, checkpoints, home, people, sites} = open.parts;
  const ratchet = people?.townVisit, bell = ratchet?.notice?.bell;
  const collecting = home?.collectionWork?.truck && !open.world.open.home?.collection?.ending;
  const roadBusy = checkpoints?.recovery || checkpoints?.encounter && checkpoints.encounter.phase !== 'leaving';
  const homeBusy = home?.raid || home?.raidOut || home?.timberRun || collecting || home?.hammer;
  const ratchetBusy = ratchet?.talk || ratchet?.escort || ratchet?.trade?.menu || ratchet?.trade?.pendingGifts?.length ||
    ratchet?.kept?.work || ratchet?.notice?.challenge || bell?.inPen || bell?.remaining > 0;
  // A mission's outcome is folded into the thread on the following tick.
  // A closing talk or road fight can also have one last effect queued there.
  return job.job.steps[job.job.stepIndex]?.kind === 'roam' && !job.job.done && !job.roamExit &&
    !job.openJobEvents?.length && !job.threadDefence && !(riderFight && riderFight.outcome === null) &&
    !state.combatWrecking && !(state.onFoot && state.fighter?.knockedDown) &&
    !threads?.mission && !threads?.journey && !missions?.active && !sites?.repair &&
    !roadBusy && !homeBusy && !ratchetBusy;
}
