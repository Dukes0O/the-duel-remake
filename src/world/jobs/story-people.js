import {PROFILES} from '../cast.js';

// Night 2's positions belong to the world job. The renderer can turn a head
// during a conversation while these paths and every other job clock are still.
// Tin Town’s off-switch cast has work and rest poses.
export const TIN_TASKS = Object.freeze({
  odessa: ['weld', 'inspect', 'carry'],
  moss: ['scrub', 'carry-bucket', 'sit'],
  'tin-cook': ['cook', 'haul-sack', 'sit', 'sleep'],
  'tin-porter': ['cook', 'haul-sack', 'sit', 'sleep'],
  'tin-child': ['cook', 'haul-sack', 'sit', 'sleep'],
});

export const STORY_FIGURES = Object.freeze(Object.fromEntries(PROFILES.map(
  ([id, asset, height, width, pace, family], index) => {
    // The new shoulders carry their width in the mesh. Keep the previous clearance on paths.
    const formerSpan = {clinker:1.11 * height, dot:1.05 * height, odessa:1.24 * height,
      rook:1.11 * 1.85, wren:.88 * 1.58};
    const radius = .4 * (formerSpan[id] ?? width * height) / 1.7;
    return [id, Object.freeze({asset, height, width, pace, radius, index, family})];
  }
)));

// From the gate, Rell occupies the open front of the group. Wim can look
// round her coat, Dace stands towards the hearth side, and the carts have
// room to come between the clusters behind. +z is the group's facing.
const GATE_OFFSETS = [
  [0, .4, 0], [1.35, -.8, -.27], [-.56, -.37, .22],
  [-1.85, -1.52, .43], [-3.43, -2.25, .67], [.72, -1.91, -.12],
  [2.65, -1.66, -.47], [3.51, -2.88, -.73], [-2.54, -3.05, .37],
  [-1.07, -3.87, .11], [2.02, -4.43, -.35],
];

export const HANDCART = Object.freeze({width:.83, length:1.18, axleAhead:1.15, wheelRadius:.34, shaftBack:-.81, bedHeight:.509});
const CARTERS = new Set(['walker-1','walker-3','walker-6','walker-8']);

function placeCart(person) {
  const at = person.position;
  const cart = person.cart ??= {travel:0};
  cart.x = at.x + Math.sin(person.yaw) * HANDCART.axleAhead;
  cart.y = at.y;
  cart.z = at.z + Math.cos(person.yaw) * HANDCART.axleAhead;
  cart.yaw = person.yaw;
}

export function walkerGroupAt(origin, yaw, heightAt = () => origin.y) {
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  return GATE_OFFSETS.map(([east, forward, turn], index) => {
    const x = origin.x + east * cos + forward * sin;
    const z = origin.z - east * sin + forward * cos;
    const id = PROFILES[index][0];
    return {id, position: {x, y: heightAt(x, z), z}, yaw: yaw + turn, cart:CARTERS.has(id)};
  });
}

