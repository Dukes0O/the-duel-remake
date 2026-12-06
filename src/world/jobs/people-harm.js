// Injuries live beside the open record. Locations, routes and hit queues stay in the job.
import {CAST, HARM_REQUIRED_CAST} from '../cast.js';
import {recordTinTownKilling} from '../open/tin-town-exile.js';

export const PEOPLE_HARM_RULE = Object.freeze({
  health: Object.freeze({resident: 100, main: 120}),
  rpgDamage: 40,
  blowDamage: 20,
  boltDamage: 20,
  carBump: Object.freeze({thresholdMph: 8, damagePerMph: .8, maxDamage: 35, retainedSpeed: .94}),
});

export const HARM_WARNING = Object.freeze({
  cinder: Object.freeze({text: "Cinder: What are you doing? That was one of ours. Do that again and you are out of Tin Town.", cue: 'world.harm.warning.radio'}),
  auntie: Object.freeze({text: "Auntie Solder: Put that down! You have killed one of our own. Once more and the gate is shut to you.", cue: 'world.harm.warning.aloud'}),
});

const recordObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const validNight = night => Number.isSafeInteger(night) && night > 0;
const validId = id => typeof id === 'string' && /^[a-z0-9]+(?:[-/][a-z0-9]+)*$/.test(id) && id.length <= 120;
const own = (value, key) => value && Object.hasOwn(value, key) ? value[key] : undefined;
const kindOf = id => own(CAST, id)?.main ? 'main' : 'resident';
const promoted = new Set(HARM_REQUIRED_CAST);
const formerResident = 'former-resident/';
const hostileStoryId = id => id === 'pen/guard' || /^(?:scout-rat-|scout-lookout-|runaway-searcher-)/.test(id);
export const canHarmOwnPerson = person => !hostileStoryId(person.id);

export const newPeopleHarm = () => ({version: 1, people: {}, killings: 0, warned: false});

export function readablePeopleHarm(harm) {
  if (harm?.version !== 1 || !recordObject(harm.people) ||
      !Number.isSafeInteger(harm.killings) || harm.killings < 0 || harm.warned !== (harm.killings > 0)) return false;
  let deaths = 0;
  for (const [id, row] of Object.entries(harm.people)) {
    if (!validId(id) || harmPersonId({id}) !== id || /^ratchet\/prisoner\/\d+$/.test(id) || hostileStoryId(id) ||
        row?.kind !== kindOf(id) || !validNight(row.night)) return false;
    if (id.startsWith(formerResident) && (!promoted.has(id.slice(formerResident.length)) || row.health !== 0))
      return false;
    const max = PEOPLE_HARM_RULE.health[row.kind];
    if (!Number.isFinite(row.health) || row.health < 0 || row.health >= max || row.kind === 'main' && row.health === 0)
      return false;
    if (row.health === 0) deaths++;
  }
  return deaths === harm.killings;
}

// Earlier Preview careers may have already harmed someone who now has an
// appointment. Keep the injury amount and the warning count from their save.
export function promoteSavedHarm(harm) {
  if (harm?.version !== 1 || !recordObject(harm.people)) return harm;
  let people = null;
  for (const [id, row] of Object.entries(harm.people)) {
    if (!promoted.has(id) || row?.kind !== 'resident' || !validNight(row.night) ||
        !Number.isFinite(row.health) || row.health < 0 || row.health >= PEOPLE_HARM_RULE.health.resident) continue;
    people ??= {...harm.people};
    if (row.health === 0) {
      const historicalId = formerResident + id;
      if (Object.hasOwn(people, historicalId)) return harm;
      people[historicalId] = row;
      delete people[id];
    } else {
      const damage = PEOPLE_HARM_RULE.health.resident - row.health;
      people[id] = {...row, kind: 'main', health: PEOPLE_HARM_RULE.health.main - damage};
    }
  }
  return people ? {...harm, people} : harm;
}

// Captive and rescued people keep their own names even when they share a model.
export function harmPersonId({id, harmId}) {
  if (harmId) return harmId;
  const at = id.match(/^(?:pen|rescued|checkpoint)\/(finch|marigold|grower-[1-7])$/);
  return at ? at[1] : id;
}

export function personCondition(harm, person, night) {
  const id = harmPersonId(person);
  const row = own(harm?.people, id);
  const kind = kindOf(id);
  const maxHealth = PEOPLE_HARM_RULE.health[kind];
  const dead = row?.health === 0;
  const injured = !!row && !dead && row.night >= night;
  const bandaged = !!row && !dead && row.night + 1 === night;
  return {id, kind, health: dead || injured ? row.health : maxHealth, maxHealth, dead, injured, bandaged};
}

export function applyPeopleInjuries(previous, cast, injuries, night, previousExile = null) {
  let harm = previous, exile = previousExile;
  const events = [];
  if (!validNight(night)) return {harm, exile, events};
  const byId = new Map(cast.filter(canHarmOwnPerson).map(person => [person.id, person]));
  for (const hit of injuries) {
    const person = byId.get(hit.personId);
    if (!person || !Number.isFinite(hit.damage) || !(hit.damage > 0) || !validId(harmPersonId(person))) continue;
    const before = personCondition(harm, person, night);
    if (before.dead) continue;
    const floor = hit.item === 'car' && hit.cause === 'bump' ? Math.min(before.health, 1) : 0;
    const health = Math.max(floor, before.health - hit.damage);
    if (health === before.health) continue;
    const event = {personId: before.id, position: {...hit.position}, cause: hit.cause, item: hit.item, health};
    if (health === 0 && before.kind === 'main') {
      events.push({type: 'peopleHarmMissionFailed', ...event});
      break;
    }

    const source = harm ?? newPeopleHarm();
    const killings = source.killings + (health === 0 ? 1 : 0);
    harm = {...source, killings, warned: killings > 0, people: {...source.people,
      [before.id]: {kind: before.kind, health, night}}};
    events.push({type: health === 0 ? 'personKilled' : 'personHurt', ...event});
    if (health === 0 && killings === 1) events.push({type: 'peopleHarmWarning', ...event, killings});
    if (health === 0 && killings >= 2) {
      const wasClosed = exile?.gateClosed === true;
      exile = recordTinTownKilling(exile, harm, before.id);
      if (!wasClosed) events.push({type: 'peopleHarmExile', ...event, killings});
    }
  }
  return {harm, exile, events};
}
