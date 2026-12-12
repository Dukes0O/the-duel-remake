import {applyChoice, hearthHeatNeeded, ledgerPageData} from '../../story/ledger.js';
import {day4Dot, day4DotReply, day4FriendScene, day4Gate, day4Kiln, day4Odessa, day4OutingScene, day4Pie,
  day4PlateLine, day4RaidIntro, day4Rule, day4RuleReply, day4School, day4SchoolRefusal, day4Ships,
  day4PotReturn, day4ShipsBroken, day4ShipsSurround, day4ShipsThanks, day4TowerKeeper, day4TowerSite, day4Woodpile} from '../../story/scenes/day-4.js';
import {advanceFordGuide, day3Job, day3Riders, shipsCamera} from './day-3.js';
import {day3HasWatch, day3RaidCount} from './day-3-rule.js';
import {pathLength, sliceLine} from '../scablands-ways.js';
import {applyDay4Raid, finishDay4, prepareDay4Evening} from './day-4-close.js';
import {createDay4, day4Friends, day4Promise, day4TowerKeepers, answerDay4, giveDay4Pie, IMRE_PROMISE,
  sendDay4Friend, settleDay4Gas, settleDay4Ships, settleDay4Tower, spendDay4RoadHelp, takeDay4Outing} from './day-4-rule.js';
import {day4CraneStep, day4GasRoad, day4GirdersStep, day4ShipsPot, day4ShipsStep, SHIPS_RING_BACK} from './day-4-outing.js';
import {answerMesaRadio, MESA_RADIO_ID, MESA_RESERVE_GAS_LOSS, mesaRescueEffects, mesaTunnelSegments, mesaTrouble,
  pendingMesaAnswer, settleMesaAtDusk} from './day-3-mesa-rule.js';
import {mesaRadioScene} from './day-3-mesa.js';
import {NIGHT_2_SITES, night2Point} from './night-2-sites.js';
import {townRaidStep} from './town-raid.js';
import {setStoryPersonAction} from './story-people.js';
import {gasRunJob} from './gas-run.js';
import {escortCarStart, escortTruckStart} from './steps/escort.js';

const ID = 'story-day-4';
const gate = NIGHT_2_SITES.gateOutside.position;
const kiln = night2Point(6027.25, 2.375);
const hearth = NIGHT_2_SITES.hearthApproach.position;
const at = (point, dx, dz) => night2Point(point.x + dx, point.z + dz);
const person = (id, point, dx, dz, extra = {}) => ({id, position: at(point, dx, dz), yaw: 0, ...extra});
const stage = (point, positions, light = 'day') => ({footStart: {...point, heading: Math.PI},
  vehicle: null, positions, light, resetActors: true});
// DAY-4-LIGHT-AND-STEP: the kiln's count, the rule at the hearth and the raid's call are at dusk, and the raid after them is lit as
// dusk, so these steps are lit as dusk from their first frame on (the renderer reads `evening`).
const DUSK = Object.freeze({evening: 1});
const talk = (id, scene, then, properties = {}) => ({id, kind: 'talk', scene, then, ...properties});
const action = (id, then, properties = {}) => talk(id, null, then, properties);
const cameraAt = (point, eye, look, fov) => ({
  position: {x: point.x + eye[0], y: point.y + eye[1], z: point.z + eye[2]},
  target: {x: point.x + look[0], y: point.y + look[1], z: point.z + look[2]}, fov,
});
const queueCamera = cameraAt(gate, [13, 5, 26], [0, 1.6, 9], 54);
// Look across the serving hatch from outside the family line. Dot and her van
// stand left of the options panel, with the school and families beyond her.
const dotCamera = cameraAt(gate, [-7.2, 2.8, 14.4], [4.8, .1, 10.1], 47);
const schoolCamera = cameraAt(gate, [8.7, 2.7, 13], [1.1, 1.05, 7], 48);
const kilnCamera = cameraAt(kiln, [6.5, 2.35, 10], [.8, 1.35, 2.4], 51);
// DAY-4-SCREENS: the rule's choices fill the screen from its third to its right edge, so the hearth camera looks across the
// hearth and the two who talk stand in the left third: Auntie Solder at about 27 percent across, Cinder at about 15.
const hearthCamera = cameraAt(hearth, [-5, 2.9, 6.7], [3.35, 1.1, 2.63], 52);
export const DAY_4_HEARTH_CAMERA = hearthCamera;

