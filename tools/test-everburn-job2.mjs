import assert from 'node:assert/strict';
import {BRAND_RULE, BRAND_LINES, brandPay, brandSentence, stepBrandAsh} from '../src/world/jobs/brand-rule.js';
import {HAND_FLAME, handFlameAimsAt, handFlameMuzzle} from '../src/world/jobs/hand-flame.js';
import {createFootFight, FOOT_FIGHT_RULE as FIGHT} from '../src/world/jobs/foot-fight-rule.js';
import {stepOnFoot} from '../src/world/jobs/steps/onfoot.js';
import {createJob, stepJob} from '../src/world/jobs/job-engine.js';
import {brandSites} from '../src/world/jobs/brand-sites.js';
import {brandWaysFor} from '../src/world/jobs/brand-ways.js';
import {SCABLANDS_SOLIDS, SOLID_GRID, pushOutOfSolids} from '../src/world/scablands-solids.js';
import {scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';
import {EVERBURN_JOBS, EVERBURN_SIDE_JOBS, REMADE_EVERBURN_JOBS} from '../src/world/jobs/everburn.js';
import {worldHudModel, worldMapFrame} from '../src/world/world-hud.js';
import {footActionPresentation, footBrandDirection} from '../src/combat-hud.js';
import {brandTownMap, drawSmallMap, createKnowledge, toScreen, SMALL_MAP} from '../src/world/scablands-map.js';
import {landMarks} from '../src/world/scablands-picture.js';
import {tinTownFence} from '../src/world/tin-town-shacks.js';
import {createJobSolidGrid} from '../src/world/scablands-solids.js';
import {createBrandLamps} from '../src/world/brand-lamps.js';
import {TOWN_LAMP} from '../src/world/town-lamp-look.js';
import {createBrandAuntie} from '../src/world/brand-auntie.js';
import {createCarriedBrand} from '../src/world/brand-carried.js';
import {createBrandAshView} from '../src/world/brand-ash-view.js';
import {createBrandThief} from '../src/world/brand-thief.js';
import {brandThiefPose} from '../src/world/jobs/brand-rule.js';
import * as THREE from 'three';
import {arenaReward, settleArenaResult} from '../src/arena/arena-settlement.js';
import {arenaResultsScreen} from '../src/screen-arena.js';
import {pageFunctions, pageSource} from './scenarios/everburn-job2.mjs';
import {brandSwingReady} from '../src/world/jobs/brand-rule.js';
import {brandCombatView} from '../src/arena/modes/world-job.js';
import {Duel} from '../src/game.js';
import {createFeatureFlags} from '../src/feature-flags.js';
import {stepFootWeapons} from '../src/onfoot-weapons.js';

assert.equal(EVERBURN_SIDE_JOBS.find(job => job.steps.some(step => step.load === 'hot-soup'))
  .steps.find(step => step.load === 'hot-soup').what,
  'Carry Auntie\u2019s hot soup from her kitchen to the diggers at the Everburn well.');

// Slice 11, point 6: the same click chooses the brand by reach, never by slot.
const closeWorld = {actors:[{id:'close',brandAsh:true,x:0,y:0,z:2}],
  job:{steps:[{brand:true}],stepIndex:0,stepState:{brandSeconds:90}}};
const closeState = {status:'racing',onFoot:true,fighter:{x:0,y:0,z:0,flaming:true},
  fighterInput:{fire:true},arena:{mode:'world-job',worldJob:closeWorld}};
for (const selected of ['wrench','rpg','hand-flamer']) {
  closeState.footWeapons={selected};
  closeWorld.brandSwingHeld=false;
  assert.equal(brandSwingReady(closeState),true);
  assert.deepEqual(brandCombatView(closeState,closeWorld),{brandSwing:true,handFlamerHits:[]});
  assert.equal(brandCombatView(closeState,closeWorld).brandSwing,false);
}
closeWorld.actors[0].z=2.01;
assert.equal(brandSwingReady(closeState),false);
brandCombatView(closeState,closeWorld);
closeWorld.actors[0].z=2;
assert.equal(brandCombatView(closeState,closeWorld).brandSwing,false,
  'Holding the same click through a change of range never swings again.');
closeState.fighterInput.fire=false;
brandCombatView(closeState,closeWorld);
closeState.fighterInput.fire=true;
assert.equal(brandCombatView(closeState,closeWorld).brandSwing,true);

// Claude's hand play, 17 November: the flamer reaches a man by the flat distance and the way the walker faces, whatever
// the tilt of the view within 30 degrees of the man (below). At the view's own resting tilt (about -0.39) a man 5 m dead ahead is burned back; one 30 degrees
// to the side is not; one at 6.5 m is not.
{
  const world = {actors:[{id:'ahead',brandAsh:true,x:0,y:0,z:5},{id:'aside',brandAsh:true,x:2.5,y:0,z:4.33},
    {id:'far',brandAsh:true,x:0,y:0,z:6.5}],job:{steps:[{brand:true}],stepIndex:0,stepState:{brandSeconds:90}}};
  const state = {status:'racing',onFoot:true,fighter:{x:0,y:0,z:0,yaw:0,pitch:-.39,flaming:true},
    fighterInput:{fire:true},footWeapons:{selected:'hand-flamer'},arena:{mode:'world-job',worldJob:world}};
  assert.deepEqual(brandCombatView(state,world),{brandSwing:false,handFlamerHits:['ahead']});
  // Kyle's try, 18 November: the fire follows the barrel. Aimed no more than 30 degrees over the man's head or under his
  // feet it burns him; aimed higher than that, as at a lamp overhead, it does not.
  state.fighter.pitch=.38;
  assert.deepEqual(brandCombatView(state,world).handFlamerHits,['ahead'],'a barrel 22 degrees up still burns the man ahead');
  state.fighter.pitch=.6;
  assert.deepEqual(brandCombatView(state,world).handFlamerHits,[],'a barrel 34 degrees up burns nobody on the ground');
  state.fighter.pitch=-.9;
  assert.deepEqual(brandCombatView(state,world).handFlamerHits,[],'a barrel 52 degrees down burns the ground at the feet of the walker, not a man 5 m off');
  assert.equal(handFlameAimsAt({x:0,y:0,z:0,pitch:0},{x:0,y:0,z:5}),true);
  // The review of 18 November: the tilt is judged against the whole man (his head lies 2 degrees above the eye's level at
  // 5 m, his feet 18 degrees below), so a level barrel burns a man at any distance, arm's length included.
  for(const metres of [.5,.9,1.05,2])assert.equal(handFlameAimsAt({x:0,y:0,z:0,pitch:0},{x:0,y:0,z:metres}),true,'a level barrel burns a man '+metres+' m off');
  const mouth=handFlameMuzzle({x:10,y:2,z:20,yaw:0,pitch:0});
  assert.ok(Math.abs(mouth.x-(10-HAND_FLAME.muzzleRightMetres))<1e-9&&Math.abs(mouth.y-(2+HAND_FLAME.eyeMetres-HAND_FLAME.muzzleBelowMetres))<1e-9&&
    Math.abs(mouth.z-(20+HAND_FLAME.muzzleAheadMetres))<1e-9,'the mouth of the barrel is ahead of the eye, to the right and below it');
  const raised=handFlameMuzzle({x:0,y:0,z:0,yaw:0,pitch:Math.PI/3});
  assert.ok(raised.y>mouth.y-2+.3,'the mouth rises with the barrel');
}
// Use the normal weapon step: no flame, rocket or repair on a brand click.
closeWorld.actors[0].z=2;
const toolDuel=new Duel({featureFlags:createFeatureFlags({storage:null,qa:true,
  overrides:{arsenal:true,'crew-gear':true}})});
toolDuel.startCampaign({mode:'wasteland',car:'falcone_f42',driverId:'club',crewId:'cinder',
  discoveredGate:true,arsenalRank:30,opponentCount:0,cpuDifficulty:'easy'});
Object.assign(toolDuel.state,{status:'racing',onFoot:true,fighter:{x:0,y:0,z:0,yaw:0,pitch:0,
  health:100},fighterInput:{fire:true},arena:{mode:'world-job',worldJob:closeWorld}});
for (const selected of ['hand-flamer','rpg','wrench']) {
  toolDuel.state.footWeapons.selected=selected;
  toolDuel.state.fighter.flaming=true;
  const ammo=toolDuel.state.footWeapons.ammo;
  stepFootWeapons(toolDuel,1/120);
  assert.equal(toolDuel.state.fighter.flaming,false);
  assert.equal(toolDuel.state.footWeapons.ammo,ammo);
  assert.equal(toolDuel.state.footWeapons.repairing,false);
  assert.equal(toolDuel.state.fighterInput.fire,true,'The job still sees the attack.');
}
toolDuel.state.footWeapons.selected='hand-flamer';
closeWorld.actors[0].z=3;
stepFootWeapons(toolDuel,1/120);
assert.equal(toolDuel.state.fighter.flaming,true,'Farther away the same attack fires the flamer.');
closeWorld.actors[0].z=2;
closeWorld.job.stepState.brandSeconds=0;
assert.equal(brandSwingReady(closeState),false);
closeWorld.job.stepState.brandSeconds=90;
closeState.fighter.knockedDown=true;
assert.equal(brandSwingReady(closeState),false);
closeState.fighter.knockedDown=false;
closeState.status='countdown';
assert.equal(brandSwingReady(closeState),false);

// The town's legacy controls still give a ranged shot to the selected flamer.
const townWorld = {actors: [], job: {stepIndex: 0, steps: [{brand: true, townEnding: true}],
  stepState: {brandsUsed: 1, brandSeconds: 90}}};
Object.assign(toolDuel.state, {status: 'racing', onFoot: true, fighter: {x: 0, y: 0, z: 0,
  yaw: 0, pitch: 0, health: 100}, arena: {mode: 'world-job', worldJob: townWorld}});
toolDuel.state.footWeapons.selected = 'hand-flamer';
const fireTown = aim => {
  toolDuel.setFighterInput({fire: false, aim: false});
  stepFootWeapons(toolDuel, 1 / 120);
  brandCombatView(toolDuel.state, townWorld);
  toolDuel.setFighterInput({fire: true, aim});
  stepFootWeapons(toolDuel, 1 / 120);
  return brandCombatView(toolDuel.state, townWorld);
};
assert.deepEqual(fireTown(false), {brandSwing: true, handFlamerHits: []}, 'The carried brand swings into empty air.');
const townFoe = {id: 'town-ash-range', brandAsh: true, footFightKind: 'ash-thrower', x: 0, y: 0, z: 1.5, health: 40};
townWorld.actors.push(townFoe);
assert.deepEqual(fireTown(true), {brandSwing: true, handFlamerHits: []}, 'The same click still chooses the brand up close.');
townFoe.z = 6;
assert.deepEqual(fireTown(true), {brandSwing: false, handFlamerHits: [townFoe.id]}, 'The flamer reaches six metres.');
townFoe.y = -1.99;
assert.deepEqual(fireTown(true), {brandSwing: false, handFlamerHits: [townFoe.id]},
  'Flame reach is measured over the ground, with a separate height limit.');
townFoe.y = -2;
assert.deepEqual(fireTown(true), {brandSwing: false, handFlamerHits: []}, 'A height difference of two metres blocks the flamer.');
townFoe.y = 0;
townFoe.z = 6.01;
assert.deepEqual(fireTown(true), {brandSwing: false, handFlamerHits: []}, 'A man outside the six metre limit is clear.');

const hintStep={brand:true,places:[],ashEntries:[]};
const hintView={onFoot:true,fighter:{position:{x:0,y:0,z:0}},
  ashMen:[{id:'near',position:{x:0,y:0,z:12}}]};
const hint=stepBrandAsh(hintStep,{},hintView);
assert(hint.requests.some(request=>request.type==='say'&&request.lineId==='brand.tools'));
assert(!stepBrandAsh(hintStep,hint.state,hintView).requests.some(request=>request.lineId==='brand.tools'));
assert(!stepBrandAsh(hintStep,{}, {...hintView,ashMen:[{position:{x:0,y:0,z:12.01}}]}).state.toolsExplained);
console.log('PASS slice 11.6: any slot swings within 2 m, consumes no shot, and explains both tools once within 12 m.');

for (const name of Object.keys(pageFunctions)) {
  assert.doesNotThrow(() => new Function(`return ${pageSource(name)}`));
}
for (const scene of ['start', 'brand', 'lighting', 'opponent', 'ending']) {
  const source = pageSource('scene', scene);
  assert.doesNotThrow(() => new Function(`return ${source}`));
  assert(!source.includes('import('), 'Browser scenes use only the bundled app and renderer.');
}
console.log('PASS Light the Town: every browser page expression parses in its own function.');

// Rule snapshots, never a walking driver.
const hearth = {id: 'hearth', position: {x: 0, y: 0, z: 0}};
const places = ['pump', 'tower', 'mast'].map((id, index) =>
  ({id, position: {x: 60 + index * 40, y: 0, z: 0}}));
const step = {kind: 'onfoot', brand: true, hearth, places};
const foot = (x, extras = {}) => ({onFoot: true,
  fighter: {position: {x, y: 0, z: 0}, yaw: Math.PI / 2, health: 100}, ...extras});
const tick = (state, view, dt = 0) => stepOnFoot(step, state, view, dt);

// Job 2.2: a car cannot take a brand; the hearth's boundary is inclusive.
assert.equal(tick({}, {onFoot: false, player: hearth}).state.brandsUsed, 0);
assert.equal(tick({}, foot(3.01)).state.brandsUsed, 0);
const taken = tick({}, foot(3));
assert.equal(taken.state.brandsUsed, 1);
assert.equal(taken.state.brandSeconds, BRAND_RULE.burnSeconds);
assert.deepEqual(taken.events, [{type: 'brandCatch', id: 'hearth'}]);
assert.equal(tick(taken.state, foot(10), 89).state.brandSeconds, 1);

{
  const state = {status: 'racing', onFoot: true, fighter: {x: 0, y: 0, z: 0},
    footWeapons: {belt: {}, selected: null}};
  const job = {steps: [step], stepIndex: 0};
  state.arena = {mode: 'world-job', worldJob: {job}};
  const actionAt = (x, count, heldTool) => {
    state.fighter.x = x;
    state.footWeapons.selected = heldTool;
    job.stepState = tick(count, foot(x, {heldTool}), .1).state;
    return footActionPresentation(state).text;
  };
  const spent = {...taken.state, brandSeconds: 0};
  assert.equal(actionAt(0, spent, null), 'DRAW THE BRAND', 'a spent brand can be relit at the hearth');
  assert.equal(actionAt(4, spent, null), '');
  assert.equal(actionAt(0, spent, 'burning-brand'), '', 'drawing allows the relight');
  const firstLamp = places[0].position.x;
  assert.equal(actionAt(firstLamp, taken.state, null), 'DRAW THE BRAND', 'a hot stowed brand can light a lamp');
  assert.equal(actionAt(firstLamp, spent, null), '', 'an unlit lamp cannot relight a spent brand');
  const lit = {...spent, lamps: {[places[0].id]: true}};
  assert.equal(actionAt(firstLamp, lit, null), 'DRAW THE BRAND', 'a lit lamp can relight the brand');
}

{
  const ash = {id: 'near', brandAsh: true, x: 10, y: 0, z: 1, health: 100, knockedDown: false};
  const worldJob = {actors: [ash], job: {steps: [step], stepIndex: 0,
    stepState: {...taken.state, brandSeconds: 0}}};
  const state = {status: 'racing', onFoot: true, fighter: {x: 10, y: 0, z: 0}, fighterInput: {fire: true},
    footWeapons: {belt: {}, selected: 'burning-brand'}, arena: {mode: 'world-job', worldJob}};
  Object.assign(state, {mode: 'wasteland', combat: {}, wastelandGateDiscovered: true});
  const tells = [];
  stepFootWeapons({state, emit: ({arenaTell}) => tells.push(arenaTell)}, 1 / 120);
  assert.ok(tells.some(tell => tell?.cue === 'world.brand.swing'), 'a spent brand still makes the swish');
  const swing = brandCombatView(state, worldJob);
  assert.equal(swing.brandSwing, true, 'Light the Town still swings its spent brand');
  const fight = createFootFight([{id: ash.id, kind: 'ash-thrower'}]);
  const ashStep = stepBrandAsh(step, fight, foot(10, {...swing, brandSeconds: 0, ashMen: [ash]}), .1);
  assert.equal(ashStep.state.men.near.health, fight.men.near.health, 'the spent brand does not hurt the Ash Man');
  assert.equal(ash.health, 100);
  assert.equal(ash.knockedDown, false);
}
const expired = tick(taken.state, foot(10), 90);
assert.equal(expired.state.brandSeconds, 0);
assert.deepEqual(expired.events, [{type: 'brandOut'}]);
assert.deepEqual(tick(expired.state, foot(10), 1).events, []);
assert.equal(tick(expired.state, foot(0)).state.brandsUsed, 2);
const refreshed = tick({...taken.state, brandSeconds: 20}, foot(0));
assert.equal(refreshed.state.brandSeconds, 90);
assert.equal(refreshed.state.brandsUsed, 1);
assert.equal(tick(taken.state, {onFoot: false}, 30).state.brandSeconds, 90);
const ashed = tick(taken.state, foot(10, {brandAshed: true}));
assert.equal(ashed.state.brandSeconds, 0);
assert.equal(tick(ashed.state, foot(0)).state.brandsUsed, 2);

// Job 2.3: two continuous seconds, any order, burning brand required.
let lighting = tick(taken.state, foot(100), 1);
assert.equal(lighting.complete, false);
assert.equal(lighting.state.lamps.tower, undefined);
assert.equal(tick(lighting.state, foot(103.6), 1).state.lightingSeconds, 0);
assert.equal(tick(expired.state, foot(100), 2).state.lamps.tower, undefined);
lighting = tick(lighting.state, foot(100), 1);
assert.equal(lighting.state.lamps.tower, true);
assert.equal(lighting.state.lastLamp, 'tower');
assert.equal(lighting.state.lamps.pump, undefined);
const relit = tick({...lighting.state, brandSeconds: 0}, foot(103));
assert.equal(relit.state.brandSeconds, 90);
assert.equal(relit.state.brandsUsed, 2);
assert.equal(tick({...lighting.state, brandSeconds: 0}, foot(103.01)).state.brandSeconds, 0);
assert.equal(tick(taken.state, foot(63.4), 2).state.lamps.pump, true);
assert.equal(tick(taken.state, foot(63.6), 2).state.lamps.pump, undefined);
assert.equal(tick(taken.state, {onFoot: true, fighter: {
  position: {x:63.4,y:0,z:0}, speed: 4.5}}, 2).state.lamps.pump, true);
const leftCircle = tick(lighting.state, foot(103.6), 1);
assert.equal(leftCircle.state.lightingSeconds, 0);
const partial = tick(taken.state, foot(63.4), 1);
const leftPartial = tick(partial.state, foot(63.6), .1);
const restarted = tick(leftPartial.state, foot(63.4), 1);
assert.equal(restarted.state.lightingSeconds, 1);
assert.equal(restarted.state.lamps.pump, undefined);
let sprint = taken.state;
for (let x = 56; x <= 64; x += .1) sprint = tick(sprint, foot(x, {fighter:{position:{x,y:0,z:0},speed:7}}), .1 / 7).state;
assert.equal(sprint.lamps.pump, undefined);
assert.equal(sprint.lightingSeconds, 0);

// Job 2.4/5 foundations: a smothered lamp can be lit again; recovery preserves
// lamps and uses the last lamp on Easy, the hearth on other difficulties.
const smothered = tick(lighting.state, foot(10, {smotheredLamps: ['tower']}));
assert.equal(smothered.state.lamps.tower, false);
assert.equal(lighting.state.lamps.tower, true, 'do not mutate the previous state');
assert.equal(tick(smothered.state, foot(100), 2).state.lamps.tower, true);
const down = {onFoot: true, difficulty: 'easy', fighter: {knockedDown: true}};
const downFirst = tick(lighting.state, down);
assert.equal(downFirst.requests.length, 0);
assert(downFirst.events.some(event => event.type === 'brandOut'));
assert.match(downFirst.state.returnNotice.text, /down.*lamp/i);
assert(downFirst.state.returnNotice.remaining >= 2.5 && downFirst.state.returnNotice.remaining < 3);
const downLast = tick(downFirst.state, down, downFirst.state.returnNotice.remaining - 1/120);
assert.equal(downLast.requests.length, 0);
const recovered = tick(downLast.state, down, 1/120);
assert.equal(recovered.requests[0].place.id, 'tower');
assert.equal(recovered.state.lamps.tower, true);
assert.equal(recovered.state.brandSeconds, 0);
assert.equal(recovered.state.brandsUsed, 1);
assert.equal(recovered.state.returnNotice, null);
assert(!recovered.events.some(event => event.type === 'brandOut'));
const standingAgain = tick(recovered.state, foot(100));
assert.equal(standingAgain.state.brandsUsed, 2);
assert.equal(standingAgain.state.brandSeconds, 90);
assert.equal(tick(recovered.state, down).requests.length, 0);
const mediumDown = {...down, difficulty:'medium'}, mediumStart = tick(lighting.state, mediumDown);
assert.equal(mediumStart.requests.length, 0);
assert.match(mediumStart.state.returnNotice.text, /down.*hearth/i);
assert(mediumStart.state.returnNotice.remaining >= 2.5 && mediumStart.state.returnNotice.remaining < 3);
assert.equal(tick(mediumStart.state, mediumDown, mediumStart.state.returnNotice.remaining).requests[0].place.id, 'hearth');

// Job 2.6: time starts with the first brand, continues in the car and caps at dusk.
assert.equal(tick({}, foot(10), 100).state.dusk, 0);
assert.equal(tick(taken.state, {onFoot: false}, 120).state.dusk, .5);
assert.equal(tick(taken.state, {onFoot: false}, 240).state.dusk, 1);
assert.equal(tick(taken.state, {onFoot: false}, 300).state.dusk, 1);

// Job 2.7 foundations: all lamps must be lit at once, with the designed pay.
const all = {...taken.state, lamps: {pump: true, tower: true, mast: true}};
assert.equal(tick(all, foot(10)).complete, true);
assert.equal(tick(all, foot(10, {smotheredLamps: ['pump']})).complete, false);
assert.equal(brandPay(1), 100);
assert.equal(brandPay(2), 70);
assert.equal(brandPay(3), 50);
assert.equal(brandPay(9), 50);
assert.equal(brandSentence(1), 'You lit the town with one brand.');
assert.equal(brandSentence(2), 'You lit the town with two brands.');
assert.equal(brandSentence(3), 'You lit the town with 3 brands.');

// The existing job engine dispatches the new rule without a second fighter.
let job = createJob({id: 'brand-rule-check', steps: [step]});
job = stepJob(job, foot(0), 0);
assert.equal(job.stepState.brandsUsed, 1);
for (const lamp of places) job = stepJob(job, foot(lamp.position.x), 2);
assert.equal(job.done, true);
assert(job.events.some(event => event.type === 'done'));
console.log('PASS Light the Town: brand, lamp lighting, recovery requests, dusk and pay.');

// Job 2.4: waves come from the farthest wall, once per first/second distinct
// lamp, even after a lamp is smothered and relit. Existing actors own movement.
const ashStep = {...step, ashEntries: [
  {id: 'west', position: {x: -100, y: 0, z: 0}},
  {id: 'east', position: {x: 200, y: 0, z: 0}},
]};
const ashView = {...foot(56), lamps: {pump: true}, brandSeconds: 90};
const ashTick = (state, view = ashView, dt = 0) => stepBrandAsh(ashStep, state, view, dt);
const firstWave = ashTick({});
// Slice 11.4: wall crossings and lamp arrivals are separate warnings.
const wallSay = stepOnFoot(ashStep, {...taken.state, lamps:{pump:true}}, foot(60));
assert(wallSay.requests.some(request => request.type === 'say' && request.lineId === 'brand.wallFirst'));
assert.equal(BRAND_LINES.wallFirst, "Auntie Solder: One's over the wall!");
assert.equal(BRAND_LINES.wallSecond, 'Auntie Solder: Two more over the wall!');
const warningAt = (state, x, lamps = ashView.lamps) => ashTick(state,
  {...ashView, lamps, ashMen:[{id:'town-ash-0-0', position:{x,y:0,z:0}}]});
const distantWarning = warningAt(firstWave.state, -70);
assert.deepEqual(distantWarning.events, [], 'Choosing a lamp 130 m away must not warn of arrival.');
const outsideWarning = warningAt(distantWarning.state, 44.99);
assert.deepEqual(outsideWarning.events, []);
const nearWarning = warningAt(outsideWarning.state, 45);
assert.deepEqual(nearWarning.events, [{type:'lampThreatened',id:'pump'}]);
assert.deepEqual(warningAt(nearWarning.state, 46).events, [], 'Do not repeat the same lamp warning.');
const otherLamp = warningAt(nearWarning.state, 85, {tower:true});
assert.deepEqual(otherLamp.events, [{type:'ashOverWall',lineId:'brand.wallSecond'},
  {type:'lampThreatened',id:'tower'}]);
assert.deepEqual(warningAt(otherLamp.state, 100, {}).events, [], 'A dark lamp is not threatened.');
const secondWallSay = stepOnFoot(ashStep, {...taken.state, lamps:{pump:true,tower:true},
  brandAsh:firstWave.state}, foot(60));
assert(secondWallSay.requests.some(request => request.type === 'say' && request.lineId === 'brand.wallSecond'));
assert(!secondWallSay.requests.some(request => request.lineId === 'brand.wallFirst'));
console.log('PASS slice 11.4: wall warnings and one arrival warning within 15 m of each lit target.');
assert.equal(firstWave.requests.length, 1);
assert.equal(firstWave.requests[0].from.id, 'west');
assert.equal(firstWave.requests[0].type, 'spawnBrandAsh');
assert.equal(ashTick(firstWave.state).requests.length, 0);
const secondWave = ashTick(firstWave.state, {...ashView, lamps: {pump: true, tower: true}});
assert.equal(secondWave.requests.length, 2);
// Slice 11.5: two wall points, then separation at every movement step.
const waveEntries = secondWave.requests.map(request => request.from.position);
assert(Math.hypot(waveEntries[0].x-waveEntries[1].x,
  waveEntries[0].z-waveEntries[1].z) >= 20, 'The second group enters at least 20 m apart.');

assert.equal(Object.keys(secondWave.state.men).length, 3);
assert.equal(Object.values(secondWave.state.men).filter(man => man.kind === 'ash-smotherer').length, 1);
const darkAgain = ashTick(secondWave.state, {...ashView, lamps: {}});
assert.equal(ashTick(darkAgain.state, {...ashView, lamps: {pump: true, tower: true, mast: true}}).requests.length, 0);
assert.equal(firstWave.state.men['town-ash-0-0'].lamp, undefined);

// Four seconds must be spent continuously beside the nearest lit lamp.
const smotherView = {...ashView, ashMen: [{id: 'town-ash-0-0', position: places[0].position}]};
const threat = ashTick(firstWave.state, smotherView, 3);
assert.deepEqual(threat.events, [{type: 'lampThreatened', id: 'pump'}]);
assert.deepEqual(threat.smotheredLamps, []);
assert.deepEqual(ashTick(threat.state, smotherView, 1).smotheredLamps, ['pump']);
const steppedAway = ashTick(threat.state, {...smotherView, ashMen: [
  {id: 'town-ash-0-0', position: {x: 63, y: 0, z: 0}},
]}, 1);
assert.deepEqual(ashTick(steppedAway.state, smotherView, 1).smotheredLamps, []);

// A sack has fixed endpoints, a visible dodge window, and the shared impact rules.
const sack = FIGHT.kinds['ash-thrower'].throws;
const throwReleaseX = 56;
const throwView = {...ashView, ...foot(throwReleaseX), ashMen: [{id: 'town-ash-1-0', position: {x: throwReleaseX + sack.reach, y: 0, z: 0}}]};
const thrown = ashTick(secondWave.state, throwView);
const throwEvent = thrown.events.find(event => event.type === 'ashThrow');
assert.deepEqual(throwEvent?.position, throwView.ashMen[0].position);
assert.deepEqual(throwEvent?.target, throwView.fighter.position);
assert.equal(thrown.health, 100);
assert.equal(ashTick(thrown.state, throwView, sack.flightSeconds - .01).brandAshed, false);
const landed = ashTick(thrown.state, throwView, sack.flightSeconds);
assert.equal(landed.brandAshed, true);
assert.equal(landed.health, 100 - sack.damage * FIGHT.difficulty.medium.damage);
assert.equal(ashTick(thrown.state, {...throwView, ...foot(throwReleaseX - sack.radius + 1e-9)}, sack.flightSeconds).brandAshed, true);
// Light the Town keeps a released sack in flight even when the belt drops its thrower.
const guardId = 'town-ash-0-0', throwId = throwView.ashMen[0].id;
const townBopView = {...throwView, ashMen:[...throwView.ashMen, {id:guardId,position:places[0].position}]};
// Both have taken earlier bops. Their final hits cannot erase the airborne sack.
let worn=thrown.state;
for (const [id,hits] of [[throwId,2],[guardId,5]]) {
  for (let n=0;n<hits;n++) worn=ashTick(worn,{...townBopView,bopHit:id},0).state;
}
const bopThrow=ashTick(worn,{...townBopView,bopHit:throwId},.05);
assert.deepEqual(bopThrow.events.filter(e=>e.type==='footEnemyDown').map(e=>[e.id,e.cause]),[[throwId,'bop-gun']]);
assert.equal(bopThrow.state.men[throwId].health,0);
assert(bopThrow.state.men[throwId].ash.remaining>0);
const bopGuard=ashTick(bopThrow.state,{...townBopView,bopHit:guardId},.05);
assert.deepEqual(bopGuard.events.filter(e=>e.type==='footEnemyDown').map(e=>[e.id,e.cause]),[[guardId,'bop-gun']]);
assert.equal(Object.values(bopGuard.state.men).filter(man=>man.health>0).length,1,'one of three town men is still standing');
const afterBop=ashTick(bopGuard.state,townBopView,sack.flightSeconds);
assert.equal(afterBop.events.filter(e=>e.type==='footSackLanded' && e.id===throwId).length,1);
assert.equal(afterBop.health,100-sack.damage*FIGHT.difficulty.medium.damage);
assert.equal(afterBop.state.men[throwId].ash,null);
assert.equal(ashTick(afterBop.state,townBopView,sack.flightSeconds).events.some(e=>e.type==='footSackLanded'),false);
const dodged = ashTick(thrown.state, {...throwView, ...foot(throwReleaseX - sack.radius - .01)}, sack.flightSeconds);
assert.equal(dodged.brandAshed, false);
assert.equal(dodged.health, 100);
assert(!ashTick(landed.state, throwView, sack.cooldown - sack.flightSeconds - .01).events.some(event => event.type === 'ashThrow'));
assert(ashTick(landed.state, throwView, sack.cooldown - sack.flightSeconds).events.some(event => event.type === 'ashThrow'));
assert(!ashTick(secondWave.state, {...throwView, ...foot(throwReleaseX - .01)}).events.some(event => event.type === 'ashThrow'));

// Slice 13: while the brand is out a thrower has nothing to throw at, so he goes for a lit lamp as the smotherer does
// (each man a lamp of his own while there is one) and smothers it in the same four seconds; with the brand burning
// again he comes back for the player. Before, the two throwers stood in front of the player and did nothing.
{
  const men = [['town-ash-0-0', 70], ['town-ash-1-0', 75], ['town-ash-1-1', 95]].map(([id, x]) => ({id, position: {x, y: 0, z: 0}}));
  const outView = {...ashView, brandSeconds: 0, lamps: {pump: true, tower: true}, ashMen: men};
  const moves = result => result.requests.filter(request => request.type === 'moveBrandAsh').map(request => [request.id, request.place.id]);
  const out = ashTick(secondWave.state, outView);
  assert.deepEqual(moves(out), [['town-ash-0-0', 'pump'], ['town-ash-1-0', 'tower'], ['town-ash-1-1', 'tower']]);
  assert.equal(out.events.some(event => event.type === 'ashThrow'), false, 'Nobody throws at a brand that is out.');
  const atTower = {...outView, ashMen: [{id: 'town-ash-1-0', position: places[1].position}]};
  const begun = ashTick(out.state, atTower, 3.99);
  assert.deepEqual(begun.smotheredLamps, []);
  assert.deepEqual(ashTick(begun.state, atTower, .01).smotheredLamps, ['tower']);
  const relit = ashTick(begun.state, {...outView, brandSeconds: 90});
  assert.deepEqual(moves(relit), [['town-ash-0-0', 'pump'], ['town-ash-1-0', undefined], ['town-ash-1-1', undefined]],
    'With the brand burning the throwers walk back to the player.');
  assert.equal(relit.state.men['town-ash-1-0'].lamp, null);
  assert.equal(relit.state.men['town-ash-1-0'].smotherSeconds, 0);
  // Two throwers who come to one lamp together are warned of once, not twice (found by the review of slice 13), and
  // again only after every man has left it.
  const together = {...outView, lamps: {tower: true}, ashMen: [['town-ash-1-0', 96], ['town-ash-1-1', 104]].map(([id, x]) => ({id, position: {x, y: 0, z: 0}}))};
  const arrived = ashTick(secondWave.state, together);
  assert.deepEqual(arrived.events.filter(event => event.type === 'lampThreatened'), [{type: 'lampThreatened', id: 'tower'}]);
  assert.deepEqual(ashTick(arrived.state, together).events.filter(event => event.type === 'lampThreatened'), []);
  const left = ashTick(arrived.state, {...together, brandSeconds: 90});
  assert.deepEqual(left.state.lampsWarned, []);
  assert.deepEqual(ashTick(left.state, together).events.filter(event => event.type === 'lampThreatened'), [{type: 'lampThreatened', id: 'tower'}]);
  // A lamp put out and relit with a man still beside it is warned of again (the reviewer's case: before, the man who
  // had warned of it once never did again, and he smothered the relit lamp unannounced).
  const beside = {...ashView, lamps: {pump: true}, ashMen: [{id: 'town-ash-0-0', position: places[0].position}]};
  const first = ashTick(firstWave.state, beside);
  assert.deepEqual(first.events, [{type: 'lampThreatened', id: 'pump'}]);
  const dark = ashTick(first.state, {...beside, lamps: {}});
  assert.deepEqual(dark.events, []);
  assert.deepEqual(ashTick(dark.state, beside).events, [{type: 'lampThreatened', id: 'pump'}]);
  // With no lamp alight and no brand, the men still approach the player.
  assert.deepEqual(moves(ashTick(secondWave.state, {...outView, lamps: {}})), [['town-ash-0-0', undefined], ['town-ash-1-0', undefined], ['town-ash-1-1', undefined]]);
}

// At arm's length, a hot forward swing damages one man at a time. He can strike back.
const smotherer = smotherView.ashMen[0];
const swingView = {...smotherView, ...foot(60 - FIGHT.brand.reach), brandSwing: true};
const hit = ashTick(firstWave.state, swingView);
const guardHealth = FIGHT.kinds['ash-smotherer'].health;
assert.equal(hit.state.men[smotherer.id].health, guardHealth - FIGHT.brand.damage);
assert(hit.events.some(event => event.type === 'footEnemyHit'));
assert.equal(ashTick(firstWave.state, {...swingView, brandSeconds: 0}).state.men[smotherer.id].health, guardHealth);
assert.equal(ashTick(firstWave.state, {...swingView, ...foot(60 - FIGHT.brand.reach - .01)}).state.men[smotherer.id].health, guardHealth);
assert.equal(ashTick(hit.state, swingView, FIGHT.brand.cooldown - .01).state.men[smotherer.id].health,
  guardHealth - FIGHT.brand.damage, 'An early second swing cannot land.');
const behind = {...swingView, fighter: {...swingView.fighter, yaw: -Math.PI / 2}};
assert.equal(ashTick(firstWave.state, behind).state.men[smotherer.id].health, guardHealth);
const blocked = {...swingView, walkingGrid: {near: () => [{
  id: 'fence', shape: 'box', kind: 'walk-cell', x: 59, y: 0, z: 0, heading: 0, halfX: .1, halfZ: .5,
  minY: 0, maxY: 2, height: 2, verticalClearance: true,
}]}};
assert.equal(ashTick(firstWave.state, blocked).state.men[smotherer.id].health, guardHealth);
const flamerView = {...swingView, brandSwing: false, handFlamerHits: [smotherer.id]};
const halfBurned = ashTick(firstWave.state, flamerView, 1);
assert.equal(halfBurned.state.men[smotherer.id].health,40);
const guardDown = ashTick(halfBurned.state, flamerView, 1);
assert.equal(guardDown.state.men[smotherer.id].health, 0);
assert(guardDown.events.some(event => event.type === 'footEnemyDown' && event.cause === 'hand-flamer'));
assert(!ashTick(guardDown.state, smotherView, 4).smotheredLamps.length, 'A downed man leaves the lamp alone.');
for (const [difficulty, tuning] of Object.entries(FIGHT.difficulty)) {
  const melee = {...smotherView, ...foot(59), difficulty};
  const windup = ashTick(firstWave.state, melee);
  assert(windup.events.some(event => event.type === 'footStrikeWindup'));
  assert.equal(windup.health, 100);
  assert.equal(ashTick(windup.state, melee, FIGHT.strikeWindup).health,
    100 - FIGHT.kinds['ash-smotherer'].damage * tuning.damage);
  assert.equal(ashTick(windup.state, {...melee, ...foot(57)}, FIGHT.strikeWindup).health, 100);
}

// The existing onfoot step consumes smothering and ash impacts directly.
const integratedSmother = stepOnFoot(ashStep,
  {...taken.state, lamps: {pump: true}, brandAsh: threat.state},
  {...smotherView, ...foot(10)}, 1);
assert.equal(integratedSmother.state.lamps.pump, false);
assert(integratedSmother.events.some(event => event.type === 'lampSmothered'));
const integratedAsh = stepOnFoot(ashStep,
  {...taken.state, lamps: {}, brandAsh: thrown.state}, throwView, 1);
assert.equal(integratedAsh.state.brandSeconds, 0);
assert(integratedAsh.events.some(event => event.type === 'brandOut'));
console.log('PASS Light the Town: Ash Men waves, smothering, damaging strikes and sacks, and dodging.');

// Job 2.3: actual town places, ground-level tower access, and a way a walker can follow from each place to each other
// (the marker's way, src/world/jobs/brand-ways.js). Geometry samples do not move a player.
// Changed on 17 November 2026 (the card, "Job 2, slice 13"): the third lamp stood 38 m outside the town and this check
// walked six hand-set points to it (120 m to 160 m); it stands beside the radio mast now, and the check follows the
// shown way between every pair of places on the real solids instead.
const sites = brandSites();
assert.equal(sites.towerAtFoot, true);
assert.deepEqual(sites.lamps.map(lamp => lamp.id), ['pump', 'tower', 'mast']);
for (const lamp of sites.lamps) {
  const {x, y, z} = lamp.position;
  assert.equal(y, scablandsSurfaceHeightAt(x, z));
  for (const solid of SCABLANDS_SOLIDS) {
    const dx = x - solid.x, dz = z - solid.z;
    const cos = Math.cos(solid.heading), sin = Math.sin(solid.heading);
    const lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
    // A bounding box is conservative for a round post too.
    const gap = Math.hypot(Math.max(0, Math.abs(lx) - solid.halfX),
      Math.max(0, Math.abs(lz) - solid.halfZ));
    assert(gap >= BRAND_RULE.lampClearance, `${lamp.id} too near ${solid.id}: ${gap}`);
  }
}
// Every lamp stands among the shacks: a wall within 6 m for its light to fall on.
for (const lamp of sites.lamps) assert(SCABLANDS_SOLIDS.some(solid => solid.height >= 2 &&
  Math.hypot(lamp.position.x - solid.x, lamp.position.z - solid.z) - Math.hypot(solid.halfX, solid.halfZ) <= 6),
  `${lamp.id} lamp has no wall within 6 m to light`);
const wayGrid = createJobSolidGrid();
wayGrid.setBrandLamps(sites.lamps);
const ways = brandWaysFor({brand: true, hearth: sites.hearth, places: sites.lamps, ashEntries: sites.ashEntries}, wayGrid.movers);
const reachOf = place => place.id === sites.hearth.id ? BRAND_RULE.relightRadius : BRAND_RULE.lampRadius;
// A walker the size of the existing fighter who steps a quarter metre at a time toward the aim it is shown.
function followWay(from, place) {
  let at = {x: from.x, z: from.z}, metres = 0, said = null;
  for (let tick = 0; tick < 4000 && Math.hypot(at.x - place.position.x, at.z - place.position.z) > reachOf(place); tick++) {
    const aim = ways.aim(at, place.id);
    assert(aim, `No way is shown to ${place.id} from ${at.x.toFixed(1)}, ${at.z.toFixed(1)}`);
    said ??= aim.metres;
    const gap = Math.hypot(aim.x - at.x, aim.z - at.z), pace = Math.min(.25, gap);
    const x = at.x + (aim.x - at.x) / gap * pace, z = at.z + (aim.z - at.z) / gap * pace;
    const stood = pushOutOfSolids(x, z, .4, wayGrid.movers, scablandsSurfaceHeightAt(x, z));
    metres += Math.hypot(stood.x - at.x, stood.z - at.z);
    at = {x: stood.x, z: stood.z};
  }
  return {metres, said, left: Math.hypot(at.x - place.position.x, at.z - place.position.z)};
}
const beside = place => place.id === sites.hearth.id ? sites.hearthFront.position
  : {x: place.position.x + 1.8, z: place.position.z};
let walkMetres = 0;
const wayPlaces = [sites.hearth, ...sites.lamps];
for (const from of wayPlaces) for (const to of wayPlaces) {
  if (from === to) continue;
  const start = beside(from), straight = Math.hypot(start.x - to.position.x, start.z - to.position.z);
  const walk = followWay(start, to);
  assert(walk.left <= reachOf(to), `The way from ${from.id} to ${to.id} stops ${walk.left.toFixed(1)} m short.`);
  assert(walk.metres <= straight * 1.35 + 10, `The way from ${from.id} to ${to.id} wanders: ${walk.metres.toFixed(0)} m for ${straight.toFixed(0)} m.`);
  assert(Math.abs(walk.said - walk.metres) <= walk.metres * .15 + 4, `The distance shown from ${from.id} to ${to.id} (${walk.said.toFixed(0)} m) is not the walk (${walk.metres.toFixed(0)} m).`);
  if (from === sites.hearth) walkMetres += walk.metres;
}
// From inside the forge bay, where the car is parked, the straight line to the pump lamp is through the forge; the aim
// shown is another way, and following it arrives.
const parked = EVERBURN_JOBS.find(job => job.id === 'everburn-get-out-and-walk').steps[0].carStart;
const steppedOut = pushOutOfSolids(parked.x + 1.6, parked.z, .4, wayGrid.movers, scablandsSurfaceHeightAt(parked.x + 1.6, parked.z));
for (const lamp of sites.lamps) assert(followWay(steppedOut, lamp).left <= BRAND_RULE.lampRadius);
assert.deepEqual(sites, brandSites(), 'Sites repeat without a random draw.');
console.log(`PASS Light the Town: real lamp clearance, a wall by every lamp and a followed way between every pair of places (${walkMetres.toFixed(0)} m from the hearth to the three lamps).`);

// Job 2.1: the stop is made in the car, before a brand can be taken. From the stop the hearth gives a brand while
// Auntie's two sentences are said (the existing caption sequencer says them once, in order); Cinder's hint follows
// only for a player who is still sitting in the car without a brand. Changed on 17 November 2026 after Claude's hand
// play (the card, "Job 2, slice 13"): before, no brand could be taken until all three sentences had been said.
const meetingStep = {...step, meeting: hearth};
const waiting = (state, view) => stepOnFoot(meetingStep, state, view, 0);
const saidBy = result => result.requests.filter(request => request.type === 'say').map(request => request.lineId);
assert.equal(waiting({}, foot(0)).state.brandMeeting, undefined);
assert.equal(waiting({}, foot(0)).state.brandsUsed, undefined, 'No brand before the stop beside Auntie.');
assert.equal(waiting({}, {player: hearth, speedKmh: 1}).state.brandMeeting, undefined);
assert.equal(waiting({}, {player: {position: {x: 8.01, z: 0}}}).state.brandMeeting, undefined);
const greeted = waiting({}, {player: {position: {x: 8, z: 0}}});
assert.equal(greeted.state.brandMeeting, true);
assert.equal(greeted.state.brandBriefed, true);
assert.deepEqual(saidBy(greeted), ['brand.lamps', 'brand.alleys']);
// Stepping out while Auntie is speaking: the brand is taken at once, and the hint to step out is never said.
const early = waiting({...greeted.state, lineQueue: ['brand.alleys'], lineRemaining: 1}, foot(0));
assert.equal(early.state.brandsUsed, 1);
assert.equal(early.state.brandHinted, undefined);
const afterEarly = waiting({...early.state, lineQueue: [], lineRemaining: 0}, foot(0));
assert.equal(afterEarly.state.brandHinted, true);
assert.deepEqual(saidBy(afterEarly), []);
// Still in the car when Auntie has finished: Cinder's hint, once.
assert.deepEqual(saidBy(waiting({...greeted.state, lineRemaining: .1}, {player: hearth, speedKmh: 0})), []);
const sitting = waiting(greeted.state, {player: hearth, speedKmh: 0});
assert.deepEqual(saidBy(sitting), ['brand.brand']);
assert.deepEqual(saidBy(waiting(sitting.state, {player: hearth, speedKmh: 0})), []);
// On foot without a brand when Auntie has finished: the screen's own line says what to do; no hint to step out.
assert.deepEqual(saidBy(waiting(greeted.state, foot(40))), []);
const meetingDef = {id: 'brand-meeting-check', captions: Object.fromEntries(
  Object.entries(BRAND_LINES).map(([id, text]) => [`brand.${id}`, text])), steps: [meetingStep]};
let meetingJob = createJob(meetingDef);
const said = [];
for (let tickIndex = 0; tickIndex < 12; tickIndex++) {
  meetingJob = stepJob(meetingJob, {player: hearth, speedKmh: 0}, 1);
  said.push(...meetingJob.requests.filter(request => request.type === 'say').map(request => request.lineId));
}
assert.deepEqual(said, ['brand.lamps', 'brand.alleys', 'brand.brand']);
assert.equal(meetingJob.stepState.brandBriefed, true);
assert.equal(meetingJob.stepState.brandsUsed, 0);
assert.equal(meetingDef.captions[said[0]], BRAND_LINES.lamps);

// Job 2.7: nine seconds from the third lamp, theft at five seconds, and
// a single result containing the brands used before the engine clears state.
const endingStep = {...step, townEnding: true};
const endTick = (state, dt = 0) => stepOnFoot(endingStep, state,
  foot(10, {smotheredLamps: ['pump'], brandAshed: true}), dt);
const wake = stepOnFoot(endingStep, all, foot(10), 0);
assert.equal(wake.complete, false);
assert(wake.events.some(event => event.type === 'townWoke'));
assert.deepEqual(wake.requests.filter(request => request.type === 'say'), [{type: 'say', lineId: 'brand.awake'}]);
const beforeTheft = endTick(wake.state, 4.99);
assert.equal(beforeTheft.events.length, 0);
const theft = endTick(beforeTheft.state, .01);
assert.equal(theft.complete, false);
assert.deepEqual(theft.events, [{type: 'brandTheft'}]);
assert.equal(theft.state.lamps.pump, true, 'Arrival freezes the lit lamps.');
assert.equal(theft.state.brandSeconds, wake.state.brandSeconds);
assert.equal(endTick(theft.state, 3.99).events.length, 0);
const arrived = endTick(theft.state, 4);
assert.equal(arrived.complete, true);
assert.deepEqual(arrived.events, [{type: 'brandArrived', brandsUsed: 1, pay: 100,
  sentence: 'You lit the town with one brand.'}]);
let endingJob = {...createJob({id: 'brand-ending-check', steps: [endingStep]}), stepState: all};
endingJob = stepJob(endingJob, foot(10), 0);
endingJob = stepJob(endingJob, foot(10), 5);
endingJob = stepJob(endingJob, foot(10), 4);
assert.equal(endingJob.done, true);
assert(endingJob.events.some(event => event.type === 'brandArrived' && event.pay === 100));
assert.equal(endingJob.events.filter(event => event.type === 'done').length, 1);
console.log('PASS Light the Town: stop, ordered briefing, nine-second ending, theft and result event.');

// The real job uses these rules and the town's fence, with no saved fields or
// story switch added. It stays unavailable until all of its checks pass.
const definition = EVERBURN_JOBS.find(job => job.id === 'everburn-get-out-and-walk');
const actualStep = definition.steps[0];
assert.equal(definition.name, 'Light the Town');
assert.equal(actualStep.brand, true);
assert.equal(actualStep.townEnding, true);
assert.equal(actualStep.lentWeapon, 'cinders-hand-flamer');
assert.deepEqual(actualStep.places, sites.lamps);
assert.deepEqual(actualStep.hearth, sites.hearth);
assert.equal(actualStep.carStart.x, actualStep.meeting.position.x);
assert.equal(actualStep.carStart.z, actualStep.meeting.position.z);
assert(sites.ashEntries.length > 0);
assert.equal(sites.ashEntries.length, tinTownFence().length);
for (const [index, entry] of sites.ashEntries.entries()) {
  const sheet = tinTownFence()[index];
  assert(Math.abs(Math.hypot(entry.position.x - sheet.x, entry.position.z - sheet.z) - BRAND_RULE.wallEntryInset) < 1e-8);
  assert.equal(pushOutOfSolids(entry.position.x, entry.position.z, .4, SOLID_GRID).hit, null);
}
assert.equal(REMADE_EVERBURN_JOBS.includes(definition.id), true);
const actualJob = createJob(definition);
const hud = (state, player = sites.hearth.position) => worldHudModel({
  worldJob: {definition, job: {...actualJob, stepState: state}}, player, onFoot: true,
});
assert.equal(hud({}).target.id, 'cold-forge');
assert.equal(hud({}).brand, null);
const hudState = {brandBriefed: true, brandsUsed: 1, brandSeconds: 45, lamps: {pump: true}};
const hudBefore = JSON.stringify(hudState);
assert.equal(hud(hudState, sites.lamps[1].position).target.id, 'tower');
assert.notEqual(hud(hudState, sites.lamps[0].position).target.id, 'pump');
assert.deepEqual(hud(hudState).brand, {value: 45, max: 90, out: false, brandsUsed: 1});
assert.equal(hud({...hudState, brandSeconds: 0}, sites.lamps[0].position).target.id, 'pump');
assert.equal(hud({...hudState, brandSeconds: 0}).brand.out, true);
assert.equal(hud({...hudState, townEnding: true}).line, BRAND_LINES.awake);
assert.equal(hud({...hudState, townEnding: true, theftStarted: true}).line, BRAND_LINES.thief);
assert.equal(hud({...hudState, townEnding: true}).target, null);
assert.equal(JSON.stringify(hudState), hudBefore, 'The HUD only reads job state.');
console.log('PASS Light the Town: real definition, clear wall entries, brand gauge and lamp guidance.');

// Slice 11.3: guidance reads every lamp, even before the player can see it.
const navigationWorld = {definition, job: {...actualJob, stepState: hudState},
  actors: [{id:'over-wall',brandAsh:true,x:sites.ashEntries[0].position.x,
    z:sites.ashEntries[0].position.z}]};
const navigationState = {status:'racing',onFoot:true,
  fighter:{...sites.lamps[1].position,yaw:Math.PI / 2},
  arena:{mode:'world-job',worldJob:navigationWorld}};
assert.deepEqual(footBrandDirection(navigationState),{name:'TOWER LAMP',distance:'0.0',atLamp:true,angle:-90});
navigationState.fighter = {...sites.hearth.position,yaw:0};
navigationWorld.job.stepState = {...hudState,brandSeconds:0};
assert.deepEqual(footBrandDirection(navigationState),{name:'THE HEARTH',distance:'0.0',atLamp:false,angle:0});
navigationState.fighter = {...sites.lamps[0].position,yaw:0};
assert.equal(footBrandDirection(navigationState).name,'PUMP LAMP');
// Slice 13: with the job's solids the arrow leads by the way that can be walked. Stepped out in the forge bay with the
// pump lamp the only dark one and the brand burning, it is found by an arrow that follows the shown way, with that walk's
// metres; without the solids (as above) it points straight, as before.
{
  const arrowGrid = createJobSolidGrid();
  arrowGrid.setBrandLamps(actualStep.places);
  const from = pushOutOfSolids(actualStep.carStart.x + 1.6, actualStep.carStart.z, .4, arrowGrid.movers,
    scablandsSurfaceHeightAt(actualStep.carStart.x + 1.6, actualStep.carStart.z));
  const walker = {x: from.x, y: 0, z: from.z, yaw: 0};
  const world = {...navigationWorld, solidGrid: arrowGrid, job: {...actualJob, stepState: {...hudState, lamps: {tower: true, mast: true}}}};
  const arrow = footBrandDirection({...navigationState, fighter: walker, arena: {mode: 'world-job', worldJob: world}});
  const shown = brandWaysFor(actualStep, arrowGrid.movers).aim(walker, 'pump');
  assert.equal(arrow.name, 'PUMP LAMP');
  assert.equal(arrow.distance, Math.round(shown.metres));
  assert.equal(arrow.angle, Math.round(Math.atan2(shown.x - walker.x, shown.z - walker.z) * 180 / Math.PI));
  const pump = actualStep.places[0].position, straight = Math.round(Math.atan2(pump.x - walker.x, pump.z - walker.z) * 180 / Math.PI);
  assert.notEqual(arrow.angle, straight, 'From the bay the straight line to the pump lamp is through the forge.');
}
navigationState.onFoot=false;
assert.equal(footBrandDirection(navigationState),null);
navigationState.onFoot=true;
navigationWorld.job.stepState=hudState;
const navigationBefore=JSON.stringify(navigationWorld);
const mapFrame=worldMapFrame({state:navigationState,course:null,model:hud(hudState),knowledge:null});
const townMap=brandTownMap(mapFrame,SMALL_MAP);
assert(townMap.view.scale >= 1,'The town uses metres rather than kilometres on the small map.');
assert.deepEqual(townMap.fires.map(fire=>[fire.id,fire.lit]),
  [['town-hearth',true],['pump',true],['tower',false],['mast',false]]);
assert.deepEqual(townMap.men.map(man=>man.id),['over-wall']);
for(const point of [...townMap.fires,...townMap.men]) {
  const at=toScreen(townMap.view,point.x,point.z);
  assert(at.x>0&&at.x<SMALL_MAP.width&&at.y>0&&at.y<SMALL_MAP.height);
}
assert.equal(JSON.stringify(navigationWorld),navigationBefore);
const mapLabels=[], mapFills=[];
const mapContext=new Proxy({
  measureText:text=>({width:String(text).length*7}),
  fillText:text=>mapLabels.push(text),
  fill(){mapFills.push(this.fillStyle);},
},{get:(object,key)=>key in object?object[key]:()=>{}});
drawSmallMap(mapContext,{...mapFrame,picture:{marks:landMarks()},
  knowledge:createKnowledge(),target:null});
for(const label of ['HEARTH','PUMP','TOWER','MAST']) assert(mapLabels.includes(label));
for(const colour of ['#ffbc72','#252e34','#ff683a']) assert(mapFills.includes(colour),
  'The map paints lit fires, dark fires and the man who has entered.');
navigationState.onFoot=false;
assert.equal(brandTownMap({...mapFrame,onFoot:false},SMALL_MAP),null);
console.log('PASS slice 11.3: named foot arrows and a town map with every fire and entered Ash Man.');

// Job 2.3: the drawing and temporary collision posts share their dimensions.
const lampGrid = createJobSolidGrid({near: () => []});
lampGrid.setBrandLamps(sites.lamps);
assert.equal(lampGrid.brandLamps.length, 3);
for (const [index, solid] of lampGrid.brandLamps.entries()) {
  const at = sites.lamps[index].position;
  assert.equal(solid.x, at.x);
  assert.equal(solid.z, at.z);
  assert.equal(solid.halfX, BRAND_RULE.postRadius);
  const pushed = pushOutOfSolids(at.x + .01, at.z, .4, lampGrid);
  assert.equal(pushed.hit.id, solid.id);
  assert(Math.hypot(pushed.x - at.x, pushed.z - at.z) >= BRAND_RULE.postRadius + .4 - 1e-8);
}
const lampView = createBrandLamps();
const lampWorldJob = {job: {...actualJob, stepState: {lamps: {pump: true}}}};
const lampStateBefore = JSON.stringify(lampWorldJob);
lampView.update(lampWorldJob);
assert.equal(lampView.group.visible, true);
assert.equal(lampView.group.children.length, 3);
for (const [index, lamp] of lampView.group.children.entries()) {
  assert.equal(lamp.position.y, sites.lamps[index].position.y);
  // Claude's drawn lamp (src/world/town-lamp-look.js) stands in place of the plain post and box.
  const [look, glow] = lamp.children;
  assert.ok(look.getObjectByName('Lamp post and lantern'), 'each lamp is the drawn town lamp');
  assert.equal(look.children.filter(child => child.name === 'Lantern pane').length, 4);
  assert.ok(TOWN_LAMP.footRadius <= lampGrid.brandLamps[index].halfX + .1, 'the foot of the lamp is no more than 0.1 m wider than its solid');
  assert.ok(Math.abs(glow.position.y - (TOWN_LAMP.postHeight + .12 - TOWN_LAMP.lanternDrop + TOWN_LAMP.lantern.tall / 2)) < 1e-6, 'the light is in the lantern');
  assert.equal(look.getObjectByName('Lamp flame').visible, index === 0, 'only a lit lamp shows its flame');
  assert.equal(glow.distance, BRAND_RULE.lanternLightRadius);
  assert.equal(glow.intensity > 0, index === 0);
}
lampWorldJob.job.stepState.lamps.pump = false;
lampView.update(lampWorldJob);
assert.equal(lampView.group.children[0].children[1].intensity, 0);
lampWorldJob.job.stepState.lamps.pump = true;
assert.equal(JSON.stringify(lampWorldJob), lampStateBefore);
lampView.update(null);
assert.equal(lampView.group.visible, false);
lampView.dispose();
assert.equal(lampView.group.children.length, 0);
console.log('PASS Light the Town: solid posts, grounded lanterns and readable lit state.');

// Job 2.1: the shipped figure is placed at the forge, grounded, facing the
// stop ring, solid to the fighter and absent in other jobs. Shared art survives.
assert.deepEqual(actualStep.auntie, sites.auntie);
const auntieAt = sites.auntie.position;
assert.equal(pushOutOfSolids(auntieAt.x, auntieAt.z, .45, SOLID_GRID).hit, null);
assert(Math.hypot(auntieAt.x - actualStep.meeting.position.x,
  auntieAt.z - actualStep.meeting.position.z) <= BRAND_RULE.meetingRadius);
lampGrid.setPeople([sites.auntie]);
assert.equal(pushOutOfSolids(auntieAt.x, auntieAt.z, .4, lampGrid).hit.id, sites.auntie.id);
const folk = new THREE.Group(), auntieSource = new THREE.Group();
auntieSource.name = 'auntie-solder_root';
auntieSource.position.set(-4.95, 0, 0);
const bone = new THREE.Bone();
const figure = new THREE.SkinnedMesh(new THREE.BoxGeometry(.5, 2, .4),
  new THREE.MeshStandardMaterial());
figure.position.y = 1;
figure.geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(
  new Array(figure.geometry.attributes.position.count * 4).fill(0), 4));
