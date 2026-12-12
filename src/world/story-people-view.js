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
import {placeFamilyPole, setFamilyLoad} from './family-bedding.js';
import {wearSackBlanket} from './sack-blanket.js';
import {showStoryWrap} from './story-wrap.js';
import {HANDCART, STORY_FIGURES, TIN_TASKS, attendTo, personNumber, walkOffset} from './jobs/story-people.js';
import {allowsCastBody, bodyIdFor, CAST_BODIES, LATER_NIGHTS_BODIES, NIGHT_2_BODIES, STORY_SOURCES} from './cast.js';
import {JOINTS} from '../../tools/people-limits.mjs';
import {runDuty, runStride, walkStride, WALK_STANCE} from '../stride.js';

const {walkers: WALKERS, folk: FOLK, tin: TIN_PEOPLE,
  'open-figures-2': OPEN_FIGURES_2} = STORY_SOURCES;
const rotation = new THREE.Quaternion(), legLine = new THREE.Quaternion(), angles = new THREE.Euler(0, 0, 0, 'YXZ');
const foot = new THREE.Vector3(), up = new THREE.Vector3();
const EMPTY = Object.freeze([]);
const SIDES = Object.freeze([['L', -1], ['R', 1]]);
const tinCast = new Set(Object.keys(TIN_TASKS));
// The walk (PEOPLE-REBUILD-NIGHT-2, "The walk's foot slide"). Each leg spends part of a cycle on the ground and the rest
// swinging forward, and its stride comes from the person's own leg (src/stride.js). PEOPLE-MOTION-STORY keeps that walk
// and draws the legs from where the feet are (see "Feet that carry the weight" below); `lift` is how high a swinging
// ankle rises, as a share of the leg.
const WALK = Object.freeze({lift: .085});
// The run (PEOPLE-MOTION-STORY). The stride and the time a foot spends on the ground come from the leg and the speed
// (src/stride.js), so for most of each step neither foot is on the ground. A foot lands `ahead` of the hip; the hips run
// `drop` lower than standing and rise and fall `bob` over each step; a swinging ankle rises `lift`, highest early, as
// the heel kicks up (all shares of the leg).
const RUN = Object.freeze({ahead: .42, drop: .07, bob: .03, lift: .3});
const carrying = new Set(['haul-sack', 'carry-bucket']);
const RAD = Math.PI / 180;
// The joints' ranges (tools/people-limits.mjs), in radians, measured as the test measures them: from where the joints
// are, never from the rig's numbers. A foot keeps a little inside the ankle's range, 6 degrees from its toes-up end and
// 4 from its toes-down end, and the bend as it is seen from the side corrects the rest (`bias` in fitLegs).
const KNEE_RANGE = JOINTS.knee.map(d => d * RAD), ELBOW_RANGE = JOINTS.elbow.map(d => d * RAD);
const HIP_RANGE = JOINTS.hipSwing.map(d => d * RAD), ANKLE_RANGE = JOINTS.ankle.map(d => d * RAD);
const FOOT_RANGE = [ANKLE_RANGE[0] + 6 * RAD, ANKLE_RANGE[1] - 4 * RAD];
const X_AXIS = new THREE.Vector3(1, 0, 0);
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
const REBUILT = new Set([...Object.values(NIGHT_2_BODIES), ...Object.values(LATER_NIGHTS_BODIES)]);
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
  // The line of families (FAMILY_BODIES in src/world/cast.js): a face of the body's two, and a coat shade of their own
  // (`tone`, multiplying the photographed cloth: undyed, and a clear step from both walkers who wear the body).
  // Wim's body has one face and no garment mark: the child's shade takes every point not carried by the head, neck or
  // hands.
  'day-4-family-1': Object.freeze({body: 'walker-1', head: 1, shade: 0, tone: Object.freeze([.8, .8, .8])}),
  'day-4-family-2': Object.freeze({body: 'walker-2', head: 0, shade: 0, tone: Object.freeze([.86, .74, .64])}),
  'day-4-family-3': Object.freeze({body: 'walker-4', head: 0, shade: 0, tone: Object.freeze([1.3, 1.26, 1.22])}),
  'day-4-family-4': Object.freeze({body: 'wim', head: 0, shade: 0, tone: Object.freeze([.62, .58, .5])}),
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
  const key = source + '|' + look.head + '|' + look.shade + '|' + (look.tone ?? '');
  let worn = looks.get(key);
  if (!worn) {
    const geometry = mesh.geometry.clone();
    const second = geometry.getAttribute('uv1');
    const marks = geometry.getAttribute('_garment') ?? (look.tone ? clothesMarks(mesh) : null);
    if ((look.head && !second) || !marks) throw new Error('A walker body without its second face or garment mark: ' + source);
    if (look.head) geometry.setAttribute('uv', second.clone());
    const tone = look.tone ?? (look.shade ? WALKER_SHADES[look.body] : [1, 1, 1]);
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

// A body without a garment mark (Wim's): its clothes are every point not carried mostly by the head, neck or hands.
function clothesMarks(mesh) {
  const names = mesh.skeleton.bones.map(bone => bone.name.replace(/_\d+$/, '').replace(/\./g, ''));
  const skin = new Set(names.flatMap((name, i) => /^(head|neck|hand|finger|thumb)/i.test(name) ? [i] : []));
  const {skinIndex, skinWeight} = mesh.geometry.attributes, marks = new Float32Array(skinIndex.count);
  for (let i = 0; i < skinIndex.count; i++) {
    let w = 0;
    for (let k = 0; k < 4; k++) if (skin.has(skinIndex.getComponent(i, k))) w += skinWeight.getComponent(i, k);
    marks[i] = w > .5 ? 0 : 1;
  }
  return new THREE.BufferAttribute(marks, 1);
}

function poseBone(joint, pitch = 0, yaw = 0, roll = 0, under = null) {
  // Gestures are authored about the standing figure's axes. In these rigs a
  // thigh bone points down and the opposite arm's bind axes are mirrored.
  // `under` turns first, ahead of the gesture: the undoing of a parent's turn.
  // A hip, knee, elbow or ankle bends no further than a body allows (`limit`, set by jointLimits).
  if (joint.limit) pitch = Math.min(joint.limit[1], Math.max(joint.limit[0], pitch));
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
  jointLimits(joints);
  // A mitten on a string (Bo) keeps the way it hung from its cuff when the body was built, in the person's own frame.
  for (const side of 'LR') if (joints['mitten' + side]) joints['mitten' + side].hang = joints['mitten' + side].parent.clone()
    .multiply(joints['mitten' + side].rest).premultiply(root.getWorldQuaternion(new THREE.Quaternion()).invert());
  const rig = legRig(root, joints, body, soles);
  const work = source === OPEN_FIGURES_2 ? prepareWorkKit(root, body, joints, looseTools, id) : null;
  return {root, model, joints, body, far, owned, soles, props, work, held: null, bucket: null, rig, gait: null,
    baseY:model.position.y, facing: {yaw:0, headYaw:0},
    first:true, seated:0, asleep:0, armReach:0};
}

// How far each joint may turn from where it stands, in the rig's own pitch: a knee, elbow, hip or ankle keeps to the
// ranges a body allows (JOINTS), measured from the joints' places as this body stands, as the motion check measures
// them (tools/test-people-motion.mjs). A thigh's pitch carries the foot back as it grows, a shin's bends the knee, a
// forearm's straightens the elbow and a foot's points the toes.
function jointLimits(joints) {
  const at = name => joints[name].bone.getWorldPosition(new THREE.Vector3());
  for (const [side] of SIDES) {
    const hip = at('thigh' + side), knee = at('shin' + side), ankle = at('foot' + side);
    const thigh = knee.clone().sub(hip), shin = ankle.clone().sub(knee);
    const bend = thigh.angleTo(shin) * (thigh.clone().cross(shin).x < 0 ? -1 : 1);
    const swing = Math.atan2(thigh.z, -thigh.y);
    joints['thigh' + side].limit = [swing - HIP_RANGE[1], swing - HIP_RANGE[0]];
    joints['shin' + side].limit = [KNEE_RANGE[0] - bend, KNEE_RANGE[1] - bend];
    joints['foot' + side].limit = ANKLE_RANGE;
    const shoulder = at('upper_arm' + side), elbow = at('forearm' + side), wrist = at('hand' + side);
    const rest = elbow.clone().sub(shoulder).angleTo(wrist.clone().sub(elbow));
    joints['forearm' + side].limit = [rest - ELBOW_RANGE[1], rest - ELBOW_RANGE[0]];
  }
}

// Set the shafts' width and pitch once from this person's relaxed, pushing
// grip. The axle and both handles stay rigid throughout the walking cycle.
function fitCart(figure, person) {
  const actor = {id:person.id, position:{x:0,y:0,z:0}, yaw:0, action:'push-cart', distance:0};
  const {seated, asleep, armReach, first, gait} = figure;
  const savedFacing = {...figure.facing};
  Object.assign(figure,{seated:0,asleep:0,armReach:1,first:true,gait:null});
  poseFigure(figure,actor,null,false,0,0,0);
  figure.root.updateMatrixWorld(true);
  figure.cartWrists = wristHeight(figure);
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
  Object.assign(figure,{seated,asleep,armReach,first,gait});
  Object.assign(figure.facing,savedFacing);
  if (!weight) return undefined;
  centre.divideScalar(weight);
  return {spread:centre.x, height:centre.y, back:centre.z-HANDCART.axleAhead+.055};
}

// How high the wrists are over the person's feet, on average: the measure `tipCart` follows.
const wristAt = new THREE.Vector3();
function wristHeight(figure) {
  figure.root.updateMatrixWorld(true);
  const left = figure.joints.handL.bone.getWorldPosition(wristAt).y;
  return (left + figure.joints.handR.bone.getWorldPosition(wristAt).y) / 2 - figure.root.position.y;
}

// The barrow is placed from its pusher's hands (docs/ART_LINE.md, "Movement follows the ground"). Over a long stride
// the legs bring the hips down, and the hands, held out on the grips, come down with them; the barrow tips on its axle
// so that its handles stay at the hands' height (NIGHT-2-OUTLINES-RECUT, 8 December 2026: they left the grips by up to
// 12 cm). The grips run along the shafts, so the little the hands move forward or back stays on them. Standing, or
// letting go, it rests level as `fitCart` fitted it.
function tipCart(figure, cart) {
  const {grip} = figure.cart.root.userData, up = grip.height - HANDCART.wheelRadius, length = Math.hypot(up, grip.back);
  const holding = Math.min(1, Math.max(0, (figure.armReach - .8) / .2));
  const fall = figure.cartWrists === undefined ? 0 : (wristHeight(figure) - figure.cartWrists) * holding;
  figure.cart.pitch = Math.asin(Math.max(-1, Math.min(1, (up + fall) / length))) - Math.asin(up / length);
  figure.cart.update(cart, figure.cart.shift, figure.cart.pitch);
}

// --- Feet that carry the weight (PEOPLE-MOTION-STORY) ----------------------------------------------------------------
// Kyle saw people whose legs moved in ways no body with bones can (8 December 2026). Each foot is now a thing on the
// ground: while it carries the weight it stays where it landed, and the leg is drawn to it from the hip (a hip that
// pitches and rolls, a knee that only bends forward, an ankle that keeps the foot flat or lifts the heel). How far the
// feet go and how fast they step follows how far the person actually moves, never the clock. A person who stops steps
// both feet back under the hips; one who turns, sits or stands up steps the feet to their new places, one at a time.

// Each leg as the body stands, in the person's own frame (forward +z, the right hand at +x, up +y, the ground at 0):
// where its hip, knee and ankle are, the thigh and shin between them, how high the ankle stands over the sole and how
// far the sole reaches ahead of the ankle (`toe`) and behind it (`heel`). `seat` is where the ankle rests while the
// person sits (the old seated pose: thighs forward, knees bent and a little apart), and `seatDrop` how far the hips
// come down to sit.
const SIT_LEGS = Object.freeze({thigh: -1.43, shin: 1.65, roll: .23});
const chainMatrix = new THREE.Matrix4();
// The angle from line `a` to line `b` seen from the person's side (about the left-to-right axis).
const sideBend = (a, b) => Math.atan2(a.y * b.z - a.z * b.y, a.dot(b));
function legRig(root, joints, body, soles) {
  root.updateMatrixWorld(true);
  const at = name => joints[name].bone.getWorldPosition(new THREE.Vector3());
  const point = new THREE.Vector3(), legs = {};
  for (const [side, sign] of SIDES) {
    const hip = at('thigh' + side), knee = at('shin' + side), ankle = at('foot' + side);
    let low = Infinity, toe = -Infinity, heel = Infinity;
    for (const index of soles) {
      body.getVertexPosition(index, point).applyMatrix4(body.matrixWorld);
      if (point.x * sign > 0) low = Math.min(low, point.y);
    }
    // The underside of the foot, seen from the side: its lowest point in each centimetre from heel to toe. The foot
    // rolls on the flat of its sole (the points within 6 mm of the ground; a boot's toe that turns up off the ground is
    // no place to roll on), and the whole underside stays above the ground as it rolls.
    const bins = new Map();
    for (let index = 0; index < body.geometry.attributes.position.count; index++) {
      body.getVertexPosition(index, point).applyMatrix4(body.matrixWorld);
      if (point.x * sign <= 0 || point.y > low + .04) continue;
      const bin = Math.round(point.z / .01), best = bins.get(bin);
      if (!best || point.y < best.y) bins.set(bin, {index, y: point.y, z: point.z});
      if (point.y < low + .006) { toe = Math.max(toe, point.z); heel = Math.min(heel, point.z); }
    }
    const profile = [...bins.values()].map(({index, y, z}) => ({index, y: y - ankle.y, z: z - ankle.z}));
    const thigh = knee.clone().sub(hip), shin = ankle.clone().sub(knee);
    rotation.setFromEuler(angles.set(SIT_LEGS.thigh, 0, sign * SIT_LEGS.roll));
    const seat = shin.clone().applyAxisAngle(X_AXIS, SIT_LEGS.shin).add(thigh).applyQuaternion(rotation).add(hip);
    // The joints from the body's model down to the ankle, to read where the ankle really is.
    const chain = [];
    for (let node = joints['foot' + side].bone; node && node !== root; node = node.parent) chain.unshift(node);
    // A point on the foot (the middle of its sole), held in the foot's own frame, to measure the ankle's bend by where
    // the knee, ankle and foot really are: on a body drawn unevenly, or a foot turned out, the bend seen from the side
    // differs from the turn given to the joint.
    const middle = profile.reduce((sum, p) => sum.add(point.set(0, p.y, p.z)), new THREE.Vector3())
      .divideScalar(Math.max(1, profile.length)).add(ankle);
    middle.x = ankle.x;
    chainMatrix.identity();
    for (const node of chain) { node.updateMatrix(); chainMatrix.multiply(node.matrix); }
    const sole = middle.clone().applyMatrix4(chainMatrix.clone().invert());
    legs[side] = {side, sign, hip, thigh, shin, ankle, seat, profile, soles: profile.map(point => point.index), chain,
      knee0: joints['shin' + side].bone, sole, bend: sideBend(shin, middle.clone().sub(ankle)), bias: 0,
      length: ankle.distanceTo(hip),
      rise: ankle.y - low, toe: Math.max(.03, toe - ankle.z), heel: Math.max(.02, ankle.z - heel),
      knee: joints['shin' + side].limit};
  }
  // A body drawn wider, narrower or shallower than its rig (the cast list's width, or a scale in its model) reaches less
  // far, or further, across and forward than up and down: `spread` turns a distance across and forward into the rig's
  // own measure against its height.
  const scale = new THREE.Vector3();
  new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(joints.pelvis.bone.parent.matrixWorld)
    .decompose(new THREE.Vector3(), new THREE.Quaternion(), scale);
  return {pelvis: at('pelvis'), legs, length: (legs.L.length + legs.R.length) / 2,
    spread: {x: scale.y / scale.x, z: scale.y / scale.z},
    seatDrop: Math.max(legs.L.rise - legs.L.seat.y, legs.R.rise - legs.R.seat.y)};
}

// Where a leg's ankle is now, in the person's frame, read from the joints themselves.
function ankleNow(leg, out) {
  chainMatrix.identity();
  for (const node of leg.chain) { node.updateMatrix(); chainMatrix.multiply(node.matrix); }
  return out.setFromMatrixPosition(chainMatrix);
}
// How far the ankle is bent from standing, seen from the side, read from where the knee, ankle and middle of the sole
// are now (radians, positive as the toes point down).
const kneeNow = new THREE.Vector3(), ankleSeen = new THREE.Vector3(), soleNow = new THREE.Vector3();
function ankleBendNow(leg) {
  chainMatrix.identity();
  for (const node of leg.chain) {
    node.updateMatrix();
    chainMatrix.multiply(node.matrix);
    if (node === leg.knee0) kneeNow.setFromMatrixPosition(chainMatrix);
  }
  ankleSeen.setFromMatrixPosition(chainMatrix);
  soleNow.copy(leg.sole).applyMatrix4(chainMatrix).sub(ankleSeen);
  return wrapAngle(sideBend(ankleSeen.sub(kneeNow), soleNow) - leg.bend);
}

const frac = value => value - Math.floor(value);
const clamp01 = value => Math.min(1, Math.max(0, value));
const ease = value => value * value * (3 - 2 * value);
const wrapAngle = value => value - 2 * Math.PI * Math.round(value / (2 * Math.PI));
// A step taken standing (to turn, to stop, to sit down or to stand up): how long it takes, how high the ankle rises
// (shares of the leg), and how far a foot may be from its place, or turned from the body, before it steps.
const STEP = Object.freeze({time: .3, lift: .07, off: .035, turn: .35});
// PEOPLE-WALK-NATURAL: standing at ease after a walk. `reach`: how far (a share of the leg) a foot may stand ahead of
// or behind its place; `ahead`: how far ahead of its place (a share of the leg) the foot in the air lands, if it was
// all the way through its step; `land`: the least and most time that last step takes, and the time a whole step would
// take; `step` and `lift`: how long a foot takes to step back into place, and how high it rises (a share of the leg).
const REST = Object.freeze({reach: .07, ahead: .05, land: [.15, .4, .5], step: .4, lift: .035});
// When a swinging foot moves on over the ground: from `[0]` of the way through its swing, for `[1]` of it. A walking foot
// arrives early and is set down; a running foot arrives as it lands, or the body would still be far behind it.
const SETTLE = Object.freeze({walk: [.05, .8], run: [.02, .96]});

// Where a foot stands, in the gait's ground: under its hip as the body stands (or where it rests seated), and `ahead`
// metres on along `dir`.
function footHome(rig, side, at, yaw, seated, ground, ahead = 0, dir = null) {
  const spot = seated ? rig.legs[side].seat : rig.legs[side].ankle;
  const s = Math.sin(yaw), c = Math.cos(yaw);
  return {x: at.x - ground.x + spot.x * c + spot.z * s + (dir ? dir.x * ahead : 0),
    z: at.z - ground.z - spot.x * s + spot.z * c + (dir ? dir.z * ahead : 0)};
}

// PEOPLE-WALK-NATURAL: each person's own way of walking, the same every time for that person: `stride`, a share of the
// stride the rule gives the leg (shorter with a load in the hands or on the back); `arms`, a share of the usual arm
// swing; `lead`, the foot set off with from standing square (from `walkOffset`, which also sets the person's beat before
// setting off, so people told to walk together set off at different places in the step); `into`, how far through its
// swing the first foot starts;
// `pause`, how long the person stands after stopping before stepping a foot back into place, if it needs it; `wander`,
// how much the stride lengthens and shortens as the person walks on, and over how many metres (`wave`), so no two
// people stay in step for long.
const HABIT = Object.freeze({stride: [.91, .99], wander: .05, wave: [3, 5], loaded: .93, arms: [.8, 1.2], loadedArms: .7, into: [.4, .6], pause: [.25, .5]});
const between = ([low, high], k) => low + (high - low) * k;
function walkHabit(person) {
  const id = person.id, loaded = Object.hasOwn(FAMILY_POSES, id) || carrying.has(person.action);
  return {stride: between(HABIT.stride, personNumber(id, 2)) * (loaded ? HABIT.loaded : 1),
    arms: between(HABIT.arms, personNumber(id, 3)) * (loaded ? HABIT.loadedArms : 1),
    lead: walkOffset(person) < .5 ? 'R' : 'L', into: between(HABIT.into, personNumber(id, 5)),
    pause: between(HABIT.pause, personNumber(id, 6)), wave: between(HABIT.wave, personNumber(id, 7)),
    phase: 2 * Math.PI * personNumber(id, 8)};
}
// PEOPLE-REST-ARMS-AND-SKIRT: arms at ease. A person standing carries each forearm bent at the elbow (`elbow`, from the
// person's id), the upper arm a little forward (`forward`) and in to the side (`in`; the bodies are built with the arms
// about 15 degrees out), so the hands hang over the front of the thighs, and the forearm turned (`turn`, about the
// upright, mirrored for the left arm or one elbow bends more than the other) and the hand turned at the wrist (`wrist`,
// round 2: the bodies' hands are built palm forward, as photographed, and a turned forearm alone swung the hands in
// front of the body) so the palms face the thighs, not forward;
// the ease comes in at `rate` a second as the walk stops and goes as it starts. Walking, the elbow bends up to
// `swingElbow` more on the forward swing. The arm swing is a pendulum (`swing` radians a second, damped by `damp`) that
// follows the stride while the person walks and is let go as the walk ends, so the arms come to rest over about half a
// second instead of on the frame the feet do.
const EASE = Object.freeze({elbow: [.24, .38], forward: [0, .05], turn: -.25, wrist: -.9, in: .12, rate: 4, swingElbow: .2, swing: 6, damp: .45});
// A body whose coat stands out from the hips holds its arms out at rest by this much more (radians), so the hands hang
// beside the thighs, not on the coat's front (round 3: the bedroll Walker's flared tunic).
const EASE_WIDE = Object.freeze({'walker-2': .35});
// A body with an open hand shape (the walker bodies, PEOPLE-REST-ARMS-AND-SKIRT and PEOPLE-WAVE-AND-SHOWN-HANDS)
// waves and shows its hands with the open palm toward the person it faces: [pitch, yaw, roll] of the right arm,
// mirrored for the left. The wave (PEOPLE-REST-ARMS-AND-SKIRT round 5) stands the elbow out a little below the
// shoulder with the hand just above it, fingers up and out, the palm forward, the hand rocking side to side at the
// wrist (`turn`, in the hand's pitch, which moves the fingers in the palm's plane): on all four bodies the waving palm
// lies within 12 degrees of forward (18 as the hand rocks), the elbow bends 73 to 75 degrees and the wrist 12 to 16.
// Shown hands (round 4) are raised in front of the chest, the elbows low and the wrists bent back, the palms forward and
// a little up and the fingers up and out: the wrist 0.27 to 0.31 m out from the shoulder and 0.09 to 0.13 m below it,
// the elbow bent 90 to 93 degrees and the wrist 32 to 35. Round 5's wider shown hands read as a shrug, and a gentler
// wrist in the same place turns the fingers out to the side, which reads the same way (PEOPLE-WAVE-AND-SHOWN-HANDS
// round 1). The sleeve at the bent elbow and the cuff at the bent wrist are mended in the bodies, not here. Found by
// posing each walker body's arm as poseBone does and reading where the palm faces. Other bodies keep the older poses:
// their hands are built differently.
const OPEN_ARMS = Object.freeze({
  wave: {upper: [-1.06, .71, .15], forearm: [-1.25, 0, .1], hand: [-.2, -.17, .15], turn: .15},
  show: {upper: [-.55, .06, .01], forearm: [-1.72, .3, .3], hand: [-.42, -.49, .3]},
});
function easeHabit(id) {
  return {elbow: between(EASE.elbow, personNumber(id, 9)), forward: between(EASE.forward, personNumber(id, 10))};
}
// The person's share of the stride with its wander, `walked` metres on.
const strideShare = (habit, walked) => habit.stride * (1 + HABIT.wander * Math.sin(2 * Math.PI * walked / habit.wave + habit.phase));
// PEOPLE-WALK-NATURAL round 2: over the last `strides` strides of a walk, a walker lengthens or shortens the stride
// (within the stride's own limits, src/stride.js; no more than `longer` times the usual, nor past `tallest` of the
// height, where a hip reaches past its range behind) so that the body arrives
// as one foot swings past the other, half way through its swing (`R` at phase `pass`, `L` half a stride on). Then the feet are close together at the stop, the foot
// in the air comes down beside the other, and no step reaches ahead of a body that is about to stand. In round 1 the
// body could arrive with the feet a full stride apart, held in a low, wide stance (a fencer's lunge, the look judge).
const ARRIVE = Object.freeze({strides: 3, pass: (1 + WALK_STANCE) / 2, longer: 1.12, tallest: .82});
function walkLeft(person, at) {
  // A person told to stand has no walk left (the path is cleared as the walk ends); one moved without a path of its own
  // (a routine that places the person each frame) or round a loop is never near the end of one.
  if (person.action === 'stand') return 0;
  if (!person.path?.length || person.loop) return Infinity;
  let left = 0, from = at;
  for (let k = person.nextPoint ?? 0; k < person.path.length; k++) {
    left += Math.hypot(person.path[k].x - from.x, person.path[k].z - from.z);
    from = person.path[k];
  }
  return left + (person.beyond ?? 0);
}

function newGait(rig, person, at, yaw, seated) {
  const ground = {x: 0, z: 0}, feet = {}, habit = walkHabit(person);
  const stride = walkStride(rig.length, STORY_FIGURES[person.figure ?? person.id].height, habit.stride);
  for (const [side] of SIDES) feet[side] = {...footHome(rig, side, at, yaw, seated, ground), yaw, pitch: 0, swing: null};
  return {feet, ground, last: {x: at.x, z: at.z, distance: person.distance ?? 0}, u: 0, still: 1, speed: 0,
    moving: false, motion: 0, run: 0, drop: 0, dir: {x: Math.sin(yaw), z: Math.cos(yaw)}, running: false,
    stride, duty: WALK_STANCE, ahead: stride * WALK_STANCE / 2, rise: WALK.lift * rig.length,
    early: .8, habit, rest: null};
}

// A foot in the air: from where it left (and how high it was then) to `to`, `s` of the way through its swing; a swing
// that began part way (a person setting off from standing) counts from `start`.
function lift(foot, start, height = 0) {
  return {from: {x: foot.x, z: foot.z}, height, yaw: foot.yaw, pitch: foot.pitch, start, s: start, to: null, timed: false,
    settle: SETTLE.walk};
}
function land(foot) {
  Object.assign(foot, foot.swing.to);
  foot.yaw = foot.swing.toYaw;
  foot.swing = null;
}
// Where a swinging foot is now, and how high its ankle has risen. It rises a little before it moves on and comes down
// the last part of the way without moving on, so it neither scuffs as it leaves nor slides as it lands.
function swingPlace(foot, rise, early) {
  const w = foot.swing, q = clamp01((w.s - w.start) / Math.max(1e-6, 1 - w.start));
  const on = ease(clamp01((q - w.settle[0]) / w.settle[1]));
  return {x: w.from.x + (w.to.x - w.from.x) * on, z: w.from.z + (w.to.z - w.from.z) * on,
    yaw: w.yaw + wrapAngle(w.toYaw - w.yaw) * on,
    lift: w.height * (1 - q) + rise * Math.sin(Math.PI * Math.pow(q, early)), pitch: w.pitch * (1 - q) * (1 - q), q};
}

// Moves the feet on for this frame, from how far the person moved since the last one. `at` and `yaw` are where the body
// stands and faces. A person held in place while the person's walked distance runs on (a camera stand, a check that sets the
// distance) walks on the spot: the ground slides back under the feet.
function moveFeet(figure, person, at, yaw, dt) {
  const {rig} = figure, leg = rig.length, height = STORY_FIGURES[person.figure ?? person.id].height;
  const seated = person.action === 'sit';
  let g = figure.gait;
  if (!g || Math.hypot(at.x - g.last.x, at.z - g.last.z) > 1.5) g = figure.gait = newGait(rig, person, at, yaw, seated);
  const dx = at.x - g.last.x, dz = at.z - g.last.z, moved = Math.hypot(dx, dz);
  const walked = (person.distance ?? 0) - g.last.distance;
  Object.assign(g.last, {x: at.x, z: at.z, distance: person.distance ?? 0});
  const held = walked > moved + 1e-6 && walked < 1 ? walked - moved : 0;
  const travel = moved + held;
  if (moved > 1e-5) { g.dir.x = dx / moved; g.dir.z = dz / moved; }
  else if (held) { g.dir.x = Math.sin(yaw); g.dir.z = Math.cos(yaw); }
  g.ground.x -= g.dir.x * held; g.ground.z -= g.dir.z * held;
  if (dt > 0) {
    g.speed += (travel / dt - g.speed) * (1 - Math.exp(-dt / .15));
    g.still = travel > 4e-4 ? 0 : g.still + dt;
  }
  // A frame without movement holds the gait as it is (a stop is only a stop once the body has been still a moment).
  const moving = g.still < .07;
  if (travel > 0) {
    const running = person.action === 'run' || g.speed > 2.6;
    let stride = running ? runStride(leg, height, g.speed) : walkStride(leg, height, strideShare(g.habit, person.distance ?? 0));
    const left = running ? Infinity : walkLeft(person, at);
    if (left < ARRIVE.strides * stride) {
      // The stride, within its limits, that brings the phase to a foot's mid-swing as the walk ends, nearest the usual.
      // Measured against the person's own stride without its wander, so a plan once found holds to the end.
      const usual = walkStride(leg, height, g.habit.stride);
      const least = walkStride(leg, height, 0), most = Math.min(walkStride(leg, height, 9), Math.max(usual, Math.min(usual * ARRIVE.longer, ARRIVE.tallest * height)));
      let best = null;
      for (let k = 0; k < 10; k++) {
        const target = Math.floor(2 * g.u) / 2 + (ARRIVE.pass % .5) + k / 2;
        if (target <= g.u + 1e-6) continue;
        // This frame's step and the rest of the walk, over what is left of the phase to the target.
        const fit = (travel + left) / (target - g.u);
        if (fit < least - 1e-9 || fit > most + 1e-9) continue;
        if (!best || Math.abs(fit - usual) < Math.abs(best - usual)) best = fit;
      }
      if (best) stride = best;
    }
    Object.assign(g, {stride, running, duty: running ? runDuty(leg, stride) : WALK_STANCE,
      ahead: running ? RUN.ahead * leg : stride * WALK_STANCE / 2, rise: (running ? RUN.lift : WALK.lift) * leg,
      early: running ? .6 : .8});
  }
  const {stride, duty, ahead, running} = g;
  const blend = 1 - Math.exp(-10 * dt);
  g.run += ((moving && running ? 1 : 0) - g.run) * blend;
  g.motion += ((moving ? 1 : 0) - g.motion) * blend;
  if (moving && (travel > 0 || !g.moving)) {
    if (!g.moving) {
      // Setting off: the foot already in the air, or else the one further behind, or from standing square the person's
      // own foot, is part way through its swing (the person's own share); the other carries the weight where it stands.
      const along = side => g.feet[side].x * g.dir.x + g.feet[side].z * g.dir.z;
      const lead = g.feet.L.swing ? 'L' : g.feet.R.swing ? 'R' : along('L') < along('R') - .03 ? 'L'
        : along('R') < along('L') - .03 ? 'R' : g.habit.lead;
      const p = duty + (1 - duty) * g.habit.into;
      g.rest = null;
      g.u = p - (lead === 'L' ? .5 : 0);
      const foot = g.feet[lead];
      if (foot.swing) {
        const now = swingPlace(foot, foot.swing.timed ? foot.swing.rise ?? STEP.lift * leg : g.rise, foot.swing.timed ? .8 : g.early);
        Object.assign(foot, {x: now.x, z: now.z, yaw: now.yaw, pitch: foot.swing.drawn ?? now.pitch});
        foot.swing = lift(foot, p, now.lift);
      } else foot.swing = lift(foot, (p - duty) / (1 - duty));
      foot.swing.start = (p - duty) / (1 - duty);
    }
    g.u += travel / stride;
    for (const [side] of SIDES) {
      const foot = g.feet[side], p = frac(g.u + (side === 'L' ? .5 : 0));
      // A foot in the air comes down when its phase comes round again; one on the ground lifts once its share is done.
      const wrapped = foot.p !== undefined && p < foot.p - .5;
      foot.p = p;
      if (foot.swing && !foot.swing.timed && wrapped) land(foot);
      if (p >= duty || foot.swing && !foot.swing.timed) {
        const s = clamp01((p - duty) / (1 - duty));
        if (!foot.swing) foot.swing = lift(foot, s);
        else if (foot.swing.timed) {
          const now = swingPlace(foot, foot.swing.rise ?? STEP.lift * leg, .8);
          Object.assign(foot, {x: now.x, z: now.z, yaw: now.yaw, pitch: foot.swing.drawn ?? now.pitch});
          foot.swing = lift(foot, Math.min(s, .9), now.lift);
        }
        foot.swing.s = Math.max(foot.swing.s, s);
        foot.swing.settle = running ? SETTLE.run : SETTLE.walk;
        foot.swing.to = footHome(rig, side, at, yaw, false, g.ground, (1 - p) * stride + ahead, g.dir);
        foot.swing.toYaw = yaw;
      }
    }
  } else if (!moving) {
    // A walker who stops (not one who runs or sits) stands at ease: a foot may stand up to `reach` ahead of or behind
    // its place, and a foot that must step waits the person's own pause and steps slowly and low.
    if (g.moving && !g.running && !seated) g.rest = {since: 0, reach: REST.reach * leg};
    if (g.rest) g.rest.since += dt;
    if (seated) g.rest = null;
    for (const [side] of SIDES) {
      const foot = g.feet[side];
      foot.p = undefined;
      if (!foot.swing) continue;
      if (!foot.swing.timed) {
        // Stopping with a foot in the air: walking, it finishes its step, shortened, landing a little ahead of its place
        // as far as it had come through the step, in the time the step had left; running or sitting, it comes down under
        // its hip.
        const now = swingPlace(foot, g.rise, g.early);
        Object.assign(foot, {x: now.x, z: now.z, yaw: now.yaw, pitch: foot.swing.drawn ?? now.pitch});
        const q = now.q, easy = !!g.rest;
        foot.swing = {...lift(foot, 0, now.lift), timed: true, time: 0,
          duration: easy ? Math.min(REST.land[1], Math.max(REST.land[0], (1 - q) * REST.land[2])) : .25,
          ahead: easy ? REST.ahead * leg * q * q * (3 - 2 * q) : 0};
      }
      const w = foot.swing;
      w.time += dt;
      w.s = clamp01(w.time / w.duration);
      w.to = footHome(rig, side, at, yaw, seated, g.ground, w.ahead ?? 0, g.dir);
      w.toYaw = yaw;
      if (w.s >= 1) land(foot);
    }
    if (!g.feet.L.swing && !g.feet.R.swing) {
      // The foot furthest from its place (or most turned from the body) steps there; at ease, a foot ahead of or behind
      // its place by no more than `reach` is in its place.
      const reach = g.rest?.reach ?? 0, s = Math.sin(yaw), c = Math.cos(yaw);
      let worst = null, most = 1;
      for (const [side] of SIDES) {
        const foot = g.feet[side], home = footHome(rig, side, at, yaw, seated, g.ground);
        const dx = foot.x - home.x, dz = foot.z - home.z, along = dx * s + dz * c, across = dx * c - dz * s;
        const off = Math.hypot(Math.max(0, Math.abs(along) - reach), across) / STEP.off + Math.abs(wrapAngle(foot.yaw - yaw)) / STEP.turn;
        if (off > most) { most = off; worst = side; }
      }
      if (worst && (!g.rest || g.rest.since >= g.habit.pause)) {
        const foot = g.feet[worst];
        foot.swing = {...lift(foot, 0), timed: true, time: 0, duration: g.rest ? REST.step : STEP.time,
          rise: g.rest ? REST.lift * rig.length : undefined, to: footHome(rig, worst, at, yaw, seated, g.ground), toYaw: yaw};
      }
    }
  }
  g.moving = moving;
  g.seated = seated;
}

// The leg drawn from its hip to its ankle: the knee's bend (a shin pitch) that makes the leg as long as the hip-to-ankle
// distance, then the thigh's turn that lays the bent leg along that line with the knee forward of it, square to the
// line in the person's own upright plane (so a heel kicked up behind still has its knee in front, never to the side).
// `out.turn` is the thigh's turn, `out.knee` the shin's pitch, and `out.tilt` the shin's tilt from standing, positive as
// the knee comes forward over the ankle.
const reach = new THREE.Vector3(), legLine0 = new THREE.Vector3(), kneeSide0 = new THREE.Vector3();
const legLine1 = new THREE.Vector3(), kneeSide1 = new THREE.Vector3(), shinNow = new THREE.Vector3();
const frame0 = new THREE.Matrix4(), frame1 = new THREE.Matrix4(), across0 = new THREE.Vector3(), across1 = new THREE.Vector3();
function kneeSide(line, out, yaw = 0) {
  // Square to the line, on its front: the line turned a quarter forward about the left-to-right axis of the way the
  // foot faces (`yaw` from the body's), so the knee and the foot point the same way.
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const z = line.x * s + line.z * c;
  out.set(line.y * s, -z, line.y * c).negate();
  if (out.lengthSq() < 1e-8) out.set(s, 0, c);
  return out.addScaledVector(line, -out.dot(line)).normalize();
}
function solveLeg(leg, hip, ankle, out, yaw = 0) {
  const t = leg.thigh, s = leg.shin;
  reach.subVectors(ankle, hip);
  const a = t.y * s.y + t.z * s.z, b = t.z * s.y - t.y * s.z, c = t.x * s.x;
  const want = (reach.lengthSq() - t.lengthSq() - s.lengthSq() - 2 * c) / (2 * Math.hypot(a, b));
  const knee = Math.min(leg.knee[1], Math.max(leg.knee[0], Math.atan2(b, a) + Math.acos(Math.min(1, Math.max(-1, want)))));
  shinNow.copy(s).applyAxisAngle(X_AXIS, knee);
  legLine0.copy(t).add(shinNow).normalize();
  kneeSide0.copy(t).addScaledVector(legLine0, -t.dot(legLine0));
  if (kneeSide0.lengthSq() < 1e-8 * t.lengthSq()) kneeSide(legLine0, kneeSide0); else kneeSide0.normalize();
  legLine1.copy(reach).normalize();
  kneeSide(legLine1, kneeSide1, yaw);
  across0.crossVectors(legLine0, kneeSide0);
  across1.crossVectors(legLine1, kneeSide1);
  frame0.makeBasis(legLine0, kneeSide0, across0);
  frame1.makeBasis(legLine1, kneeSide1, across1);
  frame1.multiply(frame0.transpose());
  (out.turn ??= new THREE.Quaternion()).setFromRotationMatrix(frame1);
  out.knee = knee;
  shinNow.applyQuaternion(out.turn);
  out.tilt = Math.atan2(s.z, -s.y) - Math.atan2(shinNow.z, -shinNow.y);
  return out;
}

// Where the ankle is over a foot that stands at `x`,`z` (the ankle's place when the foot is flat) with its toes
// pitched down by `pitch` (radians; negative lifts the toes): a foot rolls up onto its toes, or back onto its heel.
function pivot(leg, pitch, out) {
  const c = Math.cos(pitch), s = Math.sin(pitch);
  out.on = pitch >= 0 ? leg.toe * (1 - c) + leg.rise * s : -leg.heel * (1 - c) + leg.rise * s;
  out.up = 0;
  for (const point of leg.profile) out.up = Math.max(out.up, point.z * s - point.y * c);
  return out;
}

const hipAt = new THREE.Vector3(), ankleAt = new THREE.Vector3(), pelvisTurn = new THREE.Quaternion();
const footTurn = new THREE.Quaternion(), shinTurn = new THREE.Quaternion();
const aim = new THREE.Vector3(), miss = new THREE.Vector3(), actual = new THREE.Vector3();
const legPose = {L: {}, R: {}}, footPlace = {L: {}, R: {}}, lifted = {};
// Poses both legs to where the feet are this frame and returns how far the hips sit below standing. `under` undoes the
// pelvis's turn (`turn`) so each leg keeps its own line; `drop` is how far the hips should come down (sitting, running),
// and the legs' reach may bring them lower still.
function fitLegs(figure, at, yaw, turn, under, drop) {
  const {rig, gait: g, joints} = figure;
  const s = Math.sin(yaw), c = Math.cos(yaw);
  for (const [side] of SIDES) {
    const foot = g.feet[side], place = foot.swing ? swingPlace(foot, foot.swing.timed ? foot.swing.rise ?? STEP.lift * rig.length : g.rise,
      foot.swing.timed ? .8 : g.early) : {x: foot.x, z: foot.z, yaw: foot.yaw, lift: 0, pitch: foot.pitch};
    const wx = place.x + g.ground.x - at.x, wz = place.z + g.ground.z - at.z;
    Object.assign(footPlace[side], {x: wx * c - wz * s, z: wx * s + wz * c, lift: place.lift, yaw: wrapAngle(place.yaw - yaw),
      pitch: foot.swing ? place.pitch : foot.pitch, planted: !foot.swing});
  }
  let low = drop;
  for (let pass = 0; pass < 3; pass++) {
    low = drop;
    for (const [side] of SIDES) {
      const leg = rig.legs[side], f = footPlace[side];
      if (pass) f.pitch = f.next;
      pivot(leg, f.pitch, lifted);
      ankleAt.set(f.x + Math.sin(f.yaw) * lifted.on, f.lift + lifted.up, f.z + Math.cos(f.yaw) * lifted.on);
      f.ankle = f.ankle ?? new THREE.Vector3();
      f.ankle.copy(ankleAt);
      hipAt.copy(leg.hip).sub(rig.pelvis).applyQuaternion(turn).add(rig.pelvis);
      f.hip = f.hip ?? new THREE.Vector3();
      f.hip.copy(hipAt);
      const across = Math.hypot((ankleAt.x - hipAt.x) * rig.spread.x, (ankleAt.z - hipAt.z) * rig.spread.z);
      const longest = leg.length * (!g.moving ? 1 : g.running ? .985 : .995);
      low = Math.min(low, ankleAt.y + Math.sqrt(Math.max(0, longest * longest - across * across)) - hipAt.y);
    }
    for (const [side] of SIDES) {
      const leg = rig.legs[side], f = footPlace[side], pose = legPose[side];
      solveLeg(leg, f.hip.setY(f.hip.y + low), f.ankle, pose, f.yaw);
      // A foot carrying the weight lies flat until the ankle would bend further than it can; then the heel lifts.
      // A foot in the air eases from how it left the ground towards flat, within the ankle's range.
      // The next pass (and the next frame) places the ankle for this pitch; this pass draws the one it placed it for.
      f.next = f.planted ? Math.max(0, pose.tilt + FOOT_RANGE[0] - leg.bias) :
        Math.min(pose.tilt + FOOT_RANGE[1] - leg.bias, Math.max(pose.tilt + FOOT_RANGE[0] - leg.bias, f.pitch));
    }
  }
  figure.model.position.y = figure.baseY + low;
  for (const [side] of SIDES) {
    const pose = legPose[side], f = footPlace[side], leg = rig.legs[side];
    if (f.planted) g.feet[side].pitch = f.next;
    else g.feet[side].swing.drawn = f.pitch;
    const thigh = joints['thigh' + side];
    const draw = () => {
      shinTurn.copy(under).multiply(pose.turn);
      thigh.bone.quaternion.copy(thigh.inverse).multiply(shinTurn).multiply(thigh.parent).multiply(thigh.rest);
      poseBone(joints['shin' + side], pose.knee);
    };
    draw();
    // A rig that does not turn quite as the standing body measures (a body scaled unevenly) puts the ankle a little
    // off: aim again by the miss, twice at most.
    aim.copy(f.ankle);
    for (let k = 0; k < 2; k++) {
      miss.subVectors(ankleNow(leg, actual), f.ankle);
      if (miss.lengthSq() < 1e-6) break;
      solveLeg(leg, f.hip, aim.sub(miss), pose, f.yaw);
      draw();
    }
    // The foot keeps within the ankle's range against the shin as it is finally drawn.
    f.pitch = Math.min(pose.tilt + FOOT_RANGE[1] - leg.bias, Math.max(pose.tilt + FOOT_RANGE[0] - leg.bias, f.pitch));
    // The foot's own turn: flat on the ground (or on its toes or heel), facing where it was put down.
    const joint = joints['foot' + side];
    const drawFoot = () => {
      footTurn.setFromAxisAngle(X_AXIS, pose.knee);
      shinTurn.copy(pose.turn).multiply(footTurn).invert();
      footTurn.setFromEuler(angles.set(f.pitch, f.yaw, 0));
      shinTurn.multiply(footTurn);
      joint.bone.quaternion.copy(joint.inverse).multiply(shinTurn).multiply(joint.parent).multiply(joint.rest);
    };
    drawFoot();
    // The ankle's bend as it is seen (the knee, ankle and sole where they really are) can differ a little from the turn
    // given to the foot: on a body drawn unevenly, or a foot turned out from the way the body faces. `bias` keeps that
    // difference for the next frame's feet, and a bend seen past the ankle's range is brought back inside it now.
    const seen = ankleBendNow(leg);
    leg.bias = seen - (f.pitch - pose.tilt);
    const over = Math.min(0, seen - ANKLE_RANGE[0] - RAD) + Math.max(0, seen - ANKLE_RANGE[1] + RAD);
    if (over) {
      f.pitch -= over;
      drawFoot();
    }
  }
  return low;
}

// Mittens on strings hang straight down from their cuffs whatever the arms do: each frame a mitten's joint is turned so it
// keeps, in the person's own frame, the way it hung when the body was built (PEOPLE-REBUILD-LATER-NIGHTS, Bo).
const hangWorld = new THREE.Quaternion(), hangParent = new THREE.Quaternion();
function hangMittens(figure) {
  for (const side of 'LR') {
    const joint = figure.joints['mitten' + side];
    if (!joint?.hang) continue;
    joint.bone.parent.updateWorldMatrix(true, false);
    figure.root.getWorldQuaternion(hangWorld).multiply(joint.hang);
    joint.bone.parent.getWorldQuaternion(hangParent).invert();
    joint.bone.quaternion.copy(hangParent.multiply(hangWorld));
  }
}

// Asleep on a stool, added to the seated pose (radians): the chest slumps forward and leans a little to one side, the
// neck and head drop the chin to the chest, the upper arms hang closer to the body and the forearms lie along the
// thighs, turned in so the hands rest together in the lap.
const STOOL_SLEEP = Object.freeze({chest: .28, lean: .06, neck: .36, head: .34, tilt: .12, arm: .2, armIn: .12, forearm: -.2,
  forearmIn: .34, slightForearm: .7, slightForearmIn: .3});
// How slight a body is, from 0 (shoulders .95 of the usual width or broader) to 1 (.88, Dace's): a slight sleeper's
// forearms open further so his hands come down onto his thighs and together in his lap, where a broad or heavy one's
// stay higher, on his belly (PEOPLE-ASLEEP-POSE, round 2).
const slightness = width => Math.min(1, Math.max(0, (.95 - width) / .07));

// The line of families (PEOPLE-REBUILD-LATER-NIGHTS) carry bedding drawn in code (src/world/family-bedding.js). These
// are the arms that hold it, in place of the free arms' swing (radians, as poseBone takes them): the man's right hand
// up on his mattress and his left hand down for the child's; the woman's arms hanging, the bundle from her left hand
// and the pan from her right; the old woman's forearms folded up under her blanket, holding it shut from inside; the
// child's right hand up in the man's. Each is [upper arm pitch, yaw, roll, forearm pitch, roll], left arm then right.
const FAMILY_POSES = Object.freeze({
  'day-4-family-1': Object.freeze({L: [.05, 0, .28, -.15, 0], R: [-.72, 0, -1.05, -2.2, 0]}),
  'day-4-family-2': Object.freeze({L: [.04, 0, .12, -.12, 0], R: [.04, 0, -.12, -.12, 0]}),
  'day-4-family-3': Object.freeze({L: [.05, 0, .25, -1.7, .95], R: [.05, 0, -.25, -1.7, -.95]}),
  'day-4-family-4': Object.freeze({L: [0, 0, .06, -.1, 0], R: [-.1, 0, .9, -.2, 0]}),
});

// On watch on Night 5 (`watch`: 'fence' on the fence, 'ease' afterwards at the hearth): the man's right hand out on his
// pole, the old woman as she is by day, and the child's arms down, the small pan in the right hand. On the fence the
// woman holds her pan upright before her right shoulder; at ease it hangs from her hand as it does by day.
const FAMILY_WATCH_POSES = Object.freeze({
  'day-4-family-1': Object.freeze({L: [.04, 0, .1, -.12, 0], R: [-.5, 0, -.2, -1.2, 0]}),
  'day-4-family-2': Object.freeze({L: [.04, 0, .12, -.12, 0], R: [-.6, 0, 0, -1.75, 0]}),
  'day-4-family-3': FAMILY_POSES['day-4-family-3'],
  'day-4-family-4': Object.freeze({L: [0, 0, .2, -.1, 0], R: [0, 0, -.2, -.1, 0]}),
});
const FAMILY_EASE_POSES = Object.freeze({...FAMILY_WATCH_POSES, 'day-4-family-2': FAMILY_POSES['day-4-family-2']});

// The load is the one the figure was given when it was made (setFamilyLoad binds a load to the body at rest).
function poseFamily(figure, id, watch) {
  const {joints} = figure;
  const pose = (figure.familyLoad?.kind !== 'watch' ? FAMILY_POSES : watch === 'ease' ? FAMILY_EASE_POSES : FAMILY_WATCH_POSES)[id];
  for (const side of ['L', 'R']) {
    // `turn`: the forearm turned about its own length, which turns the hand's palm (her thumb on top on the fence).
    const [pitch, yaw, roll, forearm, twist, turn = 0] = pose[side];
    poseBone(joints['upper_arm' + side], pitch, yaw, roll);
    poseBone(joints['forearm' + side], forearm, turn, twist);
  }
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
    // Someone already seated when the scene opens is drawn seated, not sitting down.
    if (person.action === 'sit') figure.seated = 1;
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
  // Asleep on a stool (Old Smoke at the shared fire, Dunk in his chair, which holds the stool inside its seat): the legs
  // stay seated on it while the body slumps and the head drops. In the open land everyone else sleeps lying on a side.
  const seatedSleep = person.seat === 'stool';
  // Clinker on the Girder Bridge (Night 5) sits on the deck against the side girder, his knees up (poseGirderSit).
  const girder = person.id === 'clinker' && !openResident && !seatedSleep;
  const girderSit = girder ? sleep : 0;
  const flatSleep = openResident && !seatedSleep;
  const sideRest = flatSleep ? sleep : 0;
  const campSleep = flatSleep || seatedSleep || girder ? 0 : sleep;
  // Asleep on a stool the body slumps forward, the chin drops to the chest and the hands rest in the lap
  // (PEOPLE-ASLEEP-POSE: the look judge found the lying sleepers' arms, bent up by the face, read on a stool as hands
  // rubbing the eyes). Asleep lying down, the hands stay by the head.
  const stoolSleep = seatedSleep ? sleep : 0, lyingSleep = sleep - stoolSleep - girderSit;
  // The legs are drawn from where the feet are (fitLegs), except while the person lies or sleeps, or climbs, when the
  // old pose holds them and the lowest boot is put on the ground.
  const feet = sideRest <= .0001 && sleep < .02 && !person.homeSneak?.climb;
  if (feet) moveFeet(figure, person, at, facing.yaw, dt);
  else figure.gait = null;
  const gait = figure.gait;
  const motion = gait ? gait.motion : 0, running = gait ? gait.run : 0;
  // Positive while the right foot is ahead, for the arms, hips and chest. A walk counts it against the person's usual
  // step, never less (PEOPLE-REST-ARMS-AND-SKIRT): counted against the step of the moment, which falls to almost nothing
  // as a walk ends, feet 5 cm apart at the stop read as a full stride the other way and threw the arms across. A foot in
  // the air counts where it is drawn in its swing (as fitLegs places it): counted where it left the ground until it
  // landed, the arms jumped from one end of their swing to the other on the frame each foot came down.
  let stride = 0;
  if (gait) {
    const s = Math.sin(facing.yaw), c = Math.cos(facing.yaw);
    const along = side => {
      const foot = gait.feet[side], f = foot.swing ? swingPlace(foot, foot.swing.timed ? foot.swing.rise ?? STEP.lift * figure.rig.length : gait.rise,
        foot.swing.timed ? .8 : gait.early) : foot;
      return (f.x - root.position.x + gait.ground.x) * s + (f.z - root.position.z + gait.ground.z) * c;
    };
    const ahead = gait.running ? gait.ahead : Math.max(gait.ahead, walkStride(figure.rig.length, profile.height, gait.habit.stride) * WALK_STANCE / 2);
    stride = Math.max(-1, Math.min(1, (along('R') - along('L')) / (2 * ahead))) * motion;
  }
  const breath = Math.sin(clock * 1.87 + profile.index * 1.5);
  const settle = Math.sin(clock * .63 + profile.index * 2.1);
  const gesture = speaking ? .5 + .5 * Math.sin(clock * 2.4 + profile.index) : 0;
  const hipTurn = stride * .07, hipRoll = (stride * .023 + settle * .011 * (1 - motion)) * (1 - sit);
  poseBone(joints.pelvis, 0, hipTurn, hipRoll);
  // Each leg keeps its own line under the turning, rocking hips: a planted foot would swing with them.
  const turn = pelvisTurn.setFromEuler(angles.set(0, hipTurn, hipRoll));
  const hips = legLine.copy(turn).invert();
  poseBone(joints.chest, .17 * running + (push * .12 + sit * .06 - lyingSleep * .28 + stoolSleep * STOOL_SLEEP.chest) *
    (1 - running) + .011 * breath, -.07 * stride + .06 * gesture, .017 * settle + .28 * lyingSleep + STOOL_SLEEP.lean * stoolSleep);
  poseBone(joints.neck, .007 * breath + .045 * gesture + .46 * lyingSleep + STOOL_SLEEP.neck * stoolSleep,
    facing.headYaw * .68 - .10 * sleep);
  poseBone(joints.head, .035 * gesture * Math.sin(clock * 3.1) + .38 * lyingSleep + STOOL_SLEEP.head * stoolSleep,
    facing.headYaw * .32 - .10 * sleep, .33 * lyingSleep + STOOL_SLEEP.tilt * stoolSleep);
  let drop = 0;
  if (gait) {
    // The hips come down to sit, run a little low, and rise and fall over each running step.
    const leg = figure.rig.length;
    const want = figure.rig.seatDrop * sit - RUN.drop * leg * running;
    gait.drop += (want - gait.drop) * (1 - Math.exp(-12 * dt));
    const p = frac(gait.u), mid = (gait.duty + .5) / 2;
    drop = gait.drop + (gait.running ? RUN.bob * leg * Math.cos(4 * Math.PI * (p - mid)) * running : 0);
    drop = fitLegs(figure, root.position, facing.yaw, turn, hips, drop);
  }
  // The arms' own swing and their ease (EASE): the swing follows the stride while the person walks and swings on as a
  // pendulum once the walk lets it go (held by the cube of the gait's motion, so it is let go as the stop begins); the
  // ease comes in as the walk stops. A frame without time (a pose fitted to a cart, a check) moves neither.
  const arms = figure.ease ??= {swing: stride, speed: 0, ease: 1 - motion, habit: easeHabit(person.id)};
  if (dt > 0) {
    const step = Math.min(dt, .1), w = EASE.swing, held = motion ** 3, before = arms.swing;
    arms.speed += (w * w * (stride - arms.swing) - 2 * EASE.damp * w * arms.speed) * step;
    arms.swing += arms.speed * step;
    arms.swing += (stride - arms.swing) * held;
    arms.speed += ((arms.swing - before) / step - arms.speed) * held;
    arms.ease += (1 - motion - arms.ease) * (1 - Math.exp(-EASE.rate * dt));
  }
  const ease = arms.ease * (1 - push) * (1 - sit) * (1 - sleep) * (1 - running);
  const walking = motion * (1 - push) * (1 - running);
  for (const [side, sign] of SIDES) {
    const swing = sign * arms.swing;
    if (!gait) {
      const longLeg = sign < 0 ? campSleep : 0;
      poseBone(joints['thigh' + side], -1.43 * sit - .71 * campSleep + .55 * longLeg, 0, sign * .23 * sit, hips);
      poseBone(joints['shin' + side], 1.65 * sit + 1.20 * campSleep - 2.77 * longLeg);
      poseBone(joints['foot' + side], -.26 * sit - .44 * campSleep + 1.29 * longLeg);
    }
    const gestureSide = sign > 0 ? gesture : .15 * gesture;
    poseBone(joints['upper_arm' + side], swing * (.31 * (gait?.habit.arms ?? 1) + .19 * running) * (1 - push) -
      .68 * push - .43 * sit - .23 * gestureSide + STOOL_SLEEP.arm * stoolSleep - arms.habit.forward * ease, 0,
      -sign * (.055 + .10 * gestureSide + (sign < 0 ? .49 : .39) * lyingSleep + STOOL_SLEEP.armIn * stoolSleep +
      (EASE.in - (EASE_WIDE[figure.look?.body] ?? 0)) * ease));
    const slight = slightness(profile.width);
    poseBone(joints['forearm' + side], -.09 - .14 * push - .66 * sit - .29 * lyingSleep +
      (STOOL_SLEEP.forearm + STOOL_SLEEP.slightForearm * slight) * stoolSleep - .69 * running - .5 * gestureSide -
      (arms.habit.elbow - .09) * ease - EASE.swingElbow * Math.max(0, -swing) * walking, sign * EASE.turn * ease,
      -sign * ((sign < 0 ? .34 : .25) * lyingSleep + (STOOL_SLEEP.forearmIn + STOOL_SLEEP.slightForearmIn * slight) * stoolSleep));
  }
  if (Object.hasOwn(FAMILY_POSES, person.id) && person.action !== 'sit' && person.action !== 'sleep') {
    poseFamily(figure, person.id, person.watch);
    placeFamilyPole(figure);
  }
  const shapes = figure.body.morphTargetDictionary;
  const openHands = !!shapes && 'openR' in shapes;
  const waving = wave || person.action === 'wave', showing = person.action === 'show-hands';
  if (waving && openHands) {
    const {upper, forearm} = OPEN_ARMS.wave;
    poseBone(joints.upper_armR, ...upper);
    poseBone(joints.forearmR, ...forearm);
  } else if (waving) {
    poseBone(joints.upper_armR, -.65, 0, -.95);
    poseBone(joints.forearmR, -1.45, .25 * Math.sin(clock * 8), 0);
  }
  if (tinCast.has(person.id) || person.action === 'cook' || person.action === 'bank-kiln' || carrying.has(person.action))
    poseTinTask(figure, person, clock);
  if (figure.work || person.action === 'show-hands') poseWork(figure, person, clock, stride);
  if (showing && openHands) {
    const {upper, forearm} = OPEN_ARMS.show;
    for (const [side, sign] of SIDES) {
      poseBone(joints['upper_arm' + side], upper[0], sign * upper[1], sign * upper[2]);
      poseBone(joints['forearm' + side], forearm[0], sign * forearm[1], sign * forearm[2]);
    }
  }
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
      poseBone(joints.chest, .47 - .18 * running, -.08 * stride);
      poseBone(joints.neck, -.2);
      poseBone(joints.upper_armR, -.73, 0, -.14);
      poseBone(joints.forearmR, -1.03);
    }
  }
  // After bending the legs, put the weight back on the lower boot. The head
  // anchor, seated posture and moving cart handle all follow the same pose.
  // The wrist turns only on an arm at ease: never on an arm a wave, a carry, work or a seat poses, and never on a hand
  // that holds something (a held thing hangs from the hand's bone and would turn with it). It is posed every frame,
  // straight but for the ease, so a hand once turned does not keep the turn.
  const posedArms = waving || tinCast.has(person.id) || carrying.has(person.action) || figure.work ||
    ['cook', 'bank-kiln', 'show-hands', 'home-carry-sheet', 'home-hammer'].includes(person.action) || person.homeSneak ||
    sideRest > .0001 || girderSit > .0001;
  // An open hand that waves or is shown bends at the wrist as OPEN_ARMS sets.
  for (const [side, sign] of SIDES) {
    const hand = joints['hand' + side];
    if (!hand) continue;
    const {wave: {hand: waveHand, turn}} = OPEN_ARMS;
    const open = !openHands || hand.bone.children.length ? null : showing ? OPEN_ARMS.show.hand :
      waving && side === 'R' ? [waveHand[0] + turn * Math.sin(clock * 8), waveHand[1], waveHand[2]] : null;
    if (open) poseBone(hand, open[0], sign * open[1], sign * open[2]);
    else poseBone(hand, 0, posedArms || hand.bone.children.length ? 0 : sign * EASE.wrist * ease, 0);
  }
  // A walker body carries an open shape of each hand beside its relaxed one (round 3): a wave opens the waving hand,
  // and showing the hands opens both.
  if (openHands) {
    figure.body.morphTargetInfluences[shapes.openR] = waving || showing ? 1 : 0;
    figure.body.morphTargetInfluences[shapes.openL] = showing ? 1 : 0;
  }
  if (sideRest > .0001) poseSideRest(figure, sideRest, profile.height);
  else if (girder) poseGirderSit(figure, girderSit);
  else if (flatSleep || seatedSleep) {
    model.rotation.set(0, 0, 0);
    model.position.x = 0;
  }
  model.position.y = figure.baseY + drop;
  root.updateWorldMatrix(true, false);
  root.updateMatrixWorld(true);
  let lowest = Infinity;
  // Drawn from its feet, a person stands its planted feet on the ground (and leaves the hips where the legs put them
  // while both feet are in the air); otherwise the lowest boot goes on the ground.
  const soles = gait ? SIDES.flatMap(([side]) => gait.feet[side].swing ? EMPTY : figure.rig.legs[side].soles) : figure.soles;
  for (const index of soles) {
    figure.body.getVertexPosition(index, foot).applyMatrix4(figure.body.matrixWorld);
    lowest = Math.min(lowest, foot.y);
  }
  if (lowest === Infinity) lowest = root.position.y;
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
  if (girder) wearSackBlanket(figure, girderSit);
  if (figure.work) fitHandTool(figure, person.action);
}

