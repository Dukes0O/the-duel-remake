import {hearthHeatNeeded, ledgerPageData} from '../../story/ledger.js';
import {day4Dot, day4DotReply, day4FriendScene, day4Gate, day4Kiln, day4Odessa, day4OutingScene, day4Pie,
  day4PlateLine, day4RaidIntro, day4Rule, day4RuleReply, day4School, day4SchoolRefusal, day4Ships,
  day4ShipsBroken, day4ShipsSurround, day4TowerKeeper, day4TowerSite, day4Woodpile} from '../../story/scenes/day-4.js';
import {day3Job, day3Riders} from './day-3.js';
import {day3HasWatch} from './day-3-rule.js';
import {pathLength} from '../scablands-ways.js';
import {applyDay4Raid, finishDay4, prepareDay4Evening} from './day-4-close.js';
import {createDay4, day4Friends, day4Outings, day4Promise, day4TowerKeepers, answerDay4, giveDay4Pie, IMRE_PROMISE,
  sendDay4Friend, settleDay4Gas, settleDay4Ships, settleDay4Tower, takeDay4Outing} from './day-4-rule.js';
import {day4CraneStep, day4GasRoad, day4GirdersStep, day4ShipsStep, day4TunnelGasStep} from './day-4-outing.js';
import {answerMesaRadio, MESA_RADIO_ID, MESA_RESERVE_GAS_LOSS, mesaMouth, mesaRescueEffects, mesaTunnelSegments, mesaTrouble,
  pendingMesaAnswer} from './day-3-mesa-rule.js';
import {mesaRadioScene} from './day-3-mesa.js';
import {applyChoice} from '../../story/ledger.js';
import {NIGHT_2_SITES, night2Point} from './night-2-sites.js';
import {townRaidStep} from './town-raid.js';

const ID = 'story-day-4';
const gate = NIGHT_2_SITES.gateOutside.position;
const forge = night2Point(5980, 12);
const hearth = NIGHT_2_SITES.hearthApproach.position;
const at = (point, dx, dz) => night2Point(point.x + dx, point.z + dz);
const person = (id, point, dx, dz, extra = {}) => ({id, position: at(point, dx, dz), yaw: 0, ...extra});
const stage = (point, positions, light = 'day') => ({footStart: {...point, heading: Math.PI},
  vehicle: null, positions, light, resetActors: true});
