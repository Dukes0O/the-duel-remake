import {controlKey} from '../../control-text.js';
import {applyChoice, createLedger, hearthHeatNeeded} from '../../story/ledger.js';
import {NIGHT_1_SITES} from './night-1.js';
import {NIGHT_2_SITES as town, night2Point} from './night-2-sites.js';
import {BRAND_RULE} from './brand-rule.js';
import {footFightGap} from './foot-fight-rule.js';
import {TOWN_RAID, townRaidSize} from './town-raid-rule.js';

export {townRaidEffects} from './town-raid-rule.js';

const place = (id, name, x, z, radius) => ({id, name, position: night2Point(x, z), radius});
const lamp = (id, name, x, z) => ({...place(id, name, x, z), useSolidId: 'town-lamp-' + id});
const places = [
  {...NIGHT_1_SITES.lamp, name: 'Gate lamp'},
  {...town.pump, name: 'Pump lamp'},
  {...town.lamps.find(lamp => lamp.id === 'mast'), name: 'Mast lamp'},
  lamp('forge-yard', 'Forge yard lamp', 6035, 11),
  lamp('west-fence', 'West fence lamp', 5937, -3),
];
const hearth = {...town.hearthFront, name: 'The hearth'};
const wall = {...place('raid-wall', 'Main gate', town.gate.x - 5.55, town.gate.z), position: {
  ...night2Point(town.gate.x - 5.55, town.gate.z), y: town.gate.postHeight,
}};
const gate = place('raid-gate', 'Tin Town gate', town.gate.x, town.gate.z - 3.25);
const store = {...town.store, name: 'Ember store', radius: 2.7};
const decline = place('raid-refuse', 'Refuse the toll', hearth.position.x - 7, hearth.position.z + 6);
const towerSides = {
  'tower-west-fence': {side: 'west', lamp: 'west-fence'},
  'tower-wash': {side: 'north', lamp: 'pump'},
  'tower-bridge-rise': {side: 'east', lamp: 'mast'},
};

// Landings are clear inside the sheet fence. A raider carrying an ember makes it
// back to one of these points before disappearing over the wall.
const entry = (side, x, z, escapeX = x, escapeZ = z) => ({
  ...place('raid-entry-' + side + '-' + x + '-' + z, side, x, z), side,
  escape: place('raid-wall-' + side + '-' + x + '-' + z, side, escapeX, escapeZ),
});
const westEntries = [entry('west', 5929, 1), entry('west', 5925, 8), entry('west', 5931, 13)];
const entries = [
  entry('south', 5981, 48), entry('east', 6072, 17), entry('north', 5981, -66),
  entry('east', 6072, -40), entry('west', 5939, -42), entry('north', 6029, -65),
  entry('south', 6045, 57), entry('west', 5937, 38),
];
const darkEntries = [
  entry('east', 6030, 15, 6072, 17), entry('east', 6023, 17, 6072, 17),
  entry('north', 6024, 10, 6029, -65), entry('south', 6020, 15, 6045, 57),
];

export const TOWN_RAID_SITES = {places, hearth, wall, gate, gateOutside: town.gateOutside, store, decline};

function memoryOf(ledger, allowOffer) {
  const mark = id => ledger.marks.includes(id);
  return {
    scout: mark('night-2-lamps-counted') || mark('unseen-night-2-scout') || mark('scout-escaped'),
    dace: mark('dace-sent-away'),
    paths: mark('walkers-with-clinker') || mark('ash-men-know-footpaths'),
    watch: ledger.obligations.some(({id, owedBy}) => id === 'walkers-watch' && owedBy === 'walkers'),
    walkers: mark('walkers-inside'),
    offer: allowOffer && mark('paid-ash-toll'),
  };
}

function watchtower(ledger, towerKeepers) {
  const id = ledger.made.findLast(id => towerSides[id] && !ledger.marks.includes(id + '/burned'));
  return id ? {id, ...towerSides[id], keeper: towerKeepers[id] ?? null} : null;
}

