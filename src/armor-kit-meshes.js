import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {wastelandRulesActive} from './wasteland-access.js';
import {isWorldVehicle} from './wasteland-vehicles.js';
import {gunnTurretMount, gunnTurretHeading, gunnTurretPitch} from './warlords/gunn-turret.js';
import {MAGNUS_MAGNET_ASSET, magnusMagnetMount, magnusMagnetGlow} from './warlords/magnus-look.js';

const clamp = value => Math.max(0, Math.min(1, value));
const KIT_TIERS = Object.freeze({scrapper: 1, raider: 2, warlord: 3});
const BREAK_POINTS = [0.75, 0.55, 0.35, 0.15];
const kitLoader = new GLTFLoader();
const defaultLoadKitAsset = car => kitLoader.loadAsync(`/assets/models/wasteland/kits/${car}.glb`);

// Appearance follows the equipped kit. CPU opponents retain their authored
// Scrapper baseline until their own kit loadouts are introduced.
export function armorKitTier(actor, cpu = false) {
  return KIT_TIERS[actor?.combatArmorKit] || KIT_TIERS[actor?.armorKit] || (cpu ? 1 : 0);
}

export function armorCondition(actor) {
  return Number.isFinite(actor?.armor) && actor?.maxArmor > 0
    ? clamp(actor.armor / actor.maxArmor) : 1;
}