figure.geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(
  Array.from({length: figure.geometry.attributes.position.count * 4}, (_, i) => i % 4 === 0 ? 1 : 0), 4));
const dressed = new THREE.Group();
dressed.add(bone, figure);
figure.bind(new THREE.Skeleton([bone]));
const townRaider=new THREE.Group(); townRaider.name='ash-man-raider-1_root';
folk.add(auntieSource,townRaider);
const auntieView = createBrandAuntie();
auntieView.install(folk, dressed);
const townAuntie = folk.getObjectByName('Auntie Solder in Tin Town');
const auntieJob = {job: actualJob}, auntieBefore = JSON.stringify(auntieJob);
auntieView.update(auntieJob);
assert.equal(auntieView.group.visible, true);
assert.equal(auntieSource.visible, false, 'The folk stand-in is hidden.');
assert.equal(townAuntie.visible, false, 'Only the forge copy is visible during the job.');
assert.equal(auntieView.group.position.y, auntieAt.y);
const bounds = new THREE.Box3().setFromObject(auntieView.group);
assert(Math.abs(bounds.min.y - auntieAt.y) < 1e-6);
assert(Math.abs(bounds.max.y - bounds.min.y - BRAND_RULE.auntieHeight) < 1e-6);
const copy = auntieView.group.children[0];
const copiedBody = copy.children.find(node => node.isSkinnedMesh);
assert.notEqual(copiedBody.skeleton.bones[0], bone);
assert.equal(copiedBody.skeleton.bones[0].parent, copy);
assert.equal(copiedBody.geometry, figure.geometry, 'The shipped body is reused.');
assert.equal(JSON.stringify(auntieJob), auntieBefore);
auntieView.update(null);
assert.equal(auntieView.group.visible, false);
assert.equal(auntieSource.visible, false);
assert.equal(townAuntie.visible, true);
auntieView.update({night1: {}, job: {steps: [{id: 'hearth'}], stepIndex: 0}});
assert.equal(townAuntie.visible, false, 'Night 1 has Auntie Solder at the hearth as a story person, so the standing copy is not drawn.');
auntieView.update(null);
assert.equal(townAuntie.visible, true);
auntieView.update({peopleHarmTown:[{id:'auntie-solder'}],clockSec:1,
  fallenPeople:{'tin-town-folk-5':{knockedDown:true,fellAt:0}}});
