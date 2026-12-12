// NIGHTS-THINGS: the men on the girders (docs/board/cards/NIGHTS-THINGS.md, the design settled on 6 December 2026).
//
// Ash Men with the thrower's body stand on the top chords of the Girder Bridge's truss, facing in over the road, and throw
// the knotted sack of the gate lamp's fight. On Night 1 one man stands above each of the three stretches where the ash
// falls, and the man above the next stretch throws as its warning second starts, so the ash coming down leaves his sack.
// On Day 3 four men stand along the bridge, and at each sack the rules count (`day3Sack`, kept as `stepState.sack`) the man
// nearest ahead of Big Bess throws: the sack falls in an arc onto her tank and bursts in the lamp fight's puff, with a
// soft dark shadow under it on whatever it is over, wide and faint when it leaves his hand, small and dark as it lands.
// GIRDER-SACK-READABLE (the design settled on 8 December 2026): on both days the sack leaks a trail of the same grey ash
// it bursts into, so its arc from his hand can be followed from the car against the girders as well as the sky.
// DAY-3-LOOKS (the design settled on 9 December 2026): from the car the soot-dark sack was lost against the truss's dark
// top bracing, which its flat throw crossed in about a second. On Day 3 he now lobs it: it climbs `lob` metres over his
// hand into the open sky above the truss, where it shows dark as he does, and drops onto her tank about 2 s after it
// leaves his hand. It bursts there in a larger, paler puff that lasts longer, so its landing stands out against her rusted
// tank and the bridge's browns. Night 1's throw is unchanged.
//
// `girderMenFrame` reads the job and the drawn bridge and says what is drawn this frame: the men's places, who is
// throwing and how far into his throw, and where the sack, its burst and its shadow are. `createGirderMen().update(frame)`
// draws it. The drawing never changes the job. Everything is drawn in code; the men are the Ash Men's thrower body
// (src/world/ash-bodies.js) on its lighter level only, because they are seen from a car.
import * as THREE from 'three';
import {createAshFigures} from './ash-bodies.js';
import {createLampEffects} from './brand-ash-view.js';
import {createSmokeMaterial} from './scrap-look.js';
import {BRIDGE_ASH} from './jobs/ember-rule.js';
import {nearestOnLine, pathLength, sliceLine} from './scablands-ways.js';
import {drawnDeckHeight} from './night-1-bridge.js';

