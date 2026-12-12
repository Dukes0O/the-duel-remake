import {captionControlText, controlKey} from '../../../control-text.js';
import {homeMachineLabels, machineHomeActions, readMachineInput} from '../../../machines/input.js';
import {RANSOM_CAR_NEWS} from '../content/wall-town-bell.js';
import {BOARD_POINTER} from '../../../story/mission-board.js';
import {openCollectionSitting, stepCollection, collectionNews, collectionMarks, COLLECTION_DEPOT} from '../home-collection-rule.js';
import {COLLECTION_CUES} from '../content/home-collection.js';
import {openMuleSitting, stepHomeMule, muleNews, muleMarks} from '../home-mule-rule.js';
import {MULE_HALT, MULE_PLACES, MULE_WORDS, MULE_CUES} from '../content/home-mule.js';
import {muleTwoVisitLines} from '../content/home-mule-jobs.js';
import {DEED_CUES, DEED_WORDS} from '../content/home-deeds.js';
import {openDeedSitting, earnDeedWords, finishDeeds, stepDeeds, deedNews, deedMarks, deedGateSide} from '../home-deeds-rule.js';
import {HOME_SIDES} from '../content/home-bounds.js';
import {homeBounds, workingBounds, GROW_CUES, outerLine} from '../content/home-bounds.js';
import {startGrowth, markGrowth, finishGrowth, growSideAt, growRefusal, growthWords, handGrowthToCrew, GROW_WORDS} from '../home-grow-rule.js';
import {siteClearings} from '../site-rule.js';
import {VANE_CUES, VANE_WORDS, vaneStanding} from '../content/home-vane.js';
import {FILTER_CUES, FILTER_STAGES, FILTER_WORDS, openHomeDitches} from '../content/home-filter.js';
import {openFilterSitting, filterInvitation, advanceFilter, stepFilter, filterBoardLines, filterMarks, filterBuild} from '../home-filter-rule.js';
import {openVaneSitting, watchVaneTank, vanePlace, vaneSolids, vaneNoticeSpot, vaneBoardLines, vaneMarks,
  buyVaneBottle, breakVaneBottle, testVaneBottle, forbidVaneWater, vaneTalk} from '../home-vane-rule.js';
// HOME-GROUND-1 and HOME-GROUND-2: the player's own ground beside Tin Town (docs/HOME_GROUND.md, sections 4 to 7 and 15),
// behind the switch `home-ground`. With the switch off (`view.homeGround` is not true) this part returns nothing: it reads
// nothing of the record and asks for nothing to be drawn or saved.
//
// What it reads from the job's view: homeGround, openRoam, onFoot, fighter, carPosition, interact, people, playerName,
// homeVehicle (the outing's work vehicle id), homeCarHeading and speedKmh for its load and saved truck pose,
// jobEvents, homeKeys {build, turn, piece, view, burst, sprint, fire, forward, back, left, right, turnLeft, turnRight}
// (the keys held this tick), homeName ({name} typed in the box, or {cancel: true}) and homeClock: the laptop's clock, in
// seconds since 1970, read once when the outing opened (src/app.js). Nothing reads a clock during play: the hens lay over
// the outing's own seconds (context.seconds), which count from that one reading.
// What it leaves in its state for the drawing, the HUD, the walker and the hands (they only read it):
//   above, cursor           the view from straight above, and the outline's place there
//   outline                 {piece, mode: 'build' | 'lift' | 'refused', reason, progress, marked, shake} or null; shown
//                           only once he has pressed B (building)
//   prompt                  the sentence the HUD shows, or ''
//   burst                   {charge 0..1, active, spent, shown}; the walker runs at the third speed while active
//   gateOpen, naming, namingHen, namingKey
//   onGround                he stands on or beside his ground: the launcher is lowered and the car-aim words hidden
//   armed                   he took the launcher back with the fire key, until he builds again
//   tool, strike            'hammer' or 'wrench' in his hands while he builds, and how far through a strike (0..1)
//   flock                   where each hen is and what she is doing
//   board                   {lines, until} while the board at the gate is shown
//   opened                  what the outing found when it opened: {away, long, laid, hadHens}
//   loadKg, flatbedOuting    weight for the existing haul sync, and whether to draw a load on the driven bed
//   on                      true once the part has run with its switch on; the drawing draws nothing before
// Its choices write the record with the effect {type: 'home', record}; nothing else of the world is changed.
import {canUseFrom, canTalkFrom} from '../../jobs/steps/reach.js';
import {TALK_RANGE} from './people.js';
import {AWAY_LONGEST, BOARD_NEAR, BOARD_SECONDS, BUILD_IDLE_SECONDS, FOOT_BURST, HAMMER_STRIKE_SECONDS, HOME_CREW_STROKE_SECONDS, HEN_LOOK, HOME_BOX,
  HOME_CUES, HOME_CURSOR_SPEED, HOME_OFFER, HOME_OFFER_ID, HOME_PIECES, HOME_REACH, HOME_STEP,
  HOME_BUILD_KEYS, HOME_CONTROL_WORDS as HOME_WORDS, MOSS_HENS_ID, MOSS_TALK, defaultHomeName, HOME_BUILDS, HOME_STAGES, HOME_LOAD_STACK, HOME_CREW_TALK,
  HOME_TOWER_STAGES, HOME_RAID, HOME_TANK_STAGES, HOME_TANK, HOME_WELL, HOME_BED, HOME_CROPS, HOME_GLASS_STAGES, HOME_POND, HOME_BRACING} from '../content/home-ground.js';
import {awayFor, boardLines, shortBoardLines, boardSpot, boxForEgg, boxInLand, boxRefusal, boxRoom, boxSlotInFront, boxesFull, homeWalkOwner, build,
  buildBox, cleanHomeName, crateSpot, cratesLeft, facedThing, gateOf, gatesLeft, gatherBox, giveHens, groundCentre,
  groundPoint, hensWaiting, homeSolids, lift, liftBox, markAt, nameHen, newHome, newsBoardSpot, outlineFor, outsideBy,
  panelsLeft, pieceInLand, readableHome, ripen, slotAt, slotInFront, toGrid, toggleMark, upgradeHome,
  crewFinishedWords, buildBounds, buildInLand, buildingDoor, buildSlot, buildRefusal, markBuild, liftBuild, buildHasLoad, raiseBuild, coopBoxes, shedWords, roostAt,
  homeLoadKg, transferHomeLoad, matchesBuild, crewOffer, handToCrew, ripenHome, standPanel,
  lootOnBed, cartersBusy, cartersOffer, sendCarters, finishCarters,
  canBorrowDrill, wellInLand, wellRefusal, markWell, homeDrillHole, drillHomeWell, fitHomePump, fillHomeTanks, tankWords, buildBed, bedRefusal, cropInLand, nextCrop, plantCrop, harvestCrop, cropWaterSeconds,
  packTin, eatFromTin, stepHomePowers, powerStrength, pairHomePowers, proteinHomePower, tinWords, awayWords, homeFenceStack, outsideGarlic} from '../home-rule.js';
import {homeLampPoints, homeLampsLit, homeSneakDoors, nearestSneakSack, recoverSneakSack} from '../home-sneak-rule.js';
import {buildHomeLamp, fitGreenhouseLatch, homeLampRefusal, lampInLand} from '../home-rule.js';
import {HOME_SNEAK, HOME_RAID_WAVE_WORDS, HOME_KEEPER_WORDS} from '../content/home-ground.js';
import {keeperFigures, afterRaidLine, carryAt, carryOver, keeperPosts, KEEPER_CUES} from '../home-keepers-rule.js';
import {openHomeSitting, homeRaidDue, startHomeRaid, raidBiggerBy, stepHomeRaid, raidInterval, raidSideName, towerAtLadder, stepHomeTower,
  ramHomePanels, useHomeFightPowers, feedTownRaider} from '../home-raid-rule.js';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';
import {makeRng} from '../../../rng.js';
import {createDrillRigState, stepDrillRig, drillMaterialAt} from '../../../machines/drill.js';
import {machineMoveContact} from '../../../machines/yard-solids.js';
import {stepMover} from '../../scablands-movers.js';
import {stepHomeDigger} from '../home-digger.js';
import {moveHomeBed, tearingBuild} from '../home-rule.js';
import {HOME_FOLK, hasHomeFolk, HOME_KEEPERS} from '../content/home-folk.js';
import {feudOf} from '../open-record.js';
import {FEUD_WORDS} from '../register.js';
import {folkInvitation, spareHomeHut, inviteHomeFolk, arriveHomeFolk, slackSawEggs, homeFolkWork} from '../home-folk-rule.js';
import {postHomeOrders, canFillHomeOrder, fillHomeOrder, homeOrderLines, homeOrderPay} from '../home-order-rule.js';
import {HOME_ORDERS} from '../content/home-ground.js';
import {orderBoardSpot} from '../home-rule.js';
import {daySecondsOf, DUSK_START} from '../day-rule.js';
import {canPlanHomeRaid, homeRaidFriends, homeRaidPlan, startHomeRaidOut, stepHomeRaidOut} from '../home-raidout-rule.js';
import {RAIDOUT_PLAN, RAIDOUT} from '../content/home-raidout.js';
import {selectPartyHelpers} from '../burned-rescue-rule.js';
import {startTimberRun, stepTimberRun, timberLoadKg, timberEventPoint, packTimberFood,
  canSendApprentice, sendApprentice, finishApprentice, unloadApprentice} from '../home-timber-rule.js';
import {TIMBER, timberHome, APPRENTICE_WORDS, APPRENTICE_CUES, apprenticeAway, apprenticeNews} from '../content/home-timber.js';
import {homeMachineOwnsUse} from '../home-rule.js';
import {braceOffer, braceTarget, braceWorkPlace, sameBraceTarget, startBracing, transferBraceLoad, hammerBracing} from '../home-rule.js';
import {installHomeWalking} from '#scablands-story';
import {brandAshAim} from '../../jobs/brand-sites.js';
import {createJobSolidGrid} from '../../scablands-solids.js';
import {WALL_TOWN_SAVE_VERSION} from '../wall-town-kept-record.js';

// He builds while he stands within this many metres of his ground; the gate opens for him within GATE_OPENS.
const BUILD_NEAR = 4, GATE_OPENS = 7, PROMPT_NEAR = 14, BOARD_REACH = 2.5, CRATE_REACH = 3;
// From above, a mark may be made where only the missing piece stops the building.
const MARK_ANYWAY = ['noPanels', 'noGate'];
const KEY_NAMES = ['build', 'turn', 'piece', 'view', 'burst', 'sprint', 'fire', 'interact', 'eat1', 'eat2', 'eat3', 'protein'];
// RADIO-HOME-KEEPERS: the name a keeper's line goes under: the keeper if he keeps a post here (the crew always do), else
// the first resident, else Wren at the tower or Cinder.
const keeperName = (record, id) => id === 'rook' || id === 'wren' || hasHomeFolk(record, id) ? HOME_KEEPERS.names[id] :
  HOME_FOLK.find(row => hasHomeFolk(record, row.id))?.name ?? (record.builds.some(row => row.kind === 'tower' && row.stage === 4) ? 'Wren' : 'Cinder');
const nightLines = (world, view) => view.homeRadio && world.ledger.marks.includes(HOME_KEEPERS.marks.graduated) ? [HOME_KEEPER_WORDS.board] : [];
const say = (key, text) => ({type: 'say', lineId: 'open/home-ground/' + key, ...captionControlText(text)});
const ratsWordMark = word => 'home-ground/rats-word/' + word.toLowerCase().replace(/ /g, '-');
const words = (key, fill = {}) => {
  const values = {...fill, storeEggs: fill.store === 1 ? 'egg' : 'eggs'};
  return HOME_WORDS[key].replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
};
const cue = name => ({type: 'homeCue', cue: name});
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// A hen walks to her box this long before her egg is due, and walks at this pace.
const HEN_HEADS_TO_BOX = 25, HEN_WALK = .55, HEN_KEEP_IN = 1.2;

function begin() {
  return {held: {}, kind: 'panel', turns: 0, hammer: null, above: false, cursor: null, outline: null, prompt: '',
    powers: Object.fromEntries(Object.keys(HOME_CROPS).filter(id => HOME_CROPS[id].power).map(id => [id, 0])),
    meals: {}, pairs: {}, fenceBundle: false, bundleAt: null, lastFoot: null, carriedBed: null,
    burst: {charge: 1, active: false, spent: false, shown: false}, gateOpen: false, solidsKey: '', naming: false,
    namingHen: null, namingKey: '', namingChain: false, offerOpen: false, given: false, opened: null, ripenedAt: 0,
    building: false, idle: 0, tool: null, strike: null, armed: false, onGround: false, flock: [], flockSeed: 1,
    board: null, boardShown: false, crateTalk: false, crewTalk: false, crewLesson: null, crewWalk: 0, crewKey: '', crewPeople: [],
    loadHeld: null, raid: null, raidMarked: false, raidOut: null, raidPlan: null, raidAttempt: 0, timberRun: null, timberStarted: false,
    lastDay: null, tower: null, drillRig: null, drilling: false, drillSoundAt: 0, digger: null,
    keepers: {}, graduation: null, carry: null};
}

// The third speed. It empties in FOOT_BURST.seconds of use; once spent it refills fully before it can be used again.
function stepBurst(burst, held, moving, dt, events) {
  let {charge, active, spent} = burst;
  const want = held && moving && !spent && charge > 0;
  if (want) {
    if (!active) events.push(cue(HOME_CUES.burst));
    charge = Math.max(0, charge - dt / FOOT_BURST.seconds);
    active = charge > 0;
    if (!active) { spent = true; events.push(cue(HOME_CUES.spent)); }
  } else {
    active = false;
    charge = Math.min(1, charge + dt / FOOT_BURST.refillSeconds);
    if (charge >= 1) spent = false;
  }
  return {charge, active, spent, shown: active || charge < 1};
}

function choice(id, record) {
  return {id: 'home-ground/' + id, effects: [{type: 'home', record}]};
}

// ---- The hens about his ground: where each is and what she does. Seeded, so the same inputs walk them the same way. --
function draw(seed) {
  const rng = makeRng(seed);
  return {value: rng.float(), seed: Math.floor(rng.float() * 4294967295) + 1};
}
function startFlock(hens, from) {
  return hens.map((_, index) => ({x: from.x + (index ? .6 : -.6), z: from.z, yaw: 0, mode: 'peck', left: 1.5 + index, tx: from.x, tz: from.z}));
}
const insideGround = (value, low, high) => Math.max(low * HOME_STEP + HEN_KEEP_IN, Math.min(high * HOME_STEP - HEN_KEEP_IN, value));
// Walk round the coop's walls to its open front. This path belongs to the rules, never to the renderer.
function coopPath(record, hen, target, leaving = false) {
  const row = record.builds.find(row => row.kind === 'coop' && row.stage === 4);
  if (!row) return [];
  const at = buildInLand(row);
  const c = Math.cos(at.heading), s = Math.sin(at.heading), dx = hen.x - at.x, dz = hen.z - at.z;
  const x = dx * c - dz * s, z = dx * s + dz * c;
  const point = (lx, lz) => ({x: at.x + lx * c + lz * s, z: at.z - lx * s + lz * c});
  if (leaving) return [point(0, 1.6), point(0, 2.6)];
  if (Math.abs(x) < 1.9 && Math.abs(z) < 1.9) return [target];
  const path = [];
  if (z < 2.6) {
    const side = x < 0 ? -2.6 : 2.6;
    path.push(point(side, z), point(side, 2.6));
  }
  path.push(point(0, 2.6), point(0, 1.6), target);
  return path;
}
// `since` is the seconds since the record's dues were last brought up to date: a hen's egg is due in `due - since`.
function stepFlock(flock, seedIn, record, dt, events, since, partOfDay, evacuation = null) {
  const owned = homeBounds(record);
  let seed = seedIn;
  const room = boxRoom(record) > 0;
  const box = room ? boxForEgg(record.boxes) : -1;
  const out = flock.map((hen, index) => {
    const due = (record.hens[index]?.due ?? Infinity) - since;
    let {x, z, yaw, mode, left, tx, tz} = hen;
    if (evacuation) {
      const bounds = buildBounds(evacuation), at = toGrid(x, z);
      const inside = at.a >= bounds.i0 - .2 && at.a <= bounds.i1 + .2 && at.b >= bounds.j0 - .2 && at.b <= bounds.j1 + .2;
      if (!inside) return {...hen, mode: 'peck', homePath: null, leaving: false};
      const path = hen.leaving && hen.homePath?.length ? hen.homePath : coopPath({...record, builds: [evacuation]}, hen, null, true);
      const target = path[0], far = Math.hypot(target.x - x, target.z - z), stride = Math.min(far, HEN_WALK * dt);
      if (far > .01) { yaw = Math.atan2(target.x - x, target.z - z); x += (target.x - x) / far * stride; z += (target.z - z) / far * stride; }
      return {...hen, x, z, yaw, mode: 'walk', leaving: true, homePath: far - stride <= .05 ? path.slice(1) : path};
    }
    const roost = roostAt(record, index, partOfDay);
    let path = hen.homePath ?? null;
    if (roost && (!path || hen.leaving)) path = coopPath(record, hen, roost);
    if (!roost && (mode === 'roost' || (path && !hen.leaving))) path = coopPath(record, hen, null, true);
    if (path?.length) {
      const [target, ...rest] = path;
      tx = target.x; tz = target.z;
      const far = Math.hypot(tx - x, tz - z), stride = Math.min(far, HEN_WALK * dt);
      if (far > .01) { yaw = Math.atan2(tx - x, tz - z); x += (tx - x) / far * stride; z += (tz - z) / far * stride; }
      if (far - stride <= .05) path = rest;
      mode = !path.length ? roost ? 'roost' : 'peck' : 'walk';
      if (mode === 'roost' && hen.mode !== 'roost') events.push(cue(HOME_CUES.roost));
      return {x, z, yaw, mode, left: 2, tx, tz, homePath: path.length ? path : null, leaving: !roost};
    }
    // Her egg is near and a box has room: she goes to it and sits.
    if (box >= 0 && due <= HEN_HEADS_TO_BOX) {
      const at = boxInLand(record.boxes[box]);
      tx = at.x; tz = at.z;
      mode = Math.hypot(tx - x, tz - z) <= .25 ? 'sit' : 'walk';
    } else if (mode === 'sit') { mode = 'peck'; left = 2; }
    else if (mode !== 'walk') {
      left -= dt;
      if (left <= 0) {
        let pick = draw(seed); seed = pick.seed;
        if (pick.value < .5) {
          const corner = groundPoint(0, 0);
          let a = draw(seed); seed = a.seed; let b = draw(seed); seed = b.seed;
          tx = corner.x + insideGround(x - corner.x + (a.value - .5) * 12, owned.i0, owned.i1);
          tz = corner.z + insideGround(z - corner.z + (b.value - .5) * 12, owned.j0, owned.j1);
          if (record.pond?.litres > 0 && pick.value < .15) {
            const bank = groundPoint(record.pond.i + 1, record.pond.j + 2.4);
            tx = bank.x; tz = bank.z;
          }
          mode = 'walk';
        } else {
          const next = pick.value < .8 ? 'peck' : 'scratch';
          let span = draw(seed); seed = span.seed;
          if (next === 'peck' && span.value < .25) events.push(cue(HOME_CUES.cluck));
          mode = next; left = next === 'peck' ? 2 + span.value * 3 : 1.5 + span.value * 1.5;
        }
      }
    }
    if (mode === 'walk') {
      const dx = tx - x, dz = tz - z, far = Math.hypot(dx, dz);
      if (far > .01) yaw = Math.atan2(dx, dz);
      const stride = Math.min(far, HEN_WALK * dt);
      if (far > .01) { x += dx / far * stride; z += dz / far * stride; }
      if (far - stride <= .02 && !(box >= 0 && due <= HEN_HEADS_TO_BOX)) { mode = 'peck'; left = 1.5; }
    }
    return {x, z, yaw, mode, left, tx, tz};
  });
  return {flock: out, seed};
}