export const day4FirstScene = () => gate;

export function day4Page(ledger) {
  const page = ledgerPageData(ledger);
  if (!page) return null;
  const captions = {
    'dot-pies': 'Dot brings a pie to the gate each morning.',
    'dot-bakes-for-school': 'Dot bakes for the school.',
    'dot-promise-broken': 'Dot remembers the ember you promised.',
    'school-fire-long-cold': 'The school has fire through the Long Cold.',
    'school-fire-one-night': 'The school has fire for one night.',
    'school-sent-away': 'You sent the school away cold.',
    'bess-plated': 'Odessa plated Bess’s tank.',
    'imre-embers-paid': 'The Deck Folk received their embers.',
    'imre-promise-broken': 'Captain Imre logged two embers promised and not received.',
    'rule-fire-for-work': 'Tin Town offers fire for work.',
    'rule-fire-for-anyone': 'Tin Town offers fire for anyone.',
    'rule-fire-for-tin-town': 'Tin Town keeps its fire for its own people.',
    'day-4/girders-left-on-road': 'You left girders on the road.',
    'day-4/ships-pot-lost': 'The pot did not reach the ships.',
    'families-left': 'Two families took the East Road at dawn.',
  };
  return {...page, memories: ledger.marks.flatMap(id => Object.hasOwn(captions, id) ? [captions[id]] : [])};
}

export function day4Remembered(ledger) {
  if (ledger.marks.includes('imre-promise-broken')) return 'Captain Imre remembers the embers that never came.';
  if (ledger.marks.includes('school-sent-away')) return 'Bo remembers that the school went away cold.';
  return 'Auntie Solder remembers the rule you gave her at the gate.';
}

export function day4QueuePeople(queue) {
  return [
    person('auntie-solder', gate, -2.1, -2), person('cinder', gate, 2.1, -2),
    person('odessa', gate, -2.6, 4.7),
    ...(queue.dot ? [person('dot', gate, 1.8, 4.2)] : []),
    ...(queue.school ? [person('miss-quill', gate, 2.1, 6.6),
      // Bo looks at the player's car, in its place at the gate, and not at whoever speaks.
      person('bo', gate, .9, 7.2, {lookAt: NIGHT_2_SITES.car})] : []),
    // The line of families (PEOPLE-REBUILD-LATER-NIGHTS) stands as one group at the queue's end, each on a body of
    // its own with its bedding: the man with his mattress, the child at his left hand, the woman with her bundle and
    // pan, and the old woman in her blanket behind them.
    ...(queue.families ? [
      person('day-4-family-1', gate, 1.6, 11.2),
      person('day-4-family-4', gate, .97, 11.2),
      person('day-4-family-2', gate, 3.2, 11.3),
      person('day-4-family-3', gate, 2.3, 12.7),
    ] : []),
  ];
}

const asks = {'dot': day4Dot, school: day4School, odessa: day4Odessa, woodpile: day4Woodpile,
  'outing': day4OutingScene, friend: day4FriendScene};
const results = ['day3Arrived', 'day3Stopped', 'day3Wrecked'];

function replaceStep(job, id, edit) {
  job.steps = job.steps.map(step => step.id === id ? {...step, ...edit} : step);
}

function go(job, id) {
  const index = id === 'done' ? job.steps.length : job.steps.findIndex(step => step.id === id);
  if (index < 0) throw new Error('Unknown Day 4 step ' + id);
  job.stepIndex = index;
  job.stepState = {};
  job.done = id === 'done';
}

const nextAsk = (state, start) => {
  const order = ['dot', 'school', 'odessa'];
  return order.slice(start).find(id => id === 'odessa' || state.queue[id]) ?? 'odessa';
};
const outingStart = {ships: 'ships-drive', tower: 'haul-girders', gas: 'gas-pick'};

function startWithFriend(state, next) {
  if (day4Friends(state).length) go(next, 'friend');
  else go(next, outingStart[state.outing] ?? 'kiln-count');
}