assert.equal(townAuntie.visible,false,'the resident has her own live harm body');
assert.equal(townRaider.visible,true,'the hostile town prop stays visible for its solid and hit reaction');
assert.equal(townRaider.rotation.z,Math.PI/2);
auntieView.update(auntieJob);
let retiredGeometry = 0;
figure.geometry.addEventListener('dispose', () => retiredGeometry++);
auntieView.dispose();
assert.equal(retiredGeometry, 1, 'Town and forge share and release the dedicated model geometry once.');
assert.equal(auntieView.group.children.length, 0);
assert.equal(townAuntie.parent, null);
console.log('PASS Light the Town: grounded dressed figure, independent skeleton and solid Auntie.');

// Job 2.2: the load stays with the existing fighter, remains a dark stick
// after burnout, and casts light only while carried and burning.
const brandView = createCarriedBrand();
const brandState = {onFoot: true, fighter: {x: 10, y: 3, z: 20, yaw: 0, pitch: 0},
  arena: {mode: 'world-job', worldJob: {job: {...actualJob,
    stepState: {brandsUsed: 1, brandSeconds: 90}}}}};
const brandBefore = JSON.stringify(brandState);
brandView.update(brandState);
assert.equal(brandView.group.visible, true);
const [brandStick, brandFlame, brandLight] = brandView.group.children;
assert.equal(brandStick.geometry.parameters.height, BRAND_RULE.brandLength);
// Facing +z the left is +x: the brand is held on the left, leaving the Hand Flamer on the right (ASH-WAGON-FIXES: it
// was drawn on the right, over the flamer and the men walking in).
assert.deepEqual(brandView.group.position.toArray(), [10 + BRAND_RULE.brandHandSide,
  3 + BRAND_RULE.brandHandHeight, 20 + BRAND_RULE.brandHandForward]);
