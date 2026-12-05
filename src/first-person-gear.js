import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {selectFirstPersonPresentation} from './first-person-presentation.js';
import {createTaserTool,updateTaserTool} from './taser-view.js';
import {taserCharge} from './taser.js';
import {createBopTool} from './bop-view.js';
import {footBeltPose} from './onfoot-weapons.js';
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
function handFlamerAsset(belt = false) {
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
  const hosePath = belt ? [[.065,.071,-.09],[.077,.039,-.045],[.042,.044,.005],[0,.096,-.018]]
    : [[.035, -.04, .13], [.08, -.12, .07], [.065, -.06, -.07], [0, .11, -.09]];
  const hose = new THREE.CatmullRomCurve3(hosePath.map(point => new THREE.Vector3(...point)));
  add('Flamer fuel hose', new THREE.TubeGeometry(hose, 12, belt ? .009 : .012, 6, false), rubber, 0, 0, 0);
  add('Flamer trigger guard', new THREE.TorusGeometry(.041, .006, 6, 12), steel, 0, .015, -.04).rotation.y = Math.PI / 2;
  if (belt) {
    // Move the tank above the wrist so the glove and dial can both be read from the eye.
    const bottle = scene.getObjectByName('Flamer fuel bottle');
    bottle.position.set(.065, .163, -.09);
    bottle.scale.set(.73, .83, .73);
    scene.getObjectByName('Flamer bottle valve').position.set(.065, .269, -.09);
    add('Flamer cap neck', new THREE.CylinderGeometry(.015, .022, .024, 10), steel, .065, .258, -.09);
    add('Flamer bottle bracket', new THREE.BoxGeometry(.078, .026, .045), steel, .03, .113, -.09);
    scene.rotation.y = .48;
  }
  return {scene, animations: []};
}

// Each profile has the same leather tang through the current wrench grip. The bulk
// sits above the knuckles, so changing tools never requires a new hand rig.
const signatureProfiles = {
  'sticky-bomb'({box, band}) {
    box('Canvas parcel', 'clay', [.115, .12, .072], [0, .15, -.008]);
    for (const x of [-.035, .035]) box('Taped seam', 'linen', [.015, .125, .076], [x, .15, -.008]);
    band('Stamped seal', 'brass', .024, .008, [0, .157, .034], 'z');
  },
  'smoke-grenade'({band, box}) {
    band('Enamel can', 'sage', .053, .137, [0, .15, 0]);
    for (const y of [.088, .21]) band('Rolled rim', 'steel', .056, .013, [0, y, 0]);
    box('Paint mark', 'linen', [.02, .067, .008], [0, .15, .051]);
    box('Cap tab', 'brass', [.062, .02, .028], [.014, .226, 0]);
  },
  grapple({band, rod}) {
    band('Line spool', 'clay', .049, .092, [0, .137, 0], 'x');
    for (const x of [-.046, -.024, 0, .024, .046])
      band('Spool winding', 'brass', .052, .009, [x, .137, 0], 'x');
    rod('Shank', 'steel', .014, [0, .163, 0], [0, .285, 0]);
    for (const side of [-1, 1]) {
      rod('Hook elbow', 'steel', .012, [0, .273, 0], [side*.071, .306, 0]);
      rod('Hook lip', 'steel', .010, [side*.071, .306, 0], [side*.08, .267, 0]);
    }
  },
  'scrap-turret'({box, band, rod}) {
    box('Folded case', 'sage', [.14, .10, .13], [0, .14, -.014]);
    band('Swivel', 'brass', .045, .022, [0, .198, -.014]);
    box('Sight hood', 'steel', [.083, .067, .11], [0, .237, -.032]);
    box('Amber lens', 'amber', [.052, .028, .008], [0, .24, .024]);
    for (const side of [-1, 1])
      rod('Folded foot', 'steel', .015, [side*.064, .174, .043], [side*.078, .094, -.09]);
  },
  marksman({box, rod}) {
    box('Carved stock', 'clay', [.055, .064, .34], [0, .118, -.086]);
    for (const side of [-1, 1]) {
      rod('Bow limb', 'steel', .012, [0, .13, -.23], [side*.128, .15, -.22]);
      rod('Limb tip', 'brass', .008, [side*.128, .15, -.22], [side*.184, .163, -.144]);
      rod('Bowstring', 'linen', .002, [side*.184, .163, -.144], [0, .155, -.028]);
    }
  },
  'scrap-cannon'({box, band}) {
    band('Faceted housing', 'steel', .064, .27, [0, .147, -.078], 'z');
    for (const z of [-.194, -.14, .044]) band('Raised collar', 'brass', .068, .016, [0, .147, z], 'z');
    box('Side plate', 'clay', [.015, .069, .14], [-.055, .15, -.074]);
    box('Sight', 'linen', [.014, .028, .019], [0, .219, -.18]);
  },
  'belt-shock-charge'({band, box}) {
    box('Ceramic core', 'steel', [.062, .13, .058], [0, .147, 0]);
    for (const y of [.096, .131, .166]) band('Copper coil', 'brass', .050, .012, [0, y, 0]);
    band('Signal glass', 'ice', .035, .032, [0, .221, 0]);
  },
};

