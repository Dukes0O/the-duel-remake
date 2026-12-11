import {createSolidGrid} from '../../world/scablands-solids.js';
import {installHomeWalking} from '#scablands-story';
import {borrowedMachine} from '../../machines/input.js';
// HOME-GROUND-4: connect the home rule's poses to the existing Rat hit bodies.
// No save, timer, raid outcome or random choice belongs to this adapter.
import {createRaidZones} from '../../raiders.js';
import {scablandsSurfaceHeightAt} from '../../world/scablands-ground.js';
import {homeTowerPose} from '../../world/open/home-raid-rule.js';
import {buildingDoor, buildInLand, powerStrength, outsideGarlic} from '../../world/open/home-rule.js';
import {LAND_SITES} from '../../world/open/content/sites.js';
import {HOME_TOWER} from '../../world/open/content/home-ground.js';
import {sitePosition} from '../../world/open/site-rule.js';
import {SCABLANDS_PLACES} from '../../world/scablands.js';
import {stepMover, FOOT_GRADE} from '../../world/scablands-movers.js';
import {footRocketCapacity, selectFootGear} from '../../onfoot-weapons.js';
import {holdoutPowers} from '../../world/open/holdout-rule.js';
import {DRIVE} from '../../config.js';
import {wrapHeading} from '../../offroad-physics.js';
import {startWorkVehicle} from '../../vehicles/work-vehicles.js';
import {damageFighter, knockdownFighter, respawnFighter} from '../../onfoot.js';
import {homeRaidNestSolids} from '../../world/open/home-raidout-rule.js';
import {sawpitSolids} from '../../world/open/content/home-timber.js';

// Borrowed rig only: the machine solver owns its tracks. The car keeps contacts, entry and exit, and its HUD.
export function prepareHomeDrillControls(duel, world, input) {
  if (world.open?.parts.home?.timberRun?.stage === 'travel') {
    Object.assign(input, {throttle: 0, brake: 1, steer: 0, boost: false});
    Object.assign(duel.state, {speedMph: 0, pushVelocity: 0, reverseHoldSec: 0});
    return true;
  }
  if (!borrowedMachine(duel.state, duel.featureFlags)) return false;
  const sample = world.homeMachineInput;
  const drive = {forward: (input.throttle ?? 0) - (input.brake ?? 0), steer: input.steer ?? 0};
  world.homeMachineInput = {...(sample ?? {drive, joints: {}, work: input.boost, drill: {
    feed: input.brake > 0 ? -1 : input.boost ? input.throttle > 0 ? 1 : .5 : 0}}),
    toggle: world.homeDrillToggle === true};
  world.homeDrillToggle = false;
  Object.assign(input, {throttle: 0, brake: 0, steer: 0, boost: false});
  Object.assign(duel.state, {speedMph: 0, pushVelocity: 0, reverseHoldSec: 0, boost: 0});
  return true;
}

// The player's borrowed work vehicle is parked while he is on foot. Use
// the same box as the vehicle solver and remove it as soon as he boards.
function syncParkedMachine(duel, world, home) {
  const {state,course} = duel, grid=world.solidGrid, vehicle=world.vehicle;
  if (!grid?.setOpenWalking) return;
  const active=state.onFoot && home?.on && vehicle?.body &&
    (vehicle.id==='excavator' || vehicle.id==='flatbed' && !home.flatbedAway);
  if (!active) {
    if (world.parkedHomeMachine) grid.setOpenWalking('home-parked-machine',null);
    world.parkedHomeMachine=null;
    return;
  }
  const key=[vehicle.id,state.s,state.lateral,state.headingError,state.groundHeight].join('/');
  if (world.parkedHomeMachine===key) return;
  const at=course.groundAt(state.s,state.lateral,state.groundHeight), {halfWidth,halfLength,height}=vehicle.body;
  const body={id:'home-parked-machine',kind:'vehicle',shape:'box',x:at.x,y:at.y,z:at.z,
    heading:course.at(state.s).heading+state.headingError,halfX:halfWidth,halfZ:halfLength,height,
    minY:at.y,maxY:at.y+height,verticalClearance:true};
  grid.setOpenWalking('home-parked-machine',createSolidGrid([body]));
  world.parkedHomeMachine=key;
}

