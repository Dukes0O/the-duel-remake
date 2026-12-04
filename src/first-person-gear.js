import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {selectFirstPersonPresentation} from './first-person-presentation.js';
import {createNight1HandTool, NIGHT_1_HAND_TOOLS} from './first-person-night-1.js';

const EMPTY = Object.freeze({});
const REFERENCES = new WeakMap();
const CLIPS = ['idle', 'aim', 'fire', 'reload', 'repair', 'wrench-idle', 'aim-fire', 'aim-reload'];

function releaseAsset(asset) {
  const references = REFERENCES.get(asset) || 1;
  if (references > 1) { REFERENCES.set(asset, references - 1); return; }
  REFERENCES.delete(asset);
  const resources = new Set();
  asset.scene?.traverse(node => {
    if (node.geometry) resources.add(node.geometry);
    if (node.skeleton) resources.add(node.skeleton);
    for (const material of [].concat(node.material || [])) {
      resources.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) resources.add(value);
    }
  });
  for (const resource of resources) resource.dispose();
}

const easeIn = t => t * t, easeOut = t => 1 - (1 - t) * (1 - t);
// The hammer's turn about the hand, in radians (positive draws the head back toward him), through one blow.
export function hammerSwing(strike) {
  if (strike === null || strike === undefined) return 0;
  if (strike < .55) return .95 * easeOut(strike / .55);
  if (strike < .68) return .95 - 1.55 * easeIn((strike - .55) / .13);
  return -.6 * (1 - easeOut((strike - .68) / .32));
}

// HOME-GROUND-2: a claw hammer in the look of the ground's tin: an ash handle worn dark at the grip and a rusty steel
// head. In the hands' wrench socket its handle runs up the socket's Y, its face forward (-Z) and its claw back.
function hammerAsset() {
  const scene = new THREE.Group();
  scene.name = 'Home Ground claw hammer';
  const wood = new THREE.MeshStandardMaterial({name: 'hammer handle', color: 0x8a6440, roughness: .82, metalness: 0});
  const grip = new THREE.MeshStandardMaterial({name: 'hammer grip', color: 0x3a2e24, roughness: .9, metalness: 0});
  const steel = new THREE.MeshStandardMaterial({name: 'hammer head', color: 0x5f5a52, roughness: .5, metalness: .75});
  const face = new THREE.MeshStandardMaterial({name: 'hammer face', color: 0xa8a49a, roughness: .35, metalness: .9});
  const rust = new THREE.MeshStandardMaterial({name: 'hammer rust', color: 0x7a4a2c, roughness: .9, metalness: .2});
  const add = (geometry, material, x, y, z, rx = 0) => {
    const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.rotation.x = rx; scene.add(mesh); return mesh;
  };
  add(new THREE.CylinderGeometry(.014, .017, .36, 10), wood, 0, .07, 0);
  add(new THREE.CylinderGeometry(.019, .019, .12, 10), grip, 0, -.06, 0);
  add(new THREE.BoxGeometry(.03, .034, .075), steel, 0, .262, -.012);
  add(new THREE.CylinderGeometry(.019, .021, .03, 12), face, 0, .262, -.062, Math.PI / 2);
  add(new THREE.BoxGeometry(.034, .02, .02), rust, 0, .262, .012);
  for (const side of [-1, 1]) add(new THREE.BoxGeometry(.012, .016, .06), steel, side * .009, .252, .052, -.45);
  return {scene, animations: []};
}