function signatureHandAsset(kind) {
  const scene = new THREE.Group();
  scene.name = kind;
  const colors = {leather: 0x453730, clay: 0x995d40, linen: 0xd5c391, steel: 0x635f55,
    sage: 0x727955, brass: 0xac8752, amber: 0xf3a34b, ice: 0x81e4ef};
  const materials = new Map();
  function part(name, finish, geometry, position) {
    if (!materials.has(finish)) {
      const metal = finish === 'brass' || finish === 'steel';
      const lamp = finish === 'amber' || finish === 'ice';
      materials.set(finish, new THREE.MeshStandardMaterial({color: colors[finish],
        roughness: metal ? .56 : .88, metalness: metal ? .56 : .04,
        emissive: lamp ? colors[finish] : 0, emissiveIntensity: .7}));
    }
    const mesh = new THREE.Mesh(geometry, materials.get(finish));
    mesh.name = name;
    mesh.position.set(...position);
    scene.add(mesh);
    return mesh;
  }
  const box = (name, finish, size, at) => part(name, finish, new THREE.BoxGeometry(...size), at);
  function band(name, finish, radius, height, at, axis = 'y') {
    const mesh = part(name, finish, new THREE.CylinderGeometry(radius, radius, height, 12), at);
    if (axis === 'x') mesh.rotation.z = Math.PI / 2;
    if (axis === 'z') mesh.rotation.x = Math.PI / 2;
    return mesh;
  }
  function rod(name, finish, radius, from, to) {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const axis = b.clone().sub(a);
    const mesh = band(name, finish, radius, axis.length(), a.lerp(b, .5).toArray());
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
  }
  band('Leather grip', 'leather', .030, .20, [0, -.005, 0]).scale.z = .72;
  for (const y of [-.091, .078]) band('Grip ferrule', 'brass', .031, .014, [0, y, 0]).scale.z = .73;
  signatureProfiles[kind]({box, band, rod});
  if (['marksman', 'scrap-cannon', 'scrap-turret'].includes(kind)) scene.rotation.y = .48;
  return {scene, animations: []};
}

const loadFootModel = (kind, id) => new GLTFLoader().loadAsync(kind === 'hands' && id.startsWith('trial/')
  ? `/assets/models/wasteland/${id}.glb`
  : `/assets/models/wasteland/first-person/${kind === 'hands' ? `hands/${id}` : kind}.glb`);
// PEOPLE-TRIAL: only the camera stand names trial arms on a fighter. No job, save or screen sets `trialHands`.
function handsOf(fighter, crewId) {
  const trial = fighter.trialHands;
  if (!trial) return crewId === 'vesper' ? 'odessa' : crewId;
  if (!/^[a-z0-9-]+$/.test(trial)) throw new Error('Not a trial body: ' + trial);
  return 'trial/' + trial;
}

