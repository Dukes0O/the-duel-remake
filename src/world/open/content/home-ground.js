import {controlKey, formatControlText} from '../../../control-text.js';
// HOME-GROUND-1 and HOME-GROUND-2 (docs/HOME_GROUND.md, sections 4 to 7 and 15): the player's own ground beside Tin
// Town, as data. The
// rules are in src/world/open/home-rule.js, the part in src/world/open/parts/home.js and the drawing in
// src/world/open/looks/home-ground-look.js. Nothing here reads or writes a save.
import {validateTalkScene} from '../../../story/talk.js';
import {LAND} from '../../scablands-names.js';
import {inputActions} from '../../../input-contexts.js';

// The place, measured on the land on 27 November 2026 (docs/board/cards/HOME-GROUND-1.md, "Claude answers"): its
// north-west corner is 100 m west and 100 m south of Tin Town's centre, so the ground runs from 100 m to 60 m west of
// the centre and from 100 m to 140 m south of it. It rises 0.5 m from its north edge to its south edge.
export const HOME_CORNER = LAND.at('tin-town', -100, 100);
export const HOME_SIZE = 40;   // metres on a side; starting size; each home saves its grown bounds
export const HOME_STEP = 2;    // metres: the grid that panels stand on
export const HOME_CELLS = HOME_SIZE / HOME_STEP;

// The pieces of step 1. `cells` is how many grid steps a piece spans; `hammer` the seconds of holding the build key.
// Level 1 is tin (Kyle, 27 November 2026); the timbered level is a later step's.
export const HOME_PIECES = Object.freeze({
  panel: Object.freeze({id: 'panel', name: 'tin panel', cells: 1, hammer: 3, height: 1.8, upCue: 'home.fence.up'}),
  gate: Object.freeze({id: 'gate', name: 'gate', cells: 4, hammer: 4, height: 2.2, upCue: 'home.gate.hang'}),
});
// HOME-GROUND-2: a nest box is knocked together from an old crate in a cell of the grid, not on its lines. It is hammered
// up like a panel, and picked up again free.
// Its size is HOME-GROUND-LOOK-1's crate on its side on two blocks (home-hens-look.js, HOME_NEST_SIZE), with room round it.
export const HOME_BOX = Object.freeze({id: 'box', name: 'nest box', hammer: 2.5, size: .5, height: .55, upCue: 'home.box.up'});
export const HOME_BUILDS = Object.freeze({
  coop: Object.freeze({name: 'coop', width: 2, depth: 2, hammer: 6, hens: 6, kg: 320, cue: 'home.coop.stage'}),
  shed: Object.freeze({name: 'shed', width: 2, depth: 3, hammer: 6, kg: 440, cue: 'home.shed.stage'}),
  tower: Object.freeze({name: 'watchtower', width: 2, depth: 2, hammer: 6, kg: 360, cue: 'home.tower.stage'}),
  tank: Object.freeze({name: 'water tank', width: 2, depth: 2, hammer: 6, kg: 280, cue: 'home.fence.hammer'}),
  greenhouse: Object.freeze({name: 'greenhouse', width: 3, depth: 3, hammer: 6, kg: 380, cue: 'home.glass.stage'}),
  hut: Object.freeze({name: 'hut', width: 2, depth: 2, hammer: 6, kg: 320, cue: 'home.hut.stage'}),
  filter: Object.freeze({name: 'Filter House', width: 2, depth: 2, hammer: 6, kg: 440, cue: 'home.filter.build'}),
});
export const HOME_BED = Object.freeze({width: 1, depth: 2, hammer: 2.5, count: 6, reach: 12});
export const HOME_GLASS_STAGES = Object.freeze(['base', 'frame', 'glass', 'door']);
export const HOME_CROPS = Object.freeze({
  spinach: Object.freeze({name: 'spinach', seconds: 3600, power: false, seeds: 6}),
  carrots: Object.freeze({name: 'carrots', seconds: 14400, power: false, seeds: 6}),
  beans: Object.freeze({name: 'beans', seconds: 28800, power: false, seeds: 6}),
  firePeppers: Object.freeze({name: 'fire peppers', seconds: 43200, power: true, seeds: 3, lasts: 90}),
  jumpingBeans: Object.freeze({name: 'jumping beans', seconds: 43200, power: true, seeds: 3, lasts: 120}),
  superSpinach: Object.freeze({name: 'super spinach', seconds: 10800, power: true, seeds: 3, lasts: 120, cue: 'home.power.spinach'}),
  nightCarrots: Object.freeze({name: 'night carrots', seconds: 28800, power: true, seeds: 3, lasts: 180, cue: 'home.power.sight'}),
  ironBeets: Object.freeze({name: 'iron beets', seconds: 57600, power: true, seeds: 3, lasts: 120, cue: 'home.power.iron'}),
  stinkGarlic: Object.freeze({name: 'stink garlic', seconds: 57600, power: true, seeds: 3, lasts: 120, cue: 'home.power.stink'}),
});
export const HOME_EXTRA_FOODS = Object.freeze(['superSpinach', 'nightCarrots', 'ironBeets', 'stinkGarlic']);
export const HOME_PAIRS = Object.freeze({ram: ['superSpinach', 'firePeppers'], leap: ['firePeppers', 'jumpingBeans'],
  thump: ['superSpinach', 'jumpingBeans']});
