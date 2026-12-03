import {newTownKept, WALL_TOWN_SAVE_VERSION} from './wall-town-kept-record.js';
import {HOME_CROPS} from './content/home-ground.js';

import {newTownBell} from './wall-town-bell-record.js';
import {newTownAsks} from './wall-town-asks-record.js';

export const TOWN_GOODS = Object.freeze({
  eggs: 'eggs', darkEggs: 'dark eggs', scrap: 'scrap', metal: 'scrap metal (kg)',
  ...Object.fromEntries(Object.entries(HOME_CROPS).map(([id, row]) => [id, row.name])),
  fuel: 'fuel', fizz: 'fizz', pie: 'pie', song: 'song', jacket: 'jacket and goggles', apron: 'works apron',
  tag: "trader's tag", armband: "guard's armband", firecrackers: 'string of firecrackers',
  padlock: 'padlock with its key', panels: 'your tin panels', ownEggs: 'your eggs',
  fanBelt: 'fan belt', buggyPart: 'buggy part', dough: 'fried dough', salt: 'salt',
  seed: 'seed', timber: 'bundle of timber', tyres: 'tyres', bike: "Rat's bike", buggy: 'buggy', hens: 'pair of Naked Neck hens',
});
export const TOWN_FOODS = Object.freeze(Object.keys(HOME_CROPS).filter(id => HOME_CROPS[id].power));
export const newTownTrade = () => ({heard: [], eggSales: 0, eggVisit: 0, eggDelivered: 0,
  tagReturns: 0, lastTagReturn: 0, tagMissed: false, asks: {}, shortages: {}, magpie: {eggs: 0, panels: 0},
  foods: [], basket: {}, stock: {}, stockVisit: 0, secondTag: false, kite: false, earlyRaid: false, rides: {bike: 0, buggy: 0}});
const count = n => Number.isSafeInteger(n) && n >= 0;
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const amounts = (x, ids) => object(x) && Object.entries(x).every(([id, n]) => ids.includes(id) && count(n));
export function readableTownTrade(t) {
  return object(t) && Array.isArray(t.heard) && t.heard.every(id => typeof id === 'string') && new Set(t.heard).size === t.heard.length &&
    ['eggSales', 'eggVisit', 'eggDelivered', 'tagReturns', 'lastTagReturn', 'stockVisit'].every(key => count(t[key])) &&
    typeof t.tagMissed === 'boolean' && typeof t.secondTag === 'boolean' && typeof t.kite === 'boolean' && typeof t.earlyRaid === 'boolean' &&
    object(t.asks) && Object.entries(t.asks).every(([id, status]) => ['ma-clutch', 'jinx', 'chain'].includes(id) &&
      ['offered', 'accepted', 'done', 'refused'].includes(status)) &&
    amounts(t.shortages, Object.keys(TOWN_GOODS)) && amounts(t.magpie, ['eggs', 'panels']) &&
    count(t.magpie.eggs) && count(t.magpie.panels) && Array.isArray(t.foods) && t.foods.every(id => TOWN_FOODS.includes(id)) &&
    amounts(t.basket, Object.keys(TOWN_GOODS)) && amounts(t.stock, Object.keys(TOWN_GOODS)) &&
    object(t.rides) && count(t.rides.bike) && count(t.rides.buggy);
}
export function migrateTown(record) {
  let next = structuredClone(record);
  if (next.version === 1) next = {...next, version: 2, trade: newTownTrade()};
  if (next.version === 2) next = {...next, version: 3, kept: newTownKept()};
  if (next.version === 3) next = {...next, version: 4, asks: newTownAsks()};
  if (next.version === 4) next = {...next, version: WALL_TOWN_SAVE_VERSION, bell: newTownBell()};
  return next;
}

export function homeBasketCount(home, id) {
  if (!home) return 0;
  if (id === 'eggs') return home.eggs - (home.darkEggs ?? 0);
  if (id === 'darkEggs') return home.darkEggs ?? 0;
  if (id === 'scrap') return home.scrap ?? 0;
  return home.vegetables?.[id] ?? home.foods?.[id] ?? 0;
}
export const PACK_GOODS = Object.freeze(['eggs', 'darkEggs', 'spinach', 'carrots', 'beans', ...TOWN_FOODS, 'scrap']);
// The only store transfer: callers validate proximity and own the choice effect.
export function packTownBasket(home, basket, id, amount = 1) {
  if (!PACK_GOODS.includes(id) || !Number.isSafeInteger(amount) || amount === 0 ||
      (amount > 0 ? homeBasketCount(home, id) : basket[id] ?? 0) < Math.abs(amount)) return {home, basket};
  const next = structuredClone(home);
  if (id === 'eggs' || id === 'darkEggs') {
    next.eggs -= amount;
    if (id === 'darkEggs') next.darkEggs -= amount;
  } else if (id === 'scrap') next.scrap -= amount;
  else if (Object.hasOwn(next.vegetables, id)) next.vegetables[id] -= amount;
  else next.foods[id] -= amount;
  return {home: next, basket: {...basket, [id]: (basket[id] ?? 0) + amount}};
}
export function returnTownBasket(home, basket) {
  let next = home, left = {...basket};
  for (const id of PACK_GOODS) if (left[id]) {
    const out = packTownBasket(next, left, id, -left[id]); next = out.home; left = out.basket;
  }
  // Bought timber and seeds enter their established stores; other goods stay in the basket.
  if (left.timber) { next = {...next, timber: next.timber + left.timber}; left.timber = 0; }
  if (left.seed) { next = {...next, seeds: {...next.seeds, spinach: next.seeds.spinach + left.seed}}; left.seed = 0; }
  if (left.ownEggs) { next = {...next, eggs: next.eggs + left.ownEggs}; left.ownEggs = 0; }
  return {home: next, basket: left};
}