function answerAsk(chapter, step, selected, next) {
  const prior = chapter.ledger;
  const answered = answerDay4(chapter, step, selected);
  if (answered === chapter) return chapter;
  if (step === 'dot') {
    const reply = day4DotReply(selected, prior);
    if (reply) {
      replaceStep(next, 'dot-reply', {scene: reply, then: nextAsk(answered, 1)});
      go(next, 'dot-reply');
    } else go(next, nextAsk(answered, 1));
  }
  if (step === 'school') go(next, selected === 'school-no' ? 'school-refusal' : 'odessa');
  return answered;
}

function chooseOuting(chapter, choice, next) {
  if (choice === 'tower') {
    go(next, 'tower-site');
    return chapter;
  }
  const current = choice === 'outing-pass' ? chapter : takeDay4Outing(chapter, choice);
  startWithFriend(current, next);
  return current;
}

function routeChoice(chapter, step, selected, next) {
  if (!selected) {
    if (step.id === 'gate' && next.steps[next.stepIndex]?.id !== 'gate') go(next, nextAsk(chapter, 0));
    return chapter;
  }
  const {id} = step;
  if (['dot', 'school', 'odessa', 'woodpile', 'rule'].includes(id)) return answerAsk(chapter, id, selected, next);
  if (id === 'outing') return chooseOuting(chapter, selected, next);
  if (id === 'tower-site') return {...chapter, chosenSite: selected};
  if (id === 'tower-keeper') {
    const nextChapter = takeDay4Outing(chapter, 'tower', {tower: chapter.chosenSite, keeper: selected});
    startWithFriend(nextChapter, next);
    return nextChapter;
  }
  if (id === 'friend') {
    go(next, outingStart[chapter.outing] ?? 'kiln-count');
    return selected === 'friend-pass' ? chapter : sendDay4Friend(chapter, selected);
  }
  if (id === 'ships-surround') {
    if (selected === 'ships-hand-down') {
      go(next, 'kiln-count');
      return settleDay4Ships(chapter, {surrendered: true});
    }
    const helped = selected === 'ships-hold-on' ? spendDay4RoadHelp(chapter, chapter.roadFriend) : chapter;
    go(next, 'ships-breakout');
    next.stepState = {...chapter.surrounded, boxed: 0, aid: helped !== chapter};
    return helped;
  }
  if (id === 'gas-pick') {
    const tunnel = selected === 'tunnel';
    go(next, tunnel ? 'day-4-gas-tunnel' : 'day-4-gas-well');
    return {...chapter, gasRoad: selected, gasTank: 100, gasHoles: 0};
  }
  if (id === 'pie' && selected.startsWith('pie/')) return giveDay4Pie(chapter, selected.slice(4));
  return chapter;
}

function plannedGas(chapter, base) {
  const road = chapter.gasRoad;
  const bridge = base.id === 'day-4-gas-bridge';
  if (bridge && chapter.ledger.marks.includes('paid-ash-toll')) {
    return {...base, barriers: [], blocks: [], ashOnBridge: null, what: 'Follow Bess across the cleared bridge.',
      chapterStage: {...base.chapterStage, positions: []}};
  }
  if (bridge || base.id === 'day-4-gas-ships') {
    const groups = bridge ? 1 : day3RaidCount(chapter.ledger);
    return {...base, ...day3Riders(base.path, groups, base.plated ? 4 : 3),
      ...(road === 'ships' && {chapterStage: {...base.chapterStage, light: 'dark'}})};
  }
  return {...base, ...(road === 'ships' && {chapterStage: {...base.chapterStage, light: 'dark'}})};
}

function mapGasRaid(chapter, next, road) {
  if (road.type === 'day3Wrecked' || road.type === 'day3Stopped') {
    go(next, 'kiln-count');
    return settleDay4Gas(chapter, {gas: road.gas, stopped: road.type === 'day3Stopped', wrecked: road.type === 'day3Wrecked'});
  }
  const justEnded = chapter.activeGas;
  if (justEnded === 'day-4-gas-well') go(next, 'day-4-gas-' + chapter.gasRoad);
  if (justEnded === 'day-4-gas-home') {
    const pending = pendingMesaAnswer(chapter.ledger);
    const reply = pending?.answer ?? chapter.mesaAnswer?.answer;
    const settled = pending ? applyMesaReply(chapter, pending.answer, pending.reached) : chapter;
    return settleDay4Gas(settled, {gas: road.gas - (reply === 'go-now' ? MESA_RESERVE_GAS_LOSS : 0)});
  }
  return {...chapter, gasTank: road.gas, gasHoles: road.holes};
}

