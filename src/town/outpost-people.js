import {setStoryPersonAction} from '../world/jobs/story-people.js';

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

