import {controlKey} from '../../control-text.js';
// Growth uses the same grid, salvage, crew clock and fence rules as the earlier steps.
import {LAND} from '../scablands-names.js';
import {distanceToNet, ROAD_HALF_WIDTH} from '../scablands-road.js';
import {SCABLANDS_SOLIDS} from '../scablands-solids.js';
import {vaneCanGrow} from './home-vane-rule.js';
import {canBorrowDigger, fenceClosed, groundPoint, toGrid} from './home-rule.js';
export {growthPatches, growthTarget, scoopGrowth, advanceGrowth} from './home-grow-work.js';
import {homeBounds, stripBounds, workingBounds, outerLine, HOME_SIDES, GROW_PANEL_COST} from './content/home-bounds.js';

export const GROW_WORDS = Object.freeze({
  mark: 'Walk the whole outer line, six metres beyond your fence. The stakes will mark it.',
  clear: 'Borrow the digger and clear each patch along the marked strip.',
  move: 'Pick up this side of the fence and hammer it up on the new line. The short ends need six new panels.',
  first: "Every bit of this was somebody's once. Now it's your yard. Keep what's useful.",
  done: 'The fence is closed again. The new strip is your ground.',
});
const horizontal = side => ['north', 'south'].includes(side);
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
  // Check every square metre of the new land, including the outside line and the short returns. A road, a place or a site
  // anywhere in the strip is the reason given before a solid: a place's fence (Tin Town's west fence) stands outside its
  // flat ground, and the place is the reason the strip stops there.
  for (let i = b.i0; i <= b.i1; i += .5) for (let j = b.j0; j <= b.j1; j += .5) {
    const p = groundPoint(i, j);
    if (distanceToNet(p.x, p.z) <= ROAD_HALF_WIDTH * 1.2) return 'This strip would cross a road. The road must stay open.';
    if (LAND.table.some(site => Math.hypot(p.x - site.x, p.z - site.z) <= site.flatRadius))
      return 'This strip would cross another place. Its ground must stay clear.';
    if (sites.some(site => Math.hypot(p.x - site.x, p.z - site.z) <= site.radius))
      return 'This strip would cross another site. Its ground must stay clear.';
  }
  for (let i = b.i0; i <= b.i1; i += .5) for (let j = b.j0; j <= b.j1; j += .5) {
    const p = groundPoint(i, j);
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
export function handGrowthToCrew(home, moment = home.lastSeen) {
  const job = home.growth?.job;
  if (!job || !home.growth.done || !job.marked.every(Boolean) || home.crew.job || job.began !== null ||
      job.cleared.length === job.marked.length - 1 || !Number.isFinite(moment) || moment < 0) return home;
  return {...home, crew: {job: {kind: 'growth', i: 0, j: 0}, began: moment, done: 0},
    growth: {...home.growth, job: {...job, began: moment}}};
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
      GROW_WORDS.clear + (home.growth.done ? ` Press ${controlKey('play', 'interact')} at the stakes to ask Rook and Wren to clear it in one real hour.` : '') : GROW_WORDS.move;
}