export function syncHomeGround(duel, world, dt = 0) {
  const state = duel.state, home = world.open?.parts.home;
  syncParkedMachine(duel,world,home);
  if (!home?.on) {
    if (state.fighter) delete state.fighter.homeIronStrength;
    return;
  }
  installHomeWalking(world.solidGrid, world.open.world?.open?.home, home);
  world.updateHomeGround?.(world.open.world.open.home);
  if (home.raidVehicle && world.homeRaidVehicle !== home.raidVehicle.id) {
    world.homeRaidVehicle = home.raidVehicle.id;
    world.vehicle = home.raidVehicle.vehicle === 'flatbed' ? startWorkVehicle('flatbed', {enabled: true, homeGround:true, gears: world.flatbedGears}) : null;
    placeRaidCar(duel, home.raidVehicle.from, home.raidVehicle.yaw ?? 0);
    if (home.raidVehicle.enter) state.onFoot = false;
  }
  const townTrade = world.wallTown && world.open?.parts.people?.townVisit?.trade;
  if (townTrade?.ride && world.townRide !== townTrade.ride.id) {
    world.townRide = townTrade.ride.id;
    world.vehicle = startWorkVehicle('ratchet-' + townTrade.ride.kind, {enabled: true});
    if (townTrade.ride.at) placeRaidCar(duel, townTrade.ride.at);
    state.onFoot = false;
  }
  if (townTrade?.meals && world.townMeals !== townTrade.meals) {
    world.townMeals = townTrade.meals;
    if (state.fighter) state.fighter.health = state.fighter.maxHealth;
  }
  const timber = home.timberRun;
  if (timber?.stage === 'travel') {
    state.onFoot = false;
    if (state.footTransition) { state.footTransition.heldSeconds = 0; state.footTransition.needsRelease = true; }
  }
  if (!!timber?.atSawpit !== !!world.homeSawpitSolids) {
    world.homeSawpitSolids = !!timber?.atSawpit;
    world.solidGrid?.setOpenSolids('home-sawpit', timber?.atSawpit ? sawpitSolids(scablandsSurfaceHeightAt) : []);
  }
  if (timber?.transfer && world.homeTimberTransfer !== timber.transfer.id) {
    world.homeTimberTransfer = timber.transfer.id;
    placeRaidCar(duel, timber.transfer.at, timber.transfer.yaw);
  }
  if (home.raidReturn && world.homeRaidReturned !== home.raidReturn.id) {
    world.homeRaidReturned = home.raidReturn.id;
    if (home.raidReturn.lost) {
      placeRaidCar(duel, home.raidReturn.at);
      state.armor = state.maxArmor; state.combatWrecking = false; state.combatWreckTimer = 0;
      if (state.fighter) {
        const at = home.raidReturn.at, y = scablandsSurfaceHeightAt(at.x, at.z), near = duel.course.nearest(at.x, at.z);
        Object.assign(state.fighter, {x: at.x, y, z: at.z, groundY: y, s: near.s, lateral: near.lateral,
          health: state.fighter.maxHealth, knockedDown: false, knockdownRemaining: 0, airHeight: 0, verticalSpeed: 0, speed: 0});
      }
    }
  }
  if (state.onFoot && state.fighter) {
    const fighter = state.fighter, raid = home.raid;
    if (Number.isFinite(raid?.fighterHealth) && raid.fighterHealth < fighter.health) {
      fighter.health = raid.fighterHealth;
      if (!fighter.health) knockdownFighter(fighter);
    }
    if (raid?.knockout !== undefined) fighter.knockdownRemaining = Math.max(fighter.knockdownRemaining, .15);
    // RADIO-HOME-KEEPERS: the keepers carry him round the coop; the part says where he is and how high.
    if (home.carry?.at) {
      const at = home.carry.at, ground = scablandsSurfaceHeightAt(at.x, at.z), near = duel.course.nearest(at.x, at.z, fighter.s);
      Object.assign(fighter, {x: at.x, z: at.z, y: ground + at.lift, groundY: ground, s: near.s, lateral: near.lateral,
        airHeight: 0, verticalSpeed: 0, speed: 0});
    }
    if (home.raidWake && world.homeRaidWoke !== home.raidWake.id) {
      world.homeRaidWoke = home.raidWake.id;
      const {x, z} = home.raidWake.at;
      const {s, lateral} = duel.course.nearest(x, z, fighter.s);
      respawnFighter(duel.course, state, fighter, {x, z, s, lateral, y: scablandsSurfaceHeightAt(x, z), heading: fighter.yaw});
      world.homeTower = null;
    }
  }
  const outing = timber ?? home.raidOut ?? home.muleWork?.battle ?? home.collectionWork?.returnChase;
  if (outing && world.homeRaidDamageTick !== outing.id + '/' + outing.seconds) {
    world.homeRaidDamageTick = outing.id + '/' + outing.seconds;
    if (outing.damage > 0) {
      if (state.onFoot && state.fighter) damageFighter(state.fighter, outing.damage);
      else state.armor = Math.max(0, state.armor - outing.damage);
    }
  }
  const party = new Set(outing?.friends.map(row => row.id) ?? []);
  if (party.size) world.storyPeople = (world.storyPeople ?? []).filter(row => !party.has(row.id));
  if (world.homeRaidNest !== (home.raidOut?.id ?? '')) {
    world.homeRaidNest = home.raidOut?.id ?? '';
    world.solidGrid?.setOpenSolids('home-raidout-yard', homeRaidNestSolids(home.raidOut));
  }
  const wireKey = home.raidOut && !party.has('finch') ? home.raidOut.id : '';
  if (world.homeRaidWire !== wireKey) {
    world.homeRaidWire = wireKey;
    const at = home.raidOut?.nest.insideBack;
    world.solidGrid?.setOpenSolids('home-raidout-wire', wireKey ? [{id: 'home-raidout-wire', kind: 'fence', shape: 'box',
      x: at.x, z: at.z, halfX: .15, halfZ: 1.1, heading: 0, height: 2.2, base: scablandsSurfaceHeightAt(at.x, at.z)}] : []);
  }
  if (home.mended) {
    state.armor = state.maxArmor;
    world.fieldPatched = false;
  }
  syncHoldoutPowers(duel, world, home.raid);
  if (state.fighter) state.fighter.homeIronStrength = powerStrength(home.powers?.ironBeets);
  const defender = state.onFoot && state.fighter;
  const garlic = defender && !defender.knockedDown ? powerStrength(home.powers?.stinkGarlic) : 0;
  if (garlic > 0 && dt > 0) for (const actor of world.actors ?? []) {
    if (actor.homeRaid || actor.knockedDown || actor.health <= 0 || !Number.isFinite(actor.x)) continue;
    const aim = outsideGarlic(actor, actor, defender, garlic, 3, dt);
    if (aim === actor) continue;
    const moved = stepMover(actor, aim, {radius: .4, grade: FOOT_GRADE, grid: world.solidGrid});
    const near = duel.course.nearest(moved.x, moved.z, actor.s);
    Object.assign(actor, {x: moved.x, y: moved.y, z: moved.z, groundY: moved.y, s: near.s, lateral: near.lateral,
      yaw: Math.atan2(moved.x - defender.x, moved.z - defender.z)});
    if (actor.search) actor.search = {...actor.search, phase: 'returning', last: null};
  }
  // Existing no-fog, through-cover lights make living raiders readable in the dark.
  const sight = defender && !defender.knockedDown ? powerStrength(home.powers?.nightCarrots) : 0;
  const marks = sight > 0 ? [...(world.actors ?? []).filter(actor => !actor.knockedDown && actor.health > 0)
    .map(actor => ({id: actor.id, x: actor.x, y: actor.y + 1, z: actor.z, raider: true})),
    ...LAND_SITES.map(site => ({id: site.id, ...sitePosition(site.id, world.open.world.open.landSeed)})),
    ...SCABLANDS_PLACES]
    .filter(row => Number.isFinite(row.x) && Math.hypot(row.x - defender.x, row.z - defender.z) <= 1500 * sight)
    .map(row => ({id: 'home-sight/' + row.id, kind: 'light', x: row.x, z: row.z,
      y: row.y ?? scablandsSurfaceHeightAt(row.x, row.z) + 2, radius: row.raider ? 1.3 : 3})) : [];
  if (state.arena) state.arena.markers = [...(state.arena.markers ?? []).filter(row => !String(row.id).startsWith('home-sight/')), ...marks];
  const machine = world.vehicle?.id === 'excavator' ? home.digger?.machine : world.vehicle?.id === 'drill' ? home.drillRig?.machine : null;
  if (!state.onFoot && !state.combatWrecking && machine) {
    const pose = machine, near = duel.course.nearest(pose.x, pose.z, state.s);
    Object.assign(state, {s: near.s, lateral: near.lateral,
      headingError: wrapHeading(pose.heading - duel.course.at(near.s).heading), speedMph: pose.speedMps / DRIVE.mphToWorld,
      groundHeight: scablandsSurfaceHeightAt(pose.x, pose.z)});
  }
  const raid = timber?.battle ?? timber?.roadRaid ?? home.raidOut ?? home.muleWork?.battle ?? (home.collectionWork?.returnChase ?? (home.collectionWork?.departed ? null : home.collectionWork?.battle)) ?? home.raid;
  if (world.homeRaidZone && world.homeRaidZone.id !== raid?.id) {
    const old = world.homeRaidZone;
    state.raids.zones = state.raids.zones.filter(zone => zone !== old);
    world.actors = world.actors.filter(actor => !old.raiders.includes(actor));
    delete world.homeRaidZone;
  }
  if (raid && !world.homeRaidZone) {
    const zone = createRaidZones(duel.course, world.open.world.seed)[0];
    const prototype = zone.raiders[0];
    Object.assign(zone, {id: raid.id, warning: null, salvage: null, nextShotAt: Infinity, warnedLap: state.currentLap});
    zone.raiders = raid.riders.map(row => ({...prototype, id: row.id, ambushKey: raid.id,
      homeRaid: true, homeKind: row.kind, health: row.health, knockedDown: false, knockdownRemaining: 0,
      knockdownCounted: true, knockdownAwarded: true}));
    // A home raid leaves its loot to HOME-GROUND-4B. These bodies supply only combat contacts.
    state.raids ??= {zones: [], shots: 0};
    state.raids.zones.push(zone);
    world.actors.push(...zone.raiders);
    world.homeRaidZone = zone;
  }
  const liveRaidBodies = raid ? [...raid.riders, ...(raid.sneaks ?? [])] : [];
  if (raid && world.homeRaidZone) for (const row of liveRaidBodies) {
    if (world.homeRaidZone.raiders.some(body => body.id === row.id)) continue;
    const actor = {...world.homeRaidZone.raiders[0], id: row.id, health: row.health, knockedDown: false, knockdownRemaining: 0};
    delete actor.launch;
    delete actor.launchCount;
    if (row.kind === 'home-sneak') actor.homeSneak = true;
    actor.homeKind = row.kind;
    world.homeRaidZone.raiders.push(actor); world.actors.push(actor);
  }
  if (raid) for (const row of liveRaidBodies) {
    const actor = world.homeRaidZone.raiders.find(body => body.id === row.id);
    const {x, z} = row.position, y = scablandsSurfaceHeightAt(x, z) + (row.hop ?? 0) + (row.climb ? Math.sin(Math.PI * row.climb.elapsed / 3) * 1.8 : 0), near = duel.course.nearest(x, z);
    Object.assign(actor, {x, y, z, yaw: row.yaw, s: near.s, lateral: near.lateral,
      health: Math.min(actor.health, row.health), knockedDown: row.health <= 0 || row.fled});
    delete actor.groundY;
  }
  if (raid && dt > 0) for (const rider of raid.riders) {
    if (rider.foodLeft > 0 && rider.health > 0 && rider.townFood === 'superSpinach' && state.onFoot && state.fighter &&
        Math.hypot(state.fighter.x - rider.position.x, state.fighter.z - rider.position.z) < 2.8) knockdownFighter(state.fighter);
    if (rider.foodLeft <= 0 || rider.health <= 0 || rider.townFood !== 'stinkGarlic') continue;
    const from = {...rider.position};
    const push = actor => {
      const at = actor.position ?? actor;
      const aim = outsideGarlic(at, at, from, 1, 3, dt);
      if (aim === at) return;
      const moved = stepMover(at, aim, {radius: .4, grade: FOOT_GRADE, grid: world.solidGrid});
      if (actor.position) actor.position = {...actor.position, x: moved.x, z: moved.z};
      else Object.assign(actor, {x: moved.x, y: moved.y, z: moved.z, groundY: moved.y, ...duel.course.nearest(moved.x, moved.z)});
    };
    if (state.onFoot && state.fighter) push(state.fighter);
    for (const person of world.storyPeople ?? []) push(person);
  }
  const fighter = state.onFoot ? state.fighter : null;
  if (fighter && (home.tower || world.homeTower)) {
    const pose = home.tower ? homeTowerPose(home.tower) : buildingDoor(world.homeTower.row);
    const y = home.tower ? pose.y : scablandsSurfaceHeightAt(pose.x, pose.z);
    // HOME-SNEAKS-LAMP-AND-TOWER: at the top the lookout walks the platform, up to HOME_TOWER.walk from its middle in
    // each direction, so he can step to the rail facing the yard and never off the deck through the ladder's gap. The
    // tower's walking outline stops him at the rail. On the ladder he stays on its line.
    const walk = home.tower?.progress === 1 ? HOME_TOWER.walk : 0, middle = walk ? buildInLand(home.tower.row) : pose;
    const x = middle.x + Math.max(-walk, Math.min(walk, fighter.x - middle.x));
    const z = middle.z + Math.max(-walk, Math.min(walk, fighter.z - middle.z));
    const near = duel.course.nearest(x, z, fighter.s);
    Object.assign(fighter, {x, y, z, groundY: y, s: near.s, lateral: near.lateral,
      airHeight: 0, verticalSpeed: 0, speed: walk ? fighter.speed : 0});
    if (home.tower && !world.homeTower) selectFootGear(duel, 1);
  }
  world.homeTower = home.tower;
}

