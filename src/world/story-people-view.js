import {shadePhotographedBody} from '../photographed-body.js';
import {NIGHT_1_DINER, NIGHT_1_SITES} from './jobs/night-1.js';
// Only the world job moves a person's feet across the land. Gaze, weight,
// breathing, gestures and the point above the head belong to the presentation.
import * as THREE from 'three';
import {footFallProgress, friendlyFlinch} from './jobs/foot-fight-rule.js';
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js';
import {clone as cloneSkin} from 'three/addons/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {disposeFigureAsset} from '../rigged-fighter.js';
import {createHandcartView, createCampStool} from './handcart-view.js';
import {HANDCART, STORY_FIGURES, TIN_TASKS, attendTo} from './jobs/story-people.js';
import {allowsCastBody, bodyIdFor, CAST_BODIES, NIGHT_2_BODIES, STORY_SOURCES} from './cast.js';

const {walkers: WALKERS, folk: FOLK, tin: TIN_PEOPLE,
  'open-figures-2': OPEN_FIGURES_2} = STORY_SOURCES;
const rotation = new THREE.Quaternion(), legLine = new THREE.Quaternion(), angles = new THREE.Euler(0, 0, 0, 'YXZ');
const foot = new THREE.Vector3(), up = new THREE.Vector3();
const EMPTY = Object.freeze([]);
const SIDES = Object.freeze([['L', -1], ['R', 1]]);
const tinCast = new Set(Object.keys(TIN_TASKS));
// The walk (PEOPLE-REBUILD-NIGHT-2, "The walk's foot slide"). Each leg spends `stance` of a cycle on the ground and
// the rest swinging forward. On the ground its foot lies from `reach` (radians of thigh) ahead of the hip to `reach`
// behind it, moving back exactly as fast as the body moves on, so the planted foot keeps still: the cycle's length is
// what that foot covers, from the person's own leg length (hip to ankle). The walking legs also keep their line while
// the hips turn and rock. A sine swing at a fixed share of the height left the planted feet sliding 25 cm for each
// metre on Wim; now about 2 to 3.5 cm. Running keeps its sine for now.
const WALK = Object.freeze({reach: .46, stance: .55, knee: .75, kneeLift: .5, toe: .19});
const carrying = new Set(['haul-sack', 'carry-bucket']);
// A rebuilt body with two levels (Wim and the walkers) draws its lighter level beyond this distance from the player's
// eye, as the town's crowd sees the walkers (PEOPLE-REBUILD-NIGHT-2, Claude's list, "The crowd").
export const FAR_LEVEL_METRES = 12;
// People and the handcart they push stand on the drawn surface itself, the ground or a road's ribbon
// (src/world/scablands-drawn-feet.js). A scene's shift that does not know the option ignores it.
const ON_FOOT = Object.freeze({standOnDrawnSurface: true});
// A seat on a rig stands with the rig, which keeps the ground's own footing: Old Smoke on his furnace's step sat 8.7 cm
// above it once people stood on the road's ribbon and the rig did not (QA-FURNACE-SEAT).
const RIG_SEATS = new Set(['furnace-step']);

// The body a person is drawn with: anyone who borrows a rebuilt Night 2 figure keeps its old drawing (bodyIdFor in
// src/world/cast.js).
function drawnBody(person) {
  const body = bodyIdFor(person.id, person.figure ?? person.id);
  if (!allowsCastBody(person.id, body)) throw new Error(person.id + ' has an unlisted body: ' + body);
  return CAST_BODIES[body];
}

function sourceFor(person) {
  return trialSource(person) ?? drawnBody(person).source;
}

// PEOPLE-TRIAL: only the camera stand names a trial body on a person. No job, save or screen sets `trialBody`. A body
// built for trial comes from the trial folder, and a rebuilt Night 2 body from the game's own, so the stand can show a
// walker's body in any mix of face and shade (the crowd row).
const REBUILT = new Set(Object.values(NIGHT_2_BODIES));
function trialSource(person) {
  if (!person.trialBody) return null;
  if (!/^[a-z0-9-]+$/.test(person.trialBody)) throw new Error('Not a trial body: ' + person.trialBody);
  const folder = REBUILT.has(person.trialBody) ? 'people/' : 'trial/';
  return '/assets/models/wasteland/' + folder + person.trialBody + '.glb';
}

// PEOPLE-REBUILD-NIGHT-2, "How a walker body carries two heads and two coats". Two walkers share each body: which
// body each walker wears, which of its two faces (0 the first, 1 the second) and which shade of its outer garment.
// The head and the shade are taken separately, so all four mixes of one body can be drawn. A walker wears her look in
// the game, and on the camera stand while it names her body.
export const WALKER_LOOKS = Object.freeze({
  'walker-1': Object.freeze({body: 'walker-1', head: 0, shade: 0}),
  'walker-5': Object.freeze({body: 'walker-1', head: 1, shade: 1}),
  'walker-2': Object.freeze({body: 'walker-2', head: 0, shade: 0}),
  'walker-6': Object.freeze({body: 'walker-2', head: 1, shade: 1}),
  'walker-3': Object.freeze({body: 'walker-3', head: 0, shade: 0}),
  'walker-7': Object.freeze({body: 'walker-3', head: 1, shade: 1}),
  'walker-4': Object.freeze({body: 'walker-4', head: 0, shade: 0}),
  'walker-8': Object.freeze({body: 'walker-4', head: 1, shade: 1}),
});
// Each body's second shade of its outer garment, multiplying the photographed cloth: another undyed tone, a clear step
// lighter or darker than the first, never a dyed colour. Body 1's brown coat and body 2's oatmeal tabard both become
// peat brown (body 1's lighter oatmeal shade did not tell walkers 1 and 5 apart at talk distance by day).
export const WALKER_SHADES = Object.freeze({
  'walker-1': Object.freeze([.58, .5, .42]),
  'walker-2': Object.freeze([.52, .46, .4]),
  // Body 3's tan canvas vest becomes a darker grey-brown dun; body 4's long dark smock, too dark to step darker,
  // becomes a light fawn (round 1's [1.7, 1.6, 1.35] barely split from the first smock at 13 m: now lighter still,
  // and less red and yellow, so it stays undyed; at [2, 1.95, 1.8] her pale shawl turned a clean cream).
  'walker-3': Object.freeze([.6, .58, .56]),
  'walker-4': Object.freeze([1.85, 1.8, 1.7]),
});

// The camera stand may ask for another mix of a walker's head and shade (`trialLook`); no job, save or screen sets it.
function walkerLook(person, drawn) {
  const look = person.trialBody ? WALKER_LOOKS[person.figure ?? person.id] : WALKER_LOOKS[drawn.look];
  if (!look || person.trialBody && look.body !== person.trialBody) return null;
  return person.trialLook ? {...look, ...person.trialLook} : look;
}

// The body's shape is copied once for each look and shared by everyone who wears it: the second face's picture
// positions take the first's place when the look asks for the second head, and only the points marked as the outer
// garment take the second shade.
function wearLook(mesh, look, looks, source) {
  const key = source + '|' + look.head + '|' + look.shade;
  let worn = looks.get(key);
  if (!worn) {
    const geometry = mesh.geometry.clone();
    const second = geometry.getAttribute('uv1'), marks = geometry.getAttribute('_garment');
    if (!second || !marks) throw new Error('A walker body without its second face or garment mark: ' + source);
    if (look.head) geometry.setAttribute('uv', second.clone());
    const tone = look.shade ? WALKER_SHADES[look.body] : [1, 1, 1];
    const colours = new Float32Array(marks.count * 3).fill(1);
    for (let i = 0; i < marks.count; i++) if (marks.getX(i) > .5) colours.set(tone, i * 3);
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    const material = mesh.material.clone();
    material.onBeforeCompile = mesh.material.onBeforeCompile;
    material.vertexColors = true;
    worn = {geometry, material};
    looks.set(key, worn);
  }
  mesh.geometry = worn.geometry;
  mesh.material = worn.material;
}

function poseBone(joint, pitch = 0, yaw = 0, roll = 0, under = null) {
  // Gestures are authored about the standing figure's axes. In these rigs a
  // thigh bone points down and the opposite arm's bind axes are mirrored.
  // `under` turns first, ahead of the gesture: the undoing of a parent's turn.
  rotation.setFromEuler(angles.set(pitch, yaw, roll));
  if (under) rotation.premultiply(under);
  joint.bone.quaternion.copy(joint.inverse).multiply(rotation).multiply(joint.parent).multiply(joint.rest);
}