assert.equal(brandFlame.visible, true);
assert.equal(brandLight.intensity, BRAND_RULE.brandLightIntensity);
assert.equal(brandLight.distance, BRAND_RULE.brandLightRadius);
assert.equal(JSON.stringify(brandState), brandBefore, 'The load view only reads the fighter and job.');
Object.assign(brandState.arena.worldJob, {clockSec: 2.2, brandSwungAt: 2});
brandView.update(brandState);
assert(brandView.group.rotation.z > .9, 'An empty-air swing visibly sweeps the carried brand.');
assert(brandView.group.position.x < 10 + BRAND_RULE.brandHandSide, 'The swing carries it across the front, towards the right.');
brandState.arena.worldJob.clockSec = 2.5;
brandView.update(brandState);
assert.equal(Math.abs(brandView.group.rotation.z), 0, 'The brand returns to its carrying pose.');
brandView.update(brandState,()=>.8);
assert.ok(Math.abs(brandView.group.position.y-(3+BRAND_RULE.brandHandHeight+.8))<1e-8,'The carried fire follows the drawn fighter.');
brandState.fighter.yaw = Math.PI / 2;
brandView.update(brandState);
assert(Math.abs(brandView.group.position.x - (10 + BRAND_RULE.brandHandForward)) < 1e-8);
assert(Math.abs(brandView.group.position.z - (20 - BRAND_RULE.brandHandSide)) < 1e-8);
brandState.arena.worldJob.job.stepState.brandSeconds = 0;
brandView.update(brandState);
assert.equal(brandView.group.visible, true);
assert.equal(brandFlame.visible, false);
assert.equal(brandLight.intensity, 0);
for (const hidden of [
  {...brandState, onFoot: false},
  {...brandState, fighter: {...brandState.fighter, knockedDown: true}},
  {...brandState, arena: {mode: 'race'}},
  {...brandState, arena: {mode: 'world-job', worldJob: {job: {...actualJob, stepState: {}}}}},
  null,
]) {
  brandView.update(hidden);
  assert.equal(brandView.group.visible, false);
  assert.equal(brandLight.intensity, 0);
}
let disposedBrandParts = 0;
// The drawn flame is two tongues that share one shape and one material.
for (const part of [brandStick.geometry, brandStick.material, brandFlame.children[0].geometry, brandFlame.children[0].material])
  part.addEventListener('dispose', () => disposedBrandParts++);