export const HOME_LOAD_STACK = Object.freeze({x: 5975, z: 76});
export const HOME_STAGES = Object.freeze(['floor', 'frame', 'walls', 'roof']);
export const HOME_TOWER_STAGES = Object.freeze(['legs', 'platform', 'ladder', 'rail and roof']);
export const HOME_TANK_STAGES = Object.freeze(['stand', 'legs', 'drum', 'lid']);
export const HOME_TANK = Object.freeze({litres: 1000, seconds: 12 * 60 * 60, reach: 8});
export const HOME_DIG = Object.freeze({depth: 1.5, scoops: 4, seconds: 1.8, width: 3.1});
// A four-metre square pond at 1.5 metres deep holds 24 cubic metres.
export const HOME_POND = Object.freeze({width: 2, depth: 2, litres: 24000, seconds: HOME_TANK.seconds, reach: HOME_TANK.reach});
export const HOME_WELL = Object.freeze({width: 1, depth: 1, reach: 1.5, pumpSeconds: 6, cuttingTime: 1 / 3});
// HOME-SNEAKS-LAMP-AND-TOWER: above its deck the drawn tower keeps a real rail's heights (railScale times the model's) and
// its roof rises roofLift on the corner posts above roofFrom (in the model's metres over its deck), so a lookout sees over
// the rail and stands under the eave. The climb ends at the ladder head, `ladderHead` metres from the deck's middle on the
// ladder side and clear of the lookout's low stool in its middle; then he walks up to `walk` metres from the middle in each direction.
export const HOME_TOWER = Object.freeze({platform: 4.4, climbSeconds: 2, reach: 2.5, rocketReach: 1.25,
  railScale: 1.15, roofFrom: 1, roofLift: .8, walk: 1, ladderHead: .4});
export const HOME_BRACING = Object.freeze({seconds: 8 * 3600, hammer: 6, panel: 1, tower: 6,
  panelStages: 1, towerStages: 4, platform: 5.4, rocketReach: 4 / 3, crossbowReach: 30});