function gasPick(ledger) {
  const roads = ledger.marks.includes('tunnel-open') ? [['tunnel', 'Under the mesa']] : [
    ['bridge', 'The Girder Bridge'], ['ships', 'The long road by the ships'],
    ...(['Friendly', 'Sworn'].includes(ledger.words.walkers) ? [['ford', 'The South Ford']] : []),
  ];
  return {lines: [{speaker: 'moss', words: 'Which road shall I take?'},
    ...(ledger.marks.includes('bess-plated') ? [day4PlateLine] : [])],
    choices: roads.map(([id, words]) => ({id, words}))};
}

function prepareStep(worldJob, chapter, upcoming, next, difficulty) {
  const {id} = upcoming;
  if (id === 'ships-drive' || id === 'ships-breakout') return {...upcoming, ...day4ShipsPot(difficulty)};
  if (Object.hasOwn(asks, id)) return {...upcoming, scene: asks[id](chapter)};
  if (id === 'ships-pot-return') return {...upcoming, scene: day4PotReturn(chapter.potLoss)};
  if (id === 'ships-surround') return {...upcoming, scene: day4ShipsSurround(chapter.roadFriend)};
  if (id === 'tower-site') return {...upcoming, scene: day4TowerSite(chapter.ledger)};
  if (id === 'tower-keeper') return {...upcoming, scene: day4TowerKeeper(chapter.ledger)};
  if (id === 'gas-pick') return {...upcoming, scene: gasPick(chapter.ledger)};
  if (id === 'rule-reply') return {...upcoming, scene: day4RuleReply(chapter.rule)};
  // DAY-4-SHIPS: the cut from the ships brings the car home with the player, to the car's place at Tin Town's gate.
  if (id === 'kiln-count') return {...upcoming, embers: chapter.gas?.baked ?? 0,
    ...(chapter.outing === 'ships' && {chapterStage: {...upcoming.chapterStage, carStart: NIGHT_2_SITES.car}})};
  if (id === 'kiln') return {...upcoming, scene: day4Kiln(chapter.gas, hearthHeatNeeded(chapter.ledger)),
    then: chapter.ledger.marks.includes('imre-promise-broken') ? 'ships-broken' : 'rule'};
  if (id === 'pie') return {...upcoming, scene: day4Pie(chapter.ledger)};
  if (id === 'town-raid') {
    const raid = townRaidStep({ledger: chapter.ledger, towerKeepers: day4TowerKeepers(chapter.ledger)});
    if (chapter.ledger.marks.includes('west-fence-mended')) {
      raid.westEntries = [];
      raid.entries = raid.entries.filter(entry => entry.side !== 'west');
      raid.memory = {...raid.memory, paths: false};
    }
    return {...raid, skipAnnouncement: true, bankCost: hearthHeatNeeded(chapter.ledger),
      then: chapter.ledger.marks.includes('dot-pies') ? 'pie' : 'done'};
  }
  if (upcoming.kind === 'day-3-road') {
    next.stepState = {gas: chapter.gasTank, holes: chapter.gasHoles, gasLoaded: true};
    return plannedGas(chapter, upcoming);
  }
  return upcoming;
}

function applyMesaReply(chapter, id, reached = false) {
  const answer = answerMesaRadio(chapter.ledger, id);
  let {ledger} = applyChoice(chapter.ledger, {id: MESA_RADIO_ID + '/' + id, effects: answer?.effects ?? []});
  if (reached) ledger = applyChoice(ledger, {id: 'day-4/mesa-reached', effects: mesaRescueEffects(ledger)}).ledger;
  return {...chapter, ledger, world: {...chapter.world, ledger}};
}