brandView.dispose();
assert.equal(disposedBrandParts, 4);
assert.equal(brandView.group.children.length, 0);
console.log('PASS Light the Town: carried brand, flame, ground light, burnout and cleanup.');

// Job 2.4: opponents outside the rocket zones are drawn at the ordinary foot
// mover's positions. The warning follows the rule's second, including pauses.
const ashViewDrawing = createBrandAshView();
const drawingActor = {id: 'town-ash-1-0', brandAsh: true, footFightKind: 'ash-thrower',
  x: 10, y: 3, z: 20, yaw: 0};
const drawingFrom = {x: drawingActor.x, y: drawingActor.y, z: drawingActor.z};
const drawingWorld = {clockSec: 1, actors: [drawingActor, {...drawingActor, id: 'other', brandAsh: false}],
  job: {...actualJob, stepState: {brandAsh: {strikeCues: {}, men: {[drawingActor.id]: {
    kind: 'ash-thrower', health: FIGHT.kinds['ash-thrower'].health,
    ash: {from: drawingFrom, position: {x: 18, y: 4, z: 20}, remaining: 1, flightSeconds: 1},
  }}}}}};
const drawingBefore = JSON.stringify(drawingWorld);
ashViewDrawing.update(drawingWorld);
assert.equal(ashViewDrawing.group.visible, true);
assert.equal(ashViewDrawing.figures.group.visible, true);
assert.equal(ashViewDrawing.figures.meshes.plates.count, 12, 'Only the town opponent is drawn.');
const ashMatrix = new THREE.Matrix4();
ashViewDrawing.figures.meshes.plates.getMatrixAt(0, ashMatrix);
assert(Math.abs(ashMatrix.elements[12] - drawingActor.x) < 1e-6);
assert(Math.abs(ashMatrix.elements[13] - (drawingActor.y + 1.12)) < 1e-6);
const warningDrawing = ashViewDrawing.group.children[1];
const [ashMark] = warningDrawing.children;
const sacks = [];
ashViewDrawing.group.traverse(node => { if (node.name === 'Knotted ash sack') sacks.push(node); });
const thrownSack = sacks[0];
assert.equal(sacks.filter(node => node.visible).length, 1);
assert.equal(warningDrawing.visible, true);
assert(Math.abs(thrownSack.position.x - 10.35) < 1e-8);
assert(Math.abs(thrownSack.position.y - (3 + BRAND_RULE.ashReleaseHeight + .04)) < 1e-8);
assert(Math.abs(thrownSack.position.z - 19.55) < 1e-8);
assert.deepEqual(ashMark.position.toArray(), [18, 4 + BRAND_RULE.ashMarkLift, 20]);
const release = thrownSack.position.clone();
ashViewDrawing.update(drawingWorld, () => .8);
ashViewDrawing.figures.meshes.plates.getMatrixAt(0, ashMatrix);
assert(Math.abs(ashMatrix.elements[13] - (drawingActor.y + 1.12 + .8)) < 1e-6, 'The town fighter receives the ground correction.');
assert(Math.abs(thrownSack.position.y - (release.y + .8)) < 1e-8, 'The sack is lifted from its drawn release point.');
assert(Math.abs(ashMark.position.y - (4 + BRAND_RULE.ashMarkLift + .8)) < 1e-8, 'The warning lies on the drawn target ground.');
ashViewDrawing.update(drawingWorld);
assert.equal(ashMark.geometry.parameters.outerRadius * ashMark.scale.x, sack.radius);
assert(thrownSack.position.equals(release), 'A pause holds the throw.');
assert.equal(JSON.stringify(drawingWorld), drawingBefore, 'Drawing cannot change ash or fighters.');
const drawingThrow = drawingWorld.job.stepState.brandAsh.men[drawingActor.id];
drawingThrow.ash.remaining = .5;
ashViewDrawing.update(drawingWorld);
const halfway = thrownSack.position.clone();
assert(Math.abs(halfway.x - 14.175) < 1e-8);
// The merged sack eases its extra lift from .04 m to .12 m over the flight.
assert(Math.abs(halfway.y - ((3 + BRAND_RULE.ashReleaseHeight + 4) / 2 + BRAND_RULE.ashArcHeight + .08)) < 1e-8);
const secondActor = {...drawingActor, id: 'town-ash-1-1', x: 22};
drawingWorld.actors.push(secondActor);
drawingWorld.job.stepState.brandAsh.men[secondActor.id] = {...drawingThrow,
  ash: {...drawingThrow.ash, from: {x: secondActor.x, y: secondActor.y, z: secondActor.z}}};
