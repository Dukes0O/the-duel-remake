import {canHarmOwnPerson, harmPersonId, personCondition} from './people-harm.js';
import {STORY_FIGURES} from './story-people.js';
import {NIGHT_2_SITES} from './night-2-sites.js';
import {WALL_TOWN, WALL_TOWN_FIRES} from '../open/content/wall-town.js';
import {createRoutineRouteStep, followRoutine} from '../open/routine-rule.js';
import {armedRetreat} from '../open/town-armed-rule.js';
import {scablandsActorHeightAt} from '../scablands-ground.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const hearth = NIGHT_2_SITES.hearthApproach.position;

export function isAuthoredAppointment(person, step) {
  return personCondition(null, person, 1).kind === 'main' || step?.scene?.lines?.some(line => line.speaker === person.id) ||
    !!(person.cart || person.framePartner);
}

export function careSite(person, town) {
  const {position, id} = person;
  const x = position.x - (town?.origin.x ?? 0), z = position.z - (town?.origin.z ?? 0);
  if (town && x >= WALL_TOWN.west && x <= WALL_TOWN.east && z >= WALL_TOWN.north && z <= WALL_TOWN.south) {
    let nearest, distance = Infinity;
    for (const fire of WALL_TOWN_FIRES) {
      const x = town.origin.x + fire.x, z = town.origin.z + fire.z;
      const here = {x, z: z + fire.approachSouth, y: scablandsActorHeightAt(x, z + fire.approachSouth, town.floor)};
      const d = gap(position, {x, z});
      if (d >= distance) continue;
      nearest = {position: here, tendedBy: id === fire.caregiver ? fire.alternate : fire.caregiver};
      distance = d;
    }
    return nearest;
  }
  return {position: hearth, tendedBy: id === 'auntie-solder' ? 'dot' : 'auntie-solder'};
}

export function stepPeopleCare(cast, previous, harm, night, player, dt,
    {town, grid, car, callDot = false, isAppointment = () => false, routeStep = createRoutineRouteStep(0)} = {}) {
  const byId = new Map(previous.map(person => [harmPersonId(person), person]));
  const cared = [], tending = new Map();
  for (const person of cast) {
    if (!canHarmOwnPerson(person)) {
      cared.push(person);
      continue;
    }
    const condition = personCondition(harm, person, night);
    if (condition.dead) continue;
    const {health, maxHealth, injured, bandaged} = condition;
    const status = {health, maxHealth, injured, bandaged, care: null, tendedBy: null};
    if (!injured) {
      cared.push({...person, ...status});
      continue;
    }

    // A story position remains available even when the arriving character needs treatment.
    const carried = byId.get(condition.id);
    const site = carried?.care?.site ?? careSite(person, town);
    if (isAppointment(person)) {
      cared.push({...person, ...status, bandaged: true, tendedBy: site.tendedBy});
      continue;
    }
    const preserved = carried?.care ? carried : person;
    const retreat = carried?.care?.retreat ?? (player ? armedRetreat(preserved, player, grid) : preserved.position);
    const fled = carried?.care?.fled || retreat.blocked || gap(preserved.position, retreat) <= .25;
    const target = fled ? site.position : retreat;
    const arrived = fled && gap(preserved.position, target) <= 1.2 && Math.abs(preserved.position.y - target.y) <= 1.25;
    if (arrived) {
      if (!tending.has(site.tendedBy)) tending.set(site.tendedBy, preserved.position);
      cared.push({...preserved, ...status, care: {site, retreat, fled}, action: 'sit', task: 'sit', bandaged: true,
        tendedBy: site.tendedBy});
      continue;
    }
    const from = preserved.position;
    const routeGrid = grid?.movers?.walking ?? grid?.walking ?? grid;
    const next = followRoutine({...preserved, distance: preserved.distance ?? 0},
      {...target, task: 'stand', travelTask: 'run'}, dt, {
        pace: fled ? 2.65 : 3.6, radius: preserved.radius, car, grid, routeStep, routeGrid, routeExact: true,
        returnBounds: [{x: Math.min(from.x, target.x) - 9, z: Math.min(from.z, target.z) - 9},
          {x: Math.max(from.x, target.x) + 9, z: Math.max(from.z, target.z) + 9}],
      });
    cared.push({...next, ...status, care: {site, retreat, fled}, action: next.task});
  }
  if (!tending.size) return cared;
  if (callDot && tending.has('dot')) {
    const index = cared.findIndex(person => person.id === 'dot');
    const dot = cared[index];
    if (!dot || !isAppointment(dot)) {
      const previousDot = byId.get('dot');
      // During free roam Dot comes out at the hearth. An active scene can keep her at the diner.
      if (!previousDot || gap(previousDot.position, hearth) > 18) {
        const {height, radius} = STORY_FIGURES.dot;
        const x = hearth.x, z = hearth.z + 5;
        const position = {x, z, y: scablandsActorHeightAt(x, z, hearth.y)};
        const condition = personCondition(harm, {id: 'dot'}, night);
        const relief = {...dot, id: 'dot', figure: 'dot', position, height, radius, distance: 0, yaw: Math.PI,
          task: 'stand', action: 'stand', ...condition};
        if (index < 0) cared.push(relief);
        else cared[index] = relief;
      }
    }
  }
  return cared.map(person => {
    const patient = tending.get(person.id);
    if (!patient || person.injured || isAppointment(person)) return person;
    const previous = byId.get(person.id);
    const position = previous && !(person.id === 'dot' && callDot && gap(previous.position, hearth) > 18)
      ? previous.position : person.position;
    const yaw = Math.atan2(patient.x - position.x, patient.z - position.z);
    const target = {...patient, x: patient.x - Math.sin(yaw) * 1.25, z: patient.z - Math.cos(yaw) * 1.25,
      task: 'stand', yaw};
    const next = followRoutine({...person, position}, target, dt, {pace: 2.4, radius: person.radius, car, grid, routeStep});
    return {...next, action: next.task};
  });
}
