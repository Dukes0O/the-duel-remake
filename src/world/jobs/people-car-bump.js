import {sweepObstacle} from '../../collision.js';
import {scablandsActorHeightAt} from '../scablands-ground.js';
import {FOOT_GRADE} from '../scablands-movers.js';
import {isTownEnemy} from './night-1-walk.js';
import {canHarmOwnPerson, PEOPLE_HARM_RULE} from './people-harm.js';

function roomBesideCar(person, grid, start, end, heading, body) {
  const from = person.position, radius = person.radius;
  const right = {x: Math.cos(heading), z: -Math.sin(heading)};
  const across = p => (p.x - start.x) * right.x + (p.z - start.z) * right.z;
  const endAcross = across(end), at = across(from);
  const clearance = body.halfWidth + radius + .35;
  const sides = [Math.min(0, endAcross) - clearance - at, Math.max(0, endAcross) + clearance - at];
  sides.sort((a, b) => Math.abs(a) - Math.abs(b));
  const shell = {halfWidth: radius, halfLength: radius, height: person.height};
  for (const along of [0, .9, -.9, 1.8, -1.8]) {
    for (const side of sides) {
      const x = from.x + right.x * side - right.z * along;
      const z = from.z + right.z * side + right.x * along;
      const floor = grid.floorAt?.(x,z,from.y);
      const to = {x, z, y: Math.max(floor ?? -Infinity, scablandsActorHeightAt(x,z,from.y))};
      if (Math.abs(to.y - from.y) > FOOT_GRADE * Math.hypot(side,along)) continue;
      const blocked = grid.near(from.x,from.z,x,z,radius).some(solid =>
        solid.id !== person.id && solid.ownerId !== person.id && sweepObstacle(from,to,solid,0,shell));
      if (!blocked) return to;
    }
  }
  return null;
}

// A pressed accelerator is one contact until the car clears the original body.
export function clearPassedBumps(contacts, position, heading, body) {
  for (const [id, solid] of contacts) {
    if (!sweepObstacle(position,position,solid,heading,body)) contacts.delete(id);
  }
}

export function bumpStoryPerson(duel, car, solid, start, end, heading, body, impactMph) {
  const world = duel.state.arena?.worldJob;
  if (!world?.peopleHarmOn || world.settled ||
      isTownEnemy(solid.id) || (car === duel.state && car.onFoot) ||
      Math.hypot(end.x-start.x, end.z-start.z) < .00001) return false;
  // An earlier body in this sweep can rebuild the grid. Match the live body by
  // ID and position so a second citizen can yield in that same physics step.
  const person = world.storyPeople?.find(actor => actor.id === solid.id &&
    actor.position.x === solid.x && actor.position.z === solid.z && actor.position.y === solid.y);
  if (!person || person.dead || !canHarmOwnPerson(person)) return false;
  const grid = world.solidGrid.walking ?? world.solidGrid;
  const position = roomBesideCar(person,grid,start,end,heading,body);
  if (!position) return false;

  const before = person.position;
  person.position = position;
  // A bump moves the person. A parked handcart and anyone seated on it stay
  // in place. The usual pushing action drives the cart on the next walking leg.
  if (person.seat === 'handcart') {
    delete person.seat;
    person.action = 'stand';
  }
  const routine = world.open?.parts.people?.cast.find(actor => actor.id === person.id);
  if (routine) routine.position = {...position};
  if (world.fixedOpenPeople?.some(actor => actor.id === person.id))
    world.fixedOpenPeople = world.fixedOpenPeople.map(actor => actor.id === person.id ? {...actor,position} : actor);
  world.solidGrid.setStoryPeople(world.storyPeople);

  const byCar = world.carBumpContacts ??= new WeakMap();
  let contacts = byCar.get(car);
  if (!contacts) byCar.set(car, contacts = new Map());
  if (contacts.has(person.id)) return true;
  contacts.set(person.id, solid);
  const signedSide = (position.x-before.x)*Math.cos(person.yaw) - (position.z-before.z)*Math.sin(person.yaw);
  person.carBump = {at:duel.state.stageTimeSec, side:Math.sign(signedSide) || 1};

  const {thresholdMph, damagePerMph, maxDamage, retainedSpeed} = PEOPLE_HARM_RULE.carBump;
  const damage = car === duel.state && impactMph > thresholdMph
    ? Math.min(maxDamage, Math.ceil((impactMph-thresholdMph)*damagePerMph)) : 0;
  car.speedMph *= retainedSpeed;
  duel.emit({personBumped:{personId:person.id, from:{...before}, position:{...position}, impactMph},
    arenaTell:{id:person.id,cue:'fight.boof',position:{...before},seconds:0},
    ...(damage && {personInjured:{personId:person.id,cause:'bump',item:'car',damage,
      position:{...before},at:duel.state.stageTimeSec}})});
  return true;
}
