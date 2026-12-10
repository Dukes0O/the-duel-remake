// HAND-DRIVE-WALK-ROUTE: the hand-drive tool walks on foot to a place, round the shapes the game draws as solid, with the keys a
// player presses (W and the two turn arrows). The game's own walking outlines are asked for through the page, the route is found
// here with the same sweep the fighter's body meets them with (src/collision.js), and each short burst of keys is chosen from the
// fighter's place and facing read back from the page. Kept apart from tools/hand-drive.mjs so tools/test-hand-drive-walk.mjs can
// run all of it against the game's own walking rules.
import {sweepObstacle} from '../src/collision.js';

// The fighter's body and pace (src/onfoot.js FIGHTER_RULES), copied here so a stand-in test can name them.
export const WALK = Object.freeze({
  radius: .34, height: 1.7, metresPerSecond: 4.5, turnRadiansPerSecond: 2.4,
  cell: .5, margins: [.25, .12, 0],
});

// Runs inside the page, so it uses nothing outside itself. Reads where the fighter stands and faces, the place asked for, and
// (when `box` is given as [x0, z0, x1, z1]) the walking solids in that box, as plain numbers.
export function readWalk(app, target, box) {
  const duel = app?.duel, state = duel?.state, fighter = state?.fighter;
  if (!duel || !state?.arena?.worldJob) return {error: 'No world job is running on this page.'};
  if (!state.onFoot || !fighter) return {error: 'The player is not on foot. Walk steps need the fighter.'};
  const world = state.arena.worldJob, step = world.job?.steps?.[world.job.stepIndex] ?? null;
  const pose = {x: fighter.x, y: fighter.y, z: fighter.z, yaw: fighter.yaw, step: step?.id ?? null, paused: !!state.paused};
  let place = null;
  const point = at => (at && Number.isFinite(at.x) && Number.isFinite(at.z) ? {x: at.x, z: at.z} : null);
  if (/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(target)) place = {x: Number(target.split(',')[0]), z: Number(target.split(',')[1])};
  else if (target === 'step') place = point(step?.place?.position ?? step?.place ?? step?.position);
  // The marker is drawn once the game has run a moment on the step; until then the step's own place is the same spot.
  else if (target === 'marker') place = point(state.arena.markers?.[0]) ?? point(step?.place?.position ?? step?.place ?? step?.position);
  else if (target.startsWith('person:')) {
    const wanted = target.slice(7);
    place = point([...(world.storyPeople ?? []), ...(world.solidGrid?.storyPeople ?? [])].find(person => person.id === wanted)?.position);
  }
  if (!place) return {...pose, error: `No place for "${target}": the game has no marker, step place or person of that name now.`};
  const reading = {...pose, target: place};
  if (box) {
    const grid = world.solidGrid, walking = grid?.walking ?? grid;
    if (!walking?.near) return {...reading, error: 'This job has no walking outlines.'};
    reading.solids = walking.near(box[0], box[1], box[2], box[3], 3).map(solid => {
      const plain = {};
      for (const key of Object.keys(solid)) if (['number', 'string', 'boolean'].includes(typeof solid[key])) plain[key] = solid[key];
      return plain;
    });
  }
  return reading;
}
export const readWalkSource = `(${readWalk.toString()})`;

// The body the fighter meets one solid with (src/onfoot.js blockedByScenery), grown by `margin` so a route keeps off corners.
const bodyFor = (solid, margin) => {
  const tall = solid.verticalClearance ? (solid.kind === 'walk-cell' ? 2 : 2.5) : WALK.height;
  return {halfWidth: WALK.radius + margin, halfLength: WALK.radius + margin, height: tall};
};

