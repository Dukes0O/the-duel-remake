import * as THREE from 'three';
import {crewAppearance} from './crew.js';
import {ADULT_BODY} from '../tools/people-limits.mjs';
import {runDuty, runStride, walkStride, WALK_STANCE} from './stride.js';

export const MAX_FIGHTER_FIGURES = 12;

// The legs (PEOPLE-MOTION-STORY). Each is a thigh and a shin of fixed lengths from the hip to the ankle, bent at a knee
// that always lies in front of the line from hip to ankle, with a boot under the ankle. Until 8 December 2026 the knee
// was drawn behind that line (bending like an elbow), the stride ran by the clock at any speed and the boots slid over
// the ground. Now, while the stand-in walks or runs on the ground, its feet go where its stride puts them: the stride
// comes from its leg and its speed (src/stride.js), the gait moves on by how far the stand-in has moved, and a boot on
// the ground stays where it was put down while the body passes over it. The hips come down as far as the legs need to
// reach the feet. Its legs are short for its height (hips at 0.68 m of about 1.82 m), so its stride is drawn as for an
// adult whose hips stand where its hips do (`person`, from the middle of ADULT_BODY.leg in tools/people-limits.mjs).
// Sizes in metres: where the hip and the ankle stand, the thigh's and shin's lengths (as the stand-in has always stood:
// hip, knee and ankle 0.16, 0.17 and 0.18 out from the middle, at 0.68, 0.42 and 0.18 up), how far out from the middle
// the hip and the ankle are, how high a swinging foot rises walking and running, and how far each leg reaches at most
// (a share of the whole leg, so a knee is never quite straight). Standing still, the legs are drawn exactly as before.
const LEG = Object.freeze({hip: .68, ankle: .18, thigh: Math.hypot(.01, .26), shin: Math.hypot(.01, .24), hipOut: .16,
  ankleOut: .18, lift: {walk: .06, run: .16}, reach: .985});
const LEG_LENGTH = LEG.thigh + LEG.shin;
const PERSON = LEG.hip / ((ADULT_BODY.leg[0] + ADULT_BODY.leg[1]) / 2);
// A stand-in running faster than this, in metres a second, runs (GAIT.walkSpeedLimit).
const RUN_FROM = 2;
const frac = value => value - Math.floor(value);
// Where one foot is in its stride, ahead of (+) or behind (-) its hip, and how high it is lifted, `p` of the way
// through its cycle: on the ground for `duty` of it, moving back under the body as far as the body moves on, then
// swinging forward through the air.
function footInStride(p, duty, span, lift, out) {
  if (p < duty) return Object.assign(out, {z: span / 2 - span * p / duty, y: 0});
  const q = (p - duty) / (1 - duty);
  return Object.assign(out, {z: -span / 2 + span * q * q * (3 - 2 * q), y: lift * Math.sin(Math.PI * q)});
}

const PARTS = Object.freeze({plates: 12, limbs: 8, joints: 5, lights: 2});
const UP = new THREE.Vector3(0, 1, 0);
const COLORS = Object.freeze({
  coat: 0xa44b34, vest: 0x383d3a, armor: 0x89877a, trousers: 0x38454c,
  boots: 0x242a2b, gloves: 0x756951, helmet: 0xc7b999, skin: 0xc8936e,
  pack: 0x594d3d, light: 0x8de8ee,
});

