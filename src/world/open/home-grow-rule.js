// Growth uses the same grid, salvage, crew clock and fence rules as the earlier steps.
import {makeRng} from '../../rng.js';
import {LAND} from '../scablands-names.js';
import {distanceToNet, ROAD_HALF_WIDTH} from '../scablands-road.js';
import {SCABLANDS_SOLIDS} from '../scablands-solids.js';
import {vaneCanGrow} from './home-vane-rule.js';
import {canBorrowDigger, fenceClosed, groundPoint, toGrid} from './home-rule.js';
import {homeBounds, stripBounds, workingBounds, outerLine, HOME_SIDES, GROW_PANEL_COST, GROW_SECONDS} from './content/home-bounds.js';

export const GROW_WORDS = Object.freeze({
  mark: 'Walk the whole outer line, six metres beyond your fence. The stakes will mark it.',
  clear: 'Borrow the digger and clear each patch along the marked strip.',
  move: 'Pick up this side of the fence and hammer it up on the new line. The short ends need six new panels.',
  first: "Every bit of this was somebody's once. Now it's your yard. Keep what's useful.",
  done: 'The fence is closed again. The new strip is your ground.',
});
const horizontal = side => ['north', 'south'].includes(side);
export function growthPatches(home) {
  const job = home.growth?.job;
  if (!job) return [];
  const b = stripBounds(home), count = horizontal(job.side) ? b.i1 - b.i0 : b.j1 - b.j0;
  const rng = makeRng(job.seed), wreck = rng.int(0, count - 1);
  return Array.from({length: count}, (_, n) => ({n, kind: n === wreck ? 'wreckage' : rng.pick(['rubble', 'scrub']),
    ...groundPoint(horizontal(job.side) ? b.i0 + n + .5 : (b.i0 + b.i1) / 2,
      horizontal(job.side) ? (b.j0 + b.j1) / 2 : b.j0 + n + .5), cleared: job.cleared.includes(n)}));
}
export function growSideAt(home, position) {
  if (!position) return null;
  const p = toGrid(position.x, position.z), b = homeBounds(home);
  const distances = [Math.abs(p.b - b.j0), Math.abs(p.a - b.i1), Math.abs(p.b - b.j1), Math.abs(p.a - b.i0)];
  if (p.a < b.i0 - 1.5 || p.a > b.i1 + 1.5 || p.b < b.j0 - 1.5 || p.b > b.j1 + 1.5) return null;
  const closest = Math.min(...distances);
  return closest <= 1.5 ? HOME_SIDES[distances.indexOf(closest)] : null;
}
export function growRefusal(home, side, sites = []) {
  if (!HOME_SIDES.includes(side)) return 'Choose a side of your fence.';
  if (home.growth?.job) return 'Finish the strip you have already marked.';
  if (!vaneCanGrow(home, side) || home.deeds?.[side]?.holder === 'vane') return 'Mrs Vane holds the deed on this side.';
  if (home.deeds && home.deeds[side]?.walked !== true) return 'Walk the three deed stones on this side first.';
  if (!canBorrowDigger(home)) return 'Finish a water tank first so you can borrow the digger.';
  if (!fenceClosed(home)) return 'Close your fence before marking another strip.';
  const b = stripBounds(home, side);
  // Check every square metre of the new land, including the outside line and the short returns.
  for (let i = b.i0; i <= b.i1; i += .5) for (let j = b.j0; j <= b.j1; j += .5) {
    const p = groundPoint(i, j);
    if (distanceToNet(p.x, p.z) <= ROAD_HALF_WIDTH * 1.2) return 'This strip would cross a road. The road must stay open.';
    if (LAND.table.some(site => Math.hypot(p.x - site.x, p.z - site.z) <= site.flatRadius))
      return 'This strip would cross another place. Its ground must stay clear.';
    if (sites.some(site => Math.hypot(p.x - site.x, p.z - site.z) <= site.radius))
      return 'This strip would cross another site. Its ground must stay clear.';
    if (SCABLANDS_SOLIDS.some(s => {
      const dx = p.x - s.x, dz = p.z - s.z, c = Math.cos(s.heading ?? 0), sn = Math.sin(s.heading ?? 0);
      return Math.abs(dx * c - dz * sn) <= s.halfX + .5 && Math.abs(dx * sn + dz * c) <= s.halfZ + .5;
    })) return 'Another site stands in this strip. Choose a clear side.';
  }
  return home.scrap < GROW_PANEL_COST ? 'The six new panels cost six scrap. Save that much before marking a strip.' : null;
}
export function startGrowth(home, side, seed, sites = []) {
  if (growRefusal(home, side, sites)) return home;
  const b = stripBounds(home, side), count = horizontal(side) ? b.i1 - b.i0 : b.j1 - b.j0;
  return {...home, scrap: home.scrap - GROW_PANEL_COST, growth: {...home.growth, job: {side, seed: seed >>> 0,
    marked: Array(count + 1).fill(false), cleared: [], fallen: [], began: null, work: 0}}};
}
export function markGrowth(home, position) {
  const job = home.growth?.job;
  if (!job || job.marked.every(Boolean)) return home;
  const [a, b] = outerLine(home), count = job.marked.length - 1;
  const marked = job.marked.map((yes, n) => {
    const p = groundPoint(a.i + (b.i - a.i) * n / count, a.j + (b.j - a.j) * n / count);
    return yes || Math.hypot(p.x - position.x, p.z - position.z) <= 1.6;
  });
  return marked.some((yes, n) => yes !== job.marked[n]) ? {...home, growth: {...home.growth, job: {...job, marked}}} : home;
}
export function growthTarget(home, cell) {
  const job = home.growth?.job;
  if (!job || !job.marked.every(Boolean) || job.began !== null) return null;
  const b = stripBounds(home);
  if (cell.i < b.i0 || cell.i >= b.i1 || cell.j < b.j0 || cell.j >= b.j1) return null;
  const n = horizontal(job.side) ? cell.i - b.i0 : cell.j - b.j0;
  return growthPatches(home).find(p => p.n === n && !p.cleared) ?? null;
}
export function scoopGrowth(home, cell) {
  const patch = canBorrowDigger(home) && growthTarget(home, cell);
  if (!patch) return home;
  const job = home.growth.job;
  // The existing salvage crate contains useful scrap and parts. Its four-scrap worth cannot repay the six-panel cost.
  return {...home, growth: {...home.growth, job: {...job, cleared: [...job.cleared, patch.n]}},
    loot: patch.kind === 'wreckage' ? [...home.loot, {kind: 'crate', worth: 4, position: {x: patch.x, z: patch.z, yaw: 0}}] : home.loot};
}
export function handGrowthToCrew(home, moment = home.lastSeen) {
  const job = home.growth?.job;
  if (!job || !home.growth.done || !job.marked.every(Boolean) || home.crew.job || job.began !== null ||
      job.cleared.length === job.marked.length - 1 || !Number.isFinite(moment) || moment < 0) return home;
  return {...home, crew: {job: {kind: 'growth', i: 0, j: 0}, began: moment, done: 0},
    growth: {...home.growth, job: {...job, began: moment}}};
}
export function advanceGrowth(home, seconds) {
  const job = home.growth?.job;
  if (home.crew?.job?.kind !== 'growth' || !job || !Number.isFinite(seconds) || seconds <= 0) return {home, finished: null};
  const work = Math.min(GROW_SECONDS, job.work + seconds);
  let next = {...home, growth: {...home.growth, job: {...job, work}}, crew: {...home.crew, done: work}};
  if (work < GROW_SECONDS) return {home: next, finished: null};
  next = {...next, growth: {...next.growth, job: {...next.growth.job, began: null, work: 0}}, crew: {job: null, began: null, done: 0}};
  // Use the same scoops and salvage rule, exactly once for each patch still left.
  for (const p of growthPatches(next).filter(p => !p.cleared)) {
    const g = toGrid(p.x, p.z);
    next = scoopGrowth(next, {i: Math.floor(g.a), j: Math.floor(g.b)});
  }
  return {home: next, finished: {kind: 'growth'}};
}
export function finishGrowth(home) {
  const job = home.growth?.job;
  if (!job || job.cleared.length !== job.marked.length - 1 || !job.marked.every(Boolean) || !fenceClosed(home, workingBounds(home))) return home;
  return {...home, bounds: {...home.bounds, [job.side]: home.bounds[job.side] + 1}, growth: {job: null, done: home.growth.done + 1}};
}
export function growthWords(home) {
  const j = home.growth?.job;
  if (!j) return '';
  return !j.marked.every(Boolean) ? GROW_WORDS.mark : j.cleared.length < j.marked.length - 1 ?
    j.began !== null ? 'Rook and Wren are clearing this strip. They need one real hour. You will move the fence yourself.' :
      GROW_WORDS.clear + (home.growth.done ? ' Press F at the stakes to ask Rook and Wren to clear it in one real hour.' : '') : GROW_WORDS.move;
}