export const homeTowerHeight = row => row?.level === 2 ? HOME_BRACING.platform : HOME_TOWER.platform;
// HOME-GROUND-4: demands count supplied play seconds only. No value here is a wall-clock deadline.
export const HOME_SNEAK = Object.freeze({
  // RAID-AND-RACE-SIGNALS: the sneak drops 8 s into the raid, 62 m beyond the far fence (it was 30 s and 80 m), so a
  // raider is in sight while the call is fresh: the riders stand behind a tin fence where nobody in the yard sees them.
  // He drops beyond `lostMetres`, so that a sneak walking back out is gone before he reaches the place he came from.
  dropSeconds: 8, dropMetres: 62, climb: 3, latch: 25, giveUp: 40, lostMetres: 60,
  pots: 2, lampReach: 15, playerSight: 15, scareReach: 6, sackReach: 2.5, buildSeconds: 4,
  // HOME-SNEAKS-LAMP-AND-TOWER: a player who runs into a sneak (within catchReach while faster than catchSpeed) fells him.
  // A walk is 4.5 m/s and a sprint 7.5 m/s (FIGHTER_RULES), so only a run catches him.
  catchReach: 1, catchSpeed: 5,
});
export const HOME_RAID = Object.freeze({
  firstSitting: 4, earliest: 75 * 60, latest: 105 * 60, seconds: 4 * 60,
  testSeconds: 60, near: 150, fled: 60, ramKmh: 25, eggShare: .1,
  startMetres: 45, bikeMps: 7, buggyMps: 9, chaseMetres: 10,
  // Easy raiders flee after losing a fifth of their health; a harmless graze still leaves them fighting.
  easy: Object.freeze({bikeHealth: 45, buggyHealth: 110, retreatHealth: .8, blockedSeconds: 45}),
  medium: Object.freeze({bikeHealth: 60, buggyHealth: 140, retreatHealth: .3, blockedSeconds: 65}),
  hard: Object.freeze({bikeHealth: 75, buggyHealth: 170, retreatHealth: .2, blockedSeconds: 85}),
});
// RADIO-HOLDOUT-HOME: with the radio's switch on, the Road Rats' word, read when a raid starts, brings raids sooner and
// in more waves (docs/story/the-radio.md, section 8.2; the card's Design). Watching is the raid as built.
export const HOME_RAID_WAVES = Object.freeze({
  gaps: Object.freeze({Watching: Object.freeze([HOME_RAID.earliest, HOME_RAID.latest]),
    Raiding: Object.freeze([60 * 60, 85 * 60]), Hunting: Object.freeze([45 * 60, 65 * 60]),
    'War party': Object.freeze([35 * 60, 50 * 60])}),
  waves: Object.freeze({Watching: 1, Raiding: 2, Hunting: 3, 'War party': 4}),   // at Medium
  more: Object.freeze({easy: -1, medium: 0, hard: 1}),
  outsideMetres: 3,       // a later wave comes to its side's entry this far outside the fence, then this far in
  insideMetres: 4,
  startMetres: 80,        // and sets off this far out beyond the entry
  lootMetres: 5,          // each wave after the first leaves a crate this far out beyond the entry, the next 2 m further
  // The heart's bar at Home Ground by difficulty and by the raid's number of waves, set by the measurement
  // (tools/test-radio-holdout-home.mjs): the last push of Lug and the ram truck does most of a raid's harm.
  bar: Object.freeze({easy: Object.freeze({2: 40, 3: 285}), medium: Object.freeze({2: 20, 3: 65, 4: 240}),
    hard: Object.freeze({2: 20, 3: 40, 4: 150, 5: 415})}),
  // A later wave's rider turns for home when his health falls to this share (in place of the hold-out's own).
  retreat: Object.freeze({easy: 0, medium: 0, hard: 0}),
});
// RADIO-RAID-MATCHES-DEFENCE: a raid's war party is sized from the defence standing when the raid starts (the card's Design).
// `worth` is what each standing defence is worth in points: a keeper at his post (Hetty's mast is a call and not a defence), the
// timber on the fence (a whole fence is worth `bracedFence`, a share of it that share) and each tower braced with timber.
// `tiers` are cumulative: once the points reach a tier's `at`, its `first` riders join wave 1 and its `later` riders join every
// later wave. Only a real raid with the radio's word above Watching reads this; the raid as built is the raid with no points.
export const HOME_RAID_DEFENCE = Object.freeze({
  worth: Object.freeze({
    posts: Object.freeze({finch: 1, rook: 1, wren: 1, slack: 1, 'mr-penny': 1, growers: 1, dace: 1, lug: 1, hetty: 0}),
    bracedFence: 2, bracedTower: 1,
  }),
  tiers: Object.freeze([
    Object.freeze({at: 2, first: Object.freeze([]), later: Object.freeze(['bike'])}),
    Object.freeze({at: 4, first: Object.freeze(['bike']), later: Object.freeze(['bike', 'wrecker'])}),
    Object.freeze({at: 6, first: Object.freeze([]), later: Object.freeze(['bike', 'wrecker', 'wrecker'])}),
    Object.freeze({at: 8, first: Object.freeze(['bike']), later: Object.freeze(['ram-truck'])}),
  ]),
});
// RADIO-HOME-KEEPERS: what the keepers say, in plain words and one full sentence each. {side} is north, east, south or west.
export const HOME_KEEPER_WORDS = Object.freeze({
  winded: "I'm all right, just winded.",
  // The line after a raid, one for the cause the rule saw first (docs/story/the-radio.md, section 8.3).
  after: Object.freeze({
    fell: "If the {side} fence had timber in it, that buggy would have bounced off.",
    winded: "Riders got right up to my post and winded me, so a braced fence out in front of it would have kept the riders back.",
    noTank: "The tank was too low for the cannon, so keep it filled and the Rats will go on being knocked off their bikes.",
    noTower: "Nothing could shoot at the {side} side, so a tower near it would have thinned the riders out before the fence.",
    secondTower: "A second tower would give Rook and me somewhere to shoot from, so build one and we will use it.",
    well: "Nothing got past us this time, so keep the tin braced and the tank full.",
    lost: "The Rats got through in the end, so put timber in every side of the fence and keep the tank full.",
  }),
  leader: "the Rats' leader",
  warPartyNoLug: "The Rats have a war party out. They'll be back soon, and the Rats' leader will bring the last of them.",
  carried: "We didn't need you this time. Next time, bring sandwiches.",
  board: "Written at the gate: the night your people held the ground without you and carried you round the coop for it.",
  mast: "Hetty says, 'Riders are coming, driver, at the {side} fence. You have a minute before dusk.'",
  // RADIO-RAID-MATCHES-DEFENCE: added to her call when the standing defence has made the war party bigger.
  mastBigger: "They've seen our towers. They're bringing more.",
});
// Said once at Home Ground when the Road Rats' word first reaches each of these, and at each later wave's horn.
export const HOME_RAID_WAVE_WORDS = Object.freeze({
  Raiding: "The Rats are raiding us now. They'll be back sooner, and more of them.",
  Hunting: "The Rats are hunting us now. They'll be back sooner, and more of them.",
  'War party': "The Rats have a war party out. They'll be back soon, and Lug will lead the last of them.",
  horn: "They're coming at the {side} fence!",
  hornTwo: "They're coming at the {side} fence and the {other} fence!",
  // The third of a kind, said by the same lookout (docs/story/the-radio.md, the pick-ups' table).
  thirds: Object.freeze({
    tinCan: "That's your third plate on the car, so any Rat you run down now will bounce off with a clang and go flying.",
    hedgehog: "That's your third set of spikes on the car, so any bike you run down now will throw its rider right over the coop.",
    fireworks: "That's your third rocket crate, so every rocket you fire now will go off like fireworks and knock down the Rats around it.",
    fullOfPie: "That's your third pie, so you'll be running at your fastest on foot until this raid is over.",
  }),
});
// Auntie Solder has the panels stacked at the ground for him: 76 fence the edge round the gate, and four are over.
export const HOME_PANELS = 80;
// The lane runs from the gate straight across the ground to the far fence, as wide as the gate (section 6).
export const HOME_LANE_CELLS = HOME_PIECES.gate.cells;
// A strike of the hammer is heard this often while the key is held.
export const HAMMER_STRIKE_SECONDS = .6;
// The outline stands this far in front of him.
export const HOME_REACH = 1.6;
export const HOME_BOX_REACH = 3;
export const HOME_CREW_SECONDS = Object.freeze({filter: 60 * 60, hut: 30 * 60, coop: 30 * 60, shed: 60 * 60, tower: 45 * 60, tank: 60 * 60, greenhouse: 60 * 60});
export const HOME_CREW_STROKE_SECONDS = 1.4;
export const HOME_LOOT = Object.freeze({
  bike: Object.freeze({worth: 6, kg: 110}),
  buggy: Object.freeze({worth: 15, kg: 480}),
  crate: Object.freeze({worth: 4, kg: 60}),
});
export const HOME_CARTER_SECONDS = 60 * 60;
export const HOME_LOOT_CAPACITY = 3;
// The cursor from above moves this fast, in metres a second.
export const HOME_CURSOR_SPEED = 12;
// The camera from above: straight down over the middle of the ground, high enough to see all of it with room round it.
export const HOME_VIEW = Object.freeze({height: 62, fov: 52, liftSeconds: .7});
// The board with his ground's name stands just outside the gate, on its left.
export const HOME_NAME_LONGEST = 24;