// RAID-START-PROMPT: the prompts that serve a live raid, and the player's own building, view from above or naming. Build
// mode stays on for BUILD_IDLE_SECONDS after the last build key, so its words count as his own only while he hammers,
// holds the belt, or touched a build key in the last RAID_OWN_SECONDS.
const SACK_PROMPT = () => `Press ${controlKey('play', 'interact')} to return the sack of food to the store.`;
export const RAID_OWN_SECONDS = 2;
export function raidPromptKept(prompt, state, keys = {}) {
  if (state.above || state.naming || state.tower) return true;
  if (state.building && (keys.belt || state.hammer || (state.idle ?? Infinity) < RAID_OWN_SECONDS)) return true;
  return [HOME_WORDS.towerUp, HOME_WORDS.towerClimbing, HOME_WORDS.towerDown, HOME_WORDS.spinachUse, HOME_WORDS.fenceCarry,
    SACK_PROMPT()].includes(prompt);
}

export const homePart = {
  id: 'home',
  begin,
  step(state, context, dt) {
    const {view, world} = context;
    if (view.homeGround !== true || !view.openRoam) return;
    const keys = view.homeKeys ?? {};
    // RADIO-HOLDOUT-HOME: with the radio's switch on, the Road Rats' word sets how soon raids come and how many waves.
    const ratsWord = view.homeRadio === true ? feudOf(world, 'road-rats') : null;
    const held = Object.fromEntries(KEY_NAMES.map(name => [name, !!(name === 'interact' ? view.interact : keys[name])]));
    const interacted = held.interact && !state.held.interact && !context.events?.some(e => e.type === 'wallTownUse');
    const events = [], requests = [], choices = [];
    const fighter = view.onFoot ? view.fighter : null;
    const walkingGrid = view.walkingGrid ?? view.peopleGrid?.walking;
    const liveSack = nearestSneakSack(state.raid?.sacks, fighter, walkingGrid);
    const oldSack = nearestSneakSack(state.sneakSacks, fighter, walkingGrid);
    const takeSack = interacted && !view.homeTalking && !state.above && !state.naming && (liveSack ?? oldSack);
    const pressed = name => name === 'interact' ? interacted && !takeSack : held[name] && !state.held[name];
    const canSpeakTo = (from, person) => canTalkFrom(from, {
      position: view.peopleGrid?.walkPose?.(person.id)?.position ?? person.position, useSolidId: person.id,
    }, TALK_RANGE, walkingGrid);
    const where = fighter?.position ?? view.carPosition ?? null;
    let now = context.seconds ?? 0;
    let next = {...state, held, on: true, refusal: null, abovePrompt: null, drivingDigger: view.homeVehicle === 'excavator' && !view.onFoot && !view.homeTalking};
    if (keys.belt) next.canHammerBuild = false;
    const home = readableHome(world.open.home) ? world.open.home : null;

    // On foot, anywhere in the open land: the sprint is the game's own; its cue is named here. The burst is this card's.
    const moving = !!fighter && !!(keys.forward || keys.back || keys.left || keys.right);
    if (fighter && keys.sprint && moving && !state.sprinting) events.push(cue(HOME_CUES.sprint));
    next.sprinting = !!fighter && !!keys.sprint && moving;
    next.burst = fighter && !state.above ? stepBurst(state.burst, keys.burst, !!keys.forward, dt, events)
      : stepBurst(state.burst, false, false, dt, events);

    // ---- Before he has the ground -------------------------------------------------------------------------------
    if (!home) {
      for (const event of view.jobEvents ?? []) {
        if (event.scene !== HOME_OFFER_ID) continue;
        if (event.type === 'talkChoice' && event.id === 'take' && !state.given) {
          next.given = true;
          const name = defaultHomeName(view.playerName);
          choices.push(choice('given', newHome(name)));
          requests.push(say('given', HOME_WORDS.given));
          const centre = groundCentre();
          requests.push({type: 'marker', place: {x: centre.x, z: centre.z, y: scablandsSurfaceHeightAt(centre.x, centre.z), radius: 6}});
          next.marked = true;
        }
        if (['openTalkClosed', 'openTalkSkipped'].includes(event.type)) next.offerOpen = false;
      }
      const auntie = (view.people ?? []).find(person => person.id === 'auntie-solder');
      if (fighter && !next.given && !state.offerOpen && pressed('interact') && auntie &&
          canSpeakTo(fighter.position, auntie)) {
        next.offerOpen = true;
        requests.push({type: 'talk', id: HOME_OFFER_ID, scene: HOME_OFFER, person: 'auntie-solder', speaker: 'auntie-solder',
          asked: [], threadPriority: true});
      }
      next.prompt = where && !next.given && outsideBy(where.x, where.z) < PROMPT_NEAR ? HOME_WORDS.askAuntie : '';
      next.outline = null;
      return {state: next, events, requests, choices};
    }

    // ---- His ground ---------------------------------------------------------------------------------------------
    let record = home;
    next.raidWake = null;
    next.lampsLit = homeLampsLit(view.partOfDay);
    const clock = Number.isFinite(view.homeClock) ? view.homeClock : null;
    // Once an outing, the first time this part runs on his ground: the time since his last visit, from the clock read
    // when the outing opened, ripens the hens' laying, and the record is brought up to step 2's.
    if (!state.opened) {
      const kept = upgradeHome(record);
      const moment = clock === null ? null : clock + now;
      const counted = awayFor(kept.lastSeen, moment);
      const ripe = ripenHome(kept, counted);
      if (ripe.finished?.level === 2) events.push(cue(HOME_CUES.levelDone));
      const returned = finishCarters(fillHomeTanks(ripe.home, moment), moment === null ? kept.lastSeen : Math.max(moment, kept.lastSeen ?? 0));
      const apprentice = finishApprentice(returned.home, moment);
      if (apprentice !== returned.home) events.push(cue(APPRENTICE_CUES.home));
      returned.home = apprentice;
      if (returned.home.pond?.litres === HOME_POND.litres && kept.pond?.litres < HOME_POND.litres) events.push(cue(HOME_CUES.pondFill));
      if (returned.receipt) events.push(cue(HOME_CUES.cartersBack));
      let opened = openDeedSitting(openFilterSitting(openVaneSitting(openHomeSitting({...returned.home,
        lastSeen: moment === null ? ripe.home.lastSeen : Math.max(moment, ripe.home.lastSeen ?? 0)}, context.seed, ratsWord)), world.ledger.marks), context.seed, world.ledger.marks);
      opened = openCollectionSitting(opened, world.ledger.marks);
      if (opened.collection?.notice === opened.raids.sittings && opened.collection !== kept.collection) {
        events.push(cue(COLLECTION_CUES.notice));
        requests.push(say('collection-notice', collectionNews(opened).join(' ')));
      }
      if (view.ironLine) {
        opened = openMuleSitting(opened, world.ledger.night);
        const visitLines = muleTwoVisitLines(kept, opened);
        if (visitLines.length) {
          const id = 'home-ground/mule/return/' + opened.raids.sittings;
          requests.push({type: 'talk', id, radio: true, speaker: visitLines[0].speaker, threadPriority: true,
            scene: {id, title: 'The Iron Mule', lines: visitLines, choices: [{id: 'leave', words: 'I will be going.'}]}});
        }
        if (opened.mule.pell === 'tin-town') requests.push({type: 'marker', place: MULE_PLACES.dam.position});
        if (kept.mule.lastReport !== null && opened.mule.lastReport > kept.mule.lastReport) {
          requests.push(say('mule-left', 'Pim says, "' + MULE_WORDS.left + '"')); events.push(cue(MULE_CUES.whistle));
        }
        if (opened.mule.nights.length === 3 && kept.mule.nights.length < 3) requests.push(say('mule-logged', MULE_WORDS.log + ' ' + MULE_WORDS.ways));
        if (opened.mule.letter && !kept.mule.letter) requests.push(say('mule-letter-four', 'Mrs Vane has sent a fourth letter. "Well. V."'));
      }
      if (opened.filter.letter !== kept.filter.letter) {
        events.push(cue(opened.vane.closed !== kept.vane.closed ? FILTER_CUES.closed : VANE_CUES.letter));
        requests.push(say('filter-letter', (opened.vane.closed !== null && opened.vane.torn === null ? FILTER_WORDS.closed + ' ' : '') + FILTER_WORDS.letter));
      }
      for (const [key, changed] of [['note', opened.vane.note.posted !== kept.vane.note.posted],
        ['kiosk', opened.vane.kiosk !== kept.vane.kiosk], ['letter', !!opened.vane.land && !kept.vane.land]]) if (changed) {
        events.push(cue(VANE_CUES[key]));
        if (key === 'note') events.push(cue(VANE_CUES.tape));
        requests.push(say('vane-' + key, key === 'note' ? (view.missionBoard ? BOARD_POINTER : 'A cream card is pinned to your news board. A man is measuring your fence.') :
          key === 'kiosk' ? 'A white kiosk has opened outside your gate. Its sign says, PURE. SAFE. YOURS.' : VANE_WORDS.letter));
      }
      if (opened.deeds && !kept.deeds) {
        events.push(cue(DEED_CUES.cabinet)); requests.push(say('deeds-arrives', DEED_WORDS.arrives));
      }
      for (const side of HOME_SIDES) if (opened.deeds) {
        const r = opened.deeds[side], old = kept.deeds?.[side];
        if (r.bid && r.bid.sitting !== old?.bid?.sitting) {
          events.push(cue(DEED_CUES.bid)); requests.push(say('deeds-bid/' + side, deedNews(opened).find(line => line.startsWith('Mrs Vane has bid on the ' + side))));
        }
        if (r.holder === 'vane' && old?.holder !== 'vane') {
          events.push(cue(DEED_CUES.lost)); requests.push(say('deeds-lost/' + side, 'Mrs Vane holds the ' + side + ' side. It cannot grow.' + (deedGateSide(opened) === side ? ' ' + DEED_WORDS.lost : '')));
        } else if (r.word && !old?.word) {
          events.push(cue(DEED_CUES.won)); requests.push(say('deeds-word/' + side, DEED_WORDS.word));
        }
      }
      next.clockBase = opened.lastSeen;
      next.openedAt = now;
      next.opened = {away: counted, long: Number.isFinite(kept.lastSeen) && moment !== null && moment - kept.lastSeen > AWAY_LONGEST,
        finished: ripe.finished, laid: ripe.laid.length, hadHens: kept.hens.length > 0, carters: returned.receipt,
        tankFull: returned.home.builds.some(row => row.kind === 'tank' && row.litres === HOME_TANK.litres &&
          kept.builds.some(old => matchesBuild(old, row) && old.litres < HOME_TANK.litres)),
        ripeCrops: [...new Set(['beds', 'pots'].flatMap(key => returned.home[key].filter((row, n) => row.crop &&
          row.grown >= HOME_CROPS[row.crop].seconds && kept[key][n]?.grown < HOME_CROPS[row.crop].seconds).map(row => row.crop)).concat(
          ['vegetables', 'foods'].flatMap(key => Object.keys(kept[key]).filter(id => returned.home[key][id] > kept[key][id]))))]};
      next.ripenedAt = now;
      if (JSON.stringify(opened) !== JSON.stringify(record)) { record = opened; choices.push(choice('opened', record)); }
    }
    // The hens lay over the outing's own seconds. The record is brought up to the moment before any change he makes to
    // the hens or boxes, and whenever an egg is due; `lastSeen` is then the clock's reading plus those seconds.
    const catchUp = () => {
      const ripe = ripenHome(record, now - next.ripenedAt);
      if (ripe.home.eggs > record.eggs) events.push(cue(HOME_CUES.gather));
      if (['foods', 'vegetables'].some(key => Object.keys(record[key]).some(id => ripe.home[key][id] > record[key][id]))) events.push(cue(HOME_CUES.harvest));
      if (record.pots.some((pot, n) => pot.crop && pot.grown < HOME_CROPS[pot.crop].seconds && ripe.home.pots[n].grown === HOME_CROPS[pot.crop].seconds)) events.push(cue(HOME_CUES.potGlow));
      if (ripe.finished) { next.opened = {...next.opened, finished: ripe.finished, news: shortBoardLines([crewFinishedWords(ripe.home, ripe.finished), ...(next.opened.news ?? [])])}; events.push(cue(ripe.finished.level === 2 ? HOME_CUES.levelDone : HOME_CUES.crewDone)); }
      next.ripenedAt = now;
      record = {...ripe.home, lastSeen: next.clockBase === null ? ripe.home.lastSeen : next.clockBase + now - next.openedAt};
      const filled = record.builds.some(row => row.kind === 'tank' && row.litres === HOME_TANK.litres &&
        home.builds?.some(old => matchesBuild(old, row) && old.litres < HOME_TANK.litres));
      if (filled) events.push(cue(HOME_CUES.tankFill));
      if (record.pond?.litres === HOME_POND.litres && home.pond?.litres < HOME_POND.litres) events.push(cue(HOME_CUES.pondFill));
      const returned = finishCarters(record, record.lastSeen);
      record = returned.home;
      const apprentice = finishApprentice(record, record.lastSeen);
      if (apprentice !== record) {
        record = apprentice;
        events.push(cue(APPRENTICE_CUES.home));
        requests.push(say('apprentice-home', apprenticeNews(record)));
      }
      if (returned.receipt) {
        next.opened = {...next.opened, carters: returned.receipt, news: shortBoardLines([words('cartersBack', returned.receipt), ...(next.opened.news ?? [])])};
        events.push(cue(HOME_CUES.cartersBack));
        requests.push(say('carters-back', words('cartersBack', returned.receipt)));
      }
      return ripe.laid;
    };
    let orderMoment = Math.max(record.lastSeen ?? 0, (next.clockBase ?? 0) + now - next.openedAt);
    const posted = postHomeOrders(world, record, orderMoment);
    if (posted !== record) { record = posted; events.push(cue(HOME_CUES.orderNew)); }
    for (const event of context.events ?? []) if (event.type === 'homeFolkArrived') {
      catchUp();
      const arrived = arriveHomeFolk(record, event.id);
      if (arrived !== record) {
        record = arrived;
        events.push(cue(HOME_CUES.folkArrive));
        if (event.id === 'mr-penny' && record.well?.pump) events.push(cue(HOME_CUES.pumpMotor));
        requests.push(say('folk-arrived/' + event.id, HOME_FOLK.find(row => row.id === event.id).greet));
        if (event.id === 'growers') Object.assign(next, {naming: true, namingHen: record.hens.length - 2,
          namingKey: 'hen-' + (record.hens.length - 2), namingChain: true});
      }
    }
    if (world.timberOuting && !next.timberStarted) {
      next.timberStarted = true; next.timberRun = startTimberRun(record, context.seed);
      if (next.timberRun) next.raidVehicle = {id: next.timberRun.id, vehicle: 'flatbed', from: timberHome(record), enter: true};
    }
    next.mended = !next.timberRun && hasHomeFolk(record, 'dace') && record.builds.some(row => row.kind === 'shed' && row.stage === 4) &&
      ((!state.opened && next.opened.away > 0) || fighter && view.carPosition &&
        distance(view.carPosition, homeFolkWork(record, 'dace')) <= 4 && distance(fighter.position, view.carPosition) > 6);
    if (next.mended && !state.mended) events.push(cue('repair.complete'));
    // RADIO-HOLDOUT-HOME: a food eaten in a raid's hold-out, or running when it starts, lasts until the raid ends.
    next.powers = stepHomePowers(state.powers, state.raid?.holdout && !state.raid.outcome ? 0 : dt);
    for (const id of Object.keys(next.powers)) if (state.powers[id] > 0 && next.powers[id] === 0) {
      events.push(cue(HOME_CUES.powerEnd)); requests.push(say('power-end', words('powerEnded', {crop: HOME_CROPS[id].name})));
    }
    if (fighter && !fighter.knockedDown && !next.naming && !view.homeTalking && !next.above) {
      for (let slot = 0; slot < 3; slot++) if (pressed('eat' + (slot + 1))) {
        const eaten = eatFromTin(record, slot, next.powers);
        record = eaten.home; next.powers = eaten.powers;
        if (eaten.eaten) {
          next.mealCount = (next.mealCount ?? 0) + 1;
          next.meals = {...next.meals, [eaten.eaten]: {at: now, order: next.mealCount, protein: false}};
          events.push(cue(HOME_CUES.eat));
          if (HOME_CROPS[eaten.eaten].cue) events.push(cue(HOME_CROPS[eaten.eaten].cue));
          choices.push(choice('eat', record));
        }
        requests.push(say('eat', eaten.eaten ? words('tinEat', {crop: HOME_CROPS[eaten.eaten].name}) : HOME_WORDS.tinSlotEmpty));
      }
      if (pressed('protein')) {
        const egg = proteinHomePower(record, next.powers, next.meals, now);
        record = egg.home; next.powers = egg.powers; next.meals = egg.meals;
        if (egg.eaten) { events.push(cue(HOME_CUES.protein)); choices.push(choice('protein', record)); }
        requests.push(say('protein', egg.eaten ? HOME_WORDS.protein : HOME_WORDS.noProtein));
      }
    }
    next.pairs = pairHomePowers(next.powers, next.meals, stepHomePowers(state.pairs ?? {}, dt));
    for (const id of Object.keys(next.pairs)) if (next.pairs[id] > 0 && !(state.pairs?.[id] > 0)) {
      events.push(cue(HOME_CUES.pair)); requests.push(say('pair-' + id, HOME_WORDS[id]));
    }
    if (next.powers.firePeppers > 0) next.burst = {charge: 1, spent: false,
      active: !!fighter && !next.above && !!keys.forward, shown: true, strength: powerStrength(next.powers.firePeppers)};
    // RADIO-HOLDOUT-HOME: full of pie, the third pie, is the fastest of the three speeds on foot until the raid ends.
    if (state.raid?.holdout?.over?.fullOfPie && !state.raid.outcome) next.burst = {charge: 1, spent: false,
      active: !!fighter && !next.above && !!keys.forward, shown: true, strength: 1};
    const canUsePower = fighter && !fighter.knockedDown && !next.naming && !view.homeTalking && !next.above && !next.tower;
    const unbroken = breakVaneBottle(record, view);
    if (unbroken !== record) { record = unbroken; events.push(cue(VANE_CUES.break)); requests.push(say('vane-broken', VANE_WORDS.broke)); }
    let powerUsed = false;
    let vanePrompt = '';
    const kioskAt = vanePlace(record);
    const nearKiosk = vaneStanding(record) && record.vane.closed == null && where && distance(where, kioskAt) <= 3 && (view.onFoot || Math.abs(view.speedKmh ?? 0) < 1);
    const auntieAt = view.people?.find(row => row.id === 'auntie-solder');
    const nearAuntie = where && auntieAt && (view.onFoot ? canSpeakTo(where, auntieAt) :
      distance(where, auntieAt.position) <= TALK_RANGE && Math.abs(view.speedKmh ?? 0) < 1);
    if (nearKiosk) vanePrompt = record.vane.bottle === 'carried' ? VANE_WORDS.carry :
      record.scrap < 2 ? 'A bottle costs two scrap. Bring two scrap from your store.' : `Press ${controlKey('play', 'interact')} to buy a bottle of clear water for two scrap.`;
    if (nearAuntie && record.vane.bottle === 'carried') vanePrompt = `Press ${controlKey('play', 'interact')} to give Auntie Solder the bottle.`;
    const vaneTap = pressed('interact') && !fighter?.knockedDown && !next.above && !next.naming && !view.homeTalking;
    if (vaneTap && nearAuntie && record.vane.bottle === 'carried') {
      const talk = vaneTalk('auntie-solder', {...world, open: {...world.open, home: record}});
      requests.push({type: 'talk', ...talk, speaker: 'auntie-solder', radio: !view.onFoot});
      record = testVaneBottle(record); powerUsed = true; events.push(cue(VANE_CUES.bottle));
    } else if (vaneTap && nearKiosk) {
      const bought = buyVaneBottle(record);
      if (bought !== record) { record = bought; events.push(cue(VANE_CUES.bottle)); requests.push(say('vane-bottle', VANE_WORDS.carry)); }
      powerUsed = true;
    }
    const landed = state.lastFoot?.air > 1e-6 && (fighter?.airHeight ?? 0) <= 1e-6;
    if (canUsePower && next.pairs.ram > 0 && keys.forward && (fighter.airHeight ?? 0) < .1) {
      const p = fighter.position, step = .45 * powerStrength(next.pairs.ram);
      const ram = ramHomePanels(record, state.lastFoot?.position ?? p,
        {x: p.x + Math.sin(fighter.yaw) * step, z: p.z + Math.cos(fighter.yaw) * step}, 31, 'buggy');
      record = ram.home;
      for (const panel of ram.fallen) events.push(cue(HOME_CUES.fenceFall));
    }
    if (canUsePower && next.timberRun?.battle) {
      const used = useHomeFightPowers(next.timberRun.battle, fighter, next.powers, next.pairs,
        {shove: pressed('interact'), landed, now});
      next.timberRun = {...next.timberRun, battle: used.raid}; powerUsed = used.used;
      if (used.used) events.push(cue(landed ? HOME_CUES.pair : HOME_CROPS.superSpinach.cue));
    }
    if (canUsePower && (next.raid || next.raidOut)) {
      const key = next.raidOut ? 'raidOut' : 'raid';
      const used = useHomeFightPowers(next[key], fighter, next.powers, next.pairs,
        {shove: pressed('interact'), landed, now});
      next[key] = used.raid; powerUsed = used.used;
      if (used.used) events.push(cue(landed ? HOME_CUES.pair : HOME_CROPS.superSpinach.cue));
    }
    if (next.fenceBundle && (!canUsePower || next.powers.superSpinach <= 0)) {
      next.fenceBundle = false; next.bundleAt = fighter ? {...fighter.position} : state.lastFoot?.position ?? homeFenceStack(record);
    }
    if (canUsePower && !powerUsed && pressed('interact') &&
        (next.fenceBundle || next.powers.superSpinach > 0 && panelsLeft(record) > 0 &&
          distance(fighter.position, next.bundleAt ?? homeFenceStack(record)) <= 3)) {
      next.bundleAt = {...fighter.position}; next.fenceBundle = !next.fenceBundle; powerUsed = true;
      events.push(cue(next.fenceBundle ? HOME_CUES.loadOn : HOME_CUES.loadOff));
    }
    next.lastFoot = fighter ? {position: {...fighter.position}, air: fighter.airHeight ?? 0} : null;
    const gap = now - next.ripenedAt;
    if (record.hens.some(hen => hen.due <= gap) && boxRoom(record) > 0) {
      const laid = catchUp();
      for (const egg of laid) {
        events.push(cue(HOME_CUES.lay));
        requests.push(say('laid', words('laid', {hen: record.hens[egg.hen].name})));
      }
      if (laid.length && boxesFull(record)) {
        events.push(cue(HOME_CUES.boxFull));
        requests.push(say('box-full', HOME_WORDS.boxFull));
      }
      choices.push(choice('laid', record));
    }

    if ((record.beds.some(row => row.crop) || record.pots.some(row => row.crop) || record.crew.job || cartersBusy(record) || apprenticeAway(record) ||
        record.folk.some(row => row.arrived) || record.pond || record.builds.some(row => row.kind === 'tank' && row.stage === 4)) && now > next.ripenedAt) {
      catchUp();
      choices.push(choice('crew-clock', record));
    }

    // Decide only on release: the same press must never both move tin and leave the truck.
    const drivingFlatbed = !view.onFoot && view.homeVehicle === 'flatbed' && !apprenticeAway(record);
    const loadTap = !nearKiosk && drivingFlatbed && !held.interact && state.held.interact &&
      state.loadHeld !== null && state.loadHeld + 1e-9 < .4;
    next.loadHeld = drivingFlatbed && held.interact ? (state.loadHeld ?? 0) + dt : null;
    record = filterInvitation(record, world.ledger.marks);
    record = earnDeedWords(record, world.ledger.marks);
    const collectionStep = stepCollection(record, state.collectionWork, {...view, homePowers: next.powers,
      gateOpen: next.gateOpen, homeTalking: view.homeTalking || next.above || next.naming}, dt,
      {tap: pressed('interact') && !powerUsed, seed: context.seed, daySeconds: daySecondsOf(world) + now});
    record = collectionStep.home; next.collectionWork = collectionStep.state;
    events.push(...collectionStep.events); requests.push(...(collectionStep.requests ?? []));
    if (collectionStep.lines.length) {
      const id = 'home-ground/collection/' + now;
      requests.push({type: 'talk', id, radio: true, speaker: collectionStep.lines[0].speaker, threadPriority: true,
        scene: {id, title: 'The Polite Raid', lines: collectionStep.lines, choices: [{id: 'leave', words: 'I will be going.'}]}});
    }
    powerUsed ||= collectionStep.used;
    if (record.collection?.where === 'depot') requests.push({type: 'marker', place: {...COLLECTION_DEPOT, radius: 6}});
    else if (home.collection?.where === 'depot') requests.push({type: 'marker', place: null});
    const muleStep = stepHomeMule(record, state.muleWork, {...view, homeTalking: view.homeTalking || next.above || next.naming}, dt,
      {tap: pressed('interact') && !powerUsed, loadTap, moment: orderMoment, seed: context.seed, night: world.ledger.night});
    record = muleStep.home;
    if (muleStep.waitSeconds > 0) { now += muleStep.waitSeconds; orderMoment += muleStep.waitSeconds; catchUp(); }
    next.muleWork = muleStep.state; events.push(...muleStep.events); requests.push(...muleStep.requests);
    if (muleStep.lines.length) {
      const id = 'home-ground/mule/' + now;
      requests.push({type: 'talk', id, person: muleStep.lines[0].speaker, speaker: muleStep.lines[0].speaker, radio: true, threadPriority: true,
        scene: {id, title: 'The Iron Mule', lines: muleStep.lines, choices: [...(muleStep.answers ?? []), {id: 'leave', words: 'I will be going.'}]}});
    }
    powerUsed ||= muleStep.used;
    const deedStep = stepDeeds(record, {...view, homeTalking: view.homeTalking || next.above || next.naming,
      crispMet: !!world.ledger.encounters['mr-crisp'] || world.ledger.marks.includes('vane/crisp-met')},
      pressed('interact') && !powerUsed);
    record = deedStep.home; events.push(...deedStep.events);
    if (deedStep.lines.length > 1) {
      const id = 'home-ground/deeds/' + now;
      requests.push({type: 'talk', id, person: 'the-tollkeeper', speaker: 'the-tollkeeper', radio: true, threadPriority: true,
        scene: {id, title: 'The Deeds', lines: deedStep.lines.map(words => ({speaker: words === DEED_WORDS.imre ? 'captain-imre' :
          words === DEED_WORDS.marigold ? 'marigold' : words === DEED_WORDS.crisp ? 'mr-crisp' : 'the-tollkeeper', words})), choices: [{id: 'leave', words: 'I will be going.'}]}});
    } else for (const [n, line] of deedStep.lines.entries()) requests.push(say('deeds/' + now + '/' + n, line));
    powerUsed ||= deedStep.used;
    const knewFilterPlan = record.filter.plan;
    const filterStep = stepFilter(record, state.filterWork, {...view, homeTalking: view.homeTalking || next.above || next.naming}, dt,
      {tap: pressed('interact') && !powerUsed, loadTap: loadTap && !deedStep.prompt && !muleStep.prompt, moment: orderMoment});
    record = filterStep.home; next.filterWork = filterStep.state;
    events.push(...filterStep.events);
    if (!knewFilterPlan && record.filter.plan || filterStep.lines.includes(FILTER_WORDS.fact)) {
      const id = 'home-ground/filter/' + (knewFilterPlan ? 'skin' : 'plan');
      requests.push({type: 'talk', id, person: 'auntie-solder', speaker: 'auntie-solder', threadPriority: true,
        scene: {id, title: knewFilterPlan ? 'The living skin' : 'Clean Enough to Drink',
          lines: (knewFilterPlan ? [FILTER_WORDS.fact] : [FILTER_WORDS.plan, FILTER_WORDS.sources]).map(words => ({speaker: 'auntie-solder', words})),
          choices: [{id: 'leave', words: 'I will be going.'}]}});
    } else for (const [n, line] of filterStep.lines.entries()) requests.push(say('filter/' + now + '/' + n, line));
    powerUsed ||= filterStep.used;
    const filterBusy = !!(filterStep.prompt || muleStep.prompt) && drivingFlatbed;
    let loadPrompt = '';
    const parkReturnedFlatbed = !state.opened && record.apprentice?.outcome.returned && view.homeVehicle === 'flatbed';
    if (parkReturnedFlatbed) next.raidVehicle = {id: 'apprentice/' + record.apprentice.began, vehicle: 'flatbed', from: record.flatbed, yaw: record.flatbed.yaw};
    if (view.homeVehicle === 'flatbed' && !apprenticeAway(record) && !parkReturnedFlatbed && view.carPosition && Number.isFinite(view.homeCarHeading)) {
      const pose = {...view.carPosition, yaw: view.homeCarHeading};
      if (pose.x !== record.flatbed.x || pose.z !== record.flatbed.z || pose.yaw !== record.flatbed.yaw) {
        record = {...record, flatbed: {x: pose.x, z: pose.z, yaw: pose.yaw}};
        choices.push(choice('flatbed', record));
      }
    }
    const shedAt = record.builds.find(row => row.kind === 'shed' && row.stage === 4 && view.carPosition && distance(view.carPosition, buildingDoor(row)) <= 4);
    const apprenticeLoading = !filterBusy && drivingFlatbed && shedAt && record.timberTrips >= 2 && !record.apprentice && !next.raidOut && !next.timberRun && homeLoadKg(record) === 0;
    const apprenticeUnloading = drivingFlatbed && shedAt && record.apprentice?.outcome.returned;
    if (apprenticeLoading) {
      next.apprenticeLoad ??= {cargo: [], packIndex: 0};
      loadPrompt = APPRENTICE_WORDS.load;
      if (loadTap) {
        const packed = packTimberFood(record, next.apprenticeLoad);
        if (packed !== next.apprenticeLoad) events.push(cue(HOME_CUES.loadOn));
        next.apprenticeLoad = packed;
      }
    } else if (apprenticeUnloading) {
      loadPrompt = APPRENTICE_WORDS.unload;
      if (loadTap) { record = unloadApprentice(record); choices.push(choice('apprentice-unload', record)); events.push(cue(HOME_CUES.loadOff)); }
    }
    const braceLoad = !filterBusy && drivingFlatbed && !next.raidOut && !next.timberRun && !apprenticeLoading && !apprenticeUnloading ? transferBraceLoad(record,
      {vehicle: view.homeVehicle, position: view.carPosition, speedKmh: view.speedKmh}) : record;
    if (braceLoad !== record) {
      loadPrompt = braceLoad.bracing.load === 'bed' ? HOME_WORDS.braceLoad : HOME_WORDS.braceDeliver;
      if (loadTap) {
        catchUp();
        record = transferBraceLoad(record, {vehicle: view.homeVehicle, position: view.carPosition, speedKmh: view.speedKmh});
        choices.push(choice('brace-load', record));
        events.push(cue(record.bracing.load === 'bed' ? HOME_CUES.loadOn : HOME_CUES.levelBrace));
      }
    } else if (!filterBusy && (record.boxes.length || record.loot.length) && !view.onFoot && !apprenticeAway(record) && !next.raidOut && !next.timberRun && !apprenticeLoading && !apprenticeUnloading) {
      const moved = transferHomeLoad(record, {vehicle: view.homeVehicle, position: view.carPosition, speedKmh: view.speedKmh});
      if (moved !== record) {
        const kind = Object.keys(HOME_BUILDS).find(key => moved.loads[key] !== record.loads[key]);
        const pile = kind && moved.piles?.some(row => row.building.kind === kind && (row.position === 'bed' ||
          record.piles?.some(old => old.building.kind === kind && old.position === 'bed')));
        const loot = !kind;
        const loading = loot ? moved.loot.length === record.loot.length : moved.loads[kind] === 'bed';
        const piece = loot && loading ? record.loot.find((row, index) => row !== moved.loot[index]).kind : kind;
        loadPrompt = words(pile ? loading ? 'pileOn' : 'pileOff' : loot ? loading ? 'lootOn' : 'lootOff' : loading ? 'loadOn' : 'loadOff', {piece});
        if (loadTap) {
          if (loot && !loading) requests.push(say('loot-stored', words('lootStored', {count: moved.scrap - record.scrap})));
          record = moved;
          choices.push(choice('load', record));
          events.push(cue(loot ? loading ? HOME_CUES.lootOn : HOME_CUES.lootOff : loading ? HOME_CUES.loadOn : HOME_CUES.loadOff));
          loadPrompt = '';
        }
      } else if (drivingFlatbed && cartersBusy(record)) loadPrompt = HOME_WORDS.cartersBusy;
      else if (drivingFlatbed && lootOnBed(record).length === 3) loadPrompt = HOME_WORDS.lootFull;
      else if (view.homeVehicle !== 'flatbed' && view.carPosition && record.loot.some(row => row.position !== 'bed' &&
        distance(view.carPosition, row.position) <= 4)) loadPrompt = HOME_WORDS.needsFlatbed;
      else if (view.homeVehicle !== 'flatbed' && view.carPosition && Object.keys(HOME_BUILDS).some(kind => {
        if (record.builds.some(row => row.kind === kind && row.stage > 0 && row.stage < 4)) return false;
        const location = record.loads[kind];
        const at = location === 'stack' ? HOME_LOAD_STACK : typeof location === 'object' ? groundPoint(location.i, location.j) : null;
        return at && distance(view.carPosition, at) <= 4;
      })) loadPrompt = HOME_WORDS.needsFlatbed;
    }
    next.loadKg = homeLoadKg(record) + (next.apprenticeLoad ? timberLoadKg(next.apprenticeLoad) : 0) +
      (record.apprentice?.outcome.returned ? record.apprentice.outcome.bundles * TIMBER.bundleKg : 0);
    next.flatbedOuting = view.homeVehicle === 'flatbed';
    next.flatbedAway = apprenticeAway(record);

    let drillPrompt = '';
    next.machineOwnsUse = homeMachineOwnsUse(view, record);
    if (view.homeVehicle === 'drill' && view.carPosition) {
      const result = stepHomeRig(state, next, record, view, context.seed, now, dt, events);
      record = result.record; drillPrompt = result.prompt;
    } else { next.drillRig = null; next.drilling = false; }
    if (view.homeVehicle === 'excavator' && view.carPosition) {
      if (!view.onFoot && !view.homeTalking && view.homeMachineInput?.work) catchUp();
      const result = stepHomeDigger(state.digger, record, view, dt, next.flock);
      next.digger = result.state; record = result.home; drillPrompt = result.prompt; events.push(...result.events);
    } else next.digger = null;

    const gate = gateOf(record);
    const gateMiddle = gate && pieceInLand(gate);
    // RADIO-HOME-KEEPERS: with Slack at the gate in a raid, only the player opens it.
    const slackShuts = view.homeRadio && !!gateMiddle && hasHomeFolk(record, 'slack') && !!state.raid && !state.raid.test &&
      (state.mastNight === world.ledger.night || state.raid.seconds >= HOME_KEEPERS.toPostSeconds);
    next.gateOpen = !!gateMiddle && (!!where && distance(where, gateMiddle) < GATE_OPENS ||
      !slackShuts && (view.people ?? []).some(person => record.folk.some(row => row.id === person.id || row.id === 'growers' && person.id === 'marigold') && distance(person.position, gateMiddle) < GATE_OPENS));
    const ladder = fighter && !fighter.knockedDown ? towerAtLadder(record, fighter.position) : null;
    const levelFaced = fighter && !fighter.knockedDown && !view.homeTalking && !state.above && (state.building || pressed('build')) ?
      facedThing(record, fighter.position, fighter.yaw) : null;
    const levelRow = levelFaced?.kind === 'piece' ? levelFaced.piece : fighter && nearBuild(record, fighter.position, fighter.yaw);
    const levelAt = fighter && !fighter.knockedDown && !view.homeTalking && !state.above && (state.building || pressed('build')) &&
      (braceOffer(record, levelRow) || sameBraceTarget(levelRow, record.bracing?.target)) ? levelRow : null;
    next.ladderAvailable = !!ladder;
    const currentTower = state.tower && {...state.tower, row: record.builds.find(row => matchesBuild(row, state.tower.row)) ?? state.tower.row};
    next.tower = fighter && !fighter.knockedDown ? stepHomeTower(currentTower, ladder, pressed('interact') && !levelAt, dt) : null;
    if (next.tower && next.tower.direction !== state.tower?.direction && next.tower.direction !== 0) events.push(cue(HOME_CUES.towerClimb));
    const near = !!fighter && !fighter.knockedDown && !next.tower && outsideBy(fighter.position.x, fighter.position.z, record) < (record.growth?.job ? 8 : BUILD_NEAR);
    record = {...record, raids: {...record.raids, played: record.raids.played + Math.max(0, dt)}};
    const dusk = state.lastDay !== null && state.lastDay !== 'dusk' && view.partOfDay === 'dusk';
    next.lastDay = view.partOfDay ?? state.lastDay;
    const daySeconds = daySecondsOf(world) + now;
    const early = hasHomeFolk(record, 'hetty') && !next.raid && !next.raidOut && next.mastNight !== world.ledger.night &&
      daySeconds >= DUSK_START - 60 && daySeconds < DUSK_START &&
      homeRaidDue({...record, raids: {...record.raids, played: record.raids.played + 60}}) &&
      where && outsideBy(where.x, where.z, record) <= HOME_RAID.near;
    if (early) {
      next.mastNight = world.ledger.night;
      requests.push(say('mast-call', view.homeRadio ? HOME_KEEPER_WORDS.mast.replace('{side}', raidSideName(record, context.seed)) +
        (raidBiggerBy(record, view.difficulty, ratsWord) ? ' ' + HOME_KEEPER_WORDS.mastBigger : '') :
        "Hetty says, 'Riders are coming, driver. You have a minute before dusk.'"));
      events.push(cue(HOME_CUES.mastCall));
    }
    const currentTown = view.wallTown && world.open.wallTown?.version === WALL_TOWN_SAVE_VERSION && world.open.wallTown;
    const townTrade = currentTown?.trade;
    const townAsks = currentTown?.asks;
    const due = dusk && !next.raid && !next.raidOut && !next.timberRun && homeRaidDue(record, !!townTrade?.earlyRaid);
    if (due === 'real' && townAsks?.raidDiverted && !context.leave) {
      choices.push({id: 'wall/diverted-raid', effects: [{type: 'wallTown', record: {...world.open.wallTown,
        asks: {...townAsks, raidDiverted: false}}}]});
      record = {...record, raids: {...record.raids,
        nextDue: record.raids.played + raidInterval(context.seed, record.raids.won + record.raids.lost, ratsWord)}};
    } else if (due && where && outsideBy(where.x, where.z, record) <= HOME_RAID.near && !context.leave) {
      next.raid = startHomeRaid(record, context.seed, due === 'test', view.difficulty, ratsWord);
      if (due === 'real' && townTrade && (townTrade.earlyRaid || townTrade.foods.length)) {
        const food = townTrade.foods[0];
        next.raid = feedTownRaider(next.raid, food, context.seed);
        if (food) { events.push(cue(HOME_CUES.eat)); if (HOME_CROPS[food].cue) events.push(cue(HOME_CROPS[food].cue)); }
        choices.push({id: 'wall/raid-food', effects: [{type: 'wallTown', record: {...world.open.wallTown,
          trade: {...townTrade, earlyRaid: false, foods: food ? townTrade.foods.slice(1) : townTrade.foods}}}]});
      }
      if (due === 'real' && record.rats.raids > 0) record = {...record, rats: {...record.rats, raids: record.rats.raids - 1}};
      // A quit cannot restore an overdue deadline and demand the same raid on reopening.
      if (due === 'real') record = {...record, raids: {...record.raids,
        nextDue: record.raids.played + raidInterval(context.seed, record.raids.won + record.raids.lost, ratsWord)}};
      const towerHere = record.builds.some(row => row.kind === 'tower' && row.stage === 4);
      // RAID-AND-RACE-SIGNALS: every raid is called in words, naming its side, also after Hetty's call a minute early
      // (whose sound stands for this one); the open land's marker stands where the riders come in until the raid ends.
      const side = HOME_SIDES[next.raid.side];
      requests.push({...say('raid-call', (towerHere ? HOME_WORDS.raidWren : HOME_WORDS.raidCall).replaceAll('{side}', side)),
        urgent: true});
      if (next.mastNight !== world.ledger.night) events.push(cue(HOME_CUES.raidCall));
      const entry = next.raid.entry;
      requests.push({type: 'marker', place: {x: entry.x, z: entry.z, y: scablandsSurfaceHeightAt(entry.x, entry.z), radius: 6}});
      next.raidMarked = true;
      events.push(cue(HOME_CUES.raidBike));
    }
    if (takeSack && oldSack === takeSack) {
      const recovered = recoverSneakSack(record, state.sneakSacks, oldSack);
      record = recovered.home; next.sneakSacks = recovered.sacks;
      events.push(cue(HOME_CUES.sneakSack));
    }
    if (next.raid) {
      if (!next.raid.test && !context.leave && view.partOfDay === 'dark' && !record.towerDarkTold &&
          where && outsideBy(where.x, where.z, record) <= HOME_RAID.near &&
          record.builds.some(row => row.kind === 'tower' && row.stage === 4 &&
            !homeLampPoints(record, view.partOfDay).some(lamp => distance(lamp, buildInLand(row)) <= HOME_SNEAK.lampReach))) {
        const lookout = hasHomeFolk(record, 'hetty') ? 'Hetty' : hasHomeFolk(record, 'finch') ? 'Finch' : 'Wren';
        requests.push({...say('tower-dark', lookout + ": “I can't see a thing out there, so the crossbow is no use until we put a lamp up on the tower.”"), urgent: true});
        record = {...record, towerDarkTold: true};
      }
      const stepped = stepHomeRaid(record, next.raid, {...view, walkingGrid, homePowers: next.powers, homeTower: next.tower,
        homeWarned: next.mastNight === world.ledger.night, homeVan: world.ledger.marks.includes(HOME_KEEPERS.marks.van),
        sneakUse: takeSack && takeSack === liveSack, gateOpen: next.gateOpen, leaving: !!context.leave,
        mending: !!fighter && !fighter.knockedDown && !!keys.build}, dt, context.seed);
      const holdout = next.raid.holdout;
      record = stepped.home; next.raid = stepped.raid;
      events.push(...stepped.events);
      // RADIO-HOLDOUT-HOME: at each later wave's horn, somebody at Home Ground says which side they come at.
      const lookout = () => hasHomeFolk(record, 'hetty') ? 'Hetty' : hasHomeFolk(record, 'finch') ? 'Finch' :
        record.builds.some(row => row.kind === 'tower' && row.stage === 4) ? 'Wren' : 'Cinder';
      for (const event of stepped.events) if (event.type === 'holdoutHorn') {
        const [side, other] = event.approaches ?? [event.approach];
        const line = (other ? HOME_RAID_WAVE_WORDS.hornTwo : HOME_RAID_WAVE_WORDS.horn).replace('{side}', side).replace('{other}', other);
        requests.push({...say('raid-horn/' + event.wave, lookout() + ': “' + line + '”'), urgent: true});
      } else if (event.type === 'homeKeeperWinded') {
        // RADIO-HOME-KEEPERS: a rider got to a keeper's post and sat him down.
        requests.push({...say('keeper-winded/' + stepped.raid.id + '/' + event.id, keeperName(record, event.id) + ': “' + HOME_KEEPER_WORDS.winded + '”'), urgent: true});
      } else if (event.type === 'holdoutThird' && HOME_RAID_WAVE_WORDS.thirds[event.moment]) {
        // The third of a kind has its moment: the lookout says what it does.
        requests.push({...say('raid-third/' + event.moment, lookout() + ': “' + HOME_RAID_WAVE_WORDS.thirds[event.moment] + '”'), urgent: true});
      }
      // The raid's foods end with it.
      if (holdout && stepped.raid.outcome) for (const id of Object.keys(next.powers)) if (next.powers[id] > 0) {
        next.powers = {...next.powers, [id]: 0};
        events.push(cue(HOME_CUES.powerEnd)); requests.push(say('power-end', words('powerEnded', {crop: HOME_CROPS[id].name})));
      }
      if (stepped.events.some(event => event.type === 'homeSneakSeen')) {
        const lookout = hasHomeFolk(record, 'hetty') ? 'Hetty' : hasHomeFolk(record, 'finch') ? 'Finch' :
          record.builds.some(row => row.kind === 'tower' && row.stage === 4) ? 'Wren' : 'Cinder';
        requests.push({...say('sneak-seen', lookout + ': “' + HOME_WORDS.sneakSeen + '”'), urgent: true});
      }
      if (stepped.news) {
        next.opened = {...next.opened, raid: stepped.news, news: shortBoardLines([stepped.news, ...(next.opened.news ?? [])])};
        next.sneakSacks = [...(next.sneakSacks ?? []), ...(next.raid.sacks ?? [])];
        if (next.raid.wakeAt) {
          const resident = HOME_FOLK.find(row => hasHomeFolk(record, row.id));
          next.raidWake = {at: next.raid.wakeAt, id: next.raid.id};
          requests.push({...say('raid-wake', (resident?.name ?? 'Cinder') + ': “' + HOME_WORDS.raidWake + '”'), urgent: true});
        } else requests.push(say('raid-result', stepped.news));
        // RADIO-HOME-KEEPERS: one keeper says one line about what would have helped, and a raid in waves won without the
        // player's hand is due the carry (once, by the ledger mark).
        if (view.homeRadio && stepped.raid.saw && !stepped.raid.test && stepped.raid.outcome !== 'left') {
          const line = afterRaidLine(record, stepped.raid);
          requests.push(say('raid-keepers/' + stepped.raid.id, keeperName(record, line.id) + ': “' + line.text + '”'));
          // Each raid settles it: a pending carry from an earlier raid is dropped unless this one qualifies too.
          next.graduation = stepped.raid.outcome === 'won' && stepped.raid.waves > 1 && !stepped.raid.hand &&
            !world.ledger.marks.includes(HOME_KEEPERS.marks.graduated) ? {id: stepped.raid.id} : null;
        }
        next.raid = null;
        // RAID-AND-RACE-SIGNALS: the riders' marker goes with the raid.
        if (next.raidMarked) { requests.push({type: 'marker', place: null}); next.raidMarked = false; }
      }
    }
    // RADIO-HOME-KEEPERS: where each keeper's figure stands for the raid; and, once a raid in waves has been won without the
    // player's hand, the carry when he is next on foot on his ground: round the coop on the keepers' shoulders, then the pond.
    next.keepers = view.homeRadio && next.raid && !next.raid.test ?
      keeperFigures(record, next.raid, {homeWarned: next.mastNight === world.ledger.night}) : {};
    if (view.homeRadio) {
      const mark = HOME_KEEPERS.marks.graduated;
      const free = !!fighter && !fighter.knockedDown && !!view.onFoot && !next.tower && !state.above && !next.raid && !view.homeTalking &&
        !!where && outsideBy(where.x, where.z, record) <= HOME_RAID.near;
      if (state.carry && free) {
        const t = state.carry.t + Math.max(0, dt);
        if (carryOver(t)) {
          const speaker = hasHomeFolk(record, 'finch') ? 'Finch' : 'Wren';
          next.carry = null; next.graduation = null;
          choices.push({id: mark, effects: [{type: 'mark', id: mark}]});
          requests.push({...say('graduated', speaker + ': “' + HOME_KEEPER_WORDS.carried + '”'), urgent: true});
          events.push(cue(KEEPER_CUES.cheer));
          if (record.pond) events.push(cue(HOME_CUES.pondFill));
        } else next.carry = {t, at: carryAt(record, t)};
      } else if (state.carry) next.carry = null;
      else if (state.graduation && free && !world.ledger.marks.includes(mark)) {
        next.carry = {t: 0, at: carryAt(record, 0)};
        events.push(cue(KEEPER_CUES.cheer));
      }
      if (next.carry) next.keepers = Object.fromEntries(record.folk.filter(row => row.arrived).map((row, n, all) => {
        const angle = n / all.length * Math.PI * 2;
        return [row.id, {at: {x: next.carry.at.x + Math.sin(angle) * 1.4, z: next.carry.at.z + Math.cos(angle) * 1.4}, sit: false, set: true}];
      }));
    }
    // RADIO-HOLDOUT-HOME: the first time the Road Rats' word reaches Raiding, Hunting or War party, somebody at Home Ground
    // says so, once; a ledger mark keeps it said.
    if (ratsWord && !view.homeTalking && !next.raid && where && outsideBy(where.x, where.z, record) <= HOME_RAID.near) {
      const reached = FEUD_WORDS.slice(1, FEUD_WORDS.indexOf(ratsWord) + 1)
        .filter(word => !world.ledger.marks.includes(ratsWordMark(word)));
      if (reached.length) {
        const resident = HOME_FOLK.find(row => hasHomeFolk(record, row.id));
        requests.push(say('rats-word/' + ratsWordMark(ratsWord).split('/').pop(),
          (resident?.name ?? 'Cinder') + ': “' + (ratsWord === 'War party' && hasHomeFolk(record, 'lug') ? HOME_KEEPER_WORDS.warPartyNoLug : HOME_RAID_WAVE_WORDS[ratsWord]) + '”'));
        choices.push({id: 'home-ground/rats-word/' + reached.map(word => ratsWordMark(word).split('/').pop()).join('/'),
          effects: reached.map(word => ({type: 'mark', id: ratsWordMark(word)}))});
      }
    }
    // The marker that led him here goes once he stands on his ground.
    if (state.marked && where && outsideBy(where.x, where.z, record) === 0) {
      requests.push({type: 'marker', place: null});
      next.marked = false;
    }

    // ---- Moss and the hens ------------------------------------------------------------------------------------------
    for (const event of view.jobEvents ?? []) {
      if (event.scene !== MOSS_HENS_ID) continue;
      if (event.type === 'talkChoice' && event.id === 'take' && hensWaiting(record)) {
        catchUp();
        record = giveHens(record);
        choices.push(choice('hens', record));
        events.push(cue(HOME_CUES.crateOpen), cue(HOME_CUES.cluck));
        const inside = gateMiddle ? {x: gateMiddle.x + (groundCentre(record).x - gateMiddle.x) * .15, z: gateMiddle.z + (groundCentre(record).z - gateMiddle.z) * .15}
          : groundCentre(record);
        next.flock = startFlock(record.hens, inside);
        Object.assign(next, {naming: true, namingHen: 0, namingKey: 'hen-0', namingChain: true});
      }
      if (['openTalkClosed', 'openTalkSkipped'].includes(event.type)) next.crateTalk = false;
    }
    if (record.hens.length && next.flock.length !== record.hens.length) next.flock = startFlock(record.hens, groundCentre(record));
    if (next.flock.length) {
      const walked = stepFlock(next.flock, next.flockSeed, record, dt, events, now - next.ripenedAt, view.partOfDay, next.digger?.evacuation);
      next.flock = walked.flock; next.flockSeed = walked.seed;
    }

    // ---- Names: the ground's, typed in the box, or a hen's. ---------------------------------------------------------
    if (state.naming && view.homeName) {
      const typed = view.homeName.name;
      if (state.namingHen !== null && state.namingHen !== undefined) {
        const named = typeof typed === 'string' ? nameHen(record, state.namingHen, typed) : record;
        if (named !== record) { catchUp(); record = nameHen(record, state.namingHen, typed); choices.push(choice('hen-name', record)); }
        const more = state.namingChain && state.namingHen + 1 < record.hens.length;
        Object.assign(next, more ? {naming: true, namingHen: state.namingHen + 1, namingKey: 'hen-' + (state.namingHen + 1)}
          : {naming: false, namingHen: null, namingKey: '', namingChain: false});
      } else {
        const name = cleanHomeName(typed);
        if (name && name !== record.name) { record = {...record, name}; choices.push(choice('name', record)); }
        Object.assign(next, {naming: false, namingKey: ''});
      }
    }

    // ---- What stands near him: the two boards, the crate, a box, a hen. ---------------------------------------------
    const board = boardSpot(gate, record), news = newsBoardSpot(gate, record), ordersAt = orderBoardSpot(gate, record);
    const atBoard = !!fighter && !!board && distance(fighter.position, board) <= BOARD_REACH;
    const crate = hensWaiting(record) ? crateSpot(gate, record) : null;
    const atCrate = !!fighter && !!crate && distance(fighter.position, crate) <= CRATE_REACH;
    const faced = fighter && near ? facedThing(record, fighter.position, fighter.yaw) : null;
    const cropAt = fighter && near ? nearbyCrop(record, fighter.position, fighter.yaw) : null;
    const facedBox = faced?.kind === 'box' ? faced : null;
    const atOrders = !!fighter && !!ordersAt && !atBoard && !atCrate && !facedBox && !cropAt &&
      distance(fighter.position, ordersAt) <= BOARD_NEAR && distance(fighter.position, ordersAt) < distance(fighter.position, news);
    const atNews = !atOrders && !!fighter && !!news && !atBoard && !atCrate && !facedBox && !cropAt && distance(fighter.position, news) <= BOARD_NEAR;
    const buildingAt = fighter && near ? nearBuild(record, fighter.position, fighter.yaw) : null;
    const hen = fighter && near ? (next.flock.map((row, index) => ({index, far: distance(row, fighter.position),
      angle: Math.abs(Math.atan2(Math.sin(Math.atan2(row.x - fighter.position.x, row.z - fighter.position.z) - fighter.yaw),
        Math.cos(Math.atan2(row.x - fighter.position.x, row.z - fighter.position.z) - fighter.yaw)))}))
      .filter(row => row.far <= HEN_LOOK && row.angle <= .5).sort((a, b) => a.far - b.far)[0] ?? null) : null;

    const offer = crewOffer(record);
    const collect = cartersOffer(record);
    const apprenticeLoad = next.timberRun?.stage === 'packing' ? next.timberRun : next.apprenticeLoad;
    const sendWren = canSendApprentice(record, apprenticeLoad) && !next.raidOut && !!record.builds.find(row =>
      row.kind === 'shed' && row.stage === 4 && distance(record.flatbed, buildingDoor(row)) <= 4);
    const invitation = folkInvitation(world, record), hut = spareHomeHut(record);
    const folkLines = invitation ? [invitation.name + ': ' + invitation.offer, hut ?
      `Press ${controlKey('play', 'interact')} to mark the empty hut for ` + invitation.name + '.' : `Build a hut, then press ${controlKey('play', 'interact')} here to mark it for ` + invitation.name + '.'] : [];
    const workPrompt = sendWren ? APPRENTICE_WORDS.send : invitation ? folkLines.join(' ') : collect ? HOME_WORDS.cartersOffer : offer ? words('crewHand', {piece: offer.kind}) :
      cartersBusy(record) ? HOME_WORDS.cartersBusy : record.crew.job?.kind === 'growth' ? growthWords(record) : record.crew.job ? words('crewBusy', {piece: record.crew.job.kind}) : HOME_WORDS.boardHint;
    const mayPlan = canPlanHomeRaid(record) && !next.raid && !next.raidOut && !next.timberRun && !view.missionActive;
    const noticeAt = vaneNoticeSpot(record);
    const atVaneNotice = atNews && noticeAt && distance(fighter.position, noticeAt) < .85 && vaneStanding(record) && record.vane.closed === null && !record.vane.noBuying;
    const vanePage = record.deeds?.letter != null ? 'third-letter' : record.filter.letter !== null ? 'second-letter' : record.vane.land ? 'letter' : record.vane.note.posted !== null ? 'note' : null;
    const collectionPage = record.collection && next.collectionRead !== JSON.stringify([record.collection.notice, record.collection.ending, record.collection.where]);
    const mulePage = view.ironLine && record.mule.opened !== null && !next.muleRead;
    const newsPrompt = view.missionBoard ? BOARD_POINTER + ' ' + workPrompt : collectionPage ? `Press ${controlKey('play', 'interact')} to read Mrs Vane's collection notice.` : mulePage ? `Press ${controlKey('play', 'interact')} to hear Auntie Solder's invitation to the Rail Halt.` : vanePage && next.vaneRead !== vanePage && !atVaneNotice ? `Press ${controlKey('play', 'interact')} to read the cream card and hear what your people think.` : atVaneNotice ? `Press ${controlKey('play', 'interact')} to tell everyone not to buy her water.` : sendWren ? workPrompt : mayPlan ? `Press ${controlKey('play', 'interact')} to plan a raid on the Rats' Nest or read your news.` : workPrompt;
    // Keep the target tied to the same nest or coop while the quantity is being set.
    const eggScene = 'home-ground/gather-eggs';
    const coop = buildingAt?.kind === 'coop' && buildingAt.stage === 4 ? buildingAt : null;
    const eggSource = coop ?? facedBox?.box;
    const eggKey = eggSource ? (coop ? 'coop/' : 'box/') + eggSource.i + '/' + eggSource.j : null;
    const eggBoxes = () => {
      const cells = coop ? coopBoxes({...record, builds: [coop]}) : [eggSource];
      return record.boxes.map((box, index) => ({box, index})).filter(({box}) =>
        cells.some(cell => cell && box.i === cell.i && box.j === cell.j));
    };
    const eggCount = (box, id) => id === 'darkEggs' ? box.darkEggs ?? 0 : box.eggs - (box.darkEggs ?? 0);
    const eggAmounts = (boxes = eggBoxes()) => ['eggs', 'darkEggs'].map(id => ({id,
      max: boxes.reduce((count, {box}) => count + eggCount(box, id), 0), defaultMax: true,
      words: id === 'eggs' ? 'Gather eggs' : 'Gather dark eggs',
    })).filter(row => row.max > 0);
    function showEggs() {
      const amounts = eggAmounts();
      next.eggMenu = amounts.length ? eggKey : null;
      if (amounts.length) requests.push({type: 'talk', id: eggScene, speaker: 'you', radio: true, scene: {
        lines: [], walking: false, amounts, amountSummary: shedWords(record),
        confirmTogether: {id: 'gather', words: 'Gather selected eggs'},
        choices: [{id: 'leave', words: 'Leave the nests.'}],
      }});
    }
    for (const event of view.jobEvents ?? []) {
      if (event.scene !== eggScene) continue;
      if (['openTalkClosed', 'openTalkSkipped'].includes(event.type) || event.id === 'leave') next.eggMenu = null;
      if (event.type !== 'talkChoice' || event.id !== 'gather' || !eggKey || state.eggMenu !== eggKey) continue;
      catchUp();
      const boxes = eggBoxes(), limits = eggAmounts(boxes);
      const picked = event.amounts ?? [];
      if (picked.length && new Set(picked.map(row => row.id)).size === picked.length &&
          picked.every(({id, amount}) => Number.isSafeInteger(amount) && amount > 0 && amount <= limits.find(row => row.id === id)?.max)) {
        for (const {id, amount} of picked) {
          let remaining = amount;
          for (const {box, index} of boxes) {
            const count = Math.min(remaining, eggCount(box, id));
            if (count) record = gatherBox(record, index, id, count);
            remaining -= count;
          }
        }
        const gathered = picked.reduce((count, row) => count + row.amount, 0);
        record = {...record, shown: slackSawEggs(record, view.people, fighter.position)};
        choices.push(choice(coop ? 'coop-gather' : 'gather', record));
        events.push(cue(HOME_CUES.gather));
        requests.push(say('gathered', words(gathered === 1 ? 'gatheredOne' : 'gathered', {count: gathered, store: record.eggs})));
      }
      showEggs();
    }

    const showPlan = () => {
      const scene = homeRaidPlan(record, next.raidPlan);
      scene.choices.splice(scene.choices.length - 1, 0, {id: 'work', words: 'Stay home and attend to the news board.', detail: workPrompt});
      requests.push({type: 'talk', id: RAIDOUT_PLAN, scene, speaker: 'auntie-solder', threadPriority: true, radio: true});
    };
    let raidBoardWork = false;
    for (const event of view.jobEvents ?? []) {
      if (event.scene !== RAIDOUT_PLAN || event.type !== 'talkChoice' || !next.raidPlan || !atNews || !mayPlan) continue;
      const id = event.id, plan = next.raidPlan;
      if (id === 'go') {
        const raid = startHomeRaidOut(record, plan, context.seed, world.open.landSeed, view.difficulty, next.raidAttempt);
        if (raid) {
          next.raidOut = raid; next.raidAttempt++; next.raidPlan = null;
          next.raidVehicle = {id: raid.id, vehicle: raid.vehicle, from: raid.from};
          Object.assign(next, {building: false, armed: true, above: false});
          events.push(cue(HOME_CUES.raidoutGo));
          requests.push({type: 'marker', place: {...raid.nest.road, y: scablandsSurfaceHeightAt(raid.nest.road.x, raid.nest.road.z), radius: 6}});
        }
      } else if (id === 'back' || id === 'work') { next.raidPlan = null; raidBoardWork = id === 'work'; }
      else {
        if (id === 'vehicle') next.raidPlan = {...plan, vehicle: plan.vehicle === 'car' ? 'flatbed' : 'car'};
        else if (id.startsWith('food/') || id.startsWith('unpack/')) {
          const packing = id.startsWith('food/'), food = id.slice(packing ? 5 : 7);
          const amount = event.amount ?? 1;
          const slots = record.tin.flatMap((old, index) => old === (packing ? null : food) ? [index] : []);
          if (HOME_CROPS[food]?.power && Number.isSafeInteger(amount) && amount > 0 &&
              amount <= slots.length && (!packing || amount <= record.foods[food])) {
            const selected = slots.slice(0, amount), change = packing ? -amount : amount;
            record = {...record, foods: {...record.foods, [food]: record.foods[food] + change},
              tin: record.tin.map((old, index) => selected.includes(index) ? (packing ? food : null) : old)};
            events.push(cue(packing ? HOME_CUES.loadOn : HOME_CUES.loadOff));
          }
        } else {
          const selected = plan.friends.includes(id) ? plan.friends.filter(friend => friend !== id) : [...plan.friends, id];
          if (selectPartyHelpers(homeRaidFriends(record), selected)) next.raidPlan = {...plan, friends: selected};
        }
        showPlan();
      }
    }
    let note = '';
    if (fighter && !powerUsed && !next.naming && !next.tower && !state.tower && (!ladder || levelAt) && (pressed('interact') || raidBoardWork)) {
      if (levelAt && braceOffer(record, levelAt) && !buildReach(fighter, levelAt, walkingGrid)) {
        catchUp();
        const row = [...record.pieces, ...record.builds].find(row => sameBraceTarget(row, levelAt));
        record = startBracing(record, row); choices.push(choice('brace-start', record));
        events.push(cue(HOME_CUES.levelBrace));
      } else if (atOrders && !next.above && !view.homeTalking && !fighter.knockedDown) {
        catchUp();
        const slot = record.orders.findIndex((_, n) => canFillHomeOrder(record, n));
        if (slot >= 0) {
          const order = record.orders[slot];
          record = fillHomeOrder(record, slot, orderMoment, world);
          choices.push({id: 'home-ground/order/' + slot + '/' + Math.floor(orderMoment * 1000), effects: [
            {type: 'home', record}, ...(order.word ? [{type: 'word', person: HOME_ORDERS[order.from].people, by: 1}] : [])]});
          events.push(cue(HOME_CUES.orderFilled));
          note = `You handed over the load and put ${homeOrderPay(record, order, world)} scrap in your store.`;
        } else note = 'None of these requests can be filled from your store yet.';
        next.board = {lines: homeOrderLines(record, world), until: now + BOARD_SECONDS, orders: true};
      } else if (atNews) {
        if (!view.missionBoard && collectionPage && !view.homeTalking) {
          next.collectionRead = JSON.stringify([record.collection.notice, record.collection.ending, record.collection.where]);
          const id = 'home-ground/collection/board/' + now;
          requests.push({type: 'talk', id, radio: true, speaker: 'mrs-vane', scene: {id, title: 'Mrs Vane writes',
            lines: collectionNews(record).map((words, index) => ({speaker: index === 0 || !record.collection.ending && index === 1 ? 'mrs-vane' : 'you', words})), choices: [{id: 'leave', words: 'Put the card back.'}]}});
        } else if (!view.missionBoard && mulePage && !view.homeTalking) {
          next.muleRead = true;
          const id = 'home-ground/mule/board';
          requests.push({type: 'talk', id, radio: true, speaker: 'auntie-solder', scene: {id, title: 'The train with no lights',
            lines: [{speaker: 'auntie-solder', words: MULE_WORDS.invitation}], choices: [{id: 'leave', words: 'I will go and see Pim.'}]}});
          requests.push({type: 'marker', place: MULE_HALT.position});
        } else if (atVaneNotice && !view.homeTalking) {
          record = forbidVaneWater(record);
          requests.push(say('vane-no-buying', VANE_WORDS.queue + (hasHomeFolk(record, 'slack') ? ' ' + VANE_WORDS.slack : '')));
          events.push(cue(HOME_CUES.boardRead));
        } else if ((!view.missionBoard || vanePage !== 'note') && vanePage && next.vaneRead !== vanePage && !view.homeTalking) {
          next.vaneRead = vanePage;
          const lines = vanePage === 'third-letter' ? [{speaker: 'mrs-vane', words: DEED_WORDS.letter},
            {speaker: 'the-tollkeeper', words: 'Her next move may be a polite raid.'}] : vanePage === 'second-letter' ? [...(record.vane.closed !== null && record.vane.torn === null ? [{speaker: 'wren', words: FILTER_WORDS.closed}] : []),
            {speaker: 'mrs-vane', words: FILTER_WORDS.letter}] : vanePage === 'letter' ? [{speaker: 'mrs-vane', words: VANE_WORDS.letter}, {speaker: 'auntie-solder', words: VANE_WORDS.land}] :
            [{speaker: 'mrs-vane', words: VANE_WORDS.note}, {speaker: 'auntie-solder', words: VANE_WORDS.auntie}, {speaker: 'wren', words: VANE_WORDS.wren}];
          requests.push({type: 'talk', id: 'home-vane/board/' + vanePage, radio: true, speaker: 'auntie-solder',
            scene: {id: 'home-vane/board/' + vanePage, title: vanePage !== 'note' ? 'Mrs Vane writes again' : 'Not My Hand',
              lines, choices: [{id: 'leave', words: 'Put the card back.'}]}});
        } else if (sendWren && !view.homeTalking) {
          catchUp();
          record = sendApprentice(record, apprenticeLoad, context.seed);
          next.apprenticeLoad = null; next.timberRun = null; next.flatbedAway = true; next.loadKg = homeLoadKg(record);
          choices.push(choice('apprentice-setout', record)); events.push(cue(APPRENTICE_CUES.setout));
          requests.push(say('apprentice-setout', APPRENTICE_WORDS.setout));
          requests.push({type: 'marker', place: null});
        } else if (mayPlan && !raidBoardWork && !view.homeTalking) {
          next.raidPlan = {friends: [], vehicle: view.homeVehicle === 'flatbed' && !record.apprentice ? 'flatbed' : 'car'};
          showPlan(); events.push(cue(HOME_CUES.raidoutPlan));
        } else if (invitation && hut) {
          catchUp(); record = inviteHomeFolk(world, record, invitation.id, hut);
          choices.push(choice('folk-invite', record));
        } else if (collect) {
          catchUp(); record = sendCarters(record, record.lastSeen);
          choices.push(choice('carters-go', record)); events.push(cue(HOME_CUES.cartersGo));
        } else if (offer) {
          catchUp(); record = handToCrew(record, offer, record.lastSeen);
          choices.push(choice('crew-hand', record)); events.push(cue(HOME_CUES.crewArrive));
        }
        next.board = {lines: shortBoardLines([...(view.missionBoard ? [BOARD_POINTER] : vaneBoardLines(record, world)), ...boardLines(next.opened, record, true), ...folkLines, ...nightLines(world, view)]), until: now + BOARD_SECONDS};
        events.push(cue(HOME_CUES.boardRead));
      } else if (atBoard) Object.assign(next, {naming: true, namingHen: null, namingKey: 'ground'});
      else if (atCrate && !state.crateTalk) {
        next.crateTalk = true;
        requests.push({type: 'talk', id: MOSS_HENS_ID, scene: MOSS_TALK, person: 'moss', speaker: 'moss', asked: [],
          threadPriority: true, position: {x: crate.x, y: scablandsSurfaceHeightAt(crate.x, crate.z), z: crate.z}, anchorPosition: true});
      } else if (cropAt) {
        catchUp();
        const row = record[cropAt.pot ? 'pots' : 'beds'][cropAt.index];
        const id = row.crop ?? nextCrop(record, cropAt.pot);
        const changed = row.crop ? harvestCrop(record, cropAt.index, cropAt.pot) : plantCrop(record, cropAt.index, cropAt.pot);
        if (changed !== record) {
          if (changed.moreSeeds && !record.moreSeeds) requests.push(say('more-seeds', HOME_WORDS.moreSeeds));
          record = changed; choices.push(choice('crop', record));
          events.push(cue(row.crop ? HOME_CUES.harvest : HOME_CUES.plant));
          note = words(row.crop ? 'cropGathered' : 'cropPlanted', {crop: HOME_CROPS[id].name});
          requests.push(say('crop', note));
        }
      } else if (buildingAt?.stage === 4 && ['coop', 'tank', 'shed'].includes(buildingAt.kind) &&
          (['coop', 'tank'].includes(buildingAt.kind) || distance(fighter.position, buildingDoor(buildingAt)) <= BOARD_REACH)) {
        catchUp();
        if (buildingAt.kind === 'coop') {
          if (eggBoxes().some(({box}) => box.eggs > 0)) showEggs();
          else note = 'The coop nests are empty.';
        } else if (buildingAt.kind === 'tank') {
          note = tankWords(record, record.builds.find(row => matchesBuild(row, buildingAt)));
          choices.push(choice('tank-read', record));
        } else if (buildingAt.kind === 'shed') {
          if (record.apprentice?.outcome.returned) {
            record = unloadApprentice(record);
            events.push(cue(HOME_CUES.loadOff));
          } else record = packTin(record);
          note = shedWords(record) + ' ' + tinWords(record, !state.eatingKeysShown);
          if (record.tin.some(Boolean)) next.eatingKeysShown = true;
          events.push(cue(HOME_CUES.shedDoor)); choices.push(choice('shed-read', record));
        }
        requests.push(say('building', note));
      } else if (facedBox && facedBox.box.eggs > 0) {
        catchUp();
        showEggs();
      } else if (hen && near) Object.assign(next, {naming: true, namingHen: hen.index, namingKey: 'hen-' + hen.index, namingChain: false});
    }
    // ---- Building -----------------------------------------------------------------------------------------------
    // The launcher is lowered on his ground; the fire key takes it back, and B puts the hammer back in his hands.
    // On or near his ground (as far out as its sentences show) the launcher is lowered and the car-aim words hidden.
    next.onGround = !!fighter && outsideBy(fighter.position.x, fighter.position.z, record) < PROMPT_NEAR;
    if (keys.belt) {
      next.building = near && keys.hammer && !next.naming;
      if (next.building) next.board = null;
    } else {
      if (!next.onGround) next.armed = false;
      else if (pressed('fire')) Object.assign(next, {armed: true, building: false});
      if (near && (pressed('build') || pressed('turn') || pressed('piece')) && !next.naming)
        Object.assign(next, {building: true, armed: false, board: null});
      const touched = held.build || pressed('turn') || pressed('piece') || pressed('view');
      next.idle = touched ? 0 : (state.idle ?? 0) + dt;
      if (!near || next.idle >= BUILD_IDLE_SECONDS) next.building = false;
    }

    if (!near || next.naming) {
      if (state.above) events.push(cue(HOME_CUES.viewDown));
      Object.assign(next, {above: false, hammer: null, outline: null, building: next.naming && near ? next.building : false});
      next.prompt = next.naming ? '' : atNews ? newsPrompt : atBoard ? HOME_WORDS.renameHint :
        atCrate ? HOME_WORDS.crateWaiting : drillPrompt || loadPrompt;
    } else {
      if (pressed('piece')) next.kind = nextKind(state.kind, record, world);
      if (next.carriedBed) next.kind = 'bed';
      else if (pressed('build') && cropAt && !cropAt.pot && !next.above) next.kind = 'bed';
      if (pressed('turn')) next.turns = (state.turns + 1) % 4;
      if (pressed('view')) {
        next.above = !state.above;
        events.push(cue(next.above ? HOME_CUES.viewUp : HOME_CUES.viewDown));
        next.hammer = null;
        if (next.above) {
          const ahead = {x: fighter.position.x + Math.sin(fighter.yaw) * HOME_REACH, z: fighter.position.z + Math.cos(fighter.yaw) * HOME_REACH};
          const {a, b} = toGrid(ahead.x, ahead.z);
          next.cursor = {a: Math.max(workingBounds(record).i0, Math.min(workingBounds(record).i1, a)), b: Math.max(workingBounds(record).j0, Math.min(workingBounds(record).j1, b))};
        }
      }
      // A piece he no longer carries cannot be in his hands.
      if (next.kind === 'gate' && !gatesLeft(record)) next.kind = 'panel';
      if (next.kind === 'box' && cratesLeft(record) <= 0) next.kind = 'panel';
      const kind = next.kind;
      const atWell = !next.above && record.well && distance(fighter.position, wellInLand(record.well)) <= 2.5;
      if (levelAt && !next.above && (!pressed('build') || sameBraceTarget(levelAt, record.bracing?.target))) {
        record = stepBracing({state, next, record, fighter, walkingGrid, row: levelAt, keys, dt, events});
        choices.push(choice('bracing', record));
      } else if (atWell && record.well.depth >= record.well.water && !record.well.pump) {
        const changed = stepWell({state, next, record, fighter, walkingGrid, keys, pressed, dt, events, seed: context.seed, catchUp,
          getRecord: () => record});
        if (changed !== record) { record = changed; choices.push(choice('well', record)); }
      } else if (kind === 'grow') {
        const side = growSideAt(record, fighter.position);
        const sites = siteClearings(world);
        const offerKey = JSON.stringify([side, record.bounds, record.deeds, record.vane.land, record.scrap, record.pieces, record.builds, sites]);
        if (offerKey !== state.growOfferKey) { next.growOfferKey = offerKey; next.growRefusal = record.growth.job ? null : growRefusal(record, side, sites); }
        const reason = next.growRefusal;
        next.outline = null; next.hammer = null;
        next.prompt = record.growth.job ? growthWords(record) : reason ?? `Grow the ground this way. Press ${HOME_BUILD_KEYS.build} to buy six panels for six scrap and mark the strip.`;
        if (pressed('build') && !record.growth.job && !reason) {
          record = startGrowth(record, side, context.seed, sites);
          events.push(cue(GROW_CUES.stake)); next.kind = 'panel'; next.building = false;
        }
      } else if (kind === 'lamp' || kind === 'latch') {
        record = stepHomeDefense({state, next, record, fighter, walkingGrid, keys, dt, events});
      } else if (kind === 'bed') {
        const changed = stepBed({state, next, record, fighter, walkingGrid, keys, pressed, dt, events, catchUp, getRecord: () => record});
        if (changed !== record) { record = changed; choices.push(choice('bed', record)); }
      } else if (kind === 'well' || (atWell && !pressed('piece') && !HOME_BUILDS[kind])) {
        const changed = stepWell({state, next, record, fighter, walkingGrid, keys, pressed, dt, events, seed: context.seed, catchUp,
          getRecord: () => record});
        if (changed !== record) { record = changed; choices.push(choice('well', record)); }
      } else if (HOME_BUILDS[kind] || (buildingAt && !next.above && !pressed('piece'))) {
        stepBuilding({state, next, record, fighter, walkingGrid, keys, pressed, dt, events, choices, catchUp,
          getRecord: () => record, setRecord: value => { record = value; }, buildingAt, note});
      } else if (next.above) {
        // From above, W is north and D is east, as on the map. The outline is marked, not built. Nest boxes are set
        // down on the ground, so from above the outline is a panel's.
        const markKind = kind === 'box' ? 'panel' : kind;
        const step = HOME_CURSOR_SPEED / HOME_STEP * dt;
        const east = (keys.turnRight || keys.right ? 1 : 0) - (keys.turnLeft || keys.left ? 1 : 0);
        const south = (keys.back ? 1 : 0) - (keys.forward ? 1 : 0);
        const cursor = {a: Math.max(workingBounds(record).i0, Math.min(workingBounds(record).i1, next.cursor.a + east * step)),
          b: Math.max(workingBounds(record).j0, Math.min(workingBounds(record).j1, next.cursor.b + south * step))};
        next.cursor = cursor;
        const piece = slotAt(markKind, cursor.a, cursor.b, next.turns % 2 ? 'z' : 'x');
        const outline = outlineFor(record, piece);
        const marked = !!markAt(record, piece);
        // A mark may go wherever the piece could be built once he has it in hand; it can always be cleared.
        const reason = outline.mode === 'lift' ? 'aboveBuilt' : MARK_ANYWAY.includes(outline.reason) ? null : outline.reason;
        let shake = false;
        if (pressed('build')) {
          if (reason && !marked) { events.push(cue(HOME_CUES.refused)); shake = true; }
          else {
            record = toggleMark(record, piece);
            choices.push(choice('mark', record));
            events.push(cue(marked ? HOME_CUES.unmark : HOME_CUES.mark));
          }
        }
        const nowMarked = !!markAt(record, piece);
        next.outline = {...outline, mode: reason && !nowMarked ? 'refused' : 'build', reason, marked: nowMarked, progress: 0, shake};
        next.prompt = nowMarked ? HOME_WORDS.aboveClear : reason ? HOME_WORDS[reason] : HOME_WORDS.aboveHelp;
      } else {
        // On the ground. A piece or nest box he faces within reach is offered to be picked up, whether or not he is
        // building. Otherwise, once he has pressed B, the outline stands in front of him, or on a mark of his there.
        let outline = null, piece = null;
        if (faced?.kind === 'piece') {
          piece = faced.piece;
          outline = {mode: 'lift', piece, target: faced.piece, marked: false};
        } else if (facedBox) {
          piece = {kind: 'box', i: facedBox.box.i, j: facedBox.box.j};
          outline = {mode: 'lift', piece, target: piece, boxIndex: facedBox.index, marked: false};
        } else if ((next.building || keys.belt) && kind === 'box') {
          piece = boxSlotInFront(fighter.position, fighter.yaw);
          const reason = boxRefusal(record, piece);
          outline = reason ? {mode: 'refused', reason, piece, marked: false} : {mode: 'build', piece, marked: false};
        } else if (next.building || keys.belt) {
          piece = slotInFront(kind, fighter.position, fighter.yaw, next.turns);
          const ahead = {x: fighter.position.x + Math.sin(fighter.yaw) * HOME_REACH, z: fighter.position.z + Math.cos(fighter.yaw) * HOME_REACH};
          const mark = record.marks.filter(row => row.kind === kind).map(row => ({row, at: pieceInLand(row)}))
            .map(({row, at}) => ({row, distance: Math.hypot(at.x - ahead.x, at.z - ahead.z)}))
            .filter(({distance: far}) => far <= HOME_REACH).sort((a, b) => a.distance - b.distance)[0];
          if (mark) piece = mark.row;
          outline = outlineFor(record, piece);
        }
        if (outline && outline.mode !== 'refused') {
          const reason = buildReach(fighter, outline.target ?? piece, walkingGrid);
          if (reason) outline = {...outline, mode: 'refused', reason};
        }
        if (keys.belt) {
          next.canHammerBuild = outline?.mode === 'build';
          if (!next.building && outline?.mode !== 'lift') { outline = null; piece = null; }
        }
        const slotKey = JSON.stringify(piece);
        let hammer = outline?.mode === 'build' && state.hammer?.slotKey === slotKey && keys.build ? state.hammer : null;
        let shake = false;
        if (outline?.mode === 'lift' && pressed('build')) {
          if (outline.target.kind === 'box') {
            catchUp();
            const gathered = record.boxes[outline.boxIndex].eggs;
            record = liftBox(record, outline.boxIndex);
            next.kind = 'box';
            if (gathered) {
              events.push(cue(HOME_CUES.gather));
              requests.push(say('gathered', gathered === 1 ? words('gatheredOne', {store: record.eggs}) : words('gathered', {count: gathered, store: record.eggs})));
            }
          } else if (outline.target.down) {
            record = standPanel(record, outline.target);
            events.push(cue(HOME_CUES.fenceUp));
          } else {
            record = lift(record, outline.target);
            if (outline.target.kind === 'gate') next.kind = 'gate';
          }
          choices.push(choice('lift', record));
          if (!outline.target.down) events.push(cue(HOME_CUES.lift));
          hammer = null;
          next.building = true;
        } else if (outline?.mode === 'refused' && pressed('build')) {
          events.push(cue(HOME_CUES.refused));
          shake = true;
        } else if (outline?.mode === 'build' && keys.build) {
          const seconds = (hammer?.seconds ?? 0) + dt;
          const strikes = Math.floor(seconds / HAMMER_STRIKE_SECONDS);
          if (!hammer || strikes > hammer.strikes) events.push(cue(HOME_CUES.hammer));
          hammer = {slotKey, seconds, strikes};
          const needs = kind === 'box' ? HOME_BOX.hammer : HOME_PIECES[kind].hammer;
          if (seconds >= needs) {
            if (kind === 'box') {
              catchUp();
              record = buildBox(record, piece);
              events.push(cue(HOME_CUES.boxUp));
              if (cratesLeft(record) <= 0) next.kind = 'panel';
            } else {
              record = build(record, piece);
              events.push(cue(HOME_PIECES[kind].upCue));
            }
            choices.push(choice('build', record));
            hammer = null;
            if (kind === 'gate') {
              next.kind = 'panel';
              if (record.name === defaultHomeName(view.playerName)) Object.assign(next, {naming: true, namingHen: null, namingKey: 'ground'});
            }
          }
        }
        next.hammer = hammer;
        const needs = kind === 'box' ? HOME_BOX.hammer : HOME_PIECES[kind].hammer;
        const progress = hammer ? Math.min(1, hammer.seconds / needs) : 0;
        // The lift outline is drawn only while he builds; the sentence offers it at any time.
        next.outline = outline && (next.building || outline.mode !== 'lift') ? {...outline, progress, shake} : null;
        const nameOf = target => target.kind === 'box' ? HOME_BOX.name : HOME_PIECES[target.kind].name;
        const carried = kind === 'panel' ? ' ' + words(panelsLeft(record) === 1 ? 'panelLeft' : 'panelsLeft', {count: panelsLeft(record)}) :
          kind === 'box' ? ' ' + words(cratesLeft(record) === 1 ? 'crateLeft' : 'cratesLeft', {count: cratesLeft(record)}) : ' ' + HOME_WORDS.viewHint;
        next.prompt = note ? note :
          atNews ? newsPrompt : atBoard ? HOME_WORDS.renameHint : atCrate ? HOME_WORDS.crateWaiting :
          outline?.reason === 'buildReach' ? HOME_WORDS.buildReach : facedBox ? (facedBox.box.eggs > 1 ? words('gather', {count: record.boxes[facedBox.index]?.eggs ?? 0}) :
            facedBox.box.eggs === 1 ? HOME_WORDS.gatherOne : HOME_WORDS.emptyBox) :
          outline?.mode === 'lift' ? outline.target.down ? HOME_WORDS.fenceUp : words('lift', {piece: nameOf(outline.target)}) :
          outline?.mode === 'refused' ? HOME_WORDS[outline.reason] :
          hammer ? HOME_WORDS.hammering :
          outline ? (kind === 'box' ? HOME_WORDS.holdBox : words(outline.marked ? 'holdMark' : 'hold', {piece: nameOf(piece)})) + carried :
          hen ? words('henSeen', {hen: record.hens[hen.index].name}) :
          record.hens.length && !record.boxes.length ? HOME_WORDS.firstBox : HOME_WORDS.startBuild;
      }
    }
    if (cropAt && !next.naming && !next.above && !keys.build && !next.carriedBed) next.prompt = note || cropPrompt(record, cropAt) +
      (cropAt.pot ? '' : ' ' + HOME_WORDS.bedLift);
    // The news board keeps its full six-metre reach even when he stands beside a building.
    if (atNews && !next.naming && !next.above) next.prompt = newsPrompt;
    if (atOrders && !next.naming && !next.above) next.prompt = note ||
      (record.orders.some((_, slot) => canFillHomeOrder(record, slot)) ?
        `Press ${controlKey('play', 'interact')} to hand over the first request your store can fill.` : `Bring the things these people need, then press ${controlKey('play', 'interact')} to hand them over.`);
    if (canUsePower && next.powers.superSpinach > 0 && !next.building)
      next.prompt = next.fenceBundle ? HOME_WORDS.fenceCarry : HOME_WORDS.spinachUse;
    for (const event of view.jobEvents ?? []) {
      if (event.scene === HOME_CREW_TALK.id && ['openTalkClosed', 'openTalkSkipped'].includes(event.type)) {
        next.crewTalk = false;
        next.crewLesson = null;
      }
    }
    if (home.crew?.job && !record.crew.job && !next.opened.finished) {
      next.opened = {...next.opened, finished: home.crew.job.kind.startsWith('mule-') ? {kind: home.crew.job.kind} : home.crew.job.kind === 'growth' ? {kind: 'growth'} : home.crew.job.kind === 'bracing' ?
        [...record.pieces, ...record.builds].find(row => sameBraceTarget(row, home.bracing.target)) : record.builds.find(row => matchesBuild(row, home.crew.job))};
      if (home.crew.job.kind !== 'bracing') events.push(cue(HOME_CUES.crewDone));
    }
    const taught = record.builds.find(row => row.stage === 4 &&
      home.builds?.some(old => matchesBuild(old, row) && old.stage < 4) &&
      !home.builds.some(old => old.kind === row.kind && old.stage === 4));
    if (taught && fighter) {
      next.crewTalk = true;
      // Leave space for both people and their tools while staying within the talk's reach.
      const at = buildInLand(taught), dx = at.x - fighter.position.x, dz = at.z - fighter.position.z;
      const far = Math.hypot(dx, dz) || 1;
      const position = {x: fighter.position.x + dx / far * 2.8, z: fighter.position.z + dz / far * 2.8};
      next.crewLesson = {row: taught, position, yaw: Math.atan2(-dx, -dz)};
      requests.push({type: 'talk', id: HOME_CREW_TALK.id, scene: HOME_CREW_TALK, person: 'wren', speaker: 'wren',
        asked: [], threadPriority: true, anchorPosition: true,
        position: {...position, y: scablandsSurfaceHeightAt(position.x, position.z)}});
    }
    const crewKey = JSON.stringify(record.crew.job);
    next.crewWalk = crewKey === state.crewKey ? state.crewWalk + dt : next.opened.away > 0 && record.crew.done > 0 ? 1000 : 0;
    next.crewKey = crewKey;
    const crewPathKey = JSON.stringify([record.crew.job, record.builds, record.pieces, record.boxes]);
    next.crewPath = state.crewPath?.key === crewPathKey ? state.crewPath : {key: crewPathKey, path: crewPath(record)};
    next.crewPeople = crewPlaces(record, next.crewWalk, next.crewLesson, next.crewPath.path);
    if (apprenticeAway(record)) next.crewPeople = next.crewPeople.filter(row => row.id !== 'wren');
    // RADIO-HOME-KEEPERS: Rook and Wren stand at the second tower for a raid.
    for (const id of ['rook', 'wren']) if (next.keepers?.[id]) next.crewPeople = next.crewPeople.map(person => person.id !== id ? person :
      {...person, x: next.keepers[id].at.x + (id === 'rook' ? -.5 : .5), z: next.keepers[id].at.z, working: false});
    if (canUsePower && next.powers.stinkGarlic > 0) next.crewPeople = next.crewPeople.map(person => {
      const from = state.crewPeople.find(old => old.id === person.id) ?? person;
      const at = outsideGarlic(from, person, fighter.position, powerStrength(next.powers.stinkGarlic), 3, dt);
      return at === person ? person : {...person, ...at, working: false,
        yaw: Math.atan2(at.x - fighter.position.x, at.z - fighter.position.z)};
    });
    const wren = next.crewPeople.find(person => person.id === 'wren' && person.working);
    const oldWren = state.crewPeople.find(person => person.id === 'wren' && person.working);
    if (wren && !next.crewTalk && (!oldWren || Math.floor(wren.workSeconds / HOME_CREW_STROKE_SECONDS) >
        Math.floor(oldWren.workSeconds / HOME_CREW_STROKE_SECONDS))) events.push(cue(HOME_CUES.crewHammer));
    next.gateOpen ||= !!gateMiddle && next.crewPeople.some(person => distance(person, gateMiddle) < GATE_OPENS);
    const oldSwing = state.gateSwing ?? Number(!!state.gateOpen);
    next.gateSwing = next.gateOpen ? Math.min(1,oldSwing+dt) : Math.max(0,oldSwing-dt);
    // He holds a hammer while he builds, a wrench for the gate's hinges; the strike is how far through a blow he is.
    const building = near && next.building && !next.above && !next.naming;
    next.tool = building ? (keys.belt || next.kind !== 'gate' ? 'hammer' : 'wrench') : null;
    // Where he stands and faces, for his mark in the view from above.
    next.standing = fighter ? {...fighter.position, yaw: fighter.yaw} : null;
    next.strike = building && next.hammer ? (next.hammer.seconds % HAMMER_STRIKE_SECONDS) / HAMMER_STRIKE_SECONDS : null;
    if (next.tower) {
      Object.assign(next, {tool: null, strike: null, building: false, armed: true, above: false, outline: null,
        prompt: next.tower.progress === 1 ? HOME_WORDS.towerDown : HOME_WORDS.towerClimbing});
    } else if (ladder && !next.naming && !next.building) next.prompt = HOME_WORDS.towerUp;

    if (context.events?.some(event => event.type === 'wallTownRansomCarHome'))
      next.opened = {...next.opened, news: shortBoardLines([RANSOM_CAR_NEWS, ...(next.opened?.news ?? [])])};
    // Read the board only beside it, down on foot. Refresh its news after gathering, laying or building this tick.
    const canReadBoard = fighter && news && !next.above && (atOrders || distance(fighter.position, news) <= BOARD_NEAR);
    if (canReadBoard && !next.boardShown && !next.building && !next.naming) {
      next.boardShown = true;
      next.board = {lines: [], until: now + BOARD_SECONDS, orders: atOrders};
      events.push(cue(HOME_CUES.boardRead));
    }
    if (canReadBoard && atOrders && !next.naming && !next.above)
      next.board = {lines: homeOrderLines(record, world), until: now + BOARD_SECONDS, orders: true};
    if (next.board) next.board = canReadBoard && now <= next.board.until
      ? {...next.board, orders: atOrders, lines: atOrders ? homeOrderLines(record, world) : shortBoardLines([...(view.missionBoard ? [BOARD_POINTER, ...(record.collection?.ending ? collectionNews(record) : []), ...(view.ironLine && record.mule.met ? muleNews(record) : []), ...(record.filter.plan ? filterBoardLines(record) : []), ...deedNews(record), ...(record.vane.land ? vaneBoardLines(record, world) : [])] : [...collectionNews(record), ...(view.ironLine ? muleNews(record) : []), ...deedNews(record), ...filterBoardLines(record), ...vaneBoardLines(record, world)]), ...boardLines(next.opened, record, true), ...folkLines, ...nightLines(world, view)])} : null;

    if (next.raidOut) {
      const stepped = stepHomeRaidOut(record, next.raidOut, {...view, homePowers: next.powers, leaving: !!context.leave}, dt,
        {tap: pressed('interact') && !powerUsed && !view.homeTalking && !next.above, loadTap});
      record = stepped.home; next.raidOut = stepped.raid; events.push(...stepped.events);
      next.prompt = stepped.raid.prompt;
      next.loadKg += stepped.raid.crates.filter(row => row.loaded).length * RAIDOUT.crateKg;
      const party = new Set(stepped.raid.friends.map(row => row.id));
      next.crewPeople = next.crewPeople.filter(row => !party.has(row.id));
      if (stepped.news) {
        // RADIO-HOLDOUT-HOME: a raid-out the Rats saw raises their word one step, with the radio's switch on.
        if (ratsWord && stepped.raid.loud) choices.push({id: 'home-ground/raidout-feud/' + stepped.raid.id,
          effects: [{type: 'feud', of: 'road-rats', by: 1}]});
        next.opened = {...next.opened, raid: stepped.news, news: shortBoardLines([stepped.news, ...(next.opened.news ?? [])])}; requests.push(say('raidout-return', stepped.news));
        next.raidReturn = {id: stepped.raid.id, lost: stepped.raid.outcome === 'lost', at: stepped.raid.from};
        next.raidOut = null; requests.push({type: 'marker', place: null});
      }
    }

    if (next.timberRun) {
      const stepped = stepTimberRun(record, next.timberRun, {...view, homePowers: next.powers, leaving: !!context.leave,
        timberHarm: view.peopleHarm ? world.open.peopleHarm : null, timberNight: world.ledger.night}, dt,
        {tap: pressed('interact') && !powerUsed && !view.homeTalking && !next.above, loadTap});
      record = stepped.home; next.timberRun = stepped.run; events.push(...stepped.events);
      next.prompt = stepped.run.prompt;
      next.loadKg = homeLoadKg(record) + timberLoadKg(stepped.run);
      for (const [n, line] of (stepped.lines ?? []).entries()) requests.push(say('timber/' + now + '/' + n, line));
      const party = new Set(stepped.run.friends.map(row => row.id));
      next.crewPeople = next.crewPeople.filter(row => !party.has(row.id));
      if (stepped.run.outcome) {
        next.prompt = stepped.lines?.at(-1) ?? '';
        if (stepped.returnHome) next.raidReturn = {id: stepped.run.id, lost: true, at: timberHome(record)};
        next.timberRun = null; requests.push({type: 'marker', place: null});
      } else {
        const run = stepped.run, shed = record.builds.find(row => row.kind === 'shed' && row.stage === 4);
        const target = run.stage === 'packing' ? shed ? buildingDoor(shed) : timberHome(record)
          : run.atSawpit ? run.cargo.some(row => row.kind === 'food') ? TIMBER.agnes : TIMBER.exit
            : run.event.resolved ? run.stretch ? timberHome(record) : TIMBER.edge : timberEventPoint(run);
        requests.push({type: 'marker', place: {...target, y: scablandsSurfaceHeightAt(target.x, target.z), radius: 6}});
      }
    }

    const built = record.pieces.length > home.pieces.length || record.beds.length > (home.beds?.length ?? 0) ||
      record.builds.some(row => row.stage > (home.builds?.find(old => matchesBuild(old, row))?.stage ?? 0)) ||
      record.well?.pump && !home.well?.pump;
    if (built) next.builtAt = now;
    const refusedReason = next.refusal ?? next.outline?.reason;
    const refusedSlot = refusedReason ? JSON.stringify(next.outline?.piece ?? {kind: next.kind}) : null;
    const mayRefuse = held.build && now - (next.builtAt ?? -Infinity) >= 1 &&
      (pressed('build') || refusedSlot && state.refusedSlot === refusedSlot);
    next.refusedSlot = mayRefuse ? refusedSlot : null;
    if (refusedReason && !mayRefuse) {
      if (next.prompt.startsWith(HOME_WORDS[refusedReason])) next.prompt = ['buildExists', 'wellExists'].includes(refusedReason)
        ? words('buildFind', {piece: refusedReason === 'wellExists' ? 'well' : next.kind}) : HOME_WORDS.buildClear;
      if (next.outline) next.outline = {...next.outline, shake: false};
    }
    if (!mayRefuse) for (let n = events.length - 1; n >= 0; n--)
      if (events[n].type === 'homeCue' && events[n].cue === HOME_CUES.refused) events.splice(n, 1);

    record = watchVaneTank(record);
    const beforeFilter = record;
    record = advanceFilter(filterInvitation(record, world.ledger.marks), orderMoment);
    if (record.filter.clean !== beforeFilter.filter.clean) {
      events.push(cue(FILTER_CUES.clean)); requests.push(say('filter-clean', FILTER_WORDS.clean));
    }
    if (record.filter.pipe === 6 && beforeFilter.filter.pipe < 6) {
      events.push(cue(FILTER_CUES.pipe)); requests.push(say('filter-penny', FILTER_WORDS.penny));
    }
    if (view.ironLine && record.mule.opened === null && record.filter.clean !== null) record = openMuleSitting(record, world.ledger.night);
    if (view.ironLine && record.mule.points && !home.mule?.points) events.push(cue(MULE_CUES.points));
    next.filterWater = record.filter.skin === null ? null : record.filter.skin;
    next.vaneBottleAt = record.vane.bottle === 'carried' && where ? {...where} : null;
    if (vanePrompt && !next.above && !view.homeTalking) next.prompt = vanePrompt;
    if (filterStep.prompt && !next.above && !view.homeTalking && !next.building) next.prompt = filterStep.prompt;
    record = finishDeeds(record);
    if (record.deeds?.letter != null && record.deeds.letter !== home.deeds?.letter) {
      events.push(cue(DEED_CUES.letter)); requests.push(say('deeds-letter', DEED_WORDS.letter));
    }
    if (deedStep.prompt && !next.above && !view.homeTalking && !next.building) next.prompt = deedStep.prompt;
    if (muleStep.prompt && !next.above && !view.homeTalking && !next.building) next.prompt = muleStep.prompt;
    const newMarks = [...collectionMarks(record), ...(view.ironLine ? muleMarks(record) : []), ...deedMarks(record), ...vaneMarks(record), ...filterMarks(record)].filter(id => !world.ledger.marks.includes(id));
    if (newMarks.length) choices.push({id: 'home-ground/vane/' + newMarks.join('/'), effects: newMarks.map(id => ({type: 'mark', id}))});

    if (fighter && record.growth?.job) {
      const marked = markGrowth(record, fighter.position);
      if (marked !== record) events.push(cue(GROW_CUES.stake));
      record = marked;
      const line = outerLine(record), nearStake = line.some(p => distance(groundPoint(p.i, p.j), fighter.position) <= 2.5);
      if (nearStake && pressed('interact') && !view.homeTalking) record = handGrowthToCrew(record, orderMoment);
      if (!next.building && !next.above && !view.homeTalking && outsideBy(fighter.position.x, fighter.position.z, record) < 9)
        next.prompt = growthWords(record);
    }
    const grown = finishGrowth(record);
    if (grown !== record) {
      if (!record.growth.done) requests.push(say('grow-auntie', GROW_WORDS.first));
      record = grown; events.push(cue(GROW_CUES.done)); requests.push(say('grow-done', GROW_WORDS.done));
    }
    if (collectionStep.prompt && !next.above && !view.homeTalking && !next.building) next.prompt = collectionStep.prompt;
    if (next.building && next.prompt && (HOME_BUILDS[next.kind] || next.prompt === HOME_WORDS.buildClear)) {
      const name = HOME_BUILDS[next.kind]?.name ?? HOME_PIECES[next.kind]?.name ?? ({box: 'nest box', well: 'well', bed: 'garden bed', pond: 'pond'})[next.kind] ?? next.kind;
      next.prompt = name[0].toUpperCase() + name.slice(1) + ': ' + next.prompt;
    }
    if (next.above && (next.prompt === HOME_WORDS.aboveHelp || next.prompt === HOME_WORDS.aboveClear)) {
      next.abovePrompt = {kind: next.prompt === HOME_WORDS.aboveClear ? 'clear' : 'mark',
        tool: keys.hammer ? 'hammer' : keys.belt ? 'belt' : 'keyboard'};
    }
    if (keys.belt && fighter && next.prompt) {
      if (next.prompt === HOME_WORDS.startBuild)
        next.prompt = `Press ${HOME_BUILD_KEYS.view} to look down on your ground.`;
      else if (keys.hammer)
        next.prompt = next.prompt.replaceAll(`Press ${HOME_BUILD_KEYS.build} to`, 'Press fire to').replaceAll(`press ${HOME_BUILD_KEYS.build} to`, 'press fire to')
          .replaceAll(`Hold ${HOME_BUILD_KEYS.build} to`, 'Hold fire to').replaceAll(`hold ${HOME_BUILD_KEYS.build} to`, 'hold fire to')
          .replaceAll(`holding ${HOME_BUILD_KEYS.build} to`, 'holding fire to');
    }
    // The fence, the gate and the nest boxes are solid; the gate's leaves only while it is shut.
    const solidsKey = JSON.stringify([record.bounds, record.growth, record.pieces, record.boxes.map(box => [box.i, box.j]),
      record.builds.map(row => [row.kind, row.i, row.j, row.turn, row.stage, row.level ?? 1]), record.well?.pump, openHomeDitches(record),
      record.pond && [record.pond.i, record.pond.j, record.pond.scoops], next.gateOpen, vaneStanding(record)]);
    if (solidsKey !== state.solidsKey) {
      next.solidsKey = solidsKey;
      requests.push({type: 'solids', id: 'home-ground', solids: [...homeSolids(record, {gateOpen: next.gateOpen, heightAt: scablandsSurfaceHeightAt}), ...vaneSolids(record, scablandsSurfaceHeightAt)]});
    }
    const usableSack = !next.above && !next.naming && !view.homeTalking &&
      nearestSneakSack([...(next.raid?.sacks ?? []), ...(next.sneakSacks ?? [])], fighter, walkingGrid);
    if (usableSack) next.prompt = SACK_PROMPT();
    // RAID-START-PROMPT: while a raid is live (begun, no outcome yet) its call wins the screen. The prompt line keeps only
    // the raid's own prompts (the tower, a sack to carry back, the power that throws bikes) and the answer to what the
    // player is doing himself at that moment (building, the view from above, naming); every other prompt steps aside and
    // is worked out again, as before, on the first step after the raid.
    if (next.raid && !next.raid.outcome && next.prompt && !raidPromptKept(next.prompt, next, keys)) next.prompt = '';
    next.sneakDoors = homeSneakDoors(record, next.raid, fighter?.position, keys.forward && !fighter?.knockedDown && !next.above);
    const {text: prompt, controlText: controlPrompt} = captionControlText(next.prompt);
    next.prompt = prompt;
    next.controlPrompt = controlPrompt ?? null;
    if (next.board) {
      const lines = next.board.lines.map(captionControlText);
      next.board = {...next.board, lines: lines.map(line => line.text), controlLines: lines.map(line => line.controlText ?? line.text)};
    }
    // Keep all play seconds, even if this is the last tick before leaving. No wall time enters this counter.
    choices.push(choice('play-clock', record));
    return {state: next, events, requests, choices, waitSeconds: muleStep.waitSeconds,
      ...(next.raidOut || next.timberRun ? {hold: {holder: 'home-ground/raidout', systems: ['checkpoints', 'signs']}} : {release: 'home-ground/raidout'})};
  },
};