// The grip sits in the existing right-hand wrench socket. A fuel bottle,
// pressure dial and shielded burner distinguish Cinder's flamer from the RPG.
function handFlamerAsset() {
  const scene = new THREE.Group();
  scene.name = 'Cinder hand flamer';
  const steel = new THREE.MeshStandardMaterial({color: 0x62594b, roughness: .78, metalness: .7});
  const tank = new THREE.MeshStandardMaterial({color: 0x8c4c2c, roughness: .83, metalness: .45});
  const rubber = new THREE.MeshStandardMaterial({color: 0x292722, roughness: .94});
  const dial = new THREE.MeshStandardMaterial({color: 0xd4c5a0, roughness: .7});
  const add = (name, geometry, material, x, y, z, rx = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name; mesh.position.set(x, y, z); mesh.rotation.x = rx; scene.add(mesh); return mesh;
  };
  add('Flamer grip', new THREE.BoxGeometry(.045, .15, .05), rubber, 0, 0, 0);
  add('Flamer fuel bottle', new THREE.CylinderGeometry(.065, .065, .23, 12), tank, .035, .055, .13);
  add('Flamer bottle valve', new THREE.TorusGeometry(.035, .009, 6, 12), steel, .035, .2, .13, Math.PI / 2);
  add('Flamer pressure dial', new THREE.CylinderGeometry(.031, .031, .016, 12), dial, -.045, .13, .06, Math.PI / 2);
  add('Flamer dial needle', new THREE.BoxGeometry(.004, .032, .003), rubber, -.045, .137, .05).rotation.z = -.6;
  add('Flamer burner tube', new THREE.CylinderGeometry(.018, .022, .38, 12), steel, 0, .11, -.18, Math.PI / 2);
  add('Flamer burner guard', new THREE.CylinderGeometry(.043, .035, .12, 12, 1, true), steel, 0, .11, -.37, Math.PI / 2);
  const hose = new THREE.CatmullRomCurve3([[.035, -.04, .13], [.08, -.12, .07], [.065, -.06, -.07], [0, .11, -.09]]
    .map(p => new THREE.Vector3(...p)));
  add('Flamer fuel hose', new THREE.TubeGeometry(hose, 12, .012, 6, false), rubber, 0, 0, 0);
  add('Flamer trigger guard', new THREE.TorusGeometry(.041, .006, 6, 12), steel, 0, .015, -.04).rotation.y = Math.PI / 2;
  return {scene, animations: []};
}

// The belt uses today's two hand poses. BELT-HOLDS-LOOK owns the final fits and motion.
const SIGNATURE_HAND_SHAPES = {
  'sticky-bomb': [['box', .13, .15, .065, 0, .105, -.04, 0x807049],
    ['box', .077, .064, .021, 0, .12, -.082, 0x423b30]],
  'smoke-grenade': [['tube', .047, .15, 0, 0, .06, -.035, 0x6a7163],
    ['box', .017, .10, .035, .045, .116, -.035, 0x9a917d]],
  'grapple': [['tube', .052, .22, 0, 0, .12, -.05, 0x726956],
    ['box', .12, .027, .043, 0, .246, -.05, 0x998671]],
  'scrap-turret': [['box', .17, .16, .17, 0, .11, -.04, 0x6e685b],
    ['box', .045, .044, .17, 0, .20, -.15, 0x38332e]],
  'marksman': [['box', .056, .064, .44, 0, .075, -.16, 0x6d5141],
    ['box', .36, .030, .036, 0, .090, -.26, 0x7c7464]],
  'scrap-cannon': [['box', .12, .10, .23, 0, .095, -.10, 0x625a4c],
    ['box', .081, .081, .30, 0, .11, -.23, 0x443e34]],
};

function signatureHandAsset(kind) {
  const scene = new THREE.Group();
  scene.name = kind;
  for (const [shape, width, height, depth, x, y, z, color] of SIGNATURE_HAND_SHAPES[kind]) {
    const geometry = shape === 'tube' ? new THREE.CylinderGeometry(width, width, height, 10)
      : new THREE.BoxGeometry(width, height, depth);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({color, roughness: .7, metalness: .4}));
    mesh.position.set(x, y, z);
    scene.add(mesh);
  }
  return {scene, animations: []};
}

const loadFootModel = (kind, id) => new GLTFLoader().loadAsync(
  `/assets/models/wasteland/first-person/${kind === 'hands' ? `hands/${id}` : kind}.glb`);

export function loadFootTool(kind, loadAsset = loadFootModel) {
  if (NIGHT_1_HAND_TOOLS.includes(kind)) return createNight1HandTool(kind);
  if (kind === 'hammer') return hammerAsset();
  if (kind === 'hand-flamer') return handFlamerAsset();
  if (Object.hasOwn(SIGNATURE_HAND_SHAPES, kind)) return signatureHandAsset(kind);
  if (kind !== 'shock-charge') return loadAsset(kind);
  const scene = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({color: 0x252c31, metalness: .8, roughness: .4});
  const coil = new THREE.Mesh(new THREE.TorusGeometry(.055, .014, 6, 16), metal);
  coil.rotation.x = Math.PI / 2;
  coil.position.set(0, .02, -.08);
  scene.add(coil);
  const light = new THREE.Mesh(new THREE.IcosahedronGeometry(.035, 0),
    new THREE.MeshBasicMaterial({color: 0x8ce4ff}));
  light.position.copy(coil.position);
  scene.add(light);
  scene.name = 'Vesper handheld Shock Charge';
  return {scene, animations: []};
}