// ---- HOME-GROUND-2: hens, nest boxes and the real clock (sections 4 and 7) ----------------------------------------
// A real day is a hen's week: a Tin Town Brown lays about 6 eggs a week in life (the usual breed-guide figure for a brown
// laying hen), so about 6 a real day here, one every 4 hours. A nest box holds three days of one hen's eggs; when every
// box is full the hens wait, and nothing is lost.
export const HEN_BREEDS = Object.freeze({
  'tin-town-brown': Object.freeze({id: 'tin-town-brown', name: 'Tin Town Brown', egg: 'brown', eggsADay: 6}),
  marans: Object.freeze({id: 'marans', name: 'Marans', egg: 'dark chocolate brown', eggsADay: 3}),
  'naked-neck': Object.freeze({id: 'naked-neck', name: 'Naked Neck', egg: 'brown', eggsADay: 3}),
});
export const DAY_SECONDS = 24 * 60 * 60;
export const layInterval = breed => DAY_SECONDS / HEN_BREEDS[breed].eggsADay;
export const BOX_HOLDS = 3 * HEN_BREEDS['tin-town-brown'].eggsADay;
// The old crates Moss leaves: the one the hens came in and a spare. Each becomes one nest box.
export const HOME_CRATES = 2;
// Moss's two hens, with the names they have until he gives his own. The first lays soon after she has a box, so that the
// first egg comes before he leaves (section 15); after that each lays every 4 hours.
export const MOSS_HENS = Object.freeze([
  Object.freeze({name: 'Clover', breed: 'tin-town-brown', due: 120}),
  Object.freeze({name: 'Nutmeg', breed: 'tin-town-brown', due: 420}),
]);
// A hen who had nowhere to lay settles into a box with room this many seconds after the room is made.
export const HEN_SETTLE_SECONDS = 45;
// The laptop's clock is read once when an outing opens. The time since his last visit counts for no more than this, and a
// clock set back counts as no time at all.
export const AWAY_LONGEST = 3 * DAY_SECONDS;
// The board at the gate shows itself once an outing when he comes this near, and stays up this long.
export const BOARD_NEAR = 6;
export const BOARD_SECONDS = 14;
// The build outline goes away when he has pressed none of the build keys for this long.
export const BUILD_IDLE_SECONDS = 10;
// He sees a hen's name when he faces her this near.
export const HEN_LOOK = 4.5;

// On foot: sprinting is the game's own; the third speed (15 m a second, FIGHTER_RULES in src/onfoot.js) is far too
// fast and lasts three seconds, then refills in six.
export const FOOT_BURST = Object.freeze({seconds: 3, refillSeconds: 6});

// Named voices on the order board, using the same ledger words as their ordinary greetings.
export const HOME_ORDERS = Object.freeze({
  moss: {people: 'tin-town', request: 'Moss says, "Could you bring me {goods} for the little ones at home?"', thanks: 'Moss has taken his load home, and a new request will come after an hour.'},
  dot: {people: 'dot', request: 'Dot says, "I need {goods} to keep this diner going when the drivers come in."', thanks: 'Dot has her load for the diner, and a new request will come after an hour.'},
  'auntie-solder': {people: 'auntie-solder', request: 'Auntie Solder says, "Bring me {goods}, and I can get on with looking after this town."', thanks: 'Auntie Solder has her load, and a new request will come after an hour.'},
  marigold: {people: 'glasshouse', request: 'Marigold says, "We could use {goods} while we get the next beds ready."', thanks: 'Marigold has her load for the growers, and a new request will come after an hour.'},
  hetty: {people: 'radio-hill', request: 'Hetty says, "Bring {goods} up to the mast, driver, and I can keep listening."', thanks: 'Hetty has her load at the mast, and a new request will come after an hour.'},
  dace: {people: 'walkers', request: 'Dace says, "I could use {goods}, if you have some to spare."', thanks: 'Dace has his load, and a new request will come after an hour.'},
  slack: {people: 'slack', request: 'Slack says, "Could you leave me {goods} by the coop when you come past?"', thanks: 'Slack has his load by the coop, and a new request will come after an hour.'},
  finch: {people: 'finch', request: 'Finch says, "I need {goods}, and I would rather ask you than go near the pen again."', thanks: 'Finch has his load, and a new request will come after an hour.'},
  'mr-penny': {people: 'seaview', request: 'Mr Penny says, "I have put {goods} in the book as supplies required."', thanks: 'Mr Penny has his supplies in the book, and a new request will come after an hour.'},
});

// Every event's sound cue. OPEN-SOUND chooses and registers the sounds; until then these are names only.
export const HOME_CUES = Object.freeze({
  levelBrace: 'home.level.brace', levelDone: 'home.level.done', fenceHold: 'home.fence.hold',
  raidoutPlan: 'home.raidout.plan', raidoutGo: 'home.raidout.go', raidoutSeen: 'home.raidout.seen',
  raidoutCrate: 'home.raidout.crate', raidoutChase: 'home.raidout.chase', raidoutHome: 'home.raidout.home',
  orderNew: 'home.order.new', orderFilled: 'home.order.filled',
  folkArrive: 'home.folk.arrive', folkGreet: 'home.folk.greet', hutStage: 'home.hut.stage',
  mastCall: 'home.mast.call', pumpMotor: 'home.pump.motor', crossbow: 'home.crossbow',
  digBite: 'home.dig.bite', digDump: 'home.dig.dump', digTear: 'home.dig.tear', digDitch: 'home.dig.ditch', pondFill: 'home.pond.fill',
  plant: 'home.bed.plant', harvest: 'home.bed.harvest', glassStage: 'home.glass.stage',
  potGlow: 'home.pot.glow', eat: 'home.eat', powerEnd: 'home.power.end',
  pair: 'home.power.pair', protein: 'home.power.protein',
  hammer: 'home.fence.hammer', up: 'home.fence.up', lift: 'home.piece.lift', gate: 'home.gate.hang',
  refused: 'home.place.refused', sprint: 'foot.sprint', burst: 'foot.burst', spent: 'foot.burst.spent',
  viewUp: 'home.view.up', viewDown: 'home.view.down', mark: 'home.mark.set', unmark: 'home.mark.clear',
  // HOME-GROUND-2
  cluck: 'home.hen.cluck', lay: 'home.hen.lay', gather: 'home.egg.gather', boxFull: 'home.box.full',
  boardRead: 'home.board.read', boxUp: 'home.box.up', crateOpen: 'home.crate.open',
  loadOn: 'home.load.on', loadOff: 'home.load.off', coopStage: 'home.coop.stage', shedStage: 'home.shed.stage',
  roost: 'home.hens.roost', shedDoor: 'home.shed.door',
  crewArrive: 'home.crew.arrive', crewHammer: 'home.crew.hammer', crewDone: 'home.crew.done',
  sneakDrop: 'home.sneak.drop', sneakClimb: 'home.sneak.climb', sneakLatch: 'home.sneak.latch',
  sneakLight: 'home.sneak.light', sneakTake: 'home.sneak.take', sneakSack: 'home.sneak.sack',
  sneakDown: 'home.sneak.down', sneakRun: 'home.sneak.run', sneakStrike: 'home.sneak.strike',
  latchBuilt: 'home.latch.built', lampBuilt: 'home.lamp.built', raidWake: 'home.raid.wake',
  raidCall: 'home.raid.call', raidBike: 'home.raid.bike', raidRam: 'home.raid.ram',
  fenceFall: 'home.fence.fall', fenceUp: 'home.fence.up', towerClimb: 'home.tower.climb',
  raidWon: 'home.raid.won', raidLost: 'home.raid.lost',
  lootOn: 'home.loot.on', lootOff: 'home.loot.off', cartersGo: 'home.carters.go', cartersBack: 'home.carters.back',
  drillLower: 'home.drill.lower', drillGrind: 'home.drill.grind', drillRock: 'home.drill.rock',
  drillJam: 'home.drill.jam', drillWater: 'home.drill.water', pumpFit: 'home.pump.fit', tankFill: 'home.tank.fill',
});