// `retire` lets the renderer free a kit's materials once its shader preparation is idle: Three's compileAsync polls every
// material it collected, and a disposed one has no program (the same rule as src/render3d.js retireObject).
export function createArmorKitMeshes(attachments, {loadKitAsset = defaultLoadKitAsset, retire = release => release()} = {}) {
  const group = new THREE.Group();
  group.name = 'Wasteland armor kits and loose plates';
  const box = new THREE.BoxGeometry(1, 1, 1);
  const pipe = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
  const blade = new THREE.CylinderGeometry(0.5, 0.5, 0.12, 10);
  const spike = new THREE.ConeGeometry(0.5, 1, 5);
  const puff = new THREE.IcosahedronGeometry(1, 1);
  const trim = new THREE.MeshStandardMaterial({color: 0x292722, metalness: 0.8, roughness: 0.68});
  const dark = new THREE.MeshStandardMaterial({color: 0x161819, metalness: 0.6, roughness: 0.78});
  const fallbackSmoke = new THREE.MeshBasicMaterial({color: 0x282824, transparent: true,
    opacity: 0.45, depthWrite: false});
  const fallbackFire = new THREE.MeshBasicMaterial({color: 0xe06a19, transparent: true,
    opacity: 0.76, depthWrite: false});
  const loosePosition = new THREE.Vector3();
  const looseBounds = new THREE.Box3();
  const looseMatrix = new THREE.Matrix4();
  const looseOffset = new THREE.Matrix4();
  let platingTexture = null;
  let textureRequested = false;
  let disposed = false;
  const assets = new Map();
  const releasedScenes = new WeakSet();
  function releaseAsset(asset) {
    const scene = asset?.scene;
    if (!scene?.isObject3D || scene.userData.sharedAsset === true || releasedScenes.has(scene)) return;
    releasedScenes.add(scene);
    const geometries = new Set(), materials = new Set(), textures = new Set();
    scene.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      const entries = Array.isArray(node.material) ? node.material : [node.material];
      for (const material of entries) if (material) materials.add(material);
    });
    for (const material of materials)
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    for (const texture of textures) texture.dispose();
  }
  function assetFor(car) {
    if (!assets.has(car)) {
      try { assets.set(car, Promise.resolve(loadKitAsset(car))); }
      catch (error) { assets.set(car, Promise.reject(error)); }
    }
    return assets.get(car);
  }

  function piece(parent, geometry, material, name) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    // The vehicle already casts the moving shadow; these small parts would
    // otherwise draw again in its shadow pass at racing speed.
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  const rigs = Array.from({length: 4}, (_, index) => {
    const plateMaterial = new THREE.MeshStandardMaterial({color: 0x69645a,
      metalness: 0.67, roughness: 0.73, side: THREE.DoubleSide});
    const roots = Object.fromEntries(['front', 'left', 'right', 'roof', 'hood']
      .map(socket => {
        const root = new THREE.Group();
        root.name = `armor-kit-${index}-${socket}`;
        group.add(root);
        return [socket, root];
      }));
    const bullBar = piece(roots.front, box, trim, `armor-kit-${index}-bull-bar`);
    const centerGuard = piece(roots.front, box, plateMaterial, `armor-kit-${index}-guard`);
    const sidePlates = [-1, 1].flatMap((side, sideIndex) => {
      const root = side > 0 ? roots.left : roots.right;
      return [-1, 1].map((fore, foreIndex) => {
        const plate = piece(root, box, plateMaterial,
          `armor-kit-${index}-plate-${sideIndex}-${foreIndex}`);
        plate.userData.breakIndex = sideIndex * 2 + foreIndex;
        return plate;
      });
    });
    const hoodPlate = piece(roots.hood, box, plateMaterial,
      `armor-kit-${index}-hood-plate`);
    const stacks = [-1, 1].map((side, stackIndex) => piece(roots.roof, pipe,
      trim, `armor-kit-${index}-stack-${stackIndex}`));
    const cage = [0, 1, 2].map(barIndex => piece(roots.roof, box, trim,
      `armor-kit-${index}-cage-${barIndex}`));
    const saws = [-1, 1].map((side, sawIndex) => piece(
      side > 0 ? roots.left : roots.right, blade, dark,
      `armor-kit-${index}-saw-${sawIndex}`));
    const crown = [-1, 0, 1].map((side, crownIndex) => piece(roots.roof,
      spike, trim, `armor-kit-${index}-crown-${crownIndex}`));
    const smoke = piece(roots.hood, puff, fallbackSmoke,
      `armor-kit-${index}-fallback-smoke`);
    const fire = piece(roots.hood, puff, fallbackFire,
      `armor-kit-${index}-fallback-fire`);
    smoke.castShadow = fire.castShadow = false;
    smoke.receiveShadow = fire.receiveShadow = false;
    const loose = sidePlates.map((source, partIndex) => {
      const mesh = new THREE.Group();
      mesh.name = `armor-kit-${index}-loose-${partIndex}`;
      group.add(mesh);
      const fallback = piece(mesh, box, plateMaterial, 'fallback-loose-plate');
      mesh.visible = false;
      return {mesh, fallback, authoredCopy: null, source,
        droppedAt: -Infinity, x: 0, y: 0, z: 0,
        groundY: 0, active: false};
    });
    return {index, roots, plateMaterial, bullBar, centerGuard, sidePlates,
      hoodPlate, stacks, cage, saws, crown, smoke, fire, loose,
      vehicle: null, lastCondition: 1, authored: null, bindVersion: 0,
      turret: null, turretMaterials: null, turretPending: false,
      magnet: null, magnetMaterials: null, magnetPending: false};
  });
  function removeMagnet(rig) {
    attachments.detach(`magnus-magnet-${rig.index}`);
    rig.magnet?.removeFromParent();
    const materials = rig.magnetMaterials || [];
    retire(() => { for (const material of materials) material.dispose(); });
    rig.magnet = null; rig.magnetMaterials = null; rig.magnetDisc = null; rig.magnetPending = false;
  }
  function removeTurret(rig) {
    attachments.detach(`gunn-turret-${rig.index}`);
    rig.turret?.removeFromParent();
    const materials = rig.turretMaterials || [];
    retire(() => { for (const material of materials) material.dispose(); });
    rig.turret = null; rig.turretMaterials = null; rig.turretPending = false;
  }
  function removeAuthored(rig) {
    removeTurret(rig);
    removeMagnet(rig);
    attachments.detach(`armor-kit-authored-${rig.index}`);
    rig.authored?.removeFromParent();
    const materials = rig.authoredMaterials || [], geometries = rig.crownGeometries || [];
    retire(() => { for (const material of materials) material.dispose(); for (const geometry of geometries) geometry.dispose(); });
    rig.authoredMaterials = null;
    rig.crownGeometries = null;
    rig.authored = null;
  }
  function requestAuthored(rig, vehicle) {
    const version = rig.bindVersion;
    const car = vehicle.userData.vehicleKey;
    if (!car) return;
    assetFor(car).then(gltf => {
      if (disposed || rig.vehicle !== vehicle || rig.bindVersion !== version ||
          !gltf?.scene?.isObject3D) return;
      const authored = gltf.scene.clone(true);
      authored.name = 'authored-kit';
      // The mount remains visible with an earned look while its plating group
      // stays hidden. Reparent only the live clone, preserving its fitted pose.
      const turretMount = authored.getObjectByName('kit-turret-mount');
      if (turretMount) {
        authored.updateMatrixWorld(true);
        authored.attach(turretMount);
      }
      const crown=cloneChromeCrown(authored);
      if(crown){authored.add(crown.spikes,crown.base);rig.crownGeometries=crown.geometries;}
      // Reuse the reviewed streak geometry in a distinct tell effect. The
      // original spark node remains reserved for the missed-sweep window.
      const sal = authored.getObjectByName('kit-sal-saws');
      const windowSparks = sal?.getObjectByName('kit-sal-sparks');
      if (windowSparks) {
        const tellSparks = windowSparks.clone(true);
        tellSparks.name = 'kit-sal-tell-sparks';
        tellSparks.visible = false;
        sal.add(tellSparks);
      }
      // Object3D.clone retains material references. Each actor needs its own
      // finish so armor damage cannot repaint a peer or the cached source.
      const materialClones = new Map();
      authored.traverse(node => {
        if (!node.isMesh || !node.material) return;
        const own = material => {
          if (!materialClones.has(material)) materialClones.set(material, material.clone());
          return materialClones.get(material);
        };
        node.material = Array.isArray(node.material) ? node.material.map(own) : own(node.material);
      });
      rig.authoredMaterials = [...materialClones.values()];
      for (const material of rig.authoredMaterials)
        if (material.color) material.userData.kitBaseColor = material.color.clone();
      const ownCrownFinish = (part, chrome) => part?.traverse(node => {
        if (!node.isMesh || !node.material) return;
        const clone = material => {
          const own = material.clone();
          own.userData.crownOriginal = {color: own.color.clone(), roughness: own.roughness,
            metalness: own.metalness, envMapIntensity: own.envMapIntensity,
            map: own.map, roughnessMap: own.roughnessMap};
          own.userData.crownChrome = chrome;
          rig.authoredMaterials.push(own);
          return own;
        };
        node.material = Array.isArray(node.material) ? node.material.map(clone) : clone(node.material);
      });
      ownCrownFinish(authored.getObjectByName('chrome-crown-spikes'), true);
      ownCrownFinish(authored.getObjectByName('chrome-crown-base'), false);
      attachments.attach({owner:`armor-kit-authored-${rig.index}`, vehicle,
        socket:'roof', object:authored, fallback:group});
      // The GLB uses vehicle-local coordinates; undo the roof socket's offset.
      authored.position.copy(authored.parent.position).multiplyScalar(-1);
      rig.authored = authored;
      for (const root of Object.values(rig.roots)) root.visible = false;
    }).catch(() => { /* Keep the explicit loading/failure fallback. */ });
  }
  function requestTurret(rig, vehicle) {
    if (rig.turret || rig.turretPending || !rig.authored) return;
    const mount = gunnTurretMount(vehicle.userData.vehicleKey);
    if (!mount || !rig.authored.getObjectByName('kit-turret-mount')) return;
    const version = rig.bindVersion;
    rig.turretPending = true;
    assetFor('gunn-turret').then(gltf => {
      if (disposed || rig.vehicle !== vehicle || rig.bindVersion !== version ||
          !gltf?.scene?.isObject3D) return;
      const turret = gltf.scene.clone(true), materials = new Map();
      turret.traverse(node => {
        if (!node.isMesh || !node.material) return;
        const own = material => {
          if (!materials.has(material)) materials.set(material, material.clone());
          return materials.get(material);
        };
        node.material = Array.isArray(node.material) ? node.material.map(own) : own(node.material);
      });
      rig.turretMaterials = [...materials.values()];
      attachments.attach({owner: `gunn-turret-${rig.index}`, vehicle,
        socket: 'roof', object: turret, fallback: group});
      turret.position.fromArray(mount).sub(turret.parent.position);
      rig.turret = turret; rig.turretPending = false;
    }).catch(() => {
      // Failed requests are cached, like fitted kit loads, until the owner ends.
    });
  }
  // Magnus the Magnet's roof crane, on the roof socket like Gunn's turret.
  function requestMagnet(rig, vehicle) {
    if (rig.magnet || rig.magnetPending || !rig.authored) return;
    const mount = magnusMagnetMount(vehicle.userData.vehicleKey);
    if (!mount) return;
    const version = rig.bindVersion;
    rig.magnetPending = true;
    assetFor(MAGNUS_MAGNET_ASSET).then(gltf => {
      if (disposed || rig.vehicle !== vehicle || rig.bindVersion !== version ||
          !gltf?.scene?.isObject3D) return;
      const magnet = gltf.scene.clone(true), materials = new Map();
      magnet.traverse(node => {
        if (!node.isMesh || !node.material) return;
        const own = material => {
          if (!materials.has(material)) materials.set(material, material.clone());
          return materials.get(material);
        };
        node.material = Array.isArray(node.material) ? node.material.map(own) : own(node.material);
      });
      // The magnet itself gets its own copies, so its glow never tints the crane.
      const disc = [];
      magnet.getObjectByName('magnus-magnet-disc')?.traverse(node => {
        if (!node.isMesh || !node.material) return;
        const own = material => { const copy = material.clone(); disc.push(copy); return copy; };
        node.material = Array.isArray(node.material) ? node.material.map(own) : own(node.material);
      });
      rig.magnetMaterials = [...materials.values(), ...disc];
      rig.magnetDisc = disc;
      attachments.attach({owner: `magnus-magnet-${rig.index}`, vehicle,
        socket: 'roof', object: magnet, fallback: group});
      magnet.position.fromArray(mount);
      rig.magnet = magnet; rig.magnetPending = false;
    }).catch(() => {
      // Failed requests are cached, like fitted kit loads, until the owner ends.
    });
  }
  function ensurePlatingTexture() {
    if (textureRequested || typeof document === 'undefined') return;
    textureRequested = true;
    platingTexture = new THREE.TextureLoader().load(
      '/assets/textures/scrap-plating.png', () => {
        if (disposed) return;
        for (const rig of rigs) {
          rig.plateMaterial.map = platingTexture;
          rig.plateMaterial.needsUpdate = true;
        }
      }, undefined, () => {
        // Geometry and metal colors remain usable if the art file is missing.
        platingTexture?.dispose();
        platingTexture = null;
      });
    platingTexture.colorSpace = THREE.SRGBColorSpace;
    platingTexture.wrapS = platingTexture.wrapT = THREE.RepeatWrapping;
    platingTexture.repeat.set(2, 2);
  }

  function bind(rig, vehicle) {
    if (rig.vehicle === vehicle) return;
    rig.bindVersion++;
    removeAuthored(rig);
    for (const socket of Object.keys(rig.roots)) {
      attachments.detach(`armor-kit-${rig.index}-${socket}`);
      rig.roots[socket].visible = false;
    }
    rig.vehicle = vehicle || null;
    rig.lastCondition = 1;
    for (const part of rig.loose) {
      part.active = false;
      part.mesh.visible = false;
      part.authoredCopy?.removeFromParent();
      part.authoredCopy = null;
    }
    if (!vehicle) return;
    for (const [socket, root] of Object.entries(rig.roots)) {
      attachments.attach({owner: `armor-kit-${rig.index}-${socket}`,
        vehicle, socket, object: root, fallback: group});
    }
    // The Ash Men's vehicles have no kit file: their own frame and cage are their armour (ASH-VEHICLES-FIXES).
    if (!isWorldVehicle(vehicle.userData.vehicleKey)) requestAuthored(rig, vehicle);
    const {width, length, height} = vehicle.userData.size;
    rig.bullBar.scale.set(width * 1.17, 0.1, 0.11);
    rig.bullBar.position.y = -0.08;
    rig.centerGuard.scale.set(width * 0.65, Math.min(0.45, height * 0.3), 0.09);
    rig.centerGuard.position.set(0, 0.05, 0.13);
    rig.sidePlates.forEach((plate, partIndex) => {
      plate.scale.set(0.09, Math.min(0.48, height * 0.31), length * 0.28);
      plate.position.set(partIndex < 2 ? 0.04 : -0.04,
        -height * 0.09, (partIndex % 2 ? 1 : -1) * length * 0.17);
      plate.rotation.z = (partIndex < 2 ? -1 : 1) * 0.04;
    });
    rig.hoodPlate.scale.set(width * 0.72, 0.07, length * 0.25);
    rig.hoodPlate.position.y = 0.05;
    rig.stacks.forEach((stack, stackIndex) => {
      stack.scale.set(0.16, Math.min(0.65, height * 0.35), 0.16);
      stack.position.set((stackIndex ? 1 : -1) * width * 0.4,
        0.22, -length * 0.27);
    });
    rig.cage.forEach((bar, barIndex) => {
      bar.scale.set(barIndex === 2 ? width * 0.7 : 0.09,
        0.09, barIndex === 2 ? 0.09 : length * 0.4);
      bar.position.set(barIndex === 2 ? 0 : (barIndex ? 1 : -1) * width * 0.34,
        0.28, 0);
    });
    rig.saws.forEach((saw, sawIndex) => {
      saw.scale.setScalar(Math.min(0.45, height * 0.25));
      saw.rotation.z = Math.PI / 2;
      saw.position.set(sawIndex ? -0.16 : 0.16, -height * 0.17, 0.15);
    });
    rig.crown.forEach((point, pointIndex) => {
      point.scale.set(0.15, 0.52, 0.15);
      point.position.set((pointIndex - 1) * width * 0.27, 0.57, -length * 0.1);
    });
    rig.smoke.position.set(0, 0.55, 0.2);
    rig.fire.position.set(0, 0.42, 0.2);
  }

  function update(duel, vehicles, useAtlas) {
    const state = duel.state;
    const enabled = state.mode === 'wasteland' && !!state.combat &&
      state.status !== 'menu' && wastelandRulesActive(state);
    if (enabled) ensurePlatingTexture();
    group.visible = enabled;
    rigs.forEach((rig, index) => {
      const actor = index ? state.opponents?.[index - 1] ||
        (index === 1 ? state.rival : null) : state;
      const vehicle = index ? index === 1 ? vehicles.rival :
        vehicles.extraOpponents?.[index - 2]?.mesh : vehicles.player;
      bind(rig, enabled ? vehicle : null);
      const tier = armorKitTier(actor, index > 0);
      const sideSaws = actor?.combatArmorKit === 'side-saws';
      const turretLook = actor?.combatArmorKit === 'turret-look';
      const crownLook = actor?.combatRoofLook === 'chrome-crown' && !sideSaws && !turretLook;
      const gunn = actor?.warlordId === 'gunn' && !!actor.gunnBarrage;
      const hasTurret = turretLook || gunn;
      // A Show Night truck carries the Bowl's own weapons and bolt-ons instead (src/bowl/bowl-weapons-view.js).
      // Nor do they wear the code-drawn plates: on an open frame those read as boxes and floating stacks.
      const visible = enabled && !!actor && !actor.crushed && !!vehicle && !state.bowlNight &&
        !isWorldVehicle(vehicle.userData.vehicleKey) &&
        Number.isFinite(actor.maxArmor) && (tier > 0 || sideSaws || turretLook || crownLook);
      if (visible && hasTurret) requestTurret(rig, vehicle);
      const magnus = actor?.warlordId === 'magnus' && !!actor.magnusPull;
      if (visible && magnus) requestMagnet(rig, vehicle);
      if (rig.magnet) {
        rig.magnet.visible = visible && magnus && !actor.combatWrecking;
        const glow = magnusMagnetGlow(actor, state.stageTimeSec || 0);
        // The face glows full; the rest of the magnet softly, so a chase camera sees it too.
        for (const material of rig.magnetDisc || []) {
          if (!material.emissive) continue;
          material.emissive.setHex(glow.color);
          material.emissiveIntensity = glow.intensity * (material.name === 'magnus-magnet-glow' ? 1 : .35);
        }
      }
      if (rig.turret) {
        rig.turret.visible = visible && hasTurret && !actor.combatWrecking;
        const head = rig.turret.getObjectByName('gunn-turret-head');
        if (head) {
          head.rotation.order = 'YXZ';
          head.rotation.y = gunn ? gunnTurretHeading(duel, actor) -
            (duel.course.at(actor.s).heading + (actor.headingError || 0)) : 0;
          head.rotation.x = gunn ? gunnTurretPitch(duel, actor) : 0;
        }
        const panel = rig.turret.getObjectByName('gunn-turret-heat-panel');
        panel?.traverse(node => {
          if (!node.isMesh) return;
          for (const material of [].concat(node.material)) {
            if (!material?.emissive) continue;
            material.emissive.setHex(gunn && actor.gunnBarrage.stage === 'window' ? 0xff1605 : 0x000000);
            material.emissiveIntensity = 1;
          }
        });
      }
      for (const root of Object.values(rig.roots)) root.visible = visible && !rig.authored;
      if (rig.authored) {
        rig.authored.visible = visible;
        for (const [name, minimum] of [['kit-scrapper',1],['kit-raider',2],['kit-warlord',3]]) {
          const part = rig.authored.getObjectByName(name);
          if (part) part.visible = visible && !turretLook && (sideSaws ? name === 'kit-raider' : tier >= minimum);
        }
        const raiderPlating = rig.authored.getObjectByName('kit-raider-painted-metal');
        if (raiderPlating) raiderPlating.visible = visible && !sideSaws && !turretLook && tier >= 2;
        for (let partIndex = 0; partIndex < 4; partIndex++) {
          const plate = rig.authored.getObjectByName(`kit-plate-${partIndex}`);
          if (plate) plate.visible = visible && !sideSaws && !turretLook && !actor.combatWrecking &&
            armorCondition(actor) > BREAK_POINTS[partIndex];
        }
        const sal = rig.authored.getObjectByName('kit-sal-saws');
        if (sal) {
          const salVisible = visible && tier >= 3 && !actor?.combatWrecking &&
            vehicle?.userData.vehicleKey === 'banshee_muscle' && actor?.warlordId === 'sal';
          sal.visible = salVisible;
          const left = sal.getObjectByName('kit-sal-saw-left');
          const right = sal.getObjectByName('kit-sal-saw-right');
          const sparks = sal.getObjectByName('kit-sal-sparks');
          const phase = actor?.salSaw?.phase || 'idle';
          const elapsed = Math.max(0, (state.stageTimeSec || 0) -
            (Number(actor?.salSaw?.sinceSec) || 0));
          const spinning = phase === 'spin-up' || phase === 'sparking';
          const angle = phase === 'sweeping' ? elapsed * 48 :
            spinning ? elapsed * 8 + elapsed * elapsed * 18 : 0;
          if (left) left.rotation.x = angle;
          if (right) right.rotation.x = -angle;
          const tellSparks = sal.getObjectByName('kit-sal-tell-sparks');
          for (const [effect, active] of [[sparks, phase === 'sparking'],
            [tellSparks, phase === 'spin-up']]) {
            if (!effect) continue;
            effect.visible = salVisible && active;
            effect.scale.setScalar(1);
            effect.children.forEach((streak, streakIndex) => {
              const age = (elapsed * 7.5 + streakIndex * 0.31) % 1;
              streak.visible = age < 0.74;
              streak.scale.setScalar(0.5 + (1 - age) * 0.7);
              streak.rotation.x = Math.sin(elapsed * 19 + streakIndex * 1.7) * 0.11;
            });
          }
        }
      }
      if (!visible) {
        rig.loose.forEach(part => { part.mesh.visible = false; });
        return;
      }
      const condition = armorCondition(actor);
      const wrecked = !!actor.combatWrecking;
      if (rig.authored) {
        const scorch = wrecked ? 0.24 : condition < 0.1 ? 0.48 :
          condition < 0.3 ? 0.68 : condition < 0.6 ? 0.86 : 1;
        for (const material of rig.authoredMaterials || []) {
          if (material.userData.crownOriginal) {
            const map = material.map, roughnessMap = material.roughnessMap;
            const old = material.userData.crownOriginal;
            material.color.copy(old.color);
            material.roughness = old.roughness; material.metalness = old.metalness;
            material.envMapIntensity = old.envMapIntensity;
            material.map = old.map; material.roughnessMap = old.roughnessMap;
            if (crownLook) {
              material.color.setHex(material.userData.crownChrome ? 0xf6f8fa : 0x15191b);
              material.roughness = material.userData.crownChrome ? .13 : .65;
              material.metalness = material.userData.crownChrome ? 1 : .95;
              if (material.userData.crownChrome) {
                material.envMapIntensity = 1.9;
                material.roughnessMap = old.roughnessMap || old.map;
                material.map = null;
              }
            }
            material.color.multiplyScalar(scorch);
            if (!!map !== !!material.map || !!roughnessMap !== !!material.roughnessMap) material.needsUpdate = true;
            continue;
          }
          const base = material.userData.kitBaseColor;
          if (base) material.color.copy(base).multiplyScalar(scorch);
        }
        for (const name of ['kit-cage', 'kit-saw-0', 'kit-saw-1',
          'kit-crown', 'kit-warlord-mount', 'kit-turret-mount', 'chrome-crown-base', 'chrome-crown-spikes']) {
          const part = rig.authored.getObjectByName(name);
          if (part) {
            const saw = name === 'kit-saw-0' || name === 'kit-saw-1';
            const crown = name === 'kit-crown';
            const base = name === 'chrome-crown-base';
            const spikes = name === 'chrome-crown-spikes';
            part.visible = !wrecked && visible && (base ? crownLook : spikes ?
              crownLook && !(actor.arenaNitroSpentSec > 0) : crown && crownLook ? false :
              name === 'kit-turret-mount' && hasTurret ? true :
              turretLook ? false : sideSaws ? saw :
              tier >= (name === 'kit-crown' || name === 'kit-warlord-mount' ? 3 : 2));
            if (spikes) part.scale.fromArray(part.userData.crownBindScale)
              .multiplyScalar(crownLook && actor.arenaNitroTellSec > 0 ? 1.12 : 1);
          }
        }
      }
      rig.plateMaterial.color.setHex(condition < 0.3 ? 0x383733 :
        condition < 0.6 ? 0x555047 : 0x69645a);
      rig.bullBar.visible = !sideSaws && !turretLook;
      rig.centerGuard.visible = !sideSaws && !turretLook && !wrecked && condition > 0.2;
      rig.hoodPlate.visible = !sideSaws && !turretLook && !wrecked && condition > 0.35;
      rig.stacks.forEach(stack => { stack.visible = !sideSaws && !turretLook && !wrecked; });
      rig.cage.forEach(bar => { bar.visible = !sideSaws && !turretLook && tier >= 2 && !wrecked; });
      rig.saws.forEach(saw => { saw.visible = !turretLook && (sideSaws || tier >= 2) && !wrecked; });
      rig.crown.forEach(point => { point.visible = !sideSaws && !turretLook && tier >= 3 && !wrecked; });
      rig.sidePlates.forEach((plate, partIndex) => {
        plate.visible = !sideSaws && !turretLook && !wrecked && condition > BREAK_POINTS[partIndex];
        plate.rotation.z = (partIndex < 2 ? -1 : 1) *
          (0.04 + (1 - condition) * 0.12);
      });
      const time = state.stageTimeSec || 0;
      rig.loose.forEach((part, partIndex) => {
        const threshold = BREAK_POINTS[partIndex];
        if (!sideSaws && !turretLook && rig.lastCondition > threshold && condition <= threshold && !wrecked) {
          const authoredPlate = rig.authored?.getObjectByName(`kit-plate-${partIndex}`);
          part.authoredCopy?.removeFromParent();
          part.authoredCopy = null;
          if (authoredPlate) {
            authoredPlate.updateWorldMatrix(true, true);
            looseBounds.setFromObject(authoredPlate, true).getCenter(loosePosition);
            const copy = authoredPlate.clone(true);
            copy.visible = true;
            looseOffset.makeTranslation(-loosePosition.x, -loosePosition.y, -loosePosition.z);
            looseMatrix.multiplyMatrices(looseOffset, authoredPlate.matrixWorld);
            copy.matrixAutoUpdate = false;
            copy.matrix.copy(looseMatrix);
            part.mesh.add(copy);
            part.authoredCopy = copy;
            part.fallback.visible = false;
          } else {
            part.source.getWorldPosition(loosePosition);
            part.fallback.visible = true;
            part.fallback.scale.copy(part.source.scale);
          }
          part.x = loosePosition.x;
          part.y = loosePosition.y;
          part.z = loosePosition.z;
          part.groundY = duel.course.groundAt(actor.s, actor.lateral).y + 0.12;
          part.droppedAt = time;
          part.active = true;
          part.mesh.scale.setScalar(1);
          part.mesh.rotation.set(0, 0, 0);
        }
        const age = time - part.droppedAt;
        part.mesh.visible = part.active && age >= 0 && age < 1.5;
        if (part.mesh.visible) {
          const direction = partIndex < 2 ? 1 : -1;
          part.mesh.position.set(part.x + direction * age * 1.2,
            Math.max(part.groundY, part.y + age * 1.2 - age * age * 4.5),
            part.z + (partIndex % 2 ? 1 : -1) * age * 0.45);
          part.mesh.rotation.set(age * 4, age * 3, age * 2);
        }
      });
      rig.lastCondition = condition;
      rig.smoke.visible = !useAtlas && !wrecked && condition < 0.3;
      rig.fire.visible = !useAtlas && !wrecked && condition < 0.1;
      if (rig.smoke.visible) rig.smoke.scale.setScalar(0.5 +
        Math.abs(Math.sin(time * 4 + index)) * 0.25);
      if (rig.fire.visible) rig.fire.scale.setScalar(0.34 +
        Math.abs(Math.sin(time * 9 + index)) * 0.16);
    });
  }

  function detachVehicle(vehicle) {
    for (const rig of rigs) if (rig.vehicle === vehicle) bind(rig, null);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const rig of rigs) {
      bind(rig, null);
      rig.plateMaterial.dispose();
    }
    for (const geometry of [box, pipe, blade, spike, puff]) geometry.dispose();
    for (const promise of assets.values()) promise.then(releaseAsset).catch(() => {});
    for (const material of [trim, dark, fallbackSmoke, fallbackFire]) material.dispose();
    platingTexture?.dispose();
    group.removeFromParent();
    group.clear();
  }

  return {group, update, detachVehicle, dispose};
}

