// Save-time growth work stays free of scenery, story tables and drawing imports.
import {makeRng} from '../../rng.js';
import {canBorrowDigger, groundPoint, toGrid} from './home-rule.js';
import {stripBounds, GROW_SECONDS} from './content/home-bounds.js';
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