// The stock folk kit joins each person's goggles, apron and shoulder plates
// into a rigid outfit. Bind the pieces where they are worn so the glasses
// follow the head and the split coat bends when the wearer sits.
function bindClothing(model, body, joint, owned) {
  const garments = [];
  model.traverse(node => { if (node.isMesh && !node.isSkinnedMesh) garments.push(node); });
  const bounds = new THREE.Box3().setFromObject(body, true);
  const height = bounds.max.y - bounds.min.y;
  const transform = new THREE.Matrix4(), normalMatrix = new THREE.Matrix3(), n = new THREE.Vector3();
  const fromBind = body.skeleton.bones.map((bone, index) => new THREE.Matrix4()
    .multiplyMatrices(body.matrixWorld, body.bindMatrixInverse)
    .multiply(bone.matrixWorld).multiply(body.skeleton.boneInverses[index]).multiply(body.bindMatrix));
  const localScale = new THREE.Vector3(), inverse = new THREE.Matrix4();
  for (const garment of garments) {
    const box = new THREE.Box3().setFromObject(garment,true);
    const tall = box.max.y-box.min.y > .26*height;
    const size = garment.getWorldScale(localScale);
    // The old apron is a box with corners only. Add rows of vertices to let
    // the leather lie across the lap and hang down over the shins.
    const geom = tall
      ? new TessellateModifier(.12/Math.max(size.x,size.y,size.z),6).modify(garment.geometry)
      : garment.geometry.clone();
    const points = geom.getAttribute('position'), normals = geom.getAttribute('normal');
    const indices = new Uint16Array(points.count * 4);
    const weights = new Float32Array(points.count * 4);
    for (let i = 0; i < points.count; i++) {
      up.fromBufferAttribute(points, i).applyMatrix4(garment.matrixWorld);
      const h = (up.y - bounds.min.y) / height, side = up.x < 0 ? 'L' : 'R';
      let a='chest', b='chest', mix = 0;
      if (h>.86) a=b='head';
      else if (h<.39) {a='shin'+side; b='thigh'+side; mix=THREE.MathUtils.smoothstep(h,.25,.39);}
      else if (h<.57) {a='thigh'+side; b='pelvis'; mix=THREE.MathUtils.smoothstep(h,.43,.57);}
      else if (h<.67) {a='pelvis'; b='chest'; mix=THREE.MathUtils.smoothstep(h,.57,.67);}
      const first = joint[a].index, second = joint[b].index;
      // The folk kit carries its original line-up in the bind matrices. Undo
      // the complete weighted bind transform at this garment point.
      for (let element=0;element<16;element++) inverse.elements[element] =
        (1-mix)*fromBind[first].elements[element]+mix*fromBind[second].elements[element];
      inverse.invert();
      up.applyMatrix4(inverse);
      points.setXYZ(i, up.x, up.y, up.z);
      if (normals) {
        transform.multiplyMatrices(inverse, garment.matrixWorld);
        n.fromBufferAttribute(normals, i).applyNormalMatrix(normalMatrix.getNormalMatrix(transform));
        normals.setXYZ(i, n.x, n.y, n.z);
      }
      indices[i*4]=first; weights[i*4]=1-mix;
      indices[i*4+1]=second; weights[i*4+1]=mix;
    }
    geom.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(indices, 4));
    geom.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
    const bound = new THREE.SkinnedMesh(geom, garment.material);
    bound.name = garment.name;
    bound.frustumCulled = false;
    bound.bind(body.skeleton, body.bindMatrix);
    bound.position.copy(body.position);
    bound.quaternion.copy(body.quaternion);
    bound.scale.copy(body.scale);
    body.parent.add(bound);
    garment.removeFromParent();
    owned.push(geom);
  }
}

// Sample the actual boot hull in directions reached by the gait. An ankle
// alone sits at the same height when a swinging toe has gone into the ground.
function soleVertices(body, floor, height) {
  const best = [new Map(), new Map()];
  const directions = [[0,0],[0,-3],[0,-1],[0,1],[0,3],[-1,0],[1,0]];
  for (let i = 0; i < body.geometry.attributes.position.count; i++) {
    body.getVertexPosition(i, foot).applyMatrix4(body.matrixWorld);
    if (foot.y > floor + height * .16) continue;
    const side = best[Number(foot.x > 0)];
    for (const [j, [x,z]] of directions.entries()) {
      const score = foot.y + x * foot.x + z * foot.z;
      if (!side.has(j) || score < side.get(j).score) side.set(j, {index:i, score});
    }
  }
  return [...new Set(best.flatMap(side => [...side.values()].map(point => point.index)))];
}

// `drawn`: the body from the cast list (drawnBody). `level`: the camera stand may ask for one level of a body with two
// (`trialLevel`, 'far' for the one the town's crowd sees); a trial body otherwise draws its near level. In the game a
// body with two levels keeps both, and the view shows the far one beyond FAR_LEVEL_METRES.
function makeFigure(id, asset, drawn, trial = null, level = trial ? 'near' : null) {
  const profile = STORY_FIGURES[id];
  const {source, node: bodyNode} = trial ? {source: trial, node: null} : drawn;
  const piece = source === FOLK ? asset.scene.getObjectByName(bodyNode) : asset.scene;
  if (!piece) throw new Error('Story cast is missing ' + id);
  const model = cloneSkin(piece);
  shadePhotographedBody(model, !source.startsWith(STORY_SOURCES.people));
  model.position.set(0, 0, 0);
  const removed = [];
  const props = [];
  let body, far = null;
  model.traverse(node => {
    if (source === TIN_PEOPLE && node.isMesh && !node.isSkinnedMesh) {
      const [owner, action] = node.name.split('_');
      if (owner !== id) removed.push(node);
      else if (action !== 'wear') props.push({node, action});
    }
    if (!node.isSkinnedMesh) return;
    const lighter = node.userData?.lod === 'far' || node.name.includes('-far');
    if (((source === WALKERS || source === TIN_PEOPLE || source === OPEN_FIGURES_2) && node.name !== bodyNode) ||
        (!trial && source.startsWith(STORY_SOURCES.crew) && lighter) || (level && lighter !== (level === 'far')))
      removed.push(node);
    else if (lighter && !level) far = node;
    else body = node;
  });
  for (const mesh of removed) { mesh.removeFromParent(); mesh.skeleton?.dispose(); }
  if (!body) throw new Error('Story cast has no bound body for ' + id);
  // Loose task implements live in the same GLB. Fit only the dressed body to its profile.
  const looseTools = {};
  if (source === OPEN_FIGURES_2) {
    for (const node of [...model.children]) {
      if (!node.name.startsWith('implement-')) continue;
      node.removeFromParent();
      looseTools[node.name.slice(10)] = node;
      node.visible = false;
    }
  }
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(source === TIN_PEOPLE ? body : model, true);
  const height = bounds.max.y - bounds.min.y;
  const scale = profile.height / height;
  model.scale.multiplyScalar(scale);
  // A rebuilt body, on the camera stand or from `people/`, is measured from its person's photographs and keeps its own
  // width; the cast list's width was set for the old shared bodies and widens only them.
  if (!trial && !source.startsWith(STORY_SOURCES.people)) model.scale.x *= profile.width;
  model.position.y -= bounds.min.y * scale;
  const root = new THREE.Group();
  root.name = 'story-person-' + id;
  root.add(model);
  root.updateMatrixWorld(true);
  const joints = {};
  for (const [index, bone] of body.skeleton.bones.entries()) {
    const name = bone.name.replace(/_\d+$/, '').replace(/\./g, '');
    const parent = bone.parent.getWorldQuaternion(new THREE.Quaternion());
    joints[name] = {bone, index, rest: bone.quaternion.clone(), parent, inverse: parent.clone().invert()};
  }
  const owned = [];
  if (source === FOLK) bindClothing(model, body, joints, owned);
  if (id === 'odessa') fitForgeTools(joints, props, owned);
  model.traverse(node => {
    if (!node.isMesh) return;
    node.castShadow = node.receiveShadow = true;
    node.frustumCulled = false; // the bounded actor root handles distance culling
  });
  const anchor = new THREE.Object3D();
  anchor.name = 'story-bubble-' + id;
  joints.head.bone.add(anchor);
  anchor.position.copy(joints.head.bone.worldToLocal(up.set(0, profile.height + (id === 'dot' ? 0 : .12), 0)));
  const soles = soleVertices(body, 0, profile.height);
  // Hip to ankle, measured on this body as it stands: a straight leg swings its ankle, and the flat foot under it, on
  // this radius, and the walk's stride is drawn from it.
  const hipToAnkle = side =>
    joints['thigh' + side].bone.getWorldPosition(up).y - joints['foot' + side].bone.getWorldPosition(up).y;
  const leg = (hipToAnkle('L') + hipToAnkle('R')) / 2;
  const work = source === OPEN_FIGURES_2 ? prepareWorkKit(root, body, joints, looseTools, id) : null;
  return {root, model, joints, body, far, owned, soles, props, work, routineProp: null, leg,
    baseY:model.position.y, facing: {yaw:0, headYaw:0},
    first:true, seated:0, asleep:0, armReach:0};
}

// Set the shafts' width and pitch once from this person's relaxed, pushing
// grip. The axle and both handles stay rigid throughout the walking cycle.
function fitCart(figure, person) {
  const actor = {id:person.id, position:{x:0,y:0,z:0}, yaw:0, action:'push-cart', distance:0};
  const {seated, asleep, armReach, first} = figure;
  const savedFacing = {...figure.facing};
  Object.assign(figure,{seated:0,asleep:0,armReach:1,first:true});
  poseFigure(figure,actor,null,false,0,0,0);
  figure.root.updateMatrixWorld(true);
  const {body,joints} = figure, {position,skinIndex,skinWeight} = body.geometry.attributes;
  const hands = [joints.handL.index,joints.handR.index];
  const centre = new THREE.Vector3(), point = new THREE.Vector3();
  let weight = 0;
  for (let i=0;i<position.count;i++) {
    for (let slot=0;slot<4;slot++) {
      const w=skinWeight.getComponent(i,slot);
      if (w < .6 || !hands.includes(skinIndex.getComponent(i,slot))) continue;
      body.getVertexPosition(i,point).applyMatrix4(body.matrixWorld);
      point.x = Math.abs(point.x);
      centre.addScaledVector(point,w);
      weight += w;
    }
  }
  Object.assign(figure,{seated,asleep,armReach,first});
  Object.assign(figure.facing,savedFacing);
  if (!weight) return undefined;
  centre.divideScalar(weight);
  return {spread:centre.x, height:centre.y, back:centre.z-HANDCART.axleAhead+.055};
}

