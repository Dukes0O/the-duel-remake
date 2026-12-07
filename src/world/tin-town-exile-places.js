import {scablandsSurfaceHeightAt} from './scablands-ground.js';
import {LAND} from './scablands-names.js';
import {TIN_TOWN_GATE, tinTownGateSolids} from './tin-town-gate.js';
import {tinTownFence} from './tin-town-shacks.js';

const town = LAND.at('tin-town');
const gate = TIN_TOWN_GATE;
const ground = (x, z) => ({x, y: scablandsSurfaceHeightAt(x, z), z});
const beside = (east, south) => ground(gate.x + east, gate.z + south);
const sheets = tinTownFence();
const [eastWing, westWing] = tinTownGateSolids(LAND).filter(row => row.kind === 'wall')
  .sort((a, b) => b.x - a.x).map(row => ground(row.x + (row.x > gate.x ? row.halfX : -row.halfX), row.z));
const east = [eastWing, sheets[0]];
const west = [westWing, ...[135, 156, 180, 204, 228].map(angle => {
  const radians = angle * Math.PI / 180;
  return ground(town.x + 88 * Math.cos(radians), town.z + 88 * Math.sin(radians));
}), sheets.at(-1)];

const perimeter = [westWing, eastWing, ...sheets, ...west.slice(1, -1).reverse()];

export function insideTinTown({x, z} = {}) {
  let inside = false;
  for (let i = 0, j = perimeter.length - 1; i < perimeter.length; j = i++) {
    const a = perimeter[i], b = perimeter[j];
    if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}

const between = (a, b, t) => ground(a.x + (b.x-a.x) * t, a.z + (b.z-a.z) * t);

function scrapBarrier(id, from, to) {
  const length = Math.hypot(to.x - from.x, to.z - from.z);
  const heading = Math.atan2(from.z - to.z, to.x - from.x);
  const count = Math.ceil(length / 10);
  return Array.from({length: count}, (_, i) => {
    const mid = between(from, to, (i + .5) / count);
    const top = Math.max(mid.y, between(from, to, i / count).y, between(from, to, (i + 1) / count).y);
    const base = Math.min(mid.y, between(from, to, i / count).y, between(from, to, (i + 1) / count).y) - .25;
    return {id: id + '-' + i, kind: 'wall', shape: 'box', x: mid.x, z: mid.z, heading,
      halfX: length / count / 2 + .35, halfZ: .44, base, y: base, height: top - base + 3.6};
  });
}

export const EXILE_BARRICADES = Object.freeze([
  ...scrapBarrier('exile-east-join', ...east),
  ...west.slice(1).flatMap((end, i) => scrapBarrier('exile-west-' + i, west[i], end)),
].map(Object.freeze));

function gateLeaves(opened) {
  const angle = Math.atan2(gate.through.x, gate.through.z), span = gate.opening / 2;
  return Object.freeze([-1, 1].map(side => {
    const localX = side * (opened ? span : span / 2), localZ = opened ? span / 2 : 0;
    const point = ground(gate.x + localX * Math.cos(angle) + localZ * Math.sin(angle),
      gate.z - localX * Math.sin(angle) + localZ * Math.cos(angle));
    return Object.freeze({...point, id: 'exile-gate-leaf-' + side, kind: 'wall', shape: 'box',
      heading: angle + (opened ? side * Math.PI / 2 : 0), base: Math.min(point.y, beside(0, 0).y) - .1,
      halfX: span / 2 + .01, halfZ: .26, height: 3.25});
  }));
}

export const EXILE_GATE_LEAVES = Object.freeze({closed: gateLeaves(false), open: gateLeaves(true)});

export const EXILE_OPENINGS = Object.freeze([
  {id: 'main-gate', from: beside(0, 8), to: beside(0, -8)},
  {id: 'east-join', from: ground(5986, 72), to: ground(5999, 77)},
  {id: 'west-opening', from: ground(5904, 0), to: ground(5922, 0)},
].map(Object.freeze));

export const EXILE_CAMP = Object.freeze({
  id: 'tin-town-camp', name: 'Camp outside Tin Town', radius: 14,
  fire: beside(-11, 40), tarp: beside(-16, 41), crate: beside(-15, 37),
  carStart: {...beside(-7, 44), heading: Math.PI}, footStart: {...beside(-10, 43), heading: Math.PI},
  flatbed: {...beside(-16, 48), heading: Math.PI},
});

export const EXILE_GATE_DROP = Object.freeze({id:'tin-town-amends-drop', name:"Tin Town's gate",
  position: beside(0, 13), radius: 7});

export const EXILE_WATCH = Object.freeze([
  {id:'tin-exile-east-watch', figure:'walker-2', role:'lookout', position:ground(5991, 74), yaw:Math.PI / 2},
  {id:'tin-exile-west-watch', figure:'walker-5', role:'lookout', position:ground(5915, 2), yaw:-Math.PI / 2},
].map(Object.freeze));

export const EXILE_HANDS = Object.freeze([
  {id:'tin-exile-gate-unload-1', figure:'walker-5', role:'gate hand', position:beside(-6, 13), yaw:Math.PI / 2},
  {id:'tin-exile-gate-unload-2', figure:'walker-2', role:'gate hand', position:beside(6, 12), yaw:-Math.PI / 2},
  {id:'auntie-solder', figure:'auntie-solder', position:beside(3, 10), yaw:0},
].map(Object.freeze));

const materialPile = (id, name, location, east, south) => {
  const point = LAND.at(location, east, south);
  return {id, name, position: ground(point.x, point.z), radius: 12, kg: 4_000};
};
export const EXILE_PILES = Object.freeze({
  steel: materialPile('tin-town-amends-steel', 'Boneyard steel pile', 'boneyard', -35, 42),
  timber: materialPile('tin-town-amends-timber', 'Ships in the Sand timber pile', 'ships-in-sand', -29, 44),
});

const inTown = place => insideTinTown(place?.position ?? place ?? {});
export const tinTownChapterUsesGate = id =>
  ['story-night-1', 'story-night-2', 'story-day-3', 'story-day-4', 'story-night-5'].includes(id);
export function tinTownJobUsesGate(definition) {
  if (!definition || definition.id === 'open-roam' || definition.kind === 'town-drive') return false;
  const steps = definition.steps ?? [];
  return tinTownChapterUsesGate(definition.id) || definition.id === 'everburn-hot-delivery' ||
    [steps[0]?.carStart, steps[0]?.footStart, definition.layout?.start, definition.layout?.gate,
      ...steps.flatMap(step => [step.place, step.goal, step.drop, step.target, step.meeting, step.finish, step.destination])]
      .some(inTown);
}
