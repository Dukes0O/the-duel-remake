// The job of being out in the open (docs/story/open-scablands.md, section 14): one step, `roam`, that never completes.
// The player starts on foot at the hearth or near their car at a save point. `open.world` is what the open land's
// parts read and change while the job runs (src/world/open/open-land.js).
import {NIGHT_2_SITES} from '../jobs/night-2-sites.js';
import {worldForProfile} from './open-world.js';
import {mesaTunnelSegments} from '../jobs/day-3-mesa-rule.js';

export const OPEN_ROAM_ID = 'open-roam';

// HOME-GROUND-2: `homeClock` is the laptop's clock in seconds since 1970, read once as the outing opens, only while the
// switch `home-ground` is on; the ground's part takes the time since his last visit from it.
export function openRoamJob(profile, seed = 0, {playerName, homeClock, vehicle, arrival, exileAtArrival, mesaEnabled = false, ...routine} = {}) {
  const world = {...worldForProfile(profile, seed), ...routine};
  if (exileAtArrival) world.open = {...world.open, ...exileAtArrival};
  return {id: OPEN_ROAM_ID, name: 'Out in the open', title: 'Out in the open', seed: world.seed,
    ...(vehicle ? {vehicle} : {}),
    ...(exileAtArrival ? {startsAtOnce: true} : {}),
    ...(mesaEnabled && world.ledger.marks.includes('tunnel-open') ? {groundTunnels: mesaTunnelSegments()} : {}),
    open: {world, dayClock: true, playerName, ...(exileAtArrival && {exileArrival: true}),
      ...(Number.isFinite(homeClock) ? {homeClock} : {})},
    steps: [{kind: 'roam', carStart: arrival?.carStart ?? NIGHT_2_SITES.car,
      footStart: arrival?.footStart ?? {...NIGHT_2_SITES.hearthFront.position, heading: Math.PI}}]};
}
