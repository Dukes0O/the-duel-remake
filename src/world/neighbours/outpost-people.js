import {campWaypoint} from '../camp-route.js';
import {scablandsSurfaceHeightAt} from '../scablands-ground.js';
import {advanceStoryPeople, setStoryPersonAction} from '../jobs/story-people.js';

// A person steps aside when a car is this close to them (metres), and goes back once it is this far away.
export const OUTPOST_STEP_ASIDE = Object.freeze({near: 9, clear: 22});
// What each person is doing, in the picture only. `person` is a story-cast record; `plan` is the outpost's placed person.
export function personBrain(plan, person) {
  return {plan, person, home: plan.home, aside: plan.aside, wander: plan.wander, next: 1, wait: 0, away: false};
}

export function thinkPerson(brain, viewer, dt) {
  const {person, plan} = brain, at = person.position;
  const near = viewer ? Math.hypot(viewer.x - at.x, viewer.z - at.z) : Infinity;
  const homeNear = viewer ? Math.hypot(viewer.x - brain.home.x, viewer.z - brain.home.z) : Infinity;
  // A car close by: walk to the aside spot, whatever else was going on.
  if (brain.aside && !brain.away && near < OUTPOST_STEP_ASIDE.near) {
    brain.away = true;
    setStoryPersonAction(person, 'walk', [brain.aside]);
    return;
  }
  if (brain.away) {
    if (person.action === 'stand' && homeNear > OUTPOST_STEP_ASIDE.clear) {
      brain.away = false;
      setStoryPersonAction(person, 'walk', [brain.wander ? brain.wander[brain.next % brain.wander.length] : brain.home]);
    }
    return;
  }
  if (person.action !== 'stand') return;
  if (brain.wander) {
    brain.wait -= dt;
    if (brain.wait > 0) return;
    brain.wait = 2 + (brain.next % 3) * 1.5;
    setStoryPersonAction(person, 'walk', [brain.wander[brain.next % brain.wander.length]]);
    brain.next++;
  } else if (Math.hypot(at.x - brain.home.x, at.z - brain.home.z) < .05 && Math.abs(person.yaw - plan.yaw) > 1e-3) {
    person.yaw = plan.yaw;
  }
}


const brains = new WeakMap();
const groundAt = (x,z) => scablandsSurfaceHeightAt(x,z);

export function advanceOutpostCast(cast, post, grid, viewer, dt) {
  const budget = {left:48};
  const scenery = {near:(...args)=>grid.movers.walking.near(...args).filter(s=>s.kind !== 'person')};
  for (const [i, actor] of cast.entries()) {
    if (!brains.has(actor)) brains.set(actor,personBrain(post.people[i],actor));
    if (grid.walkPose(actor.id)) continue;
    thinkPerson(brains.get(actor),viewer,dt);
    if (actor.action !== 'walk') continue;
    const goal = actor.path[actor.nextPoint];
    const next = grid.movers.walking ? campWaypoint(actor,goal,scenery,post,actor,budget) : goal;
    if (next === goal) {
      advanceStoryPeople([actor],dt,groundAt);
    } else if (next !== actor.position) {
      // Advance the same body at its normal pace without completing the outing
      // when it reaches an intermediate turn around a building.
      // The leg carries the walk's time and what is left of it past the turn, so the person sets off and slows once.
      let beyond = 0, from = next;
      for (let k = actor.nextPoint; k < actor.path.length; k++) {
        beyond += Math.hypot(actor.path[k].x - from.x, actor.path[k].z - from.z);
        from = actor.path[k];
      }
      const leg = {...actor,path:[next],nextPoint:0,beyond};
      advanceStoryPeople([leg],dt,groundAt);
      actor.yaw = leg.yaw;
      actor.distance = leg.distance;
      actor.going = leg.going;
    }
  }
}