Object.assign(drawingActor, {x: 12, knockedDown: true, fellAt: 0, flameAsh: {age: .1}});
ashViewDrawing.update(drawingWorld);
const stains = ashViewDrawing.group.getObjectByName('Town fight ground stains');
assert.equal(ashViewDrawing.figures.meshes.plates.count, 12, 'The flamed man leaves the roster while his sack is still in flight.');
assert(stains.children.every(stain => !stain.visible), 'Flamer ash leaves no brand-hit stain.');
assert.equal(sacks.filter(node => node.visible).length, 2, 'both throwers can have a visible sack at once');
assert(thrownSack.position.equals(halfway), 'the in-flight sack keeps its original release point');
delete drawingActor.flameAsh;
ashViewDrawing.update(drawingWorld);
assert(stains.children[0].visible, 'An Ash Man knocked down by the brand leaves the shared stain.');
drawingThrow.ash = null;
ashViewDrawing.update(drawingWorld);
assert.equal(warningDrawing.visible, false);
assert.equal(sacks.filter(node => node.visible).length, 1, 'The other sack stays in flight.');
drawingWorld.actors = [];
ashViewDrawing.update(drawingWorld);
assert.equal(ashViewDrawing.figures.group.visible, false, 'An empty roster leaves no figure.');
ashViewDrawing.update(null);
assert.equal(ashViewDrawing.group.visible, false);
let disposedAshParts = 0;
for (const part of [thrownSack.children[0].geometry, thrownSack.children[0].material, ashMark.geometry, ashMark.material])
  part.addEventListener('dispose', () => disposedAshParts++);