export function createFirstPersonGear({loadAsset = loadFootModel} = {}) {
  const group = new THREE.Group();
  group.name = 'First-person hands and gear';
  group.visible = false;
  const motion = new THREE.Group();
  group.add(motion);
  const cache = new Map();
  const clock = {time: 0};
  const presentation = {};
  const records = [];
  const orientation = new THREE.Quaternion();
  let disposed = false, viewCamera = null, shownHands = null, shownTool = null;
  group.userData.assetStatus = 'unrequested';
  group.userData.loadErrors = [];
  group.userData.presentation = presentation;

  function prepare(asset, kind) {
    if (!asset?.scene) throw Error('First-person asset has no scene.');
    if (kind === 'hands' && (!asset.scene.getObjectByProperty('isSkinnedMesh', true) ||
        !CLIPS.every(name => asset.animations?.some(clip => clip.name === name)) ||
        !asset.scene.getObjectByName('rpg-mount') || !asset.scene.getObjectByName('wrench-mount')))
      throw Error('First-person hands need bound skin, action clips and both tool sockets.');
    const model = cloneSkeleton(asset.scene);
    const mixer = new THREE.AnimationMixer(model);
    const actions = Object.fromEntries((asset.animations || []).map(clip => [clip.name, mixer.clipAction(clip)]));
    const record = {asset, model, mixer, actions, clip: null, rockets: [], status: 'ready'};
    model.visible = false;
    model.traverse(mesh => {
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 900;
      if (/loaded[-_ ]rocket/i.test(mesh.name)) record.rockets.push(mesh);
      const start = mesh.geometry.drawRange.start, count = mesh.geometry.drawRange.count;
      // Geometry is restored after every pass. Rear-view, shadow and inspection
      // cameras cannot draw a model belonging to the main first-person camera.
      mesh.onBeforeRender = (_renderer, _scene, camera) => {
        mesh.geometry.setDrawRange(start, camera === viewCamera ? count : 0);
      };
      mesh.onAfterRender = () => mesh.geometry.setDrawRange(start, count);
    });
    return record;
  }

  function request(kind, id) {
    const key = kind === 'hands' ? id : kind;
    let record = cache.get(key);
    if (record) return record;
    record = {status: 'loading', model: null};
    cache.set(key, record);
    records.push(record);
    Promise.resolve().then(() => kind === 'hands' ? loadAsset(kind, id) : loadFootTool(kind, loadAsset)).then(asset => {
      REFERENCES.set(asset, (REFERENCES.get(asset) || 0) + 1);
      if (disposed) { releaseAsset(asset); return; }
      try {
        Object.assign(record, prepare(asset, kind));
        if (kind === 'hands') motion.add(record.model);
      } catch (error) { releaseAsset(asset); throw error; }
    }).catch(error => {
      if (disposed) return;
      record.status = 'failed';
      group.userData.loadErrors.push(`${key}: ${String(error?.message || error)}`);
    });
    return record;
  }

  function animate(record, clip, progress, seconds, once) {
    const action = record.actions[clip];
    if (!action) return;
    if (record.clip !== clip) {
      record.mixer.stopAllAction();
      action.reset();
      action.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
      action.clampWhenFinished = once;
      action.play();
      record.clip = clip;
    }
    action.paused = false;
    action.enabled = true;
    record.mixer.setTime(once ? progress * action.getClip().duration : seconds);
  }

  function update(entry, options = EMPTY) {
    group.visible = false;
    viewCamera = null;
    if (disposed || options.enabled !== true || options.active !== true ||
        options.firstPerson !== true || !options.camera?.isCamera || !entry?.fighter ||
        entry.fighter.knockedDown) return;
    clock.time = options.time;
    const selected = selectFirstPersonPresentation(entry, clock, presentation);
    if (!selected.weapon) return;
    const hands = request('hands', selected.crewId === 'vesper' ? 'odessa' : selected.crewId);
    const tool = request(selected.weapon);
    if (hands.status !== 'ready' || tool.status !== 'ready') {
      group.userData.assetStatus = hands.status === 'failed' || tool.status === 'failed' ? 'failed' : 'loading';
      return;
    }
    group.userData.assetStatus = 'ready';
    if (shownHands !== hands || shownTool !== tool) {
      if (shownHands) shownHands.model.visible = false;
      if (shownTool) shownTool.model.visible = false;
      hands.model.getObjectByName(`${selected.hold}-mount`).add(tool.model);
      shownHands = hands;
      shownTool = tool;
    }
    hands.model.visible = true;
    tool.model.visible = true;
    const busy = selected.action !== 'idle';
    const clip = busy ? selected.aim && selected.action !== 'repair'
      ? selected.action === 'fire' ? 'aim-fire' : 'aim-reload' : selected.action
      : selected.hold === 'wrench' && selected.weapon !== 'shock-charge' ? 'wrench-idle' : selected.aim ? 'aim' : 'idle';
    animate(hands, clip, selected.actionProgress, selected.motionTime, busy);
    if (selected.carry) tool.asset.scene.userData.animate?.(selected.motionTime, selected.carry.heat, tool.model, selected.carry.swing);
    if (selected.action === 'reload') animate(tool, 'reload', selected.actionProgress, 0, true);
    else if (tool.clip) {
      tool.mixer.stopAllAction();
      tool.mixer.setTime(0);
      tool.clip = null;
    }
    for (let index = 0; index < tool.rockets.length; index++) tool.rockets[index].visible =
      selected.loaded && selected.action !== 'fire' &&
      (selected.action !== 'reload' || selected.actionProgress >= .12);
    const moving = selected.locomotion === 'walk' || selected.locomotion === 'sprint';
    const amount = moving ? selected.locomotion === 'sprint' ? .013 : .007 : 0;
    const phase = selected.motionTime * (selected.locomotion === 'sprint' ? 12 : 8);
    const low = selected.lowered && !busy;
    motion.position.set(Math.sin(phase) * amount, Math.cos(phase * 2) * amount * .55 - (low ? .16 : 0), 0);
    motion.rotation.x = low ? -.22 : 0;
    motion.rotation.z = 0;
    if (selected.weapon === 'burning-brand' && selected.carry?.swing != null) {
      const t = selected.carry.swing;
      // Draw back, sweep the grip across the body, then return it to the right.
      const reach = t < .18 ? -.24 * Math.sin(t / .18 * Math.PI / 2)
        : t < .57 ? -.24 + 1.24 * THREE.MathUtils.smoothstep(t, .18, .57)
        : 1 - THREE.MathUtils.smoothstep(t, .57, 1);
      motion.rotation.z = reach * .72;
      motion.rotation.x -= reach * .18;
      motion.position.x -= reach * .31;
      motion.position.y += reach * .09;
    }
    if (selected.weapon === 'ember-pot') {
      motion.position.y += .20;
      motion.position.z -= .16;
    }
    // HOME-GROUND-2: each blow of the hammer: drawn back, brought down hard on the panel, and lifted again.
    if (selected.weapon === 'hammer') {
      const swing = hammerSwing(selected.strike);
      tool.model.rotation.x = swing;
      motion.rotation.x += swing * .22;
      motion.position.y += Math.min(0, swing) * .05;
    }
    const camera = options.camera;
    camera.updateWorldMatrix(true, false);
    camera.getWorldPosition(group.position);
    camera.getWorldQuaternion(orientation);
    group.quaternion.copy(orientation);
    viewCamera = camera;
    group.visible = true;
    group.updateMatrixWorld(true);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    group.visible = false;
    viewCamera = null;
    for (const record of records) {
      if (!record.model) continue;
      record.mixer.stopAllAction();
      record.mixer.uncacheRoot(record.model);
      const skeletons = new Set();
      record.model.traverse(node => { if (node.skeleton) skeletons.add(node.skeleton); });
      for (const skeleton of skeletons) skeleton.dispose();
      record.model.removeFromParent();
      releaseAsset(record.asset);
    }
    group.clear();
    cache.clear();
  }

  return {group, update, dispose};
}