function rescueAtMesa(worldJob, chapter, step, next) {
  if (!chapter.mesaAnswer || chapter.mesaAnswer.answer !== 'go-now' || !worldJob.mesaReached ||
      !['day-3-road', 'day-4-girders', 'day-4-ships'].includes(step.kind)) return chapter;
  const rescued = applyMesaReply(chapter, 'go-now', true);
  const remaining = Math.max(0, (next.stepState.gas ?? chapter.gasTank ?? 100) - MESA_RESERVE_GAS_LOSS);
  go(next, 'kiln-count');
  if (rescued.outing === 'gas') return settleDay4Gas(rescued, {gas: remaining});
  if (rescued.outing === 'tower') return settleDay4Tower(rescued, false);
  return settleDay4Ships(rescued);
}

function resumeMesa(worldJob, chapter, previous, next) {
  if (!worldJob.definition.mesaEnabled || next.stepIndex !== previous ||
      chapter.ledger.marks.includes('mesa-radio-answered')) return chapter;
  const step = next.steps[previous];
  if (!['day-3-road', 'day-4-ships', 'day-4-girders'].includes(step.kind)) return chapter;
  const who = mesaTrouble(chapter.ledger);
  if (!who) return chapter;
  const pending = pendingMesaAnswer(chapter.ledger);
  const travelled = next.stepState.roadSeconds ?? next.stepState.elapsed ?? next.stepState.outingSeconds ?? 0;
  if (!chapter.mesaRadioShown && (pending || travelled >= 70)) {
    if (pending) {
      worldJob.mesaRadioAnswer = pending.answer;
      worldJob.mesaReached = pending.reached;
      return {...chapter, mesaRadioShown: true, mesaAnswer: pending};
    }
    const resume = {...next.stepState};
    replaceStep(next, 'mesa-interrupt', {scene: mesaRadioScene(chapter.ledger, who)});
    go(next, 'mesa-interrupt');
    return {...chapter, mesaRadioShown: true, mesaResume: {id: step.id, state: resume}};
  }
  return chapter;
}

function advanceDay4(worldJob, previous, next, {difficulty = 'medium'} = {}) {
  const step = worldJob.job.steps[previous];
  let chapter = worldJob.chapter;
  const selected = next.events.find(event => event.type === 'talkChoice')?.id;
  if (step.id === 'mesa-interrupt' && selected) {
    chapter = applyMesaReply(chapter, selected);
    worldJob.mesaRadioAnswer = selected;
    if (selected === 'go-now') chapter = {...chapter, mesaAnswer: {answer: selected, reached: false}};
    go(next, chapter.mesaResume.id);
    next.stepState = chapter.mesaResume.state;
    const resumed = next.steps[next.stepIndex];
    replaceStep(next, resumed.id, {chapterStage: null});
  } else chapter = routeChoice(chapter, step, selected, next);
  if (step.id === 'ships-pot-return' && next.stepIndex !== previous) chapter = {...chapter, potLossSaid: true};
  if (selected && step.id === 'rule') next.events.push({type: 'day4Cue', cue: 'story.rule.shouted'});
  const boxed = next.events.find(event => event.type === 'day4Boxed');
  if (boxed) chapter = {...chapter, surrounded: boxed.state, roadFriend: boxed.helper};
  for (const event of next.events) {
    if (event.type === 'day4PotLost') chapter = {...chapter, potLoss: event.text};
    if (event.type === 'day4Ships') chapter = settleDay4Ships(chapter, event);
    if (event.type === 'day4GirdersLost') chapter = {...settleDay4Tower(chapter, false), wrecked: event.wrecked};
    if (event.type === 'day4TowerRaised') chapter = settleDay4Tower(chapter, true);
    if (event.type === 'day4Cue' && event.id === 'tower-upright')
      for (const person of worldJob.storyPeople) setStoryPersonAction(person, 'wave');
    if (results.includes(event.type)) chapter = mapGasRaid(chapter, next, event);
    if (event.type === 'townRaidResult') chapter = applyDay4Raid(chapter, event.result);
  }
  chapter = rescueAtMesa(worldJob, chapter, step, next);
  chapter = resumeMesa(worldJob, chapter, previous, next);
  if (step.id === 'town-raid' && (next.done || next.stepIndex !== previous) && worldJob.definition.mesaEnabled &&
      !chapter.atStart.ledger.marks.includes('mesa-apprentice-and-machine-taken') &&
      settleMesaAtDusk(chapter.ledger).marks.includes('mesa-apprentice-and-machine-taken')) {
    replaceStep(next, 'mesa-captured-word', {then: chapter.ledger.marks.includes('dot-pies') ? 'pie' : 'done'});
    go(next, 'mesa-captured-word');
  }
  if (next.stepIndex !== previous && !next.done) {
    let upcoming = next.steps[next.stepIndex];
    if (upcoming.id === 'kiln-count' && chapter.potLoss && !chapter.potLossSaid) {
      go(next, 'ships-pot-return');
      upcoming = next.steps[next.stepIndex];
    }
    const returningFromMesa = step.id === 'mesa-interrupt';
    if (upcoming.id === 'kiln-count') chapter = prepareDay4Evening(chapter, {holds: worldJob.open?.holds});
    if (!returningFromMesa) upcoming = prepareStep(worldJob, chapter, upcoming, next, difficulty);
    replaceStep(next, upcoming.id, upcoming);
    if (upcoming.kind === 'day-3-road') chapter = {...chapter, activeGas: upcoming.id};
    if (upcoming.chapterStage) chapter = {...chapter, night: upcoming.chapterStage.light === 'dark'};
  }
  const road = next.steps[next.stepIndex];
  if (road?.kind === 'day-3-road') {
    const length = pathLength(road.path.map(row => row.position));
    const progress = next.stepState.roadMetres ?? 0;
    const lantern = advanceFordGuide(worldJob, road, progress);
    const mapMarks = day3HasWatch(chapter.ledger, chapter.night) ? (road.gasRaids ?? [])
      .filter(raid => progress < raid.share * length && progress + road.speed * 60 >= raid.share * length)
      .map(raid => ({id: raid.id, kind: 'rider', position: raid.place.position})) : [];
    chapter = {...chapter, lantern, mapMarks};
  } else if (chapter.mapMarks?.length || chapter.lantern) chapter = {...chapter, mapMarks: [], lantern: null};
  if (next.done) {
    chapter = finishDay4(chapter, {holds: worldJob.open?.holds, mesaEnabled: worldJob.definition.mesaEnabled});
    chapter = {...chapter, page: day4Page(chapter.ledger), remembered: day4Remembered(chapter.ledger)};
  }
  worldJob.chapter = chapter;
}

