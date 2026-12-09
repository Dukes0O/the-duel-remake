import {workVehicleDefinition} from '../../vehicles/work-vehicles.js';
import {STORY_PEOPLE} from '../../story/people.js';
import {TOWN_BACKGROUND, WALKER_COMPANIONS} from '../open/content/people-town.js';
import {WALL_TOWN_PEOPLE} from '../open/content/wall-town-people.js';
import {currentAmends, deliverAmends} from '../open/tin-town-exile.js';
import {EXILE_BARRICADES, EXILE_CAMP, EXILE_GATE_DROP, EXILE_GATE_LEAVES, EXILE_HANDS, EXILE_PILES, EXILE_WATCH} from '../tin-town-exile-places.js';
import {TIN_TOWN_SWING_SECONDS} from '../tin-town-gate.js';
import {HAUL_PIECES, haulLine, stepHaul} from './steps/haul.js';
import {HARM_WARNING, personCondition} from './people-harm.js';
import {peopleHarmNight, setTinTownExile} from './people-harm-runtime.js';

const timber = [{id: 'timber', name: 'bundle of ship timber', kg: 500}];
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const material = {
  steel: {good: 'steel', goodName: 'steel plate and angle', pieces: HAUL_PIECES.steel.slice(0, 2)},
  timber: {good: 'timber', goodName: 'ship timber', pieces: timber},
};
const campMarker = {id: EXILE_CAMP.id, name: EXILE_CAMP.name, position: EXILE_CAMP.fire, radius: EXILE_CAMP.radius};
const afterShort = 'That is a start, but it is not enough yet. Go back for the rest.';
const afterHouse = 'That will help them through the winter. There is still another family waiting.';
const afterLast = 'That will not bring them back, but you have done what you could. The gate is open again. If you kill one of ours again, I will shut it at once.';
const households = new Map([...TOWN_BACKGROUND, ...WALKER_COMPANIONS, ...WALL_TOWN_PEOPLE, ...EXILE_WATCH, ...EXILE_HANDS]
  .map(person => [person.id, person]));

function householdName(personId) {
  const id = personId.replace(/^former-resident\//, '');
  const resident = households.get(id);
  const name = Object.hasOwn(STORY_PEOPLE, id) ? STORY_PEOPLE[id] : resident?.name;
  const role = resident?.role ?? /^An? (.+)$/.exec(name ?? '')?.[1];
  return role ? 'the ' + role : name ?? 'the companion';
}

function speak(duel, line) {
  duel._storyCallout(line, 8, true, true);
  const cue = HARM_WARNING.auntie.cue;
  duel.emit({arenaTell: {id: cue, cue, position: EXILE_HANDS[2].position, seconds: 0}});
}

export function syncTinTownExile(job, dt) {
  if (!job.peopleHarmOn || !job.solidGrid || !job.tinTownExile) return;
  if (job.tinTownExile.gateClosed) {
    if (!job.tinTownExileShut) {
      job.solidGrid.setOpenSolids('tin-town-exile', [...EXILE_GATE_LEAVES.closed, ...EXILE_BARRICADES]);
      job.solidGrid.setTownGate(null);
      job.tinTownExileShut = true;
      job.tinTownExileOpening = false;
      job.tinTownGateProgress = 0;
    }
    return;
  }
  if (!job.tinTownExileOpening && (job.tinTownExileShut || job.definition.id === 'open-roam')) {
    // Passage is admitted when the final piece is unloaded. The two leaves still swing all the way in the scene.
    job.solidGrid.setOpenSolids('tin-town-exile', EXILE_GATE_LEAVES.open);
    job.solidGrid.setTownGate(null);
    job.tinTownExileOpening = true;
  }
  if (job.tinTownExileShut) {
    job.tinTownGateProgress = Math.min(1, job.tinTownGateProgress + dt / TIN_TOWN_SWING_SECONDS);
    if (job.tinTownGateProgress === 1) job.tinTownExileShut = false;
  }
}

export function tinTownExilePeople(job) {
  if (!job.tinTownExile?.gateClosed) return [];
  const help = ['carry', 'unloading'].includes(job.tinTownAmends?.trip?.phase);
  const group = help ? [...EXILE_WATCH, ...EXILE_HANDS] :
    job.tinTownAmends?.gateVisit ? [...EXILE_WATCH, EXILE_HANDS[2]] : EXILE_WATCH;
  return group.filter(person => !personCondition(job.peopleHarm, person, peopleHarmNight(job)).dead);
}

export function stepTinTownAmends(duel, job, view, dt) {
  const current = currentAmends(job.tinTownExile);
  if (!current || !job.open || !job.peopleHarmOn) return null;
  const run = job.tinTownAmends ??= {};
  const here = view.player?.position;
  if (!here) return null;
  const nearGate = gap(here, EXILE_GATE_DROP.position);
  if (nearGate > 24) run.gateVisit = false;
  if (nearGate <= 12 && !run.gateVisit) {
    const name = householdName(current.personId);
    const line = current.material === 'steel'
      ? `${name}'s family needs steel for their roof. Bring two tonnes of plate from the Boneyard to this gate, and I will see that it reaches them.`
      : `${name}'s family has no wood for the winter. Bring two tonnes of timber from the Ships in the Sand to this gate.`;
    speak(duel, line);
    run.gateVisit = true;
  }

  const vehicle = job.vehicle && workVehicleDefinition(job.vehicle.id);
  const maxKg = vehicle?.tools?.bed ? vehicle.maxLoadKg : 0;
  const step = {...material[current.material], pile: EXILE_PILES[current.material], drop: EXILE_GATE_DROP, maxKg};
  const trip = run.personId === current.personId ? run.trip ?? {} : {};
  const carrying = ['carry', 'unloading'].includes(trip.phase);
  // A bed already carrying another job's load remains that job's bed.
  if (maxKg <= 0 || view.onFoot || job.vehicle.loadKg > 0 && !trip.loadKg) {
    run.line = carrying ? haulLine(step, trip) : maxKg > 0 ? haulLine(step, trip) : 'The flatbed at the camp can carry the amends.';
    return {marker: carrying ? step.drop : maxKg > 0 ? step.pile : campMarker};
  }

  const result = stepHaul(step, trip, view, dt, job.definition.seed + current.index);
  run.personId = current.personId;
  run.trip = result.state;
  run.line = haulLine(step, result.state);
  const delivered = result.events.find(event => event.type === 'haulDelivered');
  if (delivered) {
    const next = deliverAmends(job.tinTownExile, current.personId, delivered.deliveredKg);
    setTinTownExile(job, next);
    run.trip = null;
    const household = currentAmends(next);
    speak(duel, !household ? afterLast : household.personId === current.personId ? afterShort : afterHouse);
    if (!household) {
      syncTinTownExile(job, 0);
      duel.emit({tinTownGateOpened: true, arenaTell: {id: 'tin-town-exile-gate', cue: 'world.tintown.gate',
        position: EXILE_GATE_DROP.position, seconds: 0}});
    }
    return {loadKg: 0, events: result.events, marker: household && EXILE_PILES[household.material]};
  }
  return {...((trip.loadKg || result.state.loadKg) && {loadKg: result.state.loadKg}), events: result.events,
    marker: ['carry', 'unloading'].includes(result.state.phase) ? step.drop : step.pile};
}