ashViewDrawing.dispose();
assert.equal(disposedAshParts, 4);
assert.equal(ashViewDrawing.group.children.length, 0);
console.log('PASS Light the Town: visible foot opponents, timed ash arc, landing warning and cleanup.');

// Job 2.7: the theft is visible only from the rule's fifth second. The runner
// follows clear ground toward the gate with the stolen bellows on his back.
const theftStep = {...actualStep, theftPath: sites.theftPath};
assert.equal(brandThiefPose(theftStep, {endingElapsed: 4.99}), null);
const theftStart = {theftStarted: true, endingElapsed: BRAND_RULE.theftAtSeconds};
const startPose = brandThiefPose(theftStep, theftStart);
assert.equal(startPose.x, sites.theftPath[0].position.x);
assert.equal(startPose.z, sites.theftPath[0].position.z);
const secondPose = brandThiefPose(theftStep, {...theftStart, endingElapsed: 6});
assert(Math.abs(Math.hypot(secondPose.x - startPose.x, secondPose.z - startPose.z) -
  BRAND_RULE.thiefRunMps) < 1e-8);
for (let index = 1; index < sites.theftPath.length; index++) {
  const a = sites.theftPath[index - 1].position, b = sites.theftPath[index].position;
  const samples = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 4);
  for (let sample = 0; sample <= samples; sample++) {
    const share = sample / samples;
    const x = a.x + (b.x - a.x) * share, z = a.z + (b.z - a.z) * share;
    assert.equal(pushOutOfSolids(x, z, .4, SOLID_GRID).hit, null,
      `The thief's route must clear the town's solids at ${x}, ${z}.`);
  }
}
const thiefView = createBrandThief();
const theftWorld = {job: {steps: [theftStep], stepIndex: 0, stepState: theftStart}};
const beforeTheftDraw = JSON.stringify(theftWorld);
thiefView.update(theftWorld);
assert.equal(thiefView.group.visible, true);
assert.equal(thiefView.figures.group.visible, true);
const theftLoad = thiefView.group.children[1];
assert.equal(theftLoad.geometry.parameters.width, BRAND_RULE.thiefLoadWidth);
assert.equal(theftLoad.position.y, scablandsSurfaceHeightAt(startPose.x, startPose.z) + BRAND_RULE.thiefLoadLift);
const loadPosition = theftLoad.position.clone();
thiefView.update(theftWorld,()=>.8);
assert.equal(thiefView.group.position.y,.8,'The runner and stolen load share the ground correction.');
assert.deepEqual(theftLoad.position,loadPosition,'The root correction keeps the load beside its runner.');
thiefView.update(theftWorld);
assert.deepEqual(theftLoad.position, loadPosition, 'A paused ending holds the runner still.');
assert.equal(JSON.stringify(theftWorld), beforeTheftDraw, 'The drawing cannot change the job.');
theftWorld.job.stepState = {...theftStart, endingElapsed: 6};
thiefView.update(theftWorld);
assert.notDeepEqual(theftLoad.position, loadPosition);
thiefView.update(null);
assert.equal(thiefView.group.visible, false);
let thiefPartsDisposed = 0;
theftLoad.geometry.addEventListener('dispose', () => thiefPartsDisposed++);
theftLoad.material.addEventListener('dispose', () => thiefPartsDisposed++);
thiefView.dispose();
assert.equal(thiefPartsDisposed, 2);
assert.equal(thiefView.group.children.length, 0);
console.log('PASS Light the Town: timed thief, clear route, carried bellows and cleanup.');

// Job 2.7: the completed rule result reaches the normal payment and screen.
// Profiles here are plain objects; this check never opens player storage.
for (const [brandsUsed, pay, sentence] of [
  [1, 100, 'You lit the town with one brand.'],
  [2, 70, 'You lit the town with two brands.'],
  [3, 50, 'You lit the town with 3 brands.'],
  [7, 50, 'You lit the town with 7 brands.'],
]) {
  const completed = stepOnFoot(actualStep, {
    brandBriefed: true, townEnding: true, endingElapsed: BRAND_RULE.endingSeconds,
    theftStarted: true, brandsUsed,
  }, {}, 0);
  assert.equal(completed.complete, true);
  const arrived = completed.events.find(event => event.type === 'brandArrived');
  assert.deepEqual(arrived, {type: 'brandArrived', brandsUsed, pay, sentence});
  const brandResult = {brandsUsed: arrived.brandsUsed, pay: arrived.pay, sentence: arrived.sentence};
  const finishedArena = {version: 1, venueId: 'scablands', mode: 'world-job', phase: 'over',
    participants: [{id: 'player', kind: 'player'}],
    result: {placings: ['player'], winnerId: 'player', reason: 'job-complete'},
    worldJob: {definition: actualJob, brandResult, job: {steps: actualJob.steps, stepIndex: actualJob.steps.length}}};
  for (const [difficulty, factor] of [['easy', 1], ['medium', 1.2], ['hard', 1.4]])
    assert.deepEqual(arenaReward(finishedArena, difficulty),
      {base: pay, placing: 0, wrecks: 0, factor, total: Math.round(pay * factor)});
  const profile = {credits: 123, kept: 'unchanged', wasteland: {
    version: 1, discoveredGate: true, scrap: 10, settledResults: [],
    territories: {kettle: {hold: 0, claimed: false}}, kept: 'unchanged',
  }};
  const beforeProfile = JSON.stringify(profile);
  const request = {runId: `town-${brandsUsed}`, ownerPlayerId: 'test-player',
    activePlayerId: 'test-player', cpuDifficulty: 'easy', arena: finishedArena};
  const paid = settleArenaResult(profile, request);
  assert.equal(paid.awarded, true);
  assert.equal(paid.scrapEarned, pay);
  assert.equal(paid.profile.wasteland.scrap, 10 + pay);
  assert.equal(paid.holdAdded, 0);
  assert.equal(JSON.stringify(profile), beforeProfile, 'Settlement leaves its input alone.');
  assert.deepEqual(Object.keys(paid.profile), Object.keys(profile));
  assert.deepEqual(Object.keys(paid.profile.wasteland), Object.keys(profile.wasteland));
  assert.equal(paid.profile.credits, 123);
  assert.equal(paid.profile.kept, 'unchanged');
  assert.equal(paid.profile.wasteland.kept, 'unchanged');
  const duplicate = settleArenaResult(paid.profile, request);
  assert.equal(duplicate.awarded, false);
  assert.equal(duplicate.profile, paid.profile);
  assert.equal(duplicate.scrapEarned, 0);
  const unfinishedArena = {...finishedArena, phase: 'active'};
  assert.equal(settleArenaResult(profile, {...request, arena: unfinishedArena}).awarded, false);
  const screen = arenaResultsScreen({arena: finishedArena},
    {metric: () => '', action: () => '', escapeHTML: String});
  assert.equal(screen.description.split(sentence).length - 1, 1);
  const lost = arenaResultsScreen({arena: {...finishedArena,
    result: {winnerId: 'raiders', reason: 'job-failed'}}},
  {metric: () => '', action: () => '', escapeHTML: String});
  assert.equal(lost.description.includes(sentence), false);
}
console.log('PASS Light the Town: brand payment, result sentence, unchanged save shape and one payment per run.');

// The smotherer still reaches each lamp from the selected wall entry and stops when down.
const {brandAshAim}=await import('../src/world/jobs/brand-sites.js');
const {stepMover,FOOT_GRADE}=await import('../src/world/scablands-movers.js');
for(const lamp of actualStep.places) {
  const grid=createJobSolidGrid();grid.setBrandLamps(actualStep.places);
  const view={onFoot:false,player:lamp,lamps:{[lamp.id]:true},brandSeconds:90,walkingGrid:grid.walking};
  let ash=stepBrandAsh(actualStep,{},view,0);
  const spawn=ash.requests.find(request=>request.type==='spawnBrandAsh');
  const actor={id:spawn.id,...spawn.from.position};
  let smothered=false;
  const tick=(flame=false)=>{
    ash=stepBrandAsh(actualStep,ash.state,{...view,ashMen:[{id:actor.id,position:{...actor}}],
      handFlamerHits:flame?[actor.id]:[]},.1);
    smothered ||= ash.smotheredLamps.includes(lamp.id);
    const move=ash.requests.find(request=>request.type==='moveBrandAsh'&&request.id===actor.id);
    if(move) {
      const goal=move.place.position??move.place;
      const target=brandAshAim(actor,goal,actualStep.ashEntries,grid.movers,{grade:FOOT_GRADE,exact:false});
      const distance=Math.hypot(target.x-actor.x,target.z-actor.z);
      const share=Math.min(1,FIGHT.kinds[spawn.kind].pace*.1/(distance||1));
      const to={x:actor.x+(target.x-actor.x)*share,z:actor.z+(target.z-actor.z)*share};
      Object.assign(actor,stepMover(actor,to,{radius:BRAND_RULE.ashRadiusMetres,grade:FOOT_GRADE,grid:grid.movers,height:actor.y}));
    }
  };
  for(let i=0;i<1200&&!smothered;i++)tick();
  assert(smothered,`${lamp.id}: the farthest-wall smotherer must reach the lamp through alleys`);
  assert(ash.state.men[actor.id].smotherSeconds===0,'smothering still uses the rule clock');
  for(let i=0;i<20;i++) tick(true);
  assert.equal(ash.state.men[actor.id].health, 0, lamp.id + ': the downed smotherer stays down');
  assert(!ash.requests.some(request => request.type === 'moveBrandAsh' && request.id === actor.id));
}
console.log('PASS Light the Town: pump, tower and far smotherers reach lamps through town solids with the existing foot mover.');