// Fold both legs forward and stack them. The lower arm rests beneath the cheek.
// Clinker sitting against the girder (PEOPLE-REBUILD-LATER-NIGHTS): on the deck, leaning back on the low girder
// behind him, his knees drawn up and a little apart, his feet flat, his chin down and his head turned to whoever
// comes along the bridge. His left arm lies in his lap under the blanket of sacks; his right forearm rests on his
// right knee with the hand out over the blanket. `lean` tips the whole body back, in radians.
const GIRDER_SIT = Object.freeze({lean: -.32, joints: [
  ['chest', .1, 0, 0],
  ['neck', .2, .15, 0],
  ['head', .22, .3, .06],
  ['thighL', -2.42, 0, -.2],
  ['thighR', -2.42, 0, .2],
  ['shinL', 1.72, 0, 0],
  ['shinR', 1.72, 0, 0],
  ['footL', .9, 0, 0],
  ['footR', .9, 0, 0],
  ['upper_armL', -.3, 0, .25],
  ['forearmL', -.55, 0, .6],
  ['upper_armR', -1.45, 0, -.1],
  ['forearmR', .2, 0, -.6],
  ['handR', .7, 0, 0],
]});

function poseGirderSit({model, joints}, amount) {
  model.rotation.set(GIRDER_SIT.lean * amount, 0, 0);
  model.position.x = 0;
  if (amount <= .0001) return;
  for (const [name, pitch, yaw, roll] of GIRDER_SIT.joints) {
    const joint = joints[name];
    previousPose.copy(joint.bone.quaternion);
    poseBone(joint, pitch, yaw, roll);
    joint.bone.quaternion.slerp(previousPose, 1 - amount);
  }
}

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
  // A sack held in front with both hands at the waist (PEOPLE-MOTION-STORY), leaning back a little against its weight.
  'haul-sack': [-.36,-1.2,-.36,-1.2,-.12,.07],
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
    poseBone(joints.upper_armR, pose[2]+stroke, stir, person.action !== 'carry-bucket' ? -.21 :
      tools ? MOSS_TOOLS.pailSpread : figure.bucket ? BUCKET.spread : -.21);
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