const lifecycle = {
  begin(worldJob) {
    const {chapterWorld, chapterSnapshot} = worldJob.definition;
    worldJob.chapter = {...createDay4(chapterWorld), savedAtStart: chapterSnapshot};
  },
  advance: advanceDay4,
};

function day4TunnelGasStep(ledger) {
  const step = gasRunJob({road: 'long', mesaTunnel: true}).steps[0];
  const start = step.path.findIndex(row => row.id === 'mesa-approach');
  const end = step.path.findIndex(row => row.id === 'mesa-clear');
  const path = step.path.slice(Math.max(0, start - 17), end + 18);
  const position = escortCarStart(path, 13, 4, 24);
  return day4GasRoad({...step, kind: 'day-3-road', gasLoad: true, path, destination: path.at(-1),
    actor: {...step.actor, path, start: escortTruckStart(path, 24)}, arrival: null, startLineId: null, ambushes: [],
    what: 'Follow Big Bess through the tunnel.',
    chapterStage: {carStart: position, vehicle: null, positions: [], light: 'day', resetActors: true}}, ledger, 'day-4-gas-tunnel', 'day-4-gas-home');
}

function copiedGasSteps(base, ledger) {
  const copy = (id, then) => day4GasRoad(base.steps.find(step => step.id === 'road-' + id),
    ledger, 'day-4-gas-' + id, then);
  return [copy('well', 'day-4-gas-bridge'), ...['bridge', 'ships', 'ford'].map(id => copy(id, 'day-4-gas-home')),
    copy('home', 'kiln-count'), day4TunnelGasStep(ledger)];
}

// DAY-4-SHIPS: Imre's thanks looks at the ships from the road's last 34 m, the ring's edge, as Day 3's ships talk does.
// DAY-4-ARRIVAL-AND-GATE: the road now stops SHIPS_RING_BACK metres short of where it did, so the camera keeps its old place, 34 m
// short of the old end: a point 4 m past the new one along the road's last stretch. (From 90 m the hull drew as a black wall.)
function shipsThanksCamera(ships) {
  const points = ships.path.map(row => row.position), end = pathLength(points);
  const last = points.at(-1), before = sliceLine(points, end - 1, end - .99)[0], run = Math.hypot(last.x - before.x, last.z - before.z) || 1;
  const ahead = SHIPS_RING_BACK - 34;
  return shipsCamera({x: last.x + (last.x - before.x) / run * ahead, z: last.z + (last.z - before.z) / run * ahead});
}

