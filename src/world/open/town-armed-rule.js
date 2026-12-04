import {sweepObstacle} from '../../collision.js';
import {scablandsActorHeightAt} from '../scablands-ground.js';

const WARNING_CUE = 'open.encounter.leave';
// Use the on-foot slope limit so stepping back cannot put a person up or down ground they could not walk.
const MAX_RETREAT_GRADE = Math.tan(40 * Math.PI / 180);
// Keep a reaction while the player is near enough to see the end of the step back.
export const ARMED_RETREAT_RANGE = 17;

export function armedRetreat(person, feet, grid) {
  const from = person.position ?? person.target;
  const yaw = from.x === feet.x && from.z === feet.z
    ? person.yaw ?? from.yaw ?? 0 : Math.atan2(feet.x - from.x, feet.z - from.z);
  const distance = 1.25;
  const x = from.x - distance * Math.sin(yaw), z = from.z - distance * Math.cos(yaw);
  const startHeight = scablandsActorHeightAt(from.x, from.z, from.y);
  const rise = scablandsActorHeightAt(x, z, from.y) - startHeight;
  const target = {x, y: (from.y ?? startHeight) + rise, z, yaw, task: 'stand'};
  const walking = grid?.walking ?? grid;
  const radius = person.radius ?? .4;
  const body = {halfWidth: radius, halfLength: radius, height: person.height ?? 1.7};
  const solids = walking?.near(from.x, from.z, x, z, radius) ?? [];
  const blocked = Math.abs(rise) > distance * MAX_RETREAT_GRADE ||
    solids.some(solid => solid.id !== person.id && sweepObstacle(from, target, solid, 0, body));
  return blocked ? {...from, yaw, task: 'stand', blocked: true} : target;
}

export function armedWarning(town, speaker, warned, requests, events) {
  if (warned.has(speaker)) return;
  warned.add(speaker);
  requests.push({type: 'say', lineId: town + '/armed/' + speaker, speaker, text: 'Please put that weapon away.'});
  events.push({type: 'homeCue', cue: WARNING_CUE});
}

export function armedTradeRefusal(town, speaker, requests, events) {
  requests.push({type: 'say', lineId: town + '/armed-trade/' + speaker, speaker,
    text: 'I will trade with you when you put that weapon away.'});
  if (events) events.push({type: 'homeCue', cue: WARNING_CUE});
  else requests.push({type: 'shedCue', cue: WARNING_CUE});
}