// Buckets of solids by place, so a sweep asks only the few solids near it.
export function solidIndex(solids, bucket = 6) {
  const buckets = new Map(), key = (i, j) => i * 100003 + j;
  for (const solid of solids) {
    const reach = Math.hypot(solid.halfX ?? 0, solid.halfZ ?? 0) + 1.5;
    for (let i = Math.floor((solid.x - reach) / bucket); i <= Math.floor((solid.x + reach) / bucket); i++)
      for (let j = Math.floor((solid.z - reach) / bucket); j <= Math.floor((solid.z + reach) / bucket); j++) {
        const k = key(i, j);
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(solid);
      }
  }
  return {
    near(a, b) {
      const found = new Set();
      for (let i = Math.floor(Math.min(a.x, b.x) / bucket); i <= Math.floor(Math.max(a.x, b.x) / bucket); i++)
        for (let j = Math.floor(Math.min(a.z, b.z) / bucket); j <= Math.floor(Math.max(a.z, b.z) / bucket); j++)
          for (const solid of buckets.get(key(i, j)) ?? []) found.add(solid);
      return found;
    },
  };
}

// True when the fighter's body, grown by `margin`, cannot go from a to b (or stand at a, when a is b) at height y.
export function blocked(index, a, b, y, margin) {
  const from = {x: a.x, y, z: a.z}, to = {x: b.x, y, z: b.z};
  for (const solid of index.near(from, to))
    if (sweepObstacle(from, to, solid, 0, bodyFor(solid, margin))) return true;
  return false;
}

const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

// A route from `from` to within `arrive` metres of `to`, as points to walk through. A search over cells of half a metre, each
// move checked by the fighter's own sweep, then pulled straight where the way is clear. A wider margin is tried first and the
// true body last, so a doorway only the true body fits is still found. Returns {points, margin} or {points: null, closest}.
export function planWalk({from, to, solids, y = from.y ?? 0, arrive = 1.2, pad = 30, maxCells = 400000}) {
  const index = solidIndex(solids);
  const x0 = Math.min(from.x, to.x) - pad, z0 = Math.min(from.z, to.z) - pad;
  const x1 = Math.max(from.x, to.x) + pad, z1 = Math.max(from.z, to.z) + pad;
  const cell = WALK.cell, cols = Math.ceil((x1 - x0) / cell) + 1, rows = Math.ceil((z1 - z0) / cell) + 1;
  if (cols * rows > maxCells) return {points: null, closest: from, why: 'the way is too long to search (' + Math.round(Math.hypot(to.x - from.x, to.z - from.z)) + ' m)'};
  const at = (i, j) => ({x: x0 + i * cell, z: z0 + j * cell});
  const straight = Math.hypot(to.x - from.x, to.z - from.z);
  let closest = from;
  for (const margin of WALK.margins) {
    const start = {i: Math.round((from.x - x0) / cell), j: Math.round((from.z - z0) / cell)};
    const free = new Map();
    const open = (i, j) => {
      const k = j * cols + i;
      if (!free.has(k)) free.set(k, i >= 0 && j >= 0 && i < cols && j < rows && !blocked(index, at(i, j), at(i, j), y, margin));
      return free.get(k);
    };
    const best = new Map([[start.j * cols + start.i, 0]]), came = new Map(), heap = [{...start, f: 0, g: 0}];
    const push = node => { heap.push(node); let n = heap.length - 1; while (n > 0) { const p = (n - 1) >> 1; if (heap[p].f <= heap[n].f) break; [heap[p], heap[n]] = [heap[n], heap[p]]; n = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let n = 0; for (;;) { let m = n; const l = 2 * n + 1, r = l + 1; if (l < heap.length && heap[l].f < heap[m].f) m = l; if (r < heap.length && heap[r].f < heap[m].f) m = r; if (m === n) break; [heap[m], heap[n]] = [heap[n], heap[m]]; n = m; } } return top; };
    const octile = (p, q) => { const dx = Math.abs(p.x - q.x), dz = Math.abs(p.z - q.z); return Math.max(dx, dz) + .414 * Math.min(dx, dz); };
    let goal = null, nearest = {d: Infinity, node: start};
    while (heap.length) {
      const node = pop(), here = at(node.i, node.j), k = node.j * cols + node.i;
      if (node.g > best.get(k)) continue;
      const d = Math.hypot(here.x - to.x, here.z - to.z);
      if (d < nearest.d) nearest = {d, node};
      if (d <= arrive) { goal = node; break; }
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const i = node.i + di, j = node.j + dj;
        if (!open(i, j)) continue;
        const step = node.g + (di && dj ? 1.414 : 1) * cell, nk = j * cols + i;
        if (best.has(nk) && best.get(nk) <= step) continue;
        if (di && dj && (!open(node.i + di, node.j) || !open(node.i, node.j + dj))) continue;
        if (blocked(index, here, at(i, j), y, margin)) continue;
        best.set(nk, step); came.set(nk, k);
        push({i, j, g: step, f: step + octile(at(i, j), to)});
      }
    }
    if (!goal) { const reached = at(nearest.node.i, nearest.node.j); if (nearest.d < Math.hypot(closest.x - to.x, closest.z - to.z)) closest = reached; continue; }
    // Back along the way it came, then pulled straight wherever the body clears.
    const cells = [];
    for (let k = goal.j * cols + goal.i; k !== undefined; k = came.get(k)) cells.push(at(k % cols, Math.floor(k / cols)));
    cells.reverse();
    const route = [{x: from.x, z: from.z}, ...cells.slice(1)];
    const points = [route[0]];
    let anchor = 0;
    while (anchor < route.length - 1) {
      let far = route.length - 1;
      while (far > anchor + 1 && blocked(index, route[anchor], route[far], y, margin)) far--;
      points.push(route[far]); anchor = far;
    }
    return {points, margin, straight, cells: cells.length};
  }
  return {points: null, closest, why: 'every way is closed by a drawn shape'};
}