// One walking cycle for both legs at a distance walked (metres). Each leg's foot is `ahead` of the hip, as a share of
// half a step; `thigh`, `shin` and `foot` are the pitches the pose gives its bones (a negative thigh pitch carries the
// foot forward). On the ground the leg is straight and the foot ahead of the hip by leg x sin(thigh), falling back
// in step with the walk; the foot is turned to lie flat. In the air the knee bends and the foot swings ahead again.
function walkCycle(leg, distance, offset) {
  const step = 2 * leg * Math.sin(WALK.reach);
  const cycle = step / WALK.stance;
  const result = {};
  for (const [side, half] of [['R', 0], ['L', .5]]) {
    const at = distance / cycle + offset + half;
    const part = at - Math.floor(at);
    let ahead, bend = 0, toe = 0;
    if (part < WALK.stance) ahead = 1 - 2 * part / WALK.stance;
    else {
      const air = (part - WALK.stance) / (1 - WALK.stance);
      ahead = -Math.cos(Math.PI * air);
      bend = Math.sin(Math.PI * air);
      toe = bend;
    }
    const thigh = -Math.asin(ahead * Math.sin(WALK.reach)) - WALK.knee * WALK.kneeLift * bend;
    const shin = WALK.knee * bend;
    result[side] = {ahead, thigh, shin, foot: -(thigh + shin) - WALK.toe * toe};
  }
  return result;
}

function poseFigure(figure, person, target, speaking, clock, dt, shift, openJob = false, wave = false) {
  const {root, joints, facing, model} = figure, profile = STORY_FIGURES[person.figure ?? person.id];
  // Wim also appears in the older fence scene. Only the open land changes her rest.
  const openResident = openJob || tinCast.has(person.id) || !!figure.work;
  if (figure.first) {
    if ((openResident || person.id === 'clinker') && person.action === 'sleep') {
      figure.seated = 1;
      figure.asleep = 1;
    }
    facing.yaw = person.yaw;
    if (person.action === 'sit' && person.seat === 'handcart') figure.seated = 1;
    figure.first = false;
  }
  attendTo(person, facing, target, dt);
  root.rotation.y = facing.yaw;
  const at = person.position;
  root.position.set(at.x, at.y + shift, at.z);
  const blend = 1 - Math.exp(-9 * dt);
  figure.seated += ((person.action === 'sit' || person.action === 'sleep' ? 1 : 0) - figure.seated) * blend;
  figure.asleep += ((person.action === 'sleep' ? 1 : 0) - figure.asleep) * blend;
  figure.armReach += ((person.action === 'push-cart' ? 1 : 0) - figure.armReach) * blend;
  const sit = figure.seated, sleep = figure.asleep, push = figure.armReach;
  const flatSleep = openResident || person.id === 'clinker';
  const sideRest = flatSleep ? sleep : 0;
  // Asleep on a stool (Old Smoke at the shared fire): the legs stay seated on it while the body slumps and the head drops.
  const campSleep = flatSleep || person.seat === 'stool' ? 0 : sleep;
  const moving = person.action === 'walk' || person.action === 'run' || person.action === 'push-cart' ||
    person.action === 'home-carry-sheet' ||
    person.action === 'walk-tied' || person.action === 'carry-frame' || person.action === 'carry-lamp' ||
    carrying.has(person.action);
  const running = person.action === 'run';
  const phase = 2 * Math.PI * person.distance / (profile.height * 1.42) + profile.index * .93;
  const walk = moving && !running ? walkCycle(figure.leg, person.distance, profile.index * .93 / (2 * Math.PI)) : null;
  // Positive while the right foot is ahead, for the arms, hips and chest.
  const stride = walk ? walk.R.ahead : moving ? Math.sin(phase) : 0;
  const breath = Math.sin(clock * 1.87 + profile.index * 1.5);
  const settle = Math.sin(clock * .63 + profile.index * 2.1);
  const gesture = speaking ? .5 + .5 * Math.sin(clock * 2.4 + profile.index) : 0;
  const hipTurn = stride * .07, hipRoll = (moving ? stride * .023 : settle * .011) * (1 - sit);
  poseBone(joints.pelvis, 0, hipTurn, hipRoll);
  // A walking leg keeps its own line under the turning, rocking hips: a planted foot would swing with them.
  const hips = walk ? legLine.setFromEuler(angles.set(0, hipTurn, hipRoll)).invert() : null;
  poseBone(joints.chest, running ? .17 : push * .12 + sit * .06 - sleep * .28 + .011 * breath,
    -.07 * stride + .06 * gesture, .017 * settle + .28 * sleep);
  poseBone(joints.neck, .007 * breath + .045 * gesture + .46 * sleep, facing.headYaw * .68 - .10 * sleep);
  poseBone(joints.head, .035 * gesture * Math.sin(clock * 3.1) + .38 * sleep,
    facing.headYaw * .32 - .10 * sleep, .33 * sleep);
  for (const [side, sign] of SIDES) {
    const swing = sign * stride;
    const runLift = running ? Math.max(0, sign * Math.cos(phase)) : 0;
    const leg = walk?.[side];
    const longLeg = sign < 0 ? campSleep : 0;
    const thigh = leg ? leg.thigh : -swing * (running ? .81 : 0);
    const shin = leg ? leg.shin : runLift * 1.07;
    const sole = leg ? leg.foot : -runLift * .19;
    poseBone(joints['thigh' + side], -1.43 * sit - .71 * campSleep + .55 * longLeg + thigh, 0, sign * .23 * sit, hips);
    poseBone(joints['shin' + side], 1.65 * sit + 1.20 * campSleep - 2.77 * longLeg + shin);
    poseBone(joints['foot' + side], -.26 * sit - .44 * campSleep + 1.29 * longLeg + sole);
    const gestureSide = sign > 0 ? gesture : .15 * gesture;
    poseBone(joints['upper_arm' + side], swing * (running ? .5 : .31) * (1 - push) -
      .68 * push - .43 * sit - .23 * gestureSide, 0, -sign * (.055 + .10 * gestureSide + (sign < 0 ? .49 : .39) * sleep));
    poseBone(joints['forearm' + side], -.09 - .14 * push - .66 * sit - .29 * sleep - (running ? .69 : 0) - .5 * gestureSide,
      0, -sign * (sign < 0 ? .34 : .25) * sleep);
  }
  if (wave || person.action === 'wave') {
    poseBone(joints.upper_armR, -.65, 0, -.95);
    poseBone(joints.forearmR, -1.45, .25 * Math.sin(clock * 8), 0);
  }
  if (tinCast.has(person.id) || person.action === 'cook' || person.action === 'bank-kiln' || carrying.has(person.action))
    poseTinTask(figure, person, clock);
  if (figure.routineProp) figure.routineProp.visible = carrying.has(person.action);
  if (figure.work || person.action === 'show-hands') poseWork(figure, person, clock, stride);
  // Home builders use the same rig-space posing as every other person. Their work clock belongs to the rule.
  if (person.action === 'home-carry-sheet' && person.carrying) {
    for (const [side,sign] of SIDES) {
      poseBone(joints['upper_arm'+side],-.60,0,-sign*.18);
      poseBone(joints['forearm'+side],-.95);
    }
  } else if (person.action === 'home-hammer') {
    const lift = Math.sin((person.workPhase ?? 0) * Math.PI);
    poseBone(joints.chest,.10+.08*(1-lift));
    poseBone(joints.upper_armR,-.65-lift*1.1,0,-.12);
    poseBone(joints.forearmR,-.55-lift*.55);
    poseBone(joints.upper_armL,-.5,0,.22);
    poseBone(joints.forearmL,-.8);
  }
  if (person.homeSneak) {
    const {climb, latch} = person.homeSneak;
    if (climb) {
      const pull = Math.sin(Math.PI * Math.min(1, climb.elapsed / 3));
      poseBone(joints.chest, .39);
      for (const [side, sign] of SIDES) {
        poseBone(joints['upper_arm' + side], -1.4 - .65 * pull, 0, -sign * .16);
        poseBone(joints['forearm' + side], -.7 - .3 * pull);
        poseBone(joints['thigh' + side], -.43 - (sign > 0 ? .9 : .22) * pull);
        poseBone(joints['shin' + side], .63 + .47 * pull);
      }
    } else if (latch) {
      const push = .15 * Math.sin(latch.elapsed * 22);
      poseBone(joints.chest, .37 + push * .4);
      poseBone(joints.upper_armL, -1.08, 0, .22);
      poseBone(joints.forearmL, -.59);
      poseBone(joints.upper_armR, -1.16 + push, 0, -.17);
      poseBone(joints.forearmR, -.55 - push);
    } else {
      poseBone(joints.chest, running ? .29 : .47, -.08 * stride);
      poseBone(joints.neck, -.2);
      poseBone(joints.upper_armR, -.73, 0, -.14);
      poseBone(joints.forearmR, -1.03);
    }
  }
  // After bending the legs, put the weight back on the lower boot. The head
  // anchor, seated posture and moving cart handle all follow the same pose.
  if (sideRest > .0001) poseSideRest(figure, sideRest, profile.height);
  else if (flatSleep) {
    model.rotation.set(0, 0, 0);
    model.position.x = 0;
  }
  model.position.y = figure.baseY;
  root.updateWorldMatrix(true, false);
  root.updateMatrixWorld(true);
  let lowest = Infinity;
  for (const index of figure.soles) {
    figure.body.getVertexPosition(index, foot).applyMatrix4(figure.body.matrixWorld);
    lowest = Math.min(lowest, foot.y);
  }
  if (sideRest > .001) {
    // Each height band supplies the leftmost body point from the rest mesh.
    // These contacts follow the hip, sleeve and head as the skeleton rolls.
    if (!figure.sideContacts) {
      const bands = new Map();
      const positions = figure.body.geometry.attributes.position;
      for (let index = 0; index < positions.count; index++) {
        const band = Math.floor(positions.getY(index) * 20);
        const current = bands.get(band);
        if (current === undefined || positions.getX(index) < positions.getX(current)) bands.set(band, index);
      }
      figure.sideContacts = [...bands.values()];
    }
    for (const index of figure.sideContacts) {
      figure.body.getVertexPosition(index, foot).applyMatrix4(figure.body.matrixWorld);
      lowest = Math.min(lowest, foot.y);
    }
  }
  model.position.y += root.position.y - lowest;
  if (figure.work) fitHandTool(figure, person.action);
}