// What the town's carriers carry (PEOPLE-MOTION-STORY). A hauler holds a sack in front of the body with both hands, one
// on each side of it; the child carries a bucket by its bail in the right hand. On 8 Dec the sacks rode on a shoulder
// or the back while both hands closed on nothing in front of the chest, the porter carried two sacks at once, and the
// child's bucket hung through the child's hip. Cinder's sack is built here; the Tin people's drawn sacks
// (`<id>_haul-sack_*` in their model) are held the same way, so the porter carries one sack.
// Each frame the sack is set between the palms as they are drawn: its middle midway between them, its width the gap
// between them less `inset` on each side, so each hand holds its side wherever the arms are, and no deeper than the room
// between the hands and the body's front less `clear` (within `depth`). The hands hold it at its widest within `band`
// of its height from its middle. Sizes in metres.
const HELD_SACK = Object.freeze({inset: .005, clear: .03, band: .25, depth: [.1, .3]});
// The bucket: its rim's and base's radii and its height; the bail rises over the rim to `top` above the bucket's
// middle and runs from front to back, as a bucket hangs beside the leg. `spread` is the right arm's roll out from the
// side (radians), so the bucket hangs clear of the hip.
const BUCKET = Object.freeze({rim: .105, base: .08, height: .17, top: .19, spread: -.42});
function addCarriedThings(figure, id, open) {
  const sack = figure.props.filter(({action}) => action === 'haul-sack').map(({node}) => node);
  // The town's routines (open land only) give Cinder, the porter and the child their loads.
  if (!sack.length && open && (id === 'cinder' || id === 'tin-porter')) {
    const material = new THREE.MeshStandardMaterial({color: 0x796346, roughness: .91, side: THREE.DoubleSide});
    const bag = new THREE.Mesh(new THREE.SphereGeometry(1, 9, 7), material);
    bag.scale.set(.17, .25, .11);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(.045, .07, .09, 7), material);
    neck.position.y = .25;
    for (const part of [bag, neck]) { part.castShadow = true; figure.owned.push(part.geometry); }
    figure.owned.push(material);
    sack.push(bag, neck);
  }
  if (sack.length) holdSack(figure, sack);
  if (open && id === 'tin-child') addBucket(figure);
}

