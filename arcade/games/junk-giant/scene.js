// Junk Giant in 3D (docs/board/cards/ARCADE-JUNK-GIANT.md, "The look", round 4): drawn with Three.js at the window's own
// resolution from a side-on camera with a little depth, with The Duel's own models loaded live: the Town materials and
// buildings for the towers and the skyline, our cars, the longhaul for the crane truck, the crew bodies walking and in
// the windows, the Kestrel, the laying hen, and each place's own scenery (the Dead Mall, Ratchet's wall, the Boneyard's
// wrecks). The rules (rules.js) are the game; this file only draws a go and the events of its steps.
//
// Lengths are the rules' points, a quarter of a metre each: x along the street, y up from it, z out of the buildings'
// faces towards the camera. A model in metres is drawn four times its size.
import * as THREE from 'three';
import {FIELD, HEALTH, MONSTER, SQUARE, towerRight, windowCentre} from './rules.js';
import {makeRng} from '../../kit/seeded.js';
import {createAssets} from './assets.js';
import {createEffects} from './effects.js';
import {WALL_GAP, createGiant, createHenny, giantYaw} from './monsters.js';
import {SINK_SECONDS, createHeap, createTower} from './towers.js';
import {dirtTexture, rockTexture, skyTexture} from './textures.js';
import {createLook} from './look.js';

const METRE = 4;
// How fast the Giant turns, in radians a second.
const TURN_SPEED = 16;
const MONSTER_Z = 10, ROOF_Z = -5, WALKER_Z = 30, CAR_Z = 46, TRUCK_Z = 54, HELI_Z = 26, SHOT_Z = 14;
// The camera keeps the whole field in view: the street a little below the bottom edge, room above the tallest building.
const VIEW = Object.freeze({left: -12, right: FIELD.width + 12, bottom: -30, room: MONSTER.height + 34, least: 150});
const SKIES = Object.freeze({
  'TIN TOWN': {sky: ['#3a5a88', '#c88a5a', '#f0c890'], sun: 0xffd8a0, fog: 0xd8a878, ground: 0x8a6a48},
  'THE DEAD MALL': {sky: ['#2a4a70', '#8aa0a8', '#d8d0b8'], sun: 0xfff0d8, fog: 0xc0c0b0, ground: 0x8a8070},
  'RATCHETS WALL': {sky: ['#4a3048', '#c86a3a', '#f0b060'], sun: 0xffb070, fog: 0xc88a58, ground: 0x7a5034},
  'THE BONEYARD': {sky: ['#3a6a8a', '#a8b890', '#e8e0b0'], sun: 0xfff4d0, fog: 0xc8c8a0, ground: 0x9a8a60},
});
const BONUS_SKY = {sky: ['#6a2a48', '#f08a3a', '#ffd070'], sun: 0xffc080, fog: 0xf0a060, ground: 0x9a6a40};
// Which car model each of the rules' five car models is.
const CAR_MODELS = ['cars', 'scarab', 'buggy', 'cars', 'scarab'];
const WALKER_MODELS = ['jax', 'wren', 'nell', 'rook'];
const FOLK_MODELS = {guard: 'rook', worker: 'wren', squatter: 'jax'};
// Round 5: the people on the street are about a fifth of a monster's height, and the people in the windows are as big
// as a window lets them be; every person and every thing in a window has a light outline, so a player picks it out
// against the walls at the play camera.
const SIZES = Object.freeze({walker: METRE * 1.7, inWindow: METRE * 1.3, thing: 1.3});
const OUTLINE = Object.freeze({colour: 0xfff2d2, body: .07, thing: .32});
// A light outline: each mesh drawn again a little larger, back faces only, in one light colour (a skinned body's
// outline bends with its skeleton). One material for each thickness, so they share a shader.
const outlineMaterials = new Map();
function outlineMaterial(thickness) {
  if (!outlineMaterials.has(thickness)) {
    const material = new THREE.MeshBasicMaterial({color: OUTLINE.colour, side: THREE.BackSide, toneMapped: false});
    material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>',
        `vec3 transformed = vec3(position) + normalize(normal) * ${thickness.toFixed(3)};`);
    };
    material.customProgramCacheKey = () => 'outline-' + thickness;
    outlineMaterials.set(thickness, material);
  }
  return outlineMaterials.get(thickness);
}
function outlined(object, thickness) {
  const meshes = [];
  object.traverse(item => { if (item.isMesh && !item.userData.outline) meshes.push(item); });
  for (const item of meshes) {
    const material = outlineMaterial(thickness);
    const hull = item.isSkinnedMesh ? new THREE.SkinnedMesh(item.geometry, material) : new THREE.Mesh(item.geometry, material);
    if (item.isSkinnedMesh) hull.bind(item.skeleton, item.bindMatrix);
    hull.position.copy(item.position); hull.quaternion.copy(item.quaternion); hull.scale.copy(item.scale);
    hull.userData.outline = true;
    hull.castShadow = false;
    item.parent.add(hull);
  }
  return object;
}

