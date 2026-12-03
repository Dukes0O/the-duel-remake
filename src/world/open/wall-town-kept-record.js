export const WALL_TOWN_SAVE_VERSION = 4;

export const newTownKept = () => ({
  dresses: [], keys: [], found: [], spoiled: [], taken: [], left: {},
  fireworks: Array(10).fill(4), rockets: 8, counts: [], cargo: [], openings: {}, fuelNight: null,
});

const ids = value => Array.isArray(value) && value.every(id => typeof id === 'string' && /^[a-z0-9/-]+$/.test(id));
const uniqueIds = value => ids(value) && new Set(value).size === value.length;
const count = value => Number.isSafeInteger(value) && value >= 0;
const object = value => value && typeof value === 'object' && !Array.isArray(value);

export function readableTownKept(kept) {
  return object(kept) && ['dresses', 'keys', 'found', 'spoiled', 'taken'].every(key => uniqueIds(kept[key])) &&
    ids(kept.cargo) && object(kept.openings) &&
    Object.values(kept.openings).every(value => value === 'open' || value === 'found') && object(kept.left) && Object.values(kept.left).every(count) &&
    Array.isArray(kept.fireworks) && kept.fireworks.length === 10 && kept.fireworks.every(n => count(n) && n <= 4) &&
    (kept.fuelNight === null || count(kept.fuelNight)) && count(kept.rockets) && kept.rockets <= 8 && Array.isArray(kept.counts) &&
    kept.counts.every(row => object(row) && ['morning', 'noon'].includes(row.when) && count(row.night) &&
      count(row.visit) && typeof row.missing === 'boolean' && Array.isArray(row.stacks) &&
      row.stacks.every(n => count(n) && n < 10));
}