// Pure clone of the reviewed fitted Crown; cached source resources stay untouched.
export function cloneChromeCrown(source,{privateMaterials=false}={}) {
  const authored=source.clone(true),geometries=[];
  const crown = authored.getObjectByName('kit-crown');
  const crossbar = authored.getObjectByName('warlord-crossbar');
  if (crown && crossbar) {
    authored.updateMatrixWorld(true);
    const spikes = crown.clone(true);
    spikes.name = 'chrome-crown-spikes';
    const fitted = authored.matrixWorld.clone().invert().multiply(crown.matrixWorld);
    fitted.decompose(spikes.position, spikes.quaternion, spikes.scale);
    spikes.userData.crownBindScale = spikes.scale.toArray();
    authored.add(spikes);
    // Stretch only cloned geometry in authored coordinates. Its lowest edge
    // stays fitted to the crossbar; the cached and historical Crown stay exact.
    authored.updateMatrixWorld(true);
    const inverse = authored.matrixWorld.clone().invert();
    const nodes = [], bounds = new THREE.Box3(), originalMatrices = [];
    crown.traverse(node => {
      if (node.isMesh && node.geometry) originalMatrices.push(inverse.clone().multiply(node.matrixWorld));
    });
    spikes.traverse(node => {
      if (!node.isMesh || !node.geometry) return;
      const matrix = inverse.clone().multiply(node.matrixWorld);
      const originalMatrix = originalMatrices[nodes.length];
      const position = node.geometry.attributes.position;
      const point = new THREE.Vector3();
      for (let i = 0; i < position.count; i++)
        bounds.expandByPoint(point.fromBufferAttribute(position, i).applyMatrix4(originalMatrix));
      nodes.push({node, matrix, originalMatrix});
    });
    const stretch = new THREE.Matrix4().makeScale(1, 1.5, 1);
    stretch.elements[13] = -bounds.min.y * .5;
    geometries.length=0;
    for (const {node, matrix, originalMatrix} of nodes) {
      node.geometry = node.geometry.clone();
      node.geometry.applyMatrix4(matrix.clone().invert().multiply(stretch).multiply(originalMatrix));
      geometries.push(node.geometry);
    }
    const base = crossbar.clone(true);
    base.name = 'chrome-crown-base';
    const matrix = authored.matrixWorld.clone().invert().multiply(crossbar.matrixWorld);
    matrix.decompose(base.position, base.quaternion, base.scale);
    authored.add(base);
  }
  const spikes=authored.getObjectByName('chrome-crown-spikes'),base=authored.getObjectByName('chrome-crown-base');
  if(!spikes||!base)return null;
  const group=new THREE.Group();group.name='Chrome Crown road look';group.add(spikes,base);
  const materials=[];
  if(privateMaterials)for(const [part,chrome] of [[spikes,true],[base,false]])part.traverse(node=>{
    if(!node.material)return;
    const own=material=>{
      const copy=material.clone();materials.push(copy);copy.color.setHex(chrome?0xf6f8fa:0x15191b);
      copy.roughness=chrome ? .13 : .65;copy.metalness=chrome?1:.95;
      if(chrome){copy.envMapIntensity=1.9;copy.roughnessMap=copy.roughnessMap||copy.map;copy.map=null;}
      return copy;
    };
    node.material=Array.isArray(node.material)?node.material.map(own):own(node.material);
  });
  let disposed=false;
  return {group,spikes,base,geometries,materials,dispose(){if(disposed)return;disposed=true;
    group.removeFromParent();for(const item of geometries)item.dispose();for(const item of materials)item.dispose();}};
}