// What he reads. Every line is a whole sentence.
const footKey = action => inputActions('foot')[action].keyboard[0].replace(/^Key/, '');
export const HOME_BUILD_KEYS = Object.freeze({
  build: footKey('homeBuild'), turn: footKey('homeTurn'), piece: footKey('homePiece'), view: footKey('homeView'),
  north: footKey('forward'), west: footKey('turnLeft'), south: footKey('back'), east: footKey('turnRight'),
});

export const HOME_CONTROL_WORDS = Object.freeze({
  growRubble: 'Hold {work} to clear this patch of rubble. Tip the bucket before the next scoop.',
  growRubbleAim: 'Aim at an uncleared patch in the marked strip. Walk the whole outer line first.',
  growClearFirst: 'Clear this strip with the digger before moving the fence onto it.',
  filterPlan: 'Ask Auntie Solder about the Filter House first.',
  filterTank: 'Mark the Filter House within eight metres of a finished tank.',
  filterPipeReach: 'Six pipes reach eighteen metres. Mark the house closer to the tank and a finished hut, with an open way between their doors.',
  bracePanel: `Press ${controlKey('play', 'interact')} to brace this with timber. It needs 1 bundle.`,
  braceTower: `Press ${controlKey('play', 'interact')} to brace this with timber. It needs 6 bundles.`,
  braceBusy: 'The builders have work waiting. Finish it before starting another brace.',
  braceHammer: `Hold ${HOME_BUILD_KEYS.build} to hammer this timber brace. The builders will finish it within eight hours.`,
  braceLoad: `Press ${controlKey('play', 'interact')} to load the six timber bundles onto the flatbed.`,
  braceDeliver: `Press ${controlKey('play', 'interact')} to set the timber beside your watchtower.`,
  braceBring: 'Bring the timber from your store on the flatbed.',
  braceDone: 'Your timber bracing is finished.',
  hutOccupied: 'Somebody lives in this hut. Leave their home standing.',
  digger: "Auntie Solder has a digger doing nothing in her yard. It's yours to borrow.",
  digDrive: 'Use {mode} to stop and work the bucket.',
  digLocked: 'Finish your water tank first, and Auntie Solder will lend you her digger.',
  digLower: 'Lower the boom with {lower} to reach it.',
  buildFind: `Go to your {piece} mark to build it. Press ${HOME_BUILD_KEYS.piece} to choose something else.`,
  buildClear: `Move to a clear spot. Press ${HOME_BUILD_KEYS.piece} to choose what to build.`,
  buildReach: 'Walk round to a clear side to work here.',
  digReach: 'Move the excavator so its arm has a clear way to the job.',
  digAim: 'Move the bucket over the place you want to dig.',
  digTear: 'Hold {work} with the bucket against your building to take off its next stage. Use {unload} to empty the bucket.',
  digBusy: 'Finish moving or building the other one of this kind first.',
  digHens: 'Your hens are walking out. Wait until they are clear of the coop.',
  digFull: 'The bucket is full. Use {unload} to empty it before the next scoop.',
  digDitch: 'Hold {work} to dig this ditch cell. No wheel can cross it.',
  ditchOutside: 'Dig the ditch just outside your fence.',
  ditchGate: 'That would cut off the gate. Leave the lane and its edges open.',
  digCellar: 'Hold {work} with the bucket over your shed to dig its cellar in four scoops.',
  cellarDone: 'Your cellar keeps half your eggs and scrap safe from the Rats.',
  digPond: 'Hold {work} to dig this pond in four scoops. A pump within eight metres will fill it.',
  pondDone: 'Your pond is dug. A pump within eight metres will fill it in twelve hours.',
  pondExists: 'Finish digging the pond you have started first.',
  doorLane: 'That would block the digger from a building door. Leave a clear way at least three metres wide.',
  pileOn: `Press ${controlKey('play', 'interact')} to lift this building pile onto the flatbed. Its plants travel with it.`,
  pileOff: `Press ${controlKey('play', 'interact')} to put this building pile beside its new mark.`,
  pondWater: 'Your pond holds {litres} litres of water. The hens can drink here.',
  raidLostStore: 'The Rats took {eggs} eggs and {scrap} scrap from above ground. Your hens will walk home.',
  bedTimber: `Auntie Solder left old timber with the tank for six garden beds. Press ${HOME_BUILD_KEYS.piece} to choose a bed.`,
  seedsGift: "Marigold's growers sent you seeds: fire peppers and jumping beans. They only grow under glass.",
  moreSeeds: "Marigold's growers have sent more seeds: super spinach, night carrots, iron beets and stink garlic.",
  protein: 'You ate an egg from your store. Your last power food will last half as long again.',
  noProtein: `Eat a power food first, then press ${controlKey('foot', 'homeProtein')} within five seconds while you have an egg in your store.`,
  ram: 'You can run through a fence. You will have to stand your own panels up again.',
  leap: 'Your running jump can clear a ditch or a wall.',
  thump: 'Your landing will tip over bikes within six metres.',
  spinachUse: `Press ${controlKey('play', 'interact')} beside a bike or buggy to throw it over. Press ${controlKey('play', 'interact')} at your panel stack to carry the whole bundle.`,
  fenceCarry: `You are carrying your bundle of fence. Press ${controlKey('play', 'interact')} to set it down.`,
  glassReady: 'Walk inside to plant your power food seeds in the pots.',
  glassLoad: "Auntie Solder left glass and frame at Tin Town's gate. Bring them home on the flatbed for your greenhouse.",
  bedHold: `Hold ${HOME_BUILD_KEYS.build} to hammer up this garden bed.`,
  bedLift: `Press ${HOME_BUILD_KEYS.build} to pick up this garden bed with its crop.`,
  bedCarry: `Press ${HOME_BUILD_KEYS.build} to set your garden bed down. It keeps its crop.`,
  digUnfinished: 'Bring the digger back to finish taking this building down.',
  bedsUsed: 'You have used all six beds of old timber.',
  plantCrop: `Press ${controlKey('play', 'interact')} to plant {crop}.`,
  harvestCrop: `Press ${controlKey('play', 'interact')} to harvest your {crop}.`,
  cropGrowing: 'Your crop of {crop} is growing. It needs {time} more with water.',
  cropDry: 'Your crop of {crop} is waiting for water from a tank within 12 metres. It will not die.',
  noSeeds: 'You have no seeds left for this space.',
  cropPlanted: 'You planted {crop}.',
  cropGathered: 'You put {crop} in your store and kept its seed for planting again.',
  tinPacked: 'Your lunch tin holds {foods}.',
  eatingKeys: `Press ${controlKey('foot', 'homeEat1')}, ${controlKey('foot', 'homeEat2')} or ${controlKey('foot', 'homeEat3')} on foot to eat from that slot. Press ${controlKey('foot', 'homeProtein')} within five seconds to add an egg.`,
  tinEmpty: 'Your lunch tin is empty.',
  tinEat: 'You ate {crop}.',
  tinSlotEmpty: 'That slot in your lunch tin is empty.',
  powerEnded: 'The effect of your {crop} has worn off.',
  foodStore: 'Your store holds {foods}.',

  askAuntie: 'This bare ground is spoken for. Ask Auntie Solder about it in town.',
  given: 'Your ground is marked on the map. The tin panels are stacked by its corner.',
  hold: `Hold ${HOME_BUILD_KEYS.build} to hammer up the {piece}. Press ${HOME_BUILD_KEYS.turn} to turn it and ${HOME_BUILD_KEYS.piece} to change it.`,
  holdMark: `Hold ${HOME_BUILD_KEYS.build} to hammer up the {piece} you marked from above.`,
  hammering: `Keep holding ${HOME_BUILD_KEYS.build} to hammer it up.`,
  lift: `Press ${HOME_BUILD_KEYS.build} to pick up this {piece}.`,
  offGround: 'That is off your ground. Build inside the four stakes.',
  lane: 'That would close the lane from your gate. Keep it 8 metres wide so that machines can get in.',
  onTop: 'Something already stands there. Pick it up first.',
  gateEdge: 'Step up to the edge of your ground to hang the gate.',
  gateLane: 'A panel stands in the lane this gate needs. Pick it up first.',
  noPanels: 'You have no panels left. Pick one up to move it.',
  noGate: 'You have no gate left. Pick it up to move it.',
  panelsLeft: 'You have {count} tin panels left.',
  panelLeft: 'You have 1 tin panel left.',
  aboveHelp: `Move the outline with ${HOME_BUILD_KEYS.north}, ${HOME_BUILD_KEYS.west}, ${HOME_BUILD_KEYS.south} and ${HOME_BUILD_KEYS.east}. Press ${HOME_BUILD_KEYS.build} to mark a piece, ${HOME_BUILD_KEYS.turn} to turn it and ${HOME_BUILD_KEYS.piece} to change it. Press ${HOME_BUILD_KEYS.view} to go back down.`,
  aboveClear: `Press ${HOME_BUILD_KEYS.build} to clear this mark.`,
  aboveBuilt: 'That is built. Go down to the ground to pick it up.',
  viewHint: `Press ${HOME_BUILD_KEYS.view} to look down on your ground from above.`,
  nameAsk: 'What will you call your ground?',
  nameHint: `Type a name and press ${controlKey('menu', 'menu-confirm', 'Enter')}. Press ${controlKey('play', 'interact')} at the board to change it later.`,
  renameHint: `Press ${controlKey('play', 'interact')} to change the name on the board.`,
  burstReady: `Hold ${controlKey('foot', 'homeBurst')} for a burst of speed.`,
  // HOME-GROUND-2
  startBuild: `Press ${HOME_BUILD_KEYS.build} to build here. Press ${HOME_BUILD_KEYS.view} to look down on your ground from above.`,
  holdBox: `Hold ${HOME_BUILD_KEYS.build} to hammer the old crate into a nest box. Press ${HOME_BUILD_KEYS.piece} to change it.`,
  boxCell: 'A nest box stands there already. Pick it up first.',
  boxLane: 'That would stand in the lane from your gate. Set the nest box beside it.',
  noCrates: 'You have no old crates left. Pick up a nest box to move it.',
  gateLaneBox: 'A nest box stands in the lane this gate needs. Pick it up first.',
  cratesLeft: 'You have {count} old crates left.',
  crateLeft: 'You have 1 old crate left.',
  gather: `Press ${controlKey('play', 'interact')} to gather the {count} eggs in this nest box.`,
  gatherOne: `Press ${controlKey('play', 'interact')} to gather the egg in this nest box.`,
  emptyBox: `This nest box is empty. Press ${HOME_BUILD_KEYS.build} to pick it up.`,
  gathered: 'You gathered {count} eggs. You have {store} {storeEggs} in your store.',
  gatheredOne: 'You gathered one egg. You have {store} {storeEggs} in your store.',
  laid: '{hen} laid an egg in the nest box.',
  boxFull: 'The nest boxes are full, so your hens have stopped laying until you gather the eggs.',
  henSeen: `{hen}, a Tin Town Brown. Press ${controlKey('play', 'interact')} to give her a new name.`,
  henAsk: 'What will you call this hen?',
  henNameHint: `Type a name and press ${controlKey('menu', 'menu-confirm', 'Enter')}.`,
  crateWaiting: `Moss has brought two hens in a crate. Press ${controlKey('play', 'interact')} to talk to him.`,
  firstBox: `Your hens need somewhere to lay. Press ${HOME_BUILD_KEYS.build}, then ${HOME_BUILD_KEYS.piece} until you hold an old crate, and hold ${HOME_BUILD_KEYS.build} to make a nest box.`,
  boardHint: `Press ${controlKey('play', 'interact')} to read the board again.`,
  buildMark: `Press ${HOME_BUILD_KEYS.build} to mark the ground for your {piece}. Press ${HOME_BUILD_KEYS.turn} to turn it and ${HOME_BUILD_KEYS.piece} to change it.`,
  buildLift: `Press ${HOME_BUILD_KEYS.build} to pick up this mark before you raise the floor.`,
  buildLoad: 'Bring the tin for your {piece} to this mark on the flatbed.',
  buildStage: `Hold ${HOME_BUILD_KEYS.build} to raise the {stage} of your {piece}.`,
  buildDone: 'Your {piece} is finished.',
  buildExists: 'You have already marked a place for this building.',
  loadOn: `Press ${controlKey('play', 'interact')} to load the tin for the {piece} onto the flatbed.`,
  loadOff: `Press ${controlKey('play', 'interact')} to set the tin for the {piece} down beside its mark.`,
  needsFlatbed: 'This needs a truck with a bed. Go out in Tin Town\'s flatbed to bring it home.',
  gatherCoop: `Press ${controlKey('play', 'interact')} to gather the eggs from the coop.`,
  shedDoor: `Press ${controlKey('play', 'interact')} to see what your shed holds.`,
  shedStore: 'Your shed holds {count} eggs and {scrap} scrap.',
  shedStoreOne: 'Your shed holds one egg and {scrap} scrap.',
  lootOn: `Press ${controlKey('play', 'interact')} to load this {piece} onto the flatbed.`,
  lootOff: `Press ${controlKey('play', 'interact')} to put all the loot in your shed.`,
  lootFull: 'The flatbed holds three pieces. Take them to your shed.',
  lootStored: 'You put {count} scrap in your store.',
  cartersOffer: `Press ${controlKey('play', 'interact')} to send Tin Town's carters for the loot. They keep a fifth as their pay.`,
  cartersBusy: 'Tin Town\'s carters are fetching the loot. They will bring it home within an hour.',
  cartersBack: 'Tin Town\'s carters brought in {scrap} scrap and kept {pay} as their pay.',
  crewHand: `Press ${controlKey('play', 'interact')} to hand the {piece} to the builders.`,
  crewBusy: 'Rook and Wren are raising your {piece}. You can help them by hammering a stage yourself.',
  towerUp: `Press ${controlKey('play', 'interact')} to climb your watchtower.`,
  towerDown: `Press ${controlKey('play', 'interact')} to climb down from your watchtower.`,
  towerClimbing: 'You are climbing the ladder.',
  fenceUp: `Tap ${HOME_BUILD_KEYS.build} with the hammer to stand this panel up.`,
  // RAID-AND-RACE-SIGNALS: the raid's call names the side the riders come from.
  raidCall: 'The Rats are coming from the {side}, so meet them at the {side} fence.',
  raidWren: 'Rats are on the road from the {side}, so get up the tower!',
  sneakSeen: 'One of them is on foot, going for the greenhouse!',
  raidWake: 'They have gone. You took a hard knock out there, so sit for a moment before you get up.',
  raidTest: 'One Rat tested your fence and rode away. Nothing was taken.',
  raidWon: 'The Rats came at dusk. You drove them off.',
  raidLost: 'The Rats got into the coop and took {count} eggs before they left.',
  raidLostOne: 'The Rats got into the coop and took one egg before they left.',
  raidLeft: 'You left the raid. Nothing was lost and nothing was won.',
  panelsDown: `{count} panels of your fence are down. Tap ${HOME_BUILD_KEYS.build} with the hammer to stand them up.`,
  panelDown: `One panel of your fence is down. Tap ${HOME_BUILD_KEYS.build} with the hammer to stand it up.`,
  wellMark: `Press ${HOME_BUILD_KEYS.build} to mark the ground for your well. Press ${HOME_BUILD_KEYS.piece} to change what you build.`,
  wellLift: `Press ${HOME_BUILD_KEYS.build} to clear this well mark before you start drilling.`,
  wellExists: 'You have already marked a place for your well.',
  wellLocked: 'Finish your coop first, and Auntie Solder will lend you her drill rig.',
  wellBring: 'Bring Tin Town\'s drill rig over this mark to drill your well.',
  wellDepth: 'Your well is {depth} metres deep. Bring the drill rig back to carry on.',
  drillPark: 'Stop the drill rig over your well mark, then use {mode} to lower the mast.',
  drillLower: 'Use {mode} to lower the mast. Hold {work} to feed the auger. Add {fast} to feed harder.',
  drillFeed: 'You are drilling through {material} at {depth} metres. Hold {work} to feed or {reverse} to back off. Use {mode} to raise the mast.',
  drillJam: 'The auger is jammed in rock. Hold {reverse} to back off, then hold {work} alone to feed gently.',
  drillWater: "You've hit water at {depth} metres. Use {mode} to raise the mast and {interact} to step out. Then fit the hand pump at the well.",
  pumpFit: `You've hit water at {depth} metres. Hold ${HOME_BUILD_KEYS.build} to fit the hand pump.`,
  pumpReady: 'Your hand pump is ready. Build a water tank within 8 metres of it.',
  tankRead: `Press ${controlKey('play', 'interact')} to see how much water is in your tank.`,
  tankFullness: 'Your water tank holds {litres} of its {capacity} litres.',
  tankWaiting: 'It will fill when a well with a hand pump is within 8 metres.',
});