// G changes what is in his hands: a panel, the gate while he carries it, an old crate while he has one.
function nearbyCrop(record, position, yaw) {
  return ['beds', 'pots'].flatMap(key => record[key].map((row, index) => {
    const pot = key === 'pots', at = cropInLand(record, row, pot);
    if (!at) return null;
    const far = distance(position, at), angle = Math.atan2(at.x - position.x, at.z - position.z) - yaw;
    return far <= (pot ? 1.6 : 3) && (far < .6 || Math.cos(angle) > .3) ? {index, pot, far} : null;
  })).filter(Boolean).sort((a, b) => a.far - b.far)[0] ?? null;
}
function cropPrompt(record, target) {
  const row = record[target.pot ? 'pots' : 'beds'][target.index];
  if (!row.crop) {
    const id = nextCrop(record, target.pot);
    return id ? words('plantCrop', {crop: HOME_CROPS[id].name}) : HOME_WORDS.noSeeds;
  }
  const crop = HOME_CROPS[row.crop];
  return words(row.grown >= crop.seconds ? 'harvestCrop' : cropWaterSeconds(record, row, target.pot, 1) > 0 ? 'cropGrowing' : 'cropDry',
    {crop: crop.name, time: awayWords(crop.seconds - row.grown)});
}
function stepBed({state, next, record, fighter, walkingGrid, keys, pressed, dt, events, catchUp, getRecord}) {
  if (next.above) {
    const step = HOME_CURSOR_SPEED / HOME_STEP * dt;
    next.cursor = {a: Math.max(homeBounds(record).i0, Math.min(homeBounds(record).i1 - 1, next.cursor.a + ((keys.right || keys.turnRight ? 1 : 0) - (keys.left || keys.turnLeft ? 1 : 0)) * step)),
      b: Math.max(homeBounds(record).j0, Math.min(homeBounds(record).j1 - 1, next.cursor.b + ((keys.back ? 1 : 0) - (keys.forward ? 1 : 0)) * step))};
  }
  const slot = next.above ? {kind: 'bed', i: Math.floor(next.cursor.a), j: Math.floor(next.cursor.b), turn: next.turns} :
    buildSlot('bed', fighter.position, fighter.yaw, next.turns);
  const nearby = !next.above && nearbyCrop(record, fighter.position, fighter.yaw);
  if (next.carriedBed || nearby && !nearby.pot) {
    const held = next.carriedBed;
    const row = held ? record.beds.find(row => row.i === held.i && row.j === held.j) : record.beds[nearby.index];
    const bedPiece = held ? slot : {...row, kind: 'bed'};
    const reason = (held ? bedRefusal({...record, beds: record.beds.filter(item => item !== row)}, slot) : null) ??
      (!next.above ? buildReach(fighter, bedPiece, walkingGrid) : null);
    // A lift outline names its target, as every other lift does (the drawing reads it).
    next.outline = {piece: bedPiece, mode: reason ? 'refused' : held ? 'build' : 'lift', reason, ...(held ? {} : {target: bedPiece})};
    next.hammer = null;
    next.refusal = reason;
    next.prompt = reason ? HOME_WORDS[reason] : held ? HOME_WORDS.bedCarry : HOME_WORDS.bedLift;
    if (pressed('build') && !next.above) {
      if (reason) events.push(cue(HOME_CUES.refused));
      else if (!held) { next.carriedBed = {i: row.i, j: row.j}; events.push(cue(HOME_CUES.lift)); }
      else {
        catchUp(); record = moveHomeBed(getRecord(), held, slot); next.carriedBed = null; events.push(cue(HOME_CUES.boxUp));
      }
    }
    return record;
  }
  const reason = bedRefusal(record, slot) ?? (!next.above ? buildReach(fighter, slot, walkingGrid) : null), slotKey = JSON.stringify(slot);
  if (keys.belt) next.canHammerBuild = !next.above && !reason;
  let hammer = state.hammer?.slotKey === slotKey && keys.build ? state.hammer : null;
  if (reason && pressed('build')) events.push(cue(HOME_CUES.refused));
  if (!reason && keys.build && !next.above) {
    const seconds = (hammer?.seconds ?? 0) + dt, strikes = Math.floor(seconds / HAMMER_STRIKE_SECONDS);
    if (!hammer || strikes > hammer.strikes) events.push(cue(HOME_CUES.hammer));
    hammer = {slotKey, seconds, strikes};
    if (seconds >= HOME_BED.hammer) {
      catchUp(); record = buildBed(getRecord(), slot); hammer = null;
      events.push(cue(HOME_CUES.boxUp));
    }
  }
  next.hammer = hammer;
  next.outline = next.building ? {piece: slot, mode: reason ? 'refused' : 'build', reason,
    progress: hammer ? hammer.seconds / HOME_BED.hammer : 0, shake: !!reason && pressed('build')} : null;
  next.refusal = reason;
  next.prompt = reason ? HOME_WORDS[reason] : HOME_WORDS.bedHold;
  return record;
}
function nextKind(kind, record, world = null) {
  const order = ['panel', 'gate', 'box', 'coop', 'shed', 'tower', 'well', 'tank', 'bed', 'greenhouse', 'latch', 'lamp', 'hut', 'filter', 'grow'];
  const done = kind => record.builds.some(row => row.kind === kind && row.stage === 4) ||
    record.piles.some(pile => pile.building.kind === kind);
  const has = row => row === 'grow' && done('tank') || row === 'panel' || (row === 'gate' && gatesLeft(record) > 0) || (row === 'box' && cratesLeft(record) > 0) ||
    (['coop', 'shed'].includes(row) && record.hens.length > 0 && record.boxes.length > 0) ||
    row === 'tower' && done('coop') || row === 'well' && done('tower') || row === 'tank' && record.well?.pump ||
    (row === 'latch' || row === 'lamp') && done('greenhouse') ||
    row === 'filter' && record.filter.plan || row === 'bed' && done('tank') || row === 'greenhouse' && record.beds.length > 0 || row === 'hut' && (done('greenhouse') ||
      // Claude's answer on HOME-GROUND-FIX-B: someone ready to move in never waits for a greenhouse.
      !!(world && folkInvitation(world, record)));
  for (let n = 1; n <= order.length; n++) {
    const row = order[(order.indexOf(kind) + n) % order.length];
    if (has(row)) return row;
  }
  return 'panel';
}