function holdSack(figure, pieces) {
  const {root} = figure;
  const L = handSocket(figure, 'L'), R = handSocket(figure, 'R');
  if (!L || !R) return;
  const holder = new THREE.Group(), shape = new THREE.Group();
  holder.name = 'held-sack';
  holder.add(shape);
  root.add(holder);
  root.updateMatrixWorld(true);
  for (const piece of pieces) shape.attach(piece);
  // The sack's points as the person stands, to find its size and where the hands hold it.
  const points = [], box = new THREE.Box3();
  for (const piece of pieces) {
    piece.updateMatrix();
    const {position} = piece.geometry.attributes;
    for (let i = 0; i < position.count; i++) points.push(new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(piece.matrix));
  }
  for (const point of points) box.expandByPoint(point);
  const size = box.getSize(new THREE.Vector3()), middle = box.getCenter(new THREE.Vector3());
  let left = null, right = null;
  for (const point of points) {
    if (Math.abs(point.y - middle.y) > HELD_SACK.band * size.y) continue;
    if (!left || point.x < left.x) left = point;
    if (!right || point.x > right.x) right = point;
  }
  const grip = left.clone().add(right).multiplyScalar(.5), width = right.x - left.x;
  // The sack drawn one unit wide (hand to hand), high and deep, with the point between the hands at its holder's middle.
  shape.scale.set(1 / width, 1 / size.y, 1 / size.z);
  shape.position.set(-grip.x / width, -grip.y / size.y, -grip.z / size.z);
  figure.held = {holder, L, R, height: size.y, depth: size.z, back: Math.max(.05, (grip.z - box.min.z) / size.z),
    trunk: trunkPoints(figure)};
}

