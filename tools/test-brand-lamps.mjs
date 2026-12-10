// BRAND-LAMPS: the drawings of Light the Town's rule files, kept after the Everburn's six hand-built jobs were removed:
// the lamps and their solid posts, Auntie Solder's figure, the carried brand, the Ash Men and their sacks, and the thief.
// Five Cold Nights and the gas run still draw these. Taken from the old Job 2 suite (tools/test-everburn-job2.mjs, last at
// commit 254847239^). The rules themselves are in test-brand-rules.mjs. Memory only: no save is read or written.
import nodeAssert from 'node:assert/strict';
import * as THREE from 'three';
import {BRAND_RULE, BRAND_LINES, brandThiefPose} from '../src/world/jobs/brand-rule.js';
import {FOOT_FIGHT_RULE as FIGHT} from '../src/world/jobs/foot-fight-rule.js';
import {createJob} from '../src/world/jobs/job-engine.js';
import {brandSites} from '../src/world/jobs/brand-sites.js';
import {SOLID_GRID, pushOutOfSolids, createJobSolidGrid} from '../src/world/scablands-solids.js';
import {scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';
import {LAND} from '../src/world/scablands-names.js';
import {createBrandLamps} from '../src/world/brand-lamps.js';
import {TOWN_LAMP} from '../src/world/town-lamp-look.js';
import {createBrandAuntie} from '../src/world/brand-auntie.js';
import {createCarriedBrand} from '../src/world/brand-carried.js';
import {createBrandAshView} from '../src/world/brand-ash-view.js';
import {createBrandThief} from '../src/world/brand-thief.js';

// Every assert in this file is counted and reported at the end.
let checks = 0;
const assert = new Proxy(nodeAssert, {
  apply: (target, _this, args) => { checks++; return target(...args); },
  get: (target, key) => typeof target[key] === 'function' ? (...args) => { checks++; return target[key](...args); } : target[key],
});

// The same small fixture as test-brand-rules.mjs: one on-foot step built from the town's real sites.
const sites = brandSites();
const forge = Object.freeze({id: 'cold-forge', position: Object.freeze({x: LAND.at('tin-town', 25, 14).x, y: 0, z: LAND.at('tin-town', 25, 14).z}), radius: 8});
const actualStep = Object.freeze({kind: 'onfoot', what: 'Carry the brand to a dark lamp.', brand: true, townEnding: true,
  meeting: forge, auntie: sites.auntie, hearth: sites.hearth, places: sites.lamps, ashEntries: sites.ashEntries,
  hearthFront: sites.hearthFront, theftPath: sites.theftPath,
  carStart: Object.freeze({x: forge.position.x, z: forge.position.z, heading: Math.atan2(sites.hearth.position.x - forge.position.x, sites.hearth.position.z - forge.position.z)}),
  lentWeapon: 'cinders-hand-flamer', requiresExit: true});
const definition = Object.freeze({id: 'brand-rules-check', name: 'Light the Town', kind: 'on-foot',
  captions: Object.freeze(Object.fromEntries(Object.entries(BRAND_LINES).map(([id, text]) => [`brand.${id}`, text]))),
  easy: Object.freeze({knockedDownRecovery: 'last-marker'}), steps: [actualStep]});
const actualJob = createJob(definition);
// The sack's numbers, as the foot-fight rule gives them.
const sack = FIGHT.kinds['ash-thrower'].throws;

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

console.log(`test-brand-lamps: ${checks} checks passed`);