// The next burst of keys for a fighter at `pose` heading for `point`: a turn when it faces away, else a stretch of walking.
// Turning is by its own taps because a turn and a walk together bend the line. Returns {keys, ms, error}.
export function nextBurst(pose, point, {leg = 600} = {}) {
  const dx = point.x - pose.x, dz = point.z - pose.z, distance = Math.hypot(dx, dz);
  // The fighter faces (sin yaw, cos yaw), and the left arrow raises the yaw.
  const error = wrap(Math.atan2(dx, dz) - pose.yaw);
  if (Math.abs(error) > .09 && distance > .5) {
    const ms = Math.min(700, Math.max(40, Math.round(Math.abs(error) / WALK.turnRadiansPerSecond * 1000)));
    return {keys: [error > 0 ? 'ArrowLeft' : 'ArrowRight'], ms, error};
  }
  return {keys: ['KeyW'], ms: Math.min(leg, Math.max(100, Math.round(distance / WALK.metresPerSecond * 1000))), error};
}

// Drops the points already passed: the route from the first leg the fighter is still beside (within 1.5 m of it), then the next
// point too once it is reached. The last point is always kept to stop on.
export function trimRoute(points, pose, reached = .7) {
  const apart = (a, b) => {
    const dx = b.x - a.x, dz = b.z - a.z, along = dx * dx + dz * dz ? Math.max(0, Math.min(1, ((pose.x - a.x) * dx + (pose.z - a.z) * dz) / (dx * dx + dz * dz))) : 0;
    return Math.hypot(pose.x - (a.x + dx * along), pose.z - (a.z + dz * along));
  };
  let leg = 0;
  if (points.length > 1) {
    const near = points.slice(1).findIndex((point, i) => apart(points[i], point) <= 1.5);
    leg = near >= 0 ? near : points.slice(1).reduce((best, point, i) => (apart(points[i], point) < apart(points[best], points[best + 1]) ? i : best), 0);
  }
  const rest = points.length > 1 ? points.slice(leg + 1) : points.slice();
  while (rest.length > 1 && Math.hypot(rest[0].x - pose.x, rest[0].z - pose.z) <= reached) rest.shift();
  return rest;
}

export const bounds = (a, b, pad = 30) => [Math.min(a.x, b.x) - pad, Math.min(a.z, b.z) - pad, Math.max(a.x, b.x) + pad, Math.max(a.z, b.z) + pad];