// A few points of the body's trunk (those its chest, pelvis or neck mostly move), on the body and anything bound to the
// same joints, to find where the body's front is.
function trunkPoints({model, body, joints}) {
  const wanted = new Set(['chest', 'pelvis', 'neck'].filter(name => joints[name]).map(name => joints[name].index));
  const out = [];
  model.traverse(mesh => {
    if (!mesh.isSkinnedMesh || (mesh.skeleton !== body.skeleton && mesh.skeleton.bones !== body.skeleton.bones)) return;
    if (mesh !== body && (mesh.userData?.lod === 'far' || mesh.name.includes('-far'))) return;
    const {skinIndex, skinWeight, position} = mesh.geometry.attributes;
    for (let index = 0; index < position.count; index++) {
      let slot = 0;
      for (let n = 1; n < 4; n++) if (skinWeight.getComponent(index, n) > skinWeight.getComponent(index, slot)) slot = n;
      if (skinWeight.getComponent(index, slot) >= .6 && wanted.has(skinIndex.getComponent(index, slot))) out.push({mesh, index});
    }
  });
  const step = Math.max(1, Math.floor(out.length / 160));
  return out.filter((_, k) => k % step === 0);
}

const sackAcross = new THREE.Vector3(), sackUp = new THREE.Vector3(), sackAhead = new THREE.Vector3();
const sackBasis = new THREE.Matrix4(), toPerson = new THREE.Matrix4();
function fitHeldSack(figure, action) {
  const {held, root} = figure, {holder} = held;
  holder.visible = action === 'haul-sack';
  if (!holder.visible) return;
  root.updateMatrixWorld(true);
  palmIn(root, held.L, leftPalm);
  palmIn(root, held.R, rightPalm);
  sackAcross.subVectors(rightPalm, leftPalm);
  const gap = Math.max(.1, sackAcross.length());
  sackAcross.normalize();
  sackUp.set(0, 1, 0).addScaledVector(sackAcross, -sackAcross.y).normalize();
  sackAhead.crossVectors(sackAcross, sackUp);
  holder.position.addVectors(leftPalm, rightPalm).multiplyScalar(.5);
  holder.quaternion.setFromRotationMatrix(sackBasis.makeBasis(sackAcross, sackUp, sackAhead));
  // The body's front behind the sack, read from the trunk as it is drawn now.
  const mid = holder.position, half = gap / 2 + .04;
  const low = mid.y - held.height / 2 - .04, high = mid.y + held.height / 2 + .04;
  toPerson.copy(root.matrixWorld).invert();
  let front = -Infinity;
  for (const {mesh, index} of held.trunk) {
    mesh.getVertexPosition(index, foot).applyMatrix4(mesh.matrixWorld).applyMatrix4(toPerson);
    if (foot.y > low && foot.y < high && Math.abs(foot.x - mid.x) < half) front = Math.max(front, foot.z);
  }
  const room = front === -Infinity ? held.depth : (mid.z - front - HELD_SACK.clear) / held.back;
  holder.scale.set(gap - 2 * HELD_SACK.inset, held.height,
    Math.min(held.depth, HELD_SACK.depth[1], Math.max(HELD_SACK.depth[0], room)));
}

