import {HOME_CELLS, HOME_PANELS} from './home-ground.js';

export const HOME_SIDES = ['north', 'east', 'south', 'west'];
export const STRIP_CELLS = 3;
export const GROW_SECONDS = 3600;
export const GROW_PANEL_COST = 6;
export const GROW_CUES = Object.freeze({stake: 'home.grow.stake', rubble: 'home.grow.rubble', done: 'home.grow.done'});
export const newBounds = () => ({north: 0, east: 0, south: 0, west: 0});
export const newGrowth = () => ({job: null, done: 0});

// The original north-west grid origin never moves. Bounds are grid lines, not cell centres.
export function homeBounds(home) {
  const b = home?.bounds ?? newBounds();
  return {i0: 0 - b.west * STRIP_CELLS, j0: 0 - b.north * STRIP_CELLS,
    i1: HOME_CELLS + b.east * STRIP_CELLS, j1: HOME_CELLS + b.south * STRIP_CELLS};
}
export function stripBounds(home, side = home?.growth?.job?.side) {
  const b = homeBounds(home);
  if (side === 'north') return {...b, j1: b.j0, j0: b.j0 - STRIP_CELLS};
  if (side === 'south') return {...b, j0: b.j1, j1: b.j1 + STRIP_CELLS};
  if (side === 'west') return {...b, i1: b.i0, i0: b.i0 - STRIP_CELLS};
  return {...b, i0: b.i1, i1: b.i1 + STRIP_CELLS};
}
export function workingBounds(home) {
  const b = homeBounds(home);
  if (!home?.growth?.job) return b;
  const s = stripBounds(home);
  return {i0: Math.min(b.i0, s.i0), i1: Math.max(b.i1, s.i1), j0: Math.min(b.j0, s.j0), j1: Math.max(b.j1, s.j1)};
}
export const boundsContain = (b, row) => row.i0 >= b.i0 && row.j0 >= b.j0 && row.i1 <= b.i1 && row.j1 <= b.j1;
export const homeArea = home => { const b = homeBounds(home); return (b.i1 - b.i0) * (b.j1 - b.j0); };
export const panelSupply = home => HOME_PANELS + 6 * (HOME_SIDES.reduce((n, side) => n + (home?.bounds?.[side] ?? 0), 0) + (home?.growth?.job ? 1 : 0));
export function homePointInside(home, row, edge = false) {
  const b = homeBounds(home);
  return Number.isSafeInteger(row?.i) && Number.isSafeInteger(row?.j) && row.i >= b.i0 && row.j >= b.j0 &&
    row.i < b.i1 + (edge ? 1 : 0) && row.j < b.j1 + (edge ? 1 : 0);
}
export function outerLine(home, side = home?.growth?.job?.side) {
  const b = stripBounds(home, side), horizontal = side === 'north' || side === 'south';
  const line = horizontal ? side === 'north' ? b.j0 : b.j1 : side === 'west' ? b.i0 : b.i1;
  return horizontal ? [{i: b.i0, j: line}, {i: b.i1, j: line}] : [{i: line, j: b.j0}, {i: line, j: b.j1}];
}
export function readableGrowth(home) {
  const b = home.bounds, g = home.growth;
  if (!b || Object.keys(b).length !== 4 || !HOME_SIDES.every(s => Number.isSafeInteger(b[s]) && b[s] >= 0 &&
      Number.isSafeInteger(b[s] * STRIP_CELLS + HOME_CELLS)) || !Number.isSafeInteger(homeArea(home)) ||
      !g || Object.keys(g).length !== 2 || !Number.isSafeInteger(g.done) || g.done < 0 ||
      g.done !== HOME_SIDES.reduce((n, s) => n + b[s], 0)) return false;
  if (g.job === null) return true;
  const j = g.job;
  if (!j || Object.keys(j).length !== 7 || !HOME_SIDES.includes(j.side) || !Array.isArray(j.marked) || !j.marked.length ||
      !j.marked.every(v => typeof v === 'boolean') || !Array.isArray(j.cleared) || !Number.isSafeInteger(j.seed) || j.seed < 0 || j.seed > 0xffffffff ||
      !(j.began === null || Number.isFinite(j.began) && j.began >= 0) || !Number.isFinite(j.work) || j.work < 0 || j.work > GROW_SECONDS) return false;
  const strip = stripBounds(home), horizontal = ['north', 'south'].includes(j.side), count = horizontal ? strip.i1 - strip.i0 : strip.j1 - strip.j0;
  return j.marked.length === count + 1 && Array.isArray(j.fallen) && new Set(j.fallen).size === j.fallen.length &&
    j.fallen.every(n => Number.isSafeInteger(n) && n >= 0 && n < count) && j.cleared.length <= count && new Set(j.cleared).size === j.cleared.length &&
    j.cleared.every(n => Number.isSafeInteger(n) && n >= 0 && n < count) &&
    (!j.cleared.length && j.began === null || j.marked.every(Boolean)) &&
    (j.began === null ? j.work === 0 : g.done > 0 && home.crew?.job?.kind === 'growth');
}

// While the fence is moving, stakes fill missing pieces on the owned edge. A buggy can knock each one down once.
export function growthStakes(home) {
  const job = home?.growth?.job;
  if (!job || !job.marked.every(Boolean)) return [];
  const b = homeBounds(home), h = ['north', 'south'].includes(job.side), count = h ? b.i1 - b.i0 : b.j1 - b.j0;
  return Array.from({length: count}, (_, n) => ({kind: 'panel', growthStake: n,
    i: h ? b.i0 + n : job.side === 'west' ? b.i0 : b.i1,
    j: h ? job.side === 'north' ? b.j0 : b.j1 : b.j0 + n, axis: h ? 'x' : 'z'})).filter(p =>
      !job.fallen.includes(p.growthStake) && !home.pieces.some(row => row.axis === p.axis && !row.down &&
        (p.axis === 'x' ? row.j === p.j && row.i <= p.i && row.i + (row.kind === 'gate' ? 4 : 1) > p.i :
          row.i === p.i && row.j <= p.j && row.j + (row.kind === 'gate' ? 4 : 1) > p.j)));
}