// Fold both legs forward and stack them. The lower arm rests beneath the cheek.
function poseSideRest({model, joints}, amount, height) {
  model.rotation.set(0.25 * amount, 0, 1.58 * amount);
  // Roll around the hips so the sleeper stays on the assigned bed.
  model.position.x = .52 * height * Math.sin(model.rotation.z);
  for (const [name, pitch, yaw, roll] of SIDE_REST_JOINTS) {
    const joint = joints[name];
    previousPose.copy(joint.bone.quaternion);
    poseBone(joint, pitch, yaw, roll);
    joint.bone.quaternion.slerp(previousPose, 1 - amount);
  }
}

const previousPose = new THREE.Quaternion();
const SIDE_REST_JOINTS = [
  ['chest', 0.18, 0.12, 0.06],
  ['neck', 0.46, 0.16, 0.1],
  ['head', 0.48, 0.35, 0.17],
  ['upper_armL', -1.33, -.08, .31],
  ['upper_armR', -.44, -.12, -.28],
  ['forearmL', -1.53, .19, .34],
  ['forearmR', -1.52, -.68, -.79],
  ['thighL', -1.6, -0.14, 0.08],
  ['thighR', -1.46, -0.13, -0.31],
  ['shinL', 2.06, 0.02, 0.1],
  ['shinR', 2.39, 0.38, -0.34],
  ['footL', -0.22, 0, 0],
  ['footR', -0.22, 0, 0],
];

// Shoulder and elbow pitches for the two hands, then chest and gaze pitches.
const tinPoses = {
  weld: [-.48,-.82,-.72,-.51,.17,.27],
  inspect: [-.30,-1.42,-.52,-1.08,.23,.39],
  carry: [-.57,-.90,-.59,-.88,-.06,.08],
  scrub: [-.64,-.76,-.45,-.48,.23,.18],
  'carry-bucket': [-.19,-.18,.04,-.08,.13,.06],
  cook: [-.32,-.87,-.58,-.54,.08,.19],
  'bank-kiln': [-.48,-.62,-.78,-.76,.25,.22],
  'haul-sack': [-.69,-.96,-.56,-1.12,-.12,.07],
};
function poseTinTask(figure, person, clock) {
  const {joints} = figure;
  for (const {node, action} of figure.props) node.visible = action === person.action;
  const pose = tinPoses[person.action];
  if (pose) {
    const stroke = person.action === 'scrub' ? .20*Math.sin(clock*2.5) : 0;
    const stir = person.action === 'cook' || person.action === 'bank-kiln' ? .18*Math.sin(clock*2) : 0;
    // Moss on his rebuilt body scrubs with the deck brush in his right hand alone, his left arm at rest, and carries
    // his pail out from his coat (MOSS_TOOLS).
    const tools = !!figure.mossTools;
    if (!(tools && person.action === 'scrub')) {
      poseBone(joints.upper_armL, pose[0]+stroke, 0, .21);
      poseBone(joints.forearmL, pose[1]);
    }
    poseBone(joints.upper_armR, pose[2]+stroke, stir,
      tools && person.action === 'carry-bucket' ? MOSS_TOOLS.pailSpread : -.21);
    poseBone(joints.forearmR, pose[3]-stroke*.5);
    poseBone(joints.chest, pose[4]);
    poseBone(joints.head, pose[5], figure.facing.headYaw*.32);
  } else if (person.id === 'moss' && person.action !== 'sleep') {
    poseBone(joints.chest, .19);
  }
}

// Preserve the forge's torch and billet on Odessa's hands. Their dimensions and
// palm-relative transforms are from her original ten-sided Tin Town tools.
function fitForgeTools(joints, props, owned) {
  const steel = new THREE.MeshStandardMaterial({color:new THREE.Color(.18,.21,.20), roughness:.88});
  owned.push(steel);
  const kit = [
    ['weld', 'torch', 'handR', .022, .241868, [.010,.048730,-.126251], [-.686232,0,0,.727383]],
    ['carry', 'billet', 'handL', .054, .59, [.274997,.031860,-.007338], [-.452343,-.452343,-.543494,.543494]],
  ];
  for (const [action, name, hand, radius, length, position, rotation] of kit) {
    const geometry = new THREE.CylinderGeometry(radius, radius, length, 10);
    const node = new THREE.Mesh(geometry, steel);
    node.name = 'odessa_' + action + '_' + name;
    node.position.fromArray(position);
    node.quaternion.fromArray(rotation).normalize();
    node.visible = false;
    joints[hand].bone.add(node);
    props.push({node, action});
    owned.push(geometry);
  }
}

function addRoutineProp(figure, id) {
  const prop = new THREE.Group();
  // Cinder and the porter haul sacks; the child carries a bucket.
  const sack = id === 'cinder' || id === 'tin-porter';
  const material = new THREE.MeshStandardMaterial({color: sack ? 0x796346 : 0x666761, roughness: .91, side: THREE.DoubleSide});
  const mesh = geometry => {
    const part = new THREE.Mesh(geometry, material);
    figure.owned.push(geometry);
    part.castShadow = true;
    prop.add(part);
    return part;
  };
  if (sack) {
    mesh(new THREE.SphereGeometry(1, 9, 7)).scale.set(.17, .25, .11);
    const neck = mesh(new THREE.CylinderGeometry(.045, .07, .09, 7));
    neck.position.y = .25;
    prop.position.set(-.15, 1.17, -.19);
    figure.root.add(prop);
    figure.joints.chest.bone.attach(prop);
  } else {
    mesh(new THREE.CylinderGeometry(.105, .08, .17, 12, 1, true));
    mesh(new THREE.CircleGeometry(.08, 12)).rotateX(-Math.PI / 2).position.y = -.084;
    mesh(new THREE.TorusGeometry(.105, .009, 5, 12, Math.PI)).position.y = .085;
    figure.joints.handR.bone.getWorldPosition(prop.position);
    prop.position.y -= .18;
    figure.root.add(prop);
    figure.joints.handR.bone.attach(prop);
  }
  prop.visible = false;
  prop.userData.dispose = () => material.dispose();
  figure.routineProp = prop;
}

// Rell's salt rake (PEOPLE-REBUILD-NIGHT-2), carried like a staff in her closed right hand, her forearm raised, head
// up: the shaft's foot rests on the ground a little ahead of her fist and the shaft stands through it, leaning back a
// little, so the toothed head stands above her head. Carried head down, in round 2, the head sat below the talk
// pictures and read as a signpost's base plate. It is built here like the other carried things and aimed through her
// palm each frame, so it rests on the ground while she stands and lifts with her hand as she walks.
// It is put away while she sits or sleeps. It has 592 triangles (the shaft 156, the head 116, the teeth 128, the salt
// lumps 192; 1,654 before her body's round 5), so with her body (at most 7,400) she stays within the 8,000 a person may
// have up close (SPEC.md, Budgets). Sizes in metres: `ahead` and `out` place the shaft's foot from her hand.
// `shoulder` and `elbow` bend her right arm forward while she holds it, in radians; `hold` is how far up the shaft her fist is, where the wood is worn dark;
// `angle` is how far the teeth lean back from straight up, in radians.
const SALT_RAKE = Object.freeze({length: 1.9, shaft: .016, board: [.4, .05, .034], teeth: 8, tooth: .07,
  angle: .8, ahead: .04, out: 0, shoulder: -.12, elbow: -1.3, hold: 1});