function stepHomeDefense({state, next, record, fighter, walkingGrid, keys, dt, events}) {
  const latch = next.kind === 'latch';
  if (next.above || !next.building) {
    next.hammer = next.outline = null;
    next.prompt = next.above ? 'Go back down to fit the ' + (latch ? 'latch.' : 'lamp.') : HOME_WORDS.startBuild;
    return record;
  }
  const here = fighter.position, yaw = fighter.yaw;
  const ahead = {x: here.x + Math.sin(yaw) * 2, z: here.z + Math.cos(yaw) * 2};
  const {a, b} = toGrid(ahead.x, ahead.z), cell = {i: Math.floor(a), j: Math.floor(b)};
  const glass = latch ? record.builds.filter(row => row.kind === 'greenhouse' && row.stage === 4)
    .find(row => distance(here, buildingDoor(row)) <= 3) : null;
  const at = latch ? glass && buildingDoor(glass) : lampInLand(cell);
  const name = latch ? 'greenhouse latch' : 'lamp';
  const blocked = latch ? !glass || glass.latch : homeLampRefusal(record, cell);
  const reach = at && canUseFrom(here, {position: {...at, y: scablandsSurfaceHeightAt(at.x, at.z)},
    useSolidId: glass && homeWalkOwner(glass)}, 2 * HOME_STEP, walkingGrid);
  if (!at || blocked || !reach) {
    next.hammer = next.outline = null;
    next.prompt = glass?.latch ? 'This greenhouse has a latch.' : latch ? 'Stand at the greenhouse door to fit its latch.' :
      'Aim the lamp at a clear patch of ground.';
    return record;
  }
  const piece = {...(glass ?? cell), kind: next.kind, position: at, heading: glass ? buildInLand(glass).heading : 0};
  const slotKey = next.kind + '/' + piece.i + '/' + piece.j;
  const was = state.hammer?.slotKey === slotKey ? state.hammer.seconds : 0;
  const seconds = keys.build ? was + dt : 0;
  if (seconds >= HOME_SNEAK.buildSeconds - 1e-9) {
    next.hammer = next.outline = null;
    next.prompt = latch ? 'The greenhouse door has a latch.' : 'The lamp lights at dusk.';
    events.push(cue(latch ? HOME_CUES.latchBuilt : HOME_CUES.lampBuilt));
    return latch ? fitGreenhouseLatch(record, glass) : buildHomeLamp(record, cell);
  }
  if (seconds > 0 && Math.floor(seconds / HAMMER_STRIKE_SECONDS) > Math.floor(was / HAMMER_STRIKE_SECONDS))
    events.push(cue(HOME_CUES.hammer));
  next.hammer = seconds > 0 ? {slotKey, seconds} : null;
  next.canHammerBuild = true;
  next.outline = {mode: 'build', piece, progress: seconds / HOME_SNEAK.buildSeconds};
  next.prompt = `Hold ${HOME_BUILD_KEYS.build} to fit the ${name}.`;
  return record;
}