export function day4Job(seed, {world, snapshot = null, mesaEnabled = true}) {
  const chapter = createDay4(world), {ledger, queue} = chapter;
  const day3 = day3Job(seed, {world, snapshot});
  const atGate = stage(at(gate, 0, 21), day4QueuePeople(queue), 'dawn');
  const atKiln = stage(at(kiln, 3.8, 6.3), [person('cinder', kiln, 1.5, 3.9, {yaw: .76})], 'dusk');
  const atHearth = stage(at(hearth, 1, 2), [person('auntie-solder', hearth, 1, 0, {action: 'sit'}),
    person('cinder', hearth, -.8, 0)], 'dusk');
  const ships = day4ShipsStep(ledger);
  return {id: ID, seed: ledger.seed, name: 'Word gets round', startsAtOnce: true, escortTruck: 'big-bess',
    chapterWorld: world, chapterSnapshot: snapshot, chapterLifecycle: lifecycle, captions: day3.captions,
    mesaEnabled, ...(mesaEnabled && ledger.marks.includes('tunnel-open') && {groundTunnels: mesaTunnelSegments()}),
    steps: [
      talk('gate', day4Gate(ledger), 'odessa', {chapterStage: atGate, sceneCamera: queueCamera}),
      action('dot', 'odessa', {sceneCamera: dotCamera}), action('dot-reply', 'odessa', {sceneCamera: dotCamera}),
      action('school', 'odessa', {sceneCamera: schoolCamera}),
      talk('school-refusal', day4SchoolRefusal, 'odessa', {sceneCamera: schoolCamera}),
      action('odessa', 'woodpile'), action('woodpile', day4Promise(ledger, IMRE_PROMISE) ? 'ships-radio' : 'outing'),
      talk('ships-radio', day4Ships, 'outing'), action('outing', 'kiln-count'),
      action('tower-site', 'tower-keeper'), action('tower-keeper', 'haul-girders'), action('friend', 'kiln-count'),
      action('ships-pot-return', 'kiln-count', {
        chapterStage: {...atGate, light: 'day', carStart: NIGHT_2_SITES.car, positions: [person('auntie-solder', gate, -2.1, -2)]},
        sceneCamera: queueCamera}),
      ships, talk('ships-thanks', day4ShipsThanks, 'kiln-count', {sceneCamera: shipsThanksCamera(ships)}),
      action('ships-surround', 'kiln-count', {potOnCar: true}),
      {...ships, id: 'ships-breakout', breakingOut: true, chapterStage: null},
      day4GirdersStep(), day4CraneStep(), action('gas-pick', 'day-4-gas-well'),
      ...copiedGasSteps(day3, ledger),
      action('mesa-interrupt', 'kiln-count'),
      {id: 'kiln-count', kind: 'day-3-kiln', then: 'kiln', what: 'Watch Cinder count the embers.', stationary: true,
        seconds: 3.5, chapterStage: atKiln, sceneCamera: kilnCamera, ...DUSK},
      action('kiln', 'rule', DUSK), talk('ships-broken', day4ShipsBroken, 'rule', DUSK),
      talk('rule', day4Rule, 'rule-reply', {chapterStage: atHearth, sceneCamera: hearthCamera, ...DUSK}),
      action('rule-reply', 'raid-intro', {sceneCamera: hearthCamera, ...DUSK}),
      talk('raid-intro', day4RaidIntro, 'town-raid', {sceneCamera: hearthCamera, ...DUSK}),
      {...townRaidStep({ledger}), then: 'done'},
      talk('mesa-captured-word', {lines: [{speaker: 'auntie-solder', radio: true,
        words: "The Ash Men have our apprentice and Mabel. We'll have to go and get them."}]}, 'done'),
      action('pie', 'done', {chapterStage: {...atHearth, light: 'dawn'}}),
    ],
  };
}