// Colours a geometry's points by their position, for wear and salt crust painted on code-built things.
function paintPoints(geometry, colourAt) {
  const {position} = geometry.attributes, colour = new THREE.Color(), out = [];
  for (let i = 0; i < position.count; i++) {
    colourAt(position.getX(i), position.getY(i), position.getZ(i), colour, i);
    out.push(colour.r, colour.g, colour.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(out, 3));
  return geometry;
}

// A socket on the right hand's bone at the middle of the hand's own points: what a carried thing is held by.
function rightHandSocket({body, joints, root}) {
  const {position, skinIndex, skinWeight} = body.geometry.attributes;
  const hand = joints.handR;
  root.updateMatrixWorld(true);
  const palm = new THREE.Vector3(), point = new THREE.Vector3();
  let count = 0;
  for (let i = 0; i < position.count; i++) {
    if (skinIndex.getX(i) !== hand.index || skinWeight.getX(i) < .8) continue;
    palm.add(body.getVertexPosition(i, point).applyMatrix4(body.matrixWorld));
    count++;
  }
  if (!count) return null;
  palm.divideScalar(count);
  const socket = new THREE.Object3D();
  socket.position.copy(hand.bone.worldToLocal(palm));
  hand.bone.add(socket);
  return socket;
}

// The same small unevenness for every copy of a point, so a box's faces stay joined where they meet.
const chance = n => { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const unevenAt = (x, y, z) => chance(Math.round(x * 997) * 7.1 + Math.round(y * 991) * 3.3 + Math.round(z * 983) * 1.7);
function roughen(geometry, amount) {
  const {position} = geometry.attributes, at = unevenAt;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    position.setXYZ(i, x + (at(x, y, z) - .5) * amount, y + (at(y, z, x) - .5) * amount, z + (at(z, x, y) - .5) * amount);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// A carried thing is built of many pieces and drawn once for each of its materials: the pieces' shapes, each placed
// where it stands, are joined into one shape, and the pieces' own shapes are let go. Rell's rake was 44 draws.
function joinPieces(pieces) {
  const byMaterial = new Map(), used = new Set();
  for (const piece of pieces) {
    piece.updateMatrix();
    if (!byMaterial.has(piece.material)) byMaterial.set(piece.material, []);
    byMaterial.get(piece.material).push(piece.geometry.clone().applyMatrix4(piece.matrix));
    used.add(piece.geometry);
  }
  for (const shape of used) shape.dispose();
  return [...byMaterial].map(([material, shapes]) => {
    const mesh = new THREE.Mesh(mergeGeometries(shapes, false), material);
    for (const shape of shapes) shape.dispose();
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  });
}

function addSaltRake(figure) {
  const {root, owned} = figure;
  const socket = rightHandSocket(figure);
  if (!socket) return;
  const {length, shaft, board, teeth, tooth, angle} = SALT_RAKE;
  const at = unevenAt;
  const plain = new THREE.MeshStandardMaterial({color: 0xffffff, vertexColors: true, roughness: 1});
  const lumpy = new THREE.MeshStandardMaterial({color: 0xffffff, vertexColors: true, roughness: 1, flatShading: true});
  const rake = new THREE.Group();
  rake.name = 'story-salt-rake';
  // The shaft stands up from its foot at the group's origin, a little uneven along its length: sun-bleached brown wood
  // with dark streaks, black with handling where her fist holds it, dull grey with dried salt low down. Darker, it read
  // by day as iron rather than old wood.
  const grime = new THREE.Color(0x6b5e4f), handled = new THREE.Color(0x231c16), dried = new THREE.Color(0x837e74);
  const shaftShape = roughen(new THREE.CylinderGeometry(shaft, shaft * 1.1, length, 6, 12).translate(0, length / 2, 0), .004);
  paintPoints(shaftShape, (x, y, z, colour) => {
    colour.copy(grime).lerp(dried, Math.max(0, 1 - y / .4) * .8)
      .lerp(handled, Math.max(0, 1 - Math.abs(y - SALT_RAKE.hold) / .2) * .9);
    colour.multiplyScalar(at(0, Math.round(y * 30), 0) > .8 ? .65 : .85 + .25 * at(x, y, z));
  });
  // The head: old grey wood, uneven and split along its grain, the splits dark. Dried salt is built up on it in uneven
  // dull lumps, thickest along its lower edge and round the teeth's roots. The teeth leave its back at an angle, short
  // and worn, each a different length, two broken off short. In round 3 a clean block with white teeth pointing
  // straight up read as a hay fork held aloft.
  const old = new THREE.Color(0x8c877b), split = new THREE.Color(0x35312b), dull = new THREE.Color(0x96918a);
  const top = length + board[1] / 2 - .01;
  const boardShape = roughen(new THREE.BoxGeometry(...board, 9, 2, 1), .005).translate(0, top, 0);
  paintPoints(boardShape, (x, y, z, colour) => {
    const grain = Math.round((x + board[0]) * 45);
    colour.copy(old).multiplyScalar(.85 + .3 * at(x, y, z));
    if (chance(grain) > .84) colour.lerp(split, .75);
    else colour.lerp(dull, Math.max(0, (top - y) / board[1] * 1.6) * .5);
  });
  const parts = [new THREE.Mesh(shaftShape, plain), new THREE.Mesh(boardShape, plain)];
  for (let i = 0; i < teeth; i++) {
    const broken = i === 2 || i === 6;
    const reach = tooth * (broken ? .4 + .1 * chance(i) : .75 + .35 * chance(i + 20));
    const shape = roughen(new THREE.CylinderGeometry(.006, .009, reach, 4, 1).translate(0, reach / 2, 0), .003);
    paintPoints(shape, (x, y, z, colour) => colour.copy(old).multiplyScalar(.75 + .25 * at(x, y, z))
      .lerp(dull, Math.max(0, 1 - y / (reach * .6)) * .55));
    const part = new THREE.Mesh(shape, plain);
    part.position.set((i / (teeth - 1) - .5) * (board[0] - .04) + (chance(i + 40) - .5) * .01,
      top + board[1] / 2 - .01, -board[2] / 2 + .006);
    part.rotation.set(-angle + (chance(i + 60) - .5) * .2, 0, (chance(i + 80) - .5) * .14);
    parts.push(part);
  }
  const lump = new THREE.OctahedronGeometry(1, 0);
  paintPoints(lump, (x, y, z, colour) => colour.copy(dull).multiplyScalar(.82 + .2 * at(x, y, z)));
  for (let i = 0; i < 24; i++) {
    const part = new THREE.Mesh(lump, lumpy);
    const size = .004 + .007 * chance(i + 100);
    const low = chance(i + 120) < .75;
    part.position.set((chance(i + 140) - .5) * (board[0] - .02),
      top + (low ? -board[1] / 2 + .003 : (chance(i + 160) - .5) * board[1] * .7),
      (chance(i + 180) < .55 ? -1 : 1) * board[2] / 2 * (.75 + .25 * chance(i + 200)));
    part.scale.set(size * (1.8 + 1.2 * chance(i + 220)), size * .6, size * .8);
    part.rotation.set(chance(i + 240) * 3, chance(i + 260) * 3, 0);
    parts.push(part);
  }
  for (const mesh of joinPieces(parts)) rake.add(mesh);
  owned.push(...rake.children.map(mesh => mesh.geometry), plain, lumpy);
  rake.visible = false;
  root.add(rake);
  figure.rake = {node: rake, palm: socket, grip: null};
}

const rakeUp = new THREE.Vector3(0, 1, 0), rakeFoot = new THREE.Vector3(), rakeAim = new THREE.Vector3();

function fitSaltRake(figure, action) {
  const {node, palm} = figure.rake;
  node.visible = action !== 'sit' && action !== 'sleep' && !(figure.seated > .5);
  if (!node.visible) return;
  // Her right forearm is raised forward, as a staff is held: her hand hangs with its palm to her thigh, so with the
  // arm straight her closed fingers make a ring facing forward that no standing shaft can pass through. With the
  // elbow bent the ring stands upright and the shaft stands in it.
  const {joints} = figure;
  poseBone(joints.upper_armR, SALT_RAKE.shoulder, 0, -.055);
  poseBone(joints.forearmR, SALT_RAKE.elbow);
  figure.root.updateMatrixWorld(true);
  palmIn(figure.root, palm, rightPalm);
  // How high her fist is while she stands, the first time she holds the rake: the shaft's foot rests that far below.
  figure.rake.grip ??= rightPalm.y;
  // Her right hand is on the +x side and she faces +z: the foot goes a little ahead of her fist, so the shaft leans
  // back through it and its board stands above her head.
  rakeFoot.set(rightPalm.x + Math.sign(rightPalm.x) * SALT_RAKE.out, rightPalm.y - figure.rake.grip,
    rightPalm.z + SALT_RAKE.ahead);
  node.position.copy(rakeFoot);
  node.quaternion.setFromUnitVectors(rakeUp, rakeAim.subVectors(rightPalm, rakeFoot).normalize());
}

// Dace's lantern (PEOPLE-REBUILD-NIGHT-2): an old tin hurricane lantern he holds up ahead of him by its wire bail, in
// his closed right hand, his upper arm raised forward and his forearm higher still, so it hangs at his chest's height
// a little to his right and lights the way in front of him. It hangs straight down from his fist and swings a little.
// Built in code like the salt rake; put away while he sits or sleeps; it goes with his rebuilt body wherever he
// appears. The tin is dull, dented and rusted, sooty at the top. The glass is dirty amber: by day it stays dim, and at
// night it glows faintly with the flame's colour, a lit colour on the glass only, with no light of its own cast on
// anything. Sizes in metres; `shoulder`, `spread` and `elbow` are his right arm's bends in radians, `sway` the most it
// swings, `glow` how strongly the glass shows the flame's colour by day and at night.
const LANTERN = Object.freeze({bail: .062, globe: [.034, .05, .1], fount: [.06, .064, .045], shoulder: -.85,
  spread: .12, elbow: -1, sway: .05, glow: {day: .18, night: .95}});

// Dents pressed into a round tin shape: each point within a dent's reach of its middle is pushed in towards the
// shape's middle line, most at the middle. Each dent is [angle round, height, reach, depth] in radians and metres.
function dentTin(geometry, dents) {
  const {position} = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i), r = Math.hypot(x, z);
    if (r < 1e-4) continue;
    let push = 0;
    for (const [angle, height, reach, depth] of dents) {
      const turn = Math.atan2(z, x) - angle, round = turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI));
      const gap = Math.hypot(round * r, y - height);
      if (gap < reach) push += depth * (1 + Math.cos(Math.PI * gap / reach)) / 2;
    }
    if (push) position.setXYZ(i, x * (1 - push / r), y, z * (1 - push / r));
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Night as the rest of the game reads it for the world job (raider-flight.js): Night 1 or Night 2 at night, or the
// open land at dusk or in the dark.
function worldNight(worldJob) {
  const day = worldJob?.open?.partOfDay ?? worldJob?.definition?.open?.partOfDay;
  return !!worldJob?.night2?.night || !!worldJob?.night1 || day === 'dark' || day === 'dusk';
}

function addLantern(figure) {
  const {root, owned} = figure;
  const socket = rightHandSocket(figure);
  if (!socket) return;
  const {bail, globe: [neck, belly, tall], fount: [fountTop, fountFoot, fountTall]} = LANTERN;
  const at = unevenAt;
  const tinMaterial = new THREE.MeshStandardMaterial({color: 0xffffff, vertexColors: true, roughness: .82});
  // Tried first, lighter tin and clearer amber glass read by day as a new lamp with a bright orange glass.
  const glassMaterial = new THREE.MeshStandardMaterial({color: 0xffffff, vertexColors: true, roughness: .55,
    emissive: 0x6a3a12, emissiveIntensity: LANTERN.glow.day});
  const tin = new THREE.Color(0x58554d), rust = new THREE.Color(0x5a3a26), soot = new THREE.Color(0x221f1c);
  const amber = new THREE.Color(0x4f3a22), smoked = new THREE.Color(0x231b14);
  // Heights down from the bail's top, which is in his fist.
  const globeTop = -.125, globeFoot = globeTop - tall, fountMiddle = globeFoot - fountTall / 2;
  // Rust in patches, and in streaks running down from them.
  const paintTin = (geometry, sooty = 0) => paintPoints(roughen(geometry, .003), (x, y, z, colour) => {
    colour.copy(tin).multiplyScalar(.8 + .3 * at(x, y, z));
    const column = Math.round((Math.atan2(z, x) + 4) * 9);
    if (chance(column * 3 + Math.round((y + 1) * 40)) > .64) colour.lerp(rust, .75);
    else if (chance(column + 300) > .8) colour.lerp(rust, .45);
    colour.lerp(soot, sooty);
  });
  const part = (geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    return mesh;
  };
  const parts = [
    // The wire bail, an arch from one side tube to the other.
    part(paintTin(new THREE.TorusGeometry(bail, .0025, 4, 12, Math.PI), .4), tinMaterial, 0, -bail),
    // The two side tubes, from the fount up to the bail.
    ...[-1, 1].map(side => part(paintTin(new THREE.CylinderGeometry(.0045, .0045, -bail - fountMiddle, 5, 3)),
      tinMaterial, side * bail, (-bail + fountMiddle) / 2)),
    // The cap over the glass, black with soot, and its short chimney.
    part(paintTin(dentTin(new THREE.CylinderGeometry(.028, .058, .035, 12, 2), [[2.2, -.004, .02, .006]]), .75),
      tinMaterial, 0, globeTop + .0175),
    part(paintTin(new THREE.CylinderGeometry(.016, .018, .02, 8, 1), .85), tinMaterial, 0, globeTop + .045),
    // The fount, the oil tank it stands on, dented in three places.
    part(paintTin(dentTin(new THREE.CylinderGeometry(fountTop, fountFoot, fountTall, 16, 4),
      [[.6, .004, .022, .008], [2.9, -.01, .018, .006], [4.6, .01, .015, .005]]), .1), tinMaterial, 0, fountMiddle),
    // The wire guard round the glass: two hoops and four uprights.
    ...[globeTop - .01, globeFoot + .03].map(y => {
      const hoop = part(paintTin(new THREE.TorusGeometry(belly + .006, .002, 3, 14), .3), tinMaterial, 0, y);
      hoop.rotation.x = Math.PI / 2;
      return hoop;
    }),
    ...[0, 1, 2, 3].map(k => part(paintTin(new THREE.CylinderGeometry(.002, .002, tall, 3, 1), .3), tinMaterial,
      Math.cos(k * Math.PI / 2 + .4) * (belly + .006), globeTop - tall / 2, Math.sin(k * Math.PI / 2 + .4) * (belly + .006))),
  ];
  // The glass, swelling from its neck to its belly and back, smoked dark towards the top.
  const outline = [[neck, 0], [belly * .92, tall * .2], [belly, tall * .5], [belly * .92, tall * .8], [neck, tall]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const glass = new THREE.LatheGeometry(outline, 12).translate(0, globeFoot, 0);
  paintPoints(glass, (x, y, z, colour) => colour.copy(amber).multiplyScalar(.85 + .25 * at(x, y, z))
    .lerp(smoked, Math.max(0, (y - globeFoot) / tall - .45) * 1.3));
  parts.push(part(glass, glassMaterial));
  const lantern = new THREE.Group();
  lantern.name = 'story-lantern';
  for (const mesh of joinPieces(parts)) lantern.add(mesh);
  owned.push(...lantern.children.map(mesh => mesh.geometry), tinMaterial, glassMaterial);
  lantern.visible = false;
  root.add(lantern);
  figure.lantern = {node: lantern, palm: socket, glass: glassMaterial};
}

function fitLantern(figure, action, clock, night) {
  const {node, palm, glass} = figure.lantern;
  node.visible = action !== 'sit' && action !== 'sleep' && !(figure.seated > .5);
  if (!node.visible) return;
  glass.emissiveIntensity = night ? LANTERN.glow.night : LANTERN.glow.day;
  const {joints} = figure;
  poseBone(joints.upper_armR, LANTERN.shoulder, 0, LANTERN.spread);
  poseBone(joints.forearmR, LANTERN.elbow);
  figure.root.updateMatrixWorld(true);
  palmIn(figure.root, palm, rightPalm);
  node.position.copy(rightPalm);
  node.rotation.set(Math.sin(clock * 1.3) * LANTERN.sway * .6, 0, Math.sin(clock * 1.7 + .8) * LANTERN.sway);
}

// Moss's work tools on his rebuilt body (PEOPLE-REBUILD-NIGHT-2), built here like Dace's lantern in place of those his
// old town drawing carried (`moss_scrub_*` and `moss_carry-bucket_*` in `town/open-figures.glb`), at their sizes: a
// long-handled deck brush and a tin pail, in his right hand. Sizes in metres. Scrubbing, the brush's head rests flat on
// the floor `ahead` of his hand and `inward` of it, follows his hand's stroke, and its shaft runs up through his fist;
// his left arm stays at rest. The pail hangs from its bail in his fist, and `pailSpread` turns his arm out (radians) so
// that it clears his long coat.
const MOSS_TOOLS = Object.freeze({shaft: 1.45, thick: .015, head: [.28, .05, .075], bristle: .05, ahead: .74,
  inward: .1, pail: {top: .11, foot: .088, tall: .2, bail: .11}, pailSpread: .17});

function addMossTools(figure) {
  const {root, owned} = figure;
  const socket = rightHandSocket(figure);
  if (!socket) return;
  const at = unevenAt;
  const material = new THREE.MeshStandardMaterial({color: 0xffffff, vertexColors: true, roughness: .95});
  const tinMaterial = new THREE.MeshStandardMaterial({color: 0xffffff, vertexColors: true, roughness: .8});
  const wood = new THREE.Color(0x6f6555), grime = new THREE.Color(0x3a3229), bristles = new THREE.Color(0x2a241d);
  const tin = new THREE.Color(0x67655e), rust = new THREE.Color(0x5a3a26), dark = new THREE.Color(0x2c2a26);
  const {shaft, thick, head: [wide, high, deep], bristle} = MOSS_TOOLS;
  // The shaft stands up from the head's middle along +y: weathered wood, dark with handling and wet grime low down.
  const shaftShape = roughen(new THREE.CylinderGeometry(thick, thick * 1.1, shaft, 6, 3).translate(0, shaft / 2, 0), .002);
  paintPoints(shaftShape, (x, y, z, colour) => colour.copy(wood).multiplyScalar(.8 + .3 * at(x, y, z))
    .lerp(grime, Math.max(0, 1 - y / .5) * .7));
  const shaftMesh = new THREE.Mesh(shaftShape, material);
  shaftMesh.name = 'moss_scrub_shaft';
  // The head lies flat: a wooden stock over a block of worn black bristles, the bristles' feet on the floor.
  const stock = roughen(new THREE.BoxGeometry(wide, high, deep, 4, 1, 1).translate(0, bristle + high / 2, 0), .003);
  paintPoints(stock, (x, y, z, colour) => colour.copy(wood).multiplyScalar(.75 + .3 * at(x, y, z)).lerp(grime, .35));
  const tufts = roughen(new THREE.BoxGeometry(wide - .01, bristle, deep - .012, 6, 1, 1).translate(0, bristle / 2, 0),
    .004);
  paintPoints(tufts, (x, y, z, colour) => colour.copy(bristles).multiplyScalar(.8 + .4 * at(x, y, z)));
  const headParts = [new THREE.Mesh(stock, material), new THREE.Mesh(tufts, material)];
  const [headMesh] = joinPieces(headParts);
  headMesh.name = 'moss_scrub_head';
  const brush = new THREE.Group();
  brush.name = 'moss_scrub_brush';
  shaftMesh.castShadow = shaftMesh.receiveShadow = true;
  brush.add(headMesh, shaftMesh);
  // The pail, from the bail's top in his fist down: the bail's arch, the rolled rim, and the dull, rusted, tapered tin.
  const {top, foot, tall, bail} = MOSS_TOOLS.pail;
  const paintPail = (geometry, sooty = 0) => paintPoints(roughen(geometry, .002), (x, y, z, colour) => {
    colour.copy(tin).multiplyScalar(.8 + .3 * at(x, y, z));
    const column = Math.round((Math.atan2(z, x) + 4) * 8);
    if (chance(column * 5 + Math.round((y + 1) * 30)) > .7) colour.lerp(rust, .7);
    colour.lerp(dark, sooty);
  });
  const piece = (geometry, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, tinMaterial);
    mesh.position.set(x, y, z);
    return mesh;
  };
  const arch = piece(paintPail(new THREE.TorusGeometry(bail, .004, 3, 10, Math.PI), .5), 0, -bail);
  arch.rotation.y = Math.PI / 2;
  const rim = piece(paintPail(new THREE.TorusGeometry(top, .006, 3, 12), .2), 0, -bail);
  rim.rotation.x = Math.PI / 2;
  const pailParts = [arch, rim,
    piece(paintPail(new THREE.CylinderGeometry(top, foot, tall, 12, 1, true)), 0, -bail - tall / 2),
    piece(paintPail(new THREE.CircleGeometry(foot, 12).rotateX(Math.PI / 2), .3), 0, -bail - tall)];
  const pail = new THREE.Group();
  pail.name = 'moss_carry-bucket_pail';
  for (const mesh of joinPieces(pailParts)) pail.add(Object.assign(mesh, {name: 'moss_carry-bucket_tin'}));
  tinMaterial.side = THREE.DoubleSide;
  owned.push(shaftShape, headMesh.geometry, ...pail.children.map(mesh => mesh.geometry), material, tinMaterial);
  brush.visible = pail.visible = false;
  root.add(brush, pail);
  figure.mossTools = {brush, shaft: shaftMesh, pail, palm: socket};
}

const brushUp = new THREE.Vector3(0, 1, 0), brushAim = new THREE.Vector3();

function fitMossTools(figure, action, clock) {
  const {brush, shaft, pail, palm} = figure.mossTools;
  const standing = !(figure.seated > .5);
  brush.visible = standing && action === 'scrub';
  pail.visible = standing && action === 'carry-bucket';
  if (!brush.visible && !pail.visible) return;
  figure.root.updateMatrixWorld(true);
  palmIn(figure.root, palm, rightPalm);
  if (brush.visible) {
    brush.position.set(rightPalm.x - Math.sign(rightPalm.x) * MOSS_TOOLS.inward, 0, rightPalm.z + MOSS_TOOLS.ahead);
    shaft.position.set(0, MOSS_TOOLS.bristle + MOSS_TOOLS.head[1] / 2, 0);
    brushAim.subVectors(rightPalm, brush.position).sub(shaft.position).normalize();
    shaft.quaternion.setFromUnitVectors(brushUp, brushAim);
  }
  if (pail.visible) {
    pail.position.copy(rightPalm).y += .015;
    pail.rotation.set(Math.sin(clock * 2.6) * .05, 0, Math.sin(clock * 1.9 + .7) * .04);
  }
}

function updateBandage(figure, show) {
  if (show && !figure.bandage) {
    const forearm = figure.joints.forearmL?.bone, hand = figure.joints.handL?.bone;
    if (!forearm || !hand) return;
    const span = forearm.worldToLocal(hand.getWorldPosition(new THREE.Vector3()));
    const length = span.length();
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(length * .25, length * .31, length * .43, 12),
      new THREE.MeshStandardMaterial({color: 0xded2b3, roughness: .97}));
    wrap.name = 'story-arm-bandage';
    wrap.position.copy(span).multiplyScalar(.58);
    wrap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), span.normalize());
    wrap.castShadow = wrap.receiveShadow = true;
    forearm.add(wrap);
    figure.owned.push(wrap.geometry, wrap.material);
    figure.bandage = wrap;
  }
  if (figure.bandage) figure.bandage.visible = show;
}