// The existing aim rules select a piece. Check the hand line to its near face so a
// long fence or a large building can still be worked from either end.
function buildReach(fighter, row, walkingGrid) {
  if (!walkingGrid) return null;
  const from = fighter.position;
  let lo, hi;
  if (row.axis) {
    lo = groundPoint(row.i, row.j);
    const span = HOME_PIECES[row.kind].cells;
    hi = groundPoint(row.i + (row.axis === 'x' ? span : 0), row.j + (row.axis === 'z' ? span : 0));
  } else if (row.kind === 'well' || row.kind === 'box') {
    lo = hi = boxInLand(row);
  } else {
    const b = buildBounds(row);
    lo = groundPoint(b.i0, b.j0); hi = groundPoint(b.i1, b.j1);
  }
  const x = Math.max(lo.x, Math.min(hi.x, from.x)), z = Math.max(lo.z, Math.min(hi.z, from.z));
  const position = {x, z, y: scablandsSurfaceHeightAt(x, z)};
  // The picker already enforces the individual tool's range, including fallen panels.
  return canUseFrom(from, {position, useSolidId: homeWalkOwner(row)}, HOME_REACH + 2 * HOME_STEP + .5, walkingGrid) ? null : 'buildReach';
}

function nearBuild(record, position, yaw) {
  const direction = {x: Math.sin(yaw), z: Math.cos(yaw)};
  return record.builds.map(row => {
    const b = buildBounds(row), lo = groundPoint(b.i0, b.j0), hi = groundPoint(b.i1, b.j1);
    if (row.stage === 4) return {row, far: Math.hypot(Math.max(lo.x - position.x, 0, position.x - hi.x),
      Math.max(lo.z - position.z, 0, position.z - hi.z)) <= 2 ? 0 : Infinity};
    let enter = 0, leave = 3.2;
    for (const axis of ['x', 'z']) {
      if (Math.abs(direction[axis]) < 1e-8) {
        if (position[axis] < lo[axis] || position[axis] > hi[axis]) return {row, far: Infinity};
      } else {
        const a = (lo[axis] - position[axis]) / direction[axis], c = (hi[axis] - position[axis]) / direction[axis];
        enter = Math.max(enter, Math.min(a, c)); leave = Math.min(leave, Math.max(a, c));
      }
    }
    return {row, far: enter <= leave ? enter : Infinity};
  }).filter(item => Number.isFinite(item.far)).sort((a, b) => a.far - b.far)[0]?.row ?? null;
}

