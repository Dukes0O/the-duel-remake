import {controlKey} from '../../control-text.js';
import {installWalkingTown, night2Walking} from '#scablands-story';
import {canUseFrom} from './steps/reach.js';
import {WIM_CLEAN} from '../open/content/talk-forge.js';
import {applyChoice, bankHearth, createLedger, ledgerPageData, namedThrow, plainStockChange} from '../../story/ledger.js';
import {replayTelling} from '../../story/ledger-replay.js';
import {LEDGER_MARK_LINES} from '../../story/ledger-ui.js';
import {NIGHT_2_EFFECTS, NIGHT_2_GATE_ENCOUNTER, NIGHT_2_RIDER_LINES, NIGHT_2_SCENES, NIGHT_2_WASH_CHOICE, night2Count, night2OpeningCount, night2TheftCount, night2CarriedScene} from '../../story/scenes/night-2.js';
import {sweepObstacle} from '../../collision.js';
import {createJobSolidGrid, pushOutOfSolids} from '../scablands-solids.js';
import {scablandsActorHeightAt, scablandsSurfaceHeightAt} from '../scablands-ground.js';
import {sees} from '../scablands-ways.js';
import {createBrandWays, townCarWay} from './brand-ways.js';
import {FIGHTER_RULES} from '../../onfoot.js';
import {FOOT_FIGHT_RULE} from './foot-fight-rule.js';
import {BRAND_RULE} from './brand-rule.js';
import {EMBER_RULE} from './ember-rule.js';
import {NIGHT_2_SITES as sites, night2Cast, night2Point} from './night-2-sites.js';
import {HANDCART, createStoryPeople, setStoryPersonAction} from './story-people.js';
import {SALT_RIDERS} from './ember-rule.js';

export const NIGHT_2_ID = 'story-night-2';
const FIGHT_WEAPON = 'cinders-hand-flamer';
const hearthStart = {...sites.hearthFront.position, heading: Math.PI};
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// STORY-NIGHT-2-FLOW (Claude's decision, 19 November 2026): the riders lay siege. One rider circles the camp at about 30 m
// with its headlights on, so that no Walker slips away and a player can find a dark camp by its lights; the others turn to
// meet the player. It starts on the circle on the camp's +x side.
export const NIGHT_2_SIEGE = Object.freeze({riderId: 'wash-rider-1', radius: 30, mps: 9, yieldMetres: 6,
  steps: Object.freeze(['tower', 'tower-outcome', 'wash-get-car', 'wash-drive'])});
const siegeAt = angle => ({x: sites.camp.position.x + Math.cos(angle) * NIGHT_2_SIEGE.radius,
  z: sites.camp.position.z + Math.sin(angle) * NIGHT_2_SIEGE.radius});
// Heading is measured as the game measures it, atan2(dx, dz): the way the circle runs at this angle.
const siegeHeading = angle => Math.atan2(-Math.sin(angle), Math.cos(angle));
const riders = [
  {id: NIGHT_2_SIEGE.riderId, start: siegeAt(0), heading: siegeHeading(0), renderCar: 'dusthawk_rally', vehicleLook: 'ash-raider-buggy'},
  {id: 'wash-rider-2', start: {x: sites.camp.position.x + 31, z: 210}, heading: 2, renderCar: 'falcone_f42', vehicleLook: 'ash-raider-buggy'},
  {id: 'wash-rider-3', start: {x: sites.camp.position.x + 48, z: 264}, heading: -.6, renderCar: 'dusthawk_rally', vehicleLook: 'ash-raider-buggy'},
];
const points = [sites.hearthFront, sites.pump, sites.gateTalk, sites.gateOutside, sites.westGap, sites.scoutWall, sites.hearthApproach, sites.watchPost, sites.storeApproach];
const at = place => place.position ?? place;

const talk = (id, set, options = {}) => ({id, kind: 'talk', scene: NIGHT_2_SCENES[id], set, ...options});
const walk = (id, place, what) => ({id, kind: 'reach', onFoot: true, place, radius: place.radius, what});

const NIGHT_2_NUMBER = 2;
export const night2Banked = ledger => (ledger?.night ?? 0) > NIGHT_2_NUMBER;

export function night2Opening(seed) {
  return {seed: seed >>> 0, night: NIGHT_2_NUMBER, embers: 4};
}

const START_AFTER_ROAM = 'night-2/start-after-roam';

function night2StartingLedger(saved) {
  if (!saved) return null;
  const opening = night2Opening(saved.seed);
  if (!night2Banked(saved)) return saved.night === opening.night ? saved : null;

  // The first telling after roam records where the chapter began. Rebuild just
  // the preceding choices for a replay, using the same fact rules as replay
  // confirmation. The night transition lets the replay reader accept the
  // journal without applying the chapter's hearth cost.
  let start = saved.history.findIndex(change => change.choiceId === START_AFTER_ROAM && change.night === opening.night);
  const afterNight1 = saved.history.some(c => c.night === 1 && c.choiceId === 'bank/1');
  if (start < 0 && afterNight1) start = saved.history.findIndex(c => c.night >= opening.night);
  if (start < 0) return null;
  const bank = saved.history.find(change => change.type === 'night' && change.choiceId === 'bank/2' && change.night === opening.night);
  if (!bank) return null;
  // A later telling keeps its original journal. Rebuild the earlier night's
  // kept facts, then carry forward the actual gains and spending before Night 2.
  // Reading stale Night 2 `before` counts would undo a changed Night 1.
  if (afterNight1) {
    const prior = createLedger({seed: saved.seed, night: 1, embers: 0});
    const prefix = saved.history.slice(0, start);
    for (const c of prefix) {
      if (c.type === 'stock') prior.stocks[c.key] = Math.max(0, prior.stocks[c.key] + c.after - c.before);
      else if (c.type === 'word') prior.words[c.key] = c.after;
      else if (c.type === 'met') prior.encounters[c.key] = c.after ?? saved.encounters[c.key];
      else if (c.type === 'mark' || c.type === 'made') {
        const list = prior[c.type === 'mark' ? 'marks' : 'made'];
        if (!list.includes(c.key)) list.push(c.key);
      } else if (['promise', 'debt', 'settle'].includes(c.type)) {
        prior.obligations = prior.obligations.filter(o => o.id !== c.key);
        if (c.after) prior.obligations.push(c.after);
      } else if (c.type === 'feud' || c.type === 'roadWord') prior[c.type] = c.after;
      else if (c.type === 'shareHearth') prior.extraHeatFrom = c.night;
    }
    prior.night = opening.night;
    prior.history = prefix;
    return prior;
  }
  const prefix = saved.history.slice(0, start).filter(change => change.night === opening.night);
  const initial = {...createLedger(opening), night: bank.after, history: [bank]};
  const played = {...initial, history: [...prefix, bank]};
  // A ledger whose history cannot be told again (a forged or damaged save) starts Night 2 afresh, as one with no start
  // marker does, rather than stopping the Story Wall's button.
  const replayed = replayTelling(initial, played, opening.night);
  if (!replayed) return null;
  return {...replayed.ledger, night: opening.night, history: prefix};
}