function releaseFigure(figure) {
  figure.cart?.dispose();
  figure.stool?.dispose();
  figure.routineProp?.userData.dispose();
  const skeletons = new Set();
  figure.root.traverse(node => { if (node.skeleton) skeletons.add(node.skeleton); });
  for (const skeleton of skeletons) skeleton.dispose();
  for (const resource of figure.owned) resource.dispose();
  figure.root.removeFromParent();
}

export function createStoryPeopleView(loadAsset) {
  const group = new THREE.Group();
  group.name = 'Wasteland story people';
  group.visible = false;
  const assets = new Map(), figures = new Map(), looks = new Map();
  let cast = EMPTY, time = null, disposed = false;
  const populate = async (people, open) => {
    const sources = people.map(sourceFor);
    for (const url of sources) {
      if (!assets.has(url)) assets.set(url, Promise.resolve().then(() => loadAsset(url)));
    }
    await Promise.all(people.map(async (person, index) => {
      const asset = await assets.get(sources[index]);
      if (disposed || cast !== people) return;
      const drawn = drawnBody(person), figureId = person.figure ?? person.id;
      const trial = trialSource(person);
      const figure = makeFigure(figureId, asset, drawn, trial, person.trialLevel ?? (trial ? 'near' : null));
      const look = walkerLook(person, drawn);
      if (look) {
        wearLook(figure.body, look, looks, sources[index] + (person.trialLevel === 'far' ? '|far' : ''));
        if (figure.far) wearLook(figure.far, look, looks, sources[index] + '|far');
        figure.look = look;
      }
      if (open && ['cinder', 'tin-porter', 'tin-child'].includes(person.id)) addRoutineProp(figure, person.id);
      // Rell's rake, Dace's lantern and Moss's tools go with their rebuilt bodies, not with a borrower's old drawing.
      const rebuilt = !!trial || drawn.source.startsWith(STORY_SOURCES.people);
      if (figureId === 'rell' && rebuilt) addSaltRake(figure);
      if (figureId === 'dace' && rebuilt) addLantern(figure);
      if (figureId === 'moss' && rebuilt) addMossTools(figure);
      // The dialogue camera may look up this head before the next update places it in the world.
      figure.root.visible = false;
      figures.set(person.id, figure);
      group.add(figure.root);
    }));
  };
  return {group,
    update(worldJob, viewer, clock, drawnShift, gazeTarget = null) {
      if (disposed) return;
      const people = worldJob?.storyPeople ?? EMPTY;
      if (cast !== people) {
        for (const figure of figures.values()) releaseFigure(figure);
        figures.clear();
        cast = people;
        group.userData.loadError = null;
        group.userData.ready = populate(people, !!worldJob?.open).catch(error => {
          if (cast === people && !disposed) group.userData.loadError = String(error.message || error);
        });
      }
      group.visible = people.length > 0;
      const dt = time === null ? 1 / 60 : Math.max(0, Math.min(.2, clock - time));
      time = clock;
      const speaker = worldJob?.storySpeaker;
      const speakerAt = speaker && people.find(person => person.id === speaker)?.position;
      for (const person of people) {
        const figure = figures.get(person.id);
        if (!figure) continue;
        const yieldPose = worldJob.solidGrid?.walkPose?.(person.id);
        const at = yieldPose?.position ?? person.position;
        if (person.cart) {
          if (!figure.cart) {
            figure.cart = createHandcartView(fitCart(figure,person));
            figure.cart.root.name = 'story-handcart-' + person.id;
            group.add(figure.cart.root);
          }
          const c = person.cart;
          figure.cart.root.visible = Math.hypot(c.x-viewer.x,c.z-viewer.z) < 95;
          if (figure.cart.root.visible) figure.cart.update(c, drawnShift?.(c.x,c.z,c.y,undefined,figure.cart.root,undefined,ON_FOOT) ?? 0);
        }
        const distance = Math.hypot(at.x - viewer.x, at.z - viewer.z);
        figure.root.visible = distance < 95;
        if (!figure.root.visible) continue;
        if (figure.far) {
          figure.far.visible = distance > FAR_LEVEL_METRES;
          figure.body.visible = !figure.far.visible;
        }
        updateBandage(figure, person.bandaged === true);
        const shift = drawnShift?.(at.x, at.z, at.y, undefined, figure.root, undefined,
          RIG_SEATS.has(person.seat) ? undefined : ON_FOOT) ?? 0;
        const hasStool = person.action === 'sit' && !person.seat || person.action === 'sleep' && person.seat === 'stool';
        if (hasStool && !figure.stool) {
          figure.stool = createCampStool(person.height);
          figure.root.add(figure.stool.root);
        }
        if (figure.stool) figure.stool.root.visible = hasStool;
        const speaking = person.id === speaker;
        const window = person.id === 'dot' && worldJob.night1 && worldJob.night1.route !== 'boneyard' ? NIGHT_1_SITES.dotWindow : null;
        const player = gazeTarget ?? viewer;
        const wave = window && player.stopped && Math.hypot(at.x - player.x, at.z - player.z) <= 18;
        const posed = window
          ? {...person, position: {...window, y: NIGHT_1_DINER.base + .9}, yaw: NIGHT_1_DINER.people[0].yaw}
          : yieldPose ? {...person, position: at, distance: person.distance + yieldPose.distance,
            action: at.x === yieldPose.goal.x && at.z === yieldPose.goal.z ? 'stand' : 'walk'} : person;
        poseFigure(figure, posed, wave ? player : speaking ? player : speakerAt, speaking, clock, dt,
          window ? 0 : shift, !!worldJob.open, wave);
        if (figure.rake) fitSaltRake(figure, posed.action);
        if (figure.lantern) fitLantern(figure, posed.action, clock, worldNight(worldJob));
        if (figure.mossTools) fitMossTools(figure, posed.action, clock);
        const fall = footFallProgress(worldJob.fallenPeople?.[person.id], worldJob.clockSec);
        const bump = person.carBump;
        const lean = bump ? Math.max(0, 1 - Math.max(0, worldJob.clockSec - bump.at) / .3) * bump.side : 0;
        figure.root.rotation.z = Math.PI/2 * fall + .27 * friendlyFlinch(worldJob, person.id) + .18 * lean;
      }
      // Both skeletons must have reached this frame before fitting a shared pane.
      for (const person of people) {
        if (person.action === 'carry-frame' && person.id < person.framePartner)
          fitCarriedFrame(person, people, figures);
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const figure of figures.values()) releaseFigure(figure);
      for (const request of assets.values()) request.then(disposeFigureAsset, () => {});
      for (const {geometry, material} of looks.values()) { geometry.dispose(); material.dispose(); }
      looks.clear();
      figures.clear();
      assets.clear();
      group.removeFromParent();
    },
  };
}