export const GIRDER_MEN = Object.freeze({
  // The truss of `girderBridgeGeometry` (src/world/scablands-draw.js) in the bridge's own metres (x across the road, y up
  // from the planks, z along it): the top chords are 0.55 m boxes centred 5.4 m up and 7.8 m out, so a man's boots stand
  // on their upper face.
  chordX: 7.8, chordTop: 5.4 + .55 / 2,
  // Day 3: four men along the bridge, two on each side ([metres along the bridge from its middle, side]). The ash falls
  // on Bess from 410 to 715 m of her road, which is longer than the 176 m bridge, so the men stand from end to end of it.
  day3: Object.freeze([[-82, -1], [-27, 1], [27, -1], [82, 1]]),
  // Night 1: the man above each stretch stands on alternate sides, the first on the left (x below 0).
  night1Sides: Object.freeze([-1, 1, -1]),
  // The thrower's own throw (`throw_wrist` in tools/blender/ash_smotherer.py): 0.8 s long; the arm goes back until
  // 0.33 s, comes over, and the sack leaves his hand at 0.58 s.
  throwSeconds: .8, release: .58,
  // Night 1: he throws the sack down and 3 m in over the road, and it bursts 1.2 m below the chord tops (about 4.5 m above
  // the deck) 0.45 s after it leaves his hand, where the falling ash's front is by then. Seen from the car 19 m short of
  // him, the burst lies below the rear-view mirror's frame, not behind its corner (GIRDER-SACK-READABLE).
  night1Flight: .45, night1Inward: 3, night1Rise: -1.2, night1Puff: 3,
  // Day 3: the sack is lobbed. It climbs `lob` metres over the point where it leaves his hand and falls under gravity
  // from there onto her tank, so its flight lasts as long as that climb and fall take (about 2 s from the top chord);
  // a man up to 4 m behind Bess's own place still counts as ahead of her.
  lob: .25, gravity: 9.8, aheadSlack: 4,
  // On Night 1 the burst lasts as long as the lamp fight's puff. The girder sack is larger than the lamp fight's, about a
  // feed sack (0.62 m across, 0.8 m tall), since it carries enough ash to smother a hole in a tank; it hangs `holdDrop`
  // below his hand while he winds up. Its cloth is soot-dark (`sackCloth`), so that it stands out against the pale sky,
  // while its pale trail stands out against the dark girders. On Day 3 the burst on her tank is `tankPuff` times the lamp
  // fight's puff, lasts `tankPuffSeconds` and is a paler ash (`tankAsh`), so that it shows against her rusted tank.
  puffSeconds: .53, sackScale: 2.6, sackCloth: 0xbaa684, holdDrop: .16, tankPuff: 2.4, tankPuffSeconds: 1.1,
  tankAsh: 0xa8a196,
  // The trail: while the sack flies it drops a cloud of the puff's dust every `every` seconds of its flight. Each cloud
  // starts `from` metres across, spreads to `to`, sinks at `sink` m/s and fades from `fade` to nothing over `life` seconds,
  // so a grey streak several metres long follows the sack and lies a moment after it. At most `most` are drawn.
  trail: Object.freeze({every: .04, life: 1, from: 1.1, to: 2.6, sink: .4, fade: 1, most: 24}),
  // Big Bess's tank in her rig's metres (+z forward, y up from the road): its crown is 3 m up over the tank's middle
  // (`BESS_TANK_TOP` in src/world/scablands-scene.js), it runs from z -3.65 to 1.45 and is 1.32 m wide each side of the
  // middle at 2 m up (measured with rays for src/world/bess-plate-look.js). Its top is drawn as an arch between the two.
  tank: Object.freeze({crown: 3, shoulder: 2, halfWidth: 1.32, from: -3.65, to: 1.45, middle: -1.7}),
  // The drawn shadow: its half width and darkness when the sack is at its lowest (0.3 m, 0.62) and 5 m or more above
  // what it is over (1.4 m, 0.14).
  shadow: Object.freeze({small: 1.2, wide: 1.4, dark: .75, faint: .14, drop: 5}),
});
const M = GIRDER_MEN;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const smooth = value => { const t = clamp(value, 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const turnTo = (from, to, t) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * t;

// Where the wrist of his throwing arm is, in his own metres (x across, y up, z forward), at a share of the throw: the
// keys of `throw_wrist` in tools/blender/ash_smotherer.py, turned from Blender's axes (z up, facing -y) to the game's.
const WRIST = [[0, .38, 1.46, -.23], [.41, .38, 1.46, -.23], [.57, .34, 1.69, -.02], [.75, .26, 1.61, .36],
  [.9, .19, 1.29, .42], [1, .19, 1.29, .42]];
export function throwWrist(share) {
  for (let i = 1; i < WRIST.length; i++) {
    const [end, ...b] = WRIST[i], [start, ...a] = WRIST[i - 1];
    if (share <= end) { const e = smooth((share - start) / (end - start)); return a.map((value, k) => lerp(value, b[k], e)); }
  }
  return WRIST.at(-1).slice(1);
}
// A point in a man's own metres, in the world.
function fromMan(man, yaw, [x, y, z]) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return {x: man.x + x * c + z * s, y: man.y + y, z: man.z - x * s + z * c};
}
// Where the sack leaves his hand: the wrist at the release, with the sack a hand's length on.
const releasePoint = (man, yaw) => {
  const [x, y, z] = throwWrist(M.release / M.throwSeconds);
  return fromMan(man, yaw, [x, y - .05, z + .1]);
};

const scratch = new THREE.Vector3(), inverse = new THREE.Matrix4();
function onBridge(bridge, x, y, z) {
  scratch.set(x, y, z).applyMatrix4(bridge.matrixWorld);
  return {x: scratch.x, y: scratch.y, z: scratch.z};
}

// Each man stands on a chord at a place along the bridge, facing the middle of the road beside him.
function placeMen(bridge, rows) {
  return rows.map(([along, side], index) => {
    const feet = onBridge(bridge, side * M.chordX, M.chordTop, along), middle = onBridge(bridge, 0, M.chordTop, along);
    return {id: 'girder-man-' + index, ...feet, side, local: along, dark: index % 2 === 1, clip: null,
      yaw: Math.atan2(middle.x - feet.x, middle.z - feet.z)};
  });
}

// Night 1: one man above each stretch, at the stretch's middle along the bridge.
const night1Rows = new WeakMap();
function night1Places(bridge, plan) {
  if (!night1Rows.has(plan)) {
    inverse.copy(bridge.matrixWorld).invert();
    const deck = drawnDeckHeight(bridge);
    night1Rows.set(plan, plan.gaps.map((gap, index) => [
      scratch.set(gap.x, deck(gap.x, gap.z), gap.z).applyMatrix4(inverse).z, M.night1Sides[index % M.night1Sides.length]]));
  }
  return placeMen(bridge, night1Rows.get(plan));
}

// Day 3: each man's place is also counted in metres along Bess's road, to find the one nearest ahead of her.
const day3Rows = new WeakMap();
function day3Places(bridge, step) {
  const men = placeMen(bridge, M.day3);
  if (!day3Rows.has(step)) {
    const points = step.path.map(place => place.position);
    day3Rows.set(step, men.map(man => nearestOnLine(points, man.x, man.z).along));
  }
  day3Rows.get(step).forEach((along, index) => { men[index].along = along; });
  return men;
}

function flight(from, to, share, seconds, yaw) {
  // A fall under gravity between the two ends, taking `seconds`.
  const lift = M.gravity * seconds * seconds / 2 * share * (1 - share);
  return {x: lerp(from.x, to.x, share), y: lerp(from.y, to.y, share) + lift, z: lerp(from.z, to.z, share),
    share, flight: seconds, yaw, spin: share * 5};
}

// The clouds the sack has left behind it `flown` seconds after it left his hand, on a flight of `seconds` from `from` to
// `to`: one dropped at each `trail.every` seconds of the flight (none after it lands), each `age` seconds old and sunk by
// its age, while it is younger than `trail.life`. On Day 3 `to` is her tank where it is now, so the trail is laid along
// the sack's arc to her and moves with her, as the sack does.
function trailOf(from, to, flown, seconds, yaw) {
  const {every, life, sink} = M.trail, clouds = [];
  for (let k = Math.max(0, Math.ceil((flown - life) / every)); k * every <= Math.min(flown, seconds) + 1e-9; k++) {
    const dropped = Math.min(k * every, seconds), age = flown - dropped;
    if (age >= life) continue;
    const at = flight(from, to, dropped / seconds, seconds, yaw);
    clouds.push({x: at.x, y: at.y - sink * age, z: at.z, age});
  }
  return clouds.length ? clouds : null;
}

function frameFor(kind, bridge, men) {
  const a = onBridge(bridge, 0, 0, 0), b = onBridge(bridge, 0, 0, 1), length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  return {kind, men, along: {x: (b.x - a.x) / length, z: (b.z - a.z) / length},
    thrower: -1, held: -1, sack: null, burst: null, shadow: null, trail: null, ashLands: null};
}

function night1Frame(worldJob, step, bridge) {
  const plan = step.bridgeAsh, clock = worldJob.job.stepState?.bridgeAsh;
  const frame = frameFor('night-1', bridge, night1Places(bridge, plan)), men = frame.men;
  if (!clock?.started || clock.done || !Number.isFinite(clock.elapsed)) return frame;
  // The same count as `bridgeAshFall` (src/world/jobs/ember-rule.js): each fall begins with its warning second, and the
  // sack of the man above that stretch leaves his hand as it begins. The man above the next stretch winds up before it.
  const interval = clock.fallSeconds ?? BRIDGE_ASH.fallSeconds;
  const fall = Math.floor(clock.elapsed / interval), into = clock.elapsed - fall * interval;
  const now = fall % men.length, next = (fall + 1) % men.length, man = men[now];
  frame.thrower = now;
  if (M.release + into < M.throwSeconds) man.clip = M.release + into;
  const left = interval - into;
  if (left < M.release && next !== now) { men[next].clip = M.release - left; frame.held = next; }
  const burst = onBridge(bridge, man.side * (M.chordX - M.night1Inward), M.chordTop + M.night1Rise, man.local);
  const from = releasePoint(man, man.yaw);
  frame.trail = trailOf(from, burst, into, M.night1Flight, man.yaw);
  if (into < M.night1Flight) frame.sack = flight(from, burst, into / M.night1Flight, M.night1Flight, man.yaw);
  else if (into < M.night1Flight + M.puffSeconds)
    frame.burst = {...burst, age: into - M.night1Flight, scale: M.night1Puff, seconds: M.puffSeconds};
  return frame;
}

// How long a lob takes: the climb of `lob` metres over the point it leaves his hand, and the fall from its top to `toY`.
export const lobSeconds = (fromY, toY) =>
  Math.sqrt(2 * M.lob / M.gravity) + Math.sqrt(2 * Math.max(0, M.lob + fromY - toY) / M.gravity);

// Day 3: which man throws the sack the rules counted, which way he faces, where it leaves his hand and how long it flies.
// The sack lands where Bess will be when it comes down, at her road speed; it is worked out once for each sack.
const plans = new WeakMap();
function sackPlan(step, men, sack, deckAt) {
  if (plans.has(sack)) return plans.get(sack);
  const points = step.path.map(place => place.position), length = pathLength(points), speed = step.speed ?? 0;
  const ahead = men.filter(man => man.along >= sack.metres - M.aheadSlack), pool = ahead.length ? ahead : men;
  let seconds = 2, plan = null;
  for (let pass = 0; pass < 2; pass++) {
    const metres = clamp(sack.metres + speed * (M.release + seconds), 0, length);
    const man = pool.reduce((best, item) => Math.abs(item.along - metres) < Math.abs(best.along - metres) ? item : best);
    const at = sliceLine(points, metres, metres + .01)[0] ?? points.at(-1);
    const yaw = Math.atan2(at.x - man.x, at.z - man.z), from = releasePoint(man, yaw);
    const landing = {x: at.x, y: deckAt(at.x, at.z) + M.tank.crown, z: at.z};
    seconds = lobSeconds(from.y, landing.y);
    plan = {index: men.indexOf(man), yaw, from, flight: seconds, landing};
  }
  plans.set(sack, plan);
  return plan;
}

// What lies under a point: Bess's tank (its arched top) where the point is over it, or the bridge's planks.
function surfaceUnder(bess, deckAt) {
  const rig = bess?.visible ? bess : null, back = new THREE.Matrix4(), point = new THREE.Vector3();
  if (rig) { rig.updateWorldMatrix(true, false); back.copy(rig.matrixWorld).invert(); }
  const {crown, shoulder, halfWidth, from, to} = M.tank;
  return (x, z) => {
    if (rig) {
      point.set(x, rig.position.y + crown, z).applyMatrix4(back);
      if (Math.abs(point.x) <= halfWidth && point.z >= from && point.z <= to) {
        point.y = shoulder + (crown - shoulder) * Math.sqrt(1 - (point.x / halfWidth) ** 2);
        return {y: point.applyMatrix4(rig.matrixWorld).y, on: 'tank'};
      }
    }
    return {y: deckAt(x, z), on: 'deck'};
  };
}
function tankTop(bess) {
  if (!bess?.visible) return null;
  bess.updateWorldMatrix(true, false);
  const top = new THREE.Vector3(0, M.tank.crown, M.tank.middle).applyMatrix4(bess.matrixWorld);
  return {x: top.x, y: top.y, z: top.z};
}

function day3Frame(worldJob, step, bridge, bess, deckAt) {
  const state = worldJob.job.stepState ?? {}, frame = frameFor('day-3', bridge, day3Places(bridge, step)), men = frame.men;
  const sack = state.sack, now = state.roadSeconds;
  if (!sack || !Number.isFinite(now) || !Number.isFinite(sack.seconds) || !Number.isFinite(sack.metres)) return frame;
  const plan = sackPlan(step, men, sack, deckAt), since = now - sack.seconds, lands = M.release + plan.flight;
  // How long after the rules count the sack it bursts on her tank: the ash over a hole in her tank lies from then.
  frame.ashLands = lands;
  if (since < 0 || since >= lands + M.tankPuffSeconds + .4) return frame;
  const man = men[plan.index];
  frame.thrower = plan.index;
  // He turns to face where the sack will land as he winds up, and back over the road once it has gone.
  man.yaw = turnTo(man.yaw, plan.yaw, smooth(since / .2) * (1 - smooth((since - 1) / .4)));
  if (since < M.throwSeconds) man.clip = since;
  if (since < M.release) { frame.held = plan.index; return frame; }
  // The sack comes down onto her tank wherever she is (or onto the planks where she would have been, if she is not drawn).
  const target = tankTop(bess) ?? plan.landing;
  frame.trail = trailOf(plan.from, target, since - M.release, plan.flight, plan.yaw);
  if (since < lands) {
    frame.sack = flight(plan.from, target, (since - M.release) / plan.flight, plan.flight, plan.yaw);
    const surfaceAt = surfaceUnder(bess, deckAt), under = surfaceAt(frame.sack.x, frame.sack.z);
    frame.shadow = {x: frame.sack.x, z: frame.sack.z, height: frame.sack.y - under.y, on: under.on, surfaceAt};
  } else if (since < lands + M.tankPuffSeconds)
    frame.burst = {...target, age: since - lands, scale: M.tankPuff, seconds: M.tankPuffSeconds, ash: M.tankAsh};
  return frame;
}

// What the men on the girders show this frame, or null where there are none. `bridge` is the drawn Girder Bridge (its
// mesh), `bess` Big Bess's drawn rig and `deckAt(x, z)` the height of the bridge's drawn planks.
export function girderMenFrame(worldJob, {bridge, bess = null, deckAt} = {}) {
  const job = worldJob?.job, step = job?.steps?.[job.stepIndex];
  if (!step || job.done || !bridge) return null;
  if (worldJob.night1 && step.bridgeAsh?.gaps?.length) return night1Frame(worldJob, step, bridge);
  if (step.kind === 'day-3-road' && step.ashOnBridge && step.path?.length > 1 && deckAt)
    return day3Frame(worldJob, step, bridge, bess, deckAt);
  return null;
}

// The sack's own shadow as the driver sees it: a soft dark round laid on the surface under the sack (a grid that follows
// the tank's arch or the planks), darkest in the middle and fading to nothing at its edge. Where part of it would fall
// off what the middle lies on (over the side of the tank), it fades out there.
function createSackShadow() {
  const geometry = new THREE.PlaneGeometry(2, 2, 10, 10);
  geometry.rotateX(-Math.PI / 2);
  const flat = geometry.attributes.position.array.slice(), position = geometry.attributes.position;
  const on = new THREE.BufferAttribute(new Float32Array(position.count), 1);
  geometry.setAttribute('aOn', on);
  const material = new THREE.ShaderMaterial({
    uniforms: {uDark: {value: 0}},
    vertexShader: `attribute float aOn;varying float vOn;varying vec2 vUv;
      void main(){vOn=aOn;vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `uniform float uDark;varying float vOn;varying vec2 vUv;
      void main(){
        float r=length(vUv*2.0-1.0);
        float soft=exp(-3.0*r*r)*(1.0-smoothstep(.72,1.0,r));
        gl_FragColor=vec4(.035,.03,.026,uDark*soft*vOn);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Girder sack shadow'; mesh.renderOrder = 2; mesh.visible = false; mesh.frustumCulled = false;
  return {mesh, update(shadow) {
    mesh.visible = !!shadow;
    if (!shadow) return;
    const high = clamp(shadow.height / M.shadow.drop, 0, 1), radius = lerp(M.shadow.small, M.shadow.wide, high);
    material.uniforms.uDark.value = lerp(M.shadow.dark, M.shadow.faint, high);
    for (let i = 0; i < position.count; i++) {
      const x = shadow.x + flat[i * 3] * radius, z = shadow.z + flat[i * 3 + 2] * radius, under = shadow.surfaceAt(x, z);
      position.setXYZ(i, x, under.y + .035, z);
      on.setX(i, under.on === shadow.on ? 1 : 0);
    }
    position.needsUpdate = on.needsUpdate = true;
  }, dispose() { geometry.dispose(); material.dispose(); }};
}

// The sack's trail: `trail.most` soft clouds of the lamp fight puff's dust (src/world/brand-ash-view.js), each with its own
// copy of the smoke drawing so each can fade by its own age (the noise picture is shared).
const TRAIL_DUST = 0x6b655d;
function createSackTrail() {
  const group = new THREE.Group(), shape = new THREE.PlaneGeometry(1, 1);
  group.name = 'Girder ash sack trail';
  const clouds = Array.from({length: M.trail.most}, (_, index) => {
    const material = createSmokeMaterial(TRAIL_DUST);
    material.uniforms.uSeed.value = index * .37;
    const cloud = new THREE.Mesh(shape, material);
    cloud.renderOrder = 3; cloud.visible = false; cloud.frustumCulled = false;
    group.add(cloud);
    return cloud;
  });
  return {group, update(trail) {
    const {life, from, to, fade} = M.trail;
    clouds.forEach((cloud, index) => {
      const at = trail?.[index];
      cloud.visible = !!at;
      if (!at) return;
      const t = clamp(at.age / life, 0, 1);
      cloud.position.set(at.x, at.y, at.z);
      cloud.scale.setScalar(lerp(from, to, Math.sqrt(t)));
      cloud.material.uniforms.uFade.value = fade * (1 - t) ** .8;
    });
  }, dispose() { shape.dispose(); for (const cloud of clouds) cloud.material.dispose(); }};
}

// The girder sack, drawn in code (LOOK-GIRDER-MEN-SACK round 6): a filled burlap sack, not a smooth ball. A lathe body of 48 by 28 segments is pushed
// about by the load (a few bulges where hard things press the cloth and a lopsided belly), creased by folds that run down from the gathered neck and
// fade out low on the belly, and dirtied (vertex colours darker low down, in the creases and round the tie). A coarse weave on the cloth is a drawn
// texture (a bump map and a colour map: only where a canvas exists, so the Node tests, which draw no pictures, get plain cloth). Sizes are metres
// before `sackScale`: 0.34 m across, 0.44 m tall. The shape is the same every time: its numbers come from `sackNoise`, never from chance.
const sackNoise = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
let sackWeave = null;
function sackWeaveTexture() {
  if (sackWeave || typeof document === 'undefined') return sackWeave;
  const size = 128, canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const threads = 8, step = size / threads;
  for (let row = 0; row < threads; row++) for (let col = 0; col < threads; col++) {
    // Over and under, as plain weave: each square is a thread seen going across or up, with its own shade and a dark gap round it.
    const across = (row + col) % 2 === 0, shade = 208 + Math.floor(sackNoise(row, col + 3) * 47);
    ctx.fillStyle = 'rgb(' + shade + ',' + Math.floor(shade * .98) + ',' + Math.floor(shade * .93) + ')';
    ctx.fillRect(col * step, row * step, step, step);
    ctx.fillStyle = 'rgba(58,52,42,.5)';
    if (across) { ctx.fillRect(col * step, row * step, step, 3); ctx.fillRect(col * step, row * step + step - 3, step, 3); }
    else { ctx.fillRect(col * step, row * step, 3, step); ctx.fillRect(col * step + step - 3, row * step, 3, step); }
  }
  sackWeave = new THREE.CanvasTexture(canvas);
  sackWeave.wrapS = sackWeave.wrapT = THREE.RepeatWrapping;
  sackWeave.colorSpace = THREE.SRGBColorSpace;
  sackWeave.repeat.set(10, 5);
  return sackWeave;
}

function clothSackParts() {
  const low = -.22, top = .17, rows = 28, round = 48;
  const profile = [];
  for (let i = 0; i <= rows; i++) {
    const v = i / rows, belly = Math.sin(Math.min(1, v / .32) * Math.PI / 2) ** .6, taper = v < .32 ? 1 : 1 - ((v - .32) / .68) ** 1.25;
    profile.push(new THREE.Vector2(Math.max(.032, lerp(.13, .18, belly) * taper), lerp(low, top, v)));
  }
  const geometry = new THREE.LatheGeometry(profile, round);
  const position = geometry.attributes.position, count = position.count;
  // What is inside: bulges at set places (angle round the sack, height 0 to 1 up it, width, how far out in metres).
  const lumps = [[.6, .22, .7, .032], [2.3, .36, .55, .028], [3.7, .18, .6, -.02], [4.9, .3, .5, .026], [5.7, .52, .45, .018], [1.4, .55, .4, -.014]];
  const colours = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i), r = Math.hypot(x, z);
    const v = clamp((y - low) / (top - low), 0, 1), phi = Math.atan2(x, z) + Math.PI;
    let push = Math.sin(phi * 2 + 1.1) * .008 * (1 - v) + Math.sin(phi * 3 + 4) * .006;            // a lopsided belly
    for (const [at, high, width, size] of lumps) {
      const turn = Math.atan2(Math.sin(phi - at), Math.cos(phi - at));
      push += size * 1.4 * Math.exp(-(turn * turn / (width * width) + (v - high) ** 2 / .035)) * (v < .78 ? 1 : 0);
    }
    // Folds: creases that run down from the neck, wandering as they go, sharp at the bottom of each groove, fading out low down.
    const reach = smooth(clamp((v - .12) / .5, 0, 1)), turn = phi * 9 + Math.sin(v * 5 + phi * 2) * .7 + v * 2.2;
    const groove = Math.max(0, Math.cos(turn)) ** 7, ridge = Math.sin(turn * .5 + 1) ** 2;
    push -= groove * .017 * reach; push += ridge * .006 * reach;
    // The side seams of a sack: a pinched crease up each side, as in photographs of filled sacks.
    const seam = Math.min(Math.abs(Math.atan2(Math.sin(phi - 1.57), Math.cos(phi - 1.57))), Math.abs(Math.atan2(Math.sin(phi - 4.71), Math.cos(phi - 4.71))));
    push -= .014 * Math.exp(-seam * seam / .012) * smooth(clamp(v / .25, 0, 1));
    const out = r > 1e-5 ? (r + push) / r : 1;
    position.setXYZ(i, x * out, y, z * out);
    const mottle = 1 + .1 * Math.sin(phi * 3 + v * 6) * Math.sin(phi * 5 - v * 3 + 1), dirt = mottle * lerp(.74, 1.04, smooth(clamp(v / .55, 0, 1))) * (1 - .22 * groove * reach) * (.86 + .14 * sackNoise(i % (round + 1), Math.floor(i / (round + 1)))) * (1 - .3 * smooth(clamp((v - .88) / .12, 0, 1)));
    colours.set([dirt, dirt * .995, dirt * .97], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  // The seam of the lathe (first and last column round) takes one normal, so no line shows there.
  const normal = geometry.attributes.normal;
  for (let row = 0; row <= rows; row++) {
    const first = row * (round + 1), last = first + round;
    const nx = normal.getX(first) + normal.getX(last), ny = normal.getY(first) + normal.getY(last), nz = normal.getZ(first) + normal.getZ(last), length = Math.hypot(nx, ny, nz) || 1;
    normal.setXYZ(first, nx / length, ny / length, nz / length); normal.setXYZ(last, nx / length, ny / length, nz / length);
  }
  const weave = sackWeaveTexture();
  const cloth = () => new THREE.MeshStandardMaterial({color: M.sackCloth, roughness: 1, metalness: 0, vertexColors: true, ...(weave ? {map: weave, bumpMap: weave, bumpScale: 3.5} : {}), side: THREE.DoubleSide});
  const body = new THREE.Mesh(geometry, cloth());
  body.scale.z = .82;
  // The mouth above the tie: an open cloth cuff, ragged and crumpled round its rim, leaning a little.
  const cuff = new THREE.CylinderGeometry(.078, .036, .12, 36, 5, true), cuffAt = cuff.attributes.position, cuffColours = new Float32Array(cuffAt.count * 3);
  for (let i = 0; i < cuffAt.count; i++) {
    const x = cuffAt.getX(i), y = cuffAt.getY(i), z = cuffAt.getZ(i), r = Math.hypot(x, z), up = clamp((y + .06) / .12, 0, 1), phi = Math.atan2(x, z);
    const crumple = (Math.sin(phi * 7 + 1) * .6 + Math.sin(phi * 13 + 2) * .4) * .012 * up + (sackNoise(Math.round(phi * 10), 5) - .5) * .014 * up ** 2;
    const out = (r + crumple) / r;
    cuffAt.setXYZ(i, x * out, y + (Math.sin(phi * 5) * .008) * up, z * out);
    cuffColours.set([.86, .85, .82], i * 3);
  }
  cuff.setAttribute('color', new THREE.BufferAttribute(cuffColours, 3)); cuff.computeVertexNormals();
  const mouth = new THREE.Mesh(cuff, cloth());
  mouth.position.y = top + .055; mouth.scale.z = .8; mouth.rotation.z = .1;
  // The rope: a tie round the neck, with a knot and two ends hanging loose.
  const rope = new THREE.MeshStandardMaterial({color: 0x4a3724, roughness: 1, metalness: 0});
  const tie = new THREE.Mesh(new THREE.TorusGeometry(.042, .013, 10, 28), rope);
  tie.position.y = top + .01; tie.rotation.x = Math.PI / 2;
  const knot = new THREE.Mesh(new THREE.SphereGeometry(.022, 12, 10), rope);
  knot.position.set(.04, top + .01, .02);
  const tails = [[.058, .02, -.05, .5], [.048, .005, -.04, -.4]].map(([tx, ty, tz, lean]) => {
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(.007, .006, .075, 7), rope);
    tail.position.set(tx, top + ty, tz + .02); tail.rotation.set(.35, 0, lean); return tail;
  });
  const parts = [body, mouth, tie, knot, ...tails];
  for (const part of parts) part.castShadow = true;
  return parts;
}

export function createGirderMen(loadAsset) {
  const group = new THREE.Group();
  group.name = 'Men on the girders'; group.visible = false;
  const figures = createAshFigures({capacity: M.day3.length, loadAsset, defaultRole: 'thrower', showBoxes: false});
  figures.group.name = 'Men on the girders, bodies';
  group.add(figures.group);
  // The gate lamp fight's knotted sack and its puff of ash (src/world/brand-ash-view.js), one of each.
  const effects = createLampEffects(1), sack = effects.sacks[0];
  const puff = effects.group.getObjectByName('Ash sack landing puff'), puffAsh = puff.children[0].material.uniforms.uColor.value;
  const lampAsh = puffAsh.getHex();
  effects.group.name = 'Girder sack and its puff'; sack.name = 'Girder ash sack'; puff.name = 'Girder ash sack puff';
  sack.scale.setScalar(M.sackScale);
  // LOOK-GIRDER-MEN-SACK round 5: the lamp fight's low-facet knot is taken off this sack (its effects set is the girders' own, so the lamp fight keeps
  // its own) and a cloth sack is drawn in its place: a rounded body that sags, a gathered neck with a flared mouth and a rope tie.
  for (const child of [...sack.children]) { sack.remove(child); child.traverse(node => { node.geometry?.dispose(); node.material?.dispose?.(); }); }
  for (const part of clothSackParts()) sack.add(part);
  group.add(effects.group);
  const shadow = createSackShadow(), trail = createSackTrail();
  group.add(shadow.mesh, trail.group);
  const actors = new Map(), hands = new WeakMap(), noLanding = {clockSec: 0, sackLanding: null};
  const handOf = model => {
    if (!hands.has(model)) hands.set(model, model.getObjectByName('handR') ?? model.getObjectByName('hand.R') ?? null);
    return hands.get(model);
  };
  function holdSack(man) {
    const model = figures.group.children.find(node => node.visible && node.userData.fightActor === man.id);
    const hand = model && handOf(model);
    if (hand) {
      model.updateMatrixWorld(true);
      group.worldToLocal(hand.getWorldPosition(sack.position));
      sack.position.y -= M.holdDrop;
    } else {
      const at = fromMan(man, man.yaw, throwWrist((man.clip ?? 0) / M.throwSeconds));
      sack.position.set(at.x, at.y - M.holdDrop, at.z);
    }
    sack.rotation.set(0, man.yaw, .3);
    sack.visible = true;
  }
  return {group, figures, whenReady: figures.whenReady,
    update(frame, seconds = 0) {
      group.visible = !!frame;
      group.userData.frame = frame ?? null;
      if (!frame) {
        figures.update([], {active: false});
        sack.visible = false; effects.update(noLanding); shadow.update(null); trail.update(null);
        return;
      }
      const entries = frame.men.map(man => {
        const actor = actors.get(man.id) ?? {id: man.id, footFightKind: 'ash-thrower'};
        actors.set(man.id, actor);
        Object.assign(actor, {x: man.x, y: man.y, z: man.z, yaw: man.yaw, ashShade: man.dark ? 'charcoal' : 'grey'});
        // The thrower's movement is posed by how far into his throw he is (src/world/ash-bodies.js reads the share).
        return man.clip == null ? actor
          : {fighter: actor, fightState: {ash: {remaining: 1 - Math.min(1, man.clip / M.throwSeconds), flightSeconds: 1}}};
      });
      figures.update(entries, {active: true, farOnly: true, time: seconds});
      sack.visible = false;
      if (frame.held >= 0) holdSack(frame.men[frame.held]);
      else if (frame.sack) {
        sack.position.set(frame.sack.x, frame.sack.y, frame.sack.z);
        sack.rotation.set(frame.sack.spin, frame.sack.yaw, .3);
        sack.visible = true;
      }
      // The lamp fight's puff runs for `puffSeconds`; a longer burst plays it slower.
      const burst = frame.burst;
      const played = burst && burst.age * M.puffSeconds / (burst.seconds ?? M.puffSeconds);
      effects.update(burst ? {clockSec: played, sackLanding: {at: 0, position: burst}} : noLanding);
      puff.scale.setScalar(burst?.scale ?? 1);
      puffAsh.setHex(burst?.ash ?? lampAsh);
      shadow.update(frame.shadow);
      trail.update(frame.trail);
    },
    dispose() {
      figures.dispose(); effects.dispose(); shadow.dispose(); trail.dispose();
      actors.clear(); group.clear(); group.visible = false;
    }};
}