export function loadFootTool(kind, loadAsset = loadFootModel, fittedHands = false) {
  if (NIGHT_1_HAND_TOOLS.includes(kind)) return createNight1HandTool(kind);
  if (kind === 'taser') return createTaserTool();
  if (kind === 'bop-gun') return createBopTool();
  if (kind === 'hammer') return hammerAsset();
  if (kind === 'hand-flamer' || kind === 'belt-hand-flamer') return handFlamerAsset(kind === 'belt-hand-flamer');
  if (Object.hasOwn(signatureProfiles, kind)) return signatureHandAsset(kind);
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
  if (fittedHands) {
    // Rotate the two pieces about their shared centre. The belt model has its own asset.
    coil.position.set(-.078, -.012, .069);
    coil.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(.660,-.274,-.699).normalize());
    light.position.copy(coil.position);
    light.quaternion.copy(coil.quaternion);
  }
  scene.name = 'Vesper handheld Shock Charge';
  return {scene, animations: []};
}

// Three can skip a property write when an animation sample repeats. Read the actual clip
// sample for each controlled joint so a previous item's rotation can never accumulate.
const gripCache = new WeakMap();
export function applyItemGrip(model, source, action, item) {
  let grip = gripCache.get(model);
  if (grip === undefined) {
    const table = source.getObjectByProperty('isSkinnedMesh', true)?.userData.itemGrips;
    grip = null;
    if (table) {
      const fingers = new Map();
      const items = new Map();
      for (const [name, entries] of Object.entries(table)) {
        const offsets = new Map();
        for (const [joint, rotation] of Object.entries(entries)) {
          const potWrist=name==='ember-pot' && joint==='wrist_R';
          if (!joint.startsWith('finger_') && !potWrist) throw Error('Unexpected item-grip joint: '+joint);
          if (potWrist && new THREE.Quaternion().fromArray(rotation).angleTo(new THREE.Quaternion())>Math.PI/2+.00001)
            throw Error('The pot wrist roll exceeds 90 degrees');
          if (!fingers.has(joint)) fingers.set(joint, {bone:model.getObjectByName(joint),
            rest:source.getObjectByName(joint).quaternion.clone()});
          offsets.set(joint,new THREE.Quaternion().fromArray(rotation));
        }
        items.set(name,offsets);
      }
      grip = {fingers,items,clips:new Map()};
    }
    gripCache.set(model,grip);
  }
  if (!grip || !action) return;
  const clip = action.getClip();
  let samples = grip.clips.get(clip);
  if (!samples) {
    samples = new Map();
    for (const track of clip.tracks) {
      const joint=track.name.slice(0,-11);
      if (track.name.endsWith('.quaternion') && grip.fingers.has(joint))
        samples.set(joint,track.createInterpolant());
    }
    grip.clips.set(clip,samples);
  }
  const offsets=grip.items.get(item);
  const reloading = item === 'rpg' && (clip.name === 'reload' || clip.name === 'aim-reload');
  const support = reloading ? grip.items.get('shock-charge') : null;
  for (const [name,{bone,rest}] of grip.fingers) {
    const sampled=samples.get(name);
    if (sampled) bone.quaternion.fromArray(sampled.evaluate(action.time));
    else bone.quaternion.copy(rest);
    const handPose = support && name.startsWith('finger_') && name.endsWith('_L') ? support : offsets;
    const offset=handPose?.get(name);
    if (offset) bone.quaternion.multiply(offset);
  }
}

