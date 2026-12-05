import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createOnFootFigures, MAX_FIGHTER_FIGURES} from '../src/onfoot-figures.js';
import {createCombatScene} from '../src/combat-scene.js';

import {createBrandAshView} from '../src/world/brand-ash-view.js';

const figures = createOnFootFigures();
const meshes = Object.values(figures.meshes);
const fighter = (index = 0) => ({x: index * 3, y: 2, z: 20,
  yaw: 0, steps: 0, airHeight: 0, knockedDown: false});
const local = fighter(11);
const roster = [...Array.from({length: 11}, (_, index) => ({fighter: fighter(index)})),
  {fighter: local, local: true}];
const position = (mesh, index) => {
  const matrix = new THREE.Matrix4(), point = new THREE.Vector3();
  mesh.getMatrixAt(index, matrix);
  return point.setFromMatrixPosition(matrix);
};

assert.equal(MAX_FIGHTER_FIGURES, 12);
assert.equal(figures.update(roster, {active: true}), 12);
assert.equal(figures.drawCallBudget, 4);
assert.ok(meshes.every(mesh => mesh.isInstancedMesh && mesh.count <= mesh.instanceMatrix.count));
assert.ok(meshes.length <= 16, 'twelve fighters stay below the draw-call ceiling');
assert.ok(Math.abs(position(figures.meshes.joints, 11 * 5).y - 3.56) < .01,
  'standing head follows the fighter ground position');

const nearEye = new THREE.PerspectiveCamera();
nearEye.position.set(local.x, local.y + 1.62, local.z);
for (const mesh of meshes) {
  mesh.onBeforeRender(null, null, nearEye);
  assert.equal(mesh.count, 11 * (mesh.instanceMatrix.count / 12),
    'first-person camera omits only the local fighter');
}
nearEye.position.set(local.x + 4, local.y + 1.62, local.z);
for (const mesh of meshes) {
  mesh.onBeforeRender(null, null, nearEye);
  assert.equal(mesh.count, mesh.instanceMatrix.count,
    'distant mirror or photo camera retains all twelve figures');
}

figures.update(roster,{active:true,drawnShift:()=>.8});
nearEye.position.set(local.x,local.y+1.62+.8,local.z);
for(const mesh of meshes){
  mesh.onBeforeRender(null,null,nearEye);
  assert.equal(mesh.count,11*(mesh.instanceMatrix.count/12),'The shifted eye omits only the local fallback fighter.');
}

local.y += 1.1; local.airHeight = 1.1;
figures.update(roster, {active: true});
assert.ok(Math.abs(position(figures.meshes.joints, 11 * 5).y - 4.66) < .01,
  'jump moves the complete figure with the fighter');
local.y = 2; local.airHeight = 0; local.yaw = Math.PI / 2;
figures.update(roster, {active: true});
assert.ok(position(figures.meshes.plates, 11 * 12 + 4).x < local.x - .2,
  'backpack turns with fighter yaw');
local.knockedDown = true;
figures.update(roster, {active: true});
assert.ok(position(figures.meshes.joints, 11 * 5).y < local.y + .7,
  'knockdown lays the helmet close to the ground');

// The gate poses use travel and the fight clock, including two paints of a paused step.
const foe = fighter(), lampPose = {gait: .29, fall: 0, strike: 0};
const draw = () => figures.update([{fighter: foe, lampPose}], {active: true});
draw();
const boot = position(figures.meshes.plates, 6);
assert(boot.z > foe.z + .35);
draw();
assert.deepEqual(position(figures.meshes.plates, 6), boot);
const idleHand = position(figures.meshes.plates, 8);
lampPose.strike = .85; draw();
assert(position(figures.meshes.plates, 8).y > idleHand.y + .5);
lampPose.strike = 0;
lampPose.burner = {x: foe.x + .49, y: 5, z: foe.z}; lampPose.climb = 1; draw();
for (const i of [7, 8]) assert(position(figures.meshes.plates, i).distanceTo(
  new THREE.Vector3().copy(lampPose.burner)) < .2, 'both gloves cover the lantern');
const left = position(figures.meshes.plates, 7), right = position(figures.meshes.plates, 8);
lampPose.strike = .85; draw();
assert.deepEqual(position(figures.meshes.plates, 7), left, 'one hand stays over the light');
assert(position(figures.meshes.plates, 8).distanceTo(right) > .45, 'the other hand draws back for the strike');

for (const [kind, stepId, road] of [['night-2-scout', 'scout', false], ['night-2-pursuer', 'chase', false],
  ['night-2-wash-crew', 'wash-fight', true]]) {
  const view = createBrandAshView({road});
  const actor = {...fighter(), id: kind, footFightKind: kind, brandAsh: !road, riderCrew: road,
    walkedMetres: .36, walkedAt: 2};
  const man = {kind, health: 40, strike: null};
  const world = {actors: [actor], clockSec: 2, job: {steps: [{id: stepId}], stepIndex: 0, stepState: {}},
    night2: {footFight: {men: {[kind]: man}}}, riderFight: road ? {} : null};
  const draw = () => view.update(world);
  draw();
  const plates = view.figures.meshes.plates, hand = position(plates, 8);
  assert(position(plates, 6).z > actor.z + .35, kind + ' takes a visible stride');
  man.strike = .01; draw();
  assert(position(plates, 8).y > hand.y + .5, kind + ' draws back to strike');
  Object.assign(actor, {knockedDown: true, fellAt: 2}); world.clockSec = 2.6; draw();
  assert(position(view.figures.meshes.joints, 0).y < actor.y + .5, kind + ' lies flat');
  const stain = view.group.getObjectByName('Small ground stain 1');
  assert(stain?.visible && stain.scale.x < .6, kind + ' leaves a small pool');
  actor.flameAsh = {age: .6}; draw();
  assert(!stain.visible && plates.count === 0, kind + ' leaves neither a second body nor a pool after the flamer');
  view.dispose();
}

figures.update(roster, {active: false});
assert.equal(figures.group.visible, false);
assert.ok(meshes.every(mesh => mesh.count === 0), 'flag-off and ordinary races draw no figures');
figures.dispose();
const scene=createCombatScene();
const duel={state:{status:'racing',mode:'wasteland',onFoot:true,fighter:local,
  combat:{pickups:[],projectiles:[],bursts:[]},opponents:[]},
  featureFlags:{enabled:()=>false}};
scene.update(duel);
assert.equal(scene.onFootFigures.group.visible,false,
  'the scene hook keeps the local figure hidden with the feature switch off');
duel.state.mode='duel';scene.update(duel);
assert.equal(scene.onFootFigures.group.visible,false,
  'ordinary race mode never shows a fighter figure');
scene.dispose();
console.log('On-foot figures: twelve pooled poses, jump, yaw, knockdown, first-person hide and four draw calls pass.');