const drive = (id, place, what) => ({id, kind: 'reach', inCar: true, place, radius: place.radius, what});
const returnOnFoot = 'The car will be towed in at dawn. Walk back to the hearth.';
const washRiders = riders.map(({id, start, renderCar: car, vehicleLook}, index) => ({
  id, name: `Ash rider ${index + 1}`, car, vehicleLook, weapon: 'ash-sack', start, approach: id !== NIGHT_2_SIEGE.riderId,
  home: {x: sites.camp.position.x - 145 - index * 30, z: sites.camp.position.z + (index - 1) * 75},
  ...(id === NIGHT_2_SIEGE.riderId ? {circle: {x: sites.camp.position.x, z: sites.camp.position.z, radius: NIGHT_2_SIEGE.radius}} : {}),
}));
// NIGHT-2-TRY-FIXES item 3 (Claude's decision, 26 November 2026): a rider who breaks off is seen driving away. It is gone only
// when it is this far from the player: its roof lamps are drawn without fog, and nearer than this they still show as a point.
export const NIGHT_2_GETAWAY_METRES = 450;
// The crew who leave a wrecked rider car run for the Walkers' camp; any that reach it take it (src/arena/modes/road-riders.js).
const washCrewGoal = {x: sites.camp.position.x, z: sites.camp.position.z, radius: sites.camp.radius};

export function night2Job(seed, {washFight = false, saved = null} = {}) {
  const tower = talk('tower', 'camp');
  if (washFight) {
    const [watch, ember] = tower.scene.choices;
    tower.scene = {...tower.scene, choices: [watch, NIGHT_2_WASH_CHOICE, ember]};
  }
  const washSteps = washFight ? [
    {id: 'wash-get-car', kind: 'night-2-action', action: 'board', what: `Find your car and hold ${controlKey('foot', 'enter-car')} to get in.`},
    drive('wash-drive', sites.washApproach, 'Drive out to the Walkers’ camp at the Wash.'),
    {id: 'wash-fight', kind: 'rider-fight', riders: washRiders.map(rider => ({...rider})), onLost: 'continue', crewGoal: washCrewGoal,
      getawayMetres: NIGHT_2_GETAWAY_METRES, lentWeapon: FIGHT_WEAPON,
      what: 'Drive off the three Ash riders at the Wash.'},
    talk('wash-fight-won', 'camp-won'),
    drive('wash-drive-home', sites.carHome, 'Drive back to Tin Town.'),
    walk('wash-walk-to-cut', sites.westCut, returnOnFoot),
    walk('wash-walk-to-gap', sites.westGap, 'Walk back into town through the opening in the west fence.'),
    walk('wash-walk-home', sites.hearthApproach, 'Walk back to the hearth.'),
  ] : [];

  const ledger = night2StartingLedger(saved);
  // NIGHT-2-TRY-FIXES item 1: a story night is not a race, so it starts at once, with no countdown.
  return {id: NIGHT_2_ID, name: 'Strangers at the gate', title: 'Strangers at the gate', startsAtOnce: true,
    seed: ledger?.seed ?? seed, ...(ledger ? {openingLedger: ledger} : {}),
    steps: [
      talk('hearth', 'hearth', {carStart: sites.car, footStart: hearthStart}),
      walk('walk-to-gate', sites.gateTalk, 'Walk to the gate.'),
      talk('gate', 'gate'),
      talk('gift', 'gate'), talk('salt', 'salt'), talk('theft', 'hearth'),
      walk('reach-store', sites.storeApproach, 'Go to the store and look for Dace. He has the stolen embers.'),
      {id: 'chase', kind: 'night-2-action', action: 'chase', lentWeapon: FIGHT_WEAPON,
        what: 'Catch Dace before he reaches the Wash. Follow him through the west alleys, or run round by the gate to cut him off.'},
      talk('caught', 'caught'), talk('take-dace-to-rell', 'rell-at-gate'), talk('send-away', 'rell-at-gate'),
      talk('escaped', 'camp-escape'), talk('watch', 'gate'),
      walk('walk-watch-post', sites.watchPost, 'Walk to the watch post by the pump.'), talk('whistle', 'scout'),
      {id: 'scout', kind: 'night-2-action', action: 'scout', what: 'Stop the Ash scout before he gets over the wall.', lentWeapon: FIGHT_WEAPON},
      talk('scout-downed', 'scout'), talk('scout-escaped', 'scout'),
      talk('inside', 'gate'), talk('lamp', 'gate'),
      {id: 'light-pump', kind: 'onfoot', brand: true, hearth: sites.hearthFront,
        places: [sites.pump], ashEntries: [], wayAround: sites.around, what: 'Light the pump lamp for the Walkers.'},
      walk('back-to-hearth', sites.hearthApproach, 'Walk back to the hearth.'), talk('at-hearth', 'sleep'),
      talk('refuse', 'gate'), talk('tell-mall', 'gate'), tower,
      talk('tower-outcome', 'camp'), ...washSteps,
      {id: 'pot', kind: 'carry', load: 'everburn-ember-pot', ember: EMBER_RULE, destination: sites.camp,
        radius: sites.camp.radius, origin: sites.car, stopAtDestination: true, what: 'Get in the car and take the ember to the Walkers at the Wash.',
        waitingActors: riders, pickup: {atCar: true, place: sites.car, radius: 4, lines: []}, braziers: [{id: 'tin-town-brazier', radius: 5, position: night2Point(sites.car.x + 5, sites.car.z)}]},
      talk('delivery', 'camp'), talk('close', 'hearth'),
      {id: 'carried-in', kind: 'night-2-carried', hearth: sites.hearthFront, hearthFront: sites.hearthApproach},
      talk('carried-dawn', 'hearth'),
    ]};
}

