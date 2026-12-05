import {groundPoint as point} from '../../src/world/open/home-rule.js';

export const laneRefusalStand = point(10.5, 5.8);

function frontPanel(i, via = []) {
  return {stand: point(i + .5, .8), yaw: Math.PI, piece: {kind: 'panel', i, j: 0, axis: 'x'}, via};
}

export const homeFenceRing = [
  ...Array.from({length: 8}, (_, i) => frontPanel(i)),
  // Both open leaves swing 3.6 m into the plot. Walk behind their tips
  // between the last panel on the west and the first panel on the east.
  frontPanel(12, [point(7.5, 2.3), point(12.5, 2.3)]),
  ...Array.from({length: 7}, (_, n) => frontPanel(n + 13)),
  ...Array.from({length: 20}, (_, j) => ({stand: point(19.2, j + .5), yaw: Math.PI / 2, piece: {kind: 'panel', i: 20, j, axis: 'z'}})),
  ...Array.from({length: 20}, (_, i) => ({stand: point(i + .5, 19.2), yaw: 0, piece: {kind: 'panel', i, j: 20, axis: 'x'}})).reverse(),
  ...Array.from({length: 20}, (_, j) => ({stand: point(.8, j + .5), yaw: -Math.PI / 2, piece: {kind: 'panel', i: 0, j, axis: 'z'}})).reverse(),
];

// W is held by the caller. The browser serialises this function into the QA page.
export function walkToHomeTarget(target, within, limitSeconds = 40, app = window.__qaApp) {
  const {fighter, arena} = app.duel.state;
  const where = () => typeof target === 'string'
    ? arena.worldJob.storyPeople.find(person => person.id === target).position : target;
  for (let t = 0; t < limitSeconds; t += .05) {
    const to = where(), distance = Math.hypot(to.x - fighter.x, to.z - fighter.z);
    if (distance <= within) return distance;
    fighter.yaw = Math.atan2(to.x - fighter.x, to.z - fighter.z);
    app.advance(Math.min(.05, Math.max(.01, (distance - within) / 9)));
  }
  const to = where();
  return Math.hypot(to.x - fighter.x, to.z - fighter.z);
}