function addBucket(figure) {
  const palm = handSocket(figure, 'R');
  if (!palm) return;
  const material = new THREE.MeshStandardMaterial({color: 0x666761, roughness: .91, side: THREE.DoubleSide});
  const node = new THREE.Group();
  const part = geometry => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    figure.owned.push(geometry);
    node.add(mesh);
    return mesh;
  };
  const {rim, base, height, top} = BUCKET;
  part(new THREE.CylinderGeometry(rim, base, height, 12, 1, true));
  part(new THREE.CircleGeometry(base, 12).rotateX(-Math.PI / 2)).position.y = -height / 2 + .001;
  part(new THREE.TorusGeometry(rim, .009, 5, 12, Math.PI).rotateY(Math.PI / 2)).position.y = top - rim;
  figure.owned.push(material);
  node.visible = false;
  figure.root.add(node);
  figure.bucket = {node, palm};
}
// The bucket hangs straight down from the right palm by its bail.
function fitBucket(figure, action) {
  const {bucket, root} = figure;
  bucket.node.visible = action === 'carry-bucket';
  if (!bucket.node.visible) return;
  root.updateMatrixWorld(true);
  palmIn(root, bucket.palm, rightPalm);
  bucket.node.position.set(rightPalm.x, rightPalm.y - BUCKET.top, rightPalm.z);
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

// A socket on a hand's bone at the middle of the hand's own points: what a carried thing is held by.
function rightHandSocket(figure) {
  return handSocket(figure, 'R');
}
function handSocket({body, joints, root}, side) {
  const {position, skinIndex, skinWeight} = body.geometry.attributes;
  const hand = joints['hand' + side];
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
      // The talk finds its speaker's head by the person's own name, so somebody drawn with another figure (Tally with
      // Walker 7's old drawing, Sump's rider with Walker 2's) is found and framed as himself or herself
      // (OPEN-T-ROAD-SECOND-DRIVE).
      if (person.id !== figureId) {
        const anchor = figure.root.getObjectByName('story-bubble-' + figureId);
        if (anchor) anchor.name = 'story-bubble-' + person.id;
      }
      const look = walkerLook(person, drawn);
      if (look) {
        wearLook(figure.body, look, looks, sources[index] + (person.trialLevel === 'far' ? '|far' : ''));
        if (figure.far) wearLook(figure.far, look, looks, sources[index] + '|far');
        figure.look = look;
      }
      addCarriedThings(figure, person.id, open);
      if (Object.hasOwn(FAMILY_POSES, person.id)) setFamilyLoad(figure, person.id, !!person.watch);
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
    // A palm's world position (the middle of the drawn hand), for what the owner of this view lets a person hold
    // (PEOPLE-MOTION-HOME-SHEET); null while that person is not drawn.
    palm(id, side, out) {
      const figure = figures.get(id);
      if (!figure?.root.visible) return null;
      figure.palmSockets ??= {};
      const socket = figure.palmSockets[side] ??= handSocket(figure, side);
      return socket ? socket.getWorldPosition(out) : null;
    },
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
          if (figure.cart.root.visible) {
            figure.cart.shift = drawnShift?.(c.x,c.z,c.y,undefined,figure.cart.root,undefined,ON_FOOT) ?? 0;
            figure.cart.update(c, figure.cart.shift, figure.cart.pitch ?? 0);
          }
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
        poseFigure(figure, posed, person.lookAt ?? (wave ? player : speaking ? player : speakerAt), speaking, clock, dt,
          window ? 0 : shift, !!worldJob.open, wave);
        if (figure.cart?.root.visible) tipCart(figure, person.cart);
        showStoryWrap(figure, posed.wrap);
        if (figure.rake) fitSaltRake(figure, posed.action);
        if (figure.lantern) fitLantern(figure, posed.action, clock, worldNight(worldJob));
        if (figure.mossTools) fitMossTools(figure, posed.action, clock);
        if (figure.held) fitHeldSack(figure, posed.action);
        if (figure.bucket) fitBucket(figure, posed.action);
        hangMittens(figure);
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