function night2Ways(grid, pumpCast) {
  const paths = createJobSolidGrid(grid);
  installWalkingTown(paths, {night2: true});
  paths.setTownGate(sites.gate, 1);
  paths.setBrandLamps([...sites.lamps, ...sites.chaseLamps]);
  if (pumpCast) {
    paths.setWalkingCamp(night2Walking().camp, state => state === 'pump-shelters');
    paths.setWalkingProps(night2WalkingProps(pumpCast, {}, paths));
    paths.setStoryPeople(pumpCast);
  }
  return createBrandWays({places: points, around: sites.around, grid: paths.walking ?? paths,
    reach: place => place.radius ?? (place === sites.hearthFront ? BRAND_RULE.relightRadius : BRAND_RULE.lampRadius),
    canStop: pumpCast && ((stop, place) => canUseFrom({...stop, y: scablandsSurfaceHeightAt(stop.x, stop.z)},
      place, Infinity, paths.walking)), strict: true});
}

export function createNight2(definition, grid) {
  const opening = night2Opening(definition.seed);
  const chapter = {makePumpWays: cast => night2Ways(grid, cast), opening, ledger: definition.openingLedger ? structuredClone(definition.openingLedger) : createLedger(opening),
    journal: [], set: null, evening: .65, night: false,
    ways: night2Ways(grid),
    lamps: {}, scrap: 0, props: {}, routes: [], washCarUnavailable: false};
  chapter.openingEmbers = chapter.ledger.stocks.embers;
  if (chapter.ledger.history.length)
    recordNight2(chapter, START_AFTER_ROAM, [{type: 'read', fact: 'stock', key: 'embers'}]);
  return chapter;
}

const memoryLines = {
  'gave-rell-an-ember': 'You gave Rell an ember and asked nothing.',
  'dace-kept-watch': 'Dace kept a watch nobody asked for.',
  'dace-secret': 'You and Dace have a secret.',
  'dace-sent-away': 'You sent Dace away.',
  'changed-mind-in-night': 'You changed your mind in the night.',
  'wash-car-towed-at-dawn': 'Your car will be towed in at dawn, so Bess leaves late.',
  'wash-fight-not-won': 'You did not drive the riders off at the Wash.',
  'wash-camp-taken': LEDGER_MARK_LINES['wash-camp-taken'],
};

// STORY-NIGHT-2-FLOW: the one line at the top of the screen when the night ends (Kyle, 19 November 2026), in place of the
// journal page. A promise or debt made tonight comes first (the latest), then the Ash Men taking the camp, then the latest
// thing people will remember, and last how the Walkers now stand with you. A scout nobody saw is never named here.
const WALKER_WORD_LINES = {
  Sworn: 'The Walkers are sworn to you.',
  Friendly: 'The Walkers count you as a friend.',
  Strangers: 'The Walkers still do not know what to make of you.',
  Wary: 'The Walkers do not trust you.',
  Cold: 'The Walkers will not forget that you turned them away.',
};
const HIDDEN_MARKS = new Set(['unseen-night-2-scout']);
const lowerFirst = text => /^(The|You|Your|An|A) /.test(text) ? text[0].toLowerCase() + text.slice(1) : text;
export function night2Remembered(ledger, night = 2) {
  const tonight = (ledger?.history ?? []).filter(change => change.night === night);
  const line = id => memoryLines[id] ?? LEDGER_MARK_LINES[id];
  // A first-version save kept only the key of a debt; its words are still on the ledger's own list.
  const debtText = change => change.after?.text ?? ledger.obligations?.find(item => item.id === change.key)?.text;
  const debt = tonight.findLast(change => ['debt', 'promise'].includes(change.type) && debtText(change));
  const marks = tonight.filter(change => change.type === 'mark' && !HIDDEN_MARKS.has(change.key) && line(change.key));
  const taken = marks.find(change => change.key === 'wash-camp-taken');
  const word = ledger?.words?.walkers;
  const text = (debt && debtText(debt)) ?? (taken && line(taken.key)) ?? (marks.length ? line(marks.at(-1).key) : WALKER_WORD_LINES[word]);
  return text ? 'Remembered: ' + lowerFirst(text) : null;
}

const presentPeople = (people, words) => people.map(person => ({type: 'met', person, text: words}));
export function recordNight2(chapter, id, effects) {
  const choice = {id, effects};
  const next = applyChoice(chapter.ledger, choice);
  chapter.ledger = next.ledger;
  if (next.changes.length) chapter.journal.push(choice);
}

export function night2Odds(chapter) {
  return {
    theft: chapter.ledger.marks.includes('dace-knows-the-count') ? .22 : .5,
    refuseClinker: chapter.ledger.marks.includes('told-walkers-of-mall') ? .75 : .5,
  };
}

function sceneFor(step, chapter) {
  let scene = step.id === 'close' ? night2Count(chapter.ledger.stocks.embers)
    : step.id === 'carried-dawn' ? night2CarriedScene(chapter.carriedOutcome)
    : step.id === 'scout-downed' && (chapter.scoutBurned || chapter.scoutBopped) ? NIGHT_2_SCENES['scout-burned']
    : step.id === 'tower-outcome' ? NIGHT_2_SCENES[chapter.watchOutcome] : step.scene;
  if (['theft', 'caught', 'escaped'].includes(step.id)) scene = night2TheftCount(scene, chapter.stolenEmbers);
  const options = scene.choices?.map(choice => ({...choice,
    plain: plainStockChange(chapter.ledger, choice),
    ...(!chapter.ledger.stocks.embers && choice.effects?.some(effect => effect.type === 'stock' && effect.stock === 'embers' && effect.by < 0)
      ? {disabled: 'There are no embers left to give.'} : {}),
    ...(choice.id === 'watch-clinker' ? {detail: night2Odds(chapter).refuseClinker > .5
      ? 'Rell will probably turn Clinker down.' : 'Rell might take Clinker’s offer or turn it down.'} : {}),
  }));
  const counted = step.id === 'close' ? {...scene, choices: options}
    : night2OpeningCount({...scene, choices: options}, chapter.openingEmbers);
  return {...counted, stocks: {embers: chapter.ledger.stocks.embers}};
}