export function createScene(win, doc) {
  const assets = createAssets();
  const renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'});
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // ARCADE-JUNK-GIANT-CLIMB (frame time): the shadows are drawn every other frame. The buildings stand still and a
  // mover's shadow a sixtieth of a second behind it does not show; the shadow pass was a third of a frame.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  // The street hides whatever sinks below it: a falling building goes down into its own dust.
  renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), .4)];
  renderer.domElement.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block';
  doc.body.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 16 / 9, 10, 6000);
  const hemi = new THREE.HemisphereLight(0xdde8ff, 0x8a6a48, 1.25);
  const sun = new THREE.DirectionalLight(0xffe0b0, 2.6);
  sun.position.set(-160, 420, 380);
  sun.target.position.set(FIELD.width / 2, 0, -10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {left: -260, right: 260, top: 260, bottom: -200, near: 100, far: 1400});
  sun.shadow.bias = -.0006;
  sun.shadow.normalBias = .6;
  scene.add(hemi, sun, sun.target);
  scene.fog = new THREE.Fog(0xd8a878, 700, 2600);

  // The sky: a gradient far behind, with a low sun.
  const skyMaterial = new THREE.MeshBasicMaterial({fog: false, depthWrite: false});
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(9000, 3000), skyMaterial);
  sky.position.set(FIELD.width / 2, 1200, -2400);
  sky.renderOrder = -10;
  scene.add(sky);

  // Far mesas: the Scablands' flat-topped hills in the haze.
  const mesas = new THREE.Group();
  {
    const rand = makeRng(41).float;
    for (let layer = 0; layer < 2; layer++) {
      // Round 5: rock grain and layers on the mesas, one tile to every 160 points.
      const rock = rockTexture().clone();
      rock.repeat.set(1 / 160, 1 / 160);
      rock.needsUpdate = true;
      const material = new THREE.MeshStandardMaterial({color: layer ? 0xb07a56 : 0x8c6852, map: rock, roughness: 1});
      for (let x = -1800; x < 2200;) {
        const w = 160 + rand() * 420, h = 40 + rand() * (layer ? 120 : 220);
        const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(w * .18, h * .9), new THREE.Vector2(w * .22, h),
          new THREE.Vector2(w * .78, h), new THREE.Vector2(w * .84, h * .86), new THREE.Vector2(w, 0)]);
        const mesa = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {depth: 80, bevelEnabled: false}), material);
        mesa.position.set(x, -2, (layer ? -1100 : -1700) - rand() * 200);
        mesas.add(mesa);
        x += w * (.7 + rand() * .9);
      }
    }
  }
  scene.add(mesas);

  // The street: dirt, a pavement under the buildings, a cracked road with a worn line.
  // Round 5: dust, pebbles and tyre tracks on the dirt, one tile to every 120 points.
  const dirt = dirtTexture().clone();
  dirt.repeat.set(6000 / 120, 4000 / 120);
  dirt.needsUpdate = true;
  const groundMaterial = new THREE.MeshStandardMaterial({color: 0x8a6a48, map: dirt, roughness: 1});
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 4000), groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(FIELD.width / 2, 0, -1800);
  ground.receiveShadow = true;
  scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(4000, 50), new THREE.MeshStandardMaterial({color: 0x3a3430, roughness: .95}));
  road.rotation.x = -Math.PI / 2;
  road.position.set(FIELD.width / 2, .05, 48);
  road.receiveShadow = true;
  const kerb = new THREE.Mesh(new THREE.BoxGeometry(4000, 1.2, 22), new THREE.MeshStandardMaterial({color: 0x9a8a72, roughness: .95}));
  kerb.position.set(FIELD.width / 2, .3, 11);
  kerb.receiveShadow = true;
  const line = new THREE.InstancedMesh(new THREE.PlaneGeometry(14, 1.2), new THREE.MeshStandardMaterial({color: 0xd8c890, roughness: .9}), 60);
  for (let i = 0; i < 60; i++) line.setMatrixAt(i, new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(-600 + i * 26, .1, 50));
  line.receiveShadow = true;
  scene.add(road, kerb, line);
  // ARCADE-GAMES-LOOK: the scenery (look.js) draws a painted sky, the street and each place's light. It hides the flat
  // sky, road, kerb and road line above and draws its own in their place.
  const scenery = createLook({scene, doc, field: FIELD, square: SQUARE, monsterHigh: MONSTER.height, sun, hemi, renderer,
    hills: [mesas.children[0].material, mesas.children.at(-1).material], dirt: groundMaterial, hide: [sky, road, kerb, line]});

  // The flying bits are made once the Town materials have come (prepare), so wall chunks wear them.
  let effects = null;
  const world = {
    towers: [], towersOf: null, heaps: [], backdrop: null, backdrops: new Map(), place: null,
    cars: new Map(), wrecks: [], trucks: new Map(), walkers: new Map(), folk: new Map(), helis: new Map(), shots: null,
    giant: null, henny: null, hen: null, held: [null, null], last: [{x: 0, t: 0, moving: 0}, {x: 0, t: 0, moving: 0}],
  };

  // Shots: tracers for bullets, glowing balls for shells.
  const shotMaterial = new THREE.MeshBasicMaterial({color: 0xffe0a0, toneMapped: false});
  world.shots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), shotMaterial, 64);
  world.shots.frustumCulled = false;
  world.shots.count = 0;
  world.shots.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(64 * 3).fill(1), 3);
  scene.add(world.shots);

  let width = 0, height = 0, ratio = Math.min(win.devicePixelRatio || 1, 2), most = ratio, top = VIEW.least + VIEW.room;
  function fit() {
    width = win.innerWidth || 1280;
    height = win.innerHeight || 800;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Far enough back that the field fits, at the monsters' depth; a little above it, looking a little down.
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const fieldW = VIEW.right - VIEW.left, fieldH = top - VIEW.bottom;
    const distance = Math.max(fieldH / 2 / tan, fieldW / 2 / tan / camera.aspect);
    const centre = new THREE.Vector3((VIEW.left + VIEW.right) / 2, (top + VIEW.bottom) / 2, MONSTER_Z);
    camera.position.set(centre.x, centre.y + distance * .07, centre.z + distance);
    camera.lookAt(centre.x, centre.y + distance * .01, centre.z);
    camera.near = distance * .3;
    camera.far = distance * 12;
    camera.updateProjectionMatrix();
    // A look sheet's close view outlasts a change of resolution (the software drawing it is made with is slow enough
    // to lower the resolution between pictures).
    if (close) aim(close);
  }
  let close = null;
  function aim({x, y, distance = 120, turn = .35, rise = .12}) {
    camera.position.set(x + Math.sin(turn) * distance, y + distance * rise, MONSTER_Z + Math.cos(turn) * distance);
    camera.lookAt(x, y, MONSTER_Z);
    camera.near = 5;
    camera.updateProjectionMatrix();
  }
  fit();
  win.addEventListener('resize', fit);

  // Holding the frame time: if frames come slower than the screen wants for a second and a half, the picture is drawn
  // at a lower resolution (down to two thirds of a point a pixel); when they come quickly again it climbs back. If they
  // are still slow at the lowest resolution, the shadows (the costliest pass) are drawn at half the detail for the rest
  // of the go. Neither change builds a shader again, so neither holds a frame.
  // ARCADE-JUNK-GIANT-CLIMB: slow means under about 57 frames a second (it was under 52), so with other work running on
  // the laptop the game steps down before it falls below the arcade's floor of 55, not after.
  const SLOW = 17.4;
  const pace = {sum: 0, count: 0, since: 0, last: null, lightShadows: false, frame: 0, dropped: -1e9};
  function holdFrameTime(now) {
    if (pace.last != null) {
      const ms = now - pace.last;
      // A pause of a second or more (a hidden tab, a stall while a file arrives) says nothing about drawing.
      if (ms < 1000) { pace.sum += ms; pace.count++; }
    }
    pace.last = now;
    if (now - pace.since < 1500 || pace.count < 5) return;
    const mean = pace.sum / pace.count;
    pace.sum = pace.count = 0;
    pace.since = now;
    if (mean > SLOW && ratio > .67) { ratio = Math.max(.67, ratio * .85); pace.dropped = now; fit(); }
    else if (mean > SLOW && !pace.lightShadows) {
      pace.lightShadows = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      renderer.shadowMap.needsUpdate = true;
    }
    // Back up once frames come at the screen's own rate again (a 60 Hz screen never gives better than 16.7 ms), but not
    // within eight seconds of a step down, so a busy moment does not set it see-sawing.
    else if (mean < SLOW - .6 && ratio < most && now - pace.dropped > 8000) { ratio = Math.min(most, ratio * 1.1); fit(); }
  }

  function setPlace(place, bonus, playing) {
    const key = bonus ? 'BONUS' : place;
    if (world.place === key) {
      // A landmark that was still loading when the place opened: build the backdrop again once it is here, between
      // plays (the banner, the count), so the rebuild never holds a frame of play.
      if (!playing && world.backdrops.get(place)?.userData.ready === false) showBackdrop(place);
      return;
    }
    world.place = key;
    const look = bonus ? BONUS_SKY : SKIES[place] ?? SKIES['TIN TOWN'];
    skyMaterial.map = skyTexture(...look.sky);
    skyMaterial.needsUpdate = true;
    sun.color.set(look.sun);
    scene.fog.color.set(look.fog);
    groundMaterial.color.set(look.ground);
    for (const [name, group] of world.backdrops) group.visible = name === place;
    showBackdrop(place);
    scenery.setPlace(place, bonus);
  }

  // Each place's scenery behind the buildings, from The Duel's own models: a row of Tin Town's homes, a skyline of its
  // stacks further back, and the place's own landmark beyond (the town hall and forge, the mall, Ratchet's wall, the
  // boneyard's wrecks). A landmark's file may still be loading on day 1: the backdrop is built again once it arrives.
  const LANDMARKS = {
    'TIN TOWN': {file: 'services', put: put => {
      put(assets.part('services', 'town-hall'), 70, -250, METRE * 1.1, .3);
      put(assets.part('services', 'forge'), 250, -230, METRE * 1.1, -.4);
    }},
    'THE DEAD MALL': {file: 'mall', put: put => put(assets.part('mall'), 170, -280, METRE * 1.5, Math.PI)},
    'RATCHETS WALL': {file: 'wall', put: put => put(assets.pieces('wall', name => !/^guard-/.test(name)), 160, -620, METRE * .62, Math.PI)},
    'THE BONEYARD': {file: 'boneyard', put: put => put(assets.pieces('boneyard', name => /Wreck/.test(name)), 160, -330, METRE * .7, .5)},
  };

  function showBackdrop(place) {
    const landmark = LANDMARKS[place], ready = !landmark || assets.has(landmark.file);
    const built = world.backdrops.get(place);
    if (built && (built.userData.ready || !ready)) { built.visible = true; return; }
    if (built) { scene.remove(built); world.backdrops.delete(place); }
    const group = new THREE.Group();
    const town = name => assets.part('homes', name);
    const put = (object, x, z, scale = METRE, turn = 0, y = 0) => {
      if (!object) return null;
      object.scale.setScalar(scale);
      object.position.set(x, y, z);
      object.rotation.y = turn;
      group.add(object);
      return object;
    };
    // Tin Town's own buildings in a row behind.
    const names = ['block-a', 'terrace-a', 'stack-b', 'block-b', 'shack-a', 'stack-a', 'shack-c', 'terrace-a', 'block-a', 'shack-b'];
    names.forEach((name, i) => put(town(name), -150 + i * 64, -110 - (i % 3) * 26, METRE, (i % 2) * Math.PI));
    // Further back, the town grown tall: blocks of two or three stacks piled side by side, so they read as buildings in
    // the haze rather than single pillars.
    const rand = makeRng(place.length * 131).float;
    for (let i = 0; i < 6; i++) {
      const centre = -300 + i * 190 + rand() * 50, z = -470 - (i % 2) * 90 - rand() * 40, across = 2 + Math.floor(rand() * 2);
      const storeys = 3 + Math.floor(rand() * 4);
      for (let c = 0; c < across; c++) {
        let height = 0;
        for (let k = 0; k < storeys - (c % 2); k++) {
          const piece = put(town(rand() < .5 ? 'stack-a' : 'stack-b'), centre + (c - (across - 1) / 2) * 30, z, METRE, Math.floor(rand() * 2) * Math.PI, height);
          height += (piece?.userData.size?.y ?? 6) * METRE * .96;
        }
      }
    }
    if (landmark && ready) landmark.put(put);
    // Baked: the whole backdrop is a few meshes, one for each material.
    const baked = assets.bake(group);
    baked.traverse(item => { if (item.isMesh) { item.castShadow = false; item.receiveShadow = true; } });
    baked.userData.ready = ready;
    scene.add(baked);
    world.backdrops.set(place, baked);
  }

  function buildTowers(go) {
    for (const built of world.towers) { scene.remove(built.group); built.dispose(); }
    for (const heap of world.heaps) scene.remove(heap);
    world.heaps = [];
    world.towers = go.towers.map(tower => {
      const built = createTower(tower, {place: go.plan.place, seed: go.seed + go.day * 977}, assets);
      scene.add(built.group);
      return built;
    });
    world.towersOf = go.towers;
  }

  // A body from the crew with its own skeleton and clips, playing one clip.
  function body(name, clip, speed = 1, outline = false) {
    const made = assets.body(name);
    if (!made) return null;
    made.object.scale.setScalar(METRE);
    if (outline) outlined(made.object, OUTLINE.body);
    const mixer = new THREE.AnimationMixer(made.object);
    const play = name => {
      const found = made.clips.find(item => item.name === name) ?? made.clips[0];
      if (!found) return;
      mixer.stopAllAction();
      mixer.clipAction(found).setEffectiveTimeScale(speed).play();
    };
    play(clip);
    return {object: made.object, mixer, play};
  }

  // Food and harm in the windows, made in code.
  const foodMaterials = {
    crust: new THREE.MeshStandardMaterial({color: 0xc8883a, roughness: .8}), filling: new THREE.MeshStandardMaterial({color: 0x8a1a2a, roughness: .6}),
    ham: new THREE.MeshStandardMaterial({color: 0xc85a4a, roughness: .7}), bone: new THREE.MeshStandardMaterial({color: 0xf0e6d0, roughness: .6}),
    can: new THREE.MeshStandardMaterial({color: 0xb8bcc0, metalness: .8, roughness: .3}), label: new THREE.MeshStandardMaterial({color: 0x2a6a3a, roughness: .7}),
    stick: new THREE.MeshStandardMaterial({color: 0xc8281a, roughness: .7}), fuse: new THREE.MeshStandardMaterial({color: 0x3a2a1a}),
    cactus: new THREE.MeshStandardMaterial({color: 0x3a7a3a, roughness: .8}), pot: new THREE.MeshStandardMaterial({color: 0xb0603a, roughness: .9}),
    wire: new THREE.MeshStandardMaterial({color: 0x1a1a1a, roughness: .5}), hot: new THREE.MeshBasicMaterial({color: 0xbfe8ff, toneMapped: false}),
  };
  function thing(type) {
    const group = new THREE.Group(), add = (geometry, material, x = 0, y = 0, z = 0) => {
      const item = new THREE.Mesh(geometry, material);
      item.position.set(x, y, z);
      item.castShadow = true;
      group.add(item);
      return item;
    };
    if (type === 'pie') { add(new THREE.CylinderGeometry(2.6, 2.2, 1.4, 16), foodMaterials.crust, 0, .7); add(new THREE.CylinderGeometry(2.3, 2.3, .3, 16), foodMaterials.filling, 0, 1.45); }
    else if (type === 'ham') { const ham = add(new THREE.SphereGeometry(1.8, 12, 10), foodMaterials.ham, 0, 1.8); ham.scale.set(1.2, 1, 1); add(new THREE.CylinderGeometry(.4, .4, 3, 8), foodMaterials.bone, 2, 2.6).rotation.z = 1.1; }
    else if (type === 'beans') { add(new THREE.CylinderGeometry(1.3, 1.3, 3, 14), foodMaterials.can, 0, 1.5); add(new THREE.CylinderGeometry(1.34, 1.34, 1.6, 14), foodMaterials.label, 0, 1.5); }
    else if (type === 'dynamite') { for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(.55, .55, 4, 10), foodMaterials.stick, -1.1 + i * 1.1, 2); add(new THREE.CylinderGeometry(.1, .1, 1.6, 4), foodMaterials.fuse, 0, 4.6).rotation.z = .4; group.userData.fuse = new THREE.Vector3(-.3, 5.3, 0); }
    else if (type === 'cactus') { add(new THREE.CylinderGeometry(1.6, 1.2, 2, 12), foodMaterials.pot, 0, 1); add(new THREE.CapsuleGeometry(.9, 3.4, 4, 8), foodMaterials.cactus, 0, 4); add(new THREE.CapsuleGeometry(.5, 1.4, 4, 8), foodMaterials.cactus, 1.2, 4.2).rotation.z = -.8; }
    else if (type === 'wire') { const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-3, 6, 0), new THREE.Vector3(-1, 3, .5), new THREE.Vector3(1, 4.5, .2), new THREE.Vector3(2.4, 1.2, .6)]); add(new THREE.TubeGeometry(curve, 16, .35, 6), foodMaterials.wire); group.userData.spark = new THREE.Vector3(2.4, 1.2, .8); }
    return group;
  }

  // People and things in the windows stand behind glass inside a building: their shadows never show, so they cast none.
  const noShadow = object => { object.traverse(item => { item.castShadow = false; }); return object; };
  function folkObject(folk) {
    if (folk.kind === 'person') {
      const made = body(FOLK_MODELS[folk.type] ?? 'jax', folk.type === 'guard' ? 'aim' : folk.type === 'worker' ? 'idle' : 'haul', folk.type === 'guard' ? 1 : .8, true);
      if (!made) return null;
      made.object.scale.setScalar(SIZES.inWindow);
      noShadow(made.object);
      return made;
    }
    const object = noShadow(outlined(thing(folk.type), OUTLINE.thing));
    object.scale.setScalar(SIZES.thing);
    return {object, mixer: null};
  }

  function heliObject() {
    if (!assets.has('heli')) return null;
    const group = new THREE.Group(), frame = new THREE.Group();
    for (const node of ['body', 'skids', 'interior', 'instrument_panel']) { const part = assets.part('heli', node, true); if (part) frame.add(part); }
    const rotor = (node, axis) => {
      const part = assets.part('heli', node, true);
      if (!part) return null;
      const centre = part.userData.centre, hub = new THREE.Group();
      hub.position.copy(centre);
      part.position.sub(centre);
      hub.add(part);
      hub.userData.axis = axis;
      frame.add(hub);
      return hub;
    };
    const main = rotor('main_rotor', 'y'), tail = rotor('tail_rotor', 'x');
    const box = new THREE.Box3().setFromObject(frame), centre = box.getCenter(new THREE.Vector3());
    frame.position.set(-centre.x, -centre.y, -centre.z);
    group.add(frame);
    // Round 5: drawn about as long as its hit box and a little more, so it reads as an attacker at a glance.
    group.scale.setScalar(METRE * 1.4);
    return {object: group, main, tail};
  }

  function monsterObjects() {
    if (world.giant) return;
    world.giant = createGiant(assets);
    world.henny = createHenny();
    scene.add(world.giant.object, world.henny.object);
    const hen = body('hen', 'Walk', 1.6);
    if (hen) { hen.object.scale.setScalar(METRE * 3.2); hen.object.visible = false; scene.add(hen.object); world.hen = hen; }
  }

  // The day's place, its buildings and the camera that frames them.
  function showDay(go) {
    monsterObjects();
    setPlace(go.plan.place, go.plan.bonus, go.phase === 'play');
    if (world.towersOf !== go.towers) {
      buildTowers(go);
      // The camera frames the day: the tallest building with room above it for a monster on its roof.
      top = Math.max(VIEW.least, ...go.towers.map(tower => tower.rows * SQUARE)) + VIEW.room;
      fit();
    }
  }

  // Every kind of thing a go draws, put up once and compiled before the go opens, so no shader is built in play (a
  // first truck or helicopter would otherwise hold its frame while the graphics card compiles it).
  // Before the go opens, every shader the go will use is compiled (where the graphics card can, on its own threads,
  // while the page goes on), so the first picture compiles nothing but its shadows' and `ready` comes as soon as it
  // can. The opening day itself is in the scene while it compiles, with one of each thing that comes later beside it.
  async function warmUp(opening) {
    // The street's clipping plane reaches the shaders only through a render, not through compile: one empty render
    // first, so the shaders compiled here are the ones play uses, and none is compiled twice.
    renderer.render(new THREE.Scene(), camera);
    if (opening) showDay(opening);
    // The look's lamp posts and wires for the opening day stand in the scene while it compiles.
    if (opening) scenery.frame(opening, [], 0, camera);
    const warm = new THREE.Group();
    for (const name of [...new Set(CAR_MODELS), 'truck']) { const object = assets.part(name); if (object) warm.add(object); }
    const heli = heliObject();
    if (heli) warm.add(heli.object);
    for (const name of WALKER_MODELS) for (const outline of [false, true]) { const made = body(name, 'idle', 1, outline); if (made) warm.add(made.object); }
    for (const type of ['pie', 'ham', 'beans', 'dynamite', 'cactus', 'wire']) warm.add(thing(type), outlined(thing(type), OUTLINE.thing));
    // The fist's after-images in the blow down from a roof (ARCADE-JUNK-GIANT-ROOF-BLOW) are hidden until a blow, and a
    // hidden thing is not compiled: one of each stands in the warm-up, or the first blows would draw none.
    monsterObjects();
    for (const ghost of world.giant.ghosts) warm.add(new THREE.Mesh(ghost.geometry, ghost.material));
    scene.add(warm);
    try { await (renderer.compileAsync ? renderer.compileAsync(scene, camera) : renderer.compile(scene, camera)); }
    catch { /* a picture still comes without it; only the first sight of a thing is slower */ }
    scene.remove(warm);
  }

  // Keep a set of drawn things in step with a list of the rules' things, by id.
  function sync(map, list, make, place, remove) {
    const seen = new Set();
    for (const item of list) {
      seen.add(item.id);
      let drawn = map.get(item.id);
      if (!drawn) {
        drawn = make(item);
        if (!drawn) continue;
        map.set(item.id, drawn);
        scene.add(drawn.object);
      }
      place(drawn, item);
    }
    for (const [id, drawn] of map) if (!seen.has(id)) { scene.remove(drawn.object); map.delete(id); remove?.(drawn); }
  }

  const onStreet = drawn => drawn.object.position.x > -8 && drawn.object.position.x < FIELD.width + 8;
  const yawFor = facing => facing > 0 ? Math.PI / 2 : -Math.PI / 2;
  const groundY = y => FIELD.ground - y;

  function handle(go, events) {
    for (const event of events) {
      switch (event.type) {
        case 'smash': case 'hole': {
          const tower = go.towers[event.tower], spot = windowCentre(tower, event.row, event.col);
          const x = spot.x, y = groundY(spot.y), punch = go.monsters.find(m => m.state === 'walk' && m.punch > 0);
          const dir = punch && !punch.roof ? punch.facing : 0;
          if (event.type === 'smash') {
            effects.shatter(x, y, 1, 18, dir);
            effects.puff(x, y, 2, {count: 1, size: 5, life: .8, tint: 0xd8d0c0, alpha: .4});
          } else {
            effects.debris(x, y, 1, 12, {spread: 4, up: 30, out: 26, size: [.8, 2.6]});
            effects.shatter(x, y, 1, 6, dir);
            effects.puff(x, y, 2, {count: 4, size: 8, life: 1.8, tint: 0xb8a890, alpha: .6, rise: 4});
          }
          break;
        }
        case 'towerShake': {
          const tower = go.towers[event.tower];
          for (let i = 0; i < 6; i++) effects.puff(tower.left + Math.random() * tower.cols * SQUARE, Math.random() * tower.rows * SQUARE, 1,
            {count: 1, size: 6, life: 1.6, tint: 0xc0b098, alpha: .5, rise: -6});
          break;
        }
        case 'towerDown': {
          const tower = go.towers[event.tower], w = tower.cols * SQUARE, h = tower.rows * SQUARE;
          for (let i = 0; i < 10; i++) effects.puff(tower.left + Math.random() * w, 4 + Math.random() * 20, 4,
            {count: 3, size: 26, grow: 2.6, life: 3.4, tint: 0xc0ae90, alpha: .85, rise: 10, spread: 8});
          effects.debris(tower.left + w / 2, h * .3, 2, 40, {spread: w / 2, up: 60, out: 40, size: [1.5, 5], life: [1.6, 3]});
          break;
        }
        case 'hurt': {
          const monster = go.monsters[event.player];
          effects.spark(monster.x, monster.h + monster.jump + MONSTER.height * .6, MONSTER_Z + 8, {count: 8, size: 3, speed: 50});
          break;
        }
        case 'harm': {
          // At the window punched: from a hold, the roof or the street alike.
          const spot = windowCentre(go.towers[event.tower], event.row, event.col), x = spot.x, y = groundY(spot.y);
          if (event.what === 'dynamite') effects.blast(x, y, 6, 12);
          else if (event.what === 'wire') effects.spark(x, y, 6, {count: 22, size: 3, speed: 70, tint: 0xbfe8ff});
          else effects.debris(x, y, 6, 8, {size: [.5, 1.2], tint: 0x5a9a4a, up: 30, out: 20});
          break;
        }
        case 'knock': case 'heliHit': case 'truckHit': break;
        case 'carSmashed': case 'truckSmashed': break;
        case 'shrink': {
          const monster = go.monsters[event.player], y = monster.h + MONSTER.height / 2;
          if (event.player === 0) effects.debris(monster.x, y, MONSTER_Z, 26, {spread: 10, up: 60, out: 40, size: [1.5, 4]});
          else effects.feathers(monster.x, y, MONSTER_Z + 4, 40);
          break;
        }
        default: break;
      }
    }
  }

  // The things that leave as the rules remove them (smashed cars, a wrecked truck, a helicopter knocked down) are
  // remembered here for a moment, so their wreck stays on the street.
  function wreck(drawn, kind) {
    const object = drawn.object;
    object.userData.wreckedAt = clockNow;
    object.scale.y *= .45;
    object.rotation.z = (Math.random() - .5) * .3;
    object.position.y -= 1;
    world.wrecks.push(object);
    scene.add(object);
    const x = object.position.x, z = object.position.z;
    effects.debris(x, 6, z, kind === 'truck' ? 22 : 12, {spread: 8, up: 50, out: 30, size: [.8, 2.4]});
    effects.blast(x, 8, z + 4, kind === 'truck' ? 16 : 9);
  }

  let clockNow = 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const seenShots = new Set();

  function frame(go, events, clock, now) {
    // A new go: its clock starts again, and the last go's wrecks and shots are cleared away.
    if (clock < clockNow - .001) {
      for (const object of world.wrecks) scene.remove(object);
      world.wrecks = [];
      seenShots.clear();
    }
    const dt = Math.max(0, Math.min(.1, clock - clockNow));
    clockNow = clock;
    // While the go stands still (paused by the cabinet) the picture does too, at the same resolution.
    if (dt > 0) holdFrameTime(now); else pace.last = null;
    showDay(go);
    // A heap where each building came down, rising as the building sinks.
    world.towers.forEach((built, i) => {
      built.update(clock);
      const tower = go.towers[i];
      if (built.fallFrom != null && !built.heap) {
        built.heap = createHeap(tower, {seed: go.seed + go.day}, assets, built.cladding());
        world.heaps.push(built.heap);
        scene.add(built.heap);
      }
      if (built.heap) {
        const t = Math.min(1, (clock - built.fallFrom) / SINK_SECONDS);
        built.heap.scale.y = Math.max(.02, t);
        if (t < 1 && dt > 0 && Math.random() < .5) effects.puff(tower.left + Math.random() * tower.cols * SQUARE, 6, 6,
          {count: 1, size: 20, grow: 2, life: 2.6, tint: 0xc0ae90, alpha: .7, rise: 16, spread: 4});
      }
    });
    handle(go, events);

    // The monsters.
    for (const monster of go.monsters) {
      const drawn = monster.index === 0 ? world.giant : world.henny, last = world.last[monster.index];
      const speed = dt > 0 ? Math.abs(monster.x - last.x) / dt : 0;
      if (dt > 0) last.moving += (Math.min(1, speed / MONSTER.speed) - last.moving) * Math.min(1, dt * 12);
      last.x = monster.x;
      const object = drawn.object;
      const shown = monster.state === 'walk' || monster.state === 'shrink';
      object.visible = shown;
      if (world.held[monster.index]) world.held[monster.index].visible = false;
      if (!shown) continue;
      // ARCADE-JUNK-GIANT-CLIMB: on a wall he hangs beside the building's edge; on a roof he stands on top of it, a little
      // back from its front, and is posed as on the street.
      const wall = monster.on !== null && monster.h > 0 && !monster.roof, roof = monster.on !== null && monster.roof;
      const tower = monster.on !== null ? go.towers[monster.on] : null;
      const fluttering = monster.index === 1 && tower && tower.state !== 'standing' && tower.state !== 'shaking';
      // The Giant's hands and feet take holds on the building (its face is at z 0): he is told where its corner is.
      const corner = wall && tower ? {x: (monster.edge < 0 ? tower.left : towerRight(tower)) - monster.x, z: -WALL_GAP} : null;
      drawn.pose({...monster, moving: wall ? 0 : last.moving}, clock, wall, monster.index === 0 ? corner : fluttering);
      object.position.set(monster.x, monster.h + monster.jump, roof ? ROOF_Z : wall ? WALL_GAP : MONSTER_Z);
      // Big Henny: side-on along the street, turned a little towards the camera; on a wall, turned a little in to it.
      // The Giant: turned well towards the camera on the street and the roof (round 5), so his eyes and his figure read;
      // on a wall facing it, his back turned three quarters to the camera (ARCADE-JUNK-GIANT-FACE-WALL).
      // The Giant's turn between the street and a wall is most of a half turn, so he turns through it (a tenth of a second
      // or so) instead of in one frame. After a gap (a new go, a picture for a look sheet) he is set at once.
      let yaw = monster.index === 0 ? giantYaw(monster.facing, wall) : yawFor(monster.facing) - monster.facing * (wall ? -.25 : .38);
      if (monster.index === 0) {
        const was = object.userData.yaw;
        if (was != null && dt > 0 && dt < .05) yaw = was + Math.max(-TURN_SPEED * dt, Math.min(TURN_SPEED * dt, yaw - was));
        object.userData.yaw = yaw;
      }
      object.rotation.set(0, yaw, 0);
      let scale = 1;
      if (monster.state === 'shrink') {
        const t = Math.min(1, monster.seconds / HEALTH.shrink);
        scale = 1 - .9 * t;
        object.rotation.z = monster.facing * t * 1.2;
      } else object.rotation.z = 0;
      object.scale.setScalar(scale);
      // What it holds: a person kicking in a fist or a beak.
      if (monster.heldFor > 0 && monster.held) {
        let held = world.held[monster.index];
        if (!held || held.userData.what !== monster.held) {
          if (held) drawn.held.remove(held);
          const made = monster.held === 'pilot' || monster.held === 'walker' || ['squatter', 'worker', 'guard'].includes(monster.held)
            ? body(monster.held === 'guard' ? 'rook' : 'nell', 'jump', 2) : {object: thing(monster.held), mixer: null};
          held = made?.object ?? new THREE.Group();
          held.userData.what = monster.held;
          held.userData.mixer = made?.mixer ?? null;
          held.scale.setScalar(made?.mixer ? METRE * .8 : 1.1);
          held.rotation.set(Math.PI * .5, 0, 0);
          drawn.held.add(held);
          world.held[monster.index] = held;
        }
        held.visible = true;
        held.userData.mixer?.update(dt);
      }
    }
    // Big Henny, shrunk: an ordinary hen running off.
    if (world.hen) {
      const henny = go.monsters[1], show = henny.state === 'shrink' || henny.state === 'out';
      world.hen.object.visible = show;
      if (show) {
        const run = henny.state === 'out' ? HEALTH.shrink + (Math.max(0, 9.9 - henny.ask)) : henny.seconds;
        world.hen.object.position.set(henny.x + run * 26 * (henny.x < FIELD.width / 2 ? -1 : 1), 0, MONSTER_Z + 6);
        world.hen.object.rotation.y = henny.x < FIELD.width / 2 ? -Math.PI / 2 : Math.PI / 2;
        world.hen.mixer.update(dt);
      }
    }
    // The Junk Giant, shrunk: a heap of scrap rattling away.
    if (go.monsters[0].state === 'out') {
      const giant = world.giant.object, m = go.monsters[0];
      giant.visible = true;
      giant.scale.setScalar(.2);
      giant.position.set(m.x - (9.9 - m.ask) * 3, .5 + Math.abs(Math.sin(clock * 22)) * .6, MONSTER_Z + 6);
      giant.rotation.set(0, clock * 2, Math.PI / 2.2);
    }

    // Cars, the crane truck and people on the street.
    sync(world.cars, go.cars, car => {
      const object = assets.part(CAR_MODELS[car.model % CAR_MODELS.length]);
      if (!object) return null;
      object.scale.setScalar(METRE * 1.6);
      return {object};
    }, (drawn, car) => {
      drawn.object.position.set(car.x, 0, CAR_Z);
      drawn.object.rotation.y = car.vx < 0 ? -Math.PI / 2 : Math.PI / 2;
    }, drawn => { if (events.some(e => e.type === 'carSmashed') && onStreet(drawn)) wreck(drawn, 'car'); });
    sync(world.trucks, go.trucks, () => {
      const object = assets.part('truck');
      if (!object) return null;
      object.scale.setScalar(METRE * 1.2);
      return {object};
    }, (drawn, truck) => {
      const firing = truck.state === 'fire' && truck.cooldown > (go.plan.truckGap ?? 3) - .15;
      drawn.object.position.set(truck.x, firing ? .6 : 0, TRUCK_Z);
      drawn.object.rotation.set(firing ? -.03 * Math.sign(truck.vx || 1) : 0, truck.vx < 0 ? -Math.PI / 2 : Math.PI / 2, 0);
    }, drawn => { if (events.some(e => e.type === 'truckSmashed') && onStreet(drawn)) wreck(drawn, 'truck'); });
    sync(world.walkers, go.walkers, walker => {
      const made = body(WALKER_MODELS[walker.model % WALKER_MODELS.length], 'sprint', 1.1, true);
      made?.object.scale.setScalar(SIZES.walker);
      return made;
    }, (drawn, walker) => {
      drawn.object.position.set(walker.x, 0, WALKER_Z);
      drawn.object.rotation.y = yawFor(Math.sign(walker.vx));
      drawn.mixer.update(dt);
    });
    world.wrecks = world.wrecks.filter(object => {
      const age = clock - object.userData.wreckedAt;
      if (age > 5) { scene.remove(object); return false; }
      if (age > 4) object.position.y = -(age - 4) * 12;
      return true;
    });

    // People and things in the windows.
    const folk = [];
    for (const tower of go.towers) for (const item of tower.folk) if (item) folk.push({...item, tower});
    sync(world.folk, folk, folkObject, (drawn, item) => {
      const x = item.x, floor = item.row * SQUARE;
      drawn.object.position.set(x, floor + (item.kind === 'person' ? -.6 : 2), item.kind === 'person' ? -2.2 : -1.2);
      drawn.object.rotation.y = item.kind === 'person' ? Math.sin(item.id * 1.7) * .5 : 0;
      drawn.mixer?.update(dt);
      const fuse = drawn.object.userData.fuse ?? drawn.object.userData.spark;
      if (fuse && dt > 0 && Math.random() < .5) {
        v.copy(fuse).multiplyScalar(drawn.object.scale.x).add(drawn.object.position);
        effects.spark(v.x, v.y, v.z + 1, {count: 1, size: 2, speed: 14, life: .3, tint: item.type === 'wire' ? 0xbfe8ff : 0xffb040});
      }
    });

    // Helicopters: the Kestrel, rotors turning, nose down as it flies, spinning and smoking when hit.
    sync(world.helis, go.helis, heliObject, (drawn, heli) => {
      const object = drawn.object;
      object.position.set(heli.x, groundY(heli.y), HELI_Z);
      const flying = heli.state === 'in' || heli.state === 'out';
      if (heli.state === 'spin') {
        object.rotation.set(.3, yawFor(heli.dir) + heli.seconds * 9, .4);
        if (dt > 0) effects.puff(heli.x, groundY(heli.y), HELI_Z, {count: 1, size: 7, life: 1.4, tint: 0x302828, alpha: .7, rise: 10});
      } else object.rotation.set(0, yawFor(heli.dir) - heli.dir * .5, 0), object.rotateX(flying ? .18 : Math.sin(clock * 2) * .04);
      if (drawn.main) drawn.main.rotation.y = clock * 38;
      if (drawn.tail) drawn.tail.rotation.x = clock * 52;
      drawn.lastY = heli.y;
    }, drawn => {
      if (drawn.object.position.y < 30) effects.blast(drawn.object.position.x, Math.max(4, drawn.object.position.y), HELI_Z, 16);
    });

    // Shots, and a flash where each one leaves its gun.
    world.shots.count = 0;
    const current = new Set();
    for (const shot of go.shots) {
      current.add(shot.id);
      const y = groundY(shot.y);
      if (!seenShots.has(shot.id)) { seenShots.add(shot.id); effects.flash(shot.x, y, SHOT_Z + 2, shot.kind === 'shell' ? 9 : 5); }
      const length = Math.hypot(shot.vx, shot.vy) || 1;
      const big = shot.kind === 'shell' ? 1.8 : .7;
      v.set(shot.vx / length, -shot.vy / length, 0);
      q.setFromUnitVectors(up, v);
      world.shots.setMatrixAt(world.shots.count, m4.compose(s.set(shot.x, y, SHOT_Z), q, new THREE.Vector3(big, shot.kind === 'shell' ? big : big * 4.5, big)));
      world.shots.setColorAt(world.shots.count, new THREE.Color(shot.kind === 'shell' ? 0xff9a3a : 0xfff0a0));
      world.shots.count++;
      if (shot.kind === 'shell' && dt > 0 && Math.random() < .6) effects.puff(shot.x, y, SHOT_Z - 1, {count: 1, size: 3, life: .8, tint: 0x605850, alpha: .5, rise: 2});
    }
    for (const id of seenShots) if (!current.has(id)) seenShots.delete(id);
    world.shots.instanceMatrix.needsUpdate = true;
    if (world.shots.instanceColor) world.shots.instanceColor.needsUpdate = true;
    scenery.frame(go, events, clock, camera);

    effects.update(clock);
    // Every other frame, and at once after a gap (a look sheet's picture, a tab shown again). A paused go draws nothing
    // new: its shadows are not made again while it stands still.
    if (dt > 0 && (pace.frame++ % 2 === 0 || dt >= .05)) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  }

  return {
    renderer,
    camera,
    // The three.js scene, for the look and frame-cost tools.
    scene,
    assets,
    // Loads what the first day needs: the page waits for it before it tells the cabinet it is ready.
    // `opening` is the go the page will open with, if it knows it, so its first day is ready too.
    async prepare(opening = null) {
      try { await assets.first(); } finally {
        effects = createEffects(scene, assets);
        monsterObjects();
        await warmUp(opening);
      }
    },
    frame,
    // For the look sheet: frame a close view of a point (x, y up from the street) from `distance` points away, at
    // a little angle; null goes back to the game's own view.
    closeUp(target) {
      close = target;
      fit();
    },
    // What the picture costs, for the checks and the change note.
    stats: () => ({calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ratio, width, height,
      textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries}),
  };
}