// Their walk belongs to the outing, not the drawing. They enter by the gate and keep the machine lane clear.
function crewPath(record) {
  const job = record.crew.job;
  if (job?.kind?.startsWith('mule-')) return [HOME_LOAD_STACK, job.kind === 'mule-lookout' ? MULE_PLACES.dropped.position : MULE_HALT.position];
  const row = job?.kind === 'bracing' ? braceTarget(record) : job && record.builds.find(item => matchesBuild(item, job));
  if (!row) return [];
  const gate = gateOf(record), at = gate ? pieceInLand(gate) : groundCentre(record), centre = groundCentre(record);
  // Cross perpendicular to the fence, along the middle of its lane, even for an off-centre gate.
  const dx = gate?.axis === 'z' ? Math.sign(centre.x - at.x) : 0;
  const dz = gate?.axis === 'x' ? Math.sign(centre.z - at.z) : 0;
  const door = braceWorkPlace(row, record);
  // For a gate on the far two sides, stay outside the square until its own approach.
  const edge = homeBounds(record), corner = groundPoint(edge.i0, edge.j0), farCorner = groundPoint(edge.i1, edge.j1);
  const around = dz < 0 ? [{x: farCorner.x + 4, z: farCorner.z + 4}] :
    dx > 0 ? [{x: corner.x - 4, z: corner.z - 4}] : [];
  const path = [HOME_LOAD_STACK, ...around, {x: at.x - dx * 4, z: at.z - dz * 4},
    {x: at.x + dx * 4, z: at.z + dz * 4}, door];
  const from = path.at(-2), actor = {...from};
  const solids = homeSolids(record, {gateOpen: true, heightAt: scablandsSurfaceHeightAt});
  const grid = createJobSolidGrid();
  grid.setOpenSolids('home-ground', solids);
  installHomeWalking(grid, record, {gateOpen:true});
  brandAshAim(actor, door, [], grid, {exact: true});
  return [...path.slice(0, -1), ...actor.brandAlley.route];
}