// `inNight`: the journal opened from the pause card in the middle of the night marks what changed so far tonight, as the dawn page does.
export function night2Page(ledger, {inNight = false} = {}) {
  const page = ledgerPageData(ledger);
  if (!page) return null;
  const tonight = ledger.history.filter(change => change.night === 2);
  const known = new Set(tonight.filter(change => change.type === 'mark').map(change => change.key));
  const firstMarks = new Set(ledger.history.filter(c => c.night === 1 && c.type === 'mark').map(c => c.key));
  const firstMemories = Object.entries(LEDGER_MARK_LINES).filter(([id]) => firstMarks.has(id) && ledger.marks.includes(id)).map(([, line]) => line);
  const memories = [...firstMemories, ...Object.entries(memoryLines).filter(([id]) => known.has(id)).map(([, line]) => line)];
  return {...page, memories, saltScrap: known.has('dace-kept-watch') ? 10 : 0, tonight: ledger.night === 3 || inNight ? {
    supplies: tonight.some(change => change.type === 'stock'),
    people: tonight.filter(change => change.type === 'met').map(change => change.key),
    obligations: tonight.some(change => ['debt', 'promise'].includes(change.type)),
  } : null};
}

function close(chapter) {
  const bank = bankHearth(chapter.ledger);
  chapter.ledger = bank.ledger;
  chapter.bank = {burned: bank.burned, needed: bank.needed};
  chapter.page = night2Page(chapter.ledger);
  chapter.remembered = night2Remembered(chapter.ledger);
  if (chapter.fightReport) chapter.remembered = `${chapter.fightReport} ${chapter.remembered ?? ''}`.trim();
}

function routeFrom(chapter, from, via) {
  const path = chapter.ways.path(from, via.id);
  if (!path) throw new Error('No clear Night 2 route to ' + via.id);
  return path;
}

export const NIGHT_2_DACE_MPS = 3.6;

function beginChase(worldJob) {
  const chapter = worldJob.night2;
  const path = [...routeFrom(chapter, at(sites.store), sites.westGap), at(sites.westCut), at(sites.campWalk)];
  const dace = worldJob.storyPeople.find(person => person.id === 'dace');
  dace.pace = NIGHT_2_DACE_MPS;
  setStoryPersonAction(dace, 'run', path);
  chapter.chasePath = path;
}

const worldRellAtGate = night2Point(sites.gate.x, sites.gate.z + 4.8);

// The camp is solid (STORY-NIGHT-2-FLOW, Claude's decision): the lean-tos, the handcarts and the fires when they are lit stop a car.
// The same two fire sites and two lean-tos the picture draws (src/world/night-2-look.js).
export const NIGHT_2_CAMP_FIRES = [[-5, -5], [-2, 6]].map(([x, z]) => night2Point(sites.camp.position.x + x, sites.camp.position.z + z));
export const NIGHT_2_CAMP_SETS = Object.freeze(['camp', 'camp-won', 'camp-escape', 'caught', 'chase']);
export function night2CampSolids(chapter, cast = []) {
  if (!NIGHT_2_CAMP_SETS.includes(chapter.set)) return [];
  const {x, z} = sites.campShelter.position;
  const shelters = [-5, 5].map(offset => ({id: `walkers-lean-to-${offset}`, kind: 'building', x, z: z + offset,
    halfX: SALT_RIDERS.shelterHalfX, halfZ: SALT_RIDERS.shelterHalfZ, height: SALT_RIDERS.shelterHeight}));
  const carts = cast.filter(person => person.cart).map(person => ({id: `walkers-cart-${person.id}`, kind: 'prop',
    x: person.cart.x, z: person.cart.z, heading: person.cart.yaw, halfX: HANDCART.width / 2, halfZ: HANDCART.length / 2, height: 1.1}));
  const fires = chapter.props.campLights ? NIGHT_2_CAMP_FIRES.map((at, index) => ({id: `walkers-fire-${index + 1}`, kind: 'prop',
    shape: 'ellipse', x: at.x, z: at.z, halfX: .65, halfZ: .65, height: 1.15})) : [];
  return [...shelters, ...carts, ...fires];
}

// Keep the fitted cart and ladle spans in their local frame. Only a query
// near the owner needs world boxes; a parked cart keeps its transformed boxes
// while Dace runs, and a moving one reads the same axle pose as the drawing.
// A night entered at a step that sets no scene (the Wash fight) has no cast yet, as night2CampSolids allows.
function night2WalkingProps(cast = [], props, grid) {
  const items = [];
  for (const person of cast) {
    const key = person.cart ? person.id : props.ladle && person.id === 'dace' ? 'ladle' : null;
    if (!key) continue;
    const spans = night2Walking().attachments[key];
    const radius = Math.max(...spans.map(([, z, , west, east]) =>
      Math.hypot(Math.max(Math.abs(west), Math.abs(east)), Math.max(Math.abs(z), Math.abs(z + 1))) / 4));
    items.push({person, key, spans, radius});
  }
  const found = [];
  return {near(ax, az, bx, bz, pad = 6) {
    found.length = 0;
    for (const item of items) {
      const {person, key, radius} = item, cart = person.cart;
      const at = cart ?? grid.walkPose(person.id)?.position ?? person.position;
      const heading = cart?.yaw ?? person.yaw;
      if (at.x < Math.min(ax, bx) - pad - radius || at.x > Math.max(ax, bx) + pad + radius ||
          at.z < Math.min(az, bz) - pad - radius || at.z > Math.max(az, bz) + pad + radius) continue;
      if (item.x !== at.x || item.z !== at.z || item.y !== at.y || item.heading !== heading) {
        const c = Math.cos(heading), s = Math.sin(heading);
        item.boxes = item.spans.map(([walkState, z, y, west, east], i) => {
          const across = (west + east) / 8, along = (z + .5) / 4, base = at.y + y / 4;
          return {id: 'night-2-' + key + '-' + i, kind: 'walk-cell', ownerId: person.id, walkState,
            x: at.x + across * c + along * s, z: at.z - across * s + along * c, heading,
            shape: 'box', halfX: (east - west) / 8, halfZ: .125, y: base, height: .25,
            minY: base, maxY: base + .25, verticalClearance: true};
        });
        Object.assign(item, {x: at.x, y: at.y, z: at.z, heading});
      }
      found.push(...item.boxes);
    }
    return found;
  }};
}

