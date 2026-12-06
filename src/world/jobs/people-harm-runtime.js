// Native impacts enter once and are drained before the world step can save.
import {applyPeopleInjuries, canHarmOwnPerson, HARM_WARNING, harmPersonId, PEOPLE_HARM_RULE, personCondition} from './people-harm.js';
import {createStoryPeople} from './story-people.js';
import {FOOT_FIGHT_RULE} from './foot-fight-rule.js';
import {canUseFrom, clearToolLine} from './steps/reach.js';
import {EXILE_GATE_DROP, insideTinTown} from '../tin-town-exile-places.js';
import {chapterForJob} from '../../story/chapters.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const validPoint = point => [point?.x, point?.y, point?.z].every(Number.isFinite);
// The scenic Tin Town kit draws these five people in order before its two Ash Man props.
const TIN_TOWN_FOLK = ['auntie-solder', 'moss', 'tin-cook', 'tin-porter', 'tin-child'];

export function beginPeopleHarm(duel, world) {
  if (duel.featureFlags?.enabled('people-harm') !== true) return;
  world.peopleHarmOn = true;
  world.peopleHarmAtStart = world.open?.world.open.peopleHarm ?? world.definition.peopleHarmAtStart ?? null;
  world.peopleHarm = world.peopleHarmAtStart;
  world.tinTownExileAtStart = world.open?.world.open.tinTownExile ?? world.definition.tinTownExileAtStart ?? null;
  world.tinTownExile = world.tinTownExileAtStart;
  const appointment = everburnAppointment(world);
  if (appointment) {
    // Use the same live person for the body, contact and bandage.
    world.peopleHarmPlaced = appointment.id;
    world.storyPeople = [...(world.storyPeople ?? []), ...createStoryPeople([appointment])];
    world.solidGrid.setPeople([]);
    world.solidGrid.setStoryPeople(world.storyPeople);
  }
  syncPeopleHarmTown(world);
}

export function syncPeopleHarmTown(world) {
  const grid = world.solidGrid;
  if (grid?.townPeople?.length > 2) {
    world.peopleHarmTown = grid.townPeople.flatMap(solid => {
      const index = Number(solid.id.slice('tin-town-folk-'.length));
      return index < TIN_TOWN_FOLK.length ? [{id: TIN_TOWN_FOLK[index], position: {x: solid.x, y: solid.y, z: solid.z}}] : [];
    });
    grid.setTownPeople(true, false, TIN_TOWN_FOLK.length);
  }
  // In free roam these same people have their own routines. In authored jobs
  // a current appointment supplies the real body when it names one of them.
  if (world.open || !world.peopleHarmTown) return;
  const present = world.storyPeople ?? [];
  const night = peopleHarmNight(world);
  const missing = world.peopleHarmTown.filter(person => !present.some(actor => actor.id === person.id) &&
    !personCondition(world.peopleHarm, person, night).dead);
  if (!missing.length) return;
  world.storyPeople = [...present, ...createStoryPeople(missing)];
  grid.setStoryPeople(world.storyPeople);
}

export function peopleHarmNight(world) {
  return world.open?.world.ledger.night ?? world.night1?.opening.night ?? world.night2?.opening.night ??
    world.definition.peopleHarmNight ?? 1;
}

export function queuePersonInjury(duel, hit) {
  const {state} = duel, world = state.arena?.worldJob;
  if (!world?.peopleHarmOn || world.peopleHarmFailure || state.status !== 'racing' || state.paused ||
      typeof hit.personId !== 'string' || typeof hit.item !== 'string' || typeof hit.cause !== 'string' ||
      !validPoint(hit.position) || !Number.isFinite(hit.at) || !(hit.damage > 0) || !Number.isFinite(hit.damage)) return;
  const person = world.storyPeople?.find(actor => actor.id === hit.personId);
  if (!person || !canHarmOwnPerson(person)) return;
  const contacts = world.lastPeopleImpact ??= new Map();
  const key = harmPersonId(person) + '/' + hit.item;
  if ((contacts.get(key) ?? -Infinity) >= hit.at) return;
  contacts.set(key, hit.at);
  (world.personInjuries ??= []).push({...hit, position: {...hit.position}});
}