// Review cure: recovery uses the existing request handler and real town solids.
const {applyBrandRequest} = await import('../src/arena/modes/world-job.js');
for (const place of [sites.hearth, ...sites.lamps]) {
  const fighter = {s:0, maxHealth:100, respawns:0, knockedDown:true};
  const recoveryDuel = {state:{onFoot:true, fighter}, course:{nearest:()=>({s:0,lateral:0})}};
  applyBrandRequest(recoveryDuel, {solidGrid:lampGrid, job:{steps:[actualStep],stepIndex:0}},
    {type:'brandRecovery',place});
  const at=place.position;
  const radius=place===sites.hearth ? 3 : 2;
  assert(Math.hypot(fighter.x-at.x,fighter.z-at.z)<=radius+1e-8);
  assert.equal(pushOutOfSolids(fighter.x,fighter.z,.55,SOLID_GRID,fighter.y).hit,null);
  assert.equal(pushOutOfSolids(fighter.x,fighter.z,.55,lampGrid,fighter.y).hit,null);
  assert(Math.abs(fighter.yaw-Math.atan2(at.x-fighter.x,at.z-fighter.z))<1e-8);
  assert.equal(fighter.knockedDown,false);
}
console.log('PASS Light the Town: clear hearth and lamp recovery, facing the fire.');
{
  const {knockdownFighter} = await import('../src/onfoot.js');
  const {worldReturnNotice} = await import('../src/screen-hud.js');
  for (const cpuDifficulty of ['medium','easy']) {
    const game = new Duel({seed:1989, featureFlags:{'hidden-road':true,'story-everburn':true,'scablands-realism':true}});
    const s = game.state; s.wastelandGateDiscovered = true;
    assert(game.startArenaEvent({venueId:'scablands', mode:'world-job', car:'falcone_f42', seed:1989, cpuDifficulty, opponents:[], job:definition}));
    Object.assign(s,{countdown:0, status:'racing'});
    game.step(1/120); game.setInput({interact:true});
    for (let tick=0; tick<80; tick++) game.step(1/120);
    game.setInput({interact:false}); game.step(1/120);
    const f = s.fighter, rule = s.arena.worldJob.job.stepState, lamp = actualStep.places[0];
    if (cpuDifficulty === 'easy') { rule.lastLamp = lamp.id; rule.lamps[lamp.id] = true; }
    assert(knockdownFighter(f));
    const before = {x:f.x, z:f.z}, target = (cpuDifficulty === 'easy' ? lamp : actualStep.hearth).position;
    game.step(1/120);
    const notice = worldReturnNotice(s);
    assert.match(notice,cpuDifficulty === 'easy' ? /lamp/ : /hearth/);
    const readingTicks = Math.ceil(s.arena.worldJob.job.stepState.returnNotice.remaining*120);
    for (let tick=1; tick<readingTicks; tick++) {
      // The job's clock and ordinary three-second fighter clock both run in the real arena.
      assert.equal(worldReturnNotice(s), notice);
      assert(Math.hypot(f.x-before.x,f.z-before.z)<.01);
      game.step(1/120);
    }
    assert.equal(worldReturnNotice(s), notice);
    assert(Math.hypot(f.x-before.x,f.z-before.z)<.01);
    game.step(1/120);
    assert.equal(f.knockedDown, false);
    assert.equal(f.respawns, 1);
    assert(Math.hypot(f.x-target.x,f.z-target.z)<3.1);
    game.step(1/120);
    assert.equal(worldReturnNotice(s), '');
  }
}

// Two pairs approach the same point and cross paths, without player driving.
const {moveJobRaiders} = await import('../src/arena/modes/world-job.js');
const spacingActors = [
  {id:'a',brandAsh:true,x:-5,z:0}, {id:'b',brandAsh:true,x:5,z:0},
  {id:'c',brandAsh:true,x:0,z:-5}, {id:'d',brandAsh:true,x:0,z:5},
].map(actor => ({...actor,approachSpeed:BRAND_RULE.ashWalkMps}));
for (let frame=0;frame<120;frame++) {
  for (const actor of spacingActors) actor.approachTarget = {x:0,z:0};
  moveJobRaiders({course:{def:{scablands:false}}}, {actors:spacingActors}, 1/60);
  for (let a=0;a<spacingActors.length;a++) for(let b=a+1;b<spacingActors.length;b++)
    assert(Math.hypot(spacingActors[a].x-spacingActors[b].x,
      spacingActors[a].z-spacingActors[b].z)>=1.2, 'No two Ash Men may overlap at any step.');
}
console.log('PASS slice 11.5: separate wall entries and separation through converging steps.');

// The drawn town supplies valid separate entries for both groups, including
// the case where two lamps are already lit at the same rule step.
for (const lamp of sites.lamps) {
  const spawned = stepBrandAsh(actualStep, {}, {onFoot:true,
    fighter:{position:lamp.position}, lamps:{pump:true,tower:true}}, 0);
  const spawns = spawned.requests.filter(request => request.type === 'spawnBrandAsh');
  assert.equal(spawns.length,3);
  const second = spawns.slice(1).map(request => request.from.position);
  assert(Math.hypot(second[0].x-second[1].x,second[0].z-second[1].z)>=20);
  for (let a=0;a<spawns.length;a++) for (let b=a+1;b<spawns.length;b++) {
    const first=spawns[a].from.position, next=spawns[b].from.position;
    assert(Math.hypot(first.x-next.x,first.z-next.z)>=1.2);
  }
}
// A large time step must not let an Ash Man pass through a stationary one.
const crossing = [
  {brandAsh:true,x:-3,z:0,approachSpeed:6,approachTarget:{x:3,z:0}},
  {brandAsh:true,x:0,z:0},
];
moveJobRaiders({course:{def:{scablands:false}}}, {actors:crossing}, 1);
assert.equal(crossing[0].x,-3);
console.log('PASS slice 11.5: real town entries and no crossing through a stationary neighbour.');

// Review: opposing walkers must pass each other on the town's hand-set stretches (the thief's way from the forge to
// the gate; the stretches of the old walk to the far lamp went with that lamp). Normal and fleeing priority.
// Two men can now head for one lamp and back, so a straight approach to each lamp is checked as well (the review of
// slice 13): the first of sixteen directions round the lamp that is clear for a walker from 3 m to 15 m out.
const passingStretches = [];
for (let segment = 1; segment < actualStep.theftPath.length - 1; segment++)
  passingStretches.push([actualStep.theftPath[segment].position, actualStep.theftPath[segment + 1].position]);
for (const lamp of actualStep.places) {
  const clearAt = (x, z) => !pushOutOfSolids(x, z, .4, SOLID_GRID, scablandsSurfaceHeightAt(x, z)).hit;
  let approach = null;
  for (let turn = 0; turn < 16 && !approach; turn++) {
    const angle = turn * Math.PI / 8, ux = Math.sin(angle), uz = Math.cos(angle);
    let clearWalk = true;
    for (let metres = 3; metres <= 15 && clearWalk; metres += .25) clearWalk = clearAt(lamp.position.x + ux * metres, lamp.position.z + uz * metres);
    if (clearWalk) approach = [{x: lamp.position.x + ux * 15, z: lamp.position.z + uz * 15}, {x: lamp.position.x + ux * 3, z: lamp.position.z + uz * 3}];
  }
  assert(approach, `The ${lamp.id} lamp has a straight approach of 12 m.`);
  passingStretches.push(approach);
}
console.log(`Passing walkers: ${passingStretches.length} stretches.`);
for (const [start, end] of passingStretches) {
  const length = Math.hypot(end.x-start.x,end.z-start.z);
  const span = Math.min(10,length/3);
  const middle = {x:(start.x+end.x)/2,z:(start.z+end.z)/2};
  const ends = [-1,1].map(sign => ({x:middle.x+sign*(end.x-start.x)/length*span,
    z:middle.z+sign*(end.z-start.z)/length*span}));
  for (const fleeing of [false,true]) {
    const grid = createJobSolidGrid();
    grid.setBrandLamps(actualStep.places);
    const actors = ends.map((at,index) => ({id:index?'b':'a',brandAsh:true,...at,
      y:scablandsSurfaceHeightAt(at.x,at.z),approachSpeed:BRAND_RULE.ashWalkMps}));
    const world = {actors,solidGrid:grid,job:{stepState:{brandAsh:{men:{b:{fleeing}}}}}};
    const arrived = [false,false];
    for (let tick=0;tick<300 && !arrived.every(Boolean);tick++) {
      for (const [index,actor] of actors.entries()) {
        const goal = ends[1-index];
        arrived[index] ||= Math.hypot(actor.x-goal.x,actor.z-goal.z)<.5;
        actor.approachTarget = arrived[index] ? null :
          brandAshAim(actor,goal,actualStep.ashEntries,grid.movers,{grade:FOOT_GRADE,exact:false});
      }
      moveJobRaiders({course:{def:{scablands:true}}},world,.1);
      assert(Math.hypot(actors[0].x-actors[1].x,actors[0].z-actors[1].z)>=1.2);
      for (const actor of actors) {
        const clear = pushOutOfSolids(actor.x,actor.z,BRAND_RULE.ashRadiusMetres,grid.movers,actor.y);
        assert(Math.hypot(clear.x-actor.x,clear.z-actor.z)<1e-8,
          `Stretch ${passingStretches.findIndex(item => item[0] === start) + 1}: ${actor.id} must remain outside buildings.`);
      }
    }
    assert(arrived.every(Boolean),`Stretch ${passingStretches.findIndex(item => item[0] === start) + 1}: both men arrive within 30 seconds (fleeing ${fleeing}).`);
  }
}
console.log('PASS review: opposing Ash Men and a fleeing man pass through every town alley within 30 seconds.');
for (const [fleeing, yieldingFirst] of [[false,false],[false,true],[true,false],[true,true]]) {
  const actors = [{id:'a',brandAsh:true,x:0,z:-1,approachTarget:{x:0,z:5}},
    {id:'b',brandAsh:true,x:0,z:1,approachTarget:{x:0,z:-5}}]
    .map(actor => ({...actor,approachSpeed:BRAND_RULE.ashWalkMps}));
  // Neither actor order may choose who has the way.
  if (yieldingFirst !== fleeing) actors.reverse();
  moveJobRaiders({course:{def:{scablands:false}}},{actors,
    job:{stepState:{brandAsh:{men:{b:{fleeing}}}}}},.3);
  const yielding = actors.find(actor => actor.id === (fleeing?'a':'b'));
  const winner = actors.find(actor => actor.id === (fleeing?'b':'a'));
  assert.equal(winner.x,0,'The man with the way keeps his line.');
  assert(fleeing ? yielding.x>0 : yielding.x<0,'The other man tries 60 degrees right first.');
}
console.log('PASS review: lower ids keep the way, fleeing takes priority, and the first free step is right.');
for (const blockLeft of [false,true]) {
  const yielding = {id:'b',brandAsh:true,x:0,z:-1.4,approachSpeed:BRAND_RULE.ashWalkMps,
    approachTarget:{x:0,z:10}};
  const actors = [yielding,{id:'a',brandAsh:true,x:0,z:0},
    {id:'c',brandAsh:true,x:1.4,z:-1.4}];
  if (blockLeft) actors.push({id:'d',brandAsh:true,x:-1.4,z:-1.4});
  moveJobRaiders({course:{def:{scablands:false}}},{actors},.1);
  if (blockLeft) {
    assert.equal(yielding.x,0);
    assert.equal(yielding.z,-1.4-BRAND_RULE.ashWalkMps*.1/2,'Both sides blocked: half a step back.');
  } else {
    assert(yielding.x<0,'Right blocked: take the free left step.');
    assert(yielding.z>-1.4,'The left step is forward, before trying back.');
  }
  for (const other of actors.slice(1)) assert(Math.hypot(yielding.x-other.x,yielding.z-other.z)>=1.2);
}
console.log('PASS review: a blocked right step tries left, then half a step back, keeping 1.2 metres.');