function dressing(chapter, step, car) {
  chapter.props.salt = step.id === 'salt';
  chapter.props.ladle = ['chase', 'caught'].includes(step.id);
  chapter.props.shawl = step.id === 'at-hearth';
  chapter.props.shelter = ['camp', 'camp-won', 'camp-escape', 'caught', 'chase', 'pump', 'sleep'].includes(chapter.set);
  // STORY-NIGHT-2-FLOW (Claude's decision): fire follows the ember. The Walkers came to Tin Town because they had no fire, so
  // their camp has firelight only where they got an ember: Dace's stolen two, or the one carried out in the night. On every
  // refuse branch the camp is dark and cold, from the tower and at the Wash alike.
  chapter.props.campLights = ['escaped', 'delivery'].includes(step.id);
  const cut = (look, x, z) => ({
    position: {...night2Point(look.x + x, look.z + z), y: look.y + 1.8},
    target: {...look, y: look.y + 1.35}, fov: 49,
  });
  const fire = sites.hearth.position;
  const hearthShot = speaker => ({
    position: night2Point(fire.x - 3.3, fire.z + 10.2),
    target: {x: (fire.x + speaker.x) / 2, y: fire.y + 1, z: (fire.z + speaker.z) / 2}, fov: 55,
  });
  if (['hearth', 'at-hearth', 'close', 'carried-dawn'].includes(step.id)) {
    chapter.camera = hearthShot(sites.auntie.position);
    chapter.camera.position.y += 2.35;
  } else if (step.id === 'gate') chapter.camera = sites.gateView;
  else if (['whistle', 'scout-downed', 'scout-escaped'].includes(step.id))
    chapter.camera = cut(night2Point(sites.pump.position.x + 7, sites.pump.position.z + 4), -5, 7);
  else if (['tower', 'tower-outcome'].includes(step.id)) chapter.camera = sites.tower;
  else if (['escaped', 'wash-fight-won'].includes(step.id)) chapter.camera = {
    position: {...night2Point(sites.camp.position.x + 16, sites.camp.position.z + 14), y: sites.camp.position.y + 4.9},
    target: {...sites.camp.position, y: sites.camp.position.y + 1.25}, fov: 51,
  };
  else if (['take-dace-to-rell', 'send-away'].includes(step.id))
    chapter.camera = cut(worldRellAtGate, 2, -4);
  else chapter.camera = null;
  if (chapter.camera && ['whistle', 'scout-downed', 'scout-escaped'].includes(step.id) && car &&
      dist(chapter.camera.position, car) < 5) {
    chapter.camera = {...chapter.camera, position: {...night2Point(car.x + 7, car.z + 3), y: car.y + 3}};
  }
}

// Authored cuts change the cast, light and camera. The player’s position
// stays under the fighter or car controls throughout the chapter.
export function enterNight2Step(worldJob, car, {belt = false, fighter} = {}) {
  const chapter = worldJob.night2, step = worldJob.job.steps[worldJob.job.stepIndex];
  chapter.routes = [];
  chapter.daceTrack = null;
  if (!step) return {};
  if (['close', 'carried-dawn'].includes(step.id) && !chapter.bank) {
    if (chapter.answer !== 'watch') recordNight2(chapter, 'unseen-scout', NIGHT_2_EFFECTS['unseen-scout']);
    close(chapter);
    if (step.id === 'carried-dawn') {
      chapter.night = false;
      chapter.evening = .27;
      chapter.dawn = true;
    }
  }
  if (!belt) chapter.holstered = step.lentWeapon !== FIGHT_WEAPON;
  if (step.kind === 'talk') step.scene = sceneFor(step, chapter);
  if (step.id === 'gate' && worldJob.open?.world.open.car.dirt === 0)
    step.scene = {...step.scene, lines: step.scene.lines.map(line =>
      line.speaker === 'wim' ? {...line, words: WIM_CLEAN} : line)};
  const set = step.set ?? {chase: 'chase', 'walk-to-gate': 'gate', 'walk-watch-post': 'scout', 'light-pump': 'pump'}[step.id];
  if (set && set !== chapter.set) {
    const dace = worldJob.storyPeople?.find(person => person.id === 'dace');
    chapter.set = set;
    worldJob.storyPeople = createStoryPeople(night2Cast(set, set === 'caught' ? {...dace.position} : at(sites.store)));
    worldJob.solidGrid.setStoryPeople(worldJob.storyPeople);
    if (set === 'pump') chapter.pumpWays = chapter.makePumpWays(worldJob.storyPeople);
  }
  dressing(chapter, step, car);
  worldJob.solidGrid.setWalkingCamp?.(night2Walking().camp, state => {
    if (state === 'pump-shelters') return chapter.props.shelter && ['pump', 'sleep'].includes(chapter.set);
    if (state === 'wash-shelters') return chapter.props.shelter && NIGHT_2_CAMP_SETS.includes(chapter.set);
    return chapter.props[state];
  }, undefined, 'night-2-walk-');
  worldJob.solidGrid.setCamp?.(night2CampSolids(chapter, worldJob.storyPeople));
  worldJob.solidGrid.setWalkingProps?.(night2WalkingProps(worldJob.storyPeople, chapter.props, worldJob.solidGrid));
  // The fight's siege car starts where the rider was on its ring, heading along it, so its lights never jump.
  if (step.id === 'wash-fight' && Number.isFinite(chapter.siegeAngle)) {
    const siege = step.riders.find(rider => rider.id === NIGHT_2_SIEGE.riderId);
    if (siege) siege.start = {...siegeAt(chapter.siegeAngle), heading: siegeHeading(chapter.siegeAngle)};
  }
  if (step.id === 'chase') {
    beginChase(worldJob);
    chapter.pursuerHome = night2PursuerStart(fighter ?? car, worldJob.solidGrid.walking ?? worldJob.solidGrid);
  }
  if (step.id === 'gate') recordNight2(chapter, 'meet-walkers',
    presentPeople(['rell', 'dace', 'wim'], NIGHT_2_GATE_ENCOUNTER));
  if (['theft', 'whistle', 'lamp', 'tower'].includes(step.id)) chapter.night = true;
  if (step.id === 'salt' || step.id === 'escaped') {
    chapter.night = false;
    chapter.evening = .27;
  }
  return {scout: step.id === 'scout', riders: ['tower', 'tower-outcome', 'pot', 'delivery', 'wash-get-car', 'wash-drive'].includes(step.id) ? riders : []};
}