// OPEN-FIGURES-2. The old gate company keeps its original poses and draw path.
const localX = new THREE.Vector3(1, 0, 0), localY = new THREE.Vector3(0, 1, 0);
const leftPalm = new THREE.Vector3(), rightPalm = new THREE.Vector3(), span = new THREE.Vector3();

function prepareWorkKit(root, body, joints, looseTools, id) {
  const tools = {};
  const names = id.startsWith('grower-') ? ['hoe', 'ties', 'frame', 'glass'] :
    id === 'road-rat-lamp' ? ['lamp'] : [];
  for (const name of names) {
    tools[name] = looseTools[name];
    root.add(tools[name]);
  }
  if (tools.lamp) {
    looseTools.mantle.visible = true;
    tools.lamp.add(looseTools.mantle);
  }
  const palms = {};
  if (names.length) {
    const {position, skinIndex, skinWeight} = body.geometry.attributes;
    for (const [side] of SIDES) {
      const hand = joints['hand' + side];
      const contact = new THREE.Vector3();
      let count = 0;
      for (let i = 0; i < position.count; i++) {
        if (skinIndex.getX(i) !== hand.index || skinWeight.getX(i) < .8) continue;
        contact.add(body.getVertexPosition(i, foot).applyMatrix4(body.matrixWorld));
        count++;
      }
      if (!count) throw new Error('No palm on the work rig for ' + id);
      const socket = new THREE.Object3D();
      socket.position.copy(hand.bone.worldToLocal(contact.divideScalar(count)));
      hand.bone.add(socket);
      palms[side] = socket;
    }
  }
  return {tools, palms};
}

