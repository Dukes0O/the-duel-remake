// HOME-GROUND-13. The merged railway owns the places; the older story's coordinates do not.
import {LAND} from '../../scablands-names.js';
import {ironLineTerrainHeightAt} from '../../iron-line-layout.js';
import {IRON_LINE, IRON_RAIL_GATE_SPUR, nearestIronLineDistance, sampleIronLine} from '../../iron-line.js';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';
import {IRON_CAPTIONS} from '../../../story/iron-lines.js';
import {newMuleTwo, readableMuleTwo} from './home-mule-two.js';

const ground = (id, point, radius = 3) => Object.freeze({id, radius,
  position: Object.freeze({x: point.x, y: ironLineTerrainHeightAt(point.x, point.z, scablandsSurfaceHeightAt(point.x, point.z)), z: point.z})});
const rail = id => IRON_LINE.find(p => p.id === id).position;
export const MULE_HALT = ground('rail-halt', rail('rail-halt'), 16);
const haltHeading = sampleIronLine(IRON_LINE, nearestIronLineDistance(IRON_LINE, MULE_HALT.position).metres).heading;
// The east platform stays clear of the existing radio mast west of the rails.
export const MULE_PLATFORM = Object.freeze({x: MULE_HALT.position.x - Math.cos(haltHeading) * 5.5,
  z: MULE_HALT.position.z + Math.sin(haltHeading) * 5.5, heading: haltHeading});
export const MULE_SWITCHES = Object.freeze([[-8, -60], [-24, -8], [-35, 44]].map(([x, z], n) =>
  Object.freeze({...ground('mule-switch-' + (n + 1), LAND.at('iron-line', x, z)), action: 'use', hint: 'story.iron.1.switch' + (n + 1)})));
export const MULE_PLACES = Object.freeze({halt: MULE_HALT,
  siding: ground('mule-prison-wagon', rail('rail-siding-end'), 8),
  dropped: ground('mule-dropped-wagon', {...rail('rail-bridge'), x: rail('rail-bridge').x + 24}, 8),
  pell: ground('mule-pell', LAND.at('iron-line', -22, -80), 8),
  rods: ground('mule-steel-rods', LAND.at('tin-town', 42, 14), 4),
  dam: ground('dam-rail-gate', IRON_RAIL_GATE_SPUR[1].position, 10)});
export const MULE_CUES = Object.freeze({pass: 'home.mule.pass', points: 'home.mule.points', wagon: 'home.mule.wagon',
  barricade: 'home.mule.barricade', whistle: 'home.pim.whistle', trainWhistle: 'home.mule.whistle',
  charge: 'home.mule.charge', gate: 'home.mule.gate', platform: 'home.mule.platform'});
export const MULE_WORDS = Object.freeze({
  invitation: "Her kiosks are still full everywhere else. Water doesn't walk. There's an old signalman out at the Rail Halt who says he hears a train at night with no lights. His name is Pim. Go and see him.",
  log: 'She runs three nights in five, full going out and empty coming back. Nobody pays to fill her.',
  left: "She has gone out full again. I've stopped expecting anyone to mind.",
  work: 'Bring 300 kilograms of steel rods from the Tin Town stack in your flatbed. Rook and Wren need one real hour at the Halt to mend the points.',
  ways: 'You can mend the points and throw the three switches on a Mule night, or you can tell Odessa in Tin Town, or you can leave the line alone. Sit a while and watch her pass before you make up your mind.',
  told: 'We will put a barricade on the bridge. Come and watch tonight if you want to see what she carries.',
  broken: 'The Mule smashes through the barricade. Mr Crisp drops the last wagon as he flees. Tin Town watches the line from now on.',
  pell: 'Drive me to a spare hut on your ground if you have a desk for me. Or take me to Auntie Solder in Tin Town. I can work in either place.',
  desk: 'I will read her invoices here. Give me two sittings. I have brought my ledger.',
  books: 'She always bids twenty scrap more than she needs. A hundred and one will beat her now. I can tell you which side she will bid on next.',
  tin: 'His books lead to the Dry Dam. I have marked its rail gate on your map. Nothing comes from nowhere.',
});
export const muleLine = id => IRON_CAPTIONS[id]?.text ?? '';
export const muleDeskReady = home => home.mule?.pell === 'home' && home.mule.books;
export const muleNextBid = home => home.deeds ? ['north', 'east', 'south', 'west']
  .find(s => home.deeds[s].holder === null && !home.deeds[s].bid) ?? null : null;
export const MULE_POINTS_JOB = Object.freeze({id: 'iron-points-failure', name: 'Points Failure', steps: [{kind: 'onfoot',
  places: MULE_SWITCHES.map(({hint, ...at}) => at), radius: 3, requiresExit: true, returnToCar: MULE_HALT,
  sayNear: MULE_SWITCHES.map(at => ({place: at, radius: 12, lineId: at.hint})), startLineId: 'story.iron.1.tuesday', wonLineId: 'story.iron.1.won'}]});
export const muleWagonJob = choice => ({id: 'iron-wrong-wagon', name: 'The Wrong Wagon', steps: [{kind: 'rescue',
  people: [choice === 'tin-town' ? MULE_PLACES.dropped : MULE_PLACES.siding, MULE_PLACES.pell],
  seats: 2, boardSeconds: 1.5, radius: 8, stopSpeed: .5, home: MULE_HALT, homeRadius: 16}]});

export const newMule = () => ({opened: null, met: false, nights: [], selfNight: null, watcher: null, watchSitting: null,
  load: 'stack', points: false, choice: null, stopped: false, rescued: 0, freed: false,
  pell: null, deskSitting: null, books: false, lastReport: null, ...newMuleTwo()});
export function readableMule(home) {
  const m = home.mule, count = n => Number.isSafeInteger(n) && n >= 0;
  const sitting = n => count(n) && n <= home.raids.sittings;
  if (!m || Object.keys(m).length !== (home.version >= 22 ? 28 : 16) || home.version >= 22 && !readableMuleTwo(home) || ![m.opened, m.watchSitting, m.deskSitting, m.lastReport].every(n => n === null || sitting(n)) ||
      !['met', 'points', 'stopped', 'freed', 'books'].every(k => typeof m[k] === 'boolean') ||
      !Array.isArray(m.nights) || m.nights.length > 3 || !m.nights.every(n => count(n) && n > 0) || new Set(m.nights).size !== m.nights.length ||
      !(m.selfNight === null || m.nights.includes(m.selfNight)) ||
      !(m.watcher === null || home.folk.some(p => p.id === m.watcher && p.arrived)) ||
      !['stack', 'bed', 'site', 'used'].includes(m.load) || ![null, 'points', 'tin-town'].includes(m.choice) ||
      ![null, 'home', 'tin-town'].includes(m.pell) || !count(m.rescued) || m.rescued > 2) return false;
  return !(m.met && m.opened === null || m.nights.length && !m.met || m.nights.length === 3 && m.selfNight === null ||
    (m.watcher === null) !== (m.watchSitting === null) || m.watcher && !m.met || m.points && m.load !== 'used' ||
    m.choice && m.nights.length < 3 || m.choice === 'points' && !m.points || m.stopped && !m.choice ||
    m.rescued && !m.stopped || m.freed && m.rescued !== 2 || m.pell && !m.freed || m.books && m.pell !== 'home' ||
    m.pell === 'home' && !home.folk.some(p => p.id === 'mr-pell' && p.arrived) ||
    m.pell === 'home' && m.deskSitting === null || m.pell !== 'home' && m.deskSitting !== null);
}