export const HOME_WORDS = Object.freeze(Object.fromEntries(Object.entries(HOME_CONTROL_WORDS)
  .map(([id, text]) => [id, formatControlText(text)])));

// What the board at the gate says (src/world/open/home-rule.js, boardLines). Every line is a whole sentence.
export const BOARD_WORDS = Object.freeze({
  tankFull: 'Your water tank filled while you were gone.',
  cropRipe: 'Your {crop} ripened while you were gone.',
  away: 'You were away for {time}.',
  awayLong: 'You were away for more than three days, and the board counts only the last three.',
  laidMany: 'Your hens laid {count} eggs while you were gone.',
  laidOne: 'Your hens laid one egg while you were gone.',
  laidNone: 'Your hens laid no eggs while you were gone.',
  full: 'The nest boxes are full, so they stopped laying.',
  noBox: 'They have no nest box yet, so they have not laid.',
  waiting: 'The nest boxes hold {count} eggs, waiting for you to gather them.',
  waitingOne: 'The nest boxes hold one egg, waiting for you to gather it.',
  emptyBoxes: 'The nest boxes are empty.',
  store: 'You have {count} eggs in your store.',
  storeOne: 'You have one egg in your store.',
  storeNone: 'Your store has no eggs in it yet.',
  fenceFirst: 'Close your fence all the way round, and Moss will bring you two hens.',
  crate: 'Moss has left two hens in a crate by your gate.',
  firstBuildings: 'Your hens need a coop before the Rats find them. Auntie Solder has left tin for a coop and a shed at Tin Town\'s gate. Go out in Tin Town\'s flatbed to bring it home.',
  drillRig: 'Auntie Solder says the land under your ground has water in it somewhere. Her drill rig is yours to borrow.',
  wellHint: 'Old Tam says water runs shallower near the low corner.',
});