// Angles are in the standing person's axes. Swing at the shoulder and return at
// the elbow to rest a hand on a hip or to hold the two tied wrists together.
const WORK_STANCES = {
  marigold: {stand:'hands-on-hips'},
  sump: {stand:'hold-ledger', walk:'hold-ledger'},
  bern: {stand:'hold-coil', walk:'hold-coil'},
  'road-rat-lamp': {stand:'carry-lamp', walk:'carry-lamp'},
  'road-rat-lookout': {stand:'lookout'},
};
// The long overalls and narrow shirts place the palms at different distances from the rig's wrists.
const BOUND_GRIP = {
  'grower-1': [-.05, -1.15, -.95],
  'grower-2': [.02, -1.03, -.71],
  'grower-3': [.04, -.84, -.67],
};
const WORK_POSES = {
  hoe(arm, joints, clock) {
    const stroke = Math.sin(clock * 2.1);
    poseBone(joints.chest, .30 + .16 * stroke, -.13, .08);
    arm('L', -.73 + .31*stroke, .06, -.23, .43);
    arm('R', -.78 + .22*stroke, -.12, -1.25, -.55);
  },
  'walk-tied'(arm, joints, clock, stride, id) {
    const [spread, elbow, inward] = BOUND_GRIP[id];
    for (const [side, sign] of SIDES) arm(side, -.18 + .035*stride, sign*spread, elbow, sign*inward);
  },
  'carry-frame'(arm) {
    for (const [side, sign] of SIDES) arm(side, -.19, sign*.06, -.94, -sign*.28);
  },
  'hands-on-hips'(arm) {
    for (const [side, sign] of SIDES) arm(side, -.29, sign*1.01, -.34, -sign*1.69);
  },
  'show-hands'(arm) {
    for (const [side, sign] of SIDES) arm(side, -.19, sign * .42, -.55, 0);
  },
  'hold-ledger'(arm, joints) {
    arm('L', .53, -.55, -2.11, .55);
    poseBone(joints.head, -.06, .07, -.065);
  },
  'hold-coil'(arm) { arm('R', .34, .07, -2.63, -.26); },
  'carry-lamp'(arm, joints, clock, stride) { arm('R', -.16 + .025*stride, .24, -1.22, -.18); },
  point(arm, joints) {
    arm('R', -1.42, .14, -.18, -.08);
    poseBone(joints.head, .17, -.22);
  },
  lookout(arm, joints, clock) {
    arm('R', -1.73, .12, -1.77, -.84);
    poseBone(joints.neck, -.05, .31 * Math.sin(clock * .63));
  },
};

function poseWork({joints}, {id, action}, clock, stride) {
  const pose = WORK_POSES[WORK_STANCES[id]?.[action] ?? action];
  if (!pose) return;
  const arm = (side, shoulder, spread, elbow, inward = 0) => {
    poseBone(joints['upper_arm' + side], shoulder, 0, spread);
    poseBone(joints['forearm' + side], elbow, 0, inward);
  };
  pose(arm, joints, clock, stride, id);
}

function palmIn(root, socket, out) {
  return root.worldToLocal(socket.getWorldPosition(out));
}

function fitHandTool({root, work}, action) {
  const {tools, palms} = work;
  if (!palms.L) return;
  for (const tool of Object.values(tools)) tool.visible = false;
  palmIn(root, palms.L, leftPalm);
  palmIn(root, palms.R, rightPalm);
  if (tools.lamp) {
    tools.lamp.visible = true;
    tools.lamp.position.copy(rightPalm);
  } else if (action === 'hoe') {
    tools.hoe.visible = true;
    tools.hoe.position.copy(leftPalm);
    tools.hoe.quaternion.setFromUnitVectors(localY, span.subVectors(rightPalm,leftPalm).normalize());
  } else if (action === 'walk-tied') {
    fitSpan(tools.ties, leftPalm, rightPalm);
  }
}

// Frame and bindings are authored from x=0 at the first grip to x=1 at the other.
function fitSpan(mesh, first, last) {
  mesh.position.copy(first);
  span.subVectors(last, first);
  mesh.scale.x = span.length();
  mesh.quaternion.setFromUnitVectors(localX, span.normalize());
  mesh.visible = true;
}

function fitCarriedFrame(person, people, figures) {
  const partner = people.find(other => other.id === person.framePartner);
  if (partner?.action !== 'carry-frame' || partner.framePartner !== person.id) return;
  const first = figures.get(person.id), last = figures.get(partner.id);
  if (!first?.root.visible || !last?.root.visible || !first.work?.tools.frame || !last.work?.tools.frame) return;
  const root = first.root;
  const partnerOnRight = root.worldToLocal(last.root.getWorldPosition(span)).x >= 0;
  palmIn(root, first.work.palms[partnerOnRight ? 'R' : 'L'], leftPalm);
  palmIn(root, last.work.palms[partnerOnRight ? 'L' : 'R'], rightPalm);
  // Always build left-to-right so that reversed placement keeps the pane upright.
  const a = partnerOnRight ? leftPalm : rightPalm, b = partnerOnRight ? rightPalm : leftPalm;
  fitSpan(first.work.tools.frame, a, b);
  fitSpan(first.work.tools.glass, a, b);
}
