import {sitePosition} from '../site-rule.js';
import {MARKET_PLACES} from './market-day-places.js';
import {OUTPOSTS_WORLD} from '../../neighbours/content/outposts-world.js';
import {placeOutpost} from '../../neighbours/town-outpost-world.js';
import {thingPoint} from '../../neighbours/town-world-things.js';

const outpostBoard = (id, x, z) => thingPoint(placeOutpost(OUTPOSTS_WORLD.find(row => row.id === id)), x, z);

export {SET_PRICES} from './trade-goods.js';
export const GOOD_PICTURES = Object.freeze({eggs: 'egg', water: 'drop', fuel: 'drum', parts: 'cog'});
const good = (id, step = 0, reason = '') => ({good: id, step, reason});
export const TRADE_PLACES = Object.freeze([
  {id: 'diner', name: "Dot's Diner", keeper: 'Dot', person: 'dot', people: 'tin-town', well: true, supplyRoad: 'mall-road',
    at: outpostBoard('dot-diner', -3.3, 2.5),
    buys: [good('eggs', 1, 'Dot bakes pies with them.'), good('fuel'), good('water')], sells: good('parts', -1, 'There are wrecks all round us.'), gift: 'a pie'},
  {id: 'tin-town', name: 'Tin Town', keeper: 'Moss', person: 'moss', people: 'tin-town', supplyRoad: 'mall-road',
    at: {x: MARKET_PLACES['bess-shed'].x + 4, z: MARKET_PLACES['bess-shed'].z + 4},
    buys: [good('parts', 1, "Odessa's forge needs them."), good('eggs')], sells: good('fuel'), gift: 'a meal'},
  {id: 'glasshouse', name: 'The Glasshouse', keeper: 'Marigold', person: 'marigold', people: 'glasshouse', site: true, well: true, supplyRoad: 'mall-road',
    buys: [good('water', 1, 'The plants need it.'), good('parts')], sells: good('eggs', -1, 'The Marans lay well.'), gift: 'some beans'},
  {id: 'radio-hill', name: 'Radio Hill', keeper: 'Bern', person: 'bern', people: 'radio-hill', site: true,
    buys: [good('fuel', 1, 'The generator burns it.'), good('parts'), good('eggs')], sells: good('water', -1, 'The sisters catch rain.'), gift: 'a cup of tea'},
  {id: 'bus-ring', name: 'The Bus Ring', keeper: 'Gasket', person: 'gasket', people: 'bus-ring', site: true, well: true,
    buys: [good('eggs', 1, 'Tinkers keep no hens.'), good('fuel'), good('water')], sells: good('parts', -1, 'We make them ourselves.'), gift: 'a clean rag'},
  {id: 'ships', name: 'The ships', keeper: 'Wick', person: 'wick', people: 'deck-folk', at: outpostBoard('deck-town', -6, 5),
    buys: [good('eggs', 1, 'The galley needs them.'), good('fuel')], sells: good('water', -1, 'We still it from the salt.'), gift: 'a biscuit'},
  {id: 'old-tam', name: 'Old Tam on the Ridge', keeper: 'Old Tam', person: 'old-tam', people: 'traders', well: true, at: outpostBoard('hermit-camp', -6.8, -3),
    buys: [good('water', 1, 'The goats drink it.'), good('eggs')], sells: good('fuel', -1, 'I found a tank in the rocks.'), gift: 'a cheese'},
]);
export const tradePlace = id => TRADE_PLACES.find(row => row.id === id);
export const tradePosition = (place, seed) => {
  if (place.at) return place.at;
  const site = sitePosition(place.id, seed);
  // By the Glasshouse gate, the mast hut's door and the Ring's gate, clear of their reviewed solids.
  const offset = {glasshouse: [-12, 17.5], 'radio-hill': [-10.8, 7.4], 'bus-ring': [2, 15.5]}[place.id];
  return {...site, x: site.x + offset[0], z: site.z + offset[1]};
};
const marked = id => ({fact: 'mark', id});
export const TRADE_STORY = Object.freeze([
  {when: marked('somebody-elses-flag/company-keeps-it'), west: true, good: 'water', step: 2, reason: 'The Seep has been fenced off.'},
  {when: {fact: 'made', id: 'somebody-elses-flag/hand-pump'}, west: true, good: 'water', step: -1, reason: 'There is a pump on the Seep.'},
  {when: {not: marked('glasshouse/pump-mended')}, need: 'glasshouse/pump', place: 'glasshouse', good: 'parts', step: 2, reason: 'The wind pump has seized.'},
  {when: {fact: 'thread', id: 'dry-pump', at: 'promised'}, castWell: true, good: 'water', step: 2, reason: 'The well has stopped.'},
  {when: marked('radio-hill-voice/talks-over'), place: 'radio-hill', good: 'fuel', step: 2, reason: "The generator's tank is low."},
  {when: {fact: 'made', id: 'market-day/market'}, place: 'tin-town', market: true, reason: 'The market is on.'},
  {when: marked('long-haul/parts-home'), place: 'tin-town', good: 'parts', step: -1, nights: 3, reason: 'The long haul has come in.'},
  {when: {any: [marked('rolling-roadblock/road-shut-at-dusk'), marked('rolling-roadblock/road-open-at-dusk')]},
    roadMarks: ['rolling-roadblock/road-shut-at-dusk', 'rolling-roadblock/road-open-at-dusk'], openNights: 7,
    dusk: true, mall: true, step: 1, reason: 'The road is shut at dusk.'},
]);