// PEOPLE-WALK-NATURAL: a number from 0 to 1 that is always the same for one person (`id`) and one use (`use`), so each
// person keeps a way of walking of the person's own. `walkOffset` is where in the step the person sets off against
// others told to walk at the same moment: spread over the cast by the golden ratio (so people near each other in the
// cast, who are often in one group, are far apart in the step), with a little of the person's own. Its first half
// leads with the right foot and its second with the left; within each half it sets how long the person waits.
export function personNumber(id, use = 0) {
  let h = 2166136261 ^ Math.imul(use + 1, 2654435761);
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// PEOPLE-WALK-NATURAL: a person told to walk from standing waits a beat of the person's own (up to `wait` seconds) and
// gathers pace over `gather` seconds, and slows over the last `slow` metres of a path that ends, to `least` of the pace
// at its end. Only a walk on the person's own pace: a run, a pace shared with another (two carrying one windscreen),
// a cart, a tied line and a path that loops keep their timing.
export const WALK_EASE = Object.freeze({wait: .45, gather: .5, slow: .7, least: .35});
export function walkOffset(person) {
  const k = STORY_FIGURES[person.figure ?? person.id]?.index ?? 0, v = k * .618034 + .15 * personNumber(person.id, 4);
  return v - Math.floor(v);
}
const EASED = new Set(['walk', 'carry-lamp']);
function walkEase(person, dt) {
  if (!EASED.has(person.action) || person.pace != null || person.loop || person.action === 'push-cart') return 1;
  person.going = (person.going ?? 0) + Math.max(0, dt);
  const since = person.going - WALK_EASE.wait * (2 * walkOffset(person) % 1);
  let factor = since <= 0 ? 0 : Math.min(1, .3 + .7 * since / WALK_EASE.gather);
  // `beyond`: metres the person still has to walk past this path's end, for a walk moved one leg at a time.
  let left = person.beyond ?? 0, from = person.position;
  for (let k = person.nextPoint; k < person.path.length; k++) {
    left += Math.hypot(person.path[k].x - from.x, person.path[k].z - from.z);
    from = person.path[k];
  }
  return factor * (WALK_EASE.least + (1 - WALK_EASE.least) * Math.min(1, left / WALK_EASE.slow));
}

const PACE_FACTOR = {walk:1, run:3.15, 'push-cart':.72, 'walk-tied':.74, 'carry-lamp':1};
const MOVING = new Set([...Object.keys(PACE_FACTOR), 'carry-frame']);
const RESTING = new Set(['stand', 'sit', 'sleep', 'hoe', 'hands-on-hips', 'lookout', 'hold-ledger', 'point', 'show-hands', 'wave']);
const GROWERS = ['grower-1', 'grower-2', 'grower-3'];
const TASK_CAST = {
  hoe:GROWERS, 'walk-tied':GROWERS, 'carry-frame':GROWERS,
  'carry-lamp':['road-rat-lamp'], lookout:['road-rat-lookout'],
  'hold-ledger':['sump'], 'hands-on-hips':['marigold'],
};

export function createStoryPeople(placements) {
  const cast = [], ids = new Set();
  for (const {id, figure = id, position, yaw = 0, action = 'stand', path, cart, seat, pace, framePartner, loop, wrap, lookAt, watch} of placements) {
    if (!Object.hasOwn(STORY_FIGURES, figure) || ids.has(id))
      throw new Error('Unknown or repeated story figure: ' + id);
    if (![position?.x, position?.y, position?.z, yaw].every(Number.isFinite))
      throw new TypeError('A story figure needs a ground position and heading: ' + id);
    ids.add(id);
    const {height, radius} = STORY_FIGURES[figure];
    const person = {id, position: {...position}, height, radius, yaw, distance: 0, action: 'stand', seat, pace};
    if (figure !== id) person.figure = figure;
    if (framePartner) person.framePartner = framePartner;
    // A blanket over the shoulders (src/world/story-wrap.js names the colours), for someone who stands still and listens.
    if (typeof wrap === 'string') person.wrap = wrap;
    // Standing a watch (the line of families on Night 5): the view gives a pole or a pan in place of bedding, held
    // ready on the fence ('fence') or lowered afterwards ('ease').
    if (watch === 'fence' || watch === 'ease') person.watch = watch;
    // A place this person keeps looking at whoever speaks: the head turns to it and the body stays as placed (Bo looks
    // at the player's car and not at the person speaking, PEOPLE-REBUILD-LATER-NIGHTS).
    if (Number.isFinite(lookAt?.x) && Number.isFinite(lookAt?.z)) person.lookAt = {x: lookAt.x, z: lookAt.z};
    if (cart) placeCart(person);
    setStoryPersonAction(person, action, path, loop);
    cast.push(person);
  }
  return cast;
}

export function setStoryPersonAction(person, action, path = [], loop = false) {
  if (!MOVING.has(action) && !RESTING.has(action) && !TIN_TASKS[person.id]?.includes(action)) throw new Error('Unknown story action: ' + action);
  if (Object.hasOwn(TASK_CAST, action) && !TASK_CAST[action].includes(person.figure ?? person.id))
    throw new Error(person.id + ' has no pose for ' + action);
  if (MOVING.has(action) && (!path.length || !path.every(p => Number.isFinite(p.x) && Number.isFinite(p.z))))
    throw new Error('A moving story figure needs a path in metres.');
  if (action === 'push-cart') placeCart(person);
  person.action = action;
  person.path = MOVING.has(action) ? path : [];
  person.nextPoint = 0;
  // OPEN-ROAM: a loop needs at least two distinct horizontal points.
  if (loop && person.path.some(point => point.x !== path[0].x || point.z !== path[0].z)) person.loop = true;
  else delete person.loop;
}

// Return whether any solid changed position. A standing crowd requires no
// grid rebuild. Consuming the unspent distance at corners keeps pace and
// arrival independent of how the game's steps divide the path.
export function advanceStoryPeople(cast, dt, heightAt, stunnedId) {
  let moved = false;
  for (const person of cast) {
    if (!MOVING.has(person.action)) delete person.going;
    if (person.id === stunnedId || person.care || !MOVING.has(person.action)) continue;
    // Both ends of a windscreen travel at one pace.
    const usual = STORY_FIGURES[person.figure ?? person.id].pace;
    const speed = person.pace ?? (person.action === 'carry-frame' ? .92 : usual * PACE_FACTOR[person.action]);
    let remaining = Math.max(0, dt) * speed * walkEase(person, dt);
    while (remaining > 0 && person.nextPoint < person.path.length) {
      const at = person.position, goal = person.path[person.nextPoint];
      const dx = goal.x - at.x, dz = goal.z - at.z, length = Math.hypot(dx, dz);
      if (length === 0) {
        person.nextPoint++;
        if (person.loop && person.nextPoint === person.path.length) person.nextPoint = 0;
        continue;
      }
      const step = Math.min(length, remaining);
      at.x += dx * step / length;
      at.z += dz * step / length;
      at.y = heightAt(at.x, at.z, at.y);
      person.yaw = Math.atan2(dx, dz);
      person.distance += step;
      if (person.action === 'push-cart') {
        placeCart(person);
        person.cart.travel += step;
      }
      remaining -= step;
      if (step === length) person.nextPoint++;
      moved = true;
      if (person.loop && person.nextPoint === person.path.length) person.nextPoint = 0;
    }
    if (person.nextPoint === person.path.length) setStoryPersonAction(person, 'stand');
  }
  return moved;
}

const shortTurn = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
export function attendTo(person, facing, target, dt) {
  const awake = person.action !== 'sleep';
  const hasTarget = awake && target && Math.hypot(target.x - person.position.x, target.z - person.position.z) > .001;
  const look = hasTarget ? Math.atan2(target.x - person.position.x, target.z - person.position.z) : person.yaw;
  const body = hasTarget && person.action === 'stand' && !person.lookAt ? look : person.yaw;
  const maxTurn = 4 * Math.max(0, dt);
  facing.yaw += Math.max(-maxTurn, Math.min(maxTurn, shortTurn(body - facing.yaw)));
  const desiredHead = Math.max(-.84, Math.min(.84, shortTurn(look - facing.yaw)));
  facing.headYaw += Math.max(-maxTurn * 1.8, Math.min(maxTurn * 1.8, desiredHead - facing.headYaw));
}