export function recordNight2Wash(chapter, outcome, wrecked) {
  // Rell's word has already dropped if the crews reached the camp.
  if (outcome === 'won') recordNight2(chapter, 'wash-fight-won', chapter.campTaken
    ? NIGHT_2_EFFECTS['wash-fight-won'].filter(effect => effect.type !== 'word') : NIGHT_2_EFFECTS['wash-fight-won']);
  if (wrecked || outcome === 'lost') {
    chapter.washCarUnavailable = true;
    recordNight2(chapter, 'wash-car-towed', NIGHT_2_EFFECTS['wash-car-towed']);
  }
}

function stageAfter(chapter, step, result, cue, wrecked) {
  if (result.events.some(event => event.type === 'footKnockout')) return 'carried-in';
  const selected = result.events.find(event => event.type === 'talkChoice');
  if (selected) {
    recordNight2(chapter, 'questions-' + step.id, selected.questionEffects);
    recordNight2(chapter, selected.id, selected.effects);
  }
  const action = result.events.find(event => event.type === 'night2Outcome')?.outcome;
  switch (step.id) {
    case 'gate':
      chapter.answer = selected.id;
      return selected.id;
    case 'gift': {
      chapter.stolenEmbers = Math.min(2, chapter.ledger.stocks.embers);
      const stolen = chapter.stolenEmbers > 0 && namedThrow(chapter.ledger, 'night-2/dace-steals', night2Odds(chapter).theft);
      cue(stolen ? 'luck.unkind' : 'luck.kind');
      const id = stolen ? 'theft' : 'salt';
      if (!stolen) chapter.scrap = 10;
      recordNight2(chapter, id, stolen ? [{type: 'stock', stock: 'embers', by: -chapter.stolenEmbers}] : NIGHT_2_EFFECTS[id]);
      return id;
    }
    case 'chase':
      if (action === 'escaped') recordNight2(chapter, action, NIGHT_2_EFFECTS[action]);
      else if (action === 'caught') cue('night.whistle');
      return action;
    case 'caught': return selected.id === 'keep-secret' ? 'close' : selected.id;
    case 'scout':
      if (action === 'scout-escaped') recordNight2(chapter, action, NIGHT_2_EFFECTS[action]);
      else if (action) cue('story.scout.caught');
      return action;
    case 'light-pump':
      chapter.lamps.pump = true;
      return 'back-to-hearth';
    case 'refuse': return selected.id === 'tell-mall' ? 'tell-mall' : 'tower';
    case 'tower': {
      if (selected.id === 'carry-ember') return 'pot';
      if (selected.id === 'drive-riders-off') return 'wash-get-car';
      const refuses = namedThrow(chapter.ledger, 'night-2/clinker-offer', night2Odds(chapter).refuseClinker);
      const id = refuses ? 'walkers-refuse-clinker' : 'walkers-go-with-clinker';
      cue(refuses ? 'luck.kind' : 'luck.unkind');
      recordNight2(chapter, id, NIGHT_2_EFFECTS[id]);
      chapter.watchOutcome = id;
      return 'tower-outcome';
    }
    case 'wash-fight': {
      const outcome = result.storyMarks?.riderFight?.outcome;
      const won = outcome === 'won';
      recordNight2Wash(chapter, outcome, wrecked);
      if (won && !chapter.campTaken) return 'wash-fight-won';
      return chapter.washCarUnavailable ? 'wash-walk-to-cut' : 'wash-drive-home';
    }
    case 'wash-fight-won': return chapter.washCarUnavailable ? 'wash-walk-to-cut' : 'wash-drive-home';
    case 'pot':
      recordNight2(chapter, 'delivered-ember', NIGHT_2_EFFECTS['carry-ember']);
      return 'delivery';
    case 'carried-dawn':
    case 'close': return null;
    default: return NEXT[step.id];
  }
}

const NEXT = {
  'carried-in': 'carried-dawn',
  hearth: 'walk-to-gate', 'walk-to-gate': 'gate', salt: 'close', theft: 'reach-store', 'reach-store': 'chase',
  escaped: 'close', 'take-dace-to-rell': 'close', 'send-away': 'close', watch: 'walk-watch-post', 'walk-watch-post': 'whistle',
  whistle: 'scout', 'scout-downed': 'close', 'scout-escaped': 'close', inside: 'lamp',
  lamp: 'light-pump', 'back-to-hearth': 'at-hearth', 'at-hearth': 'close',
  'tell-mall': 'tower', 'tower-outcome': 'close', delivery: 'close',
  'wash-get-car': 'wash-drive', 'wash-drive': 'wash-fight', 'wash-drive-home': 'close',
  'wash-walk-to-cut': 'wash-walk-to-gap', 'wash-walk-to-gap': 'wash-walk-home', 'wash-walk-home': 'close',
};

// STORY-NIGHT-2-FLOW: the riders' siege, and the camp the crews can take. A talk holds the world still (its step has no
// time), so the rider stands on its circle while the tower talks and drives it in play.
// The rider waits while the player (on foot or in the car) stands within yieldMetres of its next point on the ring.
export function stepNight2Siege(worldJob, dt, player) {
  const chapter = worldJob.night2, step = worldJob.job.steps[worldJob.job.stepIndex];
  if (!chapter || !NIGHT_2_SIEGE.steps.includes(step?.id)) return false;
  const rider = worldJob.actors.find(actor => actor.id === NIGHT_2_SIEGE.riderId);
  if (!rider?.position) return false;
  const angle = (chapter.siegeAngle ?? 0) + Math.max(0, dt) * NIGHT_2_SIEGE.mps / NIGHT_2_SIEGE.radius;
  const next = siegeAt(angle);
  if (player && Math.hypot(player.x - next.x, player.z - next.z) < NIGHT_2_SIEGE.yieldMetres) return false;
  chapter.siegeAngle = angle;
  const {x, z} = next;
  Object.assign(rider.position, {x, z, y: scablandsActorHeightAt(x, z)});
  rider.heading = siegeHeading(chapter.siegeAngle);
  return true;
}