function everburnAppointment(world) {
  const step = world.job?.steps[world.job.stepIndex];
  let id, position, faces;
  if (world.definition.id === 'everburn-hot-delivery' && step?.pickup) {
    id = 'cinder';
    position = (step.pickup.figure ?? step.pickup.place).position;
    faces = step.carStart;
  } else if (world.definition.id === 'everburn-get-out-and-walk' && step?.auntie) {
    id = 'auntie-solder';
    position = step.auntie.position;
    faces = step.meeting.position;
  }
  if (!position || world.storyPeople?.some(person => person.id === id)) return null;
  const yaw = Math.atan2(faces.x - position.x, faces.z - position.z);
  return {id, position, yaw};
}

export function peopleHarmSolidGrid(world) {
  return world.footFightWalking ?? world.solidGrid?.walking;
}

function report(duel, person, item, cause, damage, at) {
  duel.emit({personInjured: {personId: person.id, item, cause, damage, at, position: {...person.position}}});
}

export function livePeopleForHarm(world) {
  const night = peopleHarmNight(world);
  return (world.storyPeople ?? []).filter(person => canHarmOwnPerson(person) &&
    !personCondition(world.peopleHarm, person, night).dead);
}

export function reportPeopleBolt(duel, person) {
  report(duel, person, 'crossbow', 'shot', PEOPLE_HARM_RULE.boltDamage, duel.state.stageTimeSec);
}

export function reportPeopleBlast(duel, at, radius, item, direct) {
  const world = duel.state.arena?.worldJob;
  if (!world?.peopleHarmOn || !(radius > 0)) return;
  const grid = peopleHarmSolidGrid(world);
  for (const person of livePeopleForHarm(world)) {
    const chest = {...person.position, y: person.position.y + Math.min(.85, person.height / 2)};
    if (person.id !== direct?.id && (distance(at, chest) > radius ||
        grid && !clearToolLine(at, chest, grid, person.id))) continue;
    report(duel, person, item, 'blast', PEOPLE_HARM_RULE.rpgDamage, duel.state.stageTimeSec);
  }
}

export function reportPeopleBrand(duel, world, fighter, events, liveBrand) {
  if (!world.peopleHarmOn || !liveBrand || !fighter?.position || fighter.knockedDown) return;
  const time = duel.state.stageTimeSec;
  const {reach, halfArc, cooldown} = FOOT_FIGHT_RULE.brand;
  if (time + 1e-9 < (world.peopleBrandAt ?? -Infinity) + cooldown) return;
  world.peopleBrandAt = time;
  // Existing fights get the one strike when it already landed on an opponent.
  if (events.some(event => !event.cause &&
      ['footEnemyHit', 'footEnemyDown', 'retreatMissionFighter'].includes(event.type))) return;
  const grid = peopleHarmSolidGrid(world);
  const from = fighter.position;
  let target = null, nearest = reach;
  for (const person of livePeopleForHarm(world)) {
    const at = person.position, gap = distance(from, at);
    const bearing = Math.atan2(at.x - from.x, at.z - from.z);
    if (gap > nearest || Math.cos(bearing - (fighter.yaw ?? 0)) < Math.cos(halfArc) ||
        !canUseFrom(from, {position: at, useSolidId: person.id}, reach, grid)) continue;
    target = person;
    nearest = gap;
  }
  if (target) report(duel, target, 'burning-brand', 'blow', PEOPLE_HARM_RULE.blowDamage, time);
}

