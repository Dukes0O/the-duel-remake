import {checkHomeWalkTiming,checkContinuousHammer} from './home-walk-timing.mjs';
import {checkParkedHomeMachines} from './home-parked-machine-check.mjs';
import {DEED_CUES, DEED_PRICE} from '../src/world/open/content/home-deeds.js';
import {openDeedSitting, earnDeedWords, buyHomeDeed, findDeedStone, voidHomeDeed, oldDeedStone,
  stepDeeds, deedSlot, deedCabinet, deedMarks, deedToll, deedNews} from '../src/world/open/home-deeds-rule.js';
// HOME-GROUND-1: the player's own ground, without graphics (docs/board/cards/HOME-GROUND-1.md). Placing, refusing,
// lifting, the lane from the gate, marks made from above, the solids, the burst, a save and a reload, the save made
// before this card, and the switch off. Memory-only storage: no real save is read or written.
import assert from 'node:assert/strict';
import {controlKey, formatControlText} from '../src/control-text.js';
import {shortBoardLines} from '../src/world/open/home-rule.js';
import {HOME_SIDES, homeBounds, workingBounds, outerLine, growthStakes, GROW_SECONDS} from '../src/world/open/content/home-bounds.js';
import {startGrowth, markGrowth, scoopGrowth, growthPatches, handGrowthToCrew, finishGrowth, growRefusal} from '../src/world/open/home-grow-rule.js';
import {fenceClosed, toGrid, outsideBy, groundCentre, greenhousePots} from '../src/world/open/home-rule.js';
import {newVane, VANE_CUES} from '../src/world/open/content/home-vane.js';
import {newFilter, FILTER_CUES, FILTER_PLACES, openHomeDitches} from '../src/world/open/content/home-filter.js';
import {filterInvitation, openFilterSitting, readFilterPlan, filterPipeRoute, filterTrenchReady, loadFilterSand,
  tipFilterSand, splitFilterBag, fillFilterCan, favourFilter, buyFilterSalt, layFilterPipe, advanceFilter,
  filterWater, scrapeFilter, filterMarks, filterPeopleRows, stepFilter, filterBoardLines} from '../src/world/open/home-filter-rule.js';
import {createHomeFilterLook} from '../src/world/open/looks/home-filter-look.js';
import {openVaneSitting, vanePlace, vaneSolids, vaneNoticeSpot, vaneQueueIds, vaneCanGrow,
  buyVaneBottle, breakVaneBottle, vanePeopleRows, vaneTalk} from '../src/world/open/home-vane-rule.js';
import {tearVaneKiosk} from '../src/world/open/home-vane-rule.js';
import {vaneBoardLines, forbidVaneWater} from '../src/world/open/home-vane-rule.js';
import {homeOrderPay} from '../src/world/open/home-order-rule.js';
import {backupBeforeMigration, captureCareer, needsCareerMigration} from '../src/career-backup.js';
import {createHash} from 'node:crypto';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DoubleSide, Raycaster, Texture} from 'three';
import {buildSawpit, SAWPIT_KIT} from '../src/world/open/looks/home-timber-look.js';
import {canRunTimber, startTimberRun, packTimberFood, tradeTimber, finishTimberRun, timberLoadKg, timberRoadEvent,
  stepTimberRun, timberBattle, timberEventPoint, timberRoadPoint, timberFade, TIMBER_ROAD_LENGTH} from '../src/world/open/home-timber-rule.js';
import {TIMBER, TIMBER_CUES, SAWPIT_PEOPLE, sawpitSolids} from '../src/world/open/content/home-timber.js';
import {footActionPresentation, footCarDirection} from '../src/combat-hud.js';
import {NIGHT_2_SITES} from '../src/world/jobs/night-2-sites.js';
import {coopBoxes} from '../src/world/open/home-rule.js';
import {HOME_CROPS, HOME_EXTRA_FOODS} from '../src/world/open/content/home-ground.js';
import {buildBed, bedRefusal, cropInLand, plantCrop, harvestCrop, packTin, eatFromTin, stepHomePowers, powerStrength,
  homeFootPlatforms, newGarden, tinWords, pairHomePowers, proteinHomePower} from '../src/world/open/home-rule.js';
import {footControlInput} from '../src/input-contexts.js';
import {createFighter, stepFighter, damageFighter, strikeFighterWithCar, FIGHTER_STEP_SECONDS, FIGHTER_RULES} from '../src/onfoot.js';
import {homeFenceStack, outsideGarlic} from '../src/world/open/home-rule.js';
import {useHomeFightPowers} from '../src/world/open/home-raid-rule.js';
import {strikeFighterFromVehicles} from '../src/onfoot-race.js';
import {readFileSync} from 'node:fs';
import {PLAYERS_KEY, activePlayer, loadPlayers, replacePlayerProfile, savePlayers} from '../src/progression.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {newWorld} from '../src/world/open/open-record.js';
import {savedOpenRecord, settleOpenWorld} from '../src/world/open/open-save.js';
import {worldForProfile} from '../src/world/open/open-world.js';
import {homePart} from '../src/world/open/parts/home.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {createJobSolidGrid, SOLID_GRID, SCABLANDS_SOLIDS, pushOutOfSolids} from '../src/world/scablands-solids.js';
import {distanceToNet} from '../src/world/scablands-road.js';
import {scablandsSurfaceHeightAt, scablandsActorHeightAt} from '../src/world/scablands-ground.js';
import {tinTownGateFor} from '../src/world/tin-town-gate.js';
import {LAND} from '../src/world/scablands-names.js';
import {FOOT_BURST, HOME_CORNER, HOME_CUES, HOME_OFFER_ID, HOME_PANELS, HOME_WORDS,
  defaultHomeName} from '../src/world/open/content/home-ground.js';
import {boardSpot, build, cleanHomeName, groundPoint, homeSolids, lift, newHome, outlineFor, panelsLeft, pieceInLand,
  readableHome, refusal, slotInFront, buildSlot, buildBounds, toggleMark, markBuild, buildRefusal, liftBuild, raiseBuild, buildInLand,
  homeLoadKg, transferHomeLoad, buildBox, giveHens, buildingDoor, boardLines, crewOffer, handToCrew, advanceCrew, upgradeHome, newsBoardSpot, boxSlotInFront, boxInLand, facedThing, ripenHome} from '../src/world/open/home-rule.js';
import {HOME_LOAD_STACK, HOME_BUILDS, BOARD_NEAR} from '../src/world/open/content/home-ground.js';
import {createHomeGroundView} from '../src/world/open/looks/home-ground-look.js';
import {Box3, PerspectiveCamera, Vector3} from 'three';
import {CARS} from '../src/config.js';
import {ARENA_FIELD} from '../src/arena/arena-event.js';
import {homeCameraPose, homeBuildCameraPose, stepHomeLift} from '../src/world/open/home-camera.js';
import {LegacyRoadsideDuel} from './legacy-roadside-duel.mjs';
import {stepFootTransition} from '../src/onfoot-transition.js';
import {FEATURE_STATES} from '../src/feature-flags.js';
import {HOME_RAID, HOME_TOWER} from '../src/world/open/content/home-ground.js';
import {openHomeSitting, homeRaidDue, startHomeRaid, stepHomeRaid, ramHomePanels,
  towerAtLadder, stepHomeTower, homeTowerPose} from '../src/world/open/home-raid-rule.js';
import {standPanel, lootOnBed, sendCarters, finishCarters, shedWords} from '../src/world/open/home-rule.js';
import {finishHomeRaid} from '../src/world/open/home-raid-rule.js';
import {homeRocketReach, selectFootGear, stepFootWeapons} from '../src/onfoot-weapons.js';
import {syncHomeGround} from '../src/arena/modes/home-ground.js';
import {damageRaider} from '../src/raiders.js';
import {COMBAT_TUNING} from '../src/wasteland-tuning.js';
import {stepProjectiles} from '../src/combat-projectiles.js';
import {worldHudModel} from '../src/world/world-hud.js';
import {drillSite} from '../src/machines/drill.js';
import {HOME_TANK} from '../src/world/open/content/home-ground.js';
import {markWell, wellInLand, homeDrillHole, drillHomeWell, fitHomePump, fillHomeTanks, tankConnected,
  wellRefusal, tankWords} from '../src/world/open/home-rule.js';
import {HOME_DIG, HOME_POND, HOME_CREW_SECONDS} from '../src/world/open/content/home-ground.js';
import {canBorrowDigger, tearHomeBuild, digDitch, ditchRefusal, digCellar, cellarStored, digPond,
  fillHomePond, moveHomeBed, pondInLand, pondRefusal} from '../src/world/open/home-rule.js';
import {installSiteGround} from '../src/world/open/site-ground.js';
import {ditchRoute} from '../src/world/open/home-raid-rule.js';
import {installHomeWalking} from '../src/world/home-walking.js';
import {homeDigTarget, stepHomeDigger} from '../src/world/open/home-digger.js';
import {machineDefinition} from '../src/machines/content/machines.js';
import {createMachineState, machineToolPosition} from '../src/machines/machine.js';
import {sweepObstacle} from '../src/collision.js';
import {Duel} from '../src/game.js';
import {startWorkVehicle} from '../src/vehicles/work-vehicles.js';
import {cleanupWorldJobLoan} from '../src/arena/modes/world-job.js';
import {buildHasLoad} from '../src/world/open/home-rule.js';

import {HOME_FOLK, HOME_MARANS, homeFolkOffer, hasHomeFolk} from '../src/world/open/content/home-folk.js';
import {inviteHomeFolk, arriveHomeFolk, homeFolkRows, slackSawEggs, homeFolkTalk, homeFolkWork} from '../src/world/open/home-folk-rule.js';
import {peoplePart} from '../src/world/open/parts/people.js';
import {validateTalkScene} from '../src/story/talk.js';
import {ORDER_WAIT, postHomeOrders, canFillHomeOrder, fillHomeOrder, homeOrderLines, orderCapacity} from '../src/world/open/home-order-rule.js';
import {orderBoardSpot, ripen, gatherBox} from '../src/world/open/home-rule.js';
import {HOME_ORDERS} from '../src/world/open/content/home-ground.js';
import {canPlanHomeRaid, homeRaidFriends, homeRaidPlan, startHomeRaidOut, stepHomeRaidOut, finishHomeRaidOut,
  raidNestPlaces, homeRaidNestSolids} from '../src/world/open/home-raidout-rule.js';
import {RAIDOUT_PLAN, RAIDOUT} from '../src/world/open/content/home-raidout.js';
import {braceOffer, startBracing, transferBraceLoad, braceStore, hammerBracing, HOME_RECORD_VERSION} from '../src/world/open/home-rule.js';
import {HOME_BRACING, homeTowerHeight} from '../src/world/open/content/home-ground.js';
import {canSendApprentice, sendApprentice, finishApprentice, unloadApprentice} from '../src/world/open/home-timber-rule.js';
import {APPRENTICE_SECONDS, APPRENTICE_CUES, apprenticeAway, apprenticeNews} from '../src/world/open/content/home-timber.js';
import {fighterDistanceToCar} from '../src/onfoot-transition.js';
import {createHomeTimberLook} from '../src/world/open/looks/home-timber-look.js';
let checks = 0;
const check = (condition, message) => { assert.ok(condition, message); checks++; };
const equal = (a, b, message) => { assert.deepEqual(a, b, message); checks++; };
const DT = 1 / 60;
const parts = [homePart];

// Use the scenario's level boom and aim the real bucket, including its load and
// discharge controls. Each call installs the car and walking solids for that record.
function digWithWalkingSolids(home, kind, at, heading = 0, scoops = 1) {
  const grid = createJobSolidGrid(), definition = machineDefinition('excavator');
  const machine = createMachineState(definition, {x: 0, z: 0, heading});
  machine.jointAngles.boom = 0;
  const tip = machineToolPosition(definition, machine, 'bucket');
  machine.x = at.x - tip.x; machine.z = at.z - tip.z;
  let state = {machine, mode: 'work', kind, seconds: 0, targetKey: null};
  const view = {carPosition: {x: machine.x, z: machine.z}, homeCarHeading: heading, onFoot: false, peopleGrid: grid};
  function step(keys, seconds) {
    for (let t = 0; t < seconds - 1e-9; t += DT) {
      const out = stepHomeDigger(state, home, {...view, homeMachineInput: {drive: {}, joints: {}, ...keys}}, DT);
      state = out.state; home = out.home;
    }
  }
  for (let n = 0; n < scoops; n++) {
    grid.setOpenSolids('home-ground', homeSolids(home, {heightAt: scablandsSurfaceHeightAt}));
    installHomeWalking(grid, home);
    step({work: true}, 3);
    step({unload: true}, 1.2);
  }
  return {home, reason: state.target.reason};
}

{
  const shed = {kind: 'shed', i: 2, j: 7, turn: 0, stage: 4};
  const tower = {kind: 'tower', i: 13, j: 7, turn: 0, stage: 4};
  let home = {...newHome('Digger check', 1000), pieces: [{kind: 'gate', i: 8, j: 0, axis: 'x'}],
    builds: [{kind: 'tank', i: 15, j: 15, turn: 0, stage: 4, litres: 0, filled: null}, shed,
      {kind: 'coop', i: 2, j: 13, turn: 0, stage: 4}, tower]};
  home = giveHens(home);
  home.boxes = coopBoxes(home).map(cell => ({...cell, eggs: 0}));
  home = fitHomePump(drillHomeWell(markWell(home, {i: 12, j: 12}, 42), 42, {mastDown: true, feed: .5}, 2000).home);
  home = digWithWalkingSolids(home, 'tear', buildInLand(tower), 0, 4).home;
  check(!home.builds.some(row => row.kind === 'tower'), 'four bites remove the tower at the scenario stand');
  home = digWithWalkingSolids(home, 'ditch', groundPoint(-1, 6)).home;
  equal(home.ditch, [{i: -1, j: 6}], 'the scenario ditch takes a real scoop');
  const withFence = {...home, pieces: [...home.pieces, {kind: 'panel', i: 3, j: 6, axis: 'x'}]};
  const blocked = digWithWalkingSolids(withFence, 'cellar', buildInLand(shed));
  equal(blocked.reason, 'digReach', 'a separate panel across the cellar approach stops the arm');
  equal(blocked.home.cellar.dug, 0, 'the blocked arm removes no earth');
  const secondBuilding={kind:'hut',i:2,j:5,turn:0,stage:4};
  const blockedByHut=digWithWalkingSolids({...home,builds:[...home.builds,secondBuilding]},'cellar',buildInLand(shed));
  equal(blockedByHut.reason,'digReach','a separate completed hut stops the arm on its way into the cellar');
  equal(blockedByHut.home.cellar.dug,0,'the hut leaves the cellar intact');
  const cellar = digWithWalkingSolids(home, 'cellar', buildInLand(shed), 0, 4);
  equal(cellar.home.cellar.dug, 4, 'four scoops below the finished shed (' + cellar.reason + ')');
  const pond = digWithWalkingSolids(home, 'pond', groundPoint(12.5, 10.5)).home.pond;
  equal([pond?.i, pond?.j, pond?.scoops], [12, 10, 1], 'the pond takes a real scoop at its marked cell');
}

// FIX-C: deliver from every outside edge, including rotated and boundary footprints.
{
  for (const turn of [0,1,2,3]) {
    const row={kind:'shed',i:10,j:8,turn,stage:0};
    const home={...newHome('Edge delivery'),builds:[row],loads:{...newHome().loads,shed:'bed'}};
    const at=buildInLand(row), bounds=buildBounds(row);
    for (const [dx,dz] of [[at.width/2+2.9,0],[-at.width/2-2.9,0],[0,at.depth/2+2.9],[0,-at.depth/2-2.9]]) {
      const position={x:at.x+dx,z:at.z+dz};
      const delivered=transferHomeLoad(home,{vehicle:'flatbed',position,speedKmh:0});
      check(buildHasLoad(delivered,row)&&readableHome(JSON.parse(JSON.stringify(delivered))),
        'a stopped truck within three metres of any edge supplies a readable build');
      const drop=delivered.loads.shed;
      check(dx>0?drop.i===bounds.i1:dx<0?drop.i===bounds.i0:dz>0?drop.j===bounds.j1:drop.j===bounds.j0,
        'the tin sits on the edge nearest the truck');
      equal(transferHomeLoad(home,{vehicle:'flatbed',position,speedKmh:8}),home,'a moving truck cannot unload');
    }
    equal(transferHomeLoad(home,{vehicle:'flatbed',position:{x:at.x+at.width/2+3.1,z:at.z},speedKmh:0}),home,
      'outside three metres still refuses the tap');
  }
  let home=markBuild(newHome('Next load'),{kind:'coop',i:2,j:8,turn:0,stage:0});
  home={...home,loads:{...home.loads,coop:'bed'}};
  const row=home.builds[0],at=buildInLand(row);
  home=transferHomeLoad(home,{vehicle:'flatbed',position:{x:at.x+at.width/2+2,z:at.z},speedKmh:0});
  for(let n=0;n<4;n++)home=raiseBuild(home,row);
  home=markBuild(home,{kind:'coop',i:5,j:8,turn:0,stage:0});
  equal(home.loads.coop,'stack','a finished edge delivery cannot supply the next building for free');
  check(!buildHasLoad(home,home.builds[1]),'the next footprint waits for its own tin');
  const edge={kind:'coop',i:18,j:8,turn:0,stage:0};
  const beside=buildInLand(edge);
  const boundary=transferHomeLoad({...newHome('Boundary'),builds:[edge],loads:{...newHome().loads,coop:'bed'}},
    {vehicle:'flatbed',position:{x:beside.x+beside.width/2+2,z:beside.z},speedKmh:0});
  check(boundary.loads.coop.i===homeBounds(boundary).i1&&readableHome(boundary),'the outer edge delivery survives a save round trip');
}

// FIX-C: real simulation, same seed and inputs, with only the home truck option changed.
{
  const sample=homeGround=>{
    const duel=new Duel({seed:1989,featureFlags:{'wasteland-town':true}});
    duel.state.wastelandGateDiscovered=true;
    duel.startArenaEvent({venueId:'scablands',mode:'world-job',job:{id:'town-drive',kind:'town-drive',steps:[],seed:1989,vehicle:'flatbed'}});
    while(duel.state.status==='countdown')duel.step(1/120);
    duel.state.arena.worldJob.vehicle=startWorkVehicle('flatbed',{enabled:true,homeGround});
    const s=duel.state,pose=duel.course.nearest(HOME_CORNER.x+20,HOME_CORNER.z-8);
    Object.assign(s,{s:pose.s,lateral:pose.lateral,speedMph:0,headingError:-duel.course.at(pose.s).heading,yawVelocity:0,steerVisual:0});
    const from=duel.course.worldAt(s.s,s.lateral);
    duel.setInput({throttle:.3,steer:1,brake:0});
    for(let n=0;n<192;n++)duel.step(1/120);
    const at=duel.course.worldAt(s.s,s.lateral),yaw=duel.course.at(s.s).heading+s.headingError;
    const travel=Math.hypot(at.x-from.x,at.z-from.z),speed=s.speedMph*1.609344;
    duel.setInput({throttle:0,steer:0,brake:1});
    for(let n=0;n<240&&s.speedMph>0;n++)duel.step(1/120);
    const stopped=duel.course.worldAt(s.s,s.lateral),stop=Math.hypot(stopped.x-at.x,stopped.z-at.z);
    cleanupWorldJobLoan(duel);
    return {travel,speed,turn:Math.abs(Math.atan2(Math.sin(yaw),Math.cos(yaw))*180/Math.PI),stop};
  };
  const before=sample(false),after=sample(true);
  check(after.travel>.2&&after.travel<2&&after.speed<6,'a feathered throttle creeps at walking pace');
  check(after.turn>before.turn&&after.turn>5,'the truck reaches full lock while crawling');
  check(after.stop<before.stop&&after.stop<.5,'a crawling truck stops within half a metre');
  equal(sample(true),after,'crawl, turn and brake repeat from the same seed and inputs');
  console.log('Flatbed crawl before/after:',JSON.stringify({before,after}));
}

// Step 5: the real drill, saved depth and water that waits without taking anything away.
{
  let home = newHome('Water', 1000);
  home = {...home, builds: [{kind: 'coop', i: 2, j: 8, turn: 0, stage: 4}],
    boxes: [{i: 2, j: 8, eggs: 0}, {i: 3, j: 8, eggs: 0}, {i: 2, j: 9, eggs: 0}]};
  const seed = 42, cell = {i: 12, j: 12};
  home = markWell(home, cell, seed);
  const at = wellInLand(home.well);
  equal(home.well.water, drillSite(seed, Math.round(at.x), Math.round(at.z)).depth, 'water depth is the existing drill site at whole world metres');
  equal(markWell({...home, well: null}, cell, seed), home, 'the same seed and well mark find the same water');
  equal(wellRefusal(home, {i: 14, j: 14}), 'wellExists', 'there is one saved well');
  const first = drillHomeWell(home, seed, {mastDown: true, feed: .5}, 30);
  check(first.home.well.depth > 0 && first.home.well.depth < home.well.water, 'a short drilling session leaves a partial hole');
  const restored = JSON.parse(JSON.stringify(first.home));
  equal(homeDrillHole(restored, seed).depth, first.hole.depth, 'the next outing resumes the saved depth');
  const rocky = {...home, well: {...home.well, depth: homeDrillHole(home, seed).site.gravelEnd}};
  const jam = drillHomeWell(rocky, seed, {mastDown: true, feed: 1}, 1);
  check(jam.hole.jammed && jam.home.well.depth === rocky.well.depth, 'hard feeding in rock jams without advancing');
  const clear = drillHomeWell(jam.home, seed, {mastDown: true, feed: -1}, 1, jam.hole);
  check(!clear.hole.jammed, 'backing off clears the existing drill jam');
  let cut = {home: restored, hole: homeDrillHole(restored, seed)}, seconds = 30;
  while (cut.home.well.depth < cut.home.well.water && seconds < 600) {
    cut = drillHomeWell(cut.home, seed, {mastDown: true, feed: .5}, 1, cut.hole); seconds++;
  }
  equal(cut.home.well.depth, home.well.water, 'drilling stops exactly at water');
  check(seconds > 90 && seconds < 360, 'a steady well takes a few minutes of play');
  equal(drillHomeWell(cut.home, seed, {mastDown: true, feed: .5}, 60, cut.hole).home, cut.home, 'feeding after water never drills deeper');
  home = fitHomePump(cut.home);
  check(home.well.pump && readableHome(home), 'the finished hand pump survives record validation');
  const tank = {kind: 'tank', i: 14, j: 12, turn: 0, stage: 0, litres: 0, filled: null};
  home = markBuild(home, tank);
  home = {...home, loads: {...home.loads, tank: {i: tank.i, j: tank.j}}};
  for (let n = 0; n < 4; n++) home = raiseBuild(home, tank);
  const row = home.builds.find(item => item.kind === 'tank');
  check(tankConnected(home, row) && readableHome(home), 'a finished tank within eight metres has a pump connection');
  equal(row.filled, 1000, 'the tank starts its clock when its lid is fitted');
  const half = fillHomeTanks(home, 1000 + HOME_TANK.seconds / 2);
  equal(half.builds.at(-1).litres, HOME_TANK.litres / 2, 'six real hours fills half the tank');
  equal(fillHomeTanks(half, 900), half, 'a backward clock loses no water or counted time');
  equal(fillHomeTanks(half, half.builds.at(-1).filled), half, 'the same clock moment cannot fill twice');
  const full = fillHomeTanks(JSON.parse(JSON.stringify(half)), 1000 + HOME_TANK.seconds);
  equal(full.builds.at(-1).litres, HOME_TANK.litres, 'a closed game and reload completes the twelve-hour fill');
  equal(fillHomeTanks(full, 1000 + 10 * HOME_TANK.seconds).builds.at(-1).litres, HOME_TANK.litres, 'water never passes full');
  const dry = {...home, well: {...home.well, pump: false}};
  const waited = fillHomeTanks(dry, 1000 + HOME_TANK.seconds);
  equal(waited.builds.at(-1).litres, 0, 'an empty tank without a pump waits harmlessly');
  equal(fillHomeTanks({...waited, well: home.well}, 1000 + HOME_TANK.seconds).builds.at(-1).litres, 0, 'fitting a pump cannot claim old disconnected time');
  check(tankWords(half, half.builds.at(-1)).endsWith('.') && tankWords(half, half.builds.at(-1)).includes('500'), 'F reads a whole sentence with the water amount');
  for (const well of [{...home.well, depth: -1}, {...home.well, water: Infinity}, {...home.well, depth: 0}, {...home.well, i: 20}])
    check(!readableHome({...home, well}), 'invalid or premature pumped wells are rejected');
  for (const litres of [-1, Infinity, HOME_TANK.litres + 1])
    check(!readableHome({...home, builds: home.builds.map(item => item.kind === 'tank' ? {...item, litres} : item)}), 'invalid tank amounts are rejected');
}

// Step 4B: persistent loot, one bed, the store and the carters' one-hour contract.
{
  const home = newHome('Loot', 1000), seed = 22;
  const raid = startHomeRaid(home, seed, false);
  raid.riders[0].health = 0; raid.riders[2].health = 0; raid.riders[1].fled = true;
  const won = finishHomeRaid(home, raid, 'won', seed);
  const wrecks = won.home.loot.filter(row => row.kind !== 'crate');
  equal(wrecks.map(row => row.kind), ['bike', 'buggy'], 'only wrecked raiders leave wrecks');
  equal(wrecks.map(row => row.position), [raid.riders[0], raid.riders[2]].map(row => ({...row.position, yaw: row.yaw})),
    'wrecks keep the exact place where each raider stopped');
  check(won.home.loot.length >= 3 && won.home.loot.length <= 4, 'a win leaves one or two crates beside the wrecks');
  equal(finishHomeRaid(home, raid, 'won', seed), won, 'seeded loot repeats exactly');
  equal(finishHomeRaid(won.home, won.raid, 'won', seed).home, won.home, 'a finished raid never pays twice');
  for (const outcome of ['lost', 'left']) equal(finishHomeRaid(home, raid, outcome, seed).home.loot, [], outcome + ' leaves nothing');
  equal(finishHomeRaid(home, {...raid, test: true}, 'won', seed).home.loot, [], 'the harmless lesson yields no loot');
  let loaded = won.home;
  for (const row of won.home.loot.slice(0, 3)) loaded = transferHomeLoad(loaded, {vehicle: 'flatbed', position: row.position, speedKmh: 0});
  equal(lootOnBed(loaded).length, 3, 'three taps put three pieces on the bed');
  const extra = {kind: 'crate', position: groundPoint(10, 10), worth: 4}; extra.position.yaw = 0;
  loaded = {...loaded, loot: [...loaded.loot, extra]};
  equal(transferHomeLoad(loaded, {vehicle: 'flatbed', position: extra.position, speedKmh: 0}), loaded, 'three pieces fill the bed');
  equal(transferHomeLoad(loaded, {vehicle: 'flatbed', position: HOME_LOAD_STACK, speedKmh: 0}), loaded, 'loot leaves no room for a building bundle');
  check(homeLoadKg(loaded) > 0 && readableHome(loaded), 'the carried loot has weight and survives validation');
  const shed = {kind: 'shed', i: 2, j: 8, turn: 0, stage: 4};
  loaded = {...loaded, builds: [shed]};
  const worth = lootOnBed(loaded).reduce((sum, row) => sum + row.worth, 0);
  const delivered = transferHomeLoad(loaded, {vehicle: 'flatbed', position: buildingDoor(shed), speedKmh: 0});
  equal([delivered.scrap, lootOnBed(delivered).length], [worth, 0], 'one shed tap stores the whole load at its full worth');
  check(shedWords({...delivered, eggs: 1}).includes('one egg and ' + worth + ' scrap'), 'the shed names eggs and scrap in one sentence');
  const sent = sendCarters(loaded, 1000), total = loaded.loot.reduce((sum, row) => sum + row.worth, 0);
  check(readableHome(sent), 'the carters and carried pieces survive save validation');
  equal(transferHomeLoad(sent, {vehicle: 'flatbed', position: buildingDoor(shed), speedKmh: 0}), sent, 'reserved loot cannot also be delivered by hand');
  equal(sendCarters(sent, 1100), sent, 'a second press cannot restart the carters');
  for (const now of [999, 1000, 4599]) equal(finishCarters(sent, now).home, sent, 'carters cannot finish early or on a backward clock');
  const returned = finishCarters(sent, 4600);
  equal(returned.receipt, {scrap: total - Math.floor(total / 5), pay: Math.floor(total / 5)}, 'the carters keep a fifth rounded down');
  equal([returned.home.scrap, returned.home.loot.length, returned.home.carters.began], [returned.receipt.scrap, 0, null], 'all loot is paid and the job ends');
  equal(finishCarters(returned.home, 9000).home, returned.home, 'completed carters cannot pay twice');
  for (const bad of [{...loaded, scrap: -1}, {...loaded, loot: [{...extra, worth: 99}]},
    {...loaded, carters: {began: Infinity}}, {...loaded, loot: [...loaded.loot, {...extra, position: 'bed'}]},
    {...loaded, loads: {...loaded.loads, coop: 'bed'}}]) check(!readableHome(bad), 'damaged version 6 loot is rejected');
  const {loot, scrap, carters, well: _well, ...older} = loaded;
  older.loads = {...older.loads}; delete older.loads.tank; delete older.loads.greenhouse; delete older.loads.hut;
  const legacy = {...older, version: 5, raids: {...older.raids, won: 7}, loads: {...older.loads, tower: 'bed'}};
  const bytes = JSON.stringify(legacy);
  check(readableHome(legacy), 'version 5 remains readable');
  const upgraded = upgradeHome(legacy);
  equal(JSON.stringify(legacy), bytes, 'loading version 5 does not mutate it');
  const {loot: freshLoot, scrap: freshScrap, carters: freshCarters, well: freshWell, ...kept} = upgraded;
  kept.loads = {...kept.loads}; delete kept.loads.tank; delete kept.loads.greenhouse; delete kept.loads.hut;
  equal(freshWell, null, 'the version 7 well starts unmarked');
  equal({...kept, version: 5}, legacy, 'version 6 preserves every version 5 field including raids and the tower load');
  equal([freshLoot, freshScrap, freshCarters], [[], 0, {began: null}], 'only the three new fields are added');
}

check(FEATURE_STATES['home-ground'] === 'dev', 'the ground is behind the development switch home-ground');

// ---- The place: flat, clear of roads, solids and other places, a short walk from Tin Town's gate. ----------------
{
  let low = Infinity, high = -Infinity, road = Infinity;
  const measured = homeBounds(null), width = (measured.i1 - measured.i0) * 2, depth = (measured.j1 - measured.j0) * 2;
  for (let x = 0; x <= width; x += 2) for (let z = 0; z <= depth; z += 2) {
    const h = scablandsSurfaceHeightAt(HOME_CORNER.x + x, HOME_CORNER.z + z);
    low = Math.min(low, h); high = Math.max(high, h);
    if (x % 4 === 0 && z % 4 === 0) road = Math.min(road, distanceToNet(HOME_CORNER.x + x, HOME_CORNER.z + z));
  }
  check(high - low < .8, 'the ground rises less than 0.8 m across its 40 m');
  check(road - 14 > 15, 'the ground is more than 15 m from the edge of any road');
  const clear = SCABLANDS_SOLIDS.every(solid => solid.x < HOME_CORNER.x - 15 || solid.x > HOME_CORNER.x + width + 15 ||
    solid.z < HOME_CORNER.z - 15 || solid.z > HOME_CORNER.z + depth + 15);
  check(clear, 'no solid of the land stands within 15 m of the ground');
  const gate = tinTownGateFor(LAND).gate;
  const walk = Math.hypot(HOME_CORNER.x + width - gate.x, HOME_CORNER.z - gate.z);
  check(walk < 60, 'the ground\'s nearest corner is less than 60 m from Tin Town\'s gate');
}

// ---- A small open land with only this part, and a way to step it. ----------------------------------------------
function openLand(world = newWorld({seed: 5, night: 2})) {
  return beginOpenLand({id: 'roam-test', steps: [{kind: 'roam'}], open: {world}});
}
const auntie = {id: 'auntie-solder', position: {x: 5980, y: 0, z: 10}};
function viewOf(fighter, keys = {}, extra = {}) {
  return {openRoam: true, homeGround: true, onFoot: !!fighter, fighter: fighter && {position: {x: fighter.x, y: 0, z: fighter.z}, yaw: fighter.yaw},
    carPosition: null, interact: false, people: [auntie], playerName: 'Gratian', jobEvents: [], homeKeys: keys, ...extra};
}
function run(open, view, seconds) {
  const events = [], requests = [];
  for (let t = 0; t < seconds - 1e-9; t += DT) {
    const out = stepOpenLand(open, view, DT, parts);
    open = out.open; events.push(...out.events); requests.push(...out.requests);
    view = {...view, jobEvents: []};
  }
  return {open, events, requests};
}
const cues = events => events.filter(event => event.type === 'homeCue').map(event => event.cue);
const homeOf = open => open.world.open.home;

// HOME-GROUND-FIX-B: prompts answer a press, progress survives a short release, and choices follow the work.
{
  const world = newWorld({seed: 5, night: 2});
  const land = home => openLand({...world, open: {...world.open, home}});
  const advance = (open, me, keys = {}, seconds = DT, extra = {}) => stepOpenLand(open, viewOf(me, keys, extra), seconds, parts);
  const ready = buildBox(giveHens(newHome('Clear words', 1000)), {i: 3, j: 3});
  const coop = {kind: 'coop', i: 2, j: 8, turn: 0, stage: 0};
  const marked = markBuild(ready, coop), me = {...groundPoint(2.5, 7), yaw: 0};
  let open = land({...marked, loads: {...marked.loads, coop: {i: coop.i, j: coop.j}}});
  open = advance(open, me).open;
  open.parts.home.kind = 'coop';
  let out = advance(open, me, {build: true}, 3);
  check(out.open.parts.home.outline.progress > .49 && out.open.parts.home.outline.progress < .51,
    'three seconds of hammering visibly fills half the stage');
  // The hand works on the nearest face of the actual staged coop. A panel
  // between the builder and that face interrupts even an almost finished hold.
  const blockingPanel = {kind: 'panel', i: 2, j: 7, axis: 'x'};
  for (const stage of [1, 2]) {
    const staged = {...marked, builds: [{...coop, stage}], loads: {...marked.loads, coop: {i: coop.i, j: coop.j}}};
    const from = {...groundPoint(2.5, 6.6), yaw: 0}, grid = createJobSolidGrid();
    const view = viewOf(from, {build: true, belt: true, hammer: true}, {walkingGrid: null});
    view.fighter.position.y = scablandsSurfaceHeightAt(from.x, from.z);
    const withPanel = (outing, panel) => {
      const current = homeOf(outing), home = {...current, pieces: [panel]};
      installHomeWalking(grid, home, {});
      return {...outing, world: {...outing.world, open: {...outing.world.open, home}}};
    };
    installHomeWalking(grid, staged, {});
    view.walkingGrid = grid.walking;
    let job = advance(land(staged), from).open;
    job.parts.home.kind = 'coop';
    const partial = stepOpenLand(job, view, 5, parts).open;
    equal(partial.parts.home.hammer?.seconds, 5, 'a clear hand can work stage ' + stage);
    const interrupted = stepOpenLand(withPanel(partial, blockingPanel), view, 2, parts).open;
    equal(homeOf(interrupted).builds[0].stage, stage, 'a standing panel blocks the next hammer stroke');
    equal(interrupted.parts.home.hammer, null, 'losing reach clears accumulated work');
    check(!interrupted.parts.home.canHammerBuild, 'the belt hides the blocked build action');
    const resumed = stepOpenLand(withPanel(interrupted, {...blockingPanel, down: true}), view, 6, parts).open;
    equal(homeOf(resumed).builds[0].stage, stage + 1, 'the hand can work above the fallen panel');
  }
  let brief = advance(open, me, {build: true}, .1);
  brief = advance(brief.open, me, {}, .1);
  equal(brief.open.parts.home.hammer.seconds, .1, 'even a brief first hold keeps its progress through a short release');
  const hud = worldHudModel({worldJob: {...out.open, open: out.open, job: {steps: [{kind: 'roam'}], stepIndex: 0}}});
  equal(hud.home.buildProgress, out.open.parts.home.outline.progress, 'the HUD exposes the same visible stage progress');
  out = advance(out.open, me, {}, 1.9);
  equal(out.open.parts.home.hammer.seconds, 3, 'a release under two seconds keeps the work');
  out = advance(out.open, me, {build: true}, 3);
  equal(homeOf(out.open).builds[0].stage, 1, 'resuming completes the same six-second stage');
  out = advance(out.open, me, {build: true}, 3);
  out = advance(out.open, me, {}, 2.1);
  equal(out.open.parts.home.hammer, null, 'a longer release clears unfinished stage progress');

  open = advance(land(marked), {...groundPoint(16, 16), yaw: 0}).open;
  open.parts.home.kind = 'coop';
  out = advance(open, {...groundPoint(16, 16), yaw: 0});
  check(!out.open.parts.home.prompt.includes(HOME_WORDS.buildExists), 'a distant mark never scolds without a B press');
  out = advance(out.open, {...groundPoint(16, 16), yaw: 0}, {build: true});
  equal(out.open.parts.home.prompt, 'Coop: ' + HOME_WORDS.buildExists, 'a refused B press explains the existing mark');
  out = advance(out.open, {...groundPoint(16, 16), yaw: 0}, {build: true}, 1);
  equal(out.open.parts.home.prompt, 'Coop: ' + HOME_WORDS.buildExists, 'holding B at the same refused outline leaves time to read the sentence');
  out = advance(out.open, {...groundPoint(14, 16), yaw: 0}, {build: true});
  check(!out.open.parts.home.prompt.includes(HOME_WORDS.buildExists), 'moving a held B to another outline does not trigger another refusal');
  out = advance(out.open, {...groundPoint(16, 16), yaw: 0});
  check(!out.open.parts.home.prompt.includes(HOME_WORDS.buildExists), 'the refusal ends when B is released');

  const bedMe = {...groundPoint(15, 12), yaw: 0};
  open = advance(land(ready), bedMe).open; open.parts.home.kind = 'bed';
  out = advance(open, bedMe, {build: true}, 2.6);
  equal(homeOf(out.open).beds.length, 1, 'the garden bed succeeds');
  out = advance(out.open, bedMe, {}, .1);
  out.open.parts.home.kind = 'coop';
  out = advance(out.open, bedMe, {build: true}, .1);
  check(!cues(out.events).includes(HOME_CUES.refused), 'a successful build has a full second free of refusal cues');
  check(![HOME_WORDS.onTop, HOME_WORDS.buildExists].some(text => out.open.parts.home.prompt.includes(text)), 'a successful build has no refusal sentence in its first second');

  const choices = home => {
    let outing = advance(land(home), me).open;
    const kinds = new Set();
    for (let n = 0; n < 16; n++) {
      outing = advance(outing, me, {piece: true}).open; kinds.add(outing.parts.home.kind);
      const kind = outing.parts.home.kind;
      if (HOME_BUILDS[kind]) {
        const name = HOME_BUILDS[kind].name;
        check(outing.parts.home.prompt.startsWith(name[0].toUpperCase() + name.slice(1) + ': '), 'G names the selected ' + kind);
      }
      outing = advance(outing, me).open;
    }
    return kinds;
  };
  let kinds = choices(ready);
  check(kinds.has('coop') && kinds.has('shed') && !kinds.has('tower') && !kinds.has('hut') && !kinds.has('well'),
    'nest boxes offer only the coop and shed as first buildings');
  let firstCoop = markBuild(ready, coop);
  firstCoop = {...firstCoop, loads: {...firstCoop.loads, coop: {i: coop.i, j: coop.j}}};
  for (let n = 0; n < 4; n++) firstCoop = raiseBuild(firstCoop, coop);
  kinds = choices(firstCoop);
  check(kinds.has('tower') && !kinds.has('well') && !kinds.has('greenhouse') && !kinds.has('hut'),
    'a finished coop offers the tower before the later steps');
  const tower = {...firstCoop, builds: [...firstCoop.builds, {kind: 'tower', i: 13, j: 7, turn: 0, stage: 4}]};
  check(choices(tower).has('well') && !choices(tower).has('tank'), 'the tower opens the well, and the pump still gates the tank');
  const pumped = {...tower, well: {i: 15, j: 12, depth: 10, water: 10, pump: true}};
  check(choices(pumped).has('tank') && !choices(pumped).has('bed'), 'the pump opens the tank before garden beds');
  const tank = {kind: 'tank', i: 15, j: 14, turn: 0, stage: 4, litres: 1, filled: 1000};
  const watered = {...pumped, builds: [...pumped.builds, tank]};
  check(choices(watered).has('bed') && !choices(watered).has('greenhouse'), 'a tank opens beds before the greenhouse');
  const planted = {...watered, beds: [{i: 13, j: 15, turn: 0, crop: 'spinach', grown: 0}]};
  check(choices(planted).has('greenhouse') && !choices(planted).has('hut'), 'a bed opens the greenhouse before huts');
  const glass = {kind: 'greenhouse', i: 2, j: 14, turn: 0, stage: 0};
  let settled = markBuild(planted, glass);
  settled = {...settled, loads: {...settled.loads, greenhouse: {i: glass.i, j: glass.j}}};
  for (let n = 0; n < 4; n++) settled = raiseBuild(settled, glass);
  check(choices(settled).has('hut'), 'a greenhouse opens the next step with huts');

  const panel = {kind: 'panel', i: 2, j: 8, axis: 'x', down: true};
  for (const metres of [3, 4, 5]) {
    const at = pieceInLand(panel), walker = {x: at.x, z: at.z - metres, yaw: 0};
    out = advance(land({...ready, pieces: [panel]}), walker, {build: true});
    check(!homeOf(out.open).pieces[0].down, 'a hammer tap stands a panel up from ' + metres + ' metres');
  }
  const away = advance(land(planted), null, {}, DT, {homeClock: 1000 + 14 * 3600});
  const news = boardLines(away.open.parts.home.opened, homeOf(away.open));
  check(news.some(line => line.includes('tank filled while you were gone')), 'arrival news names the newly full tank');
  check(news.some(line => line.includes('spinach ripened while you were gone')), 'arrival news names the newly ripe crop');
  const crowded = boardLines({news: ['The latest raid ended.', 'The previous job ended.', 'The latest raid ended.'],
    ...away.open.parts.home.opened}, {...settled, eggs: 0, scrap: 0, moreSeeds: true});
  check(crowded.length <= 5 && new Set(crowded).size === crowded.length, 'even a busy news board has at most five distinct lines');
  equal(crowded[0], 'The latest raid ended.', 'the latest event leads the board');
  check(!crowded.some(line => /0 portions|no eggs|empty|0 scrap/.test(line)), 'news leaves empty stores out');
  // The full stop inside a control's own name ends no sentence, so a line that names a control is kept whole.
  equal(shortBoardLines(['A white kiosk sells water. Press ' + controlKey('play', 'interact') + ' there to buy a bottle.']).map(line => formatControlText(line)),
    ['A white kiosk sells water.', 'Press F there to buy a bottle.'], 'a board line that names a control is not cut inside the name');
  const sameVisit = advance(away.open, null, {}, 1);
  equal(boardLines(sameVisit.open.parts.home.opened, homeOf(sameVisit.open)).filter(line => line.includes('while you were gone')), news.filter(line => line.includes('while you were gone')),
    'arrival news remains stable while he reads it');
}

// Shed words and machine guidance remain read-only and short.
{
  const world = newWorld({seed: 5, night: 2});
  const shed = {kind: 'shed', i: 2, j: 8, turn: 0, stage: 4};
  let home = {...newHome('Lunch', 1000), builds: [shed]};
  home = {...home, foods: {...home.foods, firePeppers: 1}, scrap: 4};
  let open = openLand({...world, open: {...world.open, home}});
  const me = {...buildingDoor(shed), yaw: Math.PI};
  let out = stepOpenLand(open, viewOf(me, {}, {interact: true}), DT, parts);
  check(out.requests.some(row => row.text?.includes(HOME_WORDS.eatingKeys)), 'the first packed lunch teaches the eating keys');
  out = stepOpenLand(out.open, viewOf(me), DT, parts);
  out = stepOpenLand(out.open, viewOf(me, {}, {interact: true}), DT, parts);
  const read = out.requests.find(row => row.type === 'say' && row.text?.startsWith('Your shed'));
  check(read?.text && !read.text.includes(HOME_WORDS.eatingKeys) && read.text.split('.').filter(Boolean).length === 2,
    'a later shed visit has just the store sentence and lunch sentence');
  check(!read.text.includes('0 portions') && !read.text.includes('0 eggs'), 'the shed omits empty goods');
  for (const vehicle of ['flatbed', 'drill', 'excavator']) {
    const gate = tinTownGateFor(LAND).gate, fighter = {...NIGHT_2_SITES.hearthFront.position, yaw: 0};
    const car = {x: gate.x + 20, z: gate.z + 26};
    const course = {groundAt: () => car};
    const state = {fighter, onFoot: true, arena: {mode: 'world-job', worldJob: {
      definition: {id: 'open-roam', vehicle}, open: {parts: {home: {on: true}}}, job: {steps: [{kind: 'roam'}], stepIndex: 0},
    }}};
    const snapshot = JSON.stringify(state), arrow = footCarDirection(course, state);
    const degrees = (x, z) => Math.round(Math.atan2(x - fighter.x, z - fighter.z) * 180 / Math.PI);
    equal(arrow.angle, degrees(gate.x, gate.z), vehicle + ' points through the gate from inside Tin Town');
    equal(JSON.stringify(state), snapshot, 'drawing the truck arrow changes no rules');
    state.fighter = {x: gate.x, z: gate.z + 2, yaw: 0};
    equal(footCarDirection(course, state).angle, Math.round(Math.atan2(car.x - state.fighter.x, car.z - state.fighter.z) * 180 / Math.PI),
      'outside the gate the arrow points to the truck');
    state.arena.worldJob.open.parts.home.on = false; state.fighter = fighter;
    equal(footCarDirection(course, state).angle, degrees(car.x, car.z), 'the disabled home feature keeps the ordinary car arrow');
  }
}

const given = () => {
  let open = openLand();
  open = run(open, viewOf({x: 5980, z: 11, yaw: 0}, {}, {interact: true}), DT).open;
  return run(open, viewOf({x: 5980, z: 11, yaw: 0}, {}, {jobEvents: [{type: 'talkChoice', id: 'take', scene: HOME_OFFER_ID}]}), DT).open;
};

// HOME-GROUND-FIX-A: the conditions found during the drive, with real solids and held keys.
{
  const seed = 42, world = newWorld({seed, night: 4});
  const gate = {kind: 'gate', i: 8, j: 0, axis: 'x'};
  const hut = {kind: 'hut', i: 1, j: 2, turn: 0, stage: 4};
  const home = {...newHome('Regression', 1000), pieces: [gate], builds: [hut],
    folk: [{id: 'slack', hut: {i: 1, j: 2}, arrived: false}]};
  const homeWorld = {...world, open: {...world.open, home}};
  const grid = createJobSolidGrid();
  grid.setOpenSolids('home-ground', homeSolids(home, {gateOpen: true, heightAt: scablandsSurfaceHeightAt}));
  const start = groundPoint(3, 1);
  let people = {...peoplePart.begin(), cast: [{id: 'slack', figure: 'tin-child',
    position: {...start, y: scablandsSurfaceHeightAt(start.x, start.z)}, yaw: 0, task: 'stand', distance: 0, radius: .2, height: 1.2,
    homeLeg: 2}]};
  let arrived = false;
  for (let tick = 0; tick < 1200 && !arrived; tick++) {
    grid.setPeople(people.cast.filter(person => person.id === 'slack'));
    const out = peoplePart.step(people, {world: homeWorld, seed, seconds: tick / 10,
      view: {openRoam: true, homeGround: true, partOfDay: 'day', peopleGrid: grid}}, .1);
    people = out.state;
    arrived = out.events.some(event => event.type === 'homeFolkArrived' && event.id === 'slack');
  }
  check(arrived, 'Slack routes around the solid back and sides to the far-facing hut door');
  check(Math.hypot(people.cast.find(row => row.id === 'slack').position.x - buildingDoor(hut).x,
    people.cast.find(row => row.id === 'slack').position.z - buildingDoor(hut).z) < 1, 'arrival is at the door');

  const crewHome = {...home, folk: [], builds: [{...hut, stage: 3}], loads: {...home.loads, hut: {i: 1, j: 2}},
    crew: {job: {kind: 'hut', i: 1, j: 2}, began: 1000, done: 1350}};
  let builders = stepOpenLand(openLand({...world, open: {...world.open, home: crewHome}}), viewOf(groundPoint(18, 18)), 0, parts).open;
  const crewGrid = createJobSolidGrid();
  crewGrid.setOpenSolids('home-ground', homeSolids(crewHome, {gateOpen: true, heightAt: scablandsSurfaceHeightAt}));
  for (let tick = 0; tick < 600; tick++) {
    builders = stepOpenLand(builders, viewOf(groundPoint(18, 18)), .1, parts).open;
    for (const person of builders.parts.home.crewPeople)
      check(!pushOutOfSolids(person.x, person.z, .25, crewGrid, scablandsSurfaceHeightAt(person.x, person.z)).hit,
        'the crew walks around the hut walls to its far-facing door');
  }
  check(builders.parts.home.crewPeople.every(person => person.working), 'both builders reach the far-facing hut door');

  const well = {i: 12, j: 12, depth: 10, water: 10, pump: false};
  for (const kind of ['panel', 'gate', 'box', 'coop', 'shed', 'tower', 'tank', 'bed', 'greenhouse', 'hut']) {
    const record = {...home, folk: [], well};
    const at = wellInLand(well), foot = {...at, z: at.z - 1.6, yaw: 0};
    let open = stepOpenLand(openLand({...world, open: {...world.open, home: record}}), viewOf(foot), 0, parts).open;
    open.parts.home.kind = kind;
    const prompt = stepOpenLand(open, viewOf(foot), 0, parts);
    check(prompt.open.parts.home.prompt.includes('Hold B'), kind + ' shows the pump hint before pressing B');
    const pumped = run(prompt.open, viewOf(foot, {build: true}), 6.2);
    check(homeOf(pumped.open).well.pump, 'B fits the pump while holding ' + kind);
  }
  const ordersAt = orderBoardSpot(gate);
  const view = viewOf({...ordersAt, yaw: 0});
  let out = stepOpenLand(openLand(homeWorld), view, 0, parts);
  out = stepOpenLand(out.open, view, 30, parts);
  equal(out.open.parts.home.board?.lines.length, 3, 'all three orders stay visible at zero eggs after the news timeout');
  const due = {...home, folk: [], builds: [{kind: 'coop', i: 3, j: 7, turn: 0, stage: 4}],
    boxes: coopBoxes({builds: [{kind: 'coop', i: 3, j: 7, turn: 0, stage: 4}]}).map(cell => ({...cell, eggs: 0})),
    raids: {...home.raids, sittings: 4, testDone: true, nextDue: 0}};
  out = stepOpenLand(openLand({...world, open: {...world.open, home: due}}), viewOf(groundPoint(10, 10), {}, {partOfDay: 'day'}), 0, parts);
  out = stepOpenLand(out.open, viewOf(groundPoint(10, 10), {}, {partOfDay: 'dusk'}), .1, parts);
  // RAID-AND-RACE-SIGNALS: the call names the side the riders come from, and the marker stands where they come in.
  const calledSide = HOME_SIDES[out.open.parts.home.raid.side];
  check(out.requests.some(row => row.text === `The Rats are coming from the ${calledSide}, so meet them at the ${calledSide} fence.` &&
    row.urgent === true), 'a coop without a tower calls him to the fence on the riders\' side');
  const raidMarker = out.requests.find(row => row.type === 'marker' && row.place);
  check(raidMarker && Math.hypot(raidMarker.place.x - out.open.parts.home.raid.entry.x, raidMarker.place.z - out.open.parts.home.raid.entry.z) < 1e-9,
    'the marker stands where the riders come in');
}


// The name form gives each kind of name its own instruction, and marks the HUD only while a build tool is held.
{
  const record = {...newHome('G-Town'), hens: [{name: 'Clover', breed: 'tin-town-brown', due: 120}]};
  const home = {on: true, naming: true, namingKey: 'hen-0', namingHen: 0, tool: 'hammer'};
  const worldJob = {open: {parts: {home}, world: {open: {home: record}}}};
  const model = () => worldHudModel({worldJob}).home;
  equal(model().nameHint, 'Type a name and press Enter.', 'a hen name asks only for typing and Enter');
  check(model().building, 'the HUD knows the hammer is in his hands');
  home.namingHen = null; home.namingKey = 'ground'; home.tool = 'wrench';
  check(model().nameHint.includes('Press F at the board') && model().building, 'the ground keeps its board hint and the wrench hides the weapon panel too');
  home.tool = null;
  check(!model().building, 'putting away the tool restores the weapon panel');
}

// The belt keeps building tied to the hammer and its use input.
{
  const world = newWorld({seed: 5, night: 2});
  const well = {i: 12, j: 12, depth: 10, water: 10, pump: false};
  const home = {...newHome('Belt building'), well};
  const at = wellInLand(well), foot = {...at, z: at.z - 1.6, yaw: 0};
  let outing = openLand({...world, open: {...world.open, home}});
  const action = (open, fighter, selected) => footActionPresentation({onFoot: true, fighter,
    footWeapons: {belt: {}, selected}, arena: {worldJob: {open, job: {steps: [{kind: 'roam'}], stepIndex: 0}}}}).text;
  outing = run(outing, viewOf(foot, {belt: true, fire: true}), 6.2).open;
  check(!homeOf(outing).well.pump, 'empty-handed use cannot fit the pump');
  equal(action(outing, foot, null), 'DRAW THE HAMMER TO BUILD', 'the action line names a stowed hammer at the well');
  outing = run(outing, viewOf(foot, {belt: true, hammer: true}), DT).open;
  equal(outing.parts.home.tool, 'hammer', 'drawn hammer is ready before use');
  equal(action(outing, foot, 'hammer'), 'HOLD FIRE TO BUILD', 'fire is shown while the hammer can build');
  const away = {...foot, x: foot.x + 100};
  const awayOuting = run(outing, viewOf(away, {belt: true, hammer: true}), DT).open;
  equal(action(awayOuting, away, 'hammer'), '', 'a hammer far from Home Ground gives no action line');
  check(!homeOf(outing).well.pump, 'drawing alone does not fit the pump');
  const fitted = run(outing, viewOf(foot, {belt: true, hammer: true, build: true}), 6.2);
  check(homeOf(fitted.open).well.pump, 'using the held hammer fits the pump');
  check(cues(fitted.events).includes(HOME_CUES.hammer), 'using the hammer plays the building cue');
  const atFinishedWell = run(fitted.open, viewOf(foot, {belt: true, hammer: true}), DT).open;
  equal(action(atFinishedWell, foot, 'hammer'), '', 'a finished pump gives no action line');
}

// ---- The switch off: nothing is read, written or asked to be drawn. ---------------------------------------------
{
  let open = openLand();
  const record = JSON.stringify(open.world.open);
  const view = {...viewOf({x: 5920, z: 120, yaw: 0}, {build: true, view: true, burst: true, forward: true}), homeGround: undefined};
  const out = run(open, view, 1);
  equal(out.events, [], 'with the switch off the ground raises no event');
  equal(out.requests, [], 'with the switch off the ground asks for nothing');
  equal(JSON.stringify(out.open.world.open), record, 'with the switch off the open record is unchanged');
  check(out.open.parts.home?.on !== true, 'with the switch off the drawing has nothing to draw');
  // Even a saved ground is not read: the part does not look at it while its switch is off.
  const withHome = {...open.world, open: {...open.world.open, home: build(newHome('Kept'), {kind: 'panel', i: 3, j: 3, axis: 'x'})}};
  const kept = run(openLand(withHome), view, .5);
  equal(kept.requests, [], 'with the switch off a saved ground stands no solids and asks for nothing');
}

// ---- Auntie Solder gives him the ground. ------------------------------------------------------------------------
{
  let open = openLand();
  let out = run(open, viewOf({x: 5915, z: 110, yaw: 0}), DT);
  equal(out.open.parts.home.prompt, HOME_WORDS.askAuntie, 'at the bare ground before the talk he is told to ask Auntie Solder');
  out = run(out.open, viewOf({x: 5980, z: 11, yaw: 0}, {}, {interact: true}), DT);
  const talk = out.requests.find(request => request.type === 'talk');
  check(talk?.id === HOME_OFFER_ID && talk.speaker === 'auntie-solder' && talk.threadPriority === true,
    'pressing F beside Auntie Solder opens her one talk about the ground');
  check(homeOf(out.open) === undefined, 'the ground is not his before he answers');
  out = run(out.open, viewOf({x: 5980, z: 11, yaw: 0}, {}, {jobEvents: [{type: 'talkChoice', id: 'take', scene: HOME_OFFER_ID}]}), DT);
  equal(homeOf(out.open), newHome(defaultHomeName('Gratian')), 'his answer gives him the ground under his own name');
  check(out.requests.some(request => request.type === 'marker' && request.place), 'the ground is marked for him');
  check(out.requests.some(request => request.type === 'say' && request.text === HOME_WORDS.given), 'he is told where the panels are');
}

// ---- Placing by hand: three seconds of the build key, at the outline in front of him. ---------------------------
const standAt = (i, j, yaw = Math.PI) => ({...groundPoint(i, j), yaw});
{
  let open = given();
  // He stands 1.6 m south of the line j = 5, facing north: the panel runs east and west across his way.
  const me = {...groundPoint(6.5, 5.8), yaw: Math.PI};
  const expected = slotInFront('panel', me, me.yaw);
  equal(expected, {kind: 'panel', i: 6, j: 5, axis: 'x'}, 'the outline stands across the way he faces, on the 2 m grid');
  // HOME-GROUND-2 (the drive of step 1, item 4): the outline is shown only once he has pressed B.
  let out = run(open, viewOf(me), DT);
  equal(out.open.parts.home.outline, null, 'standing on his ground he sees no outline until he presses B');
  equal(out.open.parts.home.prompt, HOME_WORDS.startBuild, 'the sentence tells him that B builds');
  out = run(out.open, viewOf(me, {build: true}), DT);
  out = run(out.open, viewOf(me), DT);
  equal(out.open.parts.home.outline.mode, 'build', 'after one press of B the outline is ready to build on clear ground');
  check(out.open.parts.home.prompt.includes('Hold B'), 'the sentence tells him to hold B');
  out = run(out.open, viewOf(me, {build: true}), 2);
  equal(homeOf(out.open).pieces, [], 'two seconds of hammering do not raise a panel');
  check(out.open.parts.home.outline.progress > .6 && out.open.parts.home.outline.progress < .7, 'the outline fills as he hammers');
  out = run(out.open, viewOf(me), DT);
  equal(out.open.parts.home.outline.progress, 0, 'letting go of B starts the hammering again');
  out = run(out.open, viewOf(me, {build: true}), 3.05);
  equal(homeOf(out.open).pieces, [expected], 'three seconds of holding B hammer the panel up where the outline stood');
  const heard = cues(out.events);
  check(heard.filter(cue => cue === HOME_CUES.hammer).length >= 5 && heard.includes(HOME_CUES.up), 'each strike and the panel going up have their cues');
  equal(panelsLeft(homeOf(out.open)), HOME_PANELS - 1, 'one panel fewer is carried');
  // Turning a quarter: R turns the outline to run north and south.
  out = run(out.open, viewOf({...groundPoint(9.5, 6.3), yaw: Math.PI}, {turn: true}), DT);
  equal(out.open.parts.home.outline.piece.axis, 'z', 'R turns the piece a quarter');
  out = run(out.open, viewOf({...groundPoint(9.5, 6.3), yaw: Math.PI}, {turn: true}), DT);
  equal(out.open.parts.home.outline.piece.axis, 'z', 'holding R does not keep turning it');

  out = run(out.open, viewOf(me), DT);
  out = run(out.open, viewOf(me, {turn: true}), DT);
  equal(out.open.parts.home.outline.piece.axis, 'x', 'a second press turns it back');
  // Lifting: the panel he faces is offered, and one press of B picks it up, free.
  out = run(out.open, viewOf(me), DT);
  equal(out.open.parts.home.outline.mode, 'lift', 'facing a panel offers to pick it up');
  equal(out.open.parts.home.prompt, 'Press B to pick up this tin panel.', 'the sentence says so');
  out = run(out.open, viewOf(me, {build: true}), DT);
  equal(homeOf(out.open).pieces, [], 'one press of B picks the panel up');
  check(cues(out.events).includes(HOME_CUES.lift), 'picking up has its cue');
  equal(panelsLeft(homeOf(out.open)), HOME_PANELS, 'the panel is back in his hands');
  out = run(out.open, viewOf(me, {build: true}), .5);
  equal(homeOf(out.open).pieces, [], 'the same press does not hammer the panel back up at once');
}

// ---- Refusing, with a plain sentence for each. ------------------------------------------------------------------
{
  const home = newHome('Test');
  equal(refusal(home, {kind: 'panel', i: 20, j: 3, axis: 'x'}), 'offGround', 'a panel off the ground is refused');
  equal(refusal(home, {kind: 'panel', i: -1, j: 3, axis: 'x'}), 'offGround', 'a panel west of the ground is refused');
  equal(refusal(home, {kind: 'gate', i: 6, j: 6, axis: 'x'}), 'gateEdge', 'the gate must hang in the outside fence');
  const one = build(home, {kind: 'panel', i: 4, j: 0, axis: 'x'});
  equal(refusal(one, {kind: 'gate', i: 3, j: 0, axis: 'x'}), 'onTop', 'the gate cannot stand on top of a panel');
  // The gate hangs in the north fence from node 8 to node 12; its lane runs south from there to the far fence.
  const gated = build(home, {kind: 'gate', i: 8, j: 0, axis: 'x'});
  equal(gated.pieces.length, 1, 'the gate hangs in the north fence');
  equal(refusal(gated, {kind: 'panel', i: 9, j: 5, axis: 'x'}), 'lane', 'a panel across the lane is refused');
  equal(refusal(gated, {kind: 'panel', i: 10, j: 12, axis: 'z'}), 'lane', 'a panel standing in the middle of the lane is refused');
  equal(refusal(gated, {kind: 'panel', i: 8, j: 5, axis: 'z'}), null, 'a panel along the lane\'s side is allowed');
  equal(refusal(gated, {kind: 'panel', i: 9, j: homeBounds(gated).j1, axis: 'x'}), null, 'the far fence may close the lane\'s end');
  equal(refusal(gated, {kind: 'panel', i: 2, j: 5, axis: 'x'}), null, 'a panel beside the lane is allowed');
  const blocked = build(home, {kind: 'panel', i: 9, j: 5, axis: 'x'});
  equal(refusal(blocked, {kind: 'gate', i: 8, j: 0, axis: 'x'}), 'gateLane', 'a gate whose lane a panel crosses is refused');
  equal(refusal(gated, {kind: 'gate', i: 0, j: 4, axis: 'z'}), 'noGate', 'he has one gate');
  equal(refusal(gated, {kind: 'panel', i: 9, j: 0, axis: 'x'}), 'onTop', 'nothing stands on the gate');
  for (const reason of ['offGround', 'gateEdge', 'onTop', 'lane', 'gateLane', 'noPanels', 'noGate'])
    check(/^[A-Z].*\.$/.test(HOME_WORDS[reason]) && !HOME_WORDS[reason].includes('â€”'), 'the refusal "' + reason + '" is a plain sentence');
  let full = newHome('Full');
  for (let n = 0; n < HOME_PANELS; n++) full = build(full, {kind: 'panel', i: n % 20, j: 1 + Math.floor(n / 20) * 2, axis: 'x'});
  equal(refusal(full, {kind: 'panel', i: 0, j: 10, axis: 'x'}), 'noPanels', 'with no panels left another is refused');
  equal(outlineFor(gated, {kind: 'panel', i: 9, j: 0, axis: 'x'}).mode, 'lift', 'a panel aimed at the gate offers to take it down');

  // In play: the red outline says why, and pressing B is answered with its cue and nothing built.
  let open = given();
  open = {...open, world: applyEffects(open.world, {id: 'home-ground/test', effects: [{type: 'home', record: gated}]}).world};
  const me = {...groundPoint(10.5, 5.8), yaw: Math.PI};
  let out = run(open, viewOf(me, {build: true}), DT);
  equal(out.open.parts.home.prompt, HOME_WORDS.lane, 'a refused B press explains why in a sentence');
  out = run(out.open, viewOf(me), DT);
  equal(out.open.parts.home.outline.mode, 'refused', 'the outline across the lane turns red');
  equal(out.open.parts.home.prompt, 'Tin panel: ' + HOME_WORDS.buildClear, 'releasing B offers the next action instead of a refusal');
  out = run(out.open, viewOf(me, {build: true}), 3.5);
  equal(homeOf(out.open).pieces.length, 1, 'holding B on a red outline builds nothing');
  check(cues(out.events).includes(HOME_CUES.refused), 'the refusal has its cue');
}

// ---- The gate, the name, the board and the solids. --------------------------------------------------------------
{
  let open = given();
  const me = {...groundPoint(10, .8), yaw: Math.PI};
  let out = run(open, viewOf(me, {piece: true}), DT);
  equal(out.open.parts.home.kind, 'gate', 'G changes the piece to the gate');
  equal(out.open.parts.home.outline.piece, {kind: 'gate', i: 8, j: 0, axis: 'x'}, 'the gate\'s outline stands centred in front of him');
  out = run(out.open, viewOf(me, {build: true}), 4.05);
  equal(homeOf(out.open).pieces, [{kind: 'gate', i: 8, j: 0, axis: 'x'}], 'four seconds of hammering hang the gate');
  check(cues(out.events).includes(HOME_CUES.gate), 'hanging the gate has its cue');
  check(out.open.parts.home.naming && out.open.parts.home.kind === 'panel', 'hanging the gate asks for a name and puts a panel back in his hands');
  out = run(out.open, viewOf(me, {}, {homeName: {name: '  G-Town '}}), DT);
  equal(homeOf(out.open).name, 'G-Town', 'the name he types is on the record');
  check(!out.open.parts.home.naming, 'the name box closes');
  equal([cleanHomeName(''), cleanHomeName('x'.repeat(25)), cleanHomeName('<b>')], [null, null, null], 'an empty, long or odd name is refused');
  // Every player name the game allows (progression.js: up to 24 characters that are not control characters) gives a
  // starting name the record can hold.
  for (const player of ['Gratian', 'Abcdefghijklmnop', 'Kyle_B', 'Dad (Kyle)', 'x'.repeat(24), '   ', '***', 'ZoÃ« 2', 'abcdefghijklmn' + String.fromCodePoint(0x1D400) + 'x',
    String.fromCodePoint(0x1D400).repeat(12), '', null])
    check(readableHome(newHome(defaultHomeName(player))), 'the player name ' + JSON.stringify(player) + ' gives a name the ground can keep');
  equal([defaultHomeName('Kyle_B'), defaultHomeName('***')], ["KyleB's Ground", 'My Ground'], 'odd marks are left out of the starting name');
  // At the board he can rename it.
  const board = boardSpot(homeOf(out.open).pieces[0]);
  out = run(out.open, viewOf({x: board.x, z: board.z, yaw: 0}, {}, {interact: true}), DT);
  check(out.open.parts.home.naming, 'F at the board opens the name box again');
  out = run(out.open, viewOf({x: board.x, z: board.z, yaw: 0}, {}, {homeName: {cancel: true}}), DT);
  check(!out.open.parts.home.naming && homeOf(out.open).name === 'G-Town', 'Escape keeps the name');

  // Solids: a panel is a thin wall; the gate's posts always, its leaves only while it is shut.
  const record = build(homeOf(out.open), {kind: 'panel', i: 3, j: 0, axis: 'x'});
  const shut = homeSolids(record, {gateOpen: false, heightAt: scablandsSurfaceHeightAt});
  const open2 = homeSolids(record, {gateOpen: true, heightAt: scablandsSurfaceHeightAt});
  equal(shut.length - open2.length, 1, 'the open gate takes away only its leaves');
  const panel = shut.find(row => row.id.startsWith('home/panel'));
  const at = pieceInLand({kind: 'panel', i: 3, j: 0, axis: 'x'});
  check(Math.abs(panel.x - at.x) < 1e-9 && panel.halfX === 1 && panel.height >= 1.8, 'the panel\'s solid is where it is drawn, 2 m long');
  const grid = createJobSolidGrid(SOLID_GRID);
  grid.setOpenSolids('home-ground', shut);
  const near = grid.near(at.x - .5, at.z - 2, at.x + .5, at.z + 2, 1).map(row => row.id);
  check(near.includes(panel.id), 'the job\'s collision grid holds the fence for walkers and cars');
  // In play the part stands the solids, and stands them again when the gate opens for him.
  out = run(out.open, viewOf({...groundPoint(10, 6), yaw: 0}), DT);
  const requests = run(out.open, viewOf({...groundPoint(10, 1.5), yaw: 0}), DT).requests.filter(request => request.type === 'solids');
  check(requests.length === 1 && requests[0].id === 'home-ground' && requests[0].solids.length === 2, 'the gate opens as he comes to it');
}

// ---- Marks made from above, built on the ground. ----------------------------------------------------------------
{
  let open = given();
  const me = {...groundPoint(4, 4), yaw: Math.PI};
  let out = run(open, viewOf(me, {view: true}), DT);
  check(out.open.parts.home.above && cues(out.events).includes(HOME_CUES.viewUp), 'V lifts the view straight above the ground');
  equal(out.open.parts.home.abovePrompt?.kind, 'mark', 'the view offers the mark controls while the outline is clear');
  equal(out.open.parts.home.prompt, HOME_WORDS.aboveHelp, 'the keyboard still shows the original instructions');
  const start = out.open.parts.home.cursor;
  out = run(out.open, viewOf(me, {view: true, turnRight: true}), 1);
  check(out.open.parts.home.cursor.a > start.a + 4, 'D moves the outline east from above');
  out = run(out.open, viewOf(me, {build: true}), DT);
  const mark = out.open.parts.home.outline.piece;
  equal(homeOf(out.open).marks, [mark], 'B marks where the piece will go');
  equal(out.open.parts.home.abovePrompt?.kind, 'clear', 'the view offers to clear a mark under the outline');
  equal(homeOf(out.open).pieces, [], 'nothing is built from above');
  check(cues(out.events).includes(HOME_CUES.mark), 'a mark has its cue');
  out = run(out.open, viewOf(me, {view: true}), DT);
  check(!out.open.parts.home.above && cues(out.events).includes(HOME_CUES.viewDown), 'V again brings the view back down');
  equal(homeOf(out.open).marks, [mark], 'the mark stays on the ground');
  // Down on the ground, the outline in front of him takes the mark, and hammering it builds it and clears the mark.
  const on = pieceInLand(mark);
  const there = {x: on.x, z: on.z + 1.4, yaw: Math.PI};
  out = run(out.open, viewOf(there), DT);
  equal(out.open.parts.home.outline.piece, mark, 'the outline settles on his mark');
  check(out.open.parts.home.outline.marked && out.open.parts.home.prompt.startsWith('Hold B to hammer up the tin panel you marked'), 'and says it is his mark');
  out = run(out.open, viewOf(there, {build: true}), 3.05);
  equal([homeOf(out.open).pieces, homeOf(out.open).marks], [[mark], []], 'building the mark clears it');
  // A mark can be cleared from above.
  let record = toggleMark(newHome('M'), {kind: 'panel', i: 1, j: 1, axis: 'x'});
  record = toggleMark(record, {kind: 'panel', i: 1, j: 1, axis: 'x'});
  equal(record.marks, [], 'B on a mark from above clears it');
  // The camera's pose is a pure reading of the lift.
  const foot = {position: {x: 0, y: 2, z: 0}, target: {x: 0, y: 2, z: 8}, fov: 72};
  equal(homeCameraPose(foot, 0), foot, 'with no lift the camera is the walker\'s own');
  const top = homeCameraPose(foot, 1, 1);
  check(top.position.y > 50 && Math.abs(top.position.x - top.target.x) < 1e-9, 'fully lifted the camera looks straight down');
  check(stepHomeLift(0, true, .35) > .4 && stepHomeLift(.5, false, 1) === 0, 'the lift rises and falls in under a second');
}

// ---- Sprint and the burst. --------------------------------------------------------------------------------------
{
  let open = given();
  const me = {x: 5800, z: 300, yaw: 0};
  let out = run(open, viewOf(me, {forward: true, sprint: true}), .2);
  check(cues(out.events).includes(HOME_CUES.sprint), 'the sprint has its cue');
  check(!out.open.parts.home.burst.shown, 'the burst bar is not shown before it is used');
  out = run(out.open, viewOf(me, {forward: true, burst: true}), 1);
  check(out.open.parts.home.burst.active && out.open.parts.home.burst.shown, 'X while walking forward is the burst, with its bar');
  check(cues(out.events).includes(HOME_CUES.burst), 'the burst has its cue');
  out = run(out.open, viewOf(me, {forward: true, burst: true}), FOOT_BURST.seconds - 1 + .05);
  check(!out.open.parts.home.burst.active && out.open.parts.home.burst.spent, 'the burst empties in three seconds');
  check(cues(out.events).includes(HOME_CUES.spent), 'running out has its cue');
  out = run(out.open, viewOf(me, {forward: true, burst: true}), 2);
  check(!out.open.parts.home.burst.active, 'a spent burst cannot be used until it has refilled');
  out = run(out.open, viewOf(me, {forward: true}), FOOT_BURST.refillSeconds - 2 + .1);
  check(out.open.parts.home.burst.charge === 1 && !out.open.parts.home.burst.spent && !out.open.parts.home.burst.shown,
    'it refills in six seconds and the bar goes');
}

// ---- The save: written, reloaded, and the save made before this card. -------------------------------------------
const fixture = JSON.parse(readFileSync(new URL('./fixtures/saves/26-story-open.json', import.meta.url))).storage;
const memory = values => {
  const map = new Map(Object.entries(values).map(([key, value]) => [key, typeof value === 'string' ? value : JSON.stringify(value)]));
  return {getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, String(value)), removeItem: key => map.delete(key)};
};
// HOME-GROUND-14: the appointment, physical endings, temporary loss, and version 22 bytes.
{
  const {COLLECTION: R, COLLECTION_WORDS: W, COLLECTION_CUES} = await import('../src/world/open/content/home-collection.js');
  const {openCollectionSitting, collectionPoint, collectionStations, collectionTarget, startCollection,
    stepCollection, dropCollectionForm, ramCollection, collectionNews, collectionMarks, COLLECTION_DEPOT} =
    await import('../src/world/open/home-collection-rule.js');
  const {advanceMilkRun, finishMilkRun} = await import('../src/world/open/home-mule-two-work.js');
  const {createHomeCollectionLook} = await import('../src/world/open/looks/home-collection-look.js');
  const {Group} = await import('three');
  const {makeRng} = await import('../src/rng.js');
  const base = newHome('Paperwork', 200000);
  base.scrap = 100; base.eggs = 12; base.raids.sittings = 5;
  base.builds = [{kind: 'filter', i: 10, j: 10, turn: 0, stage: 4},
    {kind: 'tank', i: 3, j: 5, turn: 0, stage: 4, litres: 200, filled: 0}];
  base.filter = {...base.filter, invited: 1, reason: 'bottle', plan: true, clean: 2, letter: 3,
    bags: 4, source: 'shore', pipe: 6, skin: 0, salt: true, crank: true};
  base.deeds = {opened: 4, letter: 4, ...Object.fromEntries(HOME_SIDES.map(side => [side,
    {holder: 'vane', word: false, bid: null, stones: [0, 1, 2].map(n => ({x: n, z: n, found: false})),
      walked: false, read: false, bad: false, voided: false, changed: 4}]))};
  check(readableHome(base), 'collection fixture uses the complete, readable home save');
  const due = openCollectionSitting(base, ['home/water-clean']);
  equal([due.collection.target, due.collection.notice, due.collection.sitting], ['filter', 5, 6], 'no Mule means the Filter House, with a notice one sitting before');
  equal(openCollectionSitting({...base, raids: {...base.raids, sittings: 2}, deeds: {letter: 1}}, ['home/water-clean']).collection,
    null, 'no collection notice can demand a raid during the first three sittings');
  const muleDue = openCollectionSitting(base, ['iron/mule-owned']);
  equal(muleDue.collection.target, 'mule', 'the Mule mark takes priority over clean water');
  const appointment = {...due, raids: {...due.raids, sittings: 6}};
  const point = collectionPoint(appointment), spots = collectionStations(appointment);
  const foot = p => ({homeGround: true, onFoot: true, speedKmh: 0, difficulty: 'easy', fighter: {position: p, health: 100}});
  const step = (home, state, view, dt = 0, input = {}) => stepCollection(home, state, view, dt, {seed: 42, daySeconds: R.noon, ...input});
  equal(step(appointment, null, foot(point), 0, {daySeconds: R.noon - .1}).state, null, 'the truck does not arrive before noon');
  const arrival = step(appointment, null, foot(point));
  check(arrival.home.collection.arrived && arrival.events.some(e => e.cue === COLLECTION_CUES.truck), 'the truck arrives at noon, with its cue');
  equal(startCollection(appointment, 42, 'easy'), startCollection(appointment, 42, 'easy'), 'collection poses repeat from seed and record');
  check(!arrival.state.escort, 'quiet deeds bring no escort');
  check(startCollection({...appointment, vane: {...appointment.vane, torn: 2}}, 42, 'easy').escort.riders.length === 2, 'a torn kiosk brings two bikes');
  const outbid = {...appointment, deeds: {...appointment.deeds, north: {...appointment.deeds.north, holder: 'player'}}};
  check(startCollection(outbid, 42, 'easy').escort.riders.length === 2, 'an outbid brings two bikes');
  let h = arrival.home;
  h = dropCollectionForm(h); h = dropCollectionForm(h);
  check(!h.collection.ending, 'two forms do not stop collection'); h = dropCollectionForm(h);
  check(h.collection.ending === 'stopped' && collectionMarks(h).includes('vane/collection-stopped'), 'three forms stop collection and mark the ending');
  let garlic = arrival;
  for (let n = 0; n < 180 && !garlic.home.collection.ending; n++) {
    garlic = step(garlic.home, garlic.state, {...foot(point), homePowers: {stinkGarlic: 120}}, .5);
    check(garlic.state.clerks.every(r => Math.hypot(r.position.x - point.x, r.position.z - point.z) >= 5 - 1e-7), 'full-strength stink garlic keeps clerks five metres away');
  }
  equal(garlic.home.collection.ending, 'stopped', 'standing beside the load with garlic sends them home');
  const order = step(appointment, null, foot(spots.crisp), 0, {tap: true, daySeconds: 100});
  check(order.home.collection.order === 'carried' && order.lines.some(l => l.speaker === 'mr-crisp' && l.words === W.filter), 'F at Crisp gives the actual order before noon');
  const pell = step({...order.home, mule: {...order.home.mule, pell: 'home'}}, null,
    {...foot({x: point.x + 40, z: point.z}), people: [{id: 'mr-pell', position: {x: point.x + 40, z: point.z}}]}, 0, {tap: true});
  check(pell.home.collection.ending === 'voided' && pell.home.collection.holdUntil === 9 && pell.lines.some(l => l.words === W.pell), 'Pell at his desk voids it and grants three sittings');
  equal(openCollectionSitting({...pell.home, raids: {...pell.home.raids, sittings: 7}}), {...pell.home, raids: {...pell.home.raids, sittings: 7}}, 'a void cannot return next sitting');
  const nextNotice = openCollectionSitting({...pell.home, raids: {...pell.home.raids, sittings: 8}});
  check(nextNotice.collection.sitting === 9 && !nextNotice.collection.ending, 'the notice precedes the later appointment after the three-sitting hold');
  const auntieAt = {x: point.x + 50, z: point.z};
  const auntieView = {...foot(auntieAt), people: [{id: 'auntie-solder', position: auntieAt}]};
  const auntie = step(order.home, null, auntieView, 0, {tap: true, daySeconds: R.noon - 1});
  equal(auntie.home.collection.ending, 'voided', 'Auntie can find the fault before noon');
  check(step(order.home, null, auntieView, 0, {tap: true}).home.collection.ending === null, 'Auntie does not void it after the deadline');
  const paid = step(appointment, null, foot(spots.pay), 0, {tap: true});
  equal([paid.home.scrap, paid.home.collection.ending], [40, 'paid'], 'the physical tray takes sixty scrap once');
  equal(step(paid.home, paid.state, foot(spots.pay), 0, {tap: true}).home.scrap, 40, 'paying cannot spend twice');
  equal(step({...appointment, scrap: 59}, null, foot(spots.pay), 0, {tap: true}).home.scrap, 59, 'insufficient scrap stays untouched');
  let taken = arrival;
  for (let n = 0; n < 320 && !taken.home.collection.ending; n++) taken = step(taken.home, taken.state, foot({x: point.x + 60, z: point.z}), .5);
  check(taken.home.collection.ending === 'taken' && taken.home.collection.where === 'depot', 'letting them work sends the saved load to the depot');
  equal(filterWater(taken.home), 'brown', 'the missing settling tank runs brown despite the permanent water-clean mark');
  const payWorld = {open: {home: taken.home}, ledger: {marks: ['home/water-clean']}};
  equal(homeOrderPay(taken.home, {pays: 20}, payWorld), 16, 'the missing tank restores the water discount without adding a toll at a missing gate');
  const {collectionReleaseTray, COLLECTION_RETURN_RAIL} = await import('../src/world/open/home-collection-recovery.js');
  const recovered = step({...JSON.parse(JSON.stringify(taken.home)), scrap: 100}, null, foot(collectionReleaseTray()), 0, {tap: true});
  check(recovered.home.collection.where === 'home' && filterWater(recovered.home) === 'clear', 'paying the release tray at the marked depot restores clean water');
  let milk = {...taken.home, collection: {...taken.home.collection, target: 'mule'},
    mule: {...taken.home.mule, milk: {...taken.home.mule.milk, running: true, seconds: 2399}}};
  equal(advanceMilkRun(milk, 5000), milk, 'automatic Milk Runs cannot bank pay or time without the wagons');
  equal(finishMilkRun(milk), milk, 'a hand run cannot pay without its wagons');
  const towingMilk = {...milk, collection: {...milk.collection, where: 'truck', ending: null}};
  equal(advanceMilkRun(towingMilk, 1), towingMilk, 'the 2399-second automatic remainder cannot pay during the tow');
  equal(finishMilkRun(towingMilk), towingMilk, 'a hand Milk Run cannot pay during the tow');
  const towingFilter = {...taken.home, collection: {...taken.home.collection, where: 'truck', ending: null}};
  equal(filterWater(towingFilter), 'brown', 'water turns brown as soon as the settling tank is hooked');
  equal(homeOrderPay(towingFilter, {pays: 20}, {ledger: {marks: ['home/water-clean']}}), 16,
    'the water discount returns during towing despite the permanent clean-water mark');
  milk = step({...milk, scrap: 100}, null, foot(collectionReleaseTray()), 0, {tap: true}).home;
  check(advanceMilkRun(milk, 1).scrap === milk.scrap + 8, 'recovery resumes the saved Milk Run remainder');
  equal(recovered.home.scrap, 40, 'depot release costs sixty home scrap once');
  equal(step({...taken.home, scrap: 59}, null, foot(collectionReleaseTray()), 0, {tap: true}).home.collection.where,
    'depot', 'the release tray leaves an unpaid load at the depot');
  const flatbed = p => ({...foot(p), onFoot: false, homeVehicle: 'flatbed', carPosition: p, car: {armour: 100}});
  const hooked = step(taken.home, null, flatbed({...COLLECTION_DEPOT, y: 12}), 0, {tap: true});
  check(hooked.home.collection.where === 'returning' && hooked.state.returnChase.riders.length === 2,
    'hooking the settling tank on the flatbed starts two hired bikes');
  equal(hooked.home.scrap, taken.home.scrap, 'self-hauling spends no release fee');
  let chased = hooked, chaseDamage = 0;
  for (let n = 0; n < 500; n++) { chased = step(chased.home, chased.state, flatbed(COLLECTION_DEPOT), .5); chaseDamage += chased.state.returnChase?.damage ?? 0; }
  check(chaseDamage > 0 && !chased.state.returnChase.outcome && chased.state.returnChase.seconds >= 250,
    'the real raid-out bikes fire and keep pursuing after four minutes');
  const liveChaseWorld = {definition: {id: 'open-roam'}, open: {world: {seed: 42, open: {home: hooked.home}},
    parts: {home: {on: true, powers: {}, collectionWork: {returnChase: {...hooked.state.returnChase, seconds: 2, damage: 6.5}}}}}, actors: [], storyPeople: []};
  const liveChaseDuel = new LegacyRoadsideDuel({seed: 42});
  liveChaseDuel.startCampaign({mode: 'wasteland', car: 'falcone_f42', startStage: 0, discoveredGate: true, seed: 42});
  Object.assign(liveChaseDuel.state, {onFoot: false, armor: 100, maxArmor: 100, raids: {zones: []}});
  syncHomeGround(liveChaseDuel, liveChaseWorld, .1);
  equal(liveChaseDuel.state.armor, 93.5, 'the live mode adapter applies pursuit damage to the actual car');
  syncHomeGround(liveChaseDuel, liveChaseWorld, .1);
  equal(liveChaseDuel.state.armor, 93.5, 'the same pursuit tick cannot apply its damage twice');

  check(readableHome(hooked.home), 'a hooked load has a readable resumable save');
  equal(Object.keys(hooked.home.flatbed).sort(), ['x', 'yaw', 'z'], 'real XYZ carrier input saves only the flatbed pose fields');
  equal(step(hooked.home, hooked.state, foot(groundCentre(hooked.home)), .1).home.collection.where,
    'returning', 'walking home without the loaded flatbed cannot restore its tank');
  const hauled = step(JSON.parse(JSON.stringify(hooked.home)), null, flatbed(groundCentre(hooked.home)), .1);
  check(hauled.home.collection.where === 'home' && filterWater(hauled.home) === 'clear', 'the loaded flatbed reaching home restores the tank after reload');
  const defeated = step(hooked.home, hooked.state, {...flatbed(COLLECTION_DEPOT), car: {armour: 0}}, .1);
  check(defeated.home.collection.where === 'depot' && defeated.home.scrap === hooked.home.scrap, 'defeat returns the recoverable tank to the depot without a fee');
  const muleTaken = {...taken.home, collection: {...taken.home.collection, target: 'mule'}};
  const engine = step(muleTaken, null, foot(COLLECTION_DEPOT), 0, {tap: true});
  check(engine.state.recoveryJob.steps[0].kind === 'drivetrain' && engine.state.returnChase.riders.length === 2,
    'the Mule engine uses the real train controls with two chasing bikes');
  const railEnd = (await import('../src/world/iron-line.js')).ironLineLength(COLLECTION_RETURN_RAIL);
  const parked = step({...engine.home, collection: {...engine.home.collection, recovery: {metres: railEnd, railDone: false}}},
    null, {...foot(COLLECTION_DEPOT), onFoot: false, controls: {brake: 1}}, .1);
  check(parked.home.collection.recovery.railDone && parked.requests.some(r => r.type === 'muleRailEnd' && r.at), 'the saved engine reaches the Halt and hands control back to the car');
  equal(parked.home.collection.where, 'returning', 'parking at the Halt still requires the trip to his ground');
  const engineHome = step(parked.home, parked.state, {...foot(groundCentre(parked.home)), onFoot: false, carPosition: groundCentre(parked.home)}, .1);
  check(engineHome.home.collection.where === 'home' && engineHome.home.collection.recovery === null, 'reaching his ground ends pursuit and restores the wagons');
  for (const speed of [30, 60]) {
    const towing = {...arrival.home, collection: {...arrival.home.collection, where: 'truck', seconds: 100}};
    const crash = ramCollection(towing, arrival.state, speed);
    check(crash.hit && crash.home.collection.where === 'home' && crash.home.collection.ending === 'stopped', 'a hard ram unhooks the load without losing goods');
    equal(crash.state.comedy.kind, speed === 60 ? 'roll' : 'spin', 'speed decides a roll or a spin');
    check(crash.state.clerks.every(r => r.launch > 0 && r.down > 0), 'the clerks bounce out unhurt');
    check(crash.state.forms.length === 3 && crash.state.forms.every(form => form.flying), 'the ram scatters the three missing forms');
    const parent = new Group(), look = createHomeCollectionLook(parent, null, () => 0), before = JSON.stringify(crash);
    look.update(crash.home, {collectionWork: crash.state}, {open: {}}, null, 0, () => 0);
    const form = parent.getObjectByName('collection-form-0');
    check(form.visible && form.position.y > 1, 'the scattered paperwork is airborne with the clerks');
    look.update(crash.home, {collectionWork: {...crash.state, comedy: {...crash.state.comedy, seconds: 3}}}, {open: {}}, null, 3, () => 0);
    check(form.position.y < .1, 'the scattered paperwork lands in the dust');
    equal(JSON.stringify(crash), before, 'drawing flying forms changes no collection state'); look.dispose();
  }
  const cannon = step(arrival.home, {...arrival.state, clerks: arrival.state.clerks.map(r => ({...r, position: {x: spots.cannon.x, z: spots.cannon.z + 6}}))}, foot(spots.cannon), 0, {tap: true});
  check(cannon.home.collection.forms === 1 && cannon.state.clerks.some(r => r.down === 3) && cannon.home.builds[1].litres === 180, 'the existing water jet knocks a clerk flat and spends twenty litres');
  const egg = step(arrival.home, arrival.state, foot(spots.thrower), 0, {tap: true});
  check(egg.state.blinded === 12 && egg.home.eggs === 11 && egg.home.collection.forms === 1, 'the thrower blinds the windscreen and spends one stored egg');
  for (const end of [h, paid.home, taken.home, auntie.home]) {
    check(collectionNews(end).includes(W[end.collection.ending]), 'each ending has Mrs Vane\'s own letter');
    check(readableHome(end), 'each ending is a readable save');
    equal(savedOpenRecord({story: {version: 1, open: {...newWorld({seed: 42, night: 1}).open, home: end}}}).home, end, 'each ending reloads unchanged');
  }
  const old = structuredClone(base); old.version = 22; delete old.collection;
  const bytes = JSON.stringify(old), upgraded = upgradeHome(old);
  check(readableHome(old) && readableHome(upgraded) && upgraded.collection === null, 'version 22 reads unchanged and upgrades to 23 with an empty collection');
  for (const [key, value] of Object.entries(old)) if (key !== 'version') equal(upgraded[key], value, 'the new collection loses none of the old ' + key);
  equal(JSON.stringify(old), bytes, 'upgrading never mutates the previous save');
  const owner = activePlayer(loadPlayers(memory(fixture))).profile;
  const profile = {...owner, story: {version: 1, open: {...newWorld({seed: 42, night: 1}).open, home: old}}};
  const storage = memory({[PLAYERS_KEY]: JSON.stringify({version: 2, activePlayerId: 'home', players: [{id: 'home', name: 'Home', profile}]})});
  const before = captureCareer(storage), backups = new Map();
  check(needsCareerMigration(storage), 'version 22 triggers the verified career backup');
  await assert.rejects(backupBeforeMigration(storage, {save: async () => {}, load: async () => null}));
  equal(captureCareer(storage), before, 'a failed version 22 backup loses no bytes');
  const backup = await backupBeforeMigration(storage, {save: async v => backups.set(v.id, v), load: async id => backups.get(id)});
  equal(backups.get(backup.id).entries, before, 'the verified backup keeps the previous version exactly');
  for (const mutate of [c => c.forms = 4, c => c.where = 'lost', c => c.seconds = -1, c => c.order = 'gone', c => c.target = 'hens']) {
    const bad = structuredClone(arrival.home); mutate(bad.collection); check(!readableHome(bad), 'bad collection fields refuse without replacing earlier progress');
  }
  equal(step(appointment, null, {...foot(point), homeGround: false}, 100).home, appointment, 'switch off leaves the collection unchanged');
  const parent = new Group(), drawing = createHomeCollectionLook(parent, null, () => 0), snapshot = JSON.stringify(taken);
  drawing.update(taken.home, {collectionWork: taken.state}, {open: {}}, null, 100, () => 0);
  equal(JSON.stringify(taken), snapshot, 'drawing cannot seize, recover or change a clock');
  const loadedDepot = step(JSON.parse(JSON.stringify(taken.home)), null, foot(COLLECTION_DEPOT));
  drawing.update(loadedDepot.home, {collectionWork: loadedDepot.state}, {open: {}}, null, 101, () => 0);
  const loadedHaul = step(JSON.parse(JSON.stringify(hooked.home)), null, flatbed(COLLECTION_DEPOT));
  drawing.update(loadedHaul.home, {collectionWork: loadedHaul.state}, {open: {}}, null, 102, () => 0);
  const loadedRecovered = step(JSON.parse(JSON.stringify(recovered.home)), null, foot(COLLECTION_DEPOT));
  drawing.update(loadedRecovered.home, {collectionWork: loadedRecovered.state}, {open: {}}, null, 103, () => 0);
  const parkedLoad = step(hooked.home, hooked.state, foot({x: COLLECTION_DEPOT.x + 20, z: COLLECTION_DEPOT.z}), .1);
  equal(parkedLoad.state.recoveryPosition, hooked.home.flatbed, 'stepping out leaves the tank on its parked flatbed');
  check(true, 'stepped depot, self-haul and recovered reload states draw without missing transient fields'); drawing.dispose();
  let wins = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const rng = makeRng(seed + 1400), taps = [20, 40, 60, 80, 100].map(at => ({at, miss: rng.range(-2.7, 2.7)}));
    let r = step(appointment, null, foot({x: point.x + 60, z: point.z}), 0, {seed});
    for (let tick = 1; tick <= 300 && !r.home.collection.ending; tick++) {
      const shot = taps.find(t => t.at === tick / 2), p = shot ? {x: spots.cannon.x, z: spots.cannon.z + shot.miss} : {x: point.x + 60, z: point.z};
      r = step(r.home, r.state, foot(p), .5, {seed, tap: !!shot});
    }
    if (r.home.collection.ending === 'stopped') wins++;
  }
  console.log(`Easy collection: ${wins}/100 stopped by defences alone. Five twenty-second cannon attempts, seeded stopping error within 2.7 metres, no food or shots.`);
  check(wins >= 50 && wins <= 70, 'child-pace Easy defence sample stops about six collections in ten');
}

{
  const store = memory(fixture), before = store.getItem(PLAYERS_KEY);
  const old = activePlayer(loadPlayers(store)).profile;
  const record = savedOpenRecord(old);
  check(record && !Object.hasOwn(record, 'home'), 'the save made before this card is read and has no ground');
  const world = worldForProfile(old, 0);
  check(!Object.hasOwn(world.open, 'home'), 'reading the older save makes no ground');
  // An outing with the switch off leaves the stored record unchanged, even though the reader supplies a hearth fallback.
  const offView = {...viewOf({...groundPoint(5, 5), yaw: 0}, {build: true, view: true, burst: true, forward: true}), homeGround: undefined};
  const offRun = run(beginOpenLand({id: 'roam-off', steps: [{kind: 'roam'}], open: {world}}), offView, 2);
  const settled = settleOpenWorld(old, offRun.open.world, {atStart: world, savedAtStart: {ledger: old.story.ledger, open: record}});
  check(settled.ok, 'the older save settles');
  equal(settled.profile.story.open, old.story.open, 'with the switch off the stored open land is unchanged');
  equal(savedOpenRecord(settled.profile), record, 'the migrated view is also unchanged');
  equal(JSON.stringify(settled.profile), JSON.stringify(old), 'with the switch off the whole profile is unchanged');
  equal(store.getItem(PLAYERS_KEY), before, 'reading the older save writes nothing to storage');

  // With the switch on: given the ground, a fence and the gate, then saved, then read back from storage.
  let open = beginOpenLand({id: 'roam-save', steps: [{kind: 'roam'}], open: {world}});
  open = run(open, viewOf({x: 5980, z: 11, yaw: 0}, {}, {interact: true}), DT).open;
  open = run(open, viewOf({x: 5980, z: 11, yaw: 0}, {}, {jobEvents: [{type: 'talkChoice', id: 'take', scene: HOME_OFFER_ID}]}), DT).open;
  open = run(open, viewOf({...groundPoint(2.5, .8), yaw: Math.PI}, {build: true}), 3.05).open;
  open = run(open, viewOf({...groundPoint(10, .8), yaw: Math.PI}, {piece: true}), DT).open;
  open = run(open, viewOf({...groundPoint(10, .8), yaw: Math.PI}, {build: true}), 4.05).open;
  open = run(open, viewOf({...groundPoint(10, .8), yaw: Math.PI}, {}, {homeName: {name: 'G-Town'}}), DT).open;
  const home = open.world.open.home;
  equal(home.pieces, [{kind: 'panel', i: 2, j: 0, axis: 'x'}, {kind: 'gate', i: 8, j: 0, axis: 'x'}], 'the fence and the gate stand where he hammered them');
  const saved = settleOpenWorld(old, open.world, {atStart: world, savedAtStart: {ledger: old.story.ledger, open: record}});
  check(saved.ok && saved.changed, 'the outing with the ground settles');
  const registry = loadPlayers(store);
  check(savePlayers(replacePlayerProfile(registry, registry.activePlayerId, saved.profile), store), 'the profile is written to memory storage');
  const reloaded = activePlayer(loadPlayers(store)).profile;
  equal(savedOpenRecord(reloaded).home, home, 'after a reload his ground is exactly where he left it');
  equal(worldForProfile(reloaded, 0).open.home, home, 'the next outing begins with his ground');
  // Everything else of the record is as it was.
  const {home: _home, ...rest} = savedOpenRecord(reloaded);
  equal({...rest, journal: rest.journal.length}, {...record, journal: record.journal.length}, 'the ground changes nothing else of the open record');
  check(rest.journal.length === record.journal.length, 'the ground writes no journal rows');
  // A record whose ground cannot be read is not read at all, as with every other part of the open record.
  check(savedOpenRecord({story: {version: 1, open: {...record, home: {version: 1, name: '', pieces: [], marks: []}}}}) === null,
    'a ground with no name is not readable');
  check(!readableHome({...home, pieces: [{kind: 'gate', i: 6, j: 6, axis: 'x'}]}), 'a gate inside the ground is not readable');
  check(!readableHome({...home, pieces: [{kind: 'tower', i: 0, j: 0, axis: 'x'}]}), 'a piece of an unknown kind is not readable');
  check(readableHome(lift(home, home.pieces[0])), 'a ground with a piece picked up is readable');
}

// The enabled part transfers on a short F release, exposes weight, and draws the bundle at the truck's pose.
{
  let home = buildBox({...build(newHome('Delivery'), {kind: 'gate', i: 8, j: 0, axis: 'x'}),
    hens: [{name: 'Clover', breed: 'tin-town-brown', due: 120}]}, {i: 2, j: 3});
  const coop = {kind: 'coop', i: 2, j: 8, turn: 0, stage: 0};
  home = markBuild(home, coop);
  const world = newWorld({seed: 5, night: 2});
  let open = openLand({...world, open: {...world.open, home}});
  const drive = viewOf(null, {}, {homeVehicle: 'flatbed', carPosition: HOME_LOAD_STACK, homeCarHeading: .7, speedKmh: 0});
  let result = run(open, {...drive, homeVehicle: null}, DT);
  equal(result.open.parts.home.prompt, HOME_WORDS.needsFlatbed, 'an ordinary car gets the flatbed explanation');
  equal(homeOf(result.open).loads.coop, 'stack', 'an ordinary car cannot load');
  result = run(open, {...drive, speedKmh: 2, interact: true}, DT);
  equal(homeOf(result.open).loads.coop, 'stack', 'a moving flatbed cannot load');
  result = run(open, drive, DT);
  check(result.open.parts.home.prompt.includes('Press F to load the tin for the coop'), 'a stopped flatbed names the load');
  result = run(result.open, {...drive, interact: true}, DT);
  equal(homeOf(result.open).loads.coop, 'stack', 'pressing F alone never moves a load');
  result = run(result.open, drive, DT);
  open = result.open;
  equal(homeOf(open).loads.coop, 'bed', 'one tap loads the coop through the open part');
  equal(open.parts.home.loadKg, HOME_BUILDS.coop.kg, 'the part exposes the carried load weight');
  check(cues(result.events).includes(HOME_CUES.loadOn), 'loading emits its sound cue');
  const at = buildInLand(coop), arrival = {...drive, carPosition: at, homeCarHeading: 1.2};
  result = run(open, {...arrival, interact: true}, DT);
  equal(homeOf(result.open).loads.coop, 'bed', 'holding F does not unload again on arrival');
  open = run(result.open, {...arrival, interact: true}, .4).open;
  open = run(open, arrival, DT).open;
  const view = createHomeGroundView(), job = {open};
  const before = JSON.stringify(open);
  view.update(job, {}, 0);
  const bundle = view.group.getObjectByName('home-load-coop');
  check(bundle.visible, 'the carried bundle is visible');
  equal(bundle.rotation.y, 1.2, 'the bundle turns with the truck');
  check(Math.hypot(bundle.position.x - at.x, bundle.position.z - at.z) < 2, 'the bundle sits behind the cab');
  check(bundle.position.y > scablandsSurfaceHeightAt(at.x, at.z) + 1, 'the bundle rests on the raised deck');
  equal(JSON.stringify(open), before, 'drawing the bed never changes the home or outing state');
  result = run(open, {...arrival, interact: true}, DT);
  result = run(result.open, arrival, DT);
  equal(homeOf(result.open).loads.coop, {i: coop.i, j: coop.j}, 'one fresh tap sets the load beside the mark');
  equal(result.open.parts.home.loadKg, 0, 'unloading clears the exposed weight');
  check(cues(result.events).includes(HOME_CUES.loadOff), 'unloading emits its sound cue');
  view.update({open: result.open}, {}, 0);
  equal(bundle.rotation.y, 0, 'a delivered bundle no longer follows the truck heading');
  view.dispose();
  const duel = new LegacyRoadsideDuel({seed: 1989});
  duel.startCampaign({mode: 'wasteland', car: 'falcone_f42', startStage: 0, discoveredGate: true, seed: 1989});
  Object.assign(duel.state, {status: 'racing', countdown: 0, speedMph: 0});
  duel.state.input.interact = true;
  let leaving = result.open;
  for (let n = 0; n < 24; n++) {
    stepFootTransition(duel, DT);
    const person = duel.state.onFoot ? {...arrival.carPosition, yaw: 0} : null;
    leaving = run(leaving, viewOf(person, {}, {...arrival, onFoot: duel.state.onFoot,
      fighter: person && {position: person, yaw: 0}, interact: true}), DT).open;
    equal(homeOf(leaving).loads.coop, {i: coop.i, j: coop.j}, 'holding F never lifts the delivered tin');
  }
  check(duel.state.onFoot, 'the existing 0.4 second hold still gets him out');
  leaving = run(leaving, viewOf({...arrival.carPosition, yaw: 0}), DT).open;
  equal(homeOf(leaving).loads.coop, {i: coop.i, j: coop.j}, 'release after leaving keeps the tin on the ground');
  const untouched = run(openLand({...world, open: {...world.open, home}}), {...drive, homeGround: false, interact: true}, DT);
  equal(homeOf(untouched.open), home, 'with the switch off, delivery changes no home fields');
}

// Step 3: one load, one mark, four hand-raised stages. No race or arena vehicle is added.
{
  let home = build(newHome('Buildings'), {kind: 'gate', i: 8, j: 0, axis: 'x'});
  const coop = {kind: 'coop', i: 2, j: 8, turn: 0, stage: 0};
  equal(buildRefusal(home, {...coop, i: 9}), 'lane', 'a building cannot close the eight-metre lane');
  equal(buildRefusal(home, {...coop, i: 19}), 'offGround', 'the whole building must fit on his ground');
  home = markBuild(home, coop);
  equal(buildRefusal(home, {...coop, kind: 'shed'}), 'onTop', 'buildings cannot overlap');
  equal(raiseBuild(home, 'coop'), home, 'a mark cannot be raised before its load arrives');
  equal(liftBuild(home, 'coop').builds, [], 'a mark can be picked up before the first stage');
  const drive = {vehicle: 'flatbed', position: HOME_LOAD_STACK, speedKmh: 0};
  equal(transferHomeLoad(home, {...drive, vehicle: 'rattler'}), home, 'only the flatbed carries the building loads');
  equal(transferHomeLoad(home, {...drive, speedKmh: 2}), home, 'the flatbed must stop to load');
  home = transferHomeLoad(home, drive);
  equal(home.loads, {coop: 'bed', shed: 'stack', tower: 'stack', tank: 'stack', greenhouse: 'stack', hut: 'stack'}, 'one press loads the coop and leaves the other stacks');
  equal(homeLoadKg(home), HOME_BUILDS.coop.kg, 'the bed exposes its loadKg for the existing haul weight bridge');
  equal(transferHomeLoad(home, drive), home, 'a full bed cannot take the second load');
  home = transferHomeLoad(home, {...drive, position: buildInLand(coop)});
  equal(home.loads.coop, {i: 2, j: 8}, 'one press sets the load beside the marked footprint');
  equal(homeLoadKg(home), 0, 'unloading removes all cargo weight');
  const view = createHomeGroundView();
  for (let n = 1; n <= 4; n++) {
    home = raiseBuild(home, 'coop');
    equal(home.builds[0].stage, n, 'one completed hammering raises exactly one stage');
    const saved = JSON.parse(JSON.stringify(home));
    check(readableHome(saved), 'each half-raised stage is a readable save');
    equal(liftBuild(home, 'coop').builds, home.builds, 'a raised building cannot be lifted as a mark');
    const before = JSON.stringify(home);
    view.update({open: {parts: {home: {on: true}}, world: {open: {home}}}}, {}, 0);
    equal(view.group.getObjectByName('home-coop').children.filter(child => child.name.includes('-stage-') && child.visible).length, n,
      'the drawing shows exactly the raised stages');
    equal(JSON.stringify(home), before, 'the drawing changes no rule state');
  }
  view.dispose();
  equal(raiseBuild(home, 'coop'), home, 'the finished roof cannot be built twice');
  equal(transferHomeLoad(home, {...drive, position: groundPoint(2, 8)}), home, 'materials already built into a coop cannot be collected again');
  home = markBuild(home, {kind: 'shed', i: 13, j: 8, turn: 1, stage: 0});
  home = transferHomeLoad(home, drive);
  equal(home.loads.shed, 'bed', 'the second trip loads the shed');
  home = transferHomeLoad(home, {...drive, position: buildInLand(home.builds[1])});
  for (let n = 0; n < 4; n++) home = raiseBuild(home, 'shed');
  check(readableHome(home), 'the coop, shed, nests and both delivered loads form a readable record');
  check(!Object.hasOwn(CARS, 'flatbed') && !ARENA_FIELD.includes('flatbed'),
    'the flatbed is absent from the race cars and arena field');
  home = {...home, eggs: 31, hens: [{name: 'Clover', breed: 'tin-town-brown', due: 120}]};
  check(boardLines({}, home).includes(shedWords(home)) && shedWords(home) === 'Your shed holds 31 eggs.', 'the board names the nonempty shed store');
  const world = newWorld({seed: 5, night: 2}), door = buildingDoor(home.builds[1]);
  const out = run(openLand({...world, open: {...world.open, home}}), viewOf({...door, yaw: Math.PI}, {}, {interact: true}), DT);
  check(out.requests.some(row => row.text === shedWords(home) + ' ' + tinWords(home, false)), 'one press at the shed door reads both stores');
  check(cues(out.events).includes(HOME_CUES.shedDoor), 'the shed door has its sound cue');
}

// Real part inputs mark a footprint, hold the hammer for four stages and read the shed.
{
  let home = buildBox(giveHens(newHome('Hand built')), {kind: 'box', i: 3, j: 3});
  const world = newWorld({seed: 5, night: 2});
  let open = openLand({...world, open: {...world.open, home}});
  const me = {...groundPoint(2.5, 7), yaw: 0};
  for (let n = 0; n < 3; n++) {
    open = run(open, viewOf(me, {piece: true}), DT).open;
    open = run(open, viewOf(me), DT).open;
  }
  equal(open.parts.home.kind, 'coop', 'G cycles from panel through gate and crate to coop');
  open = run(open, viewOf(me, {build: true}), DT).open;
  equal(homeOf(open).builds[0].stage, 0, 'B marks the footprint without raising the floor');
  open = run(open, viewOf(me), DT).open;
  // Delivery is provided by the tested load rule while the vehicle bridge waits for Claude's scope decision.
  home = transferHomeLoad(homeOf(open), {vehicle: 'flatbed', position: HOME_LOAD_STACK, speedKmh: 0});
  home = transferHomeLoad(home, {vehicle: 'flatbed', position: buildInLand(home.builds[0]), speedKmh: 0});
  open = {...open, world: {...open.world, open: {...open.world.open, home}}};
  const out = run(open, viewOf({...me, x: me.x + .2}, {build: true}), 24.2);
  equal(homeOf(out.open).builds[0].stage, 4, 'holding B raises all four six-second stages');
  equal(cues(out.events).filter(name => name === HOME_CUES.coopStage).length, 4, 'each coop stage has its cue');
  check(readableHome(homeOf(out.open)), 'the part writes a valid version 4 record');
  const talk = out.requests.find(request => request.id === 'home-ground/builders');
  check(talk?.anchorPosition && talk.scene.lines[0].speaker === 'wren', 'the first hand-built coop opens Wren teaching');
  const teachingDistance = Math.hypot(talk.position.x - me.x - .2, talk.position.z - me.z);
  check(teachingDistance >= 2.5 && teachingDistance < 3.5,
    'the builders leave room for the player and stay inside their lesson talk range');
  const wren = out.open.parts.home.crewPeople.find(person => person.id === 'wren');
  equal({x: wren.x, z: wren.z}, {x: talk.position.x, z: talk.position.z}, 'Wren stands at her teaching anchor');
  const toPlayer = Math.atan2(me.x + .2 - wren.x, me.z - wren.z);
  check(Math.abs(Math.sin(wren.yaw - toPlayer)) < 1e-8 && Math.cos(wren.yaw - toPlayer) > .99, 'Wren faces him while teaching');
}

// The same marked front remains reachable across its width, at each turn and after every stage.
{
  for (const kind of ['coop', 'shed']) for (let turn = 0; turn < 4; turn++) {
    const row = {kind, i: 7, j: 7, turn, stage: 0};
    const centre = buildInLand(row), heading = turn * Math.PI / 2;
    for (const side of [-1.7, 0, 1.7]) {
      const front = HOME_BUILDS[kind].depth + 2;
      const me = {x: centre.x + Math.sin(heading) * front + Math.cos(heading) * side,
        z: centre.z + Math.cos(heading) * front - Math.sin(heading) * side, yaw: heading + Math.PI};
      let home = markBuild(newHome('Reach'), row);
      home = {...home, loads: {...home.loads, [kind]: {i: row.i, j: row.j}}};
      for (let stage = 0; stage < 4; stage++) {
        const world = newWorld({seed: 5, night: 2});
        const out = run(openLand({...world, open: {...world.open, home}}), viewOf(me, {build: true}), 6.05);
        equal(homeOf(out.open).builds[0].stage, stage + 1, 'anywhere along the faced front raises the next stage');
        home = homeOf(out.open);
      }
    }
    const me = {...groundPoint(10, 10), yaw: heading};
    const slot = buildSlot(kind, me, me.yaw, turn), b = buildBounds(slot);
    const lo = groundPoint(b.i0, b.j0), hi = groundPoint(b.i1, b.j1);
    const gap = Math.hypot(Math.max(lo.x - me.x, 0, me.x - hi.x), Math.max(lo.z - me.z, 0, me.z - hi.z));
    check(gap >= 1 && gap <= 3, 'the snapped new footprint starts about two metres beyond his feet');
  }
}
// Carried counts use the singular only when one remains.
{
  let home = {...newHome('Counts'), hens: [{name: 'Clover', breed: 'tin-town-brown', due: 120}],
    boxes: [{i: 1, j: 1, eggs: 0}]};
  const world = newWorld({seed: 5, night: 2}), me = {...groundPoint(5, 5), yaw: 0};
  let open = openLand({...world, open: {...world.open, home}});
  for (let n = 0; n < 2; n++) {
    open = run(open, viewOf(me, {piece: true}), DT).open;
    open = run(open, viewOf(me), DT).open;
  }
  check(open.parts.home.prompt.includes('You have 1 old crate left.'), 'one remaining crate has a singular noun');
  home = {...newHome('Panels'), pieces: Array.from({length: 79}, (_, n) => ({kind: 'panel', i: n % 20,
    j: Math.floor(n / 20), axis: 'x'}))};
  open = run(openLand({...world, open: {...world.open, home}}), viewOf(me, {build: true}), DT).open;
  open = run(open, viewOf(me), DT).open;
  check(open.parts.home.prompt.includes('You have 1 tin panel left.'), 'one remaining panel has a singular noun');
  home = {...newHome('One egg'), boxes: [{i: 5, j: 5, eggs: 1}]};
  const boxAt = boxInLand(home.boxes[0]);
  const out = run(openLand({...world, open: {...world.open, home}}),
    viewOf({x: boxAt.x, z: boxAt.z + 2, yaw: Math.PI}, {}, {interact: true}), DT);
  const gathered = stepOpenLand(out.open, viewOf({x: boxAt.x, z: boxAt.z + 2, yaw: Math.PI}, {}, {
    jobEvents: [{type: 'talkChoice', scene: 'home-ground/gather-eggs', id: 'gather', amounts: [{id: 'eggs', amount: 1}], stay: true}],
  }), 0, parts);
  check(gathered.requests.some(request => request.text === 'You gathered one egg. You have 1 egg in your store.'),
    'the gathered line gives the singular count and store total after confirmation');
}

// Four quarter turns still alternate a panel's two axes in the overhead view.
{
  let open = given(), me = {...groundPoint(5, 5), yaw: 0};
  open = run(open, viewOf(me, {view: true}), DT).open;
  const axes = [];
  for (let n = 0; n < 4; n++) {
    open = run(open, viewOf(me, {turn: true}), DT).open;
    axes.push(open.parts.home.outline.piece.axis);
    open = run(open, viewOf(me), DT).open;
  }
  equal(axes, ['z', 'x', 'z', 'x'], 'R alternates panel axes after building turns expand to four');
}

// Step 3B: the second building, two clocks, helping, one job and older records.
{
  let home = newHome('Crew', 1000);
  const first = {kind: 'coop', i: 2, j: 8, turn: 0, stage: 0};
  home = markBuild(home, first);
  home = {...home, loads: {...home.loads, coop: {i: 2, j: 8}}};
  equal(crewOffer(home), null, 'the first coop must be raised by hand');
  equal(handToCrew(home, first, 1000), home, 'the crew refuses an untaught kind');
  for (let n = 0; n < 4; n++) home = raiseBuild(home, first);
  const legacy = {...home, version: 3, loads: {...home.loads}};
  delete legacy.crew; delete legacy.raids; delete legacy.loads.tower; delete legacy.loads.tank; delete legacy.loads.greenhouse; delete legacy.loads.hut;
  const original = JSON.stringify(legacy);
  check(readableHome(legacy), 'a completed version 3 coop remains readable');
  const upgraded = upgradeHome(legacy), {crew: _crew, raids: _raids, ...oldFields} = upgraded;
  const {tower: _tower, tank: _tank, greenhouse: _greenhouse, hut: _hut, ...oldLoads} = oldFields.loads;
  equal({...oldFields, loads: oldLoads, version: 3}, legacy, 'version 3 loses no field, nest or stored egg when upgraded');
  equal(JSON.stringify(legacy), original, 'upgrading leaves the old record unchanged');
  const second = {...first, i: 5};
  home = markBuild(home, second);
  equal(crewOffer(home), null, 'a mark without its load cannot be handed over');
  home = transferHomeLoad(home, {vehicle: 'flatbed', position: HOME_LOAD_STACK, speedKmh: 0});
  home = transferHomeLoad(home, {vehicle: 'flatbed', position: buildInLand(second), speedKmh: 0});
  equal(crewOffer(home), second, 'after teaching and delivery the second coop is offered');
  const ready = home;
  home = handToCrew(home, second, 1000);
  check(readableHome(home), 'the assigned job is a readable version 4 record');
  equal(transferHomeLoad(home, {vehicle: 'flatbed', position: groundPoint(second.i, second.j), speedKmh: 0}), home,
    'a stage-zero crew job keeps the delivered load it needs');
  const carried = transferHomeLoad(ready, {vehicle: 'flatbed', position: groundPoint(second.i, second.j), speedKmh: 0});
  const remarked = markBuild(liftBuild(carried, second), {...second, j: 13});
  equal(remarked.loads.coop, 'bed', 'moving an unassigned mark keeps the carried tin');
  equal(handToCrew(home, second, 1001), home, 'the crew accepts only one job at a time');
  equal(advanceCrew(home, -60).home, home, 'a clock set back loses no work');
  const quarter = advanceCrew(home, 450).home;
  equal(quarter.builds[1].stage, 1, 'one quarter hour of work raises one coop stage');
  const helped = raiseBuild(advanceCrew(home, 200).home, second);
  equal(helped.builds[1].stage, 1, 'his hammer finishes a stage at once');
  equal(advanceCrew(helped, 1150).home.builds[1].stage, 4, 'his stage saves a full stage of waiting');
  equal(advanceCrew(home, 1799).home.builds[1].stage, 3, 'the crew does not finish early');
  const complete = advanceCrew(home, 1800);
  equal(complete.home.builds.map(row => row.stage), [4, 4], 'thirty minutes finishes the next coop and keeps the first');
  equal(complete.home.boxes.length, 6, 'both coops keep their three nests');
  check(readableHome(complete.home), 'two complete coops remain readable');
  const view = createHomeGroundView();
  const before = JSON.stringify(complete.home);
  view.update({open: {parts: {home: {on: true}}, world: {open: {home: complete.home}}}}, {}, 0);
  equal(view.group.children.filter(node => node.name === 'home-coop' && node.visible).length, 2, 'both coops are drawn');
  equal(JSON.stringify(complete.home), before, 'drawing the next coop changes no record'); view.dispose();
  const full = {...home, hens: [{name: 'Clover', breed: 'tin-town-brown', due: 0}],
    boxes: home.boxes.map(box => ({...box, eggs: 18}))};
  const afterAway = ripenHome(full, 1800 + 14400);
  check(afterAway.laid.length > 0 && afterAway.home.boxes.slice(3).some(box => box.eggs > 0),
    'hens use the new nests for the time remaining after the crew finishes while away');
  const world = newWorld({seed: 5, night: 2});
  const land = record => openLand({...world, open: {...world.open, home: record}});
  const me = {...groundPoint(16, 14), yaw: 0};
  const returned = run(land(home), viewOf(me, {}, {homeClock: 2800}), DT);
  equal(homeOf(returned.open).builds[1].stage, 4, 'a coop finishes across a closed game');
  check(boardLines(returned.open.parts.home.opened, homeOf(returned.open)).includes('Rook and Wren finished your second coop.'), 'the board reports the completed second coop');
  const reloaded = run(land(JSON.parse(JSON.stringify(homeOf(returned.open)))), viewOf(me, {}, {homeClock: 2800}), DT);
  equal(homeOf(reloaded.open).boxes, homeOf(returned.open).boxes, 'a second load cannot add duplicate nests');
  // A real gate is needed for the board handoff.
  let withGate = build(ready, {kind: 'gate', i: 8, j: 0, axis: 'x'});
  const edge = homeBounds(withGate);
  for (let i = edge.i0; i < edge.i1; i++) for (const j of [edge.j0, edge.j1]) withGate = build(withGate, {kind: 'panel', i, j, axis: 'x'});
  for (let j = edge.j0; j < edge.j1; j++) for (const i of [edge.i0, edge.i1]) withGate = build(withGate, {kind: 'panel', i, j, axis: 'z'});
  check(withGate.pieces.length === 77, 'the builders walk into a fully fenced ground');
  withGate = giveHens(withGate);
  const board = newsBoardSpot(withGate.pieces.find(row => row.kind === 'gate'));
  const at = {...board, x: board.x - 5, yaw: 0};
  let out = run(land(withGate), viewOf(at, {}, {homeClock: 1000}), DT);
  equal(out.open.parts.home.prompt, 'Press F to hand the coop to the builders.', 'the board offers the job within six metres');
  out = run(out.open, viewOf(at, {}, {homeClock: 1000, interact: true}), DT);
  check(homeOf(out.open).crew.job && cues(out.events).includes(HOME_CUES.crewArrive), 'F hands the job over and names the arrival cue');
  check(out.open.parts.home.crewPeople.length === 2, 'Rook and Wren walk from town in the rule state');
  const saved = JSON.parse(JSON.stringify(homeOf(out.open)));
  const away = {...groundPoint(18, 18), yaw: 0};
  let crossed = new Set(), openedForCrew = false;
  const previous = new Map(out.open.parts.home.crewPeople.map(person => [person.id, person]));
  const gateAt = pieceInLand(withGate.pieces.find(row => row.kind === 'gate'));
  for (let n = 0; n < 60 * 60; n++) {
    out = run(out.open, viewOf(away, {}, {homeClock: 1000}), DT);
    const state = out.open.parts.home;
    openedForCrew ||= state.gateOpen;
    for (const person of state.crewPeople) {
      const before = previous.get(person.id);
      if (before.z < gateAt.z && person.z >= gateAt.z) {
        check(Math.abs(person.x - gateAt.x) < .01 && state.gateOpen, 'each builder crosses the middle of the open gate');
        crossed.add(person.id);
      }
      previous.set(person.id, person);
    }
  }
  check(openedForCrew && crossed.size === 2, 'both builders open and walk through the gate while the player is away');
  check(out.open.parts.home.crewPeople.every(person => person.working), 'both reach the site and start working within a minute');
  const workers = out.open.parts.home.crewPeople;
  check(Math.hypot(workers[1].x - buildingDoor(second).x, workers[1].z - buildingDoor(second).z) < 1,
    'Wren works beside the assigned frame');
  const then = run(out.open, viewOf(away, {}, {homeClock:1000}), .6).open.parts.home.crewPeople;
  check(Math.hypot(then[0].x-workers[0].x,then[0].z-workers[0].z) > .1,
    'Rook carries sheets between the actual load and the frame');
  out = run(out.open, viewOf(at, {}, {homeClock: 1000}), 540);
  const active = homeOf(out.open);
  const offline = run(land(saved), viewOf(at, {}, {homeClock: saved.lastSeen + 600 - DT}), DT);
  check(Math.abs(active.crew.done - homeOf(offline.open).crew.done) < 1e-6, 'outing seconds and closed-game seconds count the same work');
  const delayed = {...land(newHome('Late ground')), seconds: 600};
  const late = run(delayed, viewOf(me, {}, {homeClock: 1000}), DT);
  equal(homeOf(late.open).lastSeen, 1600 + DT, 'ground acquired later uses the current outing moment');
  const delayedJob = {...land(ready), seconds: 600};
  let lateJob = run(delayedJob, viewOf(me, {}, {homeClock: 1000}), DT);
  const assignedLate = handToCrew(homeOf(lateJob.open), second, homeOf(lateJob.open).lastSeen);
  lateJob = {...lateJob.open, world: {...lateJob.open.world, open: {...lateJob.open.world.open, home: assignedLate}}};
  const immediate = run(land(assignedLate), viewOf(me, {}, {homeClock: assignedLate.lastSeen - DT}), DT);
  equal(homeOf(immediate.open).crew.done, 0, 'reopening immediately cannot credit play before a delayed handoff');
  const oldOff = run(land(legacy), {...viewOf(me), homeGround: false}, 30);
  equal(JSON.stringify(homeOf(oldOff.open)), original, 'the switch off preserves version 3 byte for byte');
  let shed = markBuild(complete.home, {kind: 'shed', i: 13, j: 8, turn: 0, stage: 0});
  shed = {...shed, loads: {...shed.loads, shed: {i: 13, j: 8}}};
  for (let n = 0; n < 4; n++) shed = raiseBuild(shed, 'shed');
  const nextShed = {kind: 'shed', i: 16, j: 8, turn: 0, stage: 0};
  shed = markBuild(shed, nextShed); shed = {...shed, loads: {...shed.loads, shed: {i: 16, j: 8}}};
  shed = handToCrew(shed, nextShed, 1000);
  equal(advanceCrew(shed, 3599).home.builds.at(-1).stage, 3, 'a shed needs the full hour');
  check(advanceCrew(shed, 3600).finished?.kind === 'shed', 'a shed finishes in one real hour');
  for (const crew of [null, {}, {job: {kind: 'coop', i: 19, j: 19}, began: 1000, done: 0}, {...home.crew, done: NaN}])
    check(!readableHome({...home, crew}), 'a damaged crew cannot hide inside a valid home record');
}
// The small box lies above the prompt in the standing camera, and can be gathered without moving.
{
  const me = {...groundPoint(4.5, 6.3), yaw: Math.PI};
  const box = boxSlotInFront(me, me.yaw), at = boxInLand(box);
  const pose = homeBuildCameraPose({position: {x: me.x, y: 1.62, z: me.z}, target: {x: me.x, y: 1.62, z: me.z - 8}, fov: 72});
  const camera = new PerspectiveCamera(pose.fov, 16 / 9, .1, 100);
  camera.position.set(pose.position.x, pose.position.y, pose.position.z); camera.lookAt(pose.target.x, pose.target.y, pose.target.z); camera.updateMatrixWorld();
  const projected = new Vector3(at.x, .34, at.z).project(camera);
  check(Math.abs(projected.x) < 1 && projected.y > -.45 && projected.y < 1, 'the box top is inside the standing camera above the prompt');
  const home = {...newHome('Box'), boxes: [{i: box.i, j: box.j, eggs: 1}]};
  check(facedThing(home, me, me.yaw)?.kind === 'box', 'F and B still reach the box at its new distance');
}

// HOME-GROUND-4: play-only demands, a harmless lesson, bounded losses and the tower.
{
  const seed = 37, me = {...groundPoint(10, 10), yaw: 0};
  let home = newHome('Raid ground');
  home = markBuild(home, {kind: 'coop', i: 3, j: 5, turn: 0, stage: 0});
  home = {...home, loads: {...home.loads, coop: {i: 3, j: 5}}, eggs: 47};
  for (let n = 0; n < 4; n++) home = raiseBuild(home, 'coop');
  const legacy = {...home, version: 4, loads: {coop: home.loads.coop, shed: home.loads.shed},
    crew: {job: null, began: null, done: 0}};
  delete legacy.raids;
  const bytes = JSON.stringify(legacy), migrated = upgradeHome(legacy);
  check(readableHome(legacy) && readableHome(migrated), 'both version 4 and version 5 are readable');
  for (const key of ['pieces', 'hens', 'eggs', 'builds', 'boxes', 'crew', 'flatbed', 'lastSeen'])
    equal(migrated[key], legacy[key], 'version 5 keeps old ' + key);
  equal(JSON.stringify(legacy), bytes, 'migration never mutates the original');
  const world = newWorld({seed, night: 2});
  const land = record => openLand({...world, open: {...world.open, home: record}});
  const off = stepOpenLand(land(legacy), {...viewOf(me), homeGround: false}, 100, parts);
  equal(JSON.stringify(homeOf(off.open)), bytes, 'the off switch preserves version 4 bytes');
  let out = stepOpenLand(land(home), viewOf(me, {}, {homeClock: 1000, partOfDay: 'day'}), 10, parts);
  equal(homeOf(out.open).raids.played, 10, 'play seconds are counted');
  equal(homeOf(out.open).raids.sittings, 1, 'one outing opens one sitting');
  const deadline = homeOf(out.open).raids.nextDue;
  check(deadline >= HOME_RAID.earliest && deadline <= HOME_RAID.latest, 'the first deadline is 75 to 105 play minutes');
  out = stepOpenLand(land(homeOf(out.open)), viewOf(me, {}, {homeClock: 1000 + 3 * 86400, partOfDay: 'day'}), 0, parts);
  equal(homeOf(out.open).raids.played, 10, 'three days away add no raid time');
  equal(homeOf(out.open).raids.nextDue, deadline, 'time away does not move a deadline');
  equal(homeOf(out.open).raids.sittings, 2, 'reopening counts one new sitting');
  let eligible = {...home, raids: {...home.raids, testDone: true, nextDue: 0}};
  for (let n = 1; n <= 4; n++) {
    eligible = openHomeSitting(eligible, seed);
    equal(homeRaidDue(eligible), n < 4 ? null : 'real', 'real raid eligibility in sitting ' + n);
  }
  const far = {...me, x: me.x + 300};
  out = stepOpenLand(land(eligible), viewOf(far, {}, {partOfDay: 'day'}), 1, parts);
  out = stepOpenLand(out.open, viewOf(far, {}, {partOfDay: 'dusk'}), 1, parts);
  check(!out.open.parts.home.raid, 'an overdue raid waits while away at dusk');
  out = stepOpenLand(out.open, viewOf(me, {}, {partOfDay: 'dusk'}), 1, parts);
  check(!out.open.parts.home.raid, 'returning after dusk waits for the next dusk');
  out = stepOpenLand(out.open, viewOf(me, {}, {partOfDay: 'day'}), 1, parts);
  out = stepOpenLand(out.open, viewOf(me, {}, {partOfDay: 'dusk'}), 1, parts);
  check(out.open.parts.home.raid?.riders.length === 3, 'two bikes and a buggy arrive at the next home dusk');
  check(cues(out.events).includes(HOME_CUES.raidCall), 'the dusk call names its cue');
  const saved = JSON.parse(JSON.stringify(homeOf(out.open)));
  equal(Object.keys(saved.raids).sort(), ['played', 'sittings', 'nextDue', 'testDone', 'won', 'lost'].sort(), 'no active raid enters the record');
  check(!stepOpenLand(land(saved), viewOf(me, {}, {partOfDay: 'dusk'}), 0, parts).open.parts.home.raid, 'reopening never resumes an active raid');
  const view = {...viewOf(me), difficulty: 'easy'};
  const test = startHomeRaid(home, seed, true, 'easy');
  const lesson = stepHomeRaid(home, test, view, 60, seed);
  equal(lesson.raid.outcome, 'won', 'waiting one minute wins the test raid');
  equal(lesson.home.eggs, home.eggs, 'the test raid loses no eggs');
  check(lesson.home.raids.testDone && lesson.home.raids.won === 0 && lesson.home.raids.lost === 0, 'the test only marks its lesson complete');
  const chased = stepHomeRaid(home, test, {...view, fighter: {position: test.riders[0].position}}, 1, seed);
  check(chased.raid.riders[0].retreat, 'chasing the test bike sends it away');
  check(stepHomeRaid(home, test, {...view, onFoot: false, carPosition: test.riders[0].position}, 0, seed)
    .raid.riders[0].retreat, 'chasing in the truck also sends the test bike away');
  const shot = stepHomeRaid(home, test, {...view, actors: [{id: test.riders[0].id, health: 1}]}, 1, seed);
  check(shot.raid.riders[0].retreat, 'hitting the test bike sends it away');
  const raid = startHomeRaid(eligible, seed, false, 'easy');
  equal(raid, startHomeRaid(eligible, seed, false, 'easy'), 'the same seed and home choose the same raid');
  const grazed = stepHomeRaid(eligible, raid, {...view, actors: [{id: raid.riders[0].id, health: raid.riders[0].health - 1}]}, 0, seed);
  check(!grazed.raid.riders[0].retreat, 'a real raider does not flee after a harmless graze');
  const hurt = stepHomeRaid(eligible, raid, {...view, actors: [{id: raid.riders[0].id, health: 1}]}, 0, seed);
  check(hurt.raid.riders[0].retreat, 'a real raider below its difficulty health threshold retreats');
  let breached = newHome('Breach');
  for (let n = 0; n < 20; n++) for (const piece of [
    {i: n, j: 0, axis: 'x'}, {i: n, j: 20, axis: 'x'}, {i: 0, j: n, axis: 'z'}, {i: 20, j: n, axis: 'z'},
  ]) breached = build(breached, {kind: 'panel', ...piece});
  breached = {...breached, pieces: breached.pieces.map(piece => piece.axis === 'x' && piece.j === 0 && piece.i === 5
    ? {...piece, down: true} : piece)};
  const retreating = {...raid, entry: groundPoint(5.5, 0), normal: {x: 0, z: -1},
    riders: raid.riders.map((row, index) => ({...row, position: groundPoint(14, 14), entered: true,
      retreat: true, health: index === 0 ? row.health : 0}))};
  check(stepHomeRaid(breached, retreating, view, 240, seed).raid.riders[0].fled,
    'a retreating bike leaves through the breach instead of running into intact fence');
  const nearFence = {...retreating, riders: retreating.riders.map(row => ({...row, position: groundPoint(18, 3)}))};
  check(stepHomeRaid(breached, nearFence, view, 240, seed).raid.riders[0].fled,
    'a near-side retreat continues beyond the exit waypoint arrival tolerance');
  const inside = {...raid, seconds: 239, riders: raid.riders.map(row => ({...row, position: me, entered: true}))};
  const loss = stepHomeRaid(eligible, inside, view, 1, seed);
  equal(loss.raid.outcome, 'lost', 'a live raider inside at four minutes loses the raid');
  equal(loss.home.eggs, 43, 'a loss takes four of 47 eggs, at most a tenth');
  equal(loss.home.hens, eligible.hens, 'a loss keeps every hen');
  equal(loss.home.builds, eligible.builds, 'a loss keeps every building');
  const left = stepHomeRaid(eligible, inside, {...view, leaving: true}, 1, seed);
  equal([left.raid.outcome, left.home.eggs, left.home.raids.won, left.home.raids.lost], ['left', 47, 0, 0], 'leaving beats timeout with nothing lost or won');
  const dead = {...raid, riders: raid.riders.map(row => ({...row, health: 0}))};
  equal(stepHomeRaid(eligible, dead, view, DT, seed).raid.outcome, 'won', 'wrecking every raider wins');
  equal(stepHomeRaid(eligible, raid, view, 8, seed), stepHomeRaid(eligible, raid, view, 8, seed), 'the same inputs repeat movement and fence results');
  // HOME-SNEAKS-LAMP-AND-TOWER: a bike held at a fence inside Home Ground turns back after the give-up time, as one
  // held outside does. Here a pen of tin round him stands between him and the coop.
  {
    const pen = [{i: 14, j: 14, axis: 'x'}, {i: 14, j: 15, axis: 'x'}, {i: 14, j: 14, axis: 'z'}, {i: 15, j: 14, axis: 'z'}]
      .map(row => ({kind: 'panel', level: 2, ...row}));
    const penned = {...eligible, pieces: [...eligible.pieces, ...pen]}, middle = groundPoint(14.5, 14.5);
    const medium = startHomeRaid(penned, seed, false, 'medium'), bike = medium.riders.findIndex(row => row.kind === 'bike');
    let held = {home: penned, raid: {...medium, riders: medium.riders.map((row, n) =>
      ({...row, entered: true, position: middle, health: n === bike ? row.health : 0}))}};
    const away = {...view, difficulty: 'medium', onFoot: false, fighter: null, carPosition: groundPoint(40, 40)};
    const hold = seconds => {
      for (let t = 0; t < seconds - 1e-9; t += .25) held = stepHomeRaid(held.home, held.raid, away, .25, seed);
      return held.raid.riders[bike];
    };
    const inPen = rider => Math.abs(rider.position.x - middle.x) < 1 && Math.abs(rider.position.z - middle.z) < 1;
    const early = hold(64);
    check(!early.retreat && inPen(early) && early.blocked > 60, 'a bike held inside by a fence keeps trying for 64 seconds on Medium');
    check(hold(2).retreat, 'after 65 seconds held he turns back, inside the fence as well as out');
  }
  const panel = {kind: 'panel', i: 5, j: 0, axis: 'x'}, fenced = build(home, panel);
  const from = groundPoint(5.5, -3), to = groundPoint(5.5, 3);
  for (const [speed, kind] of [[25, 'buggy'], [40, 'bike']])
    equal(ramHomePanels(fenced, from, to, speed, kind).fallen.length, 0, 'only a buggy above 25 km/h flattens tin');
  const rammed = ramHomePanels(fenced, from, to, 26, 'buggy');
  equal(rammed.fallen.length, 1, 'a fast buggy flattens the contacted panel');
  check(!homeSolids(rammed.home, {heightAt: () => 0}).some(row => row.id === 'home/panel/x/5/0'), 'fallen tin is no longer solid');
  const down = rammed.home.pieces.find(row => row.down);
  const repaired = standPanel(rammed.home, down);
  check(homeSolids(repaired, {heightAt: () => 0}).some(row => row.id === 'home/panel/x/5/0'), 'repair restores the solid');
  const hammerAt = {...groundPoint(5.5, -.6), yaw: 0};
  const tapped = run(land(rammed.home), viewOf(hammerAt, {build: true}), DT);
  check(!homeOf(tapped.open).pieces[0].down && cues(tapped.events).includes(HOME_CUES.fenceUp), 'one B press repairs a fallen panel');
  let towerHome = markBuild(home, {kind: 'tower', i: 13, j: 7, turn: 0, stage: 0});
  towerHome = {...towerHome, loads: {...towerHome.loads, tower: {i: 13, j: 7}}};
  for (let n = 0; n < 4; n++) towerHome = raiseBuild(towerHome, 'tower');
  const row = towerHome.builds.find(row => row.kind === 'tower'), door = buildingDoor(row);
  equal(towerAtLadder(towerHome, door), row, 'F finds the finished tower ladder');
  let tower = stepHomeTower(null, row, true, DT);
  tower = stepHomeTower(tower, row, false, 2);
  equal(tower.progress, 1, 'two seconds reaches the platform');
  const pose = homeTowerPose(tower);
  check(Math.abs(pose.y - scablandsSurfaceHeightAt(pose.x, pose.z) + 1.62 - 6) < .1, 'the eye stands about six metres above the ground');
  const duel = {state: {arena: {worldJob: {open: {parts: {home: {tower}}}}}}};
  equal(homeRocketReach(duel), 1.25, 'the tower extends rocket reach by a quarter');
  equal(selectFootGear(duel, 2), false, 'the hammer cannot replace the launcher on the tower');
  tower = stepHomeTower(tower, row, true, 1);
  check(tower.progress > 0 && tower.progress < 1, 'F starts the climb down');
  equal(stepHomeTower(tower, row, false, 1), null, 'two seconds returns to the ground');
  const second = {kind: 'tower', i: 16, j: 7, turn: 0, stage: 0};
  towerHome = markBuild(towerHome, second);
  towerHome = {...towerHome, loads: {...towerHome.loads, tower: {i: 16, j: 7}}};
  equal(crewOffer(towerHome), second, 'builders can raise the second tower after the first');
  check(readableHome(towerHome), 'a tower and raid record round-trip as version 5');
  const game = new LegacyRoadsideDuel({seed});
  game.startCampaign({mode: 'wasteland', car: 'falcone_f42', startStage: 0, discoveredGate: true, seed});
  Object.assign(game.state, {status: 'racing', countdown: 0, speedMph: 0});
  game.state.input.interact = true;
  for (let n = 0; n < 25; n++) stepFootTransition(game, DT);
  game.state.input.interact = false;
  const top = {row, progress: 1, direction: 0};
  const live = {on: true, raid, tower: top};
  const job = {actors: [], job: {steps: [{kind: 'roam'}], stepIndex: 0},
    open: {world: {seed}, parts: {home: live}}};
  game.state.arena = {worldJob: job, participants: [{id: 'player'}]};
  syncHomeGround(game, job);
  equal(job.actors.length, 3, 'raid actors enter the existing combat hit pipeline');
  check(job.actors.every(actor => actor.homeRaid && actor.ambushKey), 'home combat bodies cannot revive as roadside raiders');
  equal(game.state.fighter.y, homeTowerPose(top).y, 'the adapter puts the real fighter on the platform');
  // HOME-SNEAKS-LAMP-AND-TOWER: the climb ends at the ladder head, and on top the lookout is held within a metre of the
  // deck's middle. The walk across the deck, against the tower's real walking outline, is checked in home-walk-checks.mjs.
  {
    const fighter = game.state.fighter, head = homeTowerPose(top), middle = buildInLand(row);
    check(Math.abs(Math.hypot(head.x - middle.x, head.z - middle.z) - HOME_TOWER.ladderHead) < 1e-9 &&
      Math.hypot(head.x - door.x, head.z - door.z) < Math.hypot(middle.x - door.x, middle.z - door.z),
      'the climb ends at the ladder head, on the ladder side of the middle');
    Object.assign(fighter, {x: middle.x - 3, z: middle.z + 2.5, speed: FIGHTER_RULES.walkMetersPerSecond});
    syncHomeGround(game, job);
    check(Math.abs(fighter.x - middle.x + HOME_TOWER.walk) < 1e-9 && Math.abs(fighter.z - middle.z - HOME_TOWER.walk) < 1e-9,
      'the lookout is held within a metre of the middle, so the ladder gap never lets him off the deck');
    equal([fighter.y, fighter.speed], [head.y, FIGHTER_RULES.walkMetersPerSecond], 'he stays on the platform, walking');
    const ladder = {row, progress: .5, direction: -1}, rung = homeTowerPose(ladder);
    live.tower = ladder; syncHomeGround(game, job);
    equal([fighter.x, fighter.z, fighter.speed], [rung.x, rung.z, 0], 'on the ladder he keeps to its line');
    live.tower = top; syncHomeGround(game, job);
  }
  game.state.fighterInput = {fire: true};
  stepFootWeapons(game, DT);
  const rocket = game.state.combat.projectiles.find(item => item.kind === 'rpg');
  check(rocket && rocket.y > game.state.fighter.y, 'a real rocket launches from the raised fighter');
  equal(rocket.lifetimeSeconds, COMBAT_TUNING.foot.rpgLifetimeSeconds * 1.25, 'the actual rocket flies a quarter longer');
  // Keep this shot clear of terrain and bodies while checking actual expiration, not only launch data.
  Object.assign(rocket, {y: 1000, vy: 0, age: COMBAT_TUNING.foot.rpgLifetimeSeconds});
  stepProjectiles(game, DT);
  check(game.state.combat.projectiles.includes(rocket), 'an unlocked tower rocket survives the ordinary range limit');
  rocket.age = rocket.lifetimeSeconds;
  stepProjectiles(game, DT);
  check(!game.state.combat.projectiles.includes(rocket), 'the tower rocket expires at its extended limit');
  const victim = job.actors[0];
  damageRaider(game, victim, victim.health);
  const hit = stepHomeRaid(eligible, raid, {...view, actors: job.actors}, DT, seed);
  equal(hit.raid.riders[0].health, 0, 'combat damage reaches the raid rule');
  live.raid = null; live.tower = null;
  syncHomeGround(game, job);
  equal(job.actors.length, 0, 'ending the raid removes its combat bodies');
  equal(game.state.fighter.y, scablandsSurfaceHeightAt(door.x, door.z), 'climbing down restores the ground');
}

// Step 4B through the real home part: F release, offline/online time, reloads and a read-only look.
{
  const world = newWorld({seed: 5, night: 2});
  const land = home => openLand({...world, open: {...world.open, home}});
  const gate = {kind: 'gate', i: 8, j: 0, axis: 'x'};
  const shed = {kind: 'shed', i: 2, j: 8, turn: 0, stage: 4};
  const point = {...groundPoint(10, 10), yaw: .3};
  const loot = ['bike', 'buggy', 'crate', 'crate'].map(kind => ({kind, position: {...point}, worth: kind === 'bike' ? 6 : kind === 'buggy' ? 15 : 4}));
  const home = {...build(newHome('Haul', 1000), gate), builds: [shed], loot, eggs: 9};
  const drive = viewOf(null, {}, {homeClock: 1000, homeVehicle: 'flatbed', carPosition: point, homeCarHeading: .7, speedKmh: 0});
  let out = stepOpenLand(land(home), drive, 0, parts);
  check(out.open.parts.home.prompt.includes('load this bike'), 'a stopped flatbed offers the nearby wreck');
  out = stepOpenLand(out.open, {...drive, interact: true}, .5, parts);
  out = stepOpenLand(out.open, drive, DT, parts);
  equal(lootOnBed(homeOf(out.open)).length, 0, 'holding F never loads a wreck');
  out = stepOpenLand(out.open, {...drive, interact: true}, DT, parts);
  out = stepOpenLand(out.open, drive, DT, parts);
  equal(lootOnBed(homeOf(out.open)).length, 1, 'one short release loads one wreck');
  check(cues(out.events).includes(HOME_CUES.lootOn), 'the loading cue is named');
  const saved = JSON.parse(JSON.stringify(homeOf(out.open)));
  const reopened = stepOpenLand(land(saved), {...drive, homeClock: saved.lastSeen}, 0, parts);
  equal(homeOf(reopened.open).loot, saved.loot, 'carried and ground loot survive a new outing');
  const look = createHomeGroundView(), before = JSON.stringify(reopened.open);
  look.update({open: reopened.open}, {}, 0);
  const bike = look.group.getObjectByName('home-raid-bike');
  const buggy = look.group.getObjectByName('home-raid-buggy');
  const crate = look.group.getObjectByName('home-raid-crate');
  check(bike.visible && buggy.visible && crate.visible, 'the existing raider look draws the wrecks and dropped crates');
  check(bike.position.y > scablandsSurfaceHeightAt(point.x, point.z) + 1, 'carried loot rests on the flatbed');
  check(bike.rotation.z !== 0 && buggy.children.some(mesh => mesh.scale.y < 1), 'wrecks tip and dent the existing models');
  equal(JSON.stringify(reopened.open), before, 'drawing wrecks never changes the saved loot');
  const unload = {...drive, carPosition: buildingDoor(shed)};
  out = stepOpenLand(reopened.open, {...unload, interact: true}, DT, parts);
  out = stepOpenLand(out.open, unload, DT, parts);
  equal([homeOf(out.open).scrap, homeOf(out.open).eggs, out.open.parts.home.loadKg], [6, 9, 0], 'shed delivery preserves eggs and clears load mass');
  check(cues(out.events).includes(HOME_CUES.lootOff), 'unloading names its cue');
  look.update({open: out.open}, {}, 1);
  check(!bike.visible, 'a delivered wreck is removed from the drawing');
  look.dispose();
  const news = newsBoardSpot(gate), at = {...news, x: news.x - 5, yaw: 0};
  const read = viewOf(at, {}, {homeClock: 1000});
  out = stepOpenLand(land(home), read, 0, parts);
  equal(out.open.parts.home.prompt, HOME_WORDS.cartersOffer, 'the news board offers the carters');
  // A late handoff must not count the time spent before F was pressed.
  out = stepOpenLand(out.open, {...read, interact: true}, 600, parts);
  const sent = JSON.parse(JSON.stringify(homeOf(out.open)));
  equal(sent.carters.began, 1600, 'the carters begin at the supplied current moment');
  check(cues(out.events).includes(HOME_CUES.cartersGo), 'sending names its cue');
  out = stepOpenLand(out.open, read, 1799, parts);
  const mid = JSON.parse(JSON.stringify(homeOf(out.open)));
  equal(mid.scrap, 0, 'half an online hour does not deliver');
  const backward = stepOpenLand(land(mid), {...read, homeClock: 900}, 0, parts);
  equal(homeOf(backward.open).lastSeen, mid.lastSeen, 'a backward clock keeps the last counted moment');
  equal(homeOf(backward.open).scrap, 0, 'a backward clock never pays early');
  const resumed = stepOpenLand(backward.open, {...read, homeClock: 900}, 1801, parts);
  const away = stepOpenLand(land(mid), {...read, homeClock: 5200}, 0, parts);
  const online = stepOpenLand(out.open, read, 1801, parts);
  for (const result of [resumed, away, online]) {
    equal([homeOf(result.open).scrap, homeOf(result.open).loot.length, homeOf(result.open).carters.began], [24, 0, null],
      'online, offline and backward-clock resumed play pay the same 24 scrap');
    check(cues(result.events).includes(HOME_CUES.cartersBack), 'the return cue is named once');
    check(boardLines(result.open.parts.home.opened, homeOf(result.open)).includes("Tin Town's carters brought in 24 scrap and kept 5 as their pay."),
      'the board reports net scrap and rounded pay');
  }
  const again = stepOpenLand(land(homeOf(away.open)), {...read, homeClock: 8800}, 0, parts);
  equal(homeOf(again.open).scrap, 24, 'reopening after completion cannot pay again');
  check(!cues(again.events).includes(HOME_CUES.cartersBack), 'reopening does not repeat the return cue');
  const off = stepOpenLand(land(mid), {...read, homeGround: false, homeClock: 8800}, 100, parts);
  equal(JSON.stringify(homeOf(off.open)), JSON.stringify(mid), 'the off switch leaves version 6 and the carter job untouched');
  const {loot: _loot, scrap: _scrap, carters: _carters, ...old} = home;
  const version5 = {...old, version: 5};
  equal(JSON.stringify(homeOf(stepOpenLand(land(version5), {...read, homeGround: false}, 100, parts).open)), JSON.stringify(version5),
    'the off switch preserves version 5 byte for byte');
  for (const piece of [null, {...loot[0], kind: {toString: null}}, {...loot[0], kind: ['bike']}]) {
    const damaged = {...home, loot: [piece]};
    check(!readableHome(damaged), 'damaged loot kinds are rejected without throwing');
    equal(savedOpenRecord({story: {version: 1, open: {...world.open, home: damaged}}}), null, 'a damaged version 6 save refuses cleanly');
    check(!settleOpenWorld({}, {...world, open: {...world.open, home: damaged}}).ok, 'a damaged version 6 record cannot replace a save');
  }
  for (const record of [saved, mid, homeOf(away.open)]) {
    const settled = settleOpenWorld({}, {...world, open: {...world.open, home: record}});
    check(settled.ok, 'version 6 settles through the actual save writer');
    equal(savedOpenRecord(settled.profile).home, record, 'carried loot, active carters and stored scrap each survive the save round trip');
  }
}

{
  const home = newHome('Seated conversation');
  const view = {onFoot: false, homeTalking: true, carPosition: {...groundPoint(12, 11)}, homeCarHeading: 0,
    homeMachineInput: {toggle: true, job: true, work: true, unload: true, drive: {forward: 1}, joints: {boom: 1}}};
  const seated = stepHomeDigger(null, home, {...view, homeTalking: false, homeMachineInput: {toggle: true, joints: {}, drive: {}}}, DT);
  const talking = stepHomeDigger(seated.state, home, view, DT);
  equal(talking.state.machine, seated.state.machine, 'a seated talk leaves the excavator pose alone');
  equal(talking.state.mode, seated.state.mode, 'held machine commands do not change mode in a talk');
  equal(talking.events, [], 'a seated talk produces no machine work events');
}

// Step 5 through the enabled part: choose a mark, drill, leave, resume, fit the pump and read a tank.
{
  let home = newHome('Well and tank', 1000);
  const coop = {kind: 'coop', i: 2, j: 8, turn: 0, stage: 0};
  home = markBuild(home, coop); home = {...home, loads: {...home.loads, coop: {i: 2, j: 8}}};
  for (let n = 0; n < 4; n++) home = raiseBuild(home, coop);
  home = {...home, builds: [...home.builds, {kind: 'tower', i: 2, j: 14, turn: 0, stage: 4}]};
  const world = newWorld({seed: 42, night: 2});
  const land = saved => openLand({...world, open: {...world.open, home: saved}});
  const me = {...groundPoint(12.5, 10.6), yaw: 0};
  let out = run(land(home), viewOf(me, {}, {homeClock: 1000}), DT);
  out.open.parts.home.kind = 'tower';
  out = run(out.open, viewOf(me, {piece: true}, {homeClock: 1000}), DT);
  equal(out.open.parts.home.kind, 'well', 'G offers the well after the completed tower');
  out = run(out.open, viewOf(me, {build: true}, {homeClock: 1000}), DT);
  check(homeOf(out.open).well?.water > 0, 'B marks a real seeded well');
  const marked = homeOf(out.open), at = wellInLand(marked.well);
  const drive = extra => viewOf(null, {}, {homeClock: 1100, homeVehicle: 'drill', carPosition: at, homeCarHeading: 0,
    speedKmh: 0, ...extra});
  out = stepOpenLand(land(marked), drive({homeMachineInput: {toggle: true, drive: {}, joints: {}, drill: {feed: 0}}}), DT, parts);
  check(out.open.parts.home.drilling && cues(out.events).includes(HOME_CUES.drillLower), 'B lowers the stopped borrowed rig over the mark');
  out = stepOpenLand(out.open, drive({homeMachineInput: {work: true, drive: {}, joints: {}, drill: {feed: .5}}}), 20, parts);
  const depth = homeOf(out.open).well.depth;
  check(depth > 0, 'Space feeds the real drill through the home part');
  const seated = out.open.parts.home;
  const talking = stepOpenLand(out.open, drive({homeTalking: true,
    homeMachineInput: {toggle: true, work: true, drive: {forward: 1}, drill: {feed: 1}}}), DT, parts);
  equal(talking.open.parts.home.drilling, true, 'talk leaves the borrowed drill mast deployed');
  equal(talking.open.parts.home.drillRig, seated.drillRig, 'talk leaves the drill pose and hole alone');
  equal(homeOf(talking.open).well.depth, depth, 'held feed does no work while talking');

  const middle = JSON.parse(JSON.stringify(homeOf(out.open)));
  out = stepOpenLand(land(middle), drive({homeClock: 5000}), DT, parts);
  equal(homeOf(out.open).well.depth, depth, 'an outing away never drills on the real clock');
  out = stepOpenLand(out.open, drive({homeClock: 5000, homeMachineInput: {toggle: true, drive: {}, joints: {}, drill: {feed: 0}}}), DT, parts);
  const drillEvents = [];
  for (let seconds = 0; homeOf(out.open).well.depth < middle.well.water && seconds < 600; seconds += .25) {
    out = stepOpenLand(out.open, drive({homeClock: 5000, homeMachineInput: {work: true, drive: {}, joints: {}, drill: {feed: .5}}}), .25, parts);
    drillEvents.push(...out.events);
  }
  equal(homeOf(out.open).well.depth, middle.well.water, 'the resumed outing stops at the same water depth');
  check(cues(drillEvents).includes(HOME_CUES.drillRock) && cues(drillEvents).includes(HOME_CUES.drillWater), 'rock and water have distinct home cues');
  const foot = {...at, z: at.z - 1.6, yaw: 0};
  out = run(out.open, viewOf(foot, {}, {homeClock: 5000}), DT);
  out = run(out.open, viewOf(foot, {build: true}, {homeClock: 5000}), 3);
  check(!homeOf(out.open).well.pump, 'half the hammering time does not fit the pump');
  out = run(out.open, viewOf(foot, {build: true}, {homeClock: 5000}), 3.1);
  check(homeOf(out.open).well.pump && cues(out.events).includes(HOME_CUES.pumpFit), 'six held seconds fits the pump with its own cue');
  home = homeOf(out.open);
  const tank = {kind: 'tank', i: 14, j: 12, turn: 0, stage: 0, litres: 0, filled: null};
  home = markBuild(home, tank);
  home = transferHomeLoad(home, {vehicle: 'flatbed', position: HOME_LOAD_STACK, speedKmh: 0});
  equal(home.loads.tank, 'bed', 'the marked tank load is chosen before unmarked shed and tower loads');
  home = transferHomeLoad(home, {vehicle: 'flatbed', position: buildInLand(tank), speedKmh: 0});
  equal(home.loads.tank, {i: tank.i, j: tank.j}, 'the existing flatbed delivery supplies the tank');
  for (let n = 0; n < 4; n++) home = raiseBuild(home, tank);
  const completedAt = home.lastSeen;
  const reader = {...buildingDoor(tank), yaw: Math.PI};
  out = stepOpenLand(land(home), viewOf(reader, {}, {homeClock: completedAt + HOME_TANK.seconds / 2, interact: true}), 0, parts);
  equal(homeOf(out.open).builds.at(-1).litres, HOME_TANK.litres / 2, 'six closed hours fills the tank through the actual outing clock');
  check(out.requests.some(request => request.text?.includes('500 of its 1000 litres.')), 'F at the tank reads its current water in a whole sentence');
  const readOnly = JSON.stringify(out.open);
  const look = createHomeGroundView(); look.update({open: out.open}, null, 1);
  check(look.group.getObjectByName('home-hand-pump')?.visible, 'the completed hand pump is drawn');
  check(look.group.getObjectByName('home-well-tank-pipe')?.visible, 'the connected tank has a drawn pipe');
  equal(JSON.stringify(out.open), readOnly, 'drawing the pump, water gauge and pipe never changes saved water'); look.dispose();
  const kept = homeOf(out.open), snapshot = JSON.stringify(kept);
  const settled = settleOpenWorld({}, {...world, open: {...world.open, home: kept}});
  check(settled.ok, 'the version 7 well and tank settle through the real save writer');
  equal(savedOpenRecord(settled.profile).home, kept, 'a version 7 save round trip keeps the well, water and clock');
  equal(JSON.stringify(homeOf(stepOpenLand(land(kept), viewOf(reader, {}, {homeGround: false, homeClock: 999999}), 100, parts).open)), snapshot,
    'with the switch off no well or tank field is touched');
  out = stepOpenLand(land(kept), viewOf(reader, {}, {homeClock: completedAt + HOME_TANK.seconds}), 0, parts);
  equal(homeOf(out.open).builds.at(-1).litres, HOME_TANK.litres, 'two separate outings total twelve real hours without double counting');
  // A crew-built tank starts filling only after its lid is complete, even when both events happened offline.
  const second = {...tank, i: 14, j: 9, turn: 1};
  let crew = {...home, lastSeen: 1000, builds: home.builds.map(row => row.kind === 'tank' ? {...row, filled: 1000} : row)};
  crew = markBuild(crew, second); crew = {...crew, loads: {...crew.loads, tank: {i: second.i, j: second.j}}};
  crew = handToCrew(crew, second, 1000);
  check(crew.crew.job?.kind === 'tank', 'a later tank uses the existing taught crew rule');
  const work = ripenHome(crew, 3600 + HOME_TANK.seconds / 2);
  equal(work.home.builds.at(-1).litres, HOME_TANK.litres / 2, 'crew construction time is not counted as filling time');
  // Version 6 is read unchanged, including loot and a carter contract, then gains only the two new fields.
  const legacy = {...home, version: 6, builds: home.builds.filter(row => row.kind !== 'tank'),
    loot: [{kind: 'crate', position: 'bed', worth: 4}], scrap: 123, carters: {began: home.lastSeen - 10}, loads: {...home.loads}};
  delete legacy.orders; delete legacy.filled; delete legacy.darkEggs;
  delete legacy.well; delete legacy.loads.tank; delete legacy.loads.greenhouse; delete legacy.loads.hut;
  const bytes = JSON.stringify(legacy);
  check(readableHome(legacy), 'a real version 6 home remains readable');
  const upgraded = upgradeHome(legacy), {well: freshWell, ...old} = upgraded;
  delete old.orders; delete old.filled; delete old.darkEggs;
  old.loads = {...old.loads}; delete old.loads.tank; delete old.loads.greenhouse; delete old.loads.hut;
  equal({...old, version: 6}, legacy, 'version 7 preserves every version 6 value, including the active carters and cargo');
  equal(freshWell, null, 'old homes gain no automatic well');
  equal(JSON.stringify(legacy), bytes, 'upgrading version 6 never mutates the source');
}


// Step 5B: the same crops and water across outings, time partitions, save versions and the real controls.
{
  let home = newHome('Garden', 1000);
  home = {...home, builds: [{kind: 'tank', i: 5, j: 5, turn: 0, stage: 4, litres: 10, filled: 1000}]};
  home = buildBed(home, {i: 3, j: 5, turn: 0});
  home = plantCrop(home, 0);
  equal(home.beds[0].crop, 'spinach', 'the first available seed plants spinach');
  equal(plantCrop({...home, beds: [{...home.beds[0], crop: null, grown: 0}]}, 0, false, 'firePeppers').beds[0].crop, null,
    'a power food cannot be planted outside glass');
  const world = newWorld({seed: 5, night: 2}), land = saved => openLand({...world, open: {...world.open, home: saved}});
  const me = {...groundPoint(18, 18), yaw: 0};
  const after = (saved, moment) => homeOf(stepOpenLand(land(saved), viewOf(me, {}, {homeClock: moment}), 0, parts).open);
  const ripe = after(home, 4600);
  equal(ripe.beds[0].grown, 3600, 'spinach ripens across a closed game through the actual supplied clock');
  equal(after(ripe, 4600).beds, ripe.beds, 'reopening at the same moment cannot grow twice');
  equal(after(ripe, 500).beds, ripe.beds, 'a backward clock preserves a ripe crop');
  const dry = {...home, builds: home.builds.map(row => ({...row, litres: 0}))};
  equal(after(dry, 90000).beds, dry.beds, 'a dry bed waits for a whole day and never dies');
  const unclockedTank = {...dry, well: {i: 6, j: 8, depth: 10, water: 10, pump: true},
    builds: dry.builds.map(row => ({...row, filled: null}))};
  equal(after(unclockedTank, 4600).beds, after(after(unclockedTank, 2800), 4600).beds,
    'an older tank with no fill stamp starts at the known interval and gives identical split growth');
  equal(after(unclockedTank, 4600).beds[0].grown, 3600, 'the null-stamp tank begins watering at the known interval start');
  const far = {...home, builds: home.builds.map(row => ({...row, i: 17, j: 17}))};
  equal(after(far, 90000).beds, far.beds, 'water farther than twelve metres cannot grow a bed');
  const gathered = harvestCrop(ripe, 0);
  equal([gathered.vegetables.spinach, gathered.beds[0].crop, gathered.seeds.spinach], [1, null, 6], 'harvesting stores food and returns its seed');
  equal(harvestCrop(gathered, 0), gathered, 'an empty bed cannot be harvested twice');
  let growing = plantCrop(gathered, 0);
  equal(growing.beds[0].crop, 'carrots', 'the next planting rotates to carrots');
  equal(after(growing, 4600 + 14400).beds[0].grown, 14400, 'carrots need four watered hours');
  growing = plantCrop({...gathered, beds: [{...gathered.beds[0]}]}, 0, false, 'beans');
  equal(after(growing, 4600 + 28800).beds[0].grown, 28800, 'plain beans need eight watered hours');
  equal(bedRefusal(home, {i: 4, j: 5, turn: 1}), 'onTop', 'turned beds cannot overlap existing beds');
  equal(buildRefusal(home, {kind: 'greenhouse', i: 2, j: 4, turn: 0, stage: 0}), 'onTop', 'a greenhouse cannot cover a bed');
  equal(refusal(home, {kind: 'panel', i: 3, j: 5, axis: 'x'}), 'onTop', 'a later fence cannot cross a bed');
  // Construction time is excluded, even when the tank finishes halfway through one closed-game catch-up.
  let crew = {...dry, well: {i: 6, j: 8, depth: 10, water: 10, pump: true}};
  const tank = {kind: 'tank', i: 7, j: 6, turn: 0, stage: 0, litres: 0, filled: null};
  crew = {...crew, builds: crew.builds.map(row => ({...row, i: 17, j: 17}))};
  crew = markBuild(crew, tank); crew = {...crew, loads: {...crew.loads, tank: {i: tank.i, j: tank.j}}};
  crew = handToCrew(crew, tank, 1000);
  const once = after(crew, 1000 + 5400), split = after(after(crew, 1000 + 3600), 1000 + 5400);
  equal(once.beds[0].grown, 1800, 'a crew-built tank waters only the time after completion');
  equal(once.beds, split.beds, 'splitting at tank completion preserves the same crop sums');
  const glass = {kind: 'greenhouse', i: 7, j: 4, turn: 1, stage: 0};
  home = markBuild(home, glass);
  home = transferHomeLoad(home, {vehicle: 'flatbed', position: HOME_LOAD_STACK, speedKmh: 0});
  equal(home.loads.greenhouse, 'bed', 'the greenhouse load uses the existing flatbed');
  home = transferHomeLoad(home, {vehicle: 'flatbed', position: buildInLand(glass), speedKmh: 0});
  for (let n = 0; n < 3; n++) home = raiseBuild(home, glass);
  equal(home.pots, [], 'unfinished glass has no working pots');
  home = raiseBuild(home, glass);
  equal(home.pots.length, 6, 'the fourth greenhouse stage provides exactly six pots');
  home = plantCrop(home, 0, true, 'firePeppers'); home = plantCrop(home, 1, true, 'jumpingBeans');
  check(readableHome(home), 'beds, greenhouse and planted pots form a readable version 8 record');
  const doorVisit = stepOpenLand(land(home), viewOf({...buildingDoor(glass), yaw: glass.turn * Math.PI / 2 + Math.PI}, {},
    {homeClock: home.lastSeen, interact: true}), 0, parts);
  check(doorVisit.open.parts.home.prompt === HOME_WORDS.glassReady && !doorVisit.requests.some(row => row.type === 'say' && !row.text),
    'the greenhouse door invites planting and never reads the shed or an empty sentence');
  const powersRipe = after(home, 1000 + 43200);
  equal(powersRipe.pots.slice(0, 2).map(row => row.grown), [43200, 43200], 'both power foods need twelve watered real hours');
  const chunked = after(after(home, 1000 + 12345), 1000 + 43200);
  equal(chunked.pots, powersRipe.pots, 'separate closed-game visits give identical pot growth');
  let stocked = harvestCrop(harvestCrop(powersRipe, 0, true), 1, true);
  stocked = {...stocked, foods: {...stocked.foods, firePeppers: 3}};
  const packed = packTin(stocked);
  equal(packed.tin.length, 3, 'the tin holds exactly three foods');
  equal(Object.values(packed.foods).reduce((a, b) => a + b, 0), 1, 'packing takes only the three foods put in the tin');
  equal(packTin(packed), packed, 'packing a full tin cannot spend food');
  const lunch = {...packed, tin: ['firePeppers', 'jumpingBeans', null]};
  let ate = eatFromTin(lunch, 0, {firePeppers: 0, jumpingBeans: 0});
  equal([ate.home.tin[0], ate.powers.firePeppers], [null, 90], 'eating consumes one pepper and starts ninety play seconds');
  ate = eatFromTin(ate.home, 1, ate.powers);
  equal(ate.powers.jumpingBeans, 120, 'jumping beans last two play minutes');
  equal(stepHomePowers(ate.powers, 90), {firePeppers: 0, jumpingBeans: 30}, 'both powers count down independently');
  equal(stepHomePowers(ate.powers, 120), {firePeppers: 0, jumpingBeans: 0}, 'both powers end without another key');
  equal([powerStrength(20), powerStrength(10), powerStrength(0)], [1, .5, 0], 'the final twenty seconds ease powers back to normal');
  const controls = footControlInput({Digit4: true, Digit5: true, Digit6: true}, {});
  check(controls.homeEat1 && controls.homeEat2 && controls.homeEat3, 'the three free number keys reach foot input');
  let outing = stepOpenLand(land(lunch), viewOf(me, {eat1: true}, {homeClock: lunch.lastSeen}), 0, parts);
  equal(homeOf(outing.open).tin[0], null, 'the real home part eats a tin slot on a fresh key press');
  check(cues(outing.events).includes(HOME_CUES.eat), 'eating names its sound cue');
  outing = stepOpenLand(outing.open, viewOf(me, {eat1: true, burst: true, forward: true}), 5, parts);
  check(outing.open.parts.home.burst.active && outing.open.parts.home.powers.firePeppers === 85, 'a pepper keeps the third speed beyond three seconds');
  outing = stepOpenLand(outing.open, viewOf(me), 85, parts);
  check(cues(outing.events).includes(HOME_CUES.powerEnd) && outing.open.parts.home.powers.firePeppers === 0, 'the part ends the power with its cue');
  const talking = stepOpenLand(land(lunch), viewOf(me, {eat1: true}, {homeTalking: true}), 0, parts);
  equal(homeOf(talking.open).tin, lunch.tin, 'talk cannot eat a lunch slot');
  const settled = settleOpenWorld({}, {...world, open: {...world.open, home: lunch}});
  check(settled.ok, 'version 8 settles through the real save writer');
  equal(savedOpenRecord(settled.profile).home, lunch, 'the saved beds, pots, seeds, stores and tin round-trip exactly');
  const legacy = {...home, version: 7, builds: home.builds.filter(row => row.kind !== 'greenhouse'), loads: {...home.loads},
    well: {i: 10, j: 10, depth: 7, water: 12, pump: false}, scrap: 87, carters: {began: 950}, loot: [{kind: 'crate', position: 'bed', worth: 4}]};
  delete legacy.orders; delete legacy.filled; delete legacy.darkEggs;
  delete legacy.loads.greenhouse; delete legacy.loads.hut;
  for (const key of Object.keys(newGarden())) delete legacy[key];
  const bytes = JSON.stringify(legacy);
  check(readableHome(legacy), 'a genuine version 7 record remains readable');
  const upgraded = upgradeHome(legacy);
  for (const [key, value] of Object.entries(legacy)) if (key !== 'version')
    equal(upgraded[key], key === 'loads' ? {...value, greenhouse: 'stack', hut: 'stack'} : value, 'version 8 preserves version 7 field ' + key);
  equal(JSON.stringify(legacy), bytes, 'migration never mutates the original version 7 record');
  equal(homeOf(stepOpenLand(land(legacy), viewOf(me, {}, {homeGround: false}), 10, parts).open), legacy, 'the off switch keeps version 7 byte-for-byte');
  for (const bad of [{...home, tin: [{toString: null}, null, null]},
    {...home, beds: [{...home.beds[0], crop: {toString: null}}]}, {...home, tin: [null, null, null, null]}, {...home, seeds: {...home.seeds, spinach: -1}},
    {...home, beds: [{...home.beds[0], crop: 'firePeppers'}]}, {...home, pots: home.pots.slice(1)},
    {...home, pots: home.pots.map((row, n) => n ? row : {...row, grown: Infinity})}])
    check(!readableHome(bad), 'a malformed garden record cannot overwrite a good save');
  const drawnOpen = stepOpenLand(land(powersRipe), viewOf(me, {}, {homeClock: powersRipe.lastSeen}), 0, parts).open;
  const beforeDraw = JSON.stringify(drawnOpen), look = createHomeGroundView(); look.update({open: drawnOpen}, null, 1);
  check(look.group.getObjectByName('home-greenhouse')?.visible && look.group.getObjectByName('home-pot/7/4/0')?.visible,
    'the greenhouse and its pots are drawn at their saved places');
  equal(JSON.stringify(drawnOpen), beforeDraw, 'drawing crops never advances their clock or changes the save'); look.dispose();
  check(homeFootPlatforms(powersRipe, () => 0).some(row => row.y === 3.1), 'the finished greenhouse roof can receive a jumping fighter');
}



// G, held hammering and F complete the bed loop with the same real home part used in play.
{
  let home = newHome('Hand Garden', 1000);
  const coop = {kind: 'coop', i: 2, j: 8, turn: 0, stage: 0};
  home = markBuild(home, coop); home = {...home, loads: {...home.loads, coop: {i: coop.i, j: coop.j}}};
  for (let n = 0; n < 4; n++) home = raiseBuild(home, coop);
  home = {...home, builds: [...home.builds, {kind: 'tank', i: 12, j: 13, turn: 0, stage: 4, litres: 10, filled: 1000}]};
  const world = newWorld({seed: 5, night: 2}), land = saved => openLand({...world, open: {...world.open, home: saved}});
  const me = {...groundPoint(14, 12), yaw: 0};
  let out = stepOpenLand(land(home), viewOf(me, {}, {homeClock: 1000}), 0, parts);
  for (let n = 0; n < 10 && out.open.parts.home.kind !== 'bed'; n++) {
    out = run(out.open, viewOf(me, {piece: true}), DT); out = run(out.open, viewOf(me), DT);
  }
  equal(out.open.parts.home.kind, 'bed', 'G offers the garden bed after the tank');
  out = run(out.open, viewOf(me, {build: true}), 2.6);
  equal(homeOf(out.open).beds.length, 1, 'holding B hammers up a one-by-two-cell bed in seconds');
  const at = cropInLand(homeOf(out.open), homeOf(out.open).beds[0]);
  const tending = {x: at.x, z: at.z - 2.5, yaw: 0};
  out = run(out.open, viewOf(tending, {}, {interact: true}), DT);
  equal(homeOf(out.open).beds[0].crop, 'spinach', 'F at the empty bed plants the next seed');
  check(cues(out.events).includes(HOME_CUES.plant), 'planting uses the named bed cue');
  const planted = homeOf(out.open);
  out = stepOpenLand(land(planted), viewOf(tending, {}, {homeClock: planted.lastSeen + 3600, interact: true}), 0, parts);
  equal(homeOf(out.open).vegetables.spinach, 1, 'F at the ripe bed harvests into the vegetable store');
  check(cues(out.events).includes(HOME_CUES.harvest), 'harvesting uses the named bed cue');
  let stored = homeOf(out.open);
  const shed = {kind: 'shed', i: 6, j: 10, turn: 0, stage: 0};
  stored = markBuild(stored, shed); stored = {...stored, loads: {...stored.loads, shed: {i: shed.i, j: shed.j}}};
  for (let n = 0; n < 4; n++) stored = raiseBuild(stored, shed);
  stored = {...stored, foods: {...stored.foods, firePeppers: 1, jumpingBeans: 1}};
  out = stepOpenLand(land(stored), viewOf({...buildingDoor(shed), yaw: Math.PI}, {}, {homeClock: stored.lastSeen, interact: true}), 0, parts);
  equal(homeOf(out.open).tin, ['firePeppers', 'jumpingBeans', null], 'F at the shed packs harvested power food into the tin');
  check(out.requests.some(row => row.text?.includes('Press 4, 5 or 6')), 'the shed explains the free eating keys');
}

// Power foods reach the fixed-step walker, including safe landings and the walk off a roof.
{
  const course = {def: {}, groundAt: (s, lateral) => ({x: lateral, y: 0, z: s, heading: 0}),
    nearest: (x, z) => ({s: z, lateral: x}), obstaclesNear: () => []};
  const car = {s: 0, lateral: 0};
  const deckCar = {s: -415, lateral: -45}, sailor = createFighter(course, deckCar, deckCar);
  Object.assign(sailor, {y: 4, groundY: 4, deckPlate: 'good-hope-deck'});
  for (let n = 0; n < 30; n++) stepFighter(course, deckCar, sailor, {homePlatforms: []});
  equal(sailor.y, 4, 'home floor support leaves a stationary fighter on the existing ship deck');
  for (let n = 0; n < 30; n++) stepFighter(course, deckCar, sailor, {forward: true, homePlatforms: []});
  equal(sailor.y, 4, 'home floor support leaves the existing deck walking rules in charge');
  for (const height of [1.8, 2.5, 4.4]) {
    const fighter = createFighter(course, car, {s: 0, lateral: 0});
    const platforms = [{x: 0, z: 5, halfX: 2, halfZ: height === 1.8 ? .12 : 2, heading: 0, y: height}];
    let peak = 0;
    for (let n = 0; n < 360; n++) {
      stepFighter(course, car, fighter, {jump: n === 0, forward: fighter.z < 5, homeJumpMeters: 6, homePlatforms: platforms});
      peak = Math.max(peak, fighter.y);
    }
    check(peak > 5.9 && peak < 6.1, 'jumping beans lift the real walker six metres');
    equal(fighter.y, height, 'the walker lands on the wall, roof or tower rather than falling through it');
    for (let n = 0; n < 240; n++) stepFighter(course, car, fighter, {forward: true, homePlatforms: platforms});
    equal(fighter.y, 0, 'walking off the raised surface returns to the ground');
  }
  const game = new LegacyRoadsideDuel({seed: 5});
  game.startCampaign({mode: 'wasteland', car: 'falcone_f42', startStage: 0, discoveredGate: true, seed: 5});
  Object.assign(game.state, {status: 'racing', countdown: 0, speedMph: 0});
  game.state.input.interact = true;
  for (let n = 0; n < 25; n++) stepFootTransition(game, DT);
  game.state.input.interact = false;
  const home = {on: true, powers: {firePeppers: 90, jumpingBeans: 120}, burst: {active: true, strength: 1}};
  game.course = course; game.state.fighter = createFighter(course, car, {s: 0, lateral: 0});
  Object.assign(game.state, {s: 0, lateral: 0, arena: {mode: 'world-job', worldJob: {job: {steps: [{kind: 'roam'}], stepIndex: 0}, open: {parts: {home}, world: {...newWorld({seed: 5, night: 2}), open: {...newWorld({seed: 5, night: 2}).open, home: newHome('Power')}}}}, participants: []}, opponents: []});
  game.state.fighterInput = {forward: true, jump: true};
  game.setFighterInput({homeEat1: true, homeEat2: true, homeEat3: true, homeProtein: true});
  check(game.state.fighterInput.homeEat1 && game.state.fighterInput.homeEat2 && game.state.fighterInput.homeEat3 && game.state.fighterInput.homeProtein,
    'the real game input method forwards all food keys to the home part');
  game.setFighterInput({homeEat1: false, homeEat2: false, homeEat3: false, homeProtein: false});
  let peak = 0;
  for (let n = 0; n < 150; n++) { stepFootTransition(game, DT); peak = Math.max(peak, game.state.fighter.y); }
  check(peak > 5.9 && game.state.fighter.z > 37, 'the actual foot adapter applies both the pepper speed and bean jump');
  equal(game.state.fighter.speed, FIGHTER_RULES.burstMetersPerSecond, 'the pepper uses the existing third speed');
  home.burst.strength = powerStrength(10); game.state.fighterInput = {forward: true};
  stepFootTransition(game, DT);
  check(game.state.fighter.speed < FIGHTER_RULES.burstMetersPerSecond && game.state.fighter.speed > FIGHTER_RULES.sprintMetersPerSecond,
    'the fixed-step walker slows during the final twenty seconds');
  home.burst.active = false; home.powers = {firePeppers: 0, jumpingBeans: 0}; stepFootTransition(game, DT);
  check(Math.abs(game.state.fighter.speed - FIGHTER_RULES.walkMetersPerSecond) < 1e-9, 'expired powers restore ordinary walking');
}

// Step 5C keeps every byte of a 5B garden until its enabled, backed-up migration.
{
  const old = {...newHome('Older garden', 1000), version: 8, eggs: 17,
    seeds: {spinach: 2, carrots: 3, beans: 4, firePeppers: 1, jumpingBeans: 2},
    foods: {firePeppers: 4, jumpingBeans: 5}, tin: ['jumpingBeans', null, 'firePeppers']};
  delete old.moreSeeds;
  delete old.loads.hut; delete old.folk; delete old.shown;
  const bytes = JSON.stringify(old);
  check(readableHome(old), 'a genuine 5B record remains readable');
  const upgraded = upgradeHome(old);
  for (const [key, value] of Object.entries(old)) {
    if (key === 'version') continue;
    if (['seeds', 'foods'].includes(key)) for (const [id, amount] of Object.entries(value))
      equal(upgraded[key][id], amount, '5C keeps the older ' + key + ' count for ' + id);
    else equal(upgraded[key], key === 'loads' ? {...value, hut: 'stack'} : value, '5C keeps the older ' + key);
  }
  equal(JSON.stringify(old), bytes, 'migration does not alter the original 5B bytes');
  check(readableHome(upgraded), 'the additive version 9 garden is readable');
  const meals = {superSpinach: {at: 0}, firePeppers: {at: 10}, jumpingBeans: {at: 10.01}};
  const powers = {superSpinach: 110, firePeppers: 90, jumpingBeans: 120};
  equal(pairHomePowers(powers, meals), {ram: 90, leap: 90, thump: 0}, 'ten seconds includes the boundary and excludes a late pair');
  equal(pairHomePowers(stepHomePowers(powers, 90), meals), {ram: 0, leap: 0, thump: 0}, 'pairs stop with their shorter food');
  equal(pairHomePowers({superSpinach: 120, firePeppers: 79}, {superSpinach: {at: 20}, firePeppers: {at: 9}}, {ram: 79}).ram,
    79, 'another spinach meal cannot cancel an existing ram');
  const egg = proteinHomePower(upgraded, powers, {firePeppers: {at: 5, protein: false}}, 10);
  equal([egg.home.eggs, egg.powers.firePeppers], [16, 135], 'an egg at five seconds adds half the original food duration');
  equal(proteinHomePower(egg.home, egg.powers, egg.meals, 10).home.eggs, 16, 'one meal cannot spend two eggs');
  equal(proteinHomePower(upgraded, powers, {firePeppers: {at: 0}}, 5.01).home, upgraded, 'a late egg cannot spend the store');
  check(footControlInput({KeyT: true}, {}).homeProtein && footControlInput({KeyE: true}, {}).right,
    'T eats protein and E keeps its strafe');
  for (const id of HOME_EXTRA_FOODS) {
    const ate = eatFromTin({...upgraded, tin: [id, null, null]}, 0, {});
    equal(ate.powers[id], HOME_CROPS[id].lasts, id + ' starts its settled duration');
    equal(stepHomePowers(ate.powers, HOME_CROPS[id].lasts)[id], 0, id + ' ends on time');
  }
  const world = newWorld({seed: 42, night: 2});
  const land = saved => openLand({...world, open: {...world.open, home: saved}});
  const me = {...groundPoint(10, 10), yaw: 0};
  equal(homeOf(stepOpenLand(land(old), viewOf(me, {}, {homeGround: false}), 10, parts).open), old,
    '5C never upgrades a 5B save behind a disabled switch');
  const pots = Array.from({length: 6}, (_, slot) => ({i: 3, j: 3, slot, crop: null, grown: 0}));
  const glass = {...newHome('All six', 1000), builds: [
    {kind: 'greenhouse', i: 3, j: 3, turn: 0, stage: 4},
    {kind: 'tank', i: 7, j: 4, turn: 0, stage: 4, litres: 20, filled: 1000}], pots};
  const first = {...glass, pots: pots.map((row, n) => n ? row : {...row, crop: 'firePeppers', grown: 43200})};
  const gift = harvestCrop(first, 0, true);
  check(gift.moreSeeds && HOME_EXTRA_FOODS.every(id => gift.seeds[id] === 3), 'the first picked greenhouse crop grants the four seed packets');
  equal(harvestCrop(gift, 0, true), gift, 'the gift cannot repeat by gathering an empty pot');
  for (const id of HOME_EXTRA_FOODS) {
    const planted = plantCrop(gift, 0, true, id);
    const ripe = ripenHome(planted, HOME_CROPS[id].seconds).home;
    equal(ripe.pots[0].grown, HOME_CROPS[id].seconds, id + ' grows for its settled watered hours');
    const picked = harvestCrop(ripe, 0, true);
    equal([picked.foods[id], picked.seeds[id]], [1, 3], id + ' harvest keeps one seed without another gift');
    const settled = settleOpenWorld({}, {...world, open: {...world.open, home: picked}});
    check(settled.ok, id + ' passes the real save writer');
    equal(savedOpenRecord(settled.profile).home, picked, id + ' saves and loads exactly');
  }
  let out = stepOpenLand(land({...gift, eggs: 2, tin: ['superSpinach', 'firePeppers', 'jumpingBeans']}), viewOf(me, {eat1: true}), 0, parts);
  check(cues(out.events).includes('home.power.spinach'), 'spinach names its sound cue');
  out = stepOpenLand(out.open, viewOf(me, {eat2: true}), 10, parts);
  equal(out.open.parts.home.pairs.ram, 90, 'the actual home part starts the ram at exactly ten seconds');
  check(cues(out.events).includes(HOME_CUES.pair), 'the pair names its sound cue');
  out = stepOpenLand(out.open, viewOf(me, {protein: true}), 5, parts);
  equal([homeOf(out.open).eggs, out.open.parts.home.powers.firePeppers], [1, 130], 'T in the real part spends one egg and extends the last food');
  out = run(out.open, viewOf(me, {protein: true}), .1);
  equal(homeOf(out.open).eggs, 1, 'holding T cannot spend a second egg');
  const carry = stepOpenLand(land({...gift, tin: ['superSpinach', null, null]}), viewOf({...homeFenceStack(), yaw: 0}, {eat1: true}, {interact: true}), 0, parts);
  check(carry.open.parts.home.fenceBundle, 'spinach lifts the whole unused fence stack on F');
  const carrying = run(carry.open, viewOf(me, {forward: true, sprint: true}), 1);
  check(carrying.open.parts.home.fenceBundle && carrying.open.parts.home.sprinting, 'a whole fence bundle can be carried at a run');
  const ended = run(carrying.open, viewOf(me), 120);
  check(!ended.open.parts.home.fenceBundle && ended.open.parts.home.bundleAt.x === me.x, 'the bundle is set down safely when strength ends');
  const at = groundPoint(5.5, 0), panel = {kind: 'panel', i: 5, j: 0, axis: 'x'};
  const fenced = build({...gift, tin: ['superSpinach', 'firePeppers', null]}, panel);
  let ram = stepOpenLand(land(fenced), viewOf({...at, z: at.z - .5, yaw: 0}, {eat1: true, eat2: true, forward: true}), 0, parts);
  check(homeOf(ram.open).pieces[0].down, 'the running pair knocks down its own contacted fence');
  ram = run(ram.open, viewOf({...at, z: at.z - .5, yaw: 0}, {build: true}), DT);
  check(!homeOf(ram.open).pieces[0].down, 'the player can stand his rammed fence up with the existing hammer');
  const raid = startHomeRaid(gift, 42, false, 'easy'), p = {...me, y: scablandsSurfaceHeightAt(me.x, me.z)};
  const closeRaid = {...raid, riders: raid.riders.map((row, n) => ({...row,
    position: {x: p.x + (n === 2 ? 1 : n === 1 ? 5.9 : 2), z: p.z}}))};
  const fighter = {position: p, yaw: 0};
  const shoved = useHomeFightPowers(closeRaid, fighter, {superSpinach: 120}, {}, {shove: true});
  equal(shoved.raid.riders.filter(row => row.health === 0).map(row => row.kind), ['buggy'], 'spinach tips the nearest buggy with an intentional shove');
  const bike = useHomeFightPowers({...closeRaid, riders: closeRaid.riders.slice(0, 2)}, fighter, {superSpinach: 120}, {}, {shove: true});
  check(bike.raid.riders[0].health === 0 && bike.raid.riders[0].position.x === p.x + 6, 'spinach really throws the nearby bike four metres');
  const thumped = useHomeFightPowers(closeRaid, fighter, {}, {thump: 120}, {landed: true});
  equal(thumped.raid.riders.map(row => row.health === 0), [true, true, false], 'one landing tips every bike within six metres and keeps the buggy');
  equal(useHomeFightPowers(closeRaid, fighter, {}, {thump: 120}).raid, closeRaid, 'a held jump cannot thump before a landing');
  equal(useHomeFightPowers(closeRaid, fighter, {}, {}, {landed: true, shove: true}).raid, closeRaid, 'expired food cannot shove or thump');
  let landing = stepOpenLand(land({...gift, tin: ['superSpinach', 'jumpingBeans', null]}),
    viewOf(me, {eat1: true, eat2: true}), 0, parts);
  landing.open.parts.home.raid = closeRaid;
  landing.open.parts.home.lastFoot = {position: p, air: .05};
  const groundedView = viewOf(me, {}, {fighter: {position: p, yaw: 0, airHeight: 0}});
  landing = stepOpenLand(landing.open, groundedView, DT, parts);
  equal(landing.open.parts.home.raid.riders.map(row => row.health === 0), [true, true, false],
    'the actual home part thumps on a landing even when the previous frame was only five centimetres up');
  check(cues(landing.events).includes(HOME_CUES.pair), 'the real landing names the pair cue');
  landing.open.parts.home.raid = closeRaid;
  const still = stepOpenLand(landing.open, groundedView, DT, parts);
  check(still.open.parts.home.raid.riders.every(row => row.health > 0), 'standing still cannot trigger another thump');
  for (const id of HOME_EXTRA_FOODS) {
    const meal = stepOpenLand(land({...gift, eggs: 1, tin: [id, null, null]}), viewOf(me, {eat1: true}), 0, parts);
    check(cues(meal.events).includes(HOME_CROPS[id].cue), id + ' names its settled sound cue in the real part');
    const egg = stepOpenLand(meal.open, viewOf(me, {protein: true}), 5, parts);
    equal(egg.open.parts.home.powers[id], HOME_CROPS[id].lasts * 1.5 - 5, id + ' gets half its own duration from an egg');
  }
  const garlic = outsideGarlic({x: 6, z: 0}, {x: 4, z: 0}, {x: 0, z: 0}, 1, 3, 1);
  equal(garlic, {x: 5, z: 0}, 'garlic stops an approaching person five metres away');
  check(outsideGarlic({x: 2, z: 0}, {x: 2, z: 0}, {x: 0, z: 0}, 1, 3, 1).x > 2, 'a person already near turns away from garlic');
  equal(outsideGarlic({x: 6, z: 0}, {x: 4, z: 0}, {x: 0, z: 0}, 0, 3, 1), {x: 4, z: 0}, 'expired garlic restores ordinary movement');
  const tough = {health: 100, maxHealth: 100, homeIronStrength: 1};
  damageFighter(tough, 40); equal(tough.health, 80, 'iron beets halve damage through the existing fighter path');
  tough.homeIronStrength = .5; damageFighter(tough, 40); equal(tough.health, 50, 'iron eases off during its last twenty seconds');
  tough.homeIronStrength = 0; damageFighter(tough, 20); equal(tough.health, 30, 'expired iron restores full damage');
  const knocked = {health: 100, maxHealth: 100, homeIronStrength: 1};
  strikeFighterWithCar(knocked, 60); equal(knocked.health, 50, 'iron also absorbs a car knock through the same damage path');
  const car = {s: 0, lateral: 0, speedMph: 40};
  const hitFighter = {x: 0, y: 0, z: 0, health: 100, maxHealth: 100, homeIronStrength: 1};
  const collision = {state: {onFoot: true, fighter: hitFighter, opponents: [car], traffic: []},
    course: {groundAt: (s, lateral) => ({x: lateral, y: 0, z: s})},
    _vehicleSpec: () => ({height: 2, halfWidth: 1, halfLength: 2}), emit() {}, _callout() {}};
  strikeFighterFromVehicles(collision); strikeFighterFromVehicles(collision);
  equal(hitFighter.health, 50, 'one physical car overlap deals one beet-reduced knock');
  car.s = 100; strikeFighterFromVehicles(collision); car.s = 0; strikeFighterFromVehicles(collision);
  check(hitFighter.knockedDown, 'a separate second car contact still deals damage');
  const sightHome = {on: true, powers: {nightCarrots: 180, ironBeets: 120}};
  const sightJob = {actors: [{id: 'rat', x: p.x + 100, y: p.y, z: p.z, health: 40}],
    open: {world, parts: {home: sightHome}}};
  const sightDuel = {state: {onFoot: true, fighter: {x: p.x, y: p.y, z: p.z}, arena: {markers: []}}};
  syncHomeGround(sightDuel, sightJob);
  check(sightDuel.state.arena.markers.some(row => row.id === 'home-sight/rat' && row.kind === 'light'), 'night carrots mark a living raider far away');
  check(sightDuel.state.arena.markers.some(row => !row.id.endsWith('/rat')), 'night carrots also mark far-off places');
  sightHome.powers = {}; syncHomeGround(sightDuel, sightJob);
  equal(sightDuel.state.arena.markers, [], 'expired carrots remove their marks');
  equal(sightDuel.state.fighter.homeIronStrength, 0, 'expired beets remove protection in the real adapter');
  const course = {def: {}, groundAt: (s, lateral) => ({x: lateral, y: 0, z: s, heading: 0}),
    nearest: (x, z) => ({s: z, lateral: x}), obstaclesNear: () => []};
  const jumper = createFighter(course, {s: 0, lateral: 0}, {s: 0, lateral: 0});
  for (let n = 0; n < 240; n++) stepFighter(course, {s: 0, lateral: 0}, jumper,
    {forward: true, jump: n === 0, homeJumpMeters: 6, homeLeapStrength: 1});
  check(jumper.z > 39, 'peppers with beans carry a real running jump over a forty-metre gap');
}
// Step 6: four scoops, salvaged loads, protected stores and real-clock water. Only memory saves are used.
{
  const tank = {kind: 'tank', i: 15, j: 3, turn: 0, stage: 4, litres: 370, filled: 1000};
  const base = {...newHome('Digging', 1000), builds: [tank], moreSeeds: true, eggs: 101, scrap: 203};
  const world = newWorld({seed: 42, night: 2});
  const land = home => openLand({...world, open: {...world.open, home}});
  const readBack = home => {
    check(readableHome(home), 'each digging transition is a readable home');
    const saved = settleOpenWorld({}, {...world, open: {...world.open, home}});
    check(saved.ok, 'each digging transition passes the real save writer');
    equal(savedOpenRecord(saved.profile).home, home, 'each digging transition survives save and reload exactly');
    return JSON.parse(JSON.stringify(home));
  };
  check(canBorrowDigger(base) && !canBorrowDigger(newHome('Bare')), 'the standing tank unlocks the borrowed excavator');
  for (const kind of ['coop', 'shed', 'tower', 'tank', 'greenhouse']) {
    let home = {...base, builds: kind === 'tank' ? [] : [tank]};
    const mark = {kind, i: 3, j: 6, turn: 0, stage: 0, ...(kind === 'tank' ? {litres: 0, filled: null} : {})};
    home = markBuild(home, mark);
    home = {...home, loads: {...home.loads, [kind]: {i: mark.i, j: mark.j}}};
    for (let n = 0; n < 4; n++) home = raiseBuild(home, mark);
    if (kind === 'tank') home.builds[0] = {...home.builds[0], litres: tank.litres};
    if (kind === 'coop') home = {...home, hens: [{breed: 'tin-town-brown', name: 'Pip', due: 100}],
      boxes: home.boxes.map(box => ({...box, eggs: 3}))};
    if (kind === 'greenhouse') home = {...home, pots: home.pots.map((pot, n) => ({...pot, crop: 'firePeppers', grown: 70 + n}))};
    const plants = structuredClone(home.pots), hens = structuredClone(home.hens), eggs = home.eggs + home.boxes.reduce((n, box) => n + box.eggs, 0);
    for (let scoop = 0; scoop < HOME_DIG.scoops; scoop++) {
      home = tearHomeBuild(home, home.builds.find(row => row.kind === kind));
      equal(home.builds.find(row => row.kind === kind)?.stage ?? 0, 3 - scoop, 'each scoop removes one building stage');
      home = readBack(home);
    }
    equal(home.hens, hens, 'tearing down keeps every hen');
    equal(home.eggs, eggs, 'tearing down keeps every stored and nested egg');
    equal(home.piles[0].pots, plants, 'greenhouse plants stay with their salvaged building');
    check(canBorrowDigger(home), 'tearing down the last tank does not take the borrowed digger away');
    const original = home.piles[0].building;
    home = transferHomeLoad(home, {vehicle: 'flatbed', position: home.piles[0].position, speedKmh: 0});
    equal(home.loads[kind], 'bed', 'one flatbed tap collects that building load');
    home = readBack(home);
    const placed = {...mark, i: 3, j: 12, turn: 1};
    home = markBuild(home, placed);
    home = transferHomeLoad(home, {vehicle: 'flatbed', position: buildInLand(placed), speedKmh: 0});
    equal(crewOffer(home), placed, 'the crew can rebuild the only building of its kind');
    home = readBack(handToCrew(home, placed, 1000));
    for (const piles of [null, {}, [null], [{...home.piles[0], building: {...original, kind: {toString: null}}}]])
      check(!readableHome({...home, piles}), 'damaged piles are rejected safely even with an active crew');
    home = readBack(advanceCrew(home, HOME_CREW_SECONDS[kind], 1000 + HOME_CREW_SECONDS[kind]).home);
    check(home.builds.some(row => row.kind === kind && row.i === placed.i && row.j === placed.j && row.stage === 4), 'the crew raises the salvaged building');
    equal(home.piles, [], 'the completed building consumes its one salvaged pile');
    equal(home.pots, plants.map(pot => ({...pot, i: placed.i, j: placed.j})), 'each saved plant comes back without lost growth');
    if (kind === 'tank') equal(home.builds[0].litres, original.litres, 'the rebuilt tank keeps its stored water');
  }
  const shed = {kind: 'shed', i: 3, j: 6, turn: 0, stage: 4};
  let cellar = {...base, builds: [...base.builds, shed]};
  for (let n = 0; n < HOME_DIG.scoops; n++) cellar = readBack(digCellar(cellar, shed));
  equal(cellarStored(cellar), {eggs: 50, scrap: 101}, 'the cellar protects half of each store rounded down');
  const lost = finishHomeRaid(cellar, startHomeRaid(cellar, 42, false, 'easy'), 'lost', 42);
  equal([lost.home.eggs, lost.home.scrap], [96, 193], 'a lost raid takes a tenth only from the above-ground store');
  equal(finishHomeRaid(lost.home, lost.raid, 'lost', 42).home, lost.home, 'one raid cannot take the store twice');
  const gated = build(base, {kind: 'gate', i: 8, j: 0, axis: 'x'});
  equal(ditchRefusal(gated, {i: 8, j: -1}), 'ditchGate', 'a ditch cannot close the gate lane');
  equal(ditchRefusal(gated, {i: 7, j: -1}), 'ditchGate', 'the cell beside the gate lane also stays open');
  let ditched = gated;
  for (let i = 1; i <= 5; i++) ditched = digDitch(ditched, {i, j: -1});
  ditched = readBack(ditched);
  const from = groundPoint(3.5, -4), to = groundPoint(3.5, 4);
  for (const radius of [.45, .85]) {
    const route = ditchRoute(ditched, from, to, radius);
    check(route.length > 1, 'both bike and buggy route round the ditch');
    let previous = from;
    for (const point of route) {
      const cuts = homeSolids(ditched, {gateOpen: true, heightAt: scablandsSurfaceHeightAt}).filter(row => row.kind === 'ditch');
      check(cuts.every(solid => !sweepObstacle(previous, point, solid, Math.atan2(point.x - previous.x, point.z - previous.z),
        {halfWidth: radius, halfLength: radius})), 'no segment of the route crosses the ditch with its wheels');
      previous = point;
    }
    equal(route.at(-1), to, 'the route still reaches its destination');
    equal(ditchRoute(ditched, from, to, radius), route, 'the wheel route is repeatable');
  }
  const bed = {i: 2, j: 12, turn: 0, crop: 'spinach', grown: 321};
  const moved = moveHomeBed({...base, beds: [bed]}, bed, {i: 5, j: 12, turn: 1});
  equal(moved.beds, [{...bed, i: 5, turn: 1}], 'moving a bed keeps its crop and growth');
  equal(buildRefusal({...base, builds: [shed]}, {kind: 'tower', i: 3, j: 9, turn: 0, stage: 0}), 'doorLane', 'an outline cannot block the machine-width door apron');
  let pond = {...base, well: {i: 10, j: 10, depth: 10, water: 10, pump: true}};
  const pondCell = {i: 12, j: 10};
  for (let n = 0; n < HOME_DIG.scoops; n++) {
    pond = readBack(digPond(pond, pondCell));
    if (n < HOME_DIG.scoops - 1) equal(fillHomePond(pond, 999999), pond, 'an unfinished pond does not fill');
  }
  equal(pondRefusal(pond, pondCell), 'pondDone', 'the finished pond cannot be dug deeper');
  const half = fillHomePond(pond, 1000 + HOME_POND.seconds / 2);
  equal(half.pond.litres, HOME_POND.litres / 2, 'a connected pond is half full at six real hours');
  equal(fillHomePond(half, 900), half, 'a backward clock never removes or counts water twice');
  const full = fillHomePond(half, 1000 + HOME_POND.seconds);
  equal(full.pond.litres, HOME_POND.litres, 'two visits fill exactly twelve real hours');
  equal(fillHomePond(pond, 1000 + HOME_POND.seconds).pond, full.pond, 'partitioning the real clock does not change water');
  equal(fillHomePond(full, 999999).pond.litres, HOME_POND.litres, 'the pond never overfills');
  const pondCentre = pondInLand(pond.pond), ditchCentre = groundPoint(3.5, -.5);
  const heights = [pondCentre, ditchCentre].map(at => scablandsSurfaceHeightAt(at.x, at.z));
  const releaseGround = installSiteGround(42);
  try {
    releaseGround.updateHome({...pond, ditch: ditched.ditch});
    for (const [n, at] of [pondCentre, ditchCentre].entries())
      check(Math.abs(scablandsSurfaceHeightAt(at.x, at.z) - heights[n] + HOME_DIG.depth) < .001,
        'the saved digging cuts the actual land by one and a half metres');
  } finally { releaseGround(); }
  for (const [n, at] of [pondCentre, ditchCentre].entries())
    equal(scablandsSurfaceHeightAt(at.x, at.z), heights[n], 'leaving restores the shared land surface');
  const dry = fillHomePond({...pond, well: {...pond.well, pump: false}}, 1000 + HOME_POND.seconds);
  equal(dry.pond.litres, 0, 'a disconnected pond does not fill');
  equal(fillHomePond({...dry, well: pond.well}, dry.pond.filled + HOME_POND.seconds / 2).pond.litres,
    HOME_POND.litres / 2, 'disconnected time is never charged after connecting');
  for (let n = 0; n < HOME_DIG.scoops; n++) pond = tearHomeBuild(pond, pond.builds.find(row => row.kind === 'tank'));
  let outing = stepOpenLand(land(pond), viewOf(null, {}, {homeClock: 1000}), 0, parts);
  outing = stepOpenLand(outing.open, viewOf(null), HOME_POND.seconds, parts);
  equal(homeOf(outing.open).pond.litres, HOME_POND.litres, 'a pond fills during play without a standing tank or another activity');
  check(cues(outing.events).includes(HOME_CUES.pondFill), 'the real pond clock emits its full-water cue');
  readBack(homeOf(outing.open));
  const snapshot = JSON.stringify(outing.open), look = createHomeGroundView();
  look.update({open: outing.open}, null, 1);
  check(look.group.getObjectByName('home-pond-water')?.visible, 'the filled pond has visible water');
  equal(JSON.stringify(outing.open), snapshot, 'drawing digging and water never changes the record'); look.dispose();
  const definition = machineDefinition('excavator'), machine = createMachineState(definition);
  machine.jointAngles.boom = 0;
  const tip = machineToolPosition(definition, machine, 'bucket'), aim = buildInLand(shed);
  machine.x = aim.x - tip.x; machine.z = aim.z - tip.z;
  const state = {machine, mode: 'work', kind: 'tear', seconds: 0, heldKind: false, targetKey: null, evacuation: null};
  const drive = {carPosition: {x: machine.x, z: machine.z}, homeCarHeading: 0, onFoot: false, homeMachineInput: {work: true, drive: {}, joints: {}, drill: {feed: .5}}};
  // Drive-side input gets the same walking material as the builder on foot.
  const blockingPanel = {kind: 'panel', axis: 'x', i: shed.i + 1, j: shed.j - 1};
  const grid = createJobSolidGrid();
  const shifted = {...machine, x: machine.x + .45}, driving = {...drive, peopleGrid: grid, carPosition: {x: shifted.x, z: shifted.z}};
  let staged = cellar;
  for (const stage of [4, 3]) {
    const raised = {...staged, pieces: [blockingPanel]};
    installHomeWalking(grid, raised, {});
    const blocked = stepHomeDigger({...state, machine: shifted}, raised, driving, HOME_DIG.seconds);
    equal(blocked.state.target.reason, 'digReach', 'the raised panel stops the posed arm at shed stage ' + stage);
    equal(blocked.home, raised, 'a blocked bucket leaves the stage intact');
    const lowered = {...staged, pieces: [{...blockingPanel, down: true}]};
    installHomeWalking(grid, lowered, {});
    const cut = stepHomeDigger({...state, machine: shifted}, lowered, driving, HOME_DIG.seconds);
    equal(cut.home.builds.find(row => row.kind === 'shed').stage, stage - 1, 'the bucket can cut its own target over a fallen panel');
    staged = cut.home;
  }
  const working = stepHomeDigger(state, cellar, drive, HOME_DIG.seconds);
  equal(working.home.builds.find(row => row.kind === 'shed').stage, 3, 'the real excavator bucket removes a stage');
  check(cues(working.events).includes(HOME_CUES.digBite) && cues(working.events).includes(HOME_CUES.digTear), 'a bite and teardown name their sound cues');
  equal(stepHomeDigger(working.state, working.home, drive, HOME_DIG.seconds).home, working.home, 'a full bucket cannot keep biting');
  const emptied = stepHomeDigger(working.state, working.home, {...drive, homeMachineInput: {unload: true, drive: {}, joints: {}, drill: {feed: 0}}}, 1);
  check(cues(emptied.events).includes(HOME_CUES.digDump), 'emptying uses the existing excavator load transfer and dump cue');
  const coop = {...shed, kind: 'coop'}, flockHome = {...base, builds: [tank, coop],
    boxes: [{i: 3, j: 6, eggs: 0}, {i: 4, j: 6, eggs: 0}, {i: 3, j: 7, eggs: 0}]};
  const waiting = stepHomeDigger(state, flockHome, drive, HOME_DIG.seconds, [{...aim, name: 'Pip'}]);
  equal(waiting.home, flockHome, 'the first coop scoop waits while a hen is inside');
  check(waiting.state.evacuation && waiting.prompt === HOME_WORDS.digHens, 'the scoop asks the real flock to walk out first');
  const high = {...machine, jointAngles: {...machine.jointAngles, boom: .95}};
  equal(homeDigTarget(cellar, high, 'tear', () => 0).reason, 'digLower', 'a bucket high above the roof asks for a lower boom');
  const loweredHint = stepHomeDigger({...state, machine: high}, cellar, {...drive, homeMachineInput: {drive: {}, joints: {}, drill: {feed: 0}}}, 0);
  equal(loweredHint.prompt, 'Lower the boom with S to reach it.', 'the digger prompt gives only the next lowering action');
  for (const version of [8, 9]) {
    const legacy = {...base, version, loads: {...base.loads}};
    delete legacy.loads.hut; delete legacy.folk; delete legacy.shown;
    for (const key of ['ditch', 'cellar', 'pond', 'piles']) delete legacy[key];
    if (version === 8) {
      delete legacy.moreSeeds;
      legacy.seeds = {...legacy.seeds}; legacy.foods = {...legacy.foods};
      for (const id of HOME_EXTRA_FOODS) { delete legacy.seeds[id]; delete legacy.foods[id]; }
    }
    const bytes = JSON.stringify(legacy);
    check(readableHome(legacy), 'the genuine prior save version stays readable');
    const upgraded = upgradeHome(legacy);
    for (const [key, value] of Object.entries(legacy)) if (!['version', 'seeds', 'foods'].includes(key))
      equal(upgraded[key], key === 'loads' ? {...value, hut: 'stack'} : value, 'digging migration preserves old field ' + key);
    for (const key of ['seeds', 'foods']) for (const [id, count] of Object.entries(legacy[key]))
      equal(upgraded[key][id], count, 'digging migration preserves every existing crop count');
    equal(JSON.stringify(legacy), bytes, 'migration never mutates the older record');
    equal(homeOf(stepOpenLand(land(legacy), viewOf(null, {}, {homeGround: false}), 10, parts).open), legacy,
      'the disabled switch leaves the older save unchanged');
    readBack(upgraded);
  }
}
// Step 7: existing story endings, huts, arrivals, skills and additive step 6 migration.
{
  const seed = 43, baseWorld = newWorld({seed, night: 4});
  const readBack = home => equal(savedOpenRecord({story: {version: 1, open: {...baseWorld.open, home}}}).home, home, 'the resident record saves and loads unchanged');
  const goodWorld = row => ({...baseWorld, ledger: {...baseWorld.ledger, marks: [row.marks[0]]},
    open: {...baseWorld.open, threads: {[row.thread]: {beat: row.ends[0], end: row.ends[0]}}}});
  const hut = {kind: 'hut', i: 1, j: 2, turn: 0, stage: 4};
  const haven = {...baseWorld, ledger: {...baseWorld.ledger, marks: ['runaway/sent-on']},
    open: {...baseWorld.open, threads: {runaway: {beat: 'sent-on', end: 'sent-on', cast: {haven: 'radio-hill'}}}}};
  check(homeFolkOffer(haven, 'slack'), 'Slack may come from a safe haven after his good road ending');
  check(!homeFolkOffer({...haven, ledger: {...haven.ledger, marks: [...haven.ledger.marks, 'runaway/told-where']}}, 'slack'),
    'telling Clinker where Slack went does not count as a safe road ending');
  check(!homeFolkOffer({...haven, ledger: {...haven.ledger, marks: ['runaway/hidden', 'runaway/sent-alone']}}, 'slack'),
    'an uncertain road alone does not bring Slack');
  const bare = {...newHome('People', 1000), pieces: [{kind: 'gate', i: 8, j: 0, axis: 'x'}], builds: [hut]};
  for (const row of HOME_FOLK.filter(row => row.ends.length)) {
    const world = goodWorld(row);
    check(homeFolkOffer(world, row.id), row.name + ' has an existing good ending');
    check(!homeFolkOffer(baseWorld, row.id), row.name + ' cannot come from no story');
    check(!homeFolkOffer({...world, open: {...world.open, threads: {[row.thread]: {end: 'taken'}}}}, row.id),
      row.name + ' cannot come from a bad ending even with an earlier good mark');
    check(!homeFolkOffer({...world, open: {...world.open, threads: {[row.thread]: {beat: row.ends[0]}}}}, row.id),
      row.name + ' waits for the storyline to end');
    equal(inviteHomeFolk(world, {...bare, builds: []}, row.id, hut).folk, [], row.name + ' needs a finished hut');
    const invited = inviteHomeFolk(world, bare, row.id, hut);
    equal(invited.folk, [{id: row.id, hut: {i: 1, j: 2}, arrived: false}], row.name + ' is marked for one hut');
    equal(inviteHomeFolk(world, invited, row.id, hut), invited, row.name + ' cannot be invited twice');
    const arrived = arriveHomeFolk(invited, row.id);
    check(arrived.folk[0].arrived && readableHome(arrived), row.name + ' arrives into a valid save');
    equal(arriveHomeFolk(arrived, row.id), arrived, row.name + ' cannot arrive twice');
    validateTalkScene(homeFolkTalk('home-folk/' + row.id).scene);
    check(row.offer.endsWith('.') && row.greet.endsWith('.') && ![row.offer, row.greet].some(text => text.includes('?')),
      row.name + ' speaks in whole plain sentences');
    readBack(arrived);
  }
  // Use the real people mover to walk Slack through the gate, then let the home part record his arrival.
  const slack = HOME_FOLK[0], invited = inviteHomeFolk(goodWorld(slack), bare, slack.id, hut);
  const world = {...goodWorld(slack), open: {...goodWorld(slack).open, home: invited}};
  const rows = homeFolkRows(world, {homeGround: true, partOfDay: 'day'}, []);
  const path = rows[0].homeRoute, start = {...path[0], z: path[0].z - 2};
  let people = {...peoplePart.begin(), cast: [{id: 'slack', figure: 'tin-child', position: {...start, y: scablandsSurfaceHeightAt(start.x, start.z)},
    yaw: 0, task: 'stand', distance: 0, radius: .2, height: 1.2}]};
  let crossed = false, reached = false;
  for (let tick = 0; tick < 200 && !reached; tick++) {
    const out = peoplePart.step(people, {world, seed, seconds: tick, view: {openRoam: true, homeGround: true, partOfDay: 'day'}}, 1);
    people = out.state;
    const actor = people.cast.find(row => row.id === 'slack');
    if (tick === 0) check(Math.hypot(actor.position.x - start.x, actor.position.z - start.z) < 2, 'an invitation keeps the person at his current feet before he starts walking');
    crossed ||= actor.homeLeg >= 2;
    reached = out.events.some(event => event.type === 'homeFolkArrived' && event.id === 'slack');
  }
  check(crossed && reached, 'Slack walks through both gate waypoints before reaching his hut');
  const homeOut = homePart.step(homePart.begin(), {world, seed, seconds: 0, events: [{type: 'homeFolkArrived', id: 'slack'}],
    view: viewOf(null, {}, {homeClock: 1000})}, 0);
  check(homeOut.choices.at(-1).effects[0].record.folk[0].arrived, 'the arrival event is saved by the home rule');
  check(homeOut.events.some(row => row.cue === 'home.folk.arrive'), 'arrival names its sound cue');
  const here = arriveHomeFolk(invited, 'slack');
  const hens = [{name: 'Clover', breed: 'tin-town-brown', due: 14400}];
  const laying = {...here, shown: true, lastSeen: 0, hens, boxes: [{i: 15, j: 15, eggs: 0}]};
  equal(ripenHome({...laying, shown: false}, 86400).home.eggs, 0, 'Slack waits until he has watched a box gathered');
  equal(ripenHome(laying, 86399).home.eggs, 0, 'Slack waits for the real day');
  const day = ripenHome(laying, 86400).home;
  equal([day.eggs, day.boxes[0].eggs], [6, 0], 'Slack gathers a day of eggs into the store');
  const split = ripenHome({...ripenHome(laying, 43200).home, lastSeen: 43200}, 43200).home;
  equal(split.eggs, day.eggs, 'Slack counts a real day once however play is divided');
  equal(ripenHome({...day, lastSeen: 86400}, 0).home.eggs, 6, 'reopening at the same moment pays no eggs twice');
  check(slackSawEggs(here, [{id: 'slack', position: groundPoint(2, 5)}], groundPoint(2, 5)), 'Slack can watch a nearby gathering');
  check(!slackSawEggs(here, [{id: 'slack', position: groundPoint(2, 5)}], groundPoint(19, 19)), 'Slack cannot watch a distant gathering');
  const growers = arriveHomeFolk(inviteHomeFolk(goodWorld(HOME_FOLK[5]), bare, 'growers', hut), 'growers');
  equal(growers.hens, HOME_MARANS, 'the growers bring exactly two named Marans');
  const marans = ripenHome({...growers, lastSeen: 0, boxes: [{i: 15, j: 15, eggs: 0}]}, 86400).home;
  equal(marans.boxes[0].eggs, 6, 'two Marans lay three dark eggs each per real day');
  const greenhouse = {kind: 'greenhouse', i: 10, j: 2, turn: 0, stage: 4};
  const garden = {...growers, beds: [{i: 15, j: 15, turn: 0, crop: 'beans', grown: HOME_CROPS.beans.seconds}],
    builds: [...growers.builds, greenhouse], pots: Array.from({length: 6}, (_, slot) =>
      ({i: 10, j: 2, slot, crop: slot === 0 ? 'firePeppers' : null, grown: slot === 0 ? HOME_CROPS.firePeppers.seconds : 0}))};
  const harvested = ripenHome(garden, 1).home;
  equal([harvested.vegetables.beans, harvested.foods.firePeppers, harvested.beds[0].crop, harvested.pots[0].crop], [1, 1, null, null],
    'the growers harvest ripe beds and greenhouse pots into the existing stores');
  equal(ripenHome(harvested, 1).home.vegetables.beans, 1, 'an automatic harvest cannot pay twice');
  const penny = arriveHomeFolk(inviteHomeFolk(goodWorld(HOME_FOLK[4]), bare, 'mr-penny', hut), 'mr-penny');
  const water = {...penny, well: {i: 15, j: 14, depth: 10, water: 10, pump: true}, builds: [...penny.builds,
    {kind: 'tank', i: 16, j: 14, turn: 0, stage: 4, litres: 0, filled: 1000}]};
  equal(fillHomeTanks(water, 15400).builds.at(-1).litres, 1000, 'Mr Penny fills a connected tank in four real hours');
  equal(fillHomeTanks(fillHomeTanks(water, 8200), 7000).builds.at(-1).litres, 500, 'a backward pump clock loses no water');
  const finch = arriveHomeFolk(inviteHomeFolk(goodWorld(HOME_FOLK[1]), bare, 'finch', hut), 'finch');
  const tower = {kind: 'tower', i: 10, j: 8, turn: 0, stage: 4};
  const defended = {...finch, builds: [...finch.builds, tower]}, top = buildInLand(tower);
  const raid = startHomeRaid(defended, seed, false, 'hard');
  raid.riders = raid.riders.map((row, n) => ({...row, position: {x: top.x + 10 + n, z: top.z}, entered: true}));
  const view = {onFoot: true, fighter: {position: groundPoint(5, 5)}, difficulty: 'hard'};
  const shot = stepHomeRaid(defended, raid, view, 4, seed);
  check(shot.events.some(row => row.cue === 'home.crossbow') && shot.raid.riders[0].health < raid.riders[0].health,
    'Finch fires at a raider within twenty-five metres');
  check(!stepHomeRaid(defended, raid, {...view, homeTower: {row: tower}}, 4, seed).events.some(row => row.cue === 'home.crossbow'),
    'Finch leaves the occupied tower to Gratian');
  check(!stepHomeRaid(defended, raid, {...view, fighter: {position: {...top, y: scablandsSurfaceHeightAt(top.x, top.z) + 4.4}}}, 4, seed)
    .events.some(row => row.cue === 'home.crossbow'), 'Finch also yields when Gratian jumps onto the tower');
  const distant = {...raid, riders: raid.riders.map(row => ({...row, position: {x: top.x + 30, z: top.z}}))};
  check(!stepHomeRaid(defended, distant, view, 4, seed).events.some(row => row.cue === 'home.crossbow'), 'the crossbow cannot reach beyond twenty-five metres');
  const braced = {...defended, builds: defended.builds.map(row => row === tower ? {...row, level: 2} : row)};
  check(stepHomeRaid(braced, distant, view, 4, seed).events.some(row => row.cue === 'home.crossbow'),
    'Finch reaches thirty metres from a braced tower');
  const beyond = {...raid, riders: raid.riders.map(row => ({...row, position: {x: top.x + 30.1, z: top.z}}))};
  check(!stepHomeRaid(braced, beyond, view, 4, seed).events.some(row => row.cue === 'home.crossbow'),
    'the braced tower does not extend Finch beyond thirty metres');
  check(!stepHomeRaid(defended, {...raid, test: true}, view, 4, seed).events.some(row => row.cue === 'home.crossbow'), 'the harmless lesson stays harmless');
  const hetty = arriveHomeFolk(inviteHomeFolk(goodWorld(HOME_FOLK[3]), bare, 'hetty', hut), 'hetty');
  const warningWorld = {...baseWorld, open: {...baseWorld.open, home: {...hetty, raids: {...hetty.raids, sittings: 4, played: 7000, nextDue: 7000}},
    day: {night: 4, seconds: 900}}};
  const warned = homePart.step(homePart.begin(), {world: warningWorld, seed, seconds: 0, view: viewOf({...groundPoint(5, 5), yaw: 0}, {}, {partOfDay: 'day', homeClock: 1000})}, 0);
  check(warned.events.some(row => row.cue === 'home.mast.call'), 'Hetty calls sixty play seconds before dusk');
  const dace = arriveHomeFolk(inviteHomeFolk(goodWorld(HOME_FOLK[2]), bare, 'dace', hut), 'dace');
  const withBay = {...dace, builds: [...dace.builds, {kind: 'shed', i: 5, j: 10, turn: 0, stage: 4}]};
  const bay = homeFolkWork(withBay, 'dace');
  const repairWorld = {...baseWorld, open: {...baseWorld.open, home: withBay}};
  const mended = homePart.step(homePart.begin(), {world: repairWorld, seed, seconds: 0,
    view: {...viewOf({...groundPoint(1, 19), yaw: 0}, {}, {homeClock: 1000}), carPosition: bay}}, 0);
  check(mended.state.mended, 'Dace mends the car in his bay while Gratian is away from it');
  const old = {...newHome('Step six', 1000), version: 10, eggs: 47, scrap: 23,
    loot: [{kind: 'crate', worth: 4, position: {x: 5920, z: 110, yaw: .4}}],
    ditch: [{i: -1, j: 3}], cellar: {dug: 2}, pond: {i: 10, j: 10, scoops: 2, litres: 0, filled: null}};
  delete old.folk; delete old.shown; delete old.loads.hut;
  check(readableHome(old), 'a genuine step 6 record is readable before migration');
  const bytes = JSON.stringify(old), upgraded = upgradeHome(old);
  equal(JSON.stringify(old), bytes, 'step 6 migration never mutates the source bytes');
  for (const [key, value] of Object.entries(old)) if (key !== 'version')
    equal(upgraded[key], key === 'loads' ? {...value, hut: 'stack'} : value, 'step 7 preserves step 6 field ' + key);
  check(readableHome(upgraded), 'the additive step 7 record is readable');
  readBack(upgraded);
  for (const bad of [{...upgraded, folk: [{id: 'stranger', hut: {i: 1, j: 2}, arrived: true}]},
    {...upgraded, shown: 1}, {...here, folk: [here.folk[0], here.folk[0]]}, {...here, builds: []}])
    check(!readableHome(bad), 'damaged resident fields refuse without dropping an earlier field');
}

// Step 7B: requests are seeded, use the actual store, wait without expiring and survive a reload.
{
  const world = newWorld({seed: 42, night: 2});
  const bare = {...newHome('Orders', 1000), scrap: 100};
  const home = postHomeOrders(world, bare, 1000);
  check(readableHome(home), 'three posted requests form a valid save');
  equal(home.orders.length, 3, 'the board posts three requests');
  equal(new Set(home.orders.map(row => row.from)).size, 3, 'each request has a different named person');
  equal(postHomeOrders(world, bare, 99999), home, 'the same seed posts the same initial requests at any opening time');
  equal(postHomeOrders(world, home, 999999), home, 'unfilled requests never expire');
  check(homeOrderLines(home).every(line => !line.includes('\u2014') && /[.!?]["']?$/.test(line)), 'each request is a whole sentence without an em dash');
  const slot = 0, order = home.orders[slot];
  const short = {...home, eggs: order.count - 1};
  equal(fillHomeOrder(short, slot, 1000), short, 'the store must hold enough before anything is spent or paid');
  const supplied = {...home, eggs: order.count};
  const filled = fillHomeOrder(supplied, slot, 1000);
  equal(filled.scrap, home.scrap + order.pays, 'handing over eggs pays the offered scrap');
  equal(filled.eggs, supplied.eggs - order.count, 'only the requested eggs leave the store');
  equal(fillHomeOrder(filled, slot, 1001), filled, 'a filled request cannot pay twice');
  equal(postHomeOrders(world, filled, 1000 + ORDER_WAIT - .01), filled, 'a new request waits the full real hour');
  equal(postHomeOrders(world, filled, 900), filled, 'a backward clock cannot replace a request');
  const after = postHomeOrders(world, JSON.parse(JSON.stringify(filled)), 1000 + ORDER_WAIT);
  equal(after.filled[0], null, 'the filled slot is ready after one real hour');
  equal(after.orders.slice(1), home.orders.slice(1), 'refilling leaves the unfilled requests alone');
  equal(postHomeOrders(world, filled, 1000 + ORDER_WAIT), after, 'a reload preserves the seeded refill');
  check(readableHome(after), 'the replacement request saves');
  for (const wants of ['eggs', 'darkEggs', 'spinach', 'carrots', 'beans']) {
    const pending = {...home, eggs: 7, darkEggs: 3, vegetables: {spinach: 4, carrots: 4, beans: 4},
      orders: [{...order, wants, count: 4}, ...home.orders.slice(1)]};
    equal(canFillHomeOrder(pending, 0), wants !== 'darkEggs', 'the request reads the correct store for ' + wants);
    if (wants === 'darkEggs') continue;
    const done = fillHomeOrder(pending, 0, 1000);
    equal(done.scrap, pending.scrap + order.pays, 'produce pays scrap for ' + wants);
    equal(wants === 'eggs' ? done.eggs : done.vegetables[wants], wants === 'eggs' ? 3 : 0, 'only the requested goods leave the store');
    equal(done.darkEggs, 3, 'ordinary produce never spends the dark eggs');
  }
  const dark = {...home, eggs: 7, darkEggs: 3, orders: [{...order, wants: 'darkEggs', count: 3}, ...home.orders.slice(1)]};
  const sent = fillHomeOrder(dark, 0, 1000);
  equal([sent.eggs, sent.darkEggs], [4, 0], 'sending dark eggs reduces both the subset and total');
  const old = {...newHome('Step seven', 1000), version: 11, eggs: 43, scrap: 27};
  delete old.orders; delete old.filled; delete old.darkEggs;
  const bytes = JSON.stringify(old);
  check(readableHome(old), 'a genuine step 7 save is still readable');
  const upgraded = upgradeHome(old);
  equal(JSON.stringify(old), bytes, 'upgrading never changes the old record');
  for (const [key, value] of Object.entries(old)) if (key !== 'version') equal(upgraded[key], value, 'step 7B preserves ' + key);
  equal(upgraded.darkEggs, 0, 'old egg totals are retained without inventing a colour');
  equal(savedOpenRecord({story: {version: 1, open: {...world.open, home: old}}}).home, old, 'loading leaves a step 7 save unchanged');
  for (const bad of [{...home, filled: [null]}, {...home, filled: [-1, null, null]}, {...home, darkEggs: 1},
    {...home, orders: [order, order, order]}, {...home, orders: [{...order, count: 0}, ...home.orders.slice(1)]},
    {...home, orders: [{...order, word: 'yes'}, ...home.orders.slice(1)]}]) check(!readableHome(bad), 'damaged order fields refuse without dropping progress');

  let laid = {...bare, hens: [{name: 'Brown', breed: 'tin-town-brown', due: 1}, {name: 'Cocoa', breed: 'marans', due: 1}],
    boxes: [{i: 1, j: 1, eggs: 0}]};
  laid = ripen(laid, 1).home;
  equal([laid.boxes[0].eggs, laid.boxes[0].darkEggs], [2, 1], 'Marans lay dark eggs within the existing nest total');
  const gathered = gatherBox(laid, 0);
  equal([gathered.eggs, gathered.darkEggs, gathered.boxes[0].darkEggs], [2, 1, 0], 'gathering moves both egg kinds without duplication');
  check(readableHome(gathered), 'mixed egg counts save and reload');
  const eaten = proteinHomePower({...gathered, eggs: 1, darkEggs: 1}, {firePeppers: 80}, {firePeppers: {at: 100}}, 101);
  equal([eaten.home.eggs, eaten.home.darkEggs], [0, 0], 'eating the last dark egg keeps the total consistent');

  let goodWords = 0, total = 0, produce = 0, scraps = 0;
  const capable = {...gathered, seeds: {...gathered.seeds}, beds: [{i: 4, j: 4, turn: 0, crop: null, grown: 0}],
    builds: [{kind: 'tank', i: 6, j: 4, turn: 0, stage: 4, litres: 100, filled: 1000}]};
  const capacity = orderCapacity(capable);
  for (let seed = 1; seed <= 200; seed++) {
    const drawn = postHomeOrders({...world, seed}, {...capable, orders: []}, 1000);
    check(new Set(drawn.orders.map(row => row.from)).size === 3, 'seeded requests never repeat a person');
    for (const row of drawn.orders) {
      check(row.count <= capacity[row.wants], 'a request fits within two days of this ground');
      total++; goodWords += Number(row.word); row.wants === 'scrap' ? scraps++ : produce++;
    }
  }
  check(goodWords / total > .15 && goodWords / total < .25, 'seeded good words occur about once in five requests');
  equal(scraps, 0, 'no seeded order asks for scrap');
  equal(produce, total, 'every request asks for produce');
  equal(orderCapacity(bare).darkEggs, 0, 'no dark eggs are requested without Marans');
  equal(orderCapacity({...capable, builds: []}).carrots, 0, 'unwatered beds do not promise vegetables');
  for (const row of HOME_FOLK) {
    const from = row.id === 'growers' ? 'marigold' : row.id;
    const forced = {...home, orders: [{...order, from}, ...home.orders.slice(1)]};
    const badWorld = {...world, open: {...world.open, threads: {[row.thread]: {end: 'bad'}}}};
    check(!postHomeOrders(badWorld, forced, 1000).orders.some(order => order.from === from), 'a bad storyline ending cannot ask for ' + from);
  }

  const gate = {kind: 'gate', i: 8, j: 0, axis: 'x'}, at = orderBoardSpot(gate);
  const ready = {...home, eggs: 100, pieces: [gate], orders: home.orders.map(row => ({...row, word: true}))};
  const land = openLand({...world, open: {...world.open, home: ready}});
  const view = viewOf({...at, yaw: 0}, {}, {homeClock: 1000});
  const first = stepOpenLand(land, view, 0, parts);
  check(first.open.parts.home.board.lines.length === 3, 'walking to the order board shows all three requests');
  const handed = stepOpenLand(first.open, {...view, interact: true}, 0, parts);
  check(cues(handed.events).includes(HOME_CUES.orderFilled), 'F at the order board hands over one affordable request and sounds its cue');
  equal(homeOf(handed.open).filled.filter(at => at !== null).length, 1, 'one press fills just one request');
  equal(handed.open.world.ledger.words[HOME_ORDERS[ready.orders[0].from].people], 'Friendly', 'the good word goes to the existing greeting ledger');
  const held = stepOpenLand(handed.open, {...view, interact: true}, 0, parts);
  equal(homeOf(held.open).filled, homeOf(handed.open).filled, 'holding F cannot fill another request');
  const off = stepOpenLand(openLand({...world, open: {...world.open, home: old}}), {...view, homeGround: false}, 10, parts);
  equal(homeOf(off.open), old, 'the disabled switch preserves the step 7 save');
  const withNew = stepOpenLand(openLand({...world, open: {...world.open, home: bare}}), view, 0, parts);
  check(cues(withNew.events).includes(HOME_CUES.orderNew), 'posting requests names the new-request cue');
}

// Step 8: a voluntary raid, its party, physical cargo and the saved consequences.
{
  const seed = 42, gate = {kind: 'gate', i: 8, j: 0, axis: 'x'};
  let home = {...newHome('Raiders home', 1000), eggs: 47, darkEggs: 45, scrap: 93, pieces: [gate],
    builds: [{kind: 'shed', i: 2, j: 8, turn: 0, stage: 4}]};
  check(!canPlanHomeRaid(home), 'building a home alone does not offer an outgoing raid');
  check(!canPlanHomeRaid({...home, raids: {...home.raids, testDone: true}}), 'the harmless lesson does not unlock a raid');
  home = finishHomeRaid(home, startHomeRaid(home, seed, false, 'easy'), 'lost', seed).home;
  equal([home.rats.eggs, home.rats.darkEggs], [4, 2], 'a home loss remembers the stolen eggs and their dark subset');
  check(canPlanHomeRaid(home), 'a lost real raid offers the plan at once');
  check(canPlanHomeRaid({...newHome('Winner'), raids: {...newHome('Winner').raids, won: 1}}), 'a won real raid also offers the plan');
  equal(homeRaidFriends(home).map(row => row.id), ['rook', 'wren'], 'the crew may go after coming to the ground');
  const folk = ['finch', 'dace', 'slack'].map((id, n) => ({id, hut: {i: 10 + n * 3, j: 8}, arrived: true}));
  home = {...home, folk, builds: [...home.builds, ...folk.map(row => ({kind: 'hut', ...row.hut, turn: 0, stage: 4}))]};
  equal(homeRaidFriends(home).length, 5, 'only the three named residents join the two crew friends');
  equal(homeRaidFriends({...home, folk: folk.map(row => ({...row, arrived: false}))}).length, 2, 'invited residents must arrive before riding out');
  const plan = {friends: ['rook', 'wren'], vehicle: 'flatbed'};
  validateTalkScene(homeRaidPlan(home, plan));
  check(homeRaidPlan(home, plan).lines[0].words.includes('They took 4 eggs.'), 'the plan speaks the recorded loss plainly');
  for (const friends of [['rook', 'rook'], ['rook', 'wren', 'finch', 'dace'], ['hetty']])
    equal(startHomeRaidOut(home, {...plan, friends}, seed, seed), null, 'repeated, fourth or unavailable helpers cannot join');
  const raid = startHomeRaidOut(home, plan, seed, seed, 'easy');
  equal(raid, startHomeRaidOut(home, plan, seed, seed, 'easy'), 'the raid and guard patrols repeat from the seed');
  equal(raid.riders.slice(0, 4).map(row => row.kind), ['bike', 'bike', 'bike', 'buggy'], 'the gate has the named three bikes and buggy');
  const loud = stepHomeRaidOut(home, raid, {onFoot: false, carPosition: raid.nest.gate, partOfDay: 'day', difficulty: 'easy'}, 0);
  check(loud.raid.loud && loud.raid.seen && cues(loud.events).includes(HOME_CUES.raidoutSeen), 'driving at the gate chooses the loud entry');
  const quiet = startHomeRaidOut(home, {friends: ['finch'], vehicle: 'car'}, seed, seed, 'easy');
  const back = stepHomeRaidOut(home, quiet, {onFoot: true, fighter: {position: quiet.nest.back, yaw: 0}, partOfDay: 'dark'}, 0);
  check(!back.raid.seen && back.raid.friends[0].id === 'finch', 'Finch can reach the back way unseen at night');
  const isolated = {...quiet, riders: quiet.riders.map(row => ({...row, position: {...quiet.nest.centre, z: quiet.nest.centre.z - 300}}))};
  const crate = isolated.crates[0], foot = {onFoot: true, fighter: {position: crate.position, yaw: 0}, partOfDay: 'dark',
    carPosition: {x: crate.position.x + 3, z: crate.position.z}};
  const taken = stepHomeRaidOut(home, isolated, foot, 0, {tap: true});
  equal(taken.raid.heldCrate, crate.id, 'one F tap lifts a crate by hand');
  equal(taken.raid.crates.filter(row => row.carried).length, 1, 'one tap never lifts two crates');
  const stowed = stepHomeRaidOut(home, taken.raid, foot, 0, {tap: true});
  equal([stowed.raid.heldCrate, stowed.raid.crates.filter(row => row.loaded).length], [null, 1], 'a second tap at the car loads the carried crate');
  const full = stepHomeRaidOut(home, stowed.raid, {...foot, fighter: {position: stowed.raid.crates[1].position}}, 0, {tap: true});
  equal(full.raid.heldCrate, null, 'a car cannot carry a second crate');
  const flat = {...isolated, vehicle: 'flatbed'};
  const drive = {onFoot: false, carPosition: flat.crates[0].position, partOfDay: 'dark', speedKmh: 0};
  equal(stepHomeRaidOut(home, flat, drive, 0, {tap: true}).raid.crates.filter(row => row.loaded).length, 0, 'a held flatbed F does not load before release');
  const one = stepHomeRaidOut(home, flat, drive, 0, {loadTap: true});
  equal(one.raid.crates.filter(row => row.loaded).length, 1, 'one short flatbed F release loads one crate');
  equal(stepHomeRaidOut(home, flat, {...drive, speedKmh: 10}, 0, {loadTap: true}).raid.crates.filter(row => row.loaded).length, 0, 'a moving flatbed cannot load');
  const bundled = {...home, loads: {...home.loads, tower: 'bed'}};
  equal(stepHomeRaidOut(bundled, flat, drive, 0, {loadTap: true}).raid.crates.filter(row => row.loaded).length, 0, 'building cargo reserves the flatbed bed');
  const exitAt = {x: quiet.nest.centre.x + 50, z: quiet.nest.centre.z + 20};
  const exit = {...foot, fighter: {position: exitAt, yaw: 0}, carPosition: exitAt};
  const chased = stepHomeRaidOut(home, stowed.raid, exit, .1);
  check(chased.raid.chase && cues(chased.events).includes(HOME_CUES.raidoutChase), 'leaving the fence with cargo starts the road chase');
  equal(chased.raid.riders.filter(row => row.chaser).length, 2, 'exactly two bikes give chase');
  equal(stepHomeRaidOut(home, chased.raid, exit, .1).raid.riders.filter(row => row.chaser).length, 2, 'the chase starts once');
  equal(stepHomeRaidOut(home, isolated, exit, .1).raid.chase, false, 'leaving with nothing brings no cargo chase');
  const leftTruck = stepHomeRaidOut(home, chased.raid, {...foot, fighter: {position: quiet.from}}, .1);
  check(!leftTruck.raid.outcome && leftTruck.home === home, 'walking home cannot bank a loaded truck left at the Nest');
  const returned = stepHomeRaidOut(home, chased.raid, {...foot, fighter: {position: quiet.from}, carPosition: quiet.from}, .1);
  equal([returned.home.eggs, returned.home.darkEggs, returned.home.raidsOut.done, returned.home.raidsOut.quiet], [47, 45, 1, 1],
    'a quiet home return recovers exactly the stolen eggs and preserves their subset');
  equal(returned.home.rats, {raids: 0, eggs: 0, darkEggs: 0}, 'a quiet raid leaves the Rats no harder');
  let carrying = stepHomeRaidOut(home, flat, {...foot, fighter: {position: flat.crates[0].position}}, 0, {tap: true}).raid;
  carrying = stepHomeRaidOut(home, carrying, drive, 0).raid;
  for (const crate of carrying.crates.slice(1)) carrying = stepHomeRaidOut(home, carrying, {...drive, carPosition: crate.position}, 0, {loadTap: true}).raid;
  equal(carrying.crates.filter(row => row.loaded || row.carried).length, 3, 'a carried crate shares the three flatbed slots');
  equal(finishHomeRaidOut(returned.home, returned.raid, true).home, returned.home, 'a completed return cannot pay twice');
  const lost = stepHomeRaidOut(home, chased.raid, {...foot, fighter: {...foot.fighter, knockedDown: true}}, .1);
  equal(lost.home, home, 'being knocked out loses none of the home record');
  equal(lost.raid.outcome, 'lost', 'being knocked out ends the raid');
  equal(stepHomeRaidOut(home, {...chased.raid, friends: chased.raid.friends.map(row => ({...row, health: 0}))}, foot, 0).home,
    home, 'losing every friend takes nothing from the store');
  const loadedLoud = {...loud.raid, crates: loud.raid.crates.map((row, n) => ({...row, loaded: n === 0}))};
  const wrecked = n => ({...loadedLoud, riders: loadedLoud.riders.map((row, index) => ({...row, health: index < n ? 0 : row.health}))});
  equal(finishHomeRaidOut(home, wrecked(3), true).home.rats.raids, 0, 'exactly half the guards does not cause a reprisal');
  const hard = finishHomeRaidOut(home, wrecked(4), true).home;
  equal([hard.rats.raids, hard.raidsOut.lastLoud, hard.raidsOut.quiet], [2, 1, 0], 'more than half the guards wrecked on a loud win gives two added-raider turns');
  let penalty = hard;
  const world = newWorld({seed, night: 2}), at = {...newsBoardSpot(gate), yaw: 0};
  for (const expected of [4, 4, 3]) {
    penalty = {...penalty, raids: {...penalty.raids, sittings: 5, testDone: true, nextDue: 0}};
    const land = openLand({...world, open: {...world.open, home: penalty}});
    const day = stepOpenLand(land, viewOf(at, {}, {partOfDay: 'day'}), 0, parts);
    const dusk = stepOpenLand(day.open, viewOf(at, {}, {partOfDay: 'dusk'}), .01, parts);
    equal(dusk.open.parts.home.raid.riders.length, expected, 'only the next two actual home raids have an extra bike');
    penalty = homeOf(dusk.open);
  }
  equal(startHomeRaid(hard, seed, true, 'easy').riders.length, 1, 'the harmless lesson never gains an extra rider');
  check(readableHome(hard) && readableHome(returned.home), 'both raid outcomes form readable records');
  const old = {...home, version: 12}; delete old.rats; delete old.raidsOut;
  check(readableHome(old), 'the actual step 7B record reads without step 8 fields');
  equal(savedOpenRecord({story: {version: 1, open: {...world.open, home: old}}}).home, old, 'loading step 7B preserves all fields');
  const upgraded = upgradeHome(old);
  for (const [key, value] of Object.entries(old)) if (key !== 'version') equal(upgraded[key], value, 'step 8 preserves old ' + key);
  equal(upgraded.rats, {raids: 0, eggs: 0, darkEggs: 0}, 'old losses never invent stolen eggs or reprisals');
  for (const bad of [{...hard, rats: {...hard.rats, raids: 3}}, {...hard, rats: {...hard.rats, darkEggs: 99}},
    {...hard, raidsOut: {...hard.raidsOut, quiet: 99}}, {...hard, raidsOut: {...hard.raidsOut, lastLoud: -1}}])
    check(!readableHome(bad), 'invalid new record fields refuse without dropping earlier progress');
  let out = stepOpenLand(openLand({...world, open: {...world.open, home}}), viewOf(at), 0, parts);
  out = stepOpenLand(out.open, viewOf(at, {}, {interact: true}), 0, parts);
  check(out.requests.some(row => row.id === RAIDOUT_PLAN), 'F at the news board opens the real party panel');
  const choose = (id, amount) => {
    out = stepOpenLand(out.open, viewOf(at, {}, {jobEvents: [{type: 'talkChoice', scene: RAIDOUT_PLAN, id, amount}]}), 0, parts);
  };
  const stocked = homeOf(out.open);
  out.open.world.open.home = {...stocked, tin: [null, null, null], foods: {...stocked.foods, firePeppers: 4}};
  choose('food/firePeppers', 2);
  equal([homeOf(out.open).foods.firePeppers, homeOf(out.open).tin], [2, ['firePeppers', 'firePeppers', null]],
    'one raid plan confirmation packs two portions into two slots');
  choose('food/firePeppers', 2);
  equal(homeOf(out.open).foods.firePeppers, 2, 'a batch above free lunch tin space is rejected');
  choose('unpack/firePeppers', 2);
  equal([homeOf(out.open).foods.firePeppers, homeOf(out.open).tin], [4, [null, null, null]],
    'returning both portions restores the store and frees both slots');
  choose('rook'); choose('wren'); choose('finch'); choose('dace');
  equal(out.open.parts.home.raidPlan.friends, ['rook', 'wren', 'finch'], 'the real panel cannot select a fourth friend');
  choose('vehicle'); choose('go');
  check(out.open.parts.home.raidOut?.vehicle === 'flatbed', 'the real panel starts the selected vehicle and party');
  check(out.open.holds.some(row => row.holder === 'home-ground/raidout'), 'the raid holds roadside interruptions');
  equal(homeOf(stepOpenLand(openLand({...world, open: {...world.open, home: old}}), viewOf(at, {}, {homeGround: false}), 1, parts).open), old,
    'the off switch keeps step 7B byte for byte');
}

// The return adapter discards the old flight instead of continuing it above the home gate.
{
  const at = groundPoint(8, 0), state = {s: 9, lateral: 8, airborne: true, _jumpY: 500, _verticalSpeed: -20,
    airHeight: 10, tumble: {}, knock: {}, armor: 0, maxArmor: 100, arena: {markers: []}};
  const duel = {state, course: {nearest: () => ({s: 2, lateral: 3}), at: () => ({heading: 0})}};
  const world = {open: {parts: {home: {on: true, raidReturn: {id: 'lost-in-flight', lost: true, at}}},
    world: {open: {home: newHome('Return')}}}};
  syncHomeGround(duel, world);
  equal([state.airborne, state._jumpY, state._verticalSpeed, state.airHeight, state.tumble, state.knock],
    [false, null, 0, 0, null, null], 'a loss in flight returns a grounded, stationary car');
  equal([state.prevS, state.prevLateral, state.prevGroundHeight], [state.s, state.lateral, state.groundHeight],
    'the return resets the previous pose as well as the current pose');
  equal(state.armor, 100, 'the losing car returns repaired');
}

// Controlled rule-level encounters, seeds 1..100, same land and supplied positions each time.
// These measure incoming fire, party fire, detection, cargo and return; Claude's drive checks driving and human aim.
// No food or player shots: loud drives to one crate with Rook/Wren; night walks the drain with Finch, then returns by car.
{
  const home = {...newHome('Balance', 0), pieces: [{kind: 'gate', i: 8, j: 0, axis: 'x'}],
    raids: {...newHome().raids, won: 1}, builds: [{kind: 'shed', i: 2, j: 8, stage: 4}, {kind: 'hut', i: 10, j: 8, stage: 4}],
    folk: [{id: 'finch', hut: {i: 10, j: 8}, arrived: true}]};
  const release = installSiteGround(42), lerp = (a, b, t) => ({x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t});
  try {
    for (const way of ['loud', 'night']) {
      let wins = 0;
      for (let seed = 1; seed <= 100; seed++) {
        let raid = startHomeRaidOut(home, {friends: way === 'loud' ? ['rook', 'wren'] : ['finch'],
          vehicle: way === 'loud' ? 'flatbed' : 'car'}, seed, 42, 'easy');
        const grid = createJobSolidGrid({near: () => []}); grid.setOpenSolids('yard', homeRaidNestSolids(raid));
        const crate = raid.crates[0].position, back = raid.nest.back, gate = raid.nest.gate;
        raid = stepHomeRaidOut(home, raid, {onFoot: false, carPosition: way === 'loud' ? gate : back,
          partOfDay: way === 'night' ? 'dark' : 'day', difficulty: 'easy'}, 0).raid;
        let health = 100, armour = 100, car = {...back};
        for (let tick = 0; tick < 1800 && !raid.outcome; tick++) {
          const t = tick / 30; let onFoot = way === 'night', tap = false, loadTap = false, position;
          if (way === 'loud') {
            car = t < 6 ? lerp(gate, crate, t / 6) : t < 12 ? crate : t < 18 ? lerp(crate, gate, (t - 12) / 6)
              : lerp(gate, raid.from, Math.min(1, (t - 18) / 20));
            position = car; loadTap = tick === 270;
          } else {
            position = t < 8 ? lerp(back, raid.nest.insideBack, t / 8) : t < 13 ? lerp(raid.nest.insideBack, crate, (t - 8) / 5)
              : t < 17 ? crate : t < 22 ? lerp(crate, raid.nest.insideBack, (t - 17) / 5)
              : t < 30 ? lerp(raid.nest.insideBack, back, (t - 22) / 8) : back;
            tap = tick === 450 || tick === 930;
            if (t >= 32) { onFoot = false; car = lerp(back, raid.from, Math.min(1, (t - 32) / 20)); position = car; }
          }
          position = {...position, y: scablandsActorHeightAt(position.x, position.z, -100)};
          raid = stepHomeRaidOut(home, raid, {peopleGrid: grid, onFoot, fighter: {position, yaw: 0, health, knockedDown: health <= 0},
            carPosition: car, car: {armour}, speedKmh: 0, partOfDay: way === 'night' ? 'dark' : 'day', difficulty: 'easy'},
          1 / 30, {tap, loadTap}).raid;
          if (onFoot) health -= raid.damage; else armour -= raid.damage;
        }
        wins += Number(raid.outcome === 'won');
      }
      check(way === 'loud' ? wins >= 50 && wins <= 70 : wins >= 70 && wins <= 90,
        'Easy ' + way + ' encounter stays near the settled win-rate target');
      console.log(`Easy raid-out ${way}: ${wins}/100 controlled encounters won.`);
    }
  } finally { release(); }
}

// Step 9: cargo reservations, whole trades, one-third loss and the actual step 8 record.
{
  const bare = newHome('Timber home', 1000);
  check(!canRunTimber(bare), 'the Timber Road waits for a finished first coop');
  check(!canRunTimber({...bare, builds: [{kind: 'coop', i: 2, j: 3, turn: 0, stage: 3}]}), 'an unfinished coop does not offer timber');
  const home = {...bare, eggs: 36, darkEggs: 35, foods: {...bare.foods, firePeppers: 3},
    vegetables: {...bare.vegetables, carrots: 6}, builds: [{kind: 'coop', i: 2, j: 3, turn: 0, stage: 4}]};
  let run = startTimberRun(home, 42);
  for (let n = 0; n < 5; n++) run = packTimberFood(home, run, 0);
  equal(run.cargo.length, 5, 'all available eggs, vegetables and power food can be packed once');
  equal(timberLoadKg(run), 400, 'packed food uses the flatbed load weight');
  equal(packTimberFood(home, run, 0), run, 'reserved food cannot be packed twice');
  equal(home.eggs, 36, 'loading reserves rather than spends food');
  const rich = {...home, eggs: 10000}; let heavy = startTimberRun(rich, 7);
  for (let n = 0; n < 120; n++) heavy = packTimberFood(rich, heavy, 0);
  equal(heavy.cargo.length, 10, 'Claude approved a ten-crate rack to keep timber scarce');
  equal(timberLoadKg(heavy), 800, 'the ten food crates retain their actual weight');
  const full = {...rich, loot: Array.from({length: 149}, () => ({kind: 'crate', position: 'bed', worth: 4}))};
  const blocked = startTimberRun(full, 7);
  equal(packTimberFood(full, blocked), blocked, 'existing salvage still uses the flatbed weight before a food crate can load');
  const returned = finishTimberRun(home, run, 'turned');
  equal([returned.home.eggs, returned.home.vegetables, returned.home.foods], [home.eggs, home.vegetables, home.foods], 'turning back keeps every packed food');
  equal(returned.home.timberRuns.turned, 1, 'turning back is counted once');
  for (const event of [{...run.event, warned: false}, {...run.event, kind: 'clear', warned: true, resolved: true}]) {
    const retreat = stepTimberRun(home, {...run, stage: 'outbound', event},
      {onFoot: false, carPosition: TIMBER.home, car: {armour: 100}}, 1 / 30);
    equal(retreat.run.outcome, 'turned', 'driving home ends a retreat before a warning or after a clear road');
    equal([retreat.home.eggs, retreat.home.vegetables, retreat.home.foods], [home.eggs, home.vegetables, home.foods],
      'driving home keeps the entire reserved load');
  }
  const lost = finishTimberRun(home, run, 'lost');
  equal(lost.home.eggs, 12, 'losing five crates takes two whole crates, a third rounded up');
  equal(lost.home.darkEggs, 12, 'a loss keeps dark eggs within the remaining egg total');
  let traded = run;
  for (let n = 0; n < 5; n++) traded = tradeTimber(home, traded).run;
  equal(traded.cargo.map(row => row.bundles), [1, 1, 1, 1, 2], 'plain food buys one bundle and power food buys two');
  equal(home.timber, 0, 'unreturned timber is cargo, not banked progress');
  const banked = finishTimberRun(home, traded, 'home');
  equal([banked.home.timber, banked.home.eggs, banked.home.vegetables.carrots, banked.home.foods.firePeppers], [6, 0, 0, 0], 'home arrival spends the tender and stores timber together');
  equal(finishTimberRun(banked.home, banked.run, 'home').home, banked.home, 'settlement never pays twice');
  equal(finishTimberRun(home, traded, 'turned').home.eggs, home.eggs, 'leaving after a trade releases its food without banking timber');
  for (const speedKmh of [8, 25]) {
    const ford = {...run, stage: 'outbound', event: {...run.event, kind: 'ford'}};
    const crossed = stepTimberRun(home, ford, {onFoot: false, carPosition: timberEventPoint(ford), car: {armour: 100}, speedKmh}, .05);
    equal(crossed.run.cargo.length, speedKmh === 8 ? 5 : 4, 'a slow ford keeps the load; a fast ford loses one crate');
    check(crossed.run.event.resolved, 'the ford happens once on its stretch');
  }
  const toll = {...run, stage: 'outbound', event: {...run.event, kind: 'toll'}};
  const tollAt = timberEventPoint(toll), tollView = {onFoot: false, carPosition: {...tollAt, z: tollAt.z + 18}, car: {armour: 100}, speedKmh: 0};
  const paid = stepTimberRun(home, toll, tollView, .05, {loadTap: true});
  equal([paid.home.eggs, paid.run.cargo.length, paid.run.event.resolved], [24, 4, true], 'a toll spends one food crate and opens the road');
  check(!!stepTimberRun(home, toll, {...tollView, carPosition: tollAt}, .05).run.battle, 'driving past an unpaid toll starts a real fight');
  const trader = {...run, stage: 'outbound', event: {...run.event, kind: 'trader'}};
  const traderAt = timberEventPoint(trader), traderView = {...tollView, carPosition: traderAt};
  const hitched = stepTimberRun(home, trader, traderView, .05, {loadTap: true});
  const towView = {...traderView, carPosition: {...traderAt, z: traderAt.z - 90}, speedKmh: 20};
  const towed = stepTimberRun(home, hitched.run, towView, .05);
  equal(towed.home.scrap, home.scrap + 10, 'towing the stranded trader to the next post pays ten scrap');
  equal(stepTimberRun(towed.home, towed.run, towView, .05).home.scrap, towed.home.scrap, 'a tow cannot pay twice');
  for (let seed = 1; seed <= 40; seed++) equal(timberRoadEvent(seed, 3, 1), timberRoadEvent(seed, 3, 1), 'each road event repeats from seed, run and stretch');
  const old = {...home, boxes: coopBoxes(home).map(row => ({...row, eggs: 0})), version: 13}; delete old.timber; delete old.timberRuns;
  check(readableHome(old), 'a genuine step 8 home reads with no timber fields');
  const saved = savedOpenRecord({story: {version: 1, open: {...newWorld({seed: 42}).open, home: old}}});
  equal(saved.home, old, 'loading step 8 leaves every field unchanged');
  const upgraded = upgradeHome(old);
  for (const [key, value] of Object.entries(old)) if (key !== 'version') equal(upgraded[key], value, 'step 9 preserves old ' + key);
  equal(upgraded.timberRuns, {done: 0, lost: 0, turned: 0}, 'older homes invent no timber runs');
  for (const bad of [{...upgraded, timber: -1}, {...upgraded, timber: .5}, {...upgraded, timberRuns: {done: 1, lost: 0}},
    {...upgraded, timberRuns: {done: 0, lost: -1, turned: 0}}]) check(!readableHome(bad), 'invalid timber fields are rejected without discarding old progress');
}

{
  let home = {...newHome('Timber road'), eggs: 36, builds: [{kind: 'coop', i: 2, j: 3, turn: 0, stage: 4},
    {kind: 'shed', i: 2, j: 8, turn: 0, stage: 4}]};
  home = {...home, boxes: coopBoxes(home).map(row => ({...row, eggs: 0}))};
  const world = {...newWorld({seed: 22}), timberOuting: true}; world.open = {...world.open, home};
  const shed = buildingDoor(home.builds[1]);
  const view = {...viewOf(null), onFoot: false, fighter: null, carPosition: shed, homeVehicle: 'flatbed',
    homeCarHeading: 0, speedKmh: 0, car: {armour: 100}, difficulty: 'easy'};
  let out = stepOpenLand(openLand(world), view, 0, parts);
  check(out.open.parts.home.timberRun?.stage === 'packing', 'the yard outing starts the home timber part');
  equal(out.open.parts.home.raidVehicle.vehicle, 'flatbed', 'the Timber Road borrows the existing flatbed');
  out = stepOpenLand(out.open, {...view, interact: true}, .1, parts);
  equal(out.open.parts.home.timberRun.cargo.length, 0, 'holding F does not pack food before release');
  out = stepOpenLand(out.open, view, .01, parts);
  equal(out.open.parts.home.timberRun.cargo.length, 1, 'one short F release at the shed packs one food crate');
  equal(out.open.parts.home.loadKg, homeLoadKg(homeOf(out.open)) + TIMBER.crateKg, 'the real part adds cargo to the existing vehicle load');
  out = stepOpenLand(out.open, {...view, interact: true}, .5, parts);
  out = stepOpenLand(out.open, view, .01, parts);
  equal(out.open.parts.home.timberRun.cargo.length, 1, 'a long exit press does not load a second crate');
  const off = stepOpenLand(openLand(world), {...view, homeGround: false}, 0, parts);
  equal(homeOf(off.open), home, 'the off switch never starts or settles a timber run');
  const start = () => ({...packTimberFood(home, startTimberRun(home, 22), 0), stage: 'outbound'});
  const atView = (carPosition, extra = {}) => ({...view, carPosition, ...extra});
  for (const speedKmh of [10, 30]) {
    let run = {...start(), event: {...start().event, kind: 'ford'}};
    const stepped = stepTimberRun(home, run, atView(timberEventPoint(run), {speedKmh}), .1);
    equal(stepped.run.cargo.length, speedKmh === 10 ? 1 : 0, 'the ford loses a crate only when crossed too fast');
    equal(stepped.home.eggs, speedKmh === 10 ? 36 : 24, 'a washed-away crate spends only its reserved food');
    const again = stepTimberRun(stepped.home, stepped.run, atView(timberEventPoint(run), {speedKmh}), .1);
    equal(again.home.eggs, stepped.home.eggs, 'a ford cannot charge twice while the truck stays in it');
  }
  let toll = {...start(), event: {...start().event, kind: 'toll'}};
  const tollAt = timberEventPoint(toll);
  const paid = stepTimberRun(home, toll, atView({...tollAt, z: tollAt.z + 18}), .1, {loadTap: true});
  check(paid.run.event.resolved && !paid.run.battle && paid.home.eggs === 24, 'a stopped F tap pays one food crate and clears the toll');
  const refused = stepTimberRun(home, toll, atView(tollAt), .1);
  check(!!refused.run.battle && refused.home.eggs === home.eggs, 'driving through the toll refuses it and starts a real fight');
  const ambush = {...start(), event: {...start().event, kind: 'ambush', count: 4}};
  const warned = stepTimberRun(home, ambush, atView({...timberEventPoint(ambush), z: timberEventPoint(ambush).z + 100}), .1);
  check(!warned.run.battle && warned.lines.some(line => line.includes('too many')), 'the crew warns before a large ambush begins');
  const turned = stepTimberRun(home, warned.run, atView(TIMBER.home), .1);
  equal([turned.home.eggs, turned.run.outcome, turned.home.timberRuns.turned], [36, 'turned', 1], 'turning the truck home keeps the load and counts the retreat');
  let trader = {...start(), event: {...start().event, kind: 'trader'}};
  const traderAt = timberEventPoint(trader);
  trader = stepTimberRun(home, trader, atView(traderAt), .1, {loadTap: true}).run;
  check(trader.towing, 'a stopped tap hitches the stranded trader');
  const towBack = stepTimberRun(home, trader, atView({...traderAt, z: traderAt.z - 90}, {speedKmh: 20}), .1);
  equal(towBack.home.scrap, 10, 'a slow tow to the next post pays ten scrap');
  equal(stepTimberRun(towBack.home, towBack.run, atView(traderAt), .1).home.scrap, 10, 'the trader cannot pay twice');
  let travel = stepTimberRun(home, {...start(), event: {...start().event, resolved: true}}, atView(TIMBER.edge), 0).run;
  equal(travel.stage, 'travel', 'reaching the edge starts the long-road fade');
  travel = stepTimberRun(home, travel, atView(TIMBER.edge), 1.5).run;
  equal([timberFade(travel), travel.atSawpit, travel.transfer.at], [1, true, TIMBER.arrival], 'the transfer happens at full black, once');
  travel = stepTimberRun(home, travel, atView(TIMBER.arrival), 1.5).run;
  equal([travel.stage, timberFade(travel)], ['sawpit', 0], 'the Sawpit fades into view');
  const trade = stepTimberRun(home, travel, atView({...TIMBER.agnes, x: TIMBER.agnes.x + 5},
    {onFoot: true, fighter: {position: TIMBER.agnes, health: 100}}), .1, {tap: true});
  equal(trade.run.cargo[0].kind, 'timber', 'F beside Agnes swaps one nearby truck crate for timber');
  check(trade.events.some(row => row.cue === TIMBER_CUES.trade), 'the trade names its sound cue');
  const bram = SAWPIT_PEOPLE.find(person => person.id === 'bram');
  const besideBram = {onFoot: true, fighter: {position: {x: TIMBER.sawpit.x + bram.x, z: TIMBER.sawpit.z + bram.z}, health: 100}};
  equal(stepTimberRun(home, travel, atView(TIMBER.arrival, besideBram), .1, {tap: true}).lines,
    [bram.words], 'a living Bram can offer the timber advice');
  const timberHarm = {version: 1, killings: 1, warned: true, people: {bram: {kind: 'resident', health: 0, night: 2}}};
  equal(stepTimberRun(home, travel, atView(TIMBER.arrival, {...besideBram, timberHarm, timberNight: 3}), .1, {tap: true}).lines,
    [], 'the empty spot brings no advice when Bram has died');
  const tradeWithoutBram = stepTimberRun(home, travel, atView(TIMBER.agnes,
    {onFoot: true, fighter: {position: TIMBER.agnes, health: 100}, timberHarm, timberNight: 3}), .1, {tap: true});
  equal(tradeWithoutBram.run.cargo[0].kind, 'timber', 'Agnes and the trade are present when Bram is absent');
  const solids = sawpitSolids(scablandsSurfaceHeightAt);
  check(solids.some(row => row.id === 'sawpit/bench') && solids.some(row => row.id.startsWith('sawpit/forest/')), 'the rules, not the drawing, give the saw bench and trees solid bodies');
  let maxGrade = 0;
  for (let n = 0; n < 300; n++) {
    const a = timberRoadPoint(n / 300), b = timberRoadPoint((n + 1) / 300);
    maxGrade = Math.max(maxGrade, Math.abs(scablandsSurfaceHeightAt(b.x, b.z) - scablandsSurfaceHeightAt(a.x, a.z)) / Math.hypot(b.x - a.x, b.z - a.z));
  }
  check(maxGrade < .15 && TIMBER_ROAD_LENGTH > 2200 && TIMBER_ROAD_LENGTH < 2700, 'the signed road stays on gentle, drivable ground for about two minutes');
}

// Easy Timber Road sample: seeds 1..100, three egg crates, Rook/Wren, 100 armour, no food or player shots.
// Supplied positions cover both stretches, every real event, trades and settlement. Stop and fight ambushes;
// cross fords slowly, tow traders and pay outbound tolls. Return tolls are refused because the food is traded.
// This measures the rules on real terrain, not steering or human aim. A return loss still brings its surviving timber home.
{
  let timberHome = 0, intact = 0, manyWins = 0;
  for (let seed = 1; seed <= 100; seed++) {
    let home = {...newHome('Timber sample'), eggs: 36, builds: [{kind: 'coop', i: 2, j: 3, turn: 0, stage: 4}]};
    let run = startTimberRun(home, seed), armour = 100;
    for (let n = 0; n < 3; n++) run = packTimberFood(home, run, 0);
    run = {...run, stage: 'outbound'};
    const tick = (carPosition, dt = 1 / 30, extra = {}) => {
      const step = stepTimberRun(home, run, {onFoot: false, carPosition, car: {armour}, difficulty: 'easy', speedKmh: 0, ...extra}, dt,
        {loadTap: extra.loadTap, tap: extra.tap});
      home = step.home; run = step.run; armour -= run.damage;
    };
    for (let stretch = 0; stretch < 2 && !run.outcome; stretch++) {
      const at = timberEventPoint(run);
      tick({...at, z: at.z + (stretch ? -100 : 100)});
      if (run.event.kind === 'toll') tick({...at, z: at.z + (stretch ? -18 : 18)}, 1 / 30, {loadTap: stretch === 0});
      tick(at);
      if (run.event.kind === 'trader') { tick(at, 1 / 30, {loadTap: true}); tick({...at, z: at.z + (stretch ? 90 : -90)}); }
      for (let n = 0; n < 3600 && run.battle && !run.outcome; n++) tick(at);
      if (run.outcome) break;
      tick(stretch ? TIMBER.home : TIMBER.edge);
      if (!stretch) {
        tick(TIMBER.edge, 1.5); tick(TIMBER.arrival, 1.5);
        for (let n = 0; n < 3; n++) tick({...TIMBER.agnes, x: TIMBER.agnes.x + 4}, 0,
          {onFoot: true, fighter: {position: TIMBER.agnes, health: 100}, tap: true});
        tick(TIMBER.exit); tick(TIMBER.exit, 1.5); tick(TIMBER.edge, 1.5);
      }
    }
    check(!!run.outcome, 'the controlled timber journey reaches an outcome');
    timberHome += Number(home.timber > 0); intact += Number(run.outcome === 'home');
    const large = {...startTimberRun(home, seed), event: {...timberRoadEvent(seed, 0, 0), count: 4}};
    // Keep the same first-run seed for every independent four-raider encounter.
    large.number = 0; large.id = 'home-timber/0';
    let raid = timberBattle(large, 'easy'); armour = 100;
    for (let n = 0; n < 3600 && !raid.outcome && !raid.riders.every(row => row.health <= 0); n++) {
      raid = stepHomeRaidOut(home, raid, {onFoot: false, carPosition: timberEventPoint(large), car: {armour}, difficulty: 'easy'},
        1 / 30, {fightTune: TIMBER.easy}).raid;
      armour -= raid.damage;
    }
    manyWins += Number(armour > 0 && raid.riders.every(row => row.health <= 0));
  }
  check(timberHome >= 60 && timberHome <= 80, 'Easy returns with timber stay near seven in ten');
  check(manyWins >= 20 && manyWins <= 40, 'Easy fights against too many raiders stay near three in ten');
  console.log(`Easy Timber Road: ${timberHome}/100 brought timber home (${intact} intact returns); ${manyWins}/100 four-raider fights won.`);
}

// First Sawpit composition, paired with the step-9 picture. Existing world signatures never move.
{
  const loader = new GLTFLoader();
  loader.register(() => ({name: 'SAWPIT_HEADLESS_TEXTURE', loadTexture: () => Promise.resolve(new Texture())}));
  const bytes = readFileSync(new URL('../public' + SAWPIT_KIT, import.meta.url));
  const asset = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  const scene = buildSawpit(asset), rows = [];
  scene.traverse(node => rows.push({name: node.name, type: node.type, at: node.position.toArray(), turn: node.quaternion.toArray(),
    scale: node.scale.toArray(), instances: node.instanceMatrix ? Array.from(node.instanceMatrix.array) : null,
    attributes: node.geometry ? Object.fromEntries(Object.entries(node.geometry.attributes).map(([key, value]) => [key, Array.from(value.array)])) : null,
    index: node.geometry?.index ? Array.from(node.geometry.index.array) : null,
    materials: [node.material].flat().filter(Boolean).map(material => ({name: material.name, colour: material.color?.getHex(),
      roughness: material.roughness, metalness: material.metalness, transparent: material.transparent}))}));
  const signature = createHash('sha256').update(JSON.stringify(rows)).digest('hex');
  equal(signature, 'b3a1271b65aa8697830bd3a0b3c146d2772135d51b6803bca08370a94e7ca9c2',
    'Sawpit geometry matches FIX-C: forest and rising ground close the clearing horizon');
  scene.userData.dispose();
}


// HOME-SNEAKS-LAMP-AND-TOWER: from the tower the lookout sees the yard. Rays from his eye, 1.62 m above the deck, in the
// middle and at the rail, are cast against the drawn tower (all four stages) to find the nearest ground he sees on each
// side. At the rail he stands 0.85 m or more from the middle (the walking test above stops him there). The rocket leaves
// along the same line a little further out, so what he sees it can reach. The old tower hid all ground within 40 m.
{
  const pending = [];
  const look = createHomeGroundView({loadAsset(url) {
    const loader = new GLTFLoader();
    loader.register(() => ({name: 'TOWER_HEADLESS_TEXTURE', loadTexture: () => Promise.resolve(new Texture())}));
    const bytes = readFileSync(new URL('../public' + url, import.meta.url));
    const asset = loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
    pending.push(asset);
    return asset;
  }});
  const record = {...newHome('Rail'), builds: [{kind: 'tower', i: 13, j: 7, turn: 0, stage: 4, level: 1}]};
  const job = {open: {parts: {home: {on: true}}, world: {seed: 29, open: {home: record}, ledger: {marks: [], history: [], obligations: [], words: {}}}}};
  look.update(job, null, 0); await Promise.all(pending); look.update(job, null, 0);
  const drawn = look.group.children.find(node => node.name === 'home-tower' && node.visible).clone(true);
  drawn.position.set(0, 0, 0); drawn.rotation.set(0, 0, 0); drawn.updateMatrixWorld(true);
  const meshes = [];
  drawn.traverseVisible(node => {
    if (!node.isMesh) return;
    for (const material of [node.material].flat()) material.side = DoubleSide;
    meshes.push(node);
  });
  const deck = HOME_TOWER.platform, eye = deck + 1.62, ray = new Raycaster();
  const hit = (from, to) => {
    const direction = new Vector3().subVectors(to, from), far = direction.length();
    ray.set(from, direction.normalize()); ray.far = far - .05;
    return ray.intersectObjects(meshes, false)[0];
  };
  // Metres from the tower's middle to the nearest ground from which every point straight out to 40 m is in view.
  const nearestGround = (step, [x, z]) => {
    const from = new Vector3(x * step, eye, z * step);
    for (let d = 40; d >= 1; d -= .1) if (hit(from, new Vector3(x * d, 0, z * d))) return d + .1;
    return 1;
  };
  const sides = {ladder: [0, 1], left: [1, 0], right: [-1, 0], back: [0, -1]};
  const seen = Object.fromEntries(Object.entries(sides).map(([name, side]) =>
    [name, [nearestGround(.85, side), nearestGround(0, side)]]));
  for (const name of ['ladder', 'left', 'right']) {
    check(seen[name][0] <= 9, `from the rail on the ${name} side he sees the ground from about 7 m out from the tower's foot`);
    check(seen[name][1] <= 18.5, `from the middle on the ${name} side he sees the ground from about 16 m out`);
  }
  // The back keeps the model's broad top board, 29 cm deep against the front rail's 8 cm.
  check(seen.back[0] <= 12.5 && seen.back[1] <= 23, 'on the back his broad top board hides the ground out to about 11 m from the foot');
  for (const [x, z] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const floor = hit(new Vector3(x, eye, z), new Vector3(x, deck - 1, z));
    check(floor && Math.abs(floor.point.y - deck) < .05, `the deck carries him at ${x}, ${z}`);
    const overhead = hit(new Vector3(x, deck + .05, z), new Vector3(x, deck + 5, z));
    check(overhead && overhead.point.y - deck >= 2.1, `he stands under the roof with room to spare at ${x}, ${z}`);
  }
  console.log('Tower sight, metres from the middle to the nearest ground seen (from the rail, from the middle): ' +
    Object.entries(seen).map(([name, [rail, middle]]) => `${name} ${rail.toFixed(1)}, ${middle.toFixed(1)}`).join('; ') + '.');
}

// Step 10: the same crew clock, material store and hammer, with older records intact.
{
  const panel = {kind: 'panel', i: 5, j: 0, axis: 'x'};
  let home = build(newHome('Braced ground', 1000), panel);
  const old = {...home, version: 14}; delete old.bracing; delete old.bracedPanels;
  const bytes = JSON.stringify(old);
  check(readableHome(old), 'the actual previous version remains readable without level fields');
  const upgraded = upgradeHome(old);
  equal(upgraded.version, HOME_RECORD_VERSION, 'the enabled upgrade reaches the bracing version');
  for (const key of Object.keys(old).filter(key => key !== 'version')) equal(upgraded[key], old[key], 'bracing preserves previous ' + key);
  equal(JSON.stringify(old), bytes, 'the bracing upgrade never changes the input record');
  check(!braceOffer(home, home.pieces[0]), 'bracing is not offered without timber');
  home = {...home, timber: 1};
  check(braceOffer(home, home.pieces[0]), 'one stored bundle offers panel bracing');
  home = startBracing(home, home.pieces[0]);
  equal(home.timber, 0, 'a panel reserves exactly one bundle');
  check(readableHome(home), 'a delivered panel job round-trips');
  check(!braceOffer(home, home.pieces[0]), 'an existing job cannot spend timber twice');
  equal(lift(home, home.pieces[0]), home, 'a panel cannot leave its active bracing job');
  const almost = ripenHome(home, HOME_BRACING.seconds - 1).home;
  check(almost.pieces[0].level !== 2 && readableHome(almost), 'a panel still waits before eight real hours');
  const done = ripenHome(almost, 1).home;
  equal([done.pieces[0].level, done.bracing, done.crew.job], [2, null, null], 'eight real hours finish a panel and free the crew');
  equal(hammerBracing(home).pieces[0].level, 2, 'one hand stage finishes a panel');
  const from = groundPoint(5.5, -3), to = groundPoint(5.5, 3);
  let rammed = done;
  for (let n = 1; n <= 3; n++) {
    const hit = ramHomePanels(rammed, from, to, 30, 'buggy'); rammed = hit.home;
    equal(hit.fallen.length, n === 3 ? 1 : 0, 'a braced panel falls only on its third impact');
    check(readableHome(rammed), 'each braced impact remains readable');
  }
  equal(ramHomePanels(done, from, to, 40, 'bike').home, done, 'a bike cannot damage a braced panel');
  const repaired = standPanel(rammed, rammed.pieces[0]);
  equal([repaired.pieces[0].level, repaired.pieces[0].rams, repaired.pieces[0].down], [2, 0, false], 'a repair keeps the timber and restores all three impacts');
  const lifted = lift(repaired, repaired.pieces[0]);
  check(readableHome(lifted) && lifted.bracedPanels === 1, 'a lifted braced panel stays in the saved stack');
  const moved = build(lifted, {...panel, i: 6});
  equal([moved.pieces[0].level, moved.bracedPanels], [2, 0], 'moving a panel keeps its level for free');
  const tower = {kind: 'tower', i: 13, j: 7, turn: 0, stage: 4};
  home = {...newHome('Tower brace', 1000), timber: 5, builds: [tower]};
  check(!braceOffer(home, tower), 'five bundles cannot brace the tower');
  home = startBracing({...home, timber: 6}, tower);
  equal([home.timber, home.bracing.load, home.crew.job], [0, 'stack', null], 'the tower reserves six bundles and waits for its flatbed');
  check(readableHome(home), 'the tower reservation survives leaving');
  equal(ripenHome(home, 86400).home.builds[0].level, undefined, 'undelivered timber does no crew work');
  const pickup = {vehicle: 'flatbed', position: braceStore(home), speedKmh: 0};
  equal(transferBraceLoad(home, {...pickup, vehicle: 'car'}), home, 'a car cannot collect tower timber');
  home = transferBraceLoad(home, pickup);
  equal([home.bracing.load, homeLoadKg(home)], ['bed', 240], 'the tower bundles occupy the flatbed and weigh 240 kg');
  check(readableHome(home), 'a loaded tower reservation survives leaving');
  home = transferBraceLoad(home, {...pickup, position: buildingDoor(tower)});
  check(home.crew.job?.kind === 'bracing' && readableHome(home), 'one edge delivery starts the crew job');
  const overnight = ripenHome(home, HOME_BRACING.seconds).home;
  equal(overnight.builds[0].level, 2, 'eight hours brace the tower');
  for (let n = 0; n < 3; n++) home = hammerBracing(home);
  check(home.builds[0].level !== 2 && readableHome(home), 'three hand stages leave the last tower stage');
  home = hammerBracing(home);
  const bracedTower = home.builds[0];
  equal(homeTowerHeight(bracedTower) - homeTowerHeight(tower), 1, 'the braced platform stands one metre higher');
  equal(homeRocketReach({state: {arena: {worldJob: {open: {parts: {home: {tower: {row: bracedTower, progress: 1}}}}}}}}), 4 / 3,
    'the braced tower gives the launcher a third more reach');
  check(readableHome(home), 'the finished braced tower round-trips');
  const base = newWorld({seed: 5, night: 2});
  const panelHome = {...build(newHome('Hand brace', 1000), panel), timber: 1};
  const p = pieceInLand(panelHome.pieces[0]), me = {x: p.x, z: p.z - 2, yaw: 0};
  let open = openLand({...base, open: {...base.open, home: panelHome}});
  open = stepOpenLand(open, viewOf(me), 0, parts).open;
  open.parts.home.building = true;
  const offered = stepOpenLand(open, viewOf(me), DT, parts);
  check(offered.open.parts.home.prompt.includes('1 bundle'), 'the hammer offers the panel price in play');
  const begun = stepOpenLand(offered.open, viewOf(me, {}, {interact: true}), DT, parts);
  check(homeOf(begun.open).bracing && cues(begun.events).includes(HOME_CUES.levelBrace), 'F starts the bracing job and names its cue');
  const half = run(begun.open, viewOf(me, {build: true}), 3);
  check(half.open.parts.home.outline.progress > .49 && half.open.parts.home.outline.progress < .51,
    'three seconds shows half the six-second hand stage');
  check(homeOf(half.open).pieces[0].level !== 2, 'half a hand stage does not grant the level');
  const finished = run(half.open, viewOf(me, {build: true}), 3.1);
  equal(homeOf(finished.open).pieces[0].level, 2, 'holding the real hammer finishes the panel stage');
  check(cues(finished.events).includes(HOME_CUES.levelDone), 'the hand-finished level names its completion cue');
}

// Review regressions: a reservation is not working time; timber never steals B-to-lift.
{
  const tower = {kind: 'tower', i: 13, j: 7, turn: 0, stage: 4};
  let home = startBracing({...newHome('Clock', 1000), timber: 6, builds: [tower]}, tower);
  home = transferBraceLoad(home, {vehicle: 'flatbed', position: braceStore(home)});
  let state = homePart.begin();
  const base = newWorld({seed: 5, night: 2});
  function tick(seconds, interact) {
    const out = homePart.step(state, {world: {...base, open: {...base.open, home}}, view: {
      homeGround: true, openRoam: true, onFoot: false, homeVehicle: 'flatbed', carPosition: buildingDoor(tower),
      speedKmh: 0, homeClock: 1000, interact}, seconds, seed: 5}, .1);
    state = out.state;
    home = out.choices.flatMap(choice => choice.effects).filter(effect => effect.type === 'home').at(-1)?.record ?? home;
    return out;
  }
  tick(0, false); tick(100, true); tick(100.1, false); tick(100.2, false);
  check(Math.abs(home.crew.done - .1) < 1e-8, 'delivery never credits the idle time before its timber arrived');
  equal(home.crew.began, 1100.1, 'crew work starts at the caught-up delivery clock');
  home = {...home, builds: [{...tower, level: 2}], bracing: null, crew: {job: null, began: null, done: 0}};
  const changed = tick(100.3, false), solids = changed.requests.find(request => request.type === 'solids');
  check(solids?.solids.filter(solid => solid.id.startsWith('home/tower/')).every(solid => solid.height === HOME_BRACING.platform),
    'a level change alone refreshes the tower collision height');
  for (const timber of [0, 1]) {
    const panelHome = build({...newHome('Lift'), timber}, {kind: 'panel', i: 5, j: 0, axis: 'x'});
    const p = pieceInLand(panelHome.pieces[0]);
    const out = stepOpenLand(openLand({...base, open: {...base.open, home: panelHome}}),
      viewOf({x: p.x, z: p.z - 2, y: 0, yaw: 0}, {build: true}), .1, parts);
    equal(homeOf(out.open).pieces.length, 0, 'B lifts tin even when a timber upgrade is offered');
    equal(homeOf(out.open).timber, timber, 'lifting never spends the offered timber');
  }
}

// HOME-GROUND-9B: one real-clock trip, with no real player storage or browser.
{
  const home = {...newHome('Wren test', 1000), timberTrips: 2, eggs: 120, darkEggs: 20,
    builds: [{kind: 'coop', i: 2, j: 3, turn: 0, stage: 4}, {kind: 'shed', i: 2, j: 8, turn: 0, stage: 4}]};
  home.boxes = coopBoxes(home).map(row => ({...row, eggs: 0}));
  home.flatbed = {...buildingDoor(home.builds[1]), yaw: .3};
  const crate = {kind: 'food', store: 'eggs', food: 'eggs', count: TIMBER.eggs, name: 'eggs'};
  const load = {cargo: Array.from({length: 7}, () => ({...crate}))};
  check(!canSendApprentice({...home, timberTrips: 1}, load), 'Wren waits for two personal timber returns');
  check(!boardLines(null, {...home, timberTrips: 1}).some(line => line.includes('shown me')), 'the board waits for the second lesson');
  check(boardLines(null, home).some(line => line.includes('shown me the road twice')), 'the board offers Wren by name after two returns');
  let run = startTimberRun(home, 7);
  run = packTimberFood(home, run, 0); run = tradeTimber(home, run).run;
  equal(finishTimberRun({...home, timberTrips: 0}, run, 'home').home.timberTrips, 1, 'a personal timber return teaches Wren once');
  equal(finishTimberRun({...home, timberTrips: 0}, run, 'turned').home.timberTrips, 0, 'turning back teaches no timber return');
  equal(finishTimberRun({...home, timberTrips: 0}, {...run, cargo: [run.cargo[0], run.cargo[0]]}, 'lost').home.timberTrips, 1,
    'limping home with surviving timber still teaches the road');
  const sent = sendApprentice(home, load, 7);
  check(readableHome(sent), 'a dispatched apprentice has a valid home record');
  equal(sent.eggs, home.eggs - 84, 'departure spends all seven food crates exactly once');
  equal(sent.darkEggs, 20, 'departure preserves the dark subset within the remaining eggs');
  equal(sendApprentice(sent, load, 7), sent, 'a second dispatch cannot spend food while Wren is away');
  equal(finishApprentice(sent, 1000 + APPRENTICE_SECONDS - 1), sent, 'Wren stays away for two complete real days');
  equal(finishApprentice(sent, 900), sent, 'a backward clock cannot finish the trip');
  check(!canRunTimber(sent) && !homeRaidFriends(sent).some(row => row.id === 'wren'), 'the flatbed and Wren cannot join another trip');
  let losses = 0;
  for (let seed = 1; seed <= 1000; seed++) {
    const trip = sendApprentice(home, load, seed);
    equal(trip.apprentice, sendApprentice(home, load, seed).apprentice, 'departure outcome repeats from seed and saved start');
    if (trip.apprentice.outcome.lost) {
      losses++;
      equal([trip.apprentice.outcome.lost, trip.apprentice.outcome.bundles], [3, 2], 'raiders take a third rounded up, then trade the surviving food');
    } else equal(trip.apprentice.outcome.bundles, 3, 'seven food crates buy three bundles, rounded once per trip');
    const back = finishApprentice(trip, 1000 + APPRENTICE_SECONDS);
    check(back.apprentice.who === 'wren' && back.apprentice.outcome.returned, 'Wren always comes home');
  }
  check(losses > 150 && losses < 250, 'seeded losses occur about once in five trips');
  const power = {...crate, store: 'foods', food: 'firePeppers', count: TIMBER.foods, name: HOME_CROPS.firePeppers.name};
  const powered = {...home, foods: {...home.foods, firePeppers: 9}};
  const clearSeed = Array.from({length: 100}, (_, n) => n).find(seed => !sendApprentice(home, load, seed).apprentice.outcome.lost);
  equal(sendApprentice(powered, {cargo: [crate, power, power, crate, power]}, clearSeed).apprentice.outcome.bundles, 4,
    'ordinary food buys half and power food one bundle, rounding only the trip total');
  const second = {kind: 'shed', i: 8, j: 8, turn: 0, stage: 0};
  const working = handToCrew({...sent, builds: [...sent.builds, second], loads: {...sent.loads, shed: {i: 8, j: 8}}}, second, 1000);
  equal(advanceCrew(working, 600).home.crew.done, 300, 'Rook works at half speed during Wren\'s trip');
  const crossing = {...working, lastSeen: 1000 + APPRENTICE_SECONDS - 100};
  equal(advanceCrew(crossing, 200).home.crew.done, 150, 'an interval across her return has half speed before and full speed after');
  const worldOf = record => ({...newWorld({seed: 7}), open: {...newWorld({seed: 7}).open, home: record}});
  const opened = (record, clock, extra = {}) => stepOpenLand(openLand(worldOf(record)), viewOf(null, {}, {homeClock: clock, ...extra}), 0, parts);
  const midway = opened(working, 1600);
  equal(homeOf(midway.open).crew.done, 300, 'closed-game crew work also runs at half speed');
  check(midway.open.parts.home.crewPeople.every(row => row.id !== 'wren'), 'Wren is absent from the real crew poses');
  const away = opened(JSON.parse(JSON.stringify(homeOf(midway.open))), 1000 + APPRENTICE_SECONDS);
  const back = homeOf(away.open);
  check(back.apprentice.outcome.returned && cues(away.events).includes(APPRENTICE_CUES.home), 'reopening after two days returns Wren and sounds her cue');
  equal(back.timber, home.timber, 'returned timber waits on the flatbed before unloading');
  check(apprenticeNews(back).includes('home safe'), 'the news says Wren is safely home');
  check(readableHome(back), 'a returned apprentice and finished crew job survive validation');
  equal(homeOf(opened(back, 1000 + APPRENTICE_SECONDS).open).apprentice, back.apprentice, 'reopening does not roll or settle the outcome twice');
  const unloaded = unloadApprentice(back);
  equal(unloaded.timber, back.timber + back.apprentice.outcome.bundles, 'unloading banks the exact returned timber');
  equal(unloadApprentice(unloaded), unloaded, 'unloading twice cannot duplicate timber');
  const view = createHomeTimberLook();
  view.update({open: {world: {open: {home: back}}, parts: {home: {flatbedOuting: false}}}}, null, 0);
  check(view.group.getObjectByName('apprentice-returned-flatbed').visible, 'the returned truck is drawn beside home on a foot outing');
  equal(view.group.getObjectByName('timber-cargo').children.length, back.apprentice.outcome.bundles * 3, 'the returned bundles are drawn on its bed');
  view.dispose();
  const hidden = {state: {fighter: {x: 0, y: 0, z: 0}, arena: {worldJob: {vehicle: {id: 'flatbed'}, open: {parts: {home: {flatbedAway: true}}}}}}};
  equal(fighterDistanceToCar(hidden), Infinity, 'the absent flatbed cannot be entered or used for supplies');
  const old = {...home, version: 15}; delete old.apprentice; delete old.timberTrips;
  check(readableHome(old), 'the genuine step 10 record remains readable without apprentice fields');
  equal(savedOpenRecord({story: {version: 1, open: worldOf(old).open}}).home, old, 'reading step 10 keeps every original field');
  const upgraded = upgradeHome(old);
  for (const [key, value] of Object.entries(old)) if (key !== 'version') equal(upgraded[key], value, 'the upgrade preserves step 10 ' + key);
  equal([upgraded.apprentice, upgraded.timberTrips], [null, 0], 'old saves invent no apprentice or personal lessons');
  for (const apprentice of [{...sent.apprentice, who: 'rook'}, {...sent.apprentice, began: -1},
    {...sent.apprentice, crates: []}, {...sent.apprentice, outcome: {lost: 0, bundles: 9000, returned: false}}])
    check(!readableHome({...sent, apprentice}), 'malformed apprentice fields cannot silently replace the home');
  equal(homeOf(opened(sent, 1000 + APPRENTICE_SECONDS, {homeGround: false}).open), sent, 'the disabled switch leaves the trip and stores unchanged');

  // The existing short truck tap packs the food; one fresh board press sends Wren.
  const gated = build(home, {kind: 'gate', i: 8, j: 0, axis: 'x'});
  gated.raids = {...gated.raids, won: 1};
  const drive = viewOf(null, {}, {homeClock: 1000, homeVehicle: 'flatbed', carPosition: home.flatbed, homeCarHeading: .3, speedKmh: 0});
  let out = stepOpenLand(openLand(worldOf(gated)), drive, 0, parts);
  for (let n = 0; n < 4; n++) {
    out = stepOpenLand(out.open, {...drive, interact: true}, .1, parts);
    out = stepOpenLand(out.open, drive, .01, parts);
  }
  equal(out.open.parts.home.apprenticeLoad.cargo.length, 4, 'four short releases pack four crates for Wren');
  equal(homeOf(out.open).eggs, home.eggs, 'packing for Wren only reserves food until departure');
  const board = newsBoardSpot(gated.pieces[0]);
  const reader = viewOf({...board, x: board.x - 5, yaw: 0}, {}, {...drive, onFoot: true,
    fighter: {position: {...board, x: board.x - 5}, yaw: 0}});
  out = stepOpenLand(out.open, reader, .01, parts);
  equal(out.open.parts.home.prompt, 'Press F to send Wren down the Timber Road.', 'the news board offers the loaded apprentice trip directly');
  out = stepOpenLand(out.open, {...reader, interact: true}, .01, parts);
  check(apprenticeAway(homeOf(out.open)) && out.open.parts.home.flatbedAway && cues(out.events).includes(APPRENTICE_CUES.setout),
    'the real board sends Wren, hides the flatbed and names the departure cue');
  out = stepOpenLand(out.open, reader, .01, parts);
  out = stepOpenLand(out.open, {...reader, interact: true}, .01, parts);
  equal(out.open.parts.home.raidPlan.vehicle, 'car', 'a later raid plan offers the racing car while Wren has the flatbed');
  const returned = opened(homeOf(out.open), 1000 + APPRENTICE_SECONDS + 1);
  const arrived = homeOf(returned.open), shed = buildingDoor(gated.builds[1]);
  const centre = buildInLand(gated.builds[1]);
  const foot = {...shed, yaw: Math.atan2(centre.x - shed.x, centre.z - shed.z)};
  let atShed = stepOpenLand(returned.open, viewOf(foot, {select: 'shed'}, {homeClock: 1000 + APPRENTICE_SECONDS + 1}), .01, parts);
  atShed = stepOpenLand(atShed.open, viewOf(foot, {}, {interact: true, homeClock: 1000 + APPRENTICE_SECONDS + 1}), .01, parts);
  equal([homeOf(atShed.open).apprentice, homeOf(atShed.open).timber], [null, arrived.timber + arrived.apprentice.outcome.bundles],
    'a real F press at the shed unloads returned timber on a foot outing');
}

// Step 11: actions in the land, story consequences, and verified memory-only migration.
{
  const world = newWorld({seed: 51, night: 4});
  const tank = {kind: 'tank', i: 3, j: 4, turn: 0, stage: 4, litres: 0, filled: null};
  const huts = [1, 7].map(i => ({kind: 'hut', i, j: 12, turn: 0, stage: 4}));
  const base = {...newHome('Polite neighbours', 1000), scrap: 100, eggs: 20,
    pieces: [{kind: 'gate', i: 8, j: 0, axis: 'x'}], builds: [tank, ...huts],
    folk: huts.map((hut, n) => ({id: ['slack', 'finch'][n], hut: {i: hut.i, j: hut.j}, arrived: true}))};
  check(readableHome(base), 'step 11 starts with a real tank, two inhabited huts and readable stores');
  const land = home => openLand({...world, open: {...world.open, home}});
  const visit = home => stepOpenLand(land(home), viewOf(groundPoint(10, 10), {}, {homeClock: 1000}), 0, parts);
  const first = visit(base), second = visit(homeOf(first.open)), third = visit(homeOf(second.open));
  equal([homeOf(first.open).vane.note.posted, homeOf(second.open).vane.note.posted, homeOf(third.open).vane.note.posted],
    [null, null, 3], 'the tank stands for two sittings before the note arrives');
  check(cues(third.events).includes(VANE_CUES.note) && cues(third.events).includes(VANE_CUES.tape), 'note and survey name their cues');
  check(third.open.world.ledger.marks.includes('vane/note') && !homeOf(third.open).vane.kiosk, 'the ledger remembers the note before the kiosk');
  const survey = vanePeopleRows(third.open.world, {homeGround: true, partOfDay: 'day'}, []).find(row => row.id === 'mr-crisp');
  check(survey.vaneRoute.length > 4 && survey.vaneRoute.at(-1).z < groundPoint(0, 0).z, 'Mr Crisp leaves towards Tin Town after surveying the outside');
  validateTalkScene(vaneTalk('home-vane/crisp', third.open.world).scene);
  const board = newsBoardSpot(base.pieces[0]);
  const read = stepOpenLand(third.open, viewOf({...board, yaw: 0}, {}, {interact: true}), .01, parts);
  const reading = read.requests.find(row => row.id === 'home-vane/board/note');
  check(reading?.scene.lines.some(line => line.words.includes('capable little ground')) &&
    reading.scene.lines.some(line => line.words.includes('gate twice')), 'F reads the whole note and both voices beyond the news summary');
  validateTalkScene(reading.scene);
  const kioskVisit = visit(homeOf(third.open)), kiosk = homeOf(kioskVisit.open), at = vanePlace(kiosk);
  check(kiosk.vane.kiosk && cues(kioskVisit.events).includes(VANE_CUES.kiosk), 'the kiosk opens on the next sitting');
  check(kioskVisit.open.world.ledger.marks.includes('vane/kiosk'), 'the ledger remembers the kiosk');
  const towerHome = {...kiosk, builds: [...kiosk.builds, {kind: 'tower', i: 12, j: 6, turn: 0, stage: 4}]};
  const peopleWorld = {...world, open: {...world.open, home: towerHome}};
  const peopleView = viewOf(null, {}, {partOfDay: 'day'});
  const queued = peoplePart.step(peoplePart.begin(), {world: peopleWorld, view: peopleView, seed: 51, seconds: 0}, 0);
  const finch = queued.state.cast.find(row => row.id === 'finch');
  check(Math.hypot(finch.position.x - at.x, finch.position.z - at.z) < 5, 'Finch actually queues instead of teleporting to his tower');
  const crispWorld = third.open.world;
  const surveying = peoplePart.step(peoplePart.begin(), {world: crispWorld, view: peopleView, seed: 51, seconds: 0}, 0);
  const last = survey.vaneRoute.at(-1);
  const atRoad = {...surveying.state, cast: surveying.state.cast.map(row => row.id === 'mr-crisp' ?
    {...row, position: {...last, y: scablandsActorHeightAt(last.x, last.z)}, vaneLeg: survey.vaneRoute.length - 1} : row)};
  const left = peoplePart.step(atRoad, {world: crispWorld, view: peopleView, seed: 51, seconds: 300}, 0);
  const stayedAway = peoplePart.step(left.state, {world: crispWorld, view: peopleView, seed: 51, seconds: 301}, 0);
  check(stayedAway.state.crispDone && !stayedAway.state.cast.some(row => row.id === 'mr-crisp'), 'Mr Crisp leaves after one circuit and does not start again');
  for (const absent of ['tank', 'people', 'sittings']) {
    const home = {...base, raids: {...base.raids, sittings: absent === 'sittings' ? 1 : 50},
      vane: {...newVane(), note: {tank: 0, posted: null}}, builds: absent === 'tank' ? huts : base.builds,
      folk: absent === 'people' ? [base.folk[0]] : base.folk};
    equal(openVaneSitting(home).vane.note.posted, null, 'no note without ' + absent);
  }
  const buyAt = {...at, z: at.z + 2, yaw: 0};
  let bought = stepOpenLand(kioskVisit.open, viewOf(buyAt, {}, {interact: true}), .01, parts);
  equal([homeOf(bought.open).scrap, homeOf(bought.open).vane.bottle], [98, 'carried'], 'F buys a bottle for two scrap');
  const broken = stepOpenLand(bought.open, viewOf(null, {}, {carPosition: at, homeVehicle: 'flatbed', hitKmh: 60}), .01, parts);
  equal(homeOf(broken.open).vane.bottle, 'none', 'the real haul knock breaks it');
  check(cues(broken.events).includes(VANE_CUES.break), 'breaking names the glass cue');
  equal(breakVaneBottle(homeOf(bought.open), {onFoot: true, fighter: {knockedDown: true}}).vane.bottle, 'none', 'a hard knock on foot also breaks it');
  equal(breakVaneBottle(homeOf(bought.open), {onFoot: false, hitKmh: 1}).vane.bottle, 'carried', 'ordinary driving keeps it');
  equal(buyVaneBottle({...kiosk, scrap: 1}).scrap, 1, 'an unaffordable bottle never charges');
  bought = stepOpenLand(broken.open, viewOf(buyAt, {}, {interact: true}), .01, parts);
  equal(homeOf(bought.open).scrap, 96, 'a replacement costs another two scrap');
  const testedTalk = vaneTalk('auntie-solder', bought.open.world); validateTalkScene(testedTalk.scene);
  equal(testedTalk.scene.lines.length, 4, 'Auntie explains the test, price, supply and plan');
  const released = stepOpenLand(bought.open, viewOf({...auntie.position, yaw: 0}), .01, parts);
  const delivered = stepOpenLand(released.open, viewOf({...auntie.position, yaw: 0}, {}, {interact: true}), .01, parts);
  check(homeOf(delivered.open).vane.bottle === 'tested' && delivered.open.world.ledger.marks.includes('vane/bottle-tested'), 'F at Auntie opens the Filter House plan');
  const truckDelivery = stepOpenLand(released.open, viewOf(null, {}, {interact: true, carPosition: auntie.position, homeVehicle: 'flatbed', speedKmh: 0}), .01, parts);
  check(homeOf(truckDelivery.open).vane.bottle === 'tested' && truckDelivery.requests.some(row => row.scene?.lines.length === 4),
    'a stopped vehicle can deliver the bottle and hear all of Auntie\'s explanation');
  const notice = vaneNoticeSpot(kiosk);
  const forbidden = stepOpenLand(kioskVisit.open, viewOf({...notice, yaw: 0}, {}, {interact: true}), .01, parts);
  check(homeOf(forbidden.open).vane.noBuying && forbidden.open.world.ledger.marks.includes('vane/no-buying'), 'F at the board notice forbids buying');
  equal([vaneQueueIds(kiosk, 'day').length, vaneQueueIds(homeOf(forbidden.open), 'day').length], [2, 1], 'half still queue');
  equal(vaneQueueIds(kiosk, 'dark'), [], 'people go home at dark');
  check(forbidden.requests.some(row => row.text?.includes('boss')), 'resident Slack explains himself');
  const order = {from: 'dot', wants: 'eggs', count: 1, pays: 10, word: false};
  const orders = {...kiosk, orders: [order], filled: [null, null, null]};
  equal(homeOrderPay(orders, order, world), 8, 'brown water and a standing kiosk lower pay by a fifth');
  equal(fillHomeOrder(orders, 0, 1000, world).scrap, 108, 'the order actually pays four fifths once');
  equal(homeOrderPay(orders, order, {...world, ledger: {...world.ledger, marks: ['home/water-clean']}}), 10, 'clean water restores existing orders');
  const definition = machineDefinition('excavator'), machine = createMachineState(definition); machine.jointAngles.boom = 0;
  const tip = machineToolPosition(definition, machine, 'bucket'); machine.x = at.x - tip.x; machine.z = at.z - tip.z;
  const digging = {machine, mode: 'work', kind: 'tear', seconds: 0, heldKind: false, targetKey: null};
  const drive = {carPosition: {x: machine.x, z: machine.z}, homeCarHeading: 0, onFoot: false, homeMachineInput: {work: true, drive: {}, joints: {}, drill: {feed: .5}}};
  const torn = stepHomeDigger(digging, kiosk, drive, HOME_DIG.seconds);
  check(torn.home.vane.torn === kiosk.raids.sittings && !torn.home.vane.land, 'the real bucket tears the kiosk down before the letter');
  equal(vaneSolids(torn.home), [], 'tearing down removes the collision body');
  equal(homeOrderPay(torn.home, order, world), 10, 'tearing down restores order pay');
  const letter = visit(torn.home), claimed = homeOf(letter.open);
  check(claimed.vane.land && cues(letter.events).includes(VANE_CUES.letter), 'the next sitting brings her letter and claim');
  check(letter.open.world.ledger.marks.includes('vane/kiosk-torn') && !vaneCanGrow(claimed, at.side), 'the ledger and lost side remember the digger choice');
  const movedGate = {...torn.home, pieces: [{kind: 'gate', i: 20, j: 8, axis: 'z'}]};
  equal(vanePlace(movedGate), at, 'moving the gate never moves her kiosk');
  equal(homeOf(visit(movedGate).open).vane.land.side, at.side, 'the claim keeps the side where the kiosk stood');
  equal(startHomeRaid(claimed, 51, false).riders.length, startHomeRaid(kiosk, 51, false).riders.length + 1, 'exactly one more Rat joins the next raid');
  equal(startHomeRaid(claimed, 51, true).riders.length, 1, 'the teaching raid stays safe');
  const won = finishHomeRaid(claimed, startHomeRaid(claimed, 51, false), 'won', 51).home;
  equal(startHomeRaid(won, 51, false).riders.length, startHomeRaid(kiosk, 51, false).riders.length, 'only one completed raid gets her money');
  for (const record of [kiosk, homeOf(delivered.open), homeOf(forbidden.open), claimed, won]) {
    check(readableHome(record), 'each consequence is a readable record');
    equal(savedOpenRecord({story: {version: 1, open: {...world.open, home: record}}}).home, record, 'each branch survives reload');
  }
  const look = createHomeGroundView(), snapshot = JSON.stringify(kioskVisit.open); look.update({open: kioskVisit.open}, null, 1);
  check(look.group.getObjectByName('home-vane-kiosk').visible, 'the saved kiosk is drawn');
  const kioskDraw = look.group.getObjectByName('home-vane-kiosk'), baseY = kioskDraw.position.y;
  look.update({open: kioskVisit.open}, null, 2, () => 2);
  equal(kioskDraw.position.y, baseY + 2, 'the kiosk uses the existing terrain adjustment function');
  equal(look.group.getObjectByName('home-tank-water-level').material.color.getHex(), 0x8b6b3f, 'the tank shows brown well water beside her clear bottles');
  equal(JSON.stringify(kioskVisit.open), snapshot, 'drawing never changes story state'); look.dispose();
  const old = {...base, version: 16}; delete old.vane;
  const bytes = JSON.stringify(old), upgraded = upgradeHome(old);
  check(readableHome(old) && readableHome(upgraded), 'both save versions read');
  for (const [key, value] of Object.entries(old)) if (key !== 'version') equal(upgraded[key], value, 'Step 11 preserves ' + key);
  equal(JSON.stringify(old), bytes, 'the previous save is never mutated');
  equal(homeOf(stepOpenLand(land(old), viewOf(null, {}, {homeGround: false}), 1, parts).open), old, 'switch off keeps the old save byte for byte');
  const profile = {...activePlayer(loadPlayers(memory(fixture))).profile, story: {version: 1, open: {...world.open, home: old}}};
  const store = memory({[PLAYERS_KEY]: JSON.stringify({version: 2, activePlayerId: 'home', players: [{id: 'home', name: 'Home', profile}]})});
  const before = captureCareer(store), backups = new Map();
  check(needsCareerMigration(store), 'the backup gate detects version 16');
  await assert.rejects(backupBeforeMigration(store, {save: async () => {}, load: async () => null}), /could not be verified/);
  equal(captureCareer(store), before, 'failed verification leaves the original bytes alone');
  const backup = await backupBeforeMigration(store, {save: async row => backups.set(row.id, structuredClone(row)), load: async id => backups.get(id)});
  equal(backups.get(backup.id).entries, before, 'verified backup keeps all the original bytes');
  equal(activePlayer(loadPlayers(store)).profile.story.open.home, old, 'ordinary loading leaves version 16 unchanged');
  check(!readableHome({...base, vane: {...newVane(), bottle: 'carried'}}), 'a bottle before the kiosk is rejected');
  check(!readableHome({...base, raids: null, vane: {...newVane(), note: {tank: 0, posted: 2}}}), 'damaged raid data returns false without throwing');
}

// Step 11B: physical work, all story paths, and the previous save format.
{
  const DAY = 86400, clock = 1000, world = newWorld({seed: 51, night: 4});
  const tank = {kind: 'tank', i: 2, j: 2, turn: 0, stage: 4, litres: 1000, filled: clock};
  const hut = {kind: 'hut', i: 7, j: 5, turn: 0, stage: 4};
  const mark = {kind: 'filter', i: 5, j: 2, turn: 0, stage: 0};
  const base = {...newHome('Clean enough', clock), builds: [tank, hut], scrap: 40, timber: 2,
    raids: {...newHome().raids, sittings: 5},
    vane: {...newVane(), note: {tank: 0, posted: 2}, kiosk: {x: 6000, z: 100, yaw: 0, side: 'north'}}};
  const nextSitting = home => openFilterSitting(openHomeSitting(home, 51));
  const bottle = filterInvitation({...base, vane: {...base.vane, bottle: 'tested'}});
  equal([bottle.filter.invited, bottle.filter.reason], [5, 'bottle'], 'the tested bottle opens the plan immediately');
  const torn = {...base, vane: {...base.vane, torn: 5}};
  equal(filterInvitation(torn).filter.invited, null, 'tearing down waits until the next sitting');
  equal(nextSitting(torn).filter.reason, 'torn', 'tearing down still reaches Auntie');
  const forbidden = filterInvitation({...base, vane: {...base.vane, noBuying: true}});
  equal(forbidden.filter.invited, null, 'forbidding buying waits until the next sitting');
  equal(nextSitting(forbidden).filter.reason, 'forbid', 'forbidding buying still reaches Auntie');
  equal(filterInvitation(base).filter.invited, null, 'a standing kiosk waits three sittings');
  equal(nextSitting(base).filter.reason, 'standing', 'doing nothing still reaches Auntie after three sittings');
  const invited = readFilterPlan(bottle);
  const atBench = {...FILTER_PLACES.auntie, yaw: 0};
  let benchVisit = stepOpenLand(openLand({...world, open: {...world.open, home: bottle}}), viewOf(atBench), 0, [peoplePart, homePart]);
  benchVisit = stepOpenLand(benchVisit.open, viewOf(atBench, {}, {interact: true}), .01, [peoplePart, homePart]);
  const planTalk = benchVisit.requests.filter(r => r.type === 'talk');
  equal(planTalk.map(r => r.id), ['home-ground/filter/plan'], 'F at Auntie reads the plan without an ordinary greeting taking the same press');
  validateTalkScene(planTalk[0].scene);
  equal(buildRefusal(base, mark), 'filterPlan', 'the plan comes before the building');
  equal(buildRefusal(invited, {...mark, i: 16}), 'filterTank', 'a filter needs a nearby finished tank');
  equal(buildRefusal({...invited, builds: [tank, {...hut, i: 16, j: 14}]}, mark), 'filterPipeReach', 'six pipes do not invent an unlimited route');
  let home = markBuild(invited, mark);
  equal(home.filter.route.length, 9, 'the marked route fits six three-metre lengths');
  const drive = (position, extra = {}) => ({onFoot: false, homeVehicle: 'flatbed', carPosition: position, speedKmh: 0, ...extra});
  let result = stepFilter(home, {}, drive(HOME_LOAD_STACK), .1, {loadTap: true});
  equal(result.home.filter.load, 'bed', 'a flatbed tap loads shed-sized tin for the house');
  check(homeLoadKg(result.home) === 440, 'tin uses the existing haul weight');
  result = stepFilter(result.home, {}, drive(buildInLand(mark)), .1, {loadTap: true});
  home = result.home;
  for (let stage = 1; stage <= 4; stage++) {
    home = raiseBuild(home, mark);
    equal(home.builds.find(b => b.kind === 'filter').stage, stage, 'hand building raises stage ' + stage);
    equal(home.timber, 0, 'two timber bundles are spent once');
    check(readableHome(home), 'each stage survives save validation');
    if (stage === 1) {
      const moveTin = stepFilter(home, {}, drive(groundPoint(5, 2)), .1, {loadTap: true});
      equal(moveTin.home.filter.load, home.filter.load, 'tin already built into a frame cannot be picked up again');
      check(readableHome(moveTin.home), 'an attempted partial-build pickup keeps the save readable');
    }
  }
  const built = home, route = filterPipeRoute(home);
  equal(filterPipeRoute({...home, builds: [...home.builds, {kind: 'hut', i: 1, j: 8, turn: 0, stage: 4}]}), route,
    'a later hut cannot move the saved pipe route');
  for (const p of route) home = digDitch(home, p);
  check(filterTrenchReady(home), 'the actual digger ditch rule cuts every marked cell inside the ground');
  equal(ditchRefusal(home, {i: 18, j: 18}), 'ditchOutside', 'unmarked inside cells keep the old ditch rule');
  let movedTrench = {...invited, ditch: []};
  for (let i = -2; i < 22; i++) for (let j = -2; j < 22; j++) if (i < 0 || j < 0 || i >= 20 || j >= 20)
    movedTrench = digDitch(movedTrench, {i, j});
  movedTrench = markBuild(movedTrench, mark);
  for (const p of filterPipeRoute(movedTrench)) movedTrench = digDitch(movedTrench, p);
  movedTrench = liftBuild(movedTrench, mark);
  movedTrench = markBuild(movedTrench, {...mark, i: 4, j: 3});
  for (const p of filterPipeRoute(movedTrench)) if (!movedTrench.ditch.some(d => d.i === p.i && d.j === p.j)) movedTrench = digDitch(movedTrench, p);
  check(movedTrench.ditch.length > 185 && readableHome(movedTrench), 'moving a mark preserves old trench cuts without exceeding the save limit');
  home = {...home, filter: {...home.filter, lengths: true}};
  for (let n = 1; n <= 6; n++) { home = layFilterPipe(home); equal(home.filter.pipe, n, 'one F action lays one length'); }
  equal(layFilterPipe(home), home, 'pipe cannot be laid twice');
  equal(openHomeDitches(home), [], 'finishing the pipe covers its trench while keeping the saved dug cells');
  equal(home.ditch, route, 'covering pipe discards no saved ground work');
  check(!homeSolids(home, {heightAt: () => 0}).some(row => row.kind === 'ditch'), 'the covered pipe route is walkable in the existing collision rules');
  const lastPipeCell = route[Math.floor(5 * route.length / 6)], lastPipePoint = {...groundPoint(lastPipeCell.i + .5, lastPipeCell.j + .5), yaw: 0};
  let joining = stepOpenLand(openLand({...world, open: {...world.open,
    home: {...home, filter: {...home.filter, pipe: 5, pipeDone: null}}}}), viewOf(lastPipePoint, {}, {homeClock: clock}), 0, parts);
  joining = stepOpenLand(joining.open, viewOf(lastPipePoint, {}, {interact: true, homeClock: clock}), .01, parts);
  check(joining.requests.some(r => r.type === 'solids' && r.id === 'home-ground' && !r.solids.some(s => s.kind === 'ditch')),
    'laying the last pipe refreshes live collision without needing a reload');
  const groundRelease = installSiteGround(42), trenchPoint = groundPoint(route[0].i + .5, route[0].j + .5);
  const beforeGround = scablandsSurfaceHeightAt(trenchPoint.x, trenchPoint.z);
  try {
    groundRelease.updateHome({...home, filter: {...home.filter, pipe: 5, pipeDone: null}});
    check(scablandsSurfaceHeightAt(trenchPoint.x, trenchPoint.z) < beforeGround - 1, 'the unfinished pipe trench has a real cut');
    groundRelease.updateHome(home);
    equal(scablandsSurfaceHeightAt(trenchPoint.x, trenchPoint.z), beforeGround, 'covering the completed trench restores the actual walking surface');
  } finally { groundRelease(); }
  const piped = home;
  home = loadFilterSand(home, 'shore');
  equal(home.filter.cargo, ['shore'], 'the first shore bag is free');
  equal(loadFilterSand(home, 'shore'), home, 'Imre wants a good turn before the next bag');
  const paid = favourFilter(home);
  equal([paid.scrap, paid.filter.favour], [36, true], 'four scrap buys the good turn once');
  equal(favourFilter(paid), paid, 'a good turn cannot charge twice');
  home = loadFilterSand(paid, 'shore');
  equal([home.filter.cargo.length, homeLoadKg(home)], [2, 800], 'the flatbed carries two heavy bags');
  equal(loadFilterSand(home, 'shore'), home, 'a third bag will not fit this trip');
  const split = splitFilterBag(home, {onFoot: false, homeVehicle: 'flatbed', hitKmh: 60, difficulty: 'easy'});
  equal(split.filter.cargo.length, 1, 'the real haul knock splits a loaded bag');
  equal(splitFilterBag(home, {onFoot: false, homeVehicle: null, hitKmh: 60, difficulty: 'easy'}), home,
    'crashing another car does not split bags on the parked flatbed');
  equal(splitFilterBag(home, {onFoot: false, hitKmh: 1}), home, 'ordinary driving keeps the bags');
  equal(JSON.parse(JSON.stringify(home)).filter.cargo, ['shore', 'shore'], 'saved travelling bags survive an outing');
  home = tipFilterSand(tipFilterSand(home));
  home = loadFilterSand(loadFilterSand(home, 'shore'), 'shore');
  home = tipFilterSand(tipFilterSand(home));
  equal(home.filter.bags, 4, 'two flatbed trips fill the one-cubic-metre bed');
  home = buyFilterSalt(home);
  equal([home.scrap, home.filter.salt], [34, true], 'the five-kilo salt sack costs two scrap after the favour');
  equal(buyFilterSalt(home), home, 'one sack is enough');
  const at = buildInLand(mark), crank = {x: at.x + 2.5, z: at.z};
  const wind = {onFoot: true, interact: true, fighter: {position: crank}, speedKmh: 0};
  result = stepFilter(home, {}, wind, 9, {moment: clock});
  check(!result.home.filter.crank, 'nine held seconds do not wind the cell');
  result = stepFilter(result.home, result.state, wind, 1, {moment: clock}); home = result.home;
  check(home.filter.crank && cues(result.events).includes(FILTER_CUES.crank), 'ten held seconds wind the cell and name its sound');
  home = advanceFilter(home, clock);
  equal(filterWater(home, clock + 2 * DAY - 1), 'nearly', 'shore skin needs two real days');
  equal(filterWater(home, clock + 2 * DAY), 'clear', 'shore water runs clear after two days');
  const clean = advanceFilter(home, clock + 2 * DAY);
  check(filterMarks(clean).includes('home/water-clean'), 'clean water writes the ledger consequence');
  const order = {from: 'dot', wants: 'eggs', count: 1, pays: 10, word: false};
  equal(homeOrderPay(clean, order, {...world, ledger: {...world.ledger, marks: filterMarks(clean)}}), 10, 'clean water restores full order pay');
  equal(openFilterSitting(clean).vane.closed, null, 'the kiosk waits until another sitting');
  const closed = nextSitting(clean);
  equal(closed.vane.closed, 6, 'the kiosk closes on the next sitting');
  equal(vaneQueueIds(closed, 'day'), [], 'nobody queues at the locked kiosk');
  equal(buyVaneBottle(closed), closed, 'a locked kiosk sells no bottle');
  check(vaneBoardLines(closed, world).every(line => !line.includes('Press F')) && filterBoardLines(closed).some(line => line.includes('locked')),
    'the closed kiosk is named in words and its board stops offering purchases or a buying ban');
  equal(forbidVaneWater(closed), closed, 'a buying ban cannot be issued after the kiosk closes');
  check(filterMarks(closed).includes('vane/kiosk-closed') && closed.filter.letter === 6, 'closing and the second letter are remembered');
  check(readableHome(tearVaneKiosk(closed)), 'demolishing an already closed kiosk preserves a readable save');
  const demolishedClosed = openVaneSitting(openHomeSitting(tearVaneKiosk(closed), 51));
  check(vaneBoardLines(demolishedClosed, world).some(line => line.includes('cannot grow')) &&
    !filterBoardLines(demolishedClosed).some(line => line.includes('locked')), 'later demolition shows its land consequence instead of claiming the kiosk is still locked');
  check(nextSitting({...clean, vane: {...clean.vane, noBuying: true}}).filter.letter !== null,
    'the forbidden-buying branch also reaches the second letter');
  const tornClean = {...clean, vane: {...clean.vane, torn: 5}};
  const tornEnd = nextSitting(tornClean);
  check(tornEnd.filter.letter === 6 && tornEnd.vane.closed === null, 'the torn kiosk gets the same letter without closing twice');
  let cans = piped;
  for (let n = 0; n < 10; n++) cans = fillFilterCan(cans, cans.builds.find(b => b.kind === 'tank'));
  equal([cans.filter.cans, cans.builds.find(b => b.kind === 'tank').litres], [10, 800], 'ten real cans take two hundred litres from the tank');
  cans = favourFilter(cans);
  equal([cans.filter.favour, cans.filter.cans, cans.scrap], [true, 0, 40], 'water pays the good turn without spending scrap');
  let wash = piped;
  for (let trip = 0; trip < 2; trip++) wash = tipFilterSand(tipFilterSand(loadFilterSand(loadFilterSand(wash, 'wash'), 'wash')));
  equal(wash.scrap, 40, 'Wash sand is free');
  equal(buyFilterSalt(wash), wash, 'the Wash shortcut still owes Deck Town a good turn for salt');
  wash = buyFilterSalt(favourFilter(wash));
  wash = advanceFilter({...wash, filter: {...wash.filter, crank: true}}, clock);
  equal(filterWater(wash, clock + 2 * DAY), 'nearly', 'Wash skin takes longer');
  equal(filterWater(wash, clock + 3 * DAY), 'clear', 'Wash skin grows in three real days');
  equal(filterWater(wash, clock + 5 * DAY), 'trickle', 'Wash clogs after five real days of running');
  const cloggedAway = advanceFilter({...wash, lastSeen: clock + 10 * DAY}, clock + 10 * DAY);
  check(filterMarks(cloggedAway).includes('home/water-clean') && nextSitting(cloggedAway).filter.letter !== null,
    'a mature filter that clogged during time away still reaches clean water and the second letter');
  const sandAt = {x: at.x - 1.1, z: at.z + 1};
  const shovel = {onFoot: true, interact: true, fighter: {position: sandAt}, speedKmh: 0};
  result = stepFilter(wash, {}, shovel, 4, {moment: clock + 5 * DAY});
  equal(filterWater(result.home, clock + 5 * DAY), 'trickle', 'scraping takes all five held seconds');
  result = stepFilter(result.home, result.state, shovel, 1, {moment: clock + 5 * DAY});
  equal(filterWater(result.home, clock + 5 * DAY), 'clear', 'scraping clears the top two centimetres');
  equal(filterWater(result.home, clock + 10 * DAY), 'trickle', 'the chore returns five days after the last scrape');
  const backed = {...result.home, lastSeen: clock + 5 * DAY};
  equal(advanceFilter(backed, 0).filter, advanceFilter(backed, clock + 5 * DAY).filter, 'a backward clock loses no filter work');
  let penny = {...built, builds: [...built.builds, {kind: 'hut', i: 1, j: 8, turn: 0, stage: 4}],
    folk: [{id: 'mr-penny', hut: {i: 1, j: 8}, arrived: true}]};
  for (const p of route) penny = digDitch(penny, p);
  penny = advanceFilter(penny, clock);
  let readyPenny = favourFilter(penny);
  for (let n = 0; n < 4; n++) readyPenny = tipFilterSand(loadFilterSand(readyPenny, 'shore'));
  readyPenny = buyFilterSalt(readyPenny);
  readyPenny = {...readyPenny, filter: {...readyPenny.filter, crank: true}};
  const awayPenny = advanceFilter({...readyPenny, lastSeen: clock + 3 * DAY}, clock + 3 * DAY);
  equal([awayPenny.filter.pipeDone, awayPenny.filter.skin], [clock + 3600, clock + 3600],
    'pipe completion starts the skin during time away');
  equal(filterWater(awayPenny, clock + 3 * DAY), 'clear', 'the skin keeps growing after Penny finishes offline');
  check(readableHome(awayPenny), 'offline pipe completion and its skin survive reload validation');
  equal(penny.filter.pipe, 0, 'Mr Penny starts only after the whole trench is dug');
  equal(advanceFilter(penny, clock + 3599).filter.pipe, 0, 'Mr Penny needs a real hour');
  penny = advanceFilter(penny, clock + 3600);
  equal(penny.filter.pipe, 6, 'resident Mr Penny lays all six lengths after a real hour');
  let lateSand = favourFilter(penny);
  for (let n = 0; n < 4; n++) lateSand = tipFilterSand(loadFilterSand(lateSand, 'shore'), clock + 3 * DAY);
  lateSand = advanceFilter(lateSand, clock + 3 * DAY);
  equal(lateSand.filter.skin, clock + 3 * DAY, 'sand delivered later never receives unearned skin time');
  const routineHome = {...penny, filter: {...penny.filter, salt: true, crank: true}};
  check(filterPeopleRows(routineHome, [{id: 'mr-penny', homeArrived: true}], 'day').find(p => p.id === 'mr-penny').filterCrank,
    'a resident winds the working cell in the existing people routines');
  for (const record of [home, clean, closed, tornEnd, result.home, penny]) {
    check(readableHome(record), 'each story and machine consequence validates');
    equal(savedOpenRecord({story: {version: 1, open: {...world.open, home: record}}}).home, record, 'each consequence reloads unchanged');
  }
  const old = {...base, version: 17, vane: {...base.vane}}; delete old.filter; delete old.vane.closed;
  const bytes = JSON.stringify(old), upgraded = upgradeHome(old);
  check(readableHome(old) && readableHome(upgraded), 'version 17 and version 18 both read');
  for (const [key, value] of Object.entries(old)) if (!['version', 'vane'].includes(key)) equal(upgraded[key], value, 'migration preserves ' + key);
  equal({...upgraded.vane, closed: undefined}, {...old.vane, closed: undefined}, 'migration preserves every old Vane field');
  equal(JSON.stringify(old), bytes, 'migration never mutates old bytes');
  const profile = {...activePlayer(loadPlayers(memory(fixture))).profile, story: {version: 1, open: {...world.open, home: old}}};
  const store = memory({[PLAYERS_KEY]: JSON.stringify({version: 2, activePlayerId: 'home', players: [{id: 'home', name: 'Home', profile}]})});
  const captured = captureCareer(store), backups = new Map();
  check(needsCareerMigration(store), 'version 17 still goes through the verified backup gate');
  await assert.rejects(backupBeforeMigration(store, {save: async () => {}, load: async () => null}), /could not be verified/);
  equal(captureCareer(store), captured, 'a failed version 17 backup changes no bytes');
  const backup = await backupBeforeMigration(store, {save: async row => backups.set(row.id, structuredClone(row)), load: async id => backups.get(id)});
  equal(backups.get(backup.id).entries, captured, 'the verified version 17 backup retains all original bytes');
  const off = openLand({...world, open: {...world.open, home: old}});
  equal(homeOf(stepOpenLand(off, viewOf(null, {}, {homeGround: false}), 1, parts).open), old, 'the disabled switch leaves version 17 untouched');
  for (const bad of [{...base, filter: {...base.filter, bags: 5}}, {...base, filter: {...base.filter, crank: true}},
    {...base, vane: {...base.vane, closed: 6}}, {...base, filter: {...base.filter, route: [{i: -1, j: 0}]}}])
    check(!readableHome(bad), 'damaged new save fields refuse cleanly');
  const view = createHomeFilterLook(), snapshot = JSON.stringify(closed);
  view.update(closed, {}, [], 1, () => 0);
  check(view.group.getObjectByName('home-filter-tap').visible, 'the clear tap is drawn by the huts');
  equal(JSON.stringify(closed), snapshot, 'the Filter House drawing changes no state'); view.dispose();
}

// Step 12A: the real fence, bucket, crew, placement and save rules on every side.
{
  const closed = (base = newHome('Growing', 1000)) => {
    const b = homeBounds(base);
    let h = {...base, scrap: 100, pieces: [], builds: [{kind: 'tank', i: 3, j: 5, turn: 0, stage: 4, litres: 0, filled: null}]};
    h = build(h, {kind: 'gate', axis: 'x', i: 8, j: b.j0});
    for (let i = b.i0; i < b.i1; i++) for (const j of [b.j0, b.j1]) h = build(h, {kind: 'panel', axis: 'x', i, j});
    for (let j = b.j0; j < b.j1; j++) for (const i of [b.i0, b.i1]) h = build(h, {kind: 'panel', axis: 'z', i, j});
    check(fenceClosed(h), 'the real fence closes on this record\'s bounds');
    return h;
  };
  const walk = h => {
    const [a, b] = outerLine(h), count = h.growth.job.marked.length - 1;
    for (let n = 0; n <= count; n++) h = markGrowth(h, groundPoint(a.i + (b.i - a.i) * n / count, a.j + (b.j - a.j) * n / count));
    return h;
  };
  const clear = h => {
    for (const p of growthPatches(h)) { const g = toGrid(p.x, p.z); h = scoopGrowth(h, {i: Math.floor(g.a), j: Math.floor(g.b)}); }
    return h;
  };
  const move = h => {
    const old = homeBounds(h), b = workingBounds(h), side = h.growth.job.side;
    const lifted = h.pieces.filter(p => ['north', 'south'].includes(side) ? p.axis === 'x' && p.j === old[side === 'north' ? 'j0' : 'j1'] :
      p.axis === 'z' && p.i === old[side === 'west' ? 'i0' : 'i1']);
    for (const p of lifted) h = lift(h, p);
    check(readableHome(h), 'a lifted fence saves its unfinished strip');
    const gate = lifted.find(p => p.kind === 'gate');
    if (gate) h = build(h, {...gate, ...(gate.axis === 'x' ? {j: b[side === 'north' ? 'j0' : 'j1']} : {i: b[side === 'west' ? 'i0' : 'i1']})});
    for (let i = b.i0; i < b.i1; i++) for (const j of [b.j0, b.j1]) h = build(h, {kind: 'panel', axis: 'x', i, j});
    for (let j = b.j0; j < b.j1; j++) for (const i of [b.i0, b.i1]) h = build(h, {kind: 'panel', axis: 'z', i, j});
    return finishGrowth(h);
  };
  for (const side of ['north', 'east', 'south', 'west']) {
    const base = closed(), bytes = JSON.stringify(base);
    let h = startGrowth(base, side, 71);
    equal(h.scrap, base.scrap - 6, 'only the six new panels cost scrap');
    check(readableHome(h), 'an unwalked strip saves');
    equal(growthPatches(h), growthPatches(JSON.parse(JSON.stringify(h))), 'rubble repeats after reload');
    equal(scoopGrowth(h, {i: 0, j: -1}), h, 'digging cannot skip marking');
    const ends = outerLine(h);
    h = markGrowth(markGrowth(h, groundPoint(ends[0].i, ends[0].j)), groundPoint(ends[1].i, ends[1].j));
    check(!h.growth.job.marked.every(Boolean), 'only visiting the corners does not walk the line');
    h = walk(h);
    equal(finishGrowth(h), h, 'uncleared land waits');
    const patch = growthPatches(h)[0], machine = machineDefinition('excavator');
    const state = createMachineState(machine, {x: 0, z: 0, heading: 0}), tip = machineToolPosition(machine, state, 'bucket');
    check(homeDigTarget(h, {...state, x: patch.x - tip.x, z: patch.z - tip.z}, 'rubble', () => 0).patch, 'the bucket finds the patch');
    const approach = {north: 0, east: -Math.PI / 2, south: Math.PI, west: Math.PI / 2}[side];
    const scooped = digWithWalkingSolids(h, 'rubble', patch, approach);
    equal(scooped.home.growth.job.cleared.length, 1, 'the bucket clears the first marked patch from outside the ' + side + ' fence');
    h = clear(h);
    equal(h.growth.job.cleared.length, 20, 'twenty scoops clear a forty-metre side');
    equal(h.loot.reduce((n, row) => n + row.worth, 0), 4, 'salvaged scrap and parts enter the existing pile for less than six scrap');
    check(readableHome(h), 'cleared ground saves before moving the fence');
    const panel = h.pieces.find(p => p.kind === 'panel' && (['north', 'south'].includes(side) ? p.axis === 'x' && p.j === (side === 'north' ? 0 : 20) : p.axis === 'z' && p.i === (side === 'west' ? 0 : 20)));
    const open = lift(h, panel), stake = growthStakes(open)[0], at = pieceInLand(stake);
    check(homeSolids(open, {heightAt: () => 0}).some(s => s.id === `home/panel/${stake.axis}/${stake.i}/${stake.j}`), 'stakes protect the lifted side');
    const across = stake.axis === 'x' ? [{x: at.x, z: at.z - 3}, {x: at.x, z: at.z + 3}] : [{x: at.x - 3, z: at.z}, {x: at.x + 3, z: at.z}];
    const ram = ramHomePanels(open, ...across, 35, 'buggy');
    check(ram.fallen.some(p => p.growthStake !== undefined) && growthStakes(ram.home).length < growthStakes(open).length, 'the stakes are a weak fence');
    h = move(h);
    equal(h.bounds[side], 1, 'closing the moved fence owns the strip on ' + side);
    check(fenceClosed(h) && readableHome(h), 'the new perimeter closes and saves');
    equal(JSON.stringify(base), bytes, 'growth never mutates the old record');
    const b = homeBounds(h), cell = side === 'north' ? {i: 14, j: b.j0 + 1} : side === 'south' ? {i: 14, j: b.j1 - 3} :
      side === 'west' ? {i: b.i0 + 1, j: 14} : {i: b.i1 - 3, j: 14};
    check(buildBed(h, {...cell, turn: 0}).beds.length === 1, 'beds use the new strip');
    const marked = markBuild(h, {kind: 'coop', ...cell, turn: side === 'south' ? 2 : side === 'east' ? 3 : side === 'west' ? 1 : 0, stage: 0});
    check(marked.builds.length === 2 && readableHome(marked), 'buildings use and save on the new strip');
    const point = groundPoint(cell.i + .5, cell.j + .5);
    equal(outsideBy(point.x, point.z, h), 0, 'the new strip counts as inside');
    for (let seed = 1; seed <= 12; seed++) {
      const g = toGrid(...Object.values(startHomeRaid(h, seed, false).entry));
      check(g.a === b.i0 || g.a === b.i1 || g.b === b.j0 || g.b === b.j1, 'raids start from the saved edge');
    }
    const ditch = {i: b.i0 - 1, j: b.j1 - 2};
    equal(ditchRefusal(h, ditch), null, 'the digger follows the grown edge');
    check(readableHome(digDitch(h, ditch)), 'the new ditch saves');
    const hired = handGrowthToCrew(walk(startGrowth(h, side, 72)), 1000);
    check(hired.crew.job?.kind === 'growth' && readableHome(hired), 'hand work teaches the builders');
    const almost = ripenHome(hired, GROW_SECONDS - 1).home;
    equal(almost.growth.job.cleared.length, 0, 'the builders still need the last second');
    const worked = ripenHome({...almost, lastSeen: 4599}, 1).home;
    equal(worked.growth.job.cleared.length, worked.growth.job.marked.length - 1, 'one real hour clears the rubble');
    equal(worked.bounds, h.bounds, 'the builders leave fence moving to the player');
    check(readableHome(worked), 'finished crew work saves');
  }
  let larger = closed();
  for (const side of ['west', 'south', 'west', 'south']) larger = move(clear(walk(startGrowth(larger, side, 99))));
  equal(larger.bounds, {north: 0, east: 0, south: 2, west: 2}, 'two strips on two sides keep the grid origin');
  equal(JSON.parse(JSON.stringify(larger)), larger, 'the larger save round-trips');
  check(readableHome(larger), 'the larger ground loads');
  const base = closed(), old = {...base, version: 18}; delete old.bounds; delete old.growth;
  const world = newWorld({seed: 71, night: 2}); world.open.home = {...base, timber: 3};
  let outing = beginOpenLand({id: 'grow-controls', steps: [{kind: 'roam'}], open: {world}});
  const me = {...groundPoint(.2, 14), y: 0};
  const controls = {openRoam: true, homeGround: true, onFoot: true, fighter: {position: me, yaw: -Math.PI / 2},
    carPosition: null, people: [], homeKeys: {}, homeClock: 1000};
  outing = stepOpenLand(outing, controls, DT, parts).open; outing.parts.home.kind = 'hut';
  outing = stepOpenLand(outing, {...controls, homeKeys: {piece: true}}, DT, parts).open;
  equal(outing.parts.home.kind, 'grow', 'G offers growing through the existing build choices');
  check(outing.parts.home.prompt.includes('Grow the ground this way'), 'the selected grow offer stays visible beside a panel that could be braced');
  outing = stepOpenLand(outing, controls, DT, parts).open;
  const started = stepOpenLand(outing, {...controls, homeKeys: {build: true}}, DT, parts);
  check(started.open.world.open.home.growth.job?.side === 'west', 'B starts the offered side through the real part');
  check(cues(started.events).includes('home.grow.stake'), 'marking names its registered cue');
  const paused = JSON.parse(JSON.stringify(started.open.world.open.home));
  check(readableHome(paused), 'a strip started through the controls saves');
  const bytes = JSON.stringify(old), upgraded = upgradeHome(old);
  check(readableHome(old) && readableHome(upgraded), 'the previous version still loads');
  equal(homeBounds(upgraded), {i0: 0, j0: 0, i1: 20, j1: 20}, 'old ground stays forty metres square');
  for (const [key, value] of Object.entries(old)) if (key !== 'version') equal(upgraded[key], value, 'no old field is lost: ' + key);
  equal(JSON.stringify(old), bytes, 'old bytes stay untouched');
  for (const bounds of [{...base.bounds, north: -1}, {...base.bounds, west: .5}, {...base.bounds, east: Number.MAX_SAFE_INTEGER}, {north: 0}])
    check(!readableHome({...base, bounds}), 'damaged bounds refuse cleanly');
  check(growRefusal({...base, vane: {...base.vane, land: {side: 'west', raid: 0}}}, 'west').includes('Mrs Vane'), 'Vane\'s side explains its refusal');
  check(growRefusal({...base, deeds: {west: {holder: 'vane'}}}, 'west').includes('Mrs Vane'), 'a future deed closes its side');
  check(growRefusal({...base, deeds: {west: {walked: false}}}, 'west').includes('three deed stones'), 'an unwalked deed waits');
  const neighbour = [{...groundPoint(-1.5, 10), radius: 3}];
  check(growRefusal(base, 'west', neighbour).includes('site'), 'an open-land site keeps its clearing');
  equal(startGrowth(base, 'west', 71, neighbour), base, 'a refused site crossing spends nothing');
  const road = closed({...base, bounds: {...base.bounds, east: 4}, growth: {done: 4, job: null}});
  check(growRefusal(road, 'east').includes('road'), 'a road closes its side in words');
  const town = closed({...base, bounds: {...base.bounds, north: 8}, growth: {done: 8, job: null}});
  check(growRefusal(town, 'north').includes('place'), 'Tin Town keeps its ground in words');
  const view = createHomeGroundView({}), snapshot = JSON.stringify(larger);
  view.update({open: {world: {open: {home: larger}}, parts: {home: {on: true, flock: [], crewPeople: [], opened: {}}, people: {cast: []}}}}, null, 0, () => 0);
  check(view.group.getObjectByName('home-panels').count > HOME_PANELS, 'drawing has no eighty-panel limit');
  equal(JSON.stringify(larger), snapshot, 'the renderer changes no saved state'); view.dispose();
}


// HOME-GROUND-12: four physical deeds, two-sitting bids, earlier choices and verified older saves.
{
  const seed = 71, world = newWorld({seed, night: 4});
  const base = {...newHome('The Deeds', 1000), scrap: 500, raids: {...newHome().raids, sittings: 4},
    filter: {...newFilter(), invited: 1, reason: 'bottle', plan: true, bags: 4, source: 'shore', sandReady: 1000,
      pipe: 6, pipeDone: 1000, salt: true, crank: true, skin: 1000, scraped: 1000, clean: 3, letter: 4}};
  const sitting = h => openDeedSitting(openHomeSitting(h, seed), seed);
  const enabled = h => sitting(h);
  const foot = p => ({homeGround: true, onFoot: true, fighter: {position: p}, people: []});
  const walk = (h, side) => {
    h = stepDeeds(h, foot(deedSlot(h, side)), true).home;
    for (const p of h.deeds[side].stones) h = stepDeeds(h, foot(p), true).home;
    return h;
  };
  check(readableHome(base), 'the deed fixture is a readable home');
  equal(openDeedSitting(base, seed), base, 'deeds wait for the sitting after the second letter');
  equal(sitting({...base, filter: {...base.filter, letter: null}}).deeds, null, 'clean water alone does not open deeds');
  let h = enabled(base);
  equal(h.deeds.opened, 5, 'the Tollkeeper arrives next sitting');
  equal(h.deeds.north.holder, 'neighbour', 'Auntie Solder has already given her word by drawing the Filter House');
  check(h.deeds.north.word && !h.deeds.north.walked, 'her word still needs the bounds walked');
  equal(h.deeds.east.bid, {sitting: 5, price: DEED_PRICE}, 'one unsettled side receives the first bid');
  equal(h.deeds.west.bid, null, 'two bids cannot run together');
  equal(h.deeds, enabled(base).deeds, 'ground seed and inputs repeat every stone and bid');
  const earlier = enabled({...base, filter: {...base.filter, favour: true}});
  check(earlier.deeds.west.word, 'the earlier Deck Town favour gives its word');
  const growers = {...base, builds: [{kind: 'hut', i: 4, j: 4, turn: 0, stage: 4}],
    folk: [{id: 'growers', hut: {i: 4, j: 4}, arrived: true}]};
  check(enabled(growers).deeds.south.word, 'resident growers give the Glasshouse word');
  const before = JSON.stringify(h);
  const bought = buyHomeDeed(h, 'east');
  equal(bought.scrap, h.scrap - DEED_PRICE, 'open waste costs her price even after she bids');
  equal(buyHomeDeed(bought, 'east'), bought, 'a bought deed cannot charge twice');
  const neighbourBid = {...h, deeds: {...h.deeds, east: {...h.deeds.east, bid: null},
    south: {...h.deeds.south, bid: {sitting: h.raids.sittings, price: DEED_PRICE}}}};
  equal(buyHomeDeed(neighbourBid, 'south').scrap, h.scrap - DEED_PRICE - 1, 'a neighbour deed requires one scrap more than her bid');
  equal(buyHomeDeed({...neighbourBid, scrap: DEED_PRICE}, 'south').scrap, DEED_PRICE, 'her own price cannot outbid a neighbour deed');
  equal(JSON.stringify(h), before, 'buying never mutates its source record');
  const noBid = {...h, deeds: {...h.deeds, east: {...h.deeds.east, bid: null}}};
  equal(buyHomeDeed(noBid, 'east').scrap, h.scrap - DEED_PRICE, 'open waste can be bought before her bid');
  equal(findDeedStone(bought, 'east', 0), bought, 'the deed must be read before stones count');
  let walked = walk(bought, 'east');
  check(walked.deeds.east.walked && readableHome(walked), 'F at all three stones walks and saves the bounds');
  check(deedMarks(walked).includes('deeds/walked/east') && deedMarks(walked).includes('deeds/east/player'), 'ledger marks name the holder and walked bounds');
  let growable = {...walked, builds: [{kind: 'tank', i: 2, j: 2, turn: 0, stage: 4, litres: 200, filled: 1000}]};
  growable = build(growable, {kind: 'gate', axis: 'x', i: 8, j: 0});
  for (let i = 0; i < 20; i++) for (const j of [0, 20]) growable = build(growable, {kind: 'panel', axis: 'x', i, j});
  for (let j = 0; j < 20; j++) for (const i of [0, 20]) growable = build(growable, {kind: 'panel', axis: 'z', i, j});
  equal(growRefusal(growable, 'east'), null, 'walking the stones actually opens the existing growing-strip rule');
  check(startGrowth(growable, 'east', seed).growth.job?.side === 'east', 'a walked deed starts its real growing strip');
  const carRead = stepDeeds(bought, {homeGround: true, onFoot: false, carPosition: deedSlot(bought, 'east')}, true).home;
  const carStone = stepDeeds(carRead, {homeGround: true, onFoot: false, carPosition: carRead.deeds.east.stones[0]}, true);
  check(carStone.home.deeds.east.stones[0].found, 'bounds can be walked in a stopped vehicle');
  equal(stepDeeds(carRead, {homeGround: true, onFoot: false, speedKmh: 10, carPosition: carRead.deeds.east.stones[0]}, true).home, carRead, 'a moving car does not act on stones');
  const penultimate = sitting(h), lost = sitting(penultimate);
  equal(penultimate.deeds.east.holder, null, 'the full next sitting is available to answer');
  equal(lost.deeds.east.holder, 'vane', 'the bid expires at start plus two sittings');
  equal(lost.deeds.south.bid.sitting, 7, 'the next bid starts only after the first settles');
  check(growRefusal(lost, 'east').includes('Mrs Vane'), 'a lost side closes growth');
  check(growRefusal(bought, 'east').includes('three deed stones'), 'a bought but unwalked side still waits');
  for (const side of ['north', 'east', 'south', 'west']) {
    const gate = ['north', 'south'].includes(side) ? {kind: 'gate', axis: 'x', i: 8, j: side === 'north' ? 0 : 20} :
      {kind: 'gate', axis: 'z', i: side === 'west' ? 0 : 20, j: 8};
    const toll = {...lost, pieces: [gate], deeds: {...lost.deeds, [side]: {...lost.deeds[side], holder: 'vane', word: false}}};
    equal(deedToll(toll), 1, 'the toll follows the actual gate on ' + side);
    equal(homeOrderPay(toll, {pays: 8}, world), 7, 'each order loses one scrap on the gate side');
    equal(homeOrderPay(toll, {pays: 1}, world), 0, 'the toll cannot make an order pay negative');
  }
  for (const [side, opposite] of [['north', 'south'], ['west', 'east']]) {
    const gate = side === 'north' ? {kind: 'gate', axis: 'x', i: 8, j: -3} : {kind: 'gate', axis: 'z', i: -3, j: 8};
    const moving = {...h, pieces: [gate], growth: {done: 0, job: {side}},
      deeds: {...h.deeds, [opposite]: {...h.deeds[opposite], holder: 'vane', word: false}}};
    equal(deedToll(moving), 0, 'moving a ' + side + ' gate onto an unfinished strip never charges the opposite side toll');
    const vaneSide = {...moving, deeds: {...moving.deeds, [side]: {...moving.deeds[side], holder: 'vane', word: false}}};
    equal(deedToll(vaneSide), 1, 'the moved ' + side + ' gate still uses its own deed');
  }
  const order = {...lost, pieces: [{kind: 'gate', axis: 'z', i: 20, j: 8}], eggs: 2,
    orders: [{from: 'dot', wants: 'eggs', count: 2, pays: 8, word: false},
      {from: 'marigold', wants: 'scrap', count: 1, pays: 2, word: false},
      {from: 'mr-penny', wants: 'scrap', count: 1, pays: 2, word: false}]};
  equal(fillHomeOrder(order, 0, 1001, world).scrap, order.scrap + 7, 'filling the order actually banks its toll-reduced pay');
  let water = {...h, builds: [{kind: 'tank', i: 2, j: 2, turn: 0, stage: 4, litres: 200, filled: 1000}]};
  const tankAt = buildInLand(water.builds[0]);
  for (let n = 0; n < 10; n++) water = stepDeeds(water, foot(tankAt), true).home;
  equal(water.filter.cans, 10, 'ten physical fills save ten cans');
  equal(water.builds[0].litres, 0, 'the cans spend exactly two hundred litres');
  const imre = {id: 'captain-imre', position: LAND.at('ships-in-sand', 180, -222)};
  water = stepDeeds(water, {...foot(imre.position), people: [imre]}, true).home;
  check(water.deeds.west.word && water.filter.cans === 0 && water.filter.favour, 'delivering the cans earns and saves Imre\'s word');
  const marigold = {id: 'marigold', position: LAND.at('tin-town', -200, 1900)};
  for (const [store, id] of [['vegetables', 'beans'], ['foods', 'superSpinach']]) {
    const food = {...h, [store]: {...h[store], [id]: 6}};
    const given = stepDeeds(food, {...foot(marigold.position), people: [marigold]}, true).home;
    check(given.deeds.south.word && given[store][id] === 0, 'one crate of ' + id + ' earns Marigold\'s word');
    equal(stepDeeds(given, {...foot(marigold.position), people: [marigold]}, true).home, given, 'the gift is charged only once');
  }
  const urgent = sitting(lost); // South's bid is still live.
  const rescued = earnDeedWords(urgent, ['deeds/word/glasshouse']);
  check(sitting(rescued).deeds.south.word, 'a word earned during the bid prevents its sale');
  let bad = enabled({...base, vane: {...newVane(), note: {tank: 0, posted: 2},
    kiosk: {x: 5920, z: 92, yaw: 0, side: 'north'}, torn: 3, land: {side: 'north', raid: 0}}});
  bad = walk(bad, 'north');
  check(!bad.deeds.north.walked && bad.deeds.north.bad, 'the new painted stone does not validate her deed');
  const oldAt = oldDeedStone(bad, 'north'), newAt = bad.deeds.north.stones[2];
  equal(Math.hypot(oldAt.x - newAt.x, oldAt.z - newAt.z), 6, 'the original stone lies six metres further out');
  const voided = stepDeeds(bad, {...foot(oldAt), crispMet: true}, true);
  check(voided.lines.some(line => line.includes('I only measure')), 'Mr Crisp apologises if he was met');
  bad = voided.home;
  check(bad.deeds.north.voided && bad.deeds.north.word && bad.deeds.north.walked && bad.vane.land === null, 'the original stone voids her deed and returns the neighbour\'s side');
  check(deedMarks(bad).includes('vane/deed-voided') && readableHome(bad), 'the voided deed saves and reaches the ledger');
  equal(openVaneSitting(sitting(bad)).vane.land, null, 'the earlier kiosk rule never restores a voided land claim');
  equal(voidHomeDeed(bad, 'north'), bad, 'the same stone cannot void twice');
  const finished = sitting(sitting(sitting(sitting(sitting(sitting(h))))));
  check(finished.deeds.letter !== null && deedNews(finished).some(line => line.includes('You do make it difficult')), 'settling all sides brings the third letter');
  equal(sitting(finished).deeds.letter, finished.deeds.letter, 'the third letter is posted only once');
  for (const record of [h, bought, walked, lost, water, bad, finished]) {
    check(readableHome(record), 'each branch is a readable save');
    equal(savedOpenRecord({story: {version: 1, open: {...world.open, home: record}}}).home, record, 'every branch reloads unchanged');
    for (const side of ['north', 'east', 'south', 'west']) for (const p of record.deeds[side].stones)
      check(outsideBy(p.x, p.z, record) <= 60, 'all stones lie within sixty metres of the fence');
  }
  const old = {...base, version: 19}; delete old.deeds;
  const bytes = JSON.stringify(old), upgrade = upgradeHome(old);
  check(readableHome(old) && readableHome(upgrade), 'version 19 and 20 both remain readable');
  for (const [key, value] of Object.entries(old)) if (key !== 'version') equal(upgrade[key], value, 'deeds preserve old ' + key);
  equal(JSON.stringify(old), bytes, 'migration leaves the old bytes intact');
  equal(upgrade.deeds, null, 'old ground gains no deeds before the chapter opens');
  const profile = {...activePlayer(loadPlayers(memory(fixture))).profile, story: {version: 1, open: {...world.open, home: old}}};
  const store = memory({[PLAYERS_KEY]: JSON.stringify({version: 2, activePlayerId: 'home', players: [{id: 'home', name: 'Home', profile}]})});
  const captured = captureCareer(store), backups = new Map();
  check(needsCareerMigration(store), 'version 19 requires the existing verified backup');
  await assert.rejects(backupBeforeMigration(store, {save: async () => {}, load: async () => null}));
  equal(captureCareer(store), captured, 'failed backup preserves every original byte');
  const backup = await backupBeforeMigration(store, {save: async value => backups.set(value.id, value), load: async id => backups.get(id)});
  equal(backups.get(backup.id).entries, captured, 'verified backup retains every version 19 byte');
  const off = openLand({...world, open: {...world.open, home: old}});
  equal(homeOf(stepOpenLand(off, viewOf(null, {}, {homeGround: false}), 0, parts).open), old, 'switch off leaves old saves untouched');
  for (const mutate of [d => d.east.stones.pop(), d => d.east.stones[0].found = 'yes', d => d.east.bid.price = -1,
    d => d.east.walked = true, d => d.east.holder = 'someone', d => d.opened = 0]) {
    const damaged = structuredClone(h); mutate(damaged.deeds); check(!readableHome(damaged), 'damaged deeds refuse cleanly');
  }
  let outing = openLand({...world, open: {...world.open, home: base}});
  const at = deedSlot(h, 'north');
  outing = stepOpenLand(outing, viewOf(at), 0, [peoplePart, homePart]).open;
  outing = stepOpenLand(outing, viewOf(at), 0, [peoplePart, homePart]).open;
  check(outing.parts.people.cast.some(p => p.id === 'the-tollkeeper'), 'the Tollkeeper joins the existing people routines');
  const read = stepOpenLand(outing, viewOf(at, {}, {interact: true}), .01, [peoplePart, homePart]);
  const talk = read.requests.filter(r => r.type === 'talk');
  equal(talk.length, 1, 'F reads the cabinet without an ordinary greeting taking the press');
  validateTalkScene(talk[0].scene);
  check(talk[0].scene.lines.some(line => line.words.includes('leaning post')), 'the complete hints can be read through the existing talk pages');
  check(read.open.world.ledger.marks.includes('deeds/north/neighbour'), 'real part persists holder marks');
  const draw = createHomeGroundView({}), snapshot = JSON.stringify(bad);
  draw.update({open: {world: {open: {home: bad}}, parts: {home: {on: true, flock: [], crewPeople: [], opened: {}}, people: {cast: []}}}}, null, 0, () => 0);
  check(draw.group.getObjectByName('tollkeeper-filing-cabinet').visible, 'the cabinet and its hand truck are drawn');
  equal(JSON.stringify(bad), snapshot, 'drawing never finds or moves a stone'); draw.dispose();
}

// HOME-GROUND-13: each physical choice keeps earlier progress and reaches its consequence.
{
  const {openMuleSitting, stepHomeMule, startMulePoints, muleNight, muleMarks, muleExtraGuards, muleNews} = await import('../src/world/open/home-mule-rule.js');
  const {MULE_HALT, MULE_PLACES: P, MULE_SWITCHES, MULE_WORDS} = await import('../src/world/open/content/home-mule.js');
  const {deedOutbidPrice} = await import('../src/world/open/home-deeds-rule.js');
  const {mulePeopleRows, muleGreeting} = await import('../src/world/open/home-mule-rule.js');
  const {availableCrew} = await import('../src/crew.js');
  const {settleOpenWorld} = await import('../src/world/open/open-save.js');
  const hut = {kind: 'hut', i: 6, j: 8, turn: 0, stage: 4}, spare = {...hut, i: 10};
  let base = {...newHome('Tuesday', 1000), builds: [hut, spare], scrap: 500,
    folk: [{id: 'slack', hut: {i: 6, j: 8}, arrived: true}], raids: {...newHome().raids, sittings: 4}};
  base.filter = {...base.filter, invited: 1, reason: 'bottle', plan: true, source: 'shore', bags: 4, sandReady: 100,
    pipe: 6, pipeDone: 100, salt: true, crank: true, skin: 100, clean: 4};
  check(readableHome(base), 'Mule fixture is a readable home');
  equal(openMuleSitting({...base, filter: {...base.filter, clean: null}}, 3).mule.opened, null, 'brown water does not open the Mule');
  base = openMuleSitting(base, 3);
  equal(base.mule.opened, 4, 'clean water opens the Mule beside The Deeds');
  const foot = (p, more = {}) => ({homeGround: true, ironLine: true, onFoot: true, fighter: {position: p},
    carPosition: MULE_HALT.position, speedKmh: 0, partOfDay: 'day', ...more});
  const car = (p, more = {}) => foot(p, {onFoot: false, carPosition: p, homeVehicle: 'flatbed', ...more});
  const seed = 7, night = [3,4,5,6,7].find(n => muleNight(seed, n));
  const step = (h, state, view, dt = 0, more = {}) => stepHomeMule(h, state, view, dt, {seed, night, moment: 1000, ...more});
  let r = step(base, {}, foot(MULE_HALT.position), 0, {tap: true});
  check(r.home.mule.met && r.lines.some(l => l.words.includes('worst thing')), 'Pim uses his whole opening line');
  r = step(r.home, r.state, foot(MULE_HALT.position), 0, {tap: true});
  check(r.answers.some(a => a.id === 'wait-dark') && r.answers.some(a => a.id === 'send-watcher'), 'F offers waiting and sending a resident as separate answers');
  r = step(r.home, r.state, foot(MULE_HALT.position, {jobEvents: [{type: 'talkChoice', scene: 'home-ground/mule/0', id: 'send-watcher'}]}));
  equal(r.home.mule.watcher, 'slack', 'choosing the named answer sends an existing resident to keep the log');
  r = step(r.home, r.state, foot(MULE_HALT.position, {partOfDay: 'dark'}), 21, {tap: true});
  equal(r.home.mule.selfNight, night, 'staying after dark and F logs one night');
  equal(step(r.home, {}, foot(MULE_HALT.position, {partOfDay: 'dark'}), 21, {tap: true}).home.mule.nights,
    r.home.mule.nights, 'reloading cannot count the same night twice');
  const sitting = (h, n) => openMuleSitting({...h, raids: {...h.raids, sittings: h.raids.sittings + 1}}, n);
  let h = sitting(sitting(r.home, night + 1), night + 2);
  equal(h.mule.nights.length, 3, 'two resident sittings finish the log');
  let onlyHelper = {...h, mule: {...h.mule, nights: [], selfNight: null}};
  for (let n = 1; n <= 4; n++) onlyHelper = sitting(onlyHelper, night + 10 + n);
  equal(onlyHelper.mule.nights.length, 2, 'a helper cannot replace the player night');
  const growers = {...h, folk: [{id: 'growers', hut: {i: 6, j: 8}, arrived: true}], mule: {...h.mule, nights: [], selfNight: null, watcher: 'growers'}};
  const growerRows = mulePeopleRows(growers, foot(MULE_HALT.position), homeFolkRows({open: {home: growers}}, {homeGround: true, partOfDay: 'day'}, []));
  check(growerRows.find(p => p.id === 'grower-1').routine.day.task === 'sit', 'the growers send an actual person to Pim');
  check(!homeFolkOffer(newWorld({seed, night}), 'mr-pell'), 'Pell is recruited by driving, never a generic invitation');
  check(muleMarks(h).includes('iron/logged'), 'the log reaches the ledger');
  const left = sitting(sitting(sitting(h, night + 3), night + 4), night + 5);
  check(left.mule.choice === null && !left.mule.stopped && muleNews(left).includes(MULE_WORDS.left), 'leaving keeps the train and both choices open');
  h = step(h, {}, car(P.rods.position), 0, {loadTap: true}).home;
  equal(h.mule.load, 'bed', 'the flatbed loads rods');
  check(homeLoadKg(h) >= 300, 'the existing haul counts 300 kilograms of rods');
  h = step(h, {}, car(MULE_HALT.position), 0, {loadTap: true}).home;
  h = startMulePoints(h, 1000);
  check(readableHome(h) && h.crew.job.kind === 'mule-points', 'points reserve the shared builder slot');
  const half = ripenHome(h, 1800).home;
  check(!half.mule.points && half.crew.done === 1800, 'half an hour is half the real work');
  h = ripenHome(half, 1800).home;
  check(h.mule.points && h.mule.load === 'used' && h.crew.job === null, 'one hour mends the points and frees the builders');
  r = step(h, {}, foot(MULE_HALT.position, {partOfDay: 'dark'}), 0, {tap: true});
  for (const at of MULE_SWITCHES) r = step(r.home, r.state, foot(at.position, {partOfDay: 'dark'}), .1);
  r = step(r.home, r.state, car(MULE_HALT.position, {partOfDay: 'dark'}), .1);
  const sided = r.home;
  check(sided.mule.choice === 'points' && sided.mule.stopped && muleExtraGuards(sided) === 0, 'the siding stops the Mule without extra guards');
  const odessa = {id: 'odessa', position: LAND.at('tin-town', 30, 10)};
  let told = step(left, {}, foot(odessa.position, {people: [odessa]}), 0, {tap: true}).home;
  check(!told.mule.stopped && muleMarks(told).includes('iron/told-tin-town'), 'telling Odessa starts the barricade');
  told = step(told, {}, car(MULE_HALT.position, {partOfDay: 'dark'}), 21).home;
  check(told.mule.stopped && muleExtraGuards(told) === 1, 'the barricade breaks and the line is watched');
  const rescue = (home, known) => {
    let out = step(home, {}, car(MULE_HALT.position)), lines = [...out.lines];
    for (const p of out.state.job.steps[0].people) {
      out = step(out.home, out.state, car(p.position, {muleJaxKnown: known}), 1.6); lines.push(...out.lines);
    }
    out = step(out.home, {}, car(MULE_HALT.position)); lines.push(...out.lines);
    return {...out, lines};
  };
  const fresh = rescue(sided, false), known = rescue(told, true);
  check(fresh.home.mule.freed && known.home.mule.freed, 'both ways free the wagon, including a reload during rescue');
  check(fresh.lines.some(l => l.words.startsWith("My name's Jax")) && known.lines.some(l => l.words.startsWith('Driver?')), 'both Jax versions are spoken');
  let desk = step(fresh.home, {}, car(buildingDoor(spare)), 0, {tap: true}).home;
  check(desk.mule.pell === 'home' && hasHomeFolk(desk, 'mr-pell'), 'a spare hut makes Pell a resident');
  check(!sitting(desk, night + 6).mule.books, 'one sitting is not enough for the books');
  desk = sitting(sitting(desk, night + 6), night + 7);
  check(desk.mule.books && muleMarks(desk).includes('iron/pell-desk'), 'two sittings finish the books');
  let deeds = openDeedSitting({...desk, filter: {...desk.filter, letter: 5}, raids: {...desk.raids, sittings: 9}}, seed);
  deeds = {...deeds, deeds: {...deeds.deeds, west: {...deeds.deeds.west, holder: null, word: false, bid: {price: 120, sitting: 9}}}};
  equal(deedOutbidPrice(deeds, 'west'), 101, 'Pell changes an outbid from 121 to 101');
  equal(deedOutbidPrice({...deeds, deeds: {...deeds.deeds, east: {...deeds.deeds.east, bid: {price: 120, sitting: 9}}}}, 'east'), 101, 'Pell discounts the active east bid too');
  equal(deedOutbidPrice({...deeds, deeds: {...deeds.deeds, east: {...deeds.deeds.east, bid: null}}}, 'east'), 120, 'the unbid open-waste price stays 120');
  equal(buyHomeDeed(deeds, 'west').scrap, deeds.scrap - 101, 'the paid price agrees');
  check(deedNews(deeds).some(l => l.includes('next bid')), 'Pell reveals the next bid');
  const greeting = homeFolkTalk('home-folk/mr-pell', muleGreeting(deeds, 'mr-pell'));
  check(greeting.scene.lines[0].words.includes('hundred and one') && greeting.scene.lines[0].words.includes('next side'), 'Pell speaks his findings in his own greeting');
  validateTalkScene(greeting.scene);
  const auntie = {id: 'auntie-solder', position: LAND.at('tin-town', 26, 8)};
  const tin = step(known.home, {}, car(auntie.position, {people: [auntie]}), 0, {tap: true});
  check(tin.home.mule.pell === 'tin-town' && tin.requests.some(q => q.type === 'marker' && q.place === P.dam.position), 'Pell in Tin Town marks the dam');
  for (const record of [base, left, half, sided, told, fresh.home, desk, tin.home]) {
    check(readableHome(record), 'each Mule branch saves');
    equal(savedOpenRecord({story: {version: 1, open: {...newWorld({seed, night}).open, home: record}}}).home, record, 'each Mule branch reloads unchanged');
  }
  const old = {...base, version: 20}; delete old.mule;
  const bytes = JSON.stringify(old), upgraded = upgradeHome(old);
  check(readableHome(old) && readableHome(upgraded), 'version 20 and version 21 both load');
  for (const [key, value] of Object.entries(old)) if (key !== 'version') equal(upgraded[key], value, 'migration preserves ' + key);
  equal(JSON.stringify(old), bytes, 'old bytes stay untouched');
  const owner = activePlayer(loadPlayers(memory(fixture))).profile;
  const profile = {...owner, story: {version: 1, open: {...newWorld({seed, night}).open, home: old}}};
  const storage = memory({[PLAYERS_KEY]: JSON.stringify({version: 2, activePlayerId: 'home', players: [{id: 'home', name: 'Home', profile}]})});
  const before = captureCareer(storage), backups = new Map();
  check(needsCareerMigration(storage), 'version 20 needs the existing verified backup');
  await assert.rejects(backupBeforeMigration(storage, {save: async () => {}, load: async () => null}));
  equal(captureCareer(storage), before, 'failed backup preserves every byte');
  const backup = await backupBeforeMigration(storage, {save: async v => backups.set(v.id, v), load: async id => backups.get(id)});
  equal(backups.get(backup.id).entries, before, 'verified backup retains every previous byte');
  const world = {...newWorld({seed, night}), open: {...newWorld({seed, night}).open, home: fresh.home}};
  const settled = settleOpenWorld(owner, world);
  check(settled.ok && availableCrew(settled.profile).some(c => c.id === 'jax'), 'the rescue really admits Jax to the crew');
  equal(settleOpenWorld(settled.profile, world).profile.wasteland.crew, settled.profile.wasteland.crew, 'repeated settlement cannot duplicate Jax');
  for (const mutate of [m => m.nights.push(m.nights[0]), m => m.rescued = 3, m => m.pell = 'elsewhere', m => m.books = 'yes']) {
    const bad = structuredClone(desk); mutate(bad.mule); check(!readableHome(bad), 'damaged Mule saves refuse without dropping progress');
  }
  equal(step(base, {}, foot(MULE_HALT.position, {ironLine: false}), 50, {tap: true}).home, base, 'Iron Line off cannot advance the Mule');
  const realWorld = {...newWorld({seed, night}), open: {...newWorld({seed, night}).open, home: base}};
  const played = homePart.step(homePart.begin(), {world: realWorld, seed, seconds: 0, view: {...foot(MULE_HALT.position), openRoam: true, homeClock: 1000, interact: true}}, 0);
  check(played.choices.at(-1).effects[0].record.mule.met, 'the real home part persists the meeting');
  const reportHome = {...left, mule: {...left.mule, lastReport: left.raids.sittings - 3}};
  const report = homePart.step(homePart.begin(), {world: {...realWorld, open: {...realWorld.open, home: reportHome}}, seed, seconds: 0, view: {...foot(MULE_HALT.position), openRoam: true, homeClock: 1000}}, 0);
  check(report.requests.some(q => q.text?.includes('Pim says') && q.text.includes(MULE_WORDS.left)), 'Pim actually speaks his later report');
  const draw = createHomeGroundView({}), beforeDraw = JSON.stringify(desk);
  draw.update({open: {world: {open: {home: desk}}, parts: {home: {on: true, flock: [], crewPeople: [], opened: {}, muleWork: {dog: {...MULE_HALT.position, yaw: 0}}}, people: {cast: []}}}}, null, 0, () => 0);
  check(draw.group.getObjectByName('home-iron-mule').visible, 'the Mule look reads the enabled state');
  equal(JSON.stringify(desk), beforeDraw, 'drawing never changes a Mule choice or record'); draw.dispose();
}
// HOME-GROUND-13B: physical work, each branch, old bytes, and counted Milk Run pay.
{
  const {newMuleTwo, MILK_SECONDS, MILK_PAY, MILK_AUTO_PAY} = await import('../src/world/open/content/home-mule-two.js');
  const {MULE_TWO_PLACES: P, muleBoardJob, muleDefendJob, MULE_ON_TIME, muleMilkJob, muleTwoVisitLines} = await import('../src/world/open/content/home-mule-jobs.js');
  const {MULE_HALT} = await import('../src/world/open/content/home-mule.js');
  const {stepMuleTwo, muleTwoTarget, muleTwoNews, muleTwoMarks, muleHaltBattle} = await import('../src/world/open/home-mule-two-rule.js');
  const {startMuleWork, openMuleTwoSitting, setMilkRunning, advanceMilkRun} = await import('../src/world/open/home-mule-two-work.js');
  const {createJob} = await import('../src/world/jobs/job-engine.js');
  const {homeMuleJob, prepareHomeMuleControls, applyHomeMuleRequest} = await import('../src/arena/modes/home-mule.js');
  const base = newHome('Tuesday', 1000);
  base.raids.sittings = 4; base.timber = 10;
  base.mule = {...base.mule, opened: 4, met: true, nights: [1, 2, 3], selfNight: 1,
    choice: 'tin-town', stopped: true, rescued: 2, freed: true};
  const foot = p => ({homeGround: true, ironLine: true, onFoot: true, fighter: {position: p, health: 100},
    carPosition: p, speedKmh: 0, difficulty: 'easy', car: {armour: 100}});
  const car = (p, vehicle = 'flatbed') => ({...foot(p), onFoot: false, homeVehicle: vehicle, homeCarId: vehicle});
  const step = (h, s, v, dt = 0, input = {}) => stepMuleTwo(h, s, v, dt, {moment: 1000, seed: 7, ...input});
  check(readableHome(base), 'part two fixture keeps the entire part-one record');
  check(!readableHome({...base, crew: {job: {kind: 17, i: 0, j: 0}, began: 1000, done: 0}}), 'damaged crew job kind refuses without throwing');
  equal(muleTwoTarget({...base, mule: {...base.mule, freed: false}}, foot(P.bridge.position)), null, 'part two waits for the freed wagon and riding Jax');
  let r = step(base, {}, foot(P.bridge.position), 0, {tap: true});
  check(r.home.crew.job.kind === 'mule-lookout' && r.home.timber === 0, 'lookout reserves ten timber bundles and the shared two builders');
  equal(step(r.home, {}, foot(P.bridge.position), 0, {tap: true}).home.timber, 0, 'repeated work assignment spends no more timber');
  let h = advanceCrew(r.home, 1800).home;
  check(h.mule.lookout === 1800 && readableHome(h), 'lookout clock saves halfway through its real hour');
  h = advanceCrew(h, 1800).home;
  check(h.mule.lookout === 3600 && h.crew.job === null, 'lookout finishes after one real hour');
  h = {...h, mule: {...h.mule, jobs: [3]}};
  r = step(h, {}, car(P.plate.position), 0, {loadTap: true});
  check(r.home.mule.charge.load === 'bed' && homeLoadKg(r.home) === 20, 'Nell steel is real flatbed cargo');
  r = step(r.home, {}, car(P.forge.position), 0, {loadTap: true});
  check(!openMuleTwoSitting(r.home).mule.charge.ready, 'the charge cannot finish in its ordering sitting');
  h = openMuleTwoSitting({...r.home, raids: {...r.home.raids, sittings: 5}});
  check(h.mule.charge.ready && readableHome(h), 'Nell finishes on the next sitting');
  check(muleBoardJob(1).steps[0].easyRoofGuards === muleBoardJob(0).steps[0].easyRoofGuards + 1, 'watched line adds one roof guard');
  check(muleDefendJob(1).steps[0].easyWaves.every((w, i) => w.count === muleDefendJob(0).steps[0].easyWaves[i].count + 1), 'watched line adds one guard to each Yellow Line wave');
  h = {...h, mule: {...h.mule, jobs: [3, 4], charge: {...h.mule.charge, load: 'used'}}};
  equal(startMuleWork(h, 'boiler', 1000), h, 'boiler stops when its plate and cab are missing');
  equal(muleTwoTarget(h, car(P.bridge.position)), null, 'flatbed cannot tow the seventy-tonne cab');
  h = step(h, {}, car(P.bridge.position, 'longhaul'), 0, {tap: true}).home;
  h = step(h, {}, car(MULE_HALT.position, 'longhaul'), 0, {tap: true}).home;
  check(h.mule.boiler.towed && h.mule.boiler.load === 'stack', 'Longhaul tows the cab downhill and leaves it at the Halt');
  h = step(h, {}, car(P.plate.position, 'longhaul'), 0, {tap: true}).home;
  h = step(h, {}, car(MULE_HALT.position, 'longhaul'), 0, {tap: true}).home;
  check(h.mule.boiler.load === 'site', 'Longhaul delivers two tonnes of boiler plate');
  h = startMuleWork(h, 'boiler', 1000);
  h = advanceCrew(h, 172800).home;
  check(h.mule.boiler.work === 120960 && readableHome(h), 'even two days away stop at seventy percent until the Halt is held');
  equal(muleTwoTarget(h, foot(P.imre.position)), null, 'Imre sends no men without his Deeds word');
  const promised = {...h, deeds: {west: {word: true}}};
  check(step(promised, {}, foot(P.imre.position), 0, {tap: true}).home.mule.men, 'visiting Imre with his word brings his men');
  check(muleHaltBattle(promised, 7, 0, 2, 'easy').riders.length === 2, 'Yellow Line uses actual raid combat bodies');
  const opening = step(h, {}, foot(MULE_HALT.position), 0, {tap: true});
  check(opening.lines.some(l => l.speaker === 'pim' && l.words.includes('yellow line')), 'Pim gives the platform rule before the first lot');
  const paused = step(opening.home, opening.state, {...foot(MULE_HALT.position), homeTalking: true}, 60);
  check(paused.state.battle.seconds === 0 && paused.state.battle.boilerHealth === 120, 'the opening speech does not give the attackers free time');
  let defence = createJob(muleDefendJob(1));
  r = step(h, {job: defence, kind: 'defend', destination: 5}, foot(MULE_HALT.position), .1);
  const first = r.state.battle.riders.map(a => ({id: a.id, health: 0}));
  r = step(r.home, r.state, {...foot(MULE_HALT.position), actors: first}, .1);
  check(r.state.job.stepState.wave === 1 && r.state.battle === null, 'clearing the first lot starts the second, not the ending');
  for (let wave = 1; wave < 3; wave++) {
    r = step(r.home, r.state, foot(MULE_HALT.position), .1);
    r = step(r.home, r.state, {...foot(MULE_HALT.position), actors: r.state.battle.riders.map(a => ({id: a.id, health: 0}))}, .1);
  }
  check(r.home.mule.jobs.includes(5) && muleTwoMarks(r.home).includes('iron/yellow-line'), 'all three lots mark the held Halt');
  check(r.lines.some(l => l.speaker === 'odessa' && l.words.includes('third of this boiler')) && r.lines.every(l => l.words), 'Odessa reports the remaining boiler work without an empty fourth-wave line');
  h = advanceCrew(r.home, 51840).home;
  check(h.mule.boiler.work === 172800 && h.crew.job === null, 'boiler finishes its remaining third without hurrying');
  h = step(h, {}, car(P.boneyard.position), 0, {loadTap: true}).home;
  check(h.mule.wagons.load === 'bed' && homeLoadKg(h) === 6000, 'Boneyard tanks use the flatbed cargo limit');
  h = step(h, {}, car(MULE_HALT.position), 0, {loadTap: true}).home;
  h = startMuleWork(h, 'wagons', 1000); h = advanceCrew(h, 172800).home;
  check(h.mule.wagons.work === 172800 && readableHome(h), 'the two wagons take two real days and preserve the save');
  r = step(h, {}, foot(MULE_HALT.position), 0, {tap: true});
  check(r.state.kind === 'drive' && r.requests.some(q => q.key === 'mule-watch/drive'), 'On Time starts with the watched-line guard');
  let drive = createJob(MULE_ON_TIME); drive.stepIndex = 1;
  const {ironLineLength, nearestIronLineDistance} = await import('../src/world/iron-line.js');
  drive.stepState = {metres: nearestIronLineDistance(drive.steps[1].path, drive.steps[1].gate.place).metres - .1, speed: 26};
  r = step(h, {job: drive, kind: 'drive', destination: 6}, {...foot(MULE_HALT.position), onFoot: false, controls: {throttle: 1}}, .1);
  check(r.home.mule.gate && muleTwoMarks(r.home).includes('iron/rail-gate-broken'), 'gate impact writes the mark the merged scene reads');
  drive = createJob(MULE_ON_TIME); drive.stepIndex = 2;
  drive.stepState = {metres: ironLineLength(drive.steps[2].path), speed: 0};
  r = step(r.home, {job: drive, kind: 'drive', destination: 6}, foot(MULE_HALT.position));
  h = r.home;
  check(h.mule.owned === 5 && muleTwoMarks(h).includes('iron/mule-owned'), 'returning home owns the Mule');
  check(r.lines.some(l => l.words.startsWith('It is two fifteen')) && r.lines.every(l => !/\byears?\b|\u2014/i.test(l.words)), 'Pim gives two fifteen without a racing timer or game years');
  const visit = openMuleTwoSitting({...h, raids: {...h.raids, sittings: h.raids.sittings + 1}});
  const visitLines = muleTwoVisitLines(h, visit);
  check(['odessa', 'bo', 'mrs-vane'].every(speaker => visitLines.some(l => l.speaker === speaker)) && visitLines.every(l => l.words && !/\byears?\b|\u2014/i.test(l.words)), 'the first later sitting brings the freight, driving and invoice voices');
  equal(muleTwoVisitLines(visit, visit), [], 'the same supply stage does not repeat the return-visit conversation');
  equal(setMilkRunning(h), h, 'no automatic run before two hand runs');
  for (let manual = 0; manual < 2; manual++) {
    const milk = createJob(muleMilkJob('tin-town')); milk.stepState = {metres: ironLineLength(milk.steps[0].path), speed: 0};
    h = step(h, {job: milk, kind: 'milk', destination: 'tin-town'}, foot(MULE_HALT.position)).home;
  }
  check(h.mule.milk.manual === 2 && h.mule.milk.scrap === 2 * MILK_PAY, 'two hand runs pay once each');
  const beforeScrap = h.scrap;
  h = setMilkRunning(h); h = advanceMilkRun(h, 1500);
  equal(ripenHome(h, 1000).home.mule.milk, h.mule.milk, 'time away never counts as Milk Run play time');
  const hand = step(h, {}, foot(MULE_HALT.position), 0, {tap: true});
  check(hand.state.kind === 'milk' && !hand.home.mule.milk.running, 'taking the cab by hand pauses the automatic driver without losing counted time');
  const bytes = JSON.stringify(h), reloaded = JSON.parse(bytes);
  h = advanceMilkRun(reloaded, 900 + MILK_SECONDS * 2 + 17);
  check(h.mule.milk.runs === 5 && h.scrap - beforeScrap === 3 * MILK_AUTO_PAY && h.mule.milk.seconds === 17, 'set-running sum counts complete forty-minute runs and keeps remainder across sittings');
  equal(JSON.stringify(reloaded), bytes, 'counted time never mutates the loaded record');
  equal(advanceMilkRun(h, -60), h, 'backward play time cannot pay');
  h = setMilkRunning(h); equal(advanceMilkRun(h, 9000), h, 'paused Milk Run keeps its sum');
  h = openMuleTwoSitting({...h, raids: {...h.raids, sittings: h.raids.sittings + 3}});
  check(h.mule.kiosks === 3 && h.mule.letter && muleTwoNews(h).some(s => s.includes('Well. V.')), 'later sittings close the remaining kiosks and bring the fourth letter');
  check(readableHome(h), 'completed Mule and Milk Run reload as a valid home');
  const v21 = structuredClone(base); v21.version = 21;
  for (const key of Object.keys(newMuleTwo())) delete v21.mule[key];
  const oldBytes = JSON.stringify(v21), upgraded = upgradeHome(v21);
  check(readableHome(v21) && readableHome(upgraded), 'version 21 loads unchanged and upgrades to 22');
  for (const [key, value] of Object.entries(v21.mule)) equal(upgraded.mule[key], value, 'part-one migration preserves ' + key);
  equal(JSON.stringify(v21), oldBytes, 'v21 bytes are untouched');
  for (const mutate of [m => m.jobs = [4], m => m.milk.scrap++, m => m.milk.seconds = MILK_SECONDS,
    m => m.milk.driver = 'missing', m => m.owned = 99, m => m.boiler.work = -1]) {
    const bad = structuredClone(h); mutate(bad.mule); check(!readableHome(bad), 'corrupt continuation is rejected without replacing progress');
  }
  const world = {definition: {id: 'open-roam'}, open: {parts: {home: {on: true, muleWork: {job: createJob(MULE_ON_TIME)}}}}, controls: {}, actors: []};
  const duel = {state: {s: 12, lateral: 2, headingError: 0, onFoot: false, speedMph: 10}};
  const input = {throttle: 1, steer: 1};
  check(homeMuleJob(world) && prepareHomeMuleControls(duel, world, input), 'nested train claims real throttle input');
  check(world.controls.throttle === 1 && input.throttle === 0 && input.steer === 0, 'rail driving consumes steering and car throttle');
  applyHomeMuleRequest(duel, world, {type: 'muleRailEnd'});
  check(duel.state.s === 12 && duel.state.speedMph === 0, 'train ending restores the parked car');
  const {createWorkVehicleView} = await import('../src/vehicles/view/work-vehicle-view.js');
  const body = {visible: true}, renderState = {arena: {worldJob: world}}, stateBytes = JSON.stringify(renderState);
  createWorkVehicleView().update({player: body, state: renderState, flags: {enabled: () => true}});
  check(!body.visible && JSON.stringify(renderState) === stateBytes, 'train drawing hides the garage body without changing race or save state');
}
// FIX-D: the drive's seven causes, with real part outputs and memory-only records.
{
  const {MULE_HALT} = await import('../src/world/open/content/home-mule.js');
  const {stepHomeMule, openMuleSitting} = await import('../src/world/open/home-mule-rule.js');
  const {DARK_START} = await import('../src/world/open/day-rule.js');
  const {landMarks} = await import('../src/world/scablands-picture.js');
  const {VANE_WORDS} = await import('../src/world/open/content/home-vane.js');
  const {DEED_WORD_HINTS} = await import('../src/world/open/content/home-deeds.js');
  const seed = 19, gate = {kind: 'gate', axis: 'x', i: 8, j: 0};
  let home = {...newHome('Drive six', 1000), pieces: [gate], eggs: 40, scrap: 500,
    builds: [{kind: 'hut', i: 6, j: 8, turn: 0, stage: 4}],
    folk: [{id: 'slack', hut: {i: 6, j: 8}, arrived: true}], raids: {...newHome().raids, sittings: 4}};
  home.filter = {...home.filter, invited: 1, reason: 'bottle', plan: true, source: 'shore', bags: 4,
    sandReady: 100, pipe: 6, pipeDone: 100, salt: true, crank: true, skin: 100, clean: 4};
  home = openMuleSitting(home, 4);
  check(readableHome(home), 'drive-six fixture saves without changing its shape');
  const worldOf = home => { const world = newWorld({seed, night: 4}); return {...world, open: {...world.open, home}}; };
  for (const gate of [{kind: 'gate', axis: 'x', i: 8, j: 0}, {kind: 'gate', axis: 'x', i: 8, j: 20},
    {kind: 'gate', axis: 'z', i: 0, j: 8}, {kind: 'gate', axis: 'z', i: 20, j: 8}]) {
    const deeds = openDeedSitting({...home, pieces: [gate], filter: {...home.filter, clean: 2, letter: 3}}, seed);
    const orders = orderBoardSpot(gate, deeds), news = newsBoardSpot(gate, deeds);
    for (const side of HOME_SIDES) {
      const slot = deedSlot(deeds, side);
      check(Math.hypot(slot.x - orders.x, slot.z - orders.z) > BOARD_NEAR + 1.4, 'deed and order F areas are disjoint: ' + gate.axis + gate.i + gate.j + side);
      check(Math.hypot(slot.x - news.x, slot.z - news.z) > BOARD_NEAR + 1.4, 'deed and news F areas are disjoint: ' + side);
      const view = viewOf({...slot, yaw: 0});
      const deed = stepDeeds(deeds, view, false);
      check(deed.prompt.includes(DEED_WORD_HINTS[side]), 'each slot names its neighbour and the way to earn the word: ' + side);
      let out = stepOpenLand(openLand(worldOf(deeds)), view, 0, parts);
      out = stepOpenLand(out.open, {...view, interact: true}, .01, parts);
      equal(homeOf(out.open).filled, [null, null, null], 'F at the deed slot cannot fill an order');
    }
  }
  const legacy = {...home, orders: [{from: 'dot', wants: 'scrap', count: 18, pays: 20, word: false},
    {from: 'marigold', wants: 'eggs', count: 2, pays: 4, word: false}, {from: 'mr-penny', wants: 'eggs', count: 2, pays: 4, word: false}]};
  check(postHomeOrders(worldOf(legacy), legacy, 1000).orders.every(r => r.wants !== 'scrap'), 'existing scrap requests are replaced on opening the board');
  equal(legacy.orders[0].wants, 'scrap', 'replacing an order does not mutate the loaded record');

  const at = MULE_HALT.position, view = viewOf(at, {}, {ironLine: true, partOfDay: 'day', homeDaySeconds: 100});
  let out = stepHomeMule(home, {}, view, 0, {tap: true, seed, night: 4});
  check(out.answers.some(a => a.id === 'wait-dark' && a.words === 'Wait for dark.'), 'Pim offers waiting when first met');
  const sent = {...out.home, mule: {...out.home.mule, watcher: 'slack', watchSitting: 4}};
  const again = stepHomeMule(sent, {}, view, 0, {tap: true, seed, night: 4});
  check(!again.answers.some(a => a.id === 'send-watcher') && !again.prompt.includes('send Slack'), 'Pim never offers an absent watcher again');
  let land = beginOpenLand({id: 'roam-test', steps: [{kind: 'roam'}], open: {world: worldOf(out.home), dayClock: true, homeClock: 1000}});
  land = stepOpenLand(land, view, 0, parts).open;
  land.daySeconds = 100;
  const before = land.seconds, lastSeen = homeOf(land).lastSeen;
  const waited = stepOpenLand(land, {...view, jobEvents: [{type: 'talkChoice', scene: 'home-ground/mule/0', id: 'wait-dark'}]}, 0, parts).open;
  equal(waited.daySeconds, DARK_START, 'waiting advances this sitting to dark');
  equal(waited.seconds - before, DARK_START - 100, 'the play clock runs through the skipped afternoon');
  equal(homeOf(waited).lastSeen - lastSeen, DARK_START - 100, 'the home clock runs through the same afternoon once');
  equal(stepOpenLand(waited, view, 0, parts).open.seconds, waited.seconds, 'the following tick cannot repeat the skipped time');
  const stationMap = landMarks({world: worldOf(home), homeGround: true});
  check(stationMap.places.some(p => p.id === 'rail-halt' && p.name === 'Rail Halt'), 'the Halt is named on the map');
  check(!stationMap.places.some(p => p.id === 'iron-line'), 'the old label cannot overlap the Halt label');
  check(!landMarks({world: worldOf(home)}).places.some(p => p.id === 'rail-halt'), 'the released map is unchanged with Home Ground off');
  const draw = createHomeGroundView();
  draw.update({open: {world: worldOf(home), parts: {home: {on: true, flock: [], crewPeople: [], opened: {}, muleWork: {}}, people: {cast: []}}}}, null, 0, () => 0);
  draw.group.updateMatrixWorld(true);
  const platformBounds = new Box3().setFromObject(draw.group.getObjectByName('rail-halt-platform'));
  const {LAND} = await import('../src/world/scablands-names.js');
  const mast = LAND.at('iron-line', -1, 0);
  check(platformBounds.distanceToPoint(new Vector3(mast.x, (platformBounds.min.y + platformBounds.max.y) / 2, mast.z)) > 1, 'the platform is physically clear of the old radio mast');
  const {mulePeopleRows} = await import('../src/world/open/home-mule-rule.js');
  const pim = mulePeopleRows(home, {homeGround: true, ironLine: true}, []).find(p => p.id === 'pim');
  for (const stop of pim.routine.day.stops) {
    const p = LAND.at(...stop.at);
    check(p.x >= platformBounds.min.x && p.x <= platformBounds.max.x && p.z >= platformBounds.min.z && p.z <= platformBounds.max.z, 'Pim paces on the platform instead of the rails');
  }
  for (const name of ['rail-halt-platform', 'rail-halt-signal', 'pims-signal-hut']) check(!!draw.group.getObjectByName(name), 'the Halt draws ' + name);
  draw.dispose();

  const board = newsBoardSpot(gate, home), boardView = viewOf(board, {}, {ironLine: true});
  out = stepOpenLand(openLand(worldOf(home)), boardView, 0, parts);
  check(out.open.parts.home.prompt.includes('invitation to the Rail Halt'), 'the news prompt names the current invitation');
  out = stepOpenLand(out.open, {...boardView, interact: true}, .01, parts);
  check(out.requests.some(r => r.type === 'talk' && r.id === 'home-ground/mule/board'), 'F opens exactly that invitation');
  const noteHome = {...home, filter: newFilter(), vane: {...newVane(), note: {tank: 0, posted: 2}}, mule: {...home.mule, opened: null}};
  out = stepOpenLand(openLand(worldOf(noteHome)), viewOf(board), 0, parts);
  out = stepOpenLand(out.open, viewOf(board, {}, {interact: true}), .01, parts);
  const card = out.requests.find(r => r.type === 'talk' && r.id.startsWith('home-vane/board/'));
  equal(card.scene.lines[0].speaker, 'mrs-vane', 'Mrs Vane signs the card in her own box');
  check(card.scene.lines.every(l => !l.words.startsWith(l.speaker === 'auntie-solder' ? 'Auntie Solder says' : 'Wren says')), 'speakers do not introduce themselves inside their own box');
  const bottle = {...noteHome, vane: {...noteHome.vane, kiosk: vanePlace(noteHome), bottle: 'carried'}};
  for (const phase of ['day', 'dusk', 'dark']) equal(vaneQueueIds(bottle, phase).length, phase === 'dark' ? 0 : 1, 'the kiosk queue follows ' + phase);
  const attendant = vanePeopleRows(worldOf(bottle), {homeGround: true, partOfDay: 'day'}, []).find(p => p.id === 'vane-attendant');
  const kiosk = vanePlace(bottle);
  equal(attendant.yaw, kiosk.yaw, 'the attendant faces the serving counter');
  check(Math.hypot(attendant.position.x - kiosk.x, attendant.position.z - kiosk.z) > .5 && attendant.elevation === .18, 'the attendant stands forward of the back wall on the kiosk floor');
  const beforeTap = vaneTalk('auntie-solder', worldOf({...bottle, filter: {...bottle.filter, clean: null}}));
  check(beforeTap.scene.lines.some(l => l.words === VANE_WORDS.plan), 'Auntie offers a future tap before it is clean');
  check(vaneTalk('auntie-solder', worldOf({...bottle, filter: home.filter})).scene.lines.some(l => l.words === VANE_WORDS.cleanPlan), 'Auntie recognises a tap that is clean');
}

{
  const seed = 37, greenhouse = {kind: 'greenhouse', i: 8, j: 8, turn: 0, stage: 4};
  const tower = {kind: 'tower', i: 12, j: 12, turn: 0, stage: 4};
  const shed = {kind: 'shed', i: 4, j: 4, turn: 0, stage: 4};
  const pots = greenhousePots(greenhouse).map((row, n) => n < 3 ? {...row, crop: 'firePeppers', grown: HOME_CROPS.firePeppers.seconds} : row);
  const home = {...newHome('Greenhouse raid', 1000), builds: [greenhouse, shed], pots, eggs: 45, scrap: 90};
  const view = {...viewOf(groundPoint(1, 1)), partOfDay: 'dusk', difficulty: 'medium'};
  const raidCase = record => {
    const raid = startHomeRaid(record, seed, false);
    return {home: record, raid: {...raid, riders: raid.riders.map((rider, n) =>
      ({...rider, entered: true, position: groundPoint(10, 10), health: n === 0 ? rider.health : 0}))}, events: []};
  };
  const advance = (result, seconds, extra = {}) => {
    const events = [...result.events];
    while (seconds > 1e-8 && !result.raid.outcome) {
      const dt = Math.min(.25, seconds);
      result = stepHomeRaid(result.home, result.raid, {...view, ...extra}, dt, seed);
      events.push(...result.events); seconds -= dt;
    }
    return {...result, events};
  };
  const ring = Array.from({length: 20}, (_, i) => [
    {kind: 'panel', i, j: 0, axis: 'x', level: 2}, {kind: 'panel', i, j: 20, axis: 'x', level: 2},
    {kind: 'panel', i: 0, j: i, axis: 'z', level: 2}, {kind: 'panel', i: 20, j: i, axis: 'z', level: 2},
  ]).flat();
  const opening = row => row.axis === 'x' && row.j === 20 && row.i >= 8 && row.i < 12;
  const single = row => row.axis === 'x' && row.j === 20 && row.i === 9;
  const cuesAt = (result, id) => result.events.filter(event => event.cue === id);
  const first = result => result.raid.sneaks?.[0];
  const take = result => result.home.pots.filter((pot, n) => pot.grown < pots[n].grown).length;
  const failures = [];
  const sneakCase = (name, test) => {
    try { test(); } catch (err) { failures.push(new Error(name + ': ' + err.message)); }
  };
  sneakCase('arrival', () => {
    // RAID-AND-RACE-SIGNALS: the sneak drops in the eighth second (it was the thirtieth).
    const pre = advance(raidCase(home), 7.75);
    equal(pre.raid.sneaks?.length, 0, 'waits for the eighth second');
    const due = advance(pre, .25);
    equal(due.raid.sneaks?.length, 1, 'a real raid drops one foot Rat');
    const late = {...home, raids: {...home.raids, lost: 2, won: 3}};
    equal(advance(raidCase(late), 30).raid.sneaks?.length, 2, 'the sixth real raid drops two');
    const lesson = startHomeRaid(home, seed, true);
    equal(stepHomeRaid(home, lesson, view, 30, seed).raid.sneaks?.length ?? 0, 0, 'the lesson never drops a sneak');
    equal(advance(raidCase({...home, pots: pots.map(row => ({...row, crop: null, grown: 0}))}), 30).raid.sneaks?.length, 0,
      'empty pots do not bring sneaks');
  });
  sneakCase('open gate', () => {
    const gate = {kind: 'gate', i: 8, j: 20, axis: 'x', level: 2};
    const result = advance(raidCase({...home, pieces: [...ring.filter(row => !opening(row)), gate]}), 125, {gateOpen: true});
    equal(take(result), 2, 'walks through the open gate and picks two pots');
    equal(cuesAt(result, 'home.sneak.climb').length, 0, 'does not climb an open gate');
  });
  sneakCase('fallen panel', () => {
    const result = advance(raidCase({...home, pieces: ring.map(row => single(row) ? {...row, down: true} : row)}), 125);
    equal(take(result), 2, 'steps through the fallen panel');
    equal(cuesAt(result, 'home.sneak.climb').length, 0, 'does not climb a fallen panel');
  });
  sneakCase('tin', () => {
    const tin = {...home, pieces: ring.map(row => single(row) ? {...row, level: 1} : row)};
    let result = raidCase(tin);
    for (let i = 0; i < 400 && !first(result)?.climb; i++) result = advance(result, .25);
    check(first(result)?.climb, 'finds the only climb along the scrap wall');
    const before = advance(result, 2.5);
    check(first(before)?.climb, 'still on the tin before three seconds');
    const after = advance(before, .75);
    check(!first(after)?.climb, 'clears the tin after three seconds');
    const finished = advance(after, 50);
    equal(take(finished), 2, 'climbing gets him to the pots');
    check(cuesAt(finished, 'home.sneak.climb').length >= 1, 'the climb rattles the tin');
  });
  sneakCase('scrap walls', () => {
    const blocked = advance(raidCase({...home, pieces: ring}), 140);
    equal(take(blocked), 0, 'scrap walls stay shut');
    check(first(blocked)?.fled, 'gives up and leaves after searching for an entry');
  });
  sneakCase('latch', () => {
    let result = raidCase({...home, builds: [{...greenhouse, latch: true}, shed]});
    for (let i = 0; i < 440 && !cuesAt(result, 'home.sneak.latch').length; i++) result = advance(result, .25);
    check(cuesAt(result, 'home.sneak.latch').length, 'starts a loud latch rattle');
    check(cuesAt(result, HOME_CUES.raidCall).length, 'the first rattle calls the lookout');
    equal(take(advance(result, 24)), 0, 'twenty-four seconds leaves the latch shut');
    equal(take(advance(result, 30)), 2, 'staying away gives him time to prise it and take food');
    const door = buildingDoor(greenhouse);
    const defended = advance(result, 50, {fighter: {...view.fighter, position: door}});
    equal(take(defended), 0, 'the player within six metres makes him leave');
  });
  sneakCase('lamplight', () => {
    const lit = {...home, builds: [greenhouse, shed, tower], lamps: [{i: 9, j: 12}]};
    const manned = {homeTower: {row: tower, progress: 1}};
    const stopped = advance(raidCase(lit), 140, manned);
    check(first(stopped)?.fled && !take(stopped), 'the manned tower and lamp keep the sneak in dark ground until he leaves');
    // HOME-SNEAKS-LAMP-AND-TOWER: the lamp turns him back on its own, with the tower empty or not built at all.
    for (const record of [lit, {...lit, builds: [greenhouse, shed]}]) {
      const alone = advance(raidCase(record), 140);
      check(first(alone)?.fled && !take(alone), 'the lamp alone keeps the sneak in dark ground until he leaves');
    }
    equal(take(advance(raidCase({...lit, lamps: []}), 125)), 2, 'without the lamp he reaches the pots');
  });
  // HOME-SNEAKS-LAMP-AND-TOWER: a player who runs into a sneak brings him down, unless he is up on the tin.
  sneakCase('running catch', () => {
    let carried = raidCase(home);
    for (let i = 0; i < 500 && take(carried) < 2; i++) carried = advance(carried, .25);
    const at = first(carried).position;
    const runner = (gap, speed, extra = {}) =>
      ({fighter: {...view.fighter, position: {x: at.x + gap, y: 0, z: at.z}, speed, health: 100, ...extra}});
    const sprint = FIGHTER_RULES.sprintMetersPerSecond;
    const walked = advance(carried, .25, runner(.7, FIGHTER_RULES.walkMetersPerSecond));
    check(first(walked).health > 0 && !walked.raid.sacks?.length, 'a walking player beside him does not bring him down');
    const caught = advance(carried, .25, runner(.7, sprint));
    equal(first(caught).health, 0, 'a sprinting player within a metre brings him down');
    equal(caught.raid.sacks?.[0]?.foods, ['firePeppers', 'firePeppers'], 'he drops his sack');
    check(Math.hypot(caught.raid.sacks[0].position.x - at.x, caught.raid.sacks[0].position.z - at.z) < 1e-6, 'the sack lies where he fell');
    equal(cuesAt(caught, HOME_CUES.sneakDown).length, 1, 'his fall is heard');
    const lying = advance(caught, 30, runner(.7, 0));
    check(first(lying).health === 0 && Math.hypot(first(lying).position.x - at.x, first(lying).position.z - at.z) < 1e-6,
      'he lies where he fell');
    check(first(advance(carried, .25, runner(1.5, sprint))).health > 0, 'a sprint a metre and a half away does not reach him');
    check(first(advance(carried, .25, runner(.7, sprint, {knockedDown: true}))).health > 0, 'a knocked-down player catches no one');
    let climbing = raidCase({...home, pieces: ring.map(row => single(row) ? {...row, level: 1} : row)});
    for (let i = 0; i < 400 && !first(climbing)?.climb; i++) climbing = advance(climbing, .25);
    const on = first(climbing).position;
    const up = advance(climbing, .25, {fighter: {...view.fighter, position: {x: on.x + .5, y: 0, z: on.z}, speed: sprint, health: 100}});
    check(first(climbing)?.climb && first(up).health > 0, 'a sneak up on the tin is not caught');
  });
  sneakCase('food, sack and F', () => {
    let carried = raidCase(home);
    for (let i = 0; i < 500 && take(carried) < 2; i++) carried = advance(carried, .25);
    equal(take(carried), 2, 'takes up to two pots');
    equal(carried.home.pots.slice(0, 3).map(pot => pot.crop), ['firePeppers', 'firePeppers', 'firePeppers'], 'keeps every plant');
    equal(carried.home.pots.filter((pot, n) => pot.grown < pots[n].grown).map(pot => pot.grown),
      [HOME_CROPS.firePeppers.seconds / 2, HOME_CROPS.firePeppers.seconds / 2], 'the picked plants have half their growing time left');
    for (const key of ['beds', 'hens', 'eggs', 'scrap', 'seeds', 'tin', 'foods']) equal(carried.home[key], home[key], 'the sneak leaves the ' + key);
    const sneak = first(carried);
    const down = advance(carried, .25, {actors: [{id: sneak.id, health: 0}]});
    equal(down.raid.sacks?.[0]?.foods, ['firePeppers', 'firePeppers'], 'a felled Rat drops his sack');
    const p = down.raid.sacks[0].position;
    const kept = advance(down, .25, {fighter: {...view.fighter, position: p}, sneakUse: true});
    equal(kept.home.foods.firePeppers, 2, 'F returns both foods to the store');
    equal(kept.raid.sacks.length, 0, 'one sack cannot be picked up twice');
    const escaped = advance(carried, 90);
    check(first(escaped)?.fled && outsideBy(first(escaped).position.x, first(escaped).position.z, home) >= 60,
      'food is lost when the Rat is 60 m out');
    equal(escaped.home.foods.firePeppers, home.foods.firePeppers, 'escaped food does not return to the store');
  });
  sneakCase('knockout', () => {
    const fight = advance(raidCase(home), 30);
    const low = {fighter: {...view.fighter, health: 0, maxHealth: 100, knockedDown: true}};
    const fading = advance(fight, 2.25, low);
    check(fading.raid.knockout > 0 && !fading.raid.outcome, 'the fade begins before the raid settles');
    const ends = advance(fading, .25, low);
    equal([ends.raid.outcome, ends.home.eggs, ends.home.scrap, ends.raid.sneaks.length], ['lost', 41, 81, 0],
      'the knockout settles the riders and clears the sneaks after 2.5 seconds');
    equal(ends.raid.wakeAt, buildingDoor(shed), 'wakes the fighter by the shed');
    const dead = {...fight, raid: {...fight.raid, riders: fight.raid.riders.map(row => ({...row, health: 0}))}};
    equal(advance(dead, 2.5, low).raid.outcome, 'won', 'a knockout with all riders gone still wins');
  });
  sneakCase('same raid result', () => {
    for (const inside of [true, false]) {
      const test = raidCase(home);
      if (!inside) test.raid.riders.forEach(row => { row.health = 0; });
      test.raid.seconds = 239;
      const withSneak = advance(test, 1);
      const without = advance({...test, home: {...home, pots: home.pots.map(row => ({...row, crop: null, grown: 0}))}}, 1);
      check(withSneak.events.some(row => row.cue === 'home.sneak.drop'), 'the first run really includes a sneak');
      for (const key of ['raids', 'eggs', 'scrap', 'loot']) equal(withSneak.home[key], without.home[key], key + ' depends only on the riders');
      equal(withSneak.raid.outcome, without.raid.outcome, 'the same riders produce the same outcome');
    }
  });
  sneakCase('hammer controls and saved defenses', () => {
    const record = {...home, raids: {...home.raids, nextDue: 6000}, beds: [{i: 3, j: 3, turn: 0, crop: null, grown: 0}]};
    const world = newWorld({seed, night: 5});
    const use = (open, position, keys, dt) => {
      const preview = viewOf(position, keys, {homeClock: 1000, partOfDay: 'day'});
      preview.fighter.position.y = scablandsSurfaceHeightAt(position.x, position.z);
      return stepOpenLand(open, preview, dt, parts).open;
    };
    const door = buildingDoor(greenhouse), atDoor = {...door, z: door.z + .8, yaw: Math.PI};
    let open = use(openLand({...world, open: {...world.open, home: record}}), atDoor, {}, 0);
    open.parts.home.kind = 'greenhouse';
    open = use(open, atDoor, {piece: true}, .01);
    equal(open.parts.home.kind, 'latch', 'cycling from greenhouse selects latch');
    open = use(open, atDoor, {build: true}, 3.9);
    check(!homeOf(open).builds[0].latch, 'the hammer needs four seconds');
    open = use(open, atDoor, {build: true}, .1);
    check(homeOf(open).builds[0].latch && !open.parts.home.sneakDoors.length, 'the fitted latch starts closed');
    open = use(open, atDoor, {forward: true}, .01);
    equal(open.parts.home.sneakDoors.length, 1, 'walking toward the door opens it');
    const place = {...groundPoint(15.5, 12.5), yaw: 0};
    open = use(open, place, {piece: true}, .01);
    equal(open.parts.home.kind, 'lamp', 'cycling from latch selects lamp');
    open = use(open, place, {build: true}, 4);
    const lit = homeOf(open);
    equal(lit.lamps, [{i: 15, j: 13}], 'the hammer builds a lamp in the aimed cell');
    check(readableHome(lit), 'the fitted latch and lamp save together');
    check(!readableHome({...lit, lamps: [...lit.lamps, {...lit.lamps[0]}]}), 'a duplicate lamp cell refuses the malformed record');
    check(!readableHome({...lit, builds: [{...lit.builds[0], latch: 1}, shed]}), 'a malformed latch is rejected');
    equal(savedOpenRecord({story: {version: 1, open: {...world.open, home: lit}}}).home, lit,
      'both defenses round-trip through the normal career reader');
    const dig = {...lit, builds: [...lit.builds, {kind: 'tank', i: 14, j: 5, turn: 0, stage: 4, litres: 0, filled: null}]};
    const started = tearHomeBuild(dig, dig.builds[0]);
    check(readableHome(started) && started.piles[0]?.building.latch && !started.builds[0].latch,
      'the removed door goes to the material pile and the part-built greenhouse remains readable');
  });
  sneakCase('scripted Medium raid from the fence and the greenhouse', () => {
    const record = {...home, builds: [{...greenhouse, latch: true}, shed]};
    const raid = startHomeRaid(record, seed, false, 'medium');
    const footAt = position => ({...view.fighter, position, health: 100, maxHealth: 100});
    const plays = [raid.entry, buildingDoor(greenhouse)].map(position =>
      advance({home: record, raid, events: []}, HOME_RAID.seconds, {fighter: footAt(position)}));
    equal(plays.map(take), [2, 0], 'guarding the greenhouse keeps the two ripe peppers that the fence watch loses');
    equal(plays.map(row => row.raid.outcome), [plays[0].raid.outcome, plays[0].raid.outcome], 'the same riders settle both encounters');
    const tallies = plays.map(row => ({result: row.raid.outcome, eggs: row.home.eggs, scrap: row.home.scrap,
      ripePeppers: row.home.pots.filter(pot => pot.grown === HOME_CROPS.firePeppers.seconds).length,
      wrecksAndCrates: row.home.loot.length}));
    console.log('Medium: fence watch and greenhouse guard ' + JSON.stringify(tallies));
  });
  const old = {...home, version: 23};
  delete old.lamps;
  const before = JSON.stringify(old), migrated = upgradeHome(old);
  sneakCase('version 24 keeps older pieces', () => {
    equal(migrated.version, 24, 'upgrades the saved defense record');
    equal(migrated.lamps, [], 'new lamps start empty');
    for (const [key, value] of Object.entries(old)) if (key !== 'version') equal(migrated[key], value, 'keeps ' + key);
    check(readableHome(old) && readableHome(migrated), 'both the old and upgraded records read');
    equal(JSON.stringify(old), before, 'does not mutate the original');
  });
  const owner = activePlayer(loadPlayers(memory(fixture))).profile;
  const profile = {...owner, raceSettings: {...owner.raceSettings, footCamera: 'first-person'},
    story: {version: 1, open: {...newWorld({seed, night: 1}).open, home: old}}};
  const currentProfile = {...profile, story: {...profile.story, open: {...profile.story.open, home: migrated}}};
  const registry = player => ({version: 2, activePlayerId: 'home', players: [{id: 'home', name: 'Home', profile: player}]});
  const storage = memory({[PLAYERS_KEY]: JSON.stringify(registry(profile))});
  const bytes = captureCareer(storage), backups = new Map();
  try {
    check(!needsCareerMigration(memory({[PLAYERS_KEY]: JSON.stringify(registry(currentProfile))})), 'the current career has no unrelated migration');
    check(needsCareerMigration(storage), 'version 23 requests a verified career backup');
    await assert.rejects(backupBeforeMigration(storage, {save: async () => {}, load: async () => null}), /could not be verified/);
    equal(captureCareer(storage), bytes, 'failed backup leaves the career in memory unchanged');
    const backup = await backupBeforeMigration(storage, {save: async row => backups.set(row.id, structuredClone(row)), load: async id => backups.get(id)});
    equal(backups.get(backup.id).entries, bytes, 'verified backup retains every previous byte');
    equal(captureCareer(storage), bytes, 'backup does not itself change the original career');
  } catch (err) { failures.push(new Error('verified career backup: ' + err.message)); }
  if (failures.length) throw new AggregateError(failures, failures.map(err => err.message).join('\n'));
}

console.log(`Home ground: ${checks} checks passed.`);

checkParkedHomeMachines();
checkContinuousHammer();
checkHomeWalkTiming();