function raidCast(step) {
  const {wall, memory, whistle} = step;
  const daceOnWall = {id: 'dace', position: {...wall.position, x: wall.position.x + 2.2}, yaw: Math.PI};
  return [
    {id: 'cinder', position: night2Point(6025.6, 7), yaw: .5},
    {id: 'auntie-solder', position: night2Point(6029, 6.9), yaw: .3},
    {id: 'clinker', position: wall.position, yaw: Math.PI},
    ...(memory.dace ? [{...daceOnWall, action: 'point'}] : memory.watch ? [{id: 'dace', position: whistle.position, yaw: Math.PI}] : []),
    ...(memory.walkers ? [{id: 'rell', position: night2Point(6040, 18), yaw: Math.PI}] : []),
  ];
}

// The chapter owns the ledger and applies townRaidEffects after this step.
// The longer raid can supply the same sites and clock with its own count and
// targets. Its hearth, west gate, tower defence and lamp keepers are options
// reserved for that chapter; Day 4 doesn't enable any of them.
export function townRaidStep({ledger, seed = ledger.seed, earlyRaid,
  count, seconds = TOWN_RAID.seconds, targets = {}, westGate = null, towerDefence = null,
  lampKeepers = [], towerKeepers = {}, litLamps = [], skipDusk = false, allowOffer = true} = {}) {
  const memory = memoryOf(ledger, allowOffer);
  const hearthAt = (targets.hearth ?? hearth).position;
  const approach = night2Point(hearthAt.x, hearthAt.z + 2.2);
  const step = {
    id: 'town-raid', kind: 'town-raid', brand: true, footFight: true, lentWeapon: 'cinders-hand-flamer',
    ...TOWN_RAID_SITES, ...targets, entries, westEntries, darkEntries, ashEntries: [],
    weakestOrder: ['west-fence', 'pump', 'night-1-gate-lamp', 'mast', 'forge-yard'],
    hearthFront: {position: approach}, footStart: {...approach, heading: 0},
    seed, seconds, skipDusk, memory, night: ledger.night,
    count: count ?? townRaidSize(ledger.feud, earlyRaid ?? ['fought-the-bridge', 'ash-took-fire'].some(id => ledger.marks.includes(id))),
    embers: ledger.stocks.embers, bankCost: hearthHeatNeeded(ledger),
    initialLamps: Object.fromEntries((targets.places ?? places).map(lamp => [lamp.id, litLamps.includes(lamp.id)])),
    tower: watchtower(ledger, towerKeepers), westGate, towerDefence, lampKeepers,
    deckWatch: ledger.marks.includes('imre-embers-paid') && !ledger.marks.includes('imre-promise-broken'),
    whistle: place('raid-watch', 'North watch', town.pump.position.x + 3, town.pump.position.z - 6),
  };
  step.storyPeople = raidCast(step);
  return step;
}

// A named, disposable ledger for the browser scenario and hand-drive.
// The ordinary game never registers or starts this standalone job.
export function townRaidTrial(name) {
  const trial = {
    watching: {feud: 0, lamps: ['night-1-gate-lamp', 'pump', 'forge-yard']},
    hunting: {feud: 2, lamps: ['night-1-gate-lamp', 'pump', 'forge-yard']},
    dark: {feud: 0, lamps: []},
    'hunting-dark': {feud: 2, lamps: []},
    witnesses: {feud: 1, lamps: ['west-fence'], marks: ['night-2-lamps-counted', 'dace-sent-away',
      'walkers-with-clinker', 'walkers-inside', 'paid-ash-toll']},
  }[name];
  if (!trial) throw new Error('Choose watching, hunting, dark, hunting-dark or witnesses.');
  let ledger = createLedger({seed: 29, night: 4, embers: 6});
  ledger = applyChoice(ledger, {id: 'raid-trial', effects: [
    {type: 'feud', by: trial.feud},
    ...(trial.marks ?? []).map(id => ({type: 'mark', id})),
  ]}).ledger;
  const step = townRaidStep({ledger, litLamps: trial.lamps});
  step.carStart = {...town.carHome.position, heading: Math.PI};
  return {id: 'qa-town-raid', seed: ledger.seed, name: 'They come over the wall', steps: [step]};
}