function warn(duel, cast, event, listener) {
  const auntie = cast.find(person => harmPersonId(person) === 'auntie-solder');
  const near = auntie && validPoint(listener) && distance(auntie.position, listener) <= 15;
  const warning = near ? HARM_WARNING.auntie : HARM_WARNING.cinder;
  duel._storyCallout(warning.text, 6, true, true);
  duel.emit({peopleHarmWarning: {...event, speaker: near ? 'auntie-solder' : 'cinder', radio: !near},
    arenaTell: {id: warning.cue, cue: warning.cue, seconds: 0, ...(near ? {position: auntie.position} : {})}});
}

export function applyQueuedPeopleInjuries(duel, world, listener) {
  if (!world.peopleHarmOn || !world.personInjuries?.length) return;
  const hits = world.personInjuries;
  world.personInjuries = [];
  const cast = world.storyPeople ?? [];
  if (!listener && duel.state.onFoot) listener = duel.state.fighter;
  const {harm, exile, events} = applyPeopleInjuries(world.peopleHarm, cast, hits, peopleHarmNight(world), world.tinTownExile);
  if (harm !== world.peopleHarm) world.peopleHarm = harm;
  if (exile !== world.tinTownExile) setTinTownExile(world, exile);
  if (world.open && events.length) {
    const live = world.open.world;
    world.open = {...world.open, world: {...live, open: {...live.open, peopleHarm: harm}}};
  }
  const failed = events.some(event => event.type === 'peopleHarmMissionFailed');
  for (const event of events) {
    if (event.type === 'peopleHarmWarning') warn(duel, cast, event, listener);
    else if (event.type === 'peopleHarmMissionFailed') {
      world.peopleHarmFailure = event;
      duel.emit({peopleHarmMissionFailed: event,
        arenaTell: {id: 'people-harm-failed', cue: 'world.harm.mission-failed', seconds: 0}});
    } else if (event.type === 'peopleHarmExile') {
      if (failed) continue;
      const chapter = !!chapterForJob(world);
      const ejected = chapter || insideTinTown(event.position) || (validPoint(listener) && insideTinTown(listener));
      if (ejected) world.tinTownEjectionPending = true;
      const warning = ejected ? HARM_WARNING.auntie : HARM_WARNING.cinder;
      const text = ejected
        ? 'I warned you, and you did it again. The gate is shut to you until you have made it right with the families of the people you killed. You can sleep at the camp outside the wall.'
        : 'Auntie Solder has shut the gate to you. Nobody in Tin Town will let you in until you have made amends to the families. There is a camp outside the gate where you can sleep and save.';
      const auntie = cast.find(person => harmPersonId(person) === 'auntie-solder');
      duel._storyCallout(text, 9, true, true);
      duel.emit({peopleHarmExile: {...event, ejected, chapter, text},
        arenaTell: {id: warning.cue, cue: warning.cue, seconds: 0, ...(ejected && auntie && {position: auntie.position})}});
      duel.emit({arenaTell: {id: 'tin-town-exile-gate', cue: 'world.tintown.gate', position: EXILE_GATE_DROP.position, seconds: 0}});
    } else {
      const impact = event.type === 'personKilled' || event.item === 'burning-brand';
      duel.emit({[event.type]: event, ...(impact && {arenaTell: {id: event.personId, cue: 'fight.boof',
        position: event.position, seconds: 0}})});
    }
  }
}

export function setTinTownExile(world, exile) {
  world.tinTownExile = exile;
  if (world.open) {
    const live = world.open.world;
    world.open = {...world.open, world: {...live, open: {...live.open, tinTownExile: exile}}};
  }
}

export function tagHarmedPerson(world, person) {
  const condition = personCondition(world.peopleHarm, person, peopleHarmNight(world));
  person.health = condition.health;
  person.maxHealth = condition.maxHealth;
  person.injured = condition.injured;
  person.bandaged = condition.bandaged || condition.kind === 'main' && condition.injured;
  person.dead = condition.dead;
  return condition;
}
