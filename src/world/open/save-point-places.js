import {OUTPOSTS_WORLD} from '../../town/content/outposts-world.js';
import {placeOutpost} from '../../town/town-outpost-world.js';
import {ROAD_NET} from '../scablands-road.js';
import {scablandsSurfaceHeightAt} from '../scablands-ground.js';
import {HOME_CORNER, HOME_SIZE} from './content/home-ground.js';
import {CAMP_SITES} from './content/sites.js';
import {gateOf, groundCentre, pieceInLand} from './home-rule.js';
import {TOWN_GATE_CHAIN} from './wall-town-bell-rule.js';

const row = (id, name, radius, position) => Object.freeze({id, name, radius, position});
const home = row('home-ground', 'Home Ground', 15, job => {
  if (!job.open.parts.home?.on) return null;
  const record = job.open.world.open.home;
  const gate = gateOf(record);
  if (!gate) return {x: HOME_CORNER.x + HOME_SIZE + 6, z: HOME_CORNER.z + HOME_SIZE / 2};
  const at = pieceInLand(gate), centre = groundCentre(record);
  const x = at.x - centre.x, z = at.z - centre.z, length = Math.hypot(x, z) || 1;
  return {x: at.x + x * 6 / length, z: at.z + z * 6 / length};
});
const ratchet = row('ratchet-gate', 'Ratchet’s gate', 12, job => {
  const town = job.wallTown;
  return town ? {x: town.origin.x + TOWN_GATE_CHAIN.x - 8, z: town.origin.z + TOWN_GATE_CHAIN.z} : null;
});

const outpostPoints = OUTPOSTS_WORLD.map(outpost => {
  // The road-facing side leads through the fence. Stop outside it so the point
  // can also be used as an arrival location.
  let approach;
  return row(outpost.id, outpost.name, 16, () => {
    if (!approach) {
      const {x, z, faces} = placeOutpost(outpost);
      const distance = Math.hypot(faces.x - x, faces.z - z) || 1;
      approach = {x: x + (faces.x - x) * 14 / distance, z: z + (faces.z - z) * 14 / distance};
    }
    return approach;
  });
});

const campPoints = CAMP_SITES.map(site => row(site.id, site.name, 24, job =>
  job.open.world.open.found.includes(site.id) ? job.openSitePositions?.at[site.id] : null));

// Several roads end at the same place. They share the point and its saved ID.
export const ROAD_SAVE_POINTS = Object.freeze([
  {id: 'tin-town-east-road', name: 'Tin Town’s East Road entrance', roads: ['east-road']},
  {id: 'boneyard', name: 'The Boneyard', roads: ['boneyard-road', 'mall-boneyard-road']},
  {id: 'tin-road', name: 'The Tin Road turnoff', roads: ['tin-road']},
  {id: 'ships-in-sand', name: 'The Ships in the Sand', roads: ['salt-road']},
  {id: 'ridge', name: 'The Ridge', roads: ['ridge-spur']},
  {id: 'tin-town-ridge-road', name: 'Tin Town’s Ridge Road entrance', roads: ['ridge-road']},
  {id: 'iron-line', name: 'The Iron Line', roads: ['west-road']},
  {id: 'dry-dam', name: 'The Dry Dam', roads: ['dam-road']},
  {id: 'everburn', name: 'The Everburn', roads: ['burn-road', 'mall-burn-road']},
  {id: 'dead-mall', name: 'The Dead Mall', roads: ['mall-road']},
].map(point => Object.freeze({...point, roads: Object.freeze(point.roads)})));

export const SAVE_POINT_PLACES = Object.freeze([home, ratchet, ...outpostPoints, ...campPoints,
  ...ROAD_SAVE_POINTS.map(({id, name, roads}) => row(id, name, 18, () => ROAD_NET.road(roads[0]).points.at(-1))),
]);

export function savePointAt(job, player, currentId) {
  let nearest = null, best = Infinity;
  for (const point of SAVE_POINT_PLACES) {
    const position = point.position(job);
    if (!position) continue;
    const current = point.id === currentId;
    const distance = Math.hypot(player.x - position.x, player.z - position.z);
    // Give the point a little extra room on exit so an edge does not count as
    // several arrivals. Use the ground at the player to rule out roofs and tunnels.
    if (distance > point.radius + (current ? 4 : 0) || distance >= best ||
        Math.abs(player.y - scablandsSurfaceHeightAt(player.x, player.z)) > 3) continue;
    if (current) return point;
    nearest = point;
    best = distance;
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