const use = controlKey('foot', 'use');
export function townRaidHud(step, state, player) {
  const lamps = state.lamps ?? step.initialLamps;
  const closing = state.phase === 'closing';
  const total = closing ? state.result.lampsStillLit.length : step.places.filter(lamp => lamps[lamp.id]).length;
  const stock = closing ? state.result.embersAfterBank : state.embers ?? step.embers;
  // NIGHT-5-LAST-NIGHT-MENDS: once the raiders are coming, the card says how many are still to be beaten or turned out. A man who is down
  // or on his way out of the gate is not left; one who has not yet come in is.
  const comers = !state.phase || state.phase === 'dusk' || state.phase === 'offer' || closing ? null
    : step.count - Object.values(state.roster ?? {}).filter(man => !['in', 'carrying'].includes(man.phase)).length;
  const left = comers === null ? '' : ` · ${comers} Ash ${comers === 1 ? 'Man' : 'Men'} left`;
  const count = `${stock} ${stock === 1 ? 'ember' : 'embers'} in the store · ${total} of ${step.places.length} lamps lit${left}`;
  if (!state.phase || state.phase === 'dusk') {
    const lamp = step.places.find(place => footFightGap(player, place.position) <= BRAND_RULE.lampRadius);
    const byHearth = footFightGap(player, step.hearth.position) <= 4;
    const prompt = lamp ? `${use} to ${lamps[lamp.id] ? 'put out' : 'light'} the ${lamp.name.toLowerCase()}.`
      : byHearth ? `${use} to finish at the hearth.` : '';
    return {line: 'Choose which lamps to light, then return to the hearth.', target: step.hearth, prompt, count};
  }
  if (state.phase === 'offer') {
    const canPay = stock >= TOWN_RAID.wallToll;
    const nearPay = footFightGap(player, step.hearth.position) <= 4;
    const nearDecline = footFightGap(player, step.decline.position) <= 4;
    const prompt = !canPay || nearDecline ? `${use} to refuse the toll.` : nearPay ? `${use} to pay two embers.` : '';
    return {line: canPay ? 'Pay at the hearth or walk to the marker to refuse.' : 'There are too few embers to pay Clinker.',
      target: step.decline, prompt, count};
  }
  if (state.phase === 'closing') {
    return {line: state.result.outcome === 'broken' ? 'The raid is broken.' : 'Auntie Solder banks the hearth.',
      target: step.hearth, count};
  }
  if (state.brandSeconds === 0) {
    return {line: 'Relight the brand at the hearth or a lit lamp.', target: step.hearth, count};
  }
  const lamp = state.brandSeconds > 0 && step.places.find(place => state.lightingLamp === place.id);
  return {line: lamp ? 'Stay in the circle to light the ' + lamp.name.toLowerCase() + '.'
    : total > 0 ? 'Keep the lamps alight. Drive the Ash Men back through the gate.' : 'Guard the store. The Ash Men are after the embers.',
    target: lamp || (total ? null : step.store), count};
}

export function townRaidMapMarks(step, state, actors) {
  const lit = step.places.filter(lamp => (state.lamps ?? step.initialLamps)[lamp.id]);
  const torch = actor => lit.some(lamp => footFightGap(lamp.position, actor) <= TOWN_RAID.lightRange);
  const tower = actor => step.tower && state.roster?.[actor.id]?.side === step.tower.side;
  const visible = actors.filter(actor => state.roster?.[actor.id] &&
    (torch(actor) || tower(actor) || step.deckWatch && state.roster[actor.id].side === 'north'));
  return visible.map(actor => ({id: actor.id, kind: 'rider', position: {x: actor.x, z: actor.z}}));
}