function crewPlaces(record, walked, teaching, path) {
  if (record.crew.job?.kind?.startsWith('mule-')) {
    const at = record.crew.job.kind === 'mule-lookout' ? MULE_PLACES.dropped.position : MULE_HALT.position;
    return ['rook', 'wren'].map((id, n) => ({id,
      x: at.x + n * 1.5 - 2, z: at.z - 3, yaw: 0, working: true, carrying: false, workSeconds: walked}));
  }
  if (record.crew.job?.kind === 'growth') {
    const [a, b] = outerLine(record), t = (record.crew.done % 60) / 60;
    return ['rook', 'wren'].map((id, n) => ({id, ...groundPoint(a.i + (b.i - a.i) * t, a.j + (b.j - a.j) * t + n * .6),
      yaw: 0, working: true, carrying: false, workSeconds: walked}));
  }
  const row = teaching?.row ?? (record.crew.job?.kind === 'bracing' ? braceTarget(record) : record.crew.job && record.builds.find(item => matchesBuild(item, record.crew.job)));
  if (!row) return [];
  const door = braceWorkPlace(row, record);
  return ['rook', 'wren'].map((id, index) => {
    if (teaching) return {id, x: teaching.position.x + (index ? 0 : Math.cos(teaching.yaw) * 1.2),
      z: teaching.position.z - (index ? 0 : Math.sin(teaching.yaw) * 1.2), yaw: teaching.yaw, working: false, walked: 0};
    let left = Math.max(0, walked * 2 - index * 1.5), position = path[0], yaw = 0;
    for (const target of path.slice(1)) {
      const x = target.x - position.x, z = target.z - position.z, far = Math.hypot(x, z);
      yaw = Math.atan2(x, z);
      if (left < far) { position = {x: position.x + x / far * left, z: position.z + z / far * left}; break; }
      left -= far; position = target;
    }
    const working = distance(position, door) < .05;
    // Stand outside the door apron, including when the building has been turned.
    const workSeconds = working ? left / 2 : 0, phase = workSeconds % 6 / 6;
    const trip = phase < .5 ? phase * 2 : (1 - phase) * 2;
    const side = working ? (index ? .65 : -.65) : 0;
    const front = working ? .55 : 0, heading = row.kind === 'panel' ? pieceInLand(row).heading : row.turn * Math.PI / 2;
    let x = position.x + Math.cos(heading) * side + Math.sin(heading) * front;
    let z = position.z - Math.sin(heading) * side + Math.cos(heading) * front;
    let workYaw = heading + Math.PI;
    const load = record.crew.job?.kind === 'bracing' ? record.bracing.load : record.loads[row.kind];
    if (working && !index && Number.isFinite(load?.i)) {
      const stack = groundPoint(load.i,load.j), dx = x-stack.x, dz = z-stack.z;
      x = stack.x + dx * trip; z = stack.z + dz * trip;
      workYaw = Math.atan2(dx,dz) + (phase < .5 ? 0 : Math.PI);
    }
    return {id, x, z, yaw: working ? workYaw : yaw,
      working, carrying: working && !index && phase < .5, workSeconds, walked: walked * 2};
  });
}