// The first crew member to reach the camp takes it (src/arena/modes/road-riders.js marks the moment). The Walkers leave
// with their carts, west along the approach, and the ledger records it at once.
export function watchNight2Camp(worldJob, cue) {
  const chapter = worldJob.night2;
  if (!chapter || chapter.campTaken || !worldJob.crewGoalTaken) return false;
  chapter.campTaken = true;
  recordNight2(chapter, 'wash-camp-taken', NIGHT_2_EFFECTS['wash-camp-taken']);
  cue('night.camp.taken');
  for (const person of worldJob.storyPeople ?? []) {
    if (['auntie-solder', 'clinker'].includes(person.id)) continue;
    // Clear the east posts and round the south end before turning west.
    const {x, z} = person.position;
    const away = [{x: x + 4, z: z + 16}, {x: x - 35, z: z + 16}, {x: x - 90, z: z + 14}];
    if (person.seat) { person.seat = null; person.position.y = scablandsActorHeightAt(x, z); }
    setStoryPersonAction(person, person.cart ? 'push-cart' : 'walk', away);
  }
  return true;
}

export function routeNight2(worldJob, previous, result, cue, wrecked = false) {
  const chapter = worldJob.night2;
  const step = result.steps[previous];
  const id = stageAfter(chapter, step, result, cue, wrecked);
  result.stepIndex = id == null ? result.steps.length : result.steps.findIndex(candidate => candidate.id === id);
  if (result.stepIndex < 0) throw new Error('Missing Night 2 scene: ' + id);
  result.done = id == null;
  result.stepState = {};
  result.events = result.events.filter(event => event.type !== 'done');
  if (result.done) {
    chapter.completed = ['close', 'carried-dawn'].includes(step.id);
    // The night ends in the world at dawn (STORY-NIGHT-2-FLOW): the light comes up over the hearth while the one line
    // of what people remember shows at the top of the screen.
    if (chapter.completed) {
      chapter.night = false;
      chapter.evening = .27;
      chapter.dawn = true;
    }
    result.events.push({type: 'done'});
  }
}

function metres(path, from) {
  let total = 0;
  for (const point of path) {
    total += dist(from, point);
    from = point;
  }
  return total;
}

function direction(chapter, from, via, tail = []) {
  const ways = ['pump', 'sleep'].includes(chapter.set) ? chapter.pumpWays ?? chapter.ways : chapter.ways;
  const way = ways.aim(from, via.id);
  return way ? {point: way, metres: way.metres + metres(tail, at(via))} : null;
}

export function night2BrandRoute(chapter, point, place) {
  const route = direction(chapter, point, place);
  chapter.routes = route ? [{name: place.id === sites.pump.id ? 'The pump lamp' : 'The hearth', ...route}] : [];
}

const SIGHT_RAY = {halfWidth: 0, halfLength: 0, height: 0};
export function night2DaceVisible(from, dace, grid) {
  const range = 90;
  if (!sees(from, dace, {heightAt: scablandsSurfaceHeightAt, range, eye: 1.62, target: 1.12, actorFloors: true, step: 2})) return false;
  const eye = {...from, y: from.y + 1.62}, ember = {...dace, y: dace.y + 1.12};
  return !grid.near(eye.x, eye.z, ember.x, ember.z, 1).some(solid =>
    solid.kind !== 'person' && solid.ownerId !== 'dace' && sweepObstacle(eye, ember, solid, 0, SIGHT_RAY));
}