// RADIO-HOLDOUT-HOME: the pick-ups of a Home Ground hold-out reach the car, the launcher and the fighter through four
// fields the combat code reads while the raid's waves last: holdoutCarTakes (the plates), holdoutRockets (the rocket
// crates), holdoutThirds (the thirds) and holdoutHeart (the coop, where the hedgehog throws a bike's rider). A pie heals
// the fighter at once and a rocket crate fills the launcher at once. When the raid ends the fields go, and rockets
// above the launcher's own load go with them.
function syncHoldoutPowers(duel, world, raid) {
  const state = duel.state, holdout = raid?.holdout && !raid.outcome ? raid.holdout : null;
  if (!holdout) {
    if (!world.holdoutTaken) return;
    for (const key of ['holdoutCarTakes', 'holdoutRockets', 'holdoutThirds', 'holdoutHeart']) delete state[key];
    delete world.holdoutTaken;
    const weapons = state.footWeapons;
    if (weapons) weapons.ammo = Math.min(weapons.ammo, footRocketCapacity(state));
    if (weapons && state.footGear?.name === 'LONGHORN RPG') state.footGear.ammo = weapons.ammo;
    return;
  }
  const powers = holdoutPowers(holdout), coop = holdout.place.hearts?.[0] ?? holdout.place.heart;
  Object.assign(state, {holdoutCarTakes: powers.carTakes, holdoutRockets: powers.rockets,
    holdoutThirds: {tinCan: powers.tinCan, hedgehog: powers.hedgehog, fireworks: powers.fireworks},
    holdoutHeart: {x: coop.x, z: coop.z}});
  const taken = world.holdoutTaken?.id === holdout.id ? world.holdoutTaken : {id: holdout.id, pie: 0, rockets: 0};
  if (holdout.stack.pie > taken.pie && state.fighter) state.fighter.health = state.fighter.maxHealth || state.fighter.health;
  if (holdout.stack.rockets > taken.rockets && state.footWeapons) {
    state.footWeapons.ammo = footRocketCapacity(state);
    if (state.footGear?.name === 'LONGHORN RPG') state.footGear.ammo = state.footWeapons.ammo;
  }
  world.holdoutTaken = {id: holdout.id, pie: holdout.stack.pie, rockets: holdout.stack.rockets};
}

function placeRaidCar(duel, at, yaw = 0) {
  const state = duel.state, near = duel.course.nearest(at.x, at.z, state.s);
  const ground = scablandsSurfaceHeightAt(at.x, at.z);
  Object.assign(state, {s: near.s, prevS: near.s, lateral: near.lateral, prevLateral: near.lateral,
    headingError: wrapHeading(yaw - duel.course.at(near.s).heading), speedMph: 0, pushVelocity: 0, reverseHoldSec: 0,
    groundHeight: ground, prevGroundHeight: ground, airborne: false, airHeight: 0, verticalSpeed: 0,
    _jumpY: null, _verticalSpeed: 0, _scablandsLanding: 0, tumble: null, knock: null});
}