// Four reusable InstancedMeshes draw every body, including future CPU crews.
// +Z is forward and Y=0 is the fighter's feet, matching the fixed-step fighter.
export function createOnFootFigures({capacity = MAX_FIGHTER_FIGURES, pitCrew = false} = {}) {
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > MAX_FIGHTER_FIGURES)
    throw new RangeError('Fighter figure capacity must be between 1 and 12.');
  const group = new THREE.Group();
  group.name = 'On-foot fighters';
  const geometries = {
    plates: new THREE.BoxGeometry(1, 1, 1),
    limbs: new THREE.CylinderGeometry(.5, .5, 1, 7),
    joints: new THREE.IcosahedronGeometry(.5, 1),
    lights: new THREE.BoxGeometry(1, 1, 1),
  };
  const materials = {
    plates: new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .86, flatShading: true}),
    limbs: new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .92, flatShading: true}),
    joints: new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .66, metalness: .12, flatShading: true}),
    lights: new THREE.MeshBasicMaterial({color: 0xffffff, toneMapped: false}),
  };
  const meshes = Object.fromEntries(Object.keys(PARTS).map(kind => {
    const mesh = new THREE.InstancedMesh(geometries[kind], materials[kind], capacity * PARTS[kind]);
    mesh.name = `fighter-${kind}`;
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = kind !== 'lights';
    mesh.receiveShadow = kind !== 'lights';
    group.add(mesh);
    return [kind, mesh];
  }));
  const visibleIds = [];
  for (const [kind, mesh] of Object.entries(meshes)) mesh.userData.fightSlots = {ids: visibleIds, parts: PARTS[kind]};
  const actorShifts=new Float64Array(capacity);
  const feetRigs=Array.from({length:capacity},()=>({userData:{}}));
  const color = new THREE.Color();
  const colorParts = {
    plates: ['coat', 'vest', 'trousers', 'armor', 'pack', 'boots', 'boots',
      'gloves', 'gloves', 'armor', 'armor', 'pack'],
    limbs: ['coat', 'coat', 'coat', 'coat', 'trousers', 'trousers', 'trousers', 'trousers'],
    joints: ['skin', 'helmet', 'armor', 'armor', 'vest'],
    lights: ['accent', 'accent'],
  };
  const paintedCrew=[];
  function paint(actor,id){
    if(paintedCrew[actor]===id)return;
    const base=crewAppearance(id);
    const appearance=pitCrew?{...base,coat:0x227b87,trousers:0x227b87,vest:0x227b87,armor:0xddd4bd,pack:0x227b87}:base;
    for(const [kind,mesh] of Object.entries(meshes)){
      for(let index=0;index<PARTS[kind];index++){
        const key=colorParts[kind][index];
        color.setHex(appearance[key]??COLORS[key]??COLORS.light);
        mesh.setColorAt(actor*PARTS[kind]+index,color);
      }
      mesh.instanceColor.needsUpdate=true;
    }
    paintedCrew[actor]=id;
  }
  for (const [kind, mesh] of Object.entries(meshes)) {
    for (let actor = 0; actor < capacity; actor++) {
      for (let part = 0; part < PARTS[kind]; part++) {
        const shade = actor ? 1 - (actor % 4) * .055 : 1;
        color.setHex(COLORS[colorParts[kind][part]]).multiplyScalar(shade);
        mesh.setColorAt(actor * PARTS[kind] + part, color);
      }
    }
    mesh.instanceColor.needsUpdate = true;
  }

  const root = new THREE.Object3D(), part = new THREE.Object3D();
  const matrix = new THREE.Matrix4(), from = new THREE.Vector3(), to = new THREE.Vector3();
  const direction = new THREE.Vector3(), lastPositions = new WeakMap();
  const eye = new THREE.Vector3();
  let actorCount = 0, localFighter = null, localShift = 0, disposed = false;
  for (const [kind, mesh] of Object.entries(meshes)) {
    mesh.onBeforeRender = (_renderer, _scene, camera) => {
      // The local figure remains available in a distant mirror or photo view.
      // The first-person eye is inside its helmet, so omit only its last slot
      // for a camera at the fighter's eye. No matrix upload is needed here.
      const hideLocal = localFighter && camera.position.distanceToSquared(
        eye.set(localFighter.x, localFighter.y + localShift + 1.62, localFighter.z)) < .7 ** 2;
      mesh.count = (actorCount - (hideLocal ? 1 : 0)) * PARTS[kind];
    };
  }

  function store(kind, actor, index) {
    part.updateMatrix();
    matrix.multiplyMatrices(root.matrix, part.matrix);
    meshes[kind].setMatrixAt(actor * PARTS[kind] + index, matrix);
  }
  function block(kind, actor, index, x, y, z, sx, sy, sz, rz = 0) {
    part.position.set(x, y, z);
    part.rotation.set(0, 0, rz);
    part.scale.set(sx, sy, sz);
    store(kind, actor, index);
  }
  function limb(actor, index, ax, ay, az, bx, by, bz, width) {
    from.set(ax, ay, az); to.set(bx, by, bz);
    direction.subVectors(to, from);
    const length = direction.length();
    part.position.copy(from).add(to).multiplyScalar(.5);
    part.quaternion.setFromUnitVectors(UP, direction.normalize());
    part.scale.set(width, length, width);
    store('limbs', actor, index);
  }
  // Bends a leg from `hip` to `ankle`: the knee goes in front of the line between them, square to it, where a thigh and
  // a shin of their own lengths meet. An ankle out of reach is drawn as far along the line as the leg reaches.
  const hipAt = new THREE.Vector3(), ankleAt = new THREE.Vector3(), kneeAt = new THREE.Vector3();
  const legLine = new THREE.Vector3(), kneeSide = new THREE.Vector3(), foot = {z: 0, y: 0};
  function bendLeg() {
    legLine.subVectors(ankleAt, hipAt);
    const length = Math.max(1e-6, legLine.length());
    legLine.divideScalar(length);
    const a = LEG.thigh, b = LEG.shin;
    const span = Math.min(a + b - 1e-4, Math.max(Math.abs(a - b) + 1e-4, length));
    ankleAt.copy(hipAt).addScaledVector(legLine, span);
    const along = (a * a - b * b + span * span) / (2 * span), out = Math.sqrt(Math.max(0, a * a - along * along));
    kneeSide.set(0, 0, 1).addScaledVector(legLine, -legLine.z);
    if (kneeSide.lengthSq() < 1e-6) kneeSide.set(0, 1, 0);
    kneeAt.copy(hipAt).addScaledVector(legLine, along).addScaledVector(kneeSide.normalize(), out);
  }
  function pose(fighter, actor, drawnShift, lampPose) {
    const appearance=crewAppearance(fighter.crewId);
    let last = lastPositions.get(fighter);
    const distance = last ? Math.hypot(fighter.x - last.x, fighter.z - last.z) : 0;
    if (last) { last.x = fighter.x; last.z = fighter.z; }
    else lastPositions.set(fighter, last = {x: fighter.x, z: fighter.z, phase: 0, going: false, drop: 0, span: 0,
      duty: WALK_STANCE, lift: LEG.lift.walk});
    const down = !!fighter.knockedDown, airborne = !down && fighter.airHeight > .05;
    const flight = fighter.flightPose;
    // On the ground and moving (a jump of more than a metre and a half is a move to a new place, not a step), the feet
    // go where the stride puts them; otherwise both stand under the hips.
    const onGround = !lampPose && !flight && !down && !airborne;
    if (onGround && distance > .0005 && distance < 1.5) {
      const speed = Number.isFinite(fighter.speed) && fighter.speed > 0 ? fighter.speed : 0;
      const running = speed > RUN_FROM;
      const stride = running ? runStride(LEG_LENGTH, PERSON, speed) : walkStride(LEG_LENGTH, PERSON);
      const duty = running ? runDuty(LEG_LENGTH, stride) : WALK_STANCE;
      // Setting off, the left foot is half way through its swing and the right half way through carrying the weight,
      // so both start under the hips.
      if (!last.going) last.phase = (1 + duty) / 2;
      last.going = true;
      last.phase = frac(last.phase + distance / stride);
      Object.assign(last, {span: duty * stride, duty, lift: running ? LEG.lift.run : LEG.lift.walk});
    } else last.going = false;
    if (!last.going) last.span = 0;
    const reach = LEG.reach * LEG_LENGTH;
    const needed = last.span ? LEG.hip - LEG.ankle - Math.sqrt(Math.max(0, reach * reach - last.span * last.span / 4)) : 0;
    last.drop += (Math.max(0, needed) - last.drop) * .3;
    if (last.drop < 1e-4 && !needed) last.drop = 0;
    const gait = lampPose ? lampPose.gait : flight ? flight.flail * .5 : 0;
    root.position.set(fighter.x, fighter.y + (down ? .48 : 0), fighter.z);
    actorShifts[actor]=drawnShift?.(fighter.x,fighter.z,fighter.groundY??fighter.y-(fighter.airHeight||0),fighter.airHeight>0?fighter.y:undefined,feetRigs[actor],fighter)??0;
    root.position.y+=actorShifts[actor]-last.drop;
    root.rotation.set(down ? -Math.PI / 2 : 0, fighter.yaw || 0, 0, 'YXZ');
    if (lampPose) {
      const {fall, burner, climb} = lampPose;
      root.rotation.x = -Math.PI / 2 * fall;
      root.position.y = fighter.y + actorShifts[actor] + .24 * fall;
      if (burner) {
        // He pulls himself up the post's rung and folds both hands over the lantern.
        const yaw = Math.atan2(burner.x - fighter.x, burner.z - fighter.z);
        root.rotation.y = yaw;
        root.position.y = THREE.MathUtils.lerp(root.position.y, burner.y - 1.57, climb);
        // Rotate the falling coat about the spot he occupied on the post.
        const pivot = 1.12 * Math.sin(Math.PI / 2 * fall);
        root.position.x += Math.sin(yaw) * pivot;
        root.position.z += Math.cos(yaw) * pivot;
      }
    }
    if (flight) root.rotation.set(flight.pitch, fighter.yaw || 0, flight.roll, 'YXZ');
    root.updateMatrix();

    block('plates', actor, 0, 0, 1.12, 0,
      .53*appearance.shoulder, .55, .29);
    block('plates', actor, 1, 0, 1.13, .17, .45, .42, .06);
    block('plates', actor, 2, 0, .76, 0, .41, .23, .28);
    block('plates', actor, 3, 0, .73, .02, .45, .09, .29);
    block('plates', actor, 4, 0, 1.08, -.23,
      .37*appearance.pack, .48*appearance.pack, .18);
    block('plates', actor, 9, -.2*appearance.shoulder, 1.16,
      .19, .075*appearance.shoulder, .43, .05, -.25);
    block('plates', actor, 10, .2*appearance.shoulder, 1.16,
      .19, .075*appearance.shoulder, .43, .05, .25);
    block('plates', actor, 11, .31, .62, -.05, .12, .26, .17);
    block('joints', actor, 0, 0, 1.56, .025, .39, .45, .36);
    block('joints', actor, 1, 0, appearance.hood?1.68:1.73,
      0, appearance.hood?.48:.43, appearance.hood?.30:.18,
      appearance.hood?.44:.39);
    block('joints', actor, 2, -.31, 1.36, 0, .27, .19, .31);
    block('joints', actor, 3, .31, 1.36, 0, .27, .19, .31);
    block('joints', actor, 4, 0, 1.38, 0, .21, .20, .20);
    block('lights', actor, 0, 0, 1.56, .22, .31, .095, .035);
    block('lights', actor, 1, 0, 1.08, .205, .07, .05, .025);

    for (const side of [-1, 1]) {
      const offset = side < 0 ? 0 : 2;
      const lift = flight ? .35 + side * flight.flail * .2 : airborne ? .15 : 0;
      // Where this foot is: in its stride on the ground, or where the jump, the fall or the lamp scene puts it.
      if (last.span) footInStride(frac(last.phase + (side < 0 ? 0 : .5)), last.duty, last.span, last.lift, foot);
      else Object.assign(foot, {z: side * gait, y: 0});
      // The arms swing against the legs: each hand goes back as the foot on its own side goes forward.
      const step = last.span ? foot.z * .7 : side * gait;
      const work=pitCrew?Number(fighter.work)||0:0;
      let handZ = work ? .32 + Math.sin(work * 18) * .07 : -step * .9 + (airborne ? .16 : 0);
      let elbowZ = -step * .4 + (airborne ? .08 : 0);
      let handY = (work ? .65 : .84) + lift, handX = side * .45, elbowY = 1.08 + lift * .4;
      if (lampPose?.stunned) {
        handX = side * .13; handY = 1.32; handZ = .34;
        elbowY = 1.06; elbowZ = .28;
      } else if (lampPose?.burner && !(side > 0 && lampPose.strike)) {
        const t = lampPose.climb;
        handY = THREE.MathUtils.lerp(handY, 1.61, t);
        handX = THREE.MathUtils.lerp(handX, side * .16, t);
        const reach = Math.hypot(lampPose.burner.x - fighter.x, lampPose.burner.z - fighter.z);
        handZ = THREE.MathUtils.lerp(handZ, reach, t);
        elbowY += .43 * t; elbowZ += .26 * t;
      } else if (lampPose && side > 0 && (lampPose.strike || lampPose.throwing)) {
        const wind = lampPose.strike;
        handY = 1.44 + .18 * wind; handZ = .35 - .54 * wind;
        elbowY = 1.34; elbowZ = -.11 - .19 * wind;
      }
      limb(actor, offset, side * .32, 1.32, 0,
        side * .41, elbowY, elbowZ, .17);
      limb(actor, offset + 1, side * .41, elbowY, elbowZ,
        handX, handY, handZ, .14);
      const boxIndex = side < 0 ? 5 : 6;
      if (!last.span && !lift && !gait && !last.drop) {
        // Standing still with both feet under the hips: each leg stands straight, as the stand-in has always stood.
        limb(actor, 4 + offset, side * .16, .68, 0, side * .17, .42, 0, .22);
        limb(actor, 5 + offset, side * .17, .42, 0, side * .18, .18, 0, .18);
        block('plates', actor, boxIndex, side * .18, .115, .11, .24, .20, .36);
      } else {
        // The body is drawn `drop` lower while it walks or runs; the feet stay on the ground.
        hipAt.set(side * LEG.hipOut, LEG.hip, 0);
        ankleAt.set(side * LEG.ankleOut, LEG.ankle + lift + foot.y + last.drop, foot.z + lift * .5);
        bendLeg();
        limb(actor, 4 + offset, hipAt.x, hipAt.y, hipAt.z, kneeAt.x, kneeAt.y, kneeAt.z, .22);
        limb(actor, 5 + offset, kneeAt.x, kneeAt.y, kneeAt.z, ankleAt.x, ankleAt.y, ankleAt.z, .18);
        block('plates', actor, boxIndex, ankleAt.x, ankleAt.y - .065, ankleAt.z + .11, .24, .20, .36);
      }
      block('plates', actor, boxIndex + 2, handX, handY - .01,
        handZ, .15, .16, .16);
    }
  }

  function update(fighters = [], {active = false, drawnShift} = {}) {
    if (disposed) return 0;
    const valid = (Array.isArray(fighters) ? fighters : []).filter(entry => {
      const fighter = entry?.fighter || entry;
      return !fighter?.launch && Number.isFinite(fighter?.x) && Number.isFinite(fighter?.y) &&
        Number.isFinite(fighter?.z) && Number.isFinite(fighter?.yaw);
    });
    const local = valid.find(entry => entry.local) || null;
    const ordered = valid.filter(entry => !entry.local).slice(0, capacity - (local ? 1 : 0));
    if (local) ordered.push(local);
    actorCount = active ? ordered.length : 0;
    visibleIds.length = actorCount;
    localFighter = active ? local?.fighter || local : null;
    localShift=0;
    group.visible = actorCount > 0;
    for (const [kind, mesh] of Object.entries(meshes)) mesh.count = actorCount * PARTS[kind];
    if (!group.visible) return 0;
    ordered.forEach((entry, index) => {
      const fighter=entry.fighter||entry;
      visibleIds[index] = fighter.id;
      paint(index,fighter.crewId||entry.crewId||'rook');
      pose(fighter,index,drawnShift,entry.lampPose);
    });
    localShift=localFighter?actorShifts[ordered.length-1]:0;
    for (const mesh of Object.values(meshes)) mesh.instanceMatrix.needsUpdate = true;
    return actorCount;
  }

  return {group, meshes, capacity, drawnShiftAt:index=>actorShifts[index]??0, drawCallBudget: Object.keys(meshes).length, update,
    dispose() {
      if (disposed) return;
      disposed = true;
      group.removeFromParent(); group.clear();
      Object.values(geometries).forEach(geometry => geometry.dispose());
      Object.values(materials).forEach(material => material.dispose());
    }};
}