export function night2Action(worldJob, point, onFoot, car) {
  const chapter = worldJob.night2, step = worldJob.job.steps[worldJob.job.stepIndex];
  if (step.action === 'board' || step.inCar && onFoot) {
    const pastGate = point.z >= sites.gate.z + 3;
    const throughGate = car.z >= sites.gate.z && !pastGate && point.x > sites.westGap.position.x;
    const alley = onFoot && townCarWay(step, worldJob.solidGrid, car, sites.around)?.aim(point, 'car');
    const route = alley ? {point: alley, metres: alley.metres}
      : onFoot && throughGate && direction(chapter, point, sites.gateOutside);
    chapter.routes = onFoot ? [{name: 'Your car', ...(route || {point: car, metres: dist(point, car)})}] : [];
    return {arrival: onFoot ? null : 'boarded', marker: chapter.routes[0]?.point};
  }
  if (step.id === 'chase') {
    const dace = worldJob.storyPeople.find(person => person.id === 'dace');
    const walking = worldJob.solidGrid.walking ?? worldJob.solidGrid;
    const contact = dace.action === 'run' && onFoot && Math.abs(point.y - dace.position.y) < 1.2 &&
      canUseFrom(point, {position: dace.position, useSolidId: dace.id}, 1.5, walking);
    const beyondWest = point.x < at(sites.westGap).x - 6;
    const tail = [at(sites.westCut), at(sites.campWalk)];
    const inSight = night2DaceVisible(point, dace.position, walking);
    if (inSight) chapter.daceTrack = {position: {...dace.position}, visible: true};
    else if (chapter.daceTrack) chapter.daceTrack.visible = false;
    const lastDace = chapter.daceTrack?.position;
    const direct = lastDace && dist(point, lastDace) > 1.5 && (beyondWest || inSight &&
      !walking.near(point.x, point.z, lastDace.x, lastDace.z, 1).some(solid =>
        solid.kind !== 'person' && solid.ownerId !== 'dace' && sweepObstacle(point, lastDace, solid, 0, {halfWidth: .4, halfLength: .4, height: 1.5})));
    const outside = beyondWest || point.z >= sites.gate.z + 11;
    const cut = at(sites.westCut), end = at(sites.campWalk);
    const next = point.x > cut.x + 5 ? cut : end;
    const onward = {point: next, metres: dist(point, next) + (next === cut ? dist(cut, end) : 0)};
    const follow = direct ? {point: lastDace, metres: dist(point, lastDace)}
      : beyondWest ? onward : direction(chapter, point, sites.westGap, tail);
    const round = direct && outside ? follow : outside ? onward : direction(chapter, point, sites.gateOutside,
      [at(sites.westCut), ...(lastDace ? [lastDace] : [at(sites.campWalk)])]);
    chapter.routes = [follow && {name: 'Through the alleys', ...follow},
      round && {name: 'Round by the gate', ...round}].filter(Boolean);
    return {contact, arrival: dace.action === 'stand' ? 'escaped' : null, marker: chapter.routes[0]?.point};
  }
  if (step.id === 'scout') {
    const scout = worldJob.actors.find(actor => actor.id === 'night-2-scout');
    const goal = sites.scoutWall;
    chapter.routes = [{name: 'Ash scout', point: scout, metres: dist(point, scout)}];
    // One rule for an Ash Man on foot (STORY-NIGHT-2-FLOW item 7): a hit from your car knocks him flat for good, here as at the Wash.
    if (chapter.scoutDowned) {
      // Keep the driver's view through the landing and its settling ash before Dace's cutaway.
      const flight = scout?.launch;
      const resolving = flight?.fireworks ? flight.fired < flight.shells.length :
        flight?.bounded && (!flight.landed || worldJob.clockSec < flight.landedAt + 1.5);
      return {arrival: (flight?.bounded || flight?.rocketRise) && resolving
        ? null : 'scout-downed'};
    }
    return {arrival: dist(scout, at(goal)) <= goal.radius ? 'scout-escaped' : null};
  }
  if (step.id === 'wash-walk-to-cut' || step.id === 'wash-walk-to-gap') {
    const pointTo = at(step.place);
    chapter.routes = [{name: step.id === 'wash-walk-to-gap' ? 'The west opening' : 'The track home',
      point: pointTo, metres: dist(point, pointTo)}];
  } else if (step.kind === 'reach' && step.onFoot) {
    const name = {'walk-to-gate': 'The gate', 'walk-watch-post': 'Dace’s watch', 'back-to-hearth': 'The hearth',
      'reach-store': 'The store', 'wash-walk-home': 'The hearth'}[step.id];
    const route = direction(chapter, point, step.place);
    chapter.routes = route ? [{name, ...route}] : [];
  }
  return {};
}

export const NIGHT_2_SCOUT = {id: 'night-2-scout', kind: 'night-2-scout', from: night2Point(sites.pump.position.x + 1.5, sites.pump.position.z)};

// Dace is still the person to catch. An Ash Man near the west opening can
// intercept the player without changing Dace's route or the terms of the catch.
export const NIGHT_2_PURSUER = {id: 'night-2-pursuer', kind: 'night-2-pursuer',
  from: night2Point(sites.westGap.position.x - 5, sites.westGap.position.z + 8), noticeMetres: 12};

function night2PursuerStart(player, grid) {
  if (!player) return null;
  const {from, kind} = NIGHT_2_PURSUER;
  const playerPlace = {id: 'chase-player', position: player};
  const {reach} = FOOT_FIGHT_RULE.kinds[kind];
  const ways = createBrandWays({places: [playerPlace], around: [from, ...sites.around], grid,
    reach: () => reach, strict: true,
    canStop: stop => canUseFrom(night2Point(stop.x, stop.z), player, reach, grid)});
  const canOccupy = candidate => dist(candidate, player) >= FOOT_FIGHT_RULE.bodyRadius + FIGHTER_RULES.radius;
  if (canOccupy(from) && !pushOutOfSolids(from.x, from.z, FOOT_FIGHT_RULE.bodyRadius, grid, from.y).hit &&
      ways.path(from, playerPlace.id)) return from;
  const nearest = ways.nearestReachable(from, playerPlace.id, canOccupy);
  return nearest && night2Point(nearest.x, nearest.z);
}

// NIGHT-2-TRY-FIXES item 3: the player is told what became of the riders. A line when one breaks off while the fight goes on,
// and, when the riders are driven off, how many got away. Words only: nothing here changes the fight or the ledger.
export function watchNight2Riders(worldJob, opponents, say) {
  const chapter = worldJob.night2, fight = worldJob.riderFight;
  if (!chapter || !fight || worldJob.job.steps[fight.index]?.id !== 'wash-fight' ||
      worldJob.job.steps[worldJob.job.stepIndex]?.id !== 'wash-fight') return false;
  const told = chapter.ridersTold ??= {leaving: [], gotAway: false};
  const leaving = opponents.filter(car => fight.riders.includes(car.arenaId) && ['withdrawing', 'home'].includes(car.roadRider?.phase));
  if (fight.outcome) {
    {
      const cars = opponents.filter(car => fight.riders.includes(car.arenaId));
      const wrecked = cars.filter(car => car.roadRider?.phase === 'wrecked').length;
      const count = n => ['No', 'One', 'Two', 'Three'][n] ?? String(n);
      const left = cars.length - wrecked - leaving.length;
      chapter.fightReport = `${count(wrecked)} ${wrecked === 1 ? 'rider was' : 'riders were'} wrecked. ` +
        (leaving.length ? NIGHT_2_RIDER_LINES.gotAway(leaving.length) : 'No riders got away.') +
        (left ? ` ${count(left)} ${left === 1 ? 'rider stayed' : 'riders stayed'} at the camp when you left.` : '') +
        (chapter.campTaken ? ' The crews from the wrecked cars reached the camp and drove the Walkers away.' : ' The Walkers kept their camp.');
    }
    if (fight.outcome !== 'won' || told.gotAway || !leaving.length) return false;
    told.gotAway = true;
    say(NIGHT_2_RIDER_LINES.gotAway(leaving.length));
    return true;
  }
  const fresh = leaving.filter(car => !told.leaving.includes(car.arenaId));
  for (const car of fresh) told.leaving.push(car.arenaId);
  if (fresh.length) say(NIGHT_2_RIDER_LINES.breaksOff);
  return fresh.length > 0;
}
