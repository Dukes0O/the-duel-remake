import {deedToll} from './home-deeds-rule.js';
import {vaneDiscount} from './content/home-vane.js';
// Plain rules for the gate's requests. Time and seed come from the outing, never from the drawing or a clock here.
import {makeRng} from '../../rng.js';
import {HOME_CROPS, HOME_ORDERS, layInterval} from './content/home-ground.js';
import {cropWaterSeconds} from './home-rule.js';
import {HOME_FOLK, homeFolkOffer} from './content/home-folk.js';

export const ORDER_WAIT = 3600;
export const newHomeOrders = () => ({orders: [], filled: [null, null, null], darkEggs: 0});
const count = n => Number.isSafeInteger(n) && n >= 0;
export function readableOrders(home) {
  if (!Array.isArray(home.orders) || ![0, 3].includes(home.orders.length) ||
      !Array.isArray(home.filled) || home.filled.length !== 3 ||
      !home.filled.every(at => at === null || Number.isFinite(at) && at >= 0) ||
      !count(home.darkEggs) || home.darkEggs > home.eggs) return false;
  if (!home.orders.length) return home.filled.every(at => at === null);
  return new Set(home.orders.map(row => row?.from)).size === 3 && home.orders.every(row =>
    row && Object.keys(row).length === 5 && Object.hasOwn(HOME_ORDERS, row.from) &&
    ['eggs', 'darkEggs', 'spinach', 'carrots', 'beans', 'scrap'].includes(row.wants) &&
    count(row.count) && row.count > 0 && count(row.pays) && row.pays > 0 && typeof row.word === 'boolean');
}
export function orderPersonAvailable(world, from) {
  const id = from === 'marigold' ? 'growers' : from;
  return !HOME_FOLK.some(row => row.id === id) || homeFolkOffer(world, id);
}
// Requests fit within two days' output. Scrap is gathered in the land, with a small fixed load of up to 20.
export function orderCapacity(home) {
  const eggs = breed => Math.floor(home.hens.filter(breed).reduce((n, hen) => n + 172800 / layInterval(hen.breed), 0));
  const beds = id => home.beds.filter(row => (row.crop === id || home.seeds[id] > 0) && cropWaterSeconds(home, row, false, 1) > 0).length;
  return {scrap: 20, eggs: eggs(hen => hen.breed !== 'marans'), darkEggs: eggs(hen => hen.breed === 'marans'),
    ...Object.fromEntries(['spinach', 'carrots', 'beans'].map(id => [id,
      home.seeds[id] > 0 || home.beds.some(row => row.crop === id) ? Math.floor(beds(id) * 172800 / HOME_CROPS[id].seconds) : 0]))};
}
function makeOrder(world, home, slot, at, used) {
  const rng = makeRng(world.seed ^ Math.imul(slot + 1, 0x6f726465) ^ Math.floor((at ?? 0) * 1000));
  const from = rng.pick(Object.keys(HOME_ORDERS).filter(id => !used.includes(id) && orderPersonAvailable(world, id)));
  const capacity = orderCapacity(home);
  // Produce gets three tickets for each scrap ticket once the ground can make it.
  const goods = Object.keys(capacity).filter(id => capacity[id] > 0).flatMap(id => Array(id === 'scrap' ? 1 : 3).fill(id));
  const wants = rng.pick(goods), max = Math.min(capacity[wants], wants === 'scrap' ? 20 : wants === 'eggs' ? 12 : 6);
  const amount = rng.int(1, max);
  return {from, wants, count: amount, pays: wants === 'scrap' ? amount + rng.int(2, 6) : amount * (wants === 'darkEggs' ? 3 : 2),
    word: rng.chance(1 / 5)};
}
export function postHomeOrders(world, home, moment) {
  const orders = [...home.orders], filled = [...home.filled];
  for (let slot = 0; slot < 3; slot++) {
    const old = orders[slot], at = filled[slot];
    if (old && orderPersonAvailable(world, old.from) && (at === null || moment === null || moment < at + ORDER_WAIT)) continue;
    orders[slot] = makeOrder(world, home, slot, old ? at ?? moment : 0,
      orders.filter((_, index) => index !== slot).map(row => row.from));
    filled[slot] = null;
  }
  return orders.every((row, n) => row === home.orders[n]) ? home : {...home, orders, filled};
}
export function canFillHomeOrder(home, slot) {
  const order = home.orders[slot];
  if (!order || home.filled[slot] !== null) return false;
  const have = order.wants === 'eggs' ? home.eggs - home.darkEggs :
    order.wants === 'darkEggs' ? home.darkEggs : order.wants === 'scrap' ? home.scrap : home.vegetables[order.wants];
  return have >= order.count;
}
export const homeOrderPay = (home, order, world) => Math.max(0, (vaneDiscount(home, world) ? Math.floor(order.pays * 4 / 5) : order.pays) - deedToll(home));
export function fillHomeOrder(home, slot, moment, world) {
  if (!canFillHomeOrder(home, slot) || !Number.isFinite(moment)) return home;
  const order = home.orders[slot], eggs = ['eggs', 'darkEggs'].includes(order.wants);
  return {...home, eggs: home.eggs - (eggs ? order.count : 0),
    darkEggs: home.darkEggs - (order.wants === 'darkEggs' ? order.count : 0),
    scrap: home.scrap + homeOrderPay(home, order, world) - (order.wants === 'scrap' ? order.count : 0),
    vegetables: Object.hasOwn(home.vegetables, order.wants) ?
      {...home.vegetables, [order.wants]: home.vegetables[order.wants] - order.count} : home.vegetables,
    filled: home.filled.map((at, n) => n === slot ? moment : at)};
}
export function homeOrderLines(home, world) {
  return home.orders.map((row, slot) => home.filled[slot] !== null ?
    HOME_ORDERS[row.from].thanks : HOME_ORDERS[row.from].request.replace('{goods}',
      `${row.count} ${row.wants === 'eggs' ? 'brown egg' + (row.count === 1 ? '' : 's') : row.wants === 'darkEggs' ? 'dark brown egg' + (row.count === 1 ? '' : 's') : row.wants === 'scrap' ? 'scrap' : (row.count === 1 ? 'portion of ' : 'portions of ') + HOME_CROPS[row.wants].name}`) + ` This pays ${homeOrderPay(home, row, world)} scrap.`);
}