// Auntie Solder's one talk. The choice gives him the ground (src/world/open/parts/home.js).
export const HOME_OFFER_ID = 'home-ground/offer';
export const HOME_OFFER = Object.freeze({
  id: HOME_OFFER_ID,
  lines: [
    {speaker: 'auntie-solder', words: "There's a bare patch of ground past the gate, on your right as you go out. Nobody has used it in years."},
    {speaker: 'auntie-solder', words: "If you fence it, it's yours. I've had tin panels stacked there for you, and a gate."},
    {speaker: 'auntie-solder', words: 'Leave a wide way in from the gate, because one day you will want to drive a machine in there.'},
  ],
  choices: [{id: 'take', words: "I'll fence it."}],
});
validateTalkScene(HOME_OFFER);

// HOME-GROUND-2: Moss's one talk at the hens' crate, once the fence is closed all the way round.
export const MOSS_HENS_ID = 'home-ground/moss-hens';
export const MOSS_TALK = Object.freeze({
  id: MOSS_HENS_ID,
  lines: [
    {speaker: 'moss', words: "Auntie told me you'd closed your fence, so I've brought you two hens in this crate."},
    {speaker: 'moss', words: "They're Tin Town Browns, the best layers we have. Each one lays about six eggs a day if she has a nest box."},
    {speaker: 'moss', words: 'Knock a nest box together from this crate, and from the spare one I left beside it.'},
    {speaker: 'moss', words: 'Give them names, too. My gran always said a hen comes to her name.'},
  ],
  choices: [{id: 'take', words: "I'll look after them."}],
});
validateTalkScene(MOSS_TALK);
export const HOME_CREW_TALK = Object.freeze({
  id: 'home-ground/builders',
  lines: [{speaker: 'wren', words: "You've shown us how you like it done. Mark the next one, bring the tin, and we'll put it up while you're away."}],
  choices: [{id: 'thanks', words: "I'll mark the next one."}],
});
validateTalkScene(HOME_CREW_TALK);
// The same test as checkSentence (src/world/open/check-tables.js), written here so that this table imports no rules.
const checkSentence = text => [...(text.includes('—') ? ['"' + text + '" has an em dash.'] : []),
  ...(/[.!?]["')\]*]*$/.test(text.trim()) ? [] : ['"' + text + '" does not end as a sentence.'])];
const wrongWords = [...Object.values(HOME_WORDS), ...Object.values(BOARD_WORDS), ...Object.values(HOME_ORDERS).flatMap(row => [row.request, row.thanks]),
  ...[HOME_OFFER, MOSS_TALK, HOME_CREW_TALK].flatMap(scene => [...scene.lines.map(line => line.words), ...scene.choices.map(choice => choice.words)])]
  .flatMap(checkSentence);
if (wrongWords.length) throw new Error('Home ground words:\n  ' + wrongWords.join('\n  '));

// The name he starts with, until he types his own. It keeps only the letters a ground's name may have
// (src/world/open/home-rule.js, cleanHomeName), and is short enough to be one: "Kyle_B" gives "KyleB's Ground".
const NAME_SUFFIX = "'s Ground";
export function defaultHomeName(playerName) {
  const kept = typeof playerName === 'string' ? playerName.replace(/[^\p{L}\p{N} -]/gu, '').replace(/\s+/g, ' ').trim() : '';
  // Whole characters only, so that a letter written as two code units is never cut in half.
  let short = '';
  for (const letter of kept) { if (short.length + letter.length > HOME_NAME_LONGEST - NAME_SUFFIX.length) break; short += letter; }
  short = short.trim();
  return short ? short + NAME_SUFFIX : 'My Ground';
}