export function createFirstPersonGear({loadAsset = loadFootModel} = {}) {
  const group = new THREE.Group();
  group.name = 'First-person hands and gear';
  group.visible = false;
  const motion = new THREE.Group();
  const beltMotion = new THREE.Group();
  group.add(beltMotion);
  beltMotion.add(motion);
  const cache = new Map();
  const clock = {time: 0};
  const presentation = {};
  const records = [];
  const orientation = new THREE.Quaternion();
  let disposed = false, viewCamera = null, shownHands = null, shownTool = null;

  function beltPose(lower) {
    beltMotion.position.set(.085 * lower, -.59 * lower, .065 * lower);
    beltMotion.rotation.set(-.27 * lower, 0, -.13 * lower);
  }

  function show(camera) {
    camera.updateWorldMatrix(true, false);
    camera.getWorldPosition(group.position);
    camera.getWorldQuaternion(orientation);
    group.quaternion.copy(orientation);
    viewCamera = camera;
    group.visible = true;
    group.updateMatrixWorld(true);
  }

  group.userData.assetStatus = 'unrequested';
  group.userData.loadErrors = [];
  group.userData.presentation = presentation;

  function prepare(asset, kind) {
    if (!asset?.scene) throw Error('First-person asset has no scene.');
    const handSkin = kind==='hands' ? asset.scene.getObjectByProperty('isSkinnedMesh',true) : null;
    if (kind === 'hands' && (!handSkin ||
        !CLIPS.every(name => asset.animations?.some(clip => clip.name === name)) ||
        !asset.scene.getObjectByName('rpg-mount') || !asset.scene.getObjectByName('wrench-mount')))
      throw Error('First-person hands need bound skin, action clips and both tool sockets.');
    const model = cloneSkeleton(asset.scene);
    const mixer = new THREE.AnimationMixer(model);
    const actions = Object.fromEntries((asset.animations || []).map(clip => [clip.name, mixer.clipAction(clip)]));
    const record = {asset, model, mixer, actions, fittedHands:!!handSkin?.userData.itemGrips, clip: null, rockets: [], status: 'ready'};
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

  function request(kind, id, fittedHands = false) {
    const key = kind === 'hands' ? id : kind;
    const cacheKey = kind === 'shock-charge' && fittedHands ? 'shock-charge-fitted' : key;
    let record = cache.get(cacheKey);
    if (record) return record;
    record = {key, status: 'loading', model: null};
    cache.set(cacheKey, record);
    records.push(record);
    Promise.resolve().then(() => kind === 'hands' ? loadAsset(kind, id) : loadFootTool(kind, loadAsset, fittedHands)).then(asset => {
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

  function requestTool(weapon, belt, fittedHands = false) {
    const fitted = belt && (weapon === 'shock-charge' || weapon === 'hand-flamer');
    return request(fitted ? 'belt-' + weapon : weapon, null, fittedHands);
  }

  function update(entry, options = EMPTY) {
    group.visible = false;
    viewCamera = null;
    if (disposed || options.enabled !== true || options.active !== true ||
        options.firstPerson !== true || !options.camera?.isCamera || !entry?.fighter ||
        entry.fighter.knockedDown) return;
    const belt = !!entry.weapons?.belt;
    const now = options.time;
    const pose = belt ? footBeltPose(entry.weapons, entry.heldItem, now) : null;
    const travel = pose?.travel ?? 0;
    beltPose(THREE.MathUtils.smoothstep(travel, 0, 1));
    if (pose && entry.heldItem?.id && pose.item?.id !== entry.heldItem.id)
      requestTool(entry.heldItem.id, true);
    clock.time = now;
    const selected = selectFirstPersonPresentation(pose
      ? {...entry, heldItem: pose.item, night1Carry: pose.item?.carry ?? null}
      : entry, clock, presentation);
    if (!selected.weapon) return;
    const hands = request('hands', handsOf(entry.fighter, selected.crewId));
    const fittedHands = selected.weapon==='shock-charge' && !belt && hands.fittedHands;
    const tool = requestTool(selected.weapon, belt, fittedHands);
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
      : selected.hold === 'wrench' && (belt || selected.weapon !== 'shock-charge') ? 'wrench-idle' : selected.aim ? 'aim' : 'idle';
    animate(hands, clip, selected.actionProgress, selected.motionTime, busy);
    applyItemGrip(hands.model, hands.asset.scene, hands.actions[clip], tool.key);
    if (selected.carry) tool.asset.scene.userData.animate?.(selected.motionTime, selected.carry.heat, tool.model,
      travel === 0 ? selected.carry.swing : null);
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
    if (travel === 0 && selected.weapon === 'burning-brand' && selected.carry?.swing != null) {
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
    if (selected.weapon === 'taser') {
      updateTaserTool(tool.model,taserCharge(entry.weapons.belt,now));
      motion.position.x += .065;
      motion.position.y -= .085;
    }
    if (selected.weapon === 'bop-gun') {
      const shot = entry.weapons.bop;
      tool.model.getObjectByName('Bop docked weight').visible = !shot;
      if (shot) motion.rotation.x -= .12 * (shot.phase === 'out' ? 1 : Math.max(0,1-shot.elapsed*3));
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
    if (!belt || travel < 1) show(options.camera);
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