const onRoad = (positions, light, carStart) => ({carStart, vehicle: null, positions, light, resetActors: true});
const talk = (id, scene, then, properties = {}) => ({id, kind: 'talk', scene, then, ...properties});
const action = (id, then, properties = {}) => talk(id, null, then, properties);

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
    ...(queue.school ? [person('miss-quill', gate, 2.1, 6.6, {figure: 'walker-6'}),
      person('bo', gate, .9, 7.2, {figure: 'wim'})] : []),
    ...(queue.families ? [
      person('day-4-family-1', gate, 1.2, 10, {figure: 'moss'}),
      person('day-4-family-2', gate, 2.5, 12.2, {figure: 'dot'}),
      person('day-4-family-3', gate, 1.8, 15.2, {figure: 'cinder'}),
      person('day-4-family-4', gate, 3.2, 17.5, {figure: 'odessa'}),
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

function routeChoice(chapter, step, selected, next, previousState) {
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
    go(next, 'ships-breakout');
    next.stepState = {...chapter.surrounded, boxed: 0};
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
  if (base.id !== 'day-4-gas-well' && base.id !== 'day-4-gas-tunnel' && base.id !== 'day-4-gas-home') {
    const fought = base.id === 'day-4-gas-bridge' && !chapter.ledger.marks.includes('paid-ash-toll');
    const raids = base.id === 'day-4-gas-ford' ? {} : day3Riders(base.path, 2, base.plated ? 4 : 3);
    const bridge = fought || base.id !== 'day-4-gas-bridge' ? base :
      {...base, barriers: [], blocks: [], ashOnBridge: null, chapterStage: {...base.chapterStage, positions: []}};
    return {...bridge, ...raids};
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
  if (justEnded === 'day-4-gas-home') return settleDay4Gas(chapter, {gas: road.gas});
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

function prepareStep(worldJob, chapter, upcoming, next) {
  const {id} = upcoming;
  if (Object.hasOwn(asks, id)) return {...upcoming, scene: asks[id](chapter)};
  if (id === 'tower-site') return {...upcoming, scene: day4TowerSite(chapter.ledger)};
  if (id === 'tower-keeper') return {...upcoming, scene: day4TowerKeeper(chapter.ledger)};
  if (id === 'gas-pick') return {...upcoming, scene: gasPick(chapter.ledger)};
  if (id === 'rule-reply') return {...upcoming, scene: day4RuleReply(chapter.rule)};
  if (id === 'kiln-count') return {...upcoming, embers: chapter.gas?.baked ?? 0};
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

function resumeMesa(worldJob, chapter, previous, next) {
  if (next.stepIndex !== previous || chapter.ledger.marks.includes('mesa-radio-answered')) return chapter;
  const step = next.steps[previous];
  if (!['day-3-road', 'day-4-ships', 'day-4-girders'].includes(step.kind)) return chapter;
  const who = mesaTrouble(chapter.ledger);
  if (!who) return chapter;
  const pending = pendingMesaAnswer(chapter.ledger);
  if (!chapter.mesaRadioShown && (pending || (next.stepState.roadSeconds ?? next.stepState.elapsed ?? 0) >= 70)) {
    if (pending) return {...chapter, mesaRadioShown: true, mesaAnswer: pending};
    const resume = {...next.stepState};
    replaceStep(next, 'mesa-interrupt', {scene: mesaRadioScene(chapter.ledger, who)});
    go(next, 'mesa-interrupt');
    return {...chapter, mesaRadioShown: true, mesaResume: {id: step.id, state: resume}};
  }
  return chapter;
}

function advanceDay4(worldJob, previous, next) {
  const step = worldJob.job.steps[previous];
  let chapter = worldJob.chapter;
  const selected = next.events.find(event => event.type === 'talkChoice')?.id;
  if (step.id === 'mesa-interrupt' && selected) {
    const answer = answerMesaRadio(chapter.ledger, selected);
    const {ledger} = applyChoice(chapter.ledger, {id: MESA_RADIO_ID + '/' + selected, effects: answer?.effects ?? []});
    chapter = {...chapter, ledger, world: {...chapter.world, ledger},
      ...(selected === 'go-now' ? {mesaAnswer: {answer: selected, reached: false}} : {})};
    go(next, chapter.mesaResume.id);
    next.stepState = chapter.mesaResume.state;
    const resumed = next.steps[next.stepIndex];
    replaceStep(next, resumed.id, {chapterStage: null});
  } else chapter = routeChoice(chapter, step, selected, next, worldJob.job.stepState);
  if (selected && step.id === 'rule') next.events.push({type: 'day4Cue', cue: 'story.rule.shouted'});
  if (next.events.some(event => event.type === 'day4Boxed')) chapter = {...chapter, surrounded: worldJob.job.stepState};
  for (const event of next.events) {
    if (event.type === 'day4Ships') chapter = settleDay4Ships(chapter, event);
    if (event.type === 'day4GirdersLost') chapter = {...settleDay4Tower(chapter, false), wrecked: event.wrecked};
    if (event.type === 'day4TowerRaised') chapter = settleDay4Tower(chapter, true);
    if (results.includes(event.type)) chapter = mapGasRaid(chapter, next, event);
    if (event.type === 'townRaidResult') chapter = applyDay4Raid(chapter, event.result);
  }
  chapter = resumeMesa(worldJob, chapter, previous, next);
  if (next.stepIndex !== previous && !next.done) {
    let upcoming = next.steps[next.stepIndex];
    const returningFromMesa = step.id === 'mesa-interrupt';
    if (upcoming.id === 'kiln-count') chapter = prepareDay4Evening(chapter, {holds: worldJob.open?.holds});
    if (!returningFromMesa) upcoming = prepareStep(worldJob, chapter, upcoming, next);
    replaceStep(next, upcoming.id, upcoming);
    if (upcoming.kind === 'day-3-road') chapter = {...chapter, activeGas: upcoming.id};
    if (upcoming.chapterStage) chapter = {...chapter, night: upcoming.chapterStage.light === 'dark'};
  }
  const road = next.steps[next.stepIndex];
  if (road?.kind === 'day-3-road' && day3HasWatch(chapter.ledger, chapter.night)) {
    const length = pathLength(road.path.map(row => row.position));
    const progress = next.stepState.roadMetres ?? 0;
    chapter = {...chapter, mapMarks: (road.gasRaids ?? []).filter(raid => progress < raid.share * length &&
      progress + road.speed * 60 >= raid.share * length)
      .map(raid => ({id: raid.id, kind: 'rider', position: raid.place.position}))};
  } else if (chapter.mapMarks?.length) chapter = {...chapter, mapMarks: []};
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

function copiedGasSteps(base, ledger) {
  const copy = (id, then) => day4GasRoad(base.steps.find(step => step.id === 'road-' + id),
    ledger, 'day-4-gas-' + id, then);
  return [copy('well', 'day-4-gas-bridge'), ...['bridge', 'ships', 'ford'].map(id => copy(id, 'day-4-gas-home')),
    copy('home', 'kiln-count'), day4TunnelGasStep(ledger)];
}

export function day4Job(seed, {world, snapshot = null, mesaEnabled = true}) {
  const chapter = createDay4(world), {ledger, queue} = chapter;
  const day3 = day3Job(seed, {world, snapshot});
  const atGate = stage(at(gate, 0, 21), day4QueuePeople(queue), 'dawn');
  const atForge = stage(at(forge, 0, 3), [person('cinder', forge, 2, 5)], 'dusk');
  const atHearth = stage(at(hearth, 1, 2), [person('auntie-solder', hearth, 1, 0, {action: 'sit'}),
    person('cinder', hearth, -2, 0)], 'dusk');
  const ships = day4ShipsStep(ledger);
  return {id: ID, seed: ledger.seed, name: 'Word gets round', startsAtOnce: true, escortTruck: 'big-bess',
    chapterWorld: world, chapterSnapshot: snapshot, chapterLifecycle: lifecycle, captions: day3.captions,
    mesaEnabled, ...(mesaEnabled && ledger.marks.includes('tunnel-open') && {groundTunnels: mesaTunnelSegments()}),
    steps: [
      talk('gate', day4Gate(ledger), 'odessa', {chapterStage: atGate, day4Gate: true}),
      action('dot', 'odessa'), action('dot-reply', 'odessa'),
      action('school', 'odessa'), talk('school-refusal', day4SchoolRefusal, 'odessa'),
      action('odessa', 'woodpile'), action('woodpile', day4Promise(ledger, IMRE_PROMISE) ? 'ships-radio' : 'outing'),
      talk('ships-radio', day4Ships, 'outing'), action('outing', 'kiln-count'),
      action('tower-site', 'tower-keeper'), action('tower-keeper', 'haul-girders'), action('friend', 'kiln-count'),
      ships,
      talk('ships-surround', day4ShipsSurround, 'kiln-count', {potOnCar: true}),
      {...ships, id: 'ships-breakout', breakingOut: true, chapterStage: null},
      day4GirdersStep(), day4CraneStep(), action('gas-pick', 'day-4-gas-well'),
      ...copiedGasSteps(day3, ledger),
      action('mesa-interrupt', 'kiln-count'),
      {id: 'kiln-count', kind: 'day-3-kiln', then: 'kiln', what: 'Watch Cinder count the embers.', stationary: true,
        seconds: 3.5, chapterStage: atForge},
      action('kiln', 'rule'), talk('ships-broken', day4ShipsBroken, 'rule'),
      talk('rule', day4Rule, 'rule-reply', {chapterStage: atHearth}),
      action('rule-reply', 'raid-intro'), talk('raid-intro', day4RaidIntro, 'town-raid'),
      {...townRaidStep({ledger}), then: 'done'}, action('pie', 'done', {chapterStage: {...atHearth, light: 'dawn'}}),
    ],
  };
}