function stepBracing({state, next, record, fighter, walkingGrid, row, keys, dt, events}) {
  const job = record.bracing;
  const reason = buildReach(fighter, row, walkingGrid);
  const working = !reason && sameBraceTarget(row, job?.target) && record.crew.job?.kind === 'bracing';
  const slotKey = 'brace/' + JSON.stringify(job?.target) + '/' + (job?.stage ?? 0);
  let hammer = state.hammer?.slotKey === slotKey ? state.hammer : null;
  if (working && keys.build) {
    const seconds = (hammer?.seconds ?? 0) + dt, strikes = Math.floor(seconds / HAMMER_STRIKE_SECONDS);
    if (!hammer || strikes > hammer.strikes) events.push(cue(HOME_CUES.hammer));
    hammer = {slotKey, seconds, strikes, released: 0};
    if (seconds >= HOME_BRACING.hammer) {
      record = hammerBracing(record); hammer = null;
      events.push(cue(record.bracing ? HOME_CUES.levelBrace : HOME_CUES.levelDone));
    }
  } else hammer = working && hammer && (hammer.released ?? 0) + dt < 2 ? {...hammer, released: (hammer.released ?? 0) + dt} : null;
  if (keys.belt) next.canHammerBuild = working && !!record.bracing;
  next.hammer = hammer;
  next.refusal = reason;
  next.outline = {piece: row, mode: reason ? 'refused' : 'brace', reason, progress: hammer ? hammer.seconds / HOME_BRACING.hammer : 0};
  next.prompt = reason ? HOME_WORDS[reason] : job && !record.bracing ? HOME_WORDS.braceDone : working ? HOME_WORDS.braceHammer : job ? HOME_WORDS.braceBring :
    row.kind === 'panel' ? HOME_WORDS.bracePanel : HOME_WORDS.braceTower;
  return record;
}

function stepBuilding({state, next, record, fighter, walkingGrid, keys, pressed, dt, events, choices, catchUp, getRecord, setRecord, buildingAt, note}) {
  const kind = !next.above && buildingAt ? buildingAt.kind : next.kind;
  let row = buildingAt?.kind === kind && !next.above ? buildingAt : null;
  let slot;
  if (next.above) {
    const step = HOME_CURSOR_SPEED / HOME_STEP * dt;
    next.cursor = {a: Math.max(workingBounds(record).i0, Math.min(workingBounds(record).i1, next.cursor.a + ((keys.right || keys.turnRight ? 1 : 0) - (keys.left || keys.turnLeft ? 1 : 0)) * step)),
      b: Math.max(workingBounds(record).j0, Math.min(workingBounds(record).j1, next.cursor.b + ((keys.back ? 1 : 0) - (keys.forward ? 1 : 0)) * step))};
    slot = {kind, i: Math.floor(next.cursor.a), j: Math.floor(next.cursor.b), turn: next.turns, stage: 0,
      ...(kind === 'tank' ? {litres: 0, filled: null} : {})};
    row = record.builds.find(item => item.kind === kind && item.i === slot.i && item.j === slot.j);
  } else slot = buildSlot(kind, fighter.position, fighter.yaw, next.turns);
  const reason = (row ? null : buildRefusal(record, slot)) ?? (!next.above ? buildReach(fighter, row ?? slot, walkingGrid) : null);
  let hammer = state.hammer?.slotKey === JSON.stringify(row) ? state.hammer : null;
  let changed = false;
  if (pressed('build')) {
    if (reason) events.push(cue(HOME_CUES.refused));
    else if (!row) { record = markBuild(record, slot); row = record.builds.find(item => matchesBuild(item, slot)); changed = true; events.push(cue(HOME_CUES.mark)); }
    else if (row.stage === 0 && (next.above || !buildHasLoad(record, row))) {
      record = liftBuild(record, row); row = null; changed = true; events.push(cue(HOME_CUES.unmark));
    }
  }
  if (!changed && !reason && row && row.stage < 4 && buildHasLoad(record, row) && !next.above) {
    if (keys.build) {
      const seconds = (hammer?.seconds ?? 0) + dt, strikes = Math.floor(seconds / HAMMER_STRIKE_SECONDS);
      if (!hammer || strikes > hammer.strikes) events.push(cue(HOME_CUES.hammer));
      hammer = {slotKey: JSON.stringify(row), seconds, strikes, released: 0};
      if (seconds >= HOME_BUILDS[kind].hammer) {
        catchUp(); record = raiseBuild(getRecord(), row); changed = true;
        row = record.builds.find(item => matchesBuild(item, row)); hammer = null; events.push(cue(HOME_BUILDS[kind].cue));
      }
    } else {
      hammer = row && hammer && (hammer.released ?? 0) + dt < 2 ? {...hammer, released: (hammer.released ?? 0) + dt} : null;
    }
  } else hammer = null;
  if (changed) { setRecord(record); choices.push(choice('building', record)); }
  if (keys.belt) next.canHammerBuild = !next.above && !reason && !!row && row.stage < 4 && buildHasLoad(record, row);
  next.hammer = hammer;
  next.outline = next.building || next.above ? {piece: row ?? slot, mode: reason ? 'refused' : 'build', reason,
    progress: hammer ? hammer.seconds / HOME_BUILDS[kind].hammer : 0, marked: !!row, shake: !!reason && pressed('build')} : null;
  next.refusal = reason;
  next.prompt = note || (row && tearingBuild(record, row) ? HOME_WORDS.digUnfinished : reason ? HOME_WORDS[reason] : row?.stage === 4 ?
    (kind === 'tower' ? HOME_WORDS.towerUp : kind === 'tank' ? HOME_WORDS.tankRead : kind === 'greenhouse' ? HOME_WORDS.glassReady : kind === 'coop' ? HOME_WORDS.gatherCoop : distance(fighter.position, buildingDoor(row)) <= BOARD_REACH ? record.apprentice?.outcome.returned ? APPRENTICE_WORDS.unload : HOME_WORDS.shedDoor : words('buildDone', {piece: kind})) :
    row ? next.above ? HOME_WORDS.buildLift : buildHasLoad(record, row) ? words('buildStage', {piece: kind, stage: (kind === 'filter' ? FILTER_STAGES : kind === 'tower' ? HOME_TOWER_STAGES : kind === 'tank' ? HOME_TANK_STAGES : kind === 'greenhouse' ? HOME_GLASS_STAGES : HOME_STAGES)[row.stage]}) :
      words('buildLoad', {piece: kind}) + ' ' + HOME_WORDS.buildLift : words('buildMark', {piece: kind}));
}

function stepWell({state, next, record, fighter, walkingGrid, keys, pressed, dt, events, seed, catchUp, getRecord}) {
  let cell;
  if (next.above) {
    const step = HOME_CURSOR_SPEED / HOME_STEP * dt;
    next.cursor = {a: Math.max(homeBounds(record).i0, Math.min(homeBounds(record).i1 - 1, next.cursor.a + ((keys.right || keys.turnRight ? 1 : 0) - (keys.left || keys.turnLeft ? 1 : 0)) * step)),
      b: Math.max(homeBounds(record).j0, Math.min(homeBounds(record).j1 - 1, next.cursor.b + ((keys.back ? 1 : 0) - (keys.forward ? 1 : 0)) * step))};
    cell = {i: Math.floor(next.cursor.a), j: Math.floor(next.cursor.b)};
  } else cell = boxSlotInFront(fighter.position, fighter.yaw);
  const atWell = record.well && (next.above ? cell.i === record.well.i && cell.j === record.well.j :
    distance(fighter.position, wellInLand(record.well)) <= 2.5);
  const well = atWell ? record.well : null;
  const reason = (well ? null : wellRefusal(record, cell)) ?? (!next.above ? buildReach(fighter, {...(well ?? cell), kind: 'well'}, walkingGrid) : null);
  let hammer = keys.build && state.hammer?.slotKey === 'pump' && well && !next.above ? state.hammer : null;
  if (pressed('build') && !well) {
    if (reason) events.push(cue(HOME_CUES.refused));
    else { record = markWell(record, cell, seed); events.push(cue(HOME_CUES.mark)); }
  } else if (!reason && well?.depth === 0 && pressed('build')) {
    record = {...record, well: null}; events.push(cue(HOME_CUES.unmark));
  } else if (!reason && well && well.depth >= well.water && !well.pump && !next.above && keys.build) {
    const seconds = (hammer?.seconds ?? 0) + dt, strikes = Math.floor(seconds / HAMMER_STRIKE_SECONDS);
    if (!hammer || strikes > hammer.strikes) events.push(cue(HOME_CUES.hammer));
    hammer = {slotKey: 'pump', seconds, strikes};
    if (seconds >= HOME_WELL.pumpSeconds) {
      catchUp(); record = fitHomePump(getRecord()); hammer = null;
      events.push(cue(HOME_CUES.pumpFit));
    }
  } else hammer = null;
  next.hammer = hammer;
  const piece = {kind: 'well', ...(atWell ? record.well ?? cell : cell)};
  if (keys.belt) next.canHammerBuild = !next.above && !reason && !!well && well.depth >= well.water && !record.well?.pump;
  next.outline = next.building || next.above ? {piece, mode: reason ? 'refused' : 'build', reason,
    progress: hammer ? hammer.seconds / HOME_WELL.pumpSeconds : 0, marked: !!record.well, shake: !!reason && pressed('build')} : null;
  next.refusal = reason;
  next.prompt = reason ? HOME_WORDS[reason] : !well ? HOME_WORDS.wellMark : record.well?.pump ? HOME_WORDS.pumpReady :
    well.depth >= well.water ? words('pumpFit', {depth: Math.round(well.water)}) :
    well.depth > 0 ? words('wellDepth', {depth: Math.floor(well.depth)}) : HOME_WORDS.wellBring + ' ' + HOME_WORDS.wellLift;
  return record;
}

function stepHomeRig(state, next, record, view, seed, now, dt, events) {
  if (view.homeTalking && !view.onFoot) return {record, prompt: ''};
  const driving = !view.onFoot;
  const input = (driving && view.homeMachineInput) || machineHomeActions(readMachineInput());
  let rig = state.drillRig ?? createDrillRigState(seed, {...view.carPosition, heading: view.homeCarHeading ?? 0});
  const before = {...rig.machine, ...view.carPosition, heading: view.homeCarHeading ?? rig.machine.heading};
  const atMark = record.well && distance(before, wellInLand(record.well)) <= HOME_WELL.reach;
  const stopped = Math.abs(before.speedMps) < .01;
  if (!driving || !atMark || record.well?.pump) next.drilling = false;
  if (driving && input.toggle) {
    if (next.drilling) next.drilling = false;
    else if (atMark && stopped && !record.well.pump) { next.drilling = true; events.push(cue(HOME_CUES.drillLower)); }
    else events.push(cue(HOME_CUES.refused));
  }
  const controls = next.drilling ? input.drill : {...input.drive, feed: 0};
  // Movement and cutting share the yard rig, but only the marked home hole can receive work.
  rig = stepDrillRig({...rig, machine: before}, {...controls, mastDown: false, feed: 0}, dt).state;
  const after = rig.machine;
  const solids = view.peopleGrid?.near(before.x, before.z, after.x, after.z, 8) ?? [];
  const steep = stepMover(before, after, {solids: false}).blocked;
  if (!driving || steep || machineMoveContact('drill', before, after, solids))
    rig = {...rig, machine: {...before, speedMps: 0}};
  const cut = drillHomeWell(record, seed, {...controls, mastDown: next.drilling && stopped}, dt, state.drillRig?.hole);
  next.drillRig = {...rig, hole: cut.hole};
  for (const event of cut.events) {
    if (event.type === 'water-struck') events.push(cue(HOME_CUES.drillWater));
    else if (event.type === 'drill-jammed') events.push(cue(HOME_CUES.drillJam));
    else if (event.type === 'drill-cuttings' && now >= (state.drillSoundAt ?? 0)) {
      events.push(cue(event.material === 'rock' ? HOME_CUES.drillRock : HOME_CUES.drillGrind));
      next.drillSoundAt = now + .3;
    }
  }
  const hole = cut.hole, labels = input.labels ?? homeMachineLabels();
  const prompt = !driving ? '' : !atMark || !stopped && !next.drilling ? words('drillPark', labels) :
    !next.drilling ? words('drillLower', labels) : hole?.struckWater ? words('drillWater', {...labels, depth: Math.round(record.well.water)}) :
    hole?.jammed ? words('drillJam', labels) : words('drillFeed', {...labels, material: drillMaterialAt(hole.site, hole.depth), depth: Math.floor(hole.depth)});
  return {record: cut.home, prompt};
}
