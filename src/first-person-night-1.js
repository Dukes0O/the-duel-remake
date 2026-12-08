import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {updateTaserTool} from './taser-view.js';
import {createLoosePot} from './world/ember-pot.js';
import {createFlameMaterial, createScrapWear} from './world/scrap-look.js';
import {placeHeld} from './hold-pose.js';

export const NIGHT_1_HAND_TOOLS = ['ember-tongs', 'burning-brand', 'ember-pot'];

// The overhead camera uses the same tools at the fighter's right hand.
export function createNight1WorldCarry({loadTool = createNight1HandTool} = {}) {
  const group = new THREE.Group(), models = new Map();
  let disposed = false;
  const resources = new Set();
  const keepModel = ({scene}) => {
    scene.traverse(node => {
      if (node.geometry) resources.add(node.geometry);
      for (const material of [].concat(node.material ?? [])) {
        resources.add(material);
        for (const value of Object.values(material)) if (value?.isTexture) resources.add(value);
      }
    });
    if (disposed) {
      resources.forEach(resource => resource.dispose());
      resources.clear();
      return;
    }
    scene.visible = false;
    group.add(scene);
    return scene;
  };
  group.name = 'Night 1 overhead carried tool';
  return {group, update(carry, fighter, {active, time, drawnShift}) {
    group.visible = !!(!disposed && active && carry && fighter && !fighter.knockedDown);
    if (!group.visible) return;
    if (!models.has(carry.tool)) {
      const key = carry.tool, asset = loadTool(key);
      if (asset.then) {
        models.set(key, null);
        asset.then(asset => {
          const model = keepModel(asset);
          if (model) models.set(key, model);
        }).catch(() => {});
      } else models.set(key, keepModel(asset));
    }
    for (const [kind, model] of models) if (model) model.visible = kind === carry.tool;
    const model = models.get(carry.tool), yaw = fighter.yaw || 0;
    if (!model) return;
    const lift = drawnShift?.forActor?.(fighter) ?? drawnShift?.(fighter.x, fighter.z,
      fighter.groundY ?? fighter.y, fighter.airHeight > 0 ? fighter.y : undefined, group) ?? 0;
    // In the figure's hand when it holds the tool (PEOPLE-MOTION-CREW, src/hold-pose.js); otherwise at the hand's
    // old place.
    if (!placeHeld(group, carry.tool, {x: fighter.x, y: fighter.y + lift, z: fighter.z}, yaw)) {
      group.position.set(fighter.x + Math.cos(yaw) * .30 + Math.sin(yaw) * .25,
        fighter.y + 1.05 + lift, fighter.z - Math.sin(yaw) * .30 + Math.cos(yaw) * .25);
      group.rotation.set(0, yaw, -.15);
    }
    if (carry.tool === 'taser') updateTaserTool(model,carry.charge);
    model.userData.animate?.(time, carry.heat, model);
  }, dispose() {
    disposed = true;
    resources.forEach(resource => resource.dispose());
    resources.clear();
    group.clear();
    models.clear();
  }};
}

// All three fit the gloved right hand's existing wrench socket. Its origin is the grip.
export function createNight1HandTool(kind) {
  const scene = new THREE.Group();
  scene.name = kind;
  const iron = new THREE.MeshStandardMaterial({color: 0x514b42, roughness: .8, metalness: .65});
  const wear = createScrapWear({dust: 0x675e50}); wear.apply(iron);
  const add = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z); scene.add(mesh); return mesh;
  };
  if (kind === 'ember-pot') {
    const pot = createLoosePot();
    pot.scale.setScalar(.55);
    pot.position.set(0, -.73 * .55, 0);
    scene.add(pot);
    scene.userData.animate = (seconds, heat) => pot.userData.update(seconds, heat);
  } else if (kind === 'ember-tongs') {
    // Curved jaws meet the coal; the reins spread behind the riveted pivot.
    for (const side of [-1, 1]) {
      const points = [[side * .025, -.10, 0], [side * .014, .08, 0],
        [side * .055, .25, 0], [side * .065, .37, 0], [side * .035, .40, 0]]
        .map(p => new THREE.Vector3(...p));
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 16, .009, 6, false), iron, 0, 0, 0);
    }
    const pivot = add(new THREE.CylinderGeometry(.018, .018, .03, 10), iron, 0, .08, 0);
    pivot.rotation.x = Math.PI / 2;
    const coal = add(new THREE.DodecahedronGeometry(.055, 0), new THREE.MeshStandardMaterial({
      color: 0x35221b, emissive: 0x9a2904, emissiveIntensity: 1.1, roughness: 1, flatShading: true}), 0, .40, 0);
    coal.scale.set(1, .8, .85);
    scene.userData.animate = seconds => { coal.material.emissiveIntensity = 1.1 + .1 * Math.sin(seconds * 4); };
  } else {
    const wood = new THREE.MeshStandardMaterial({color: 0x4d3826, roughness: 1});
    createScrapWear({dust: 0x211b17}).apply(wood);
    add(new THREE.CylinderGeometry(.018, .026, .56, 9), wood, 0, .15, 0);
    const char = new THREE.MeshStandardMaterial({color: 0x181310, roughness: 1});
    add(new THREE.CylinderGeometry(.033, .025, .14, 8), char, 0, .40, 0);
    for (let i = 0; i < 5; i++) {
      const wrap = add(new THREE.TorusGeometry(.03, .007, 5, 10), iron, 0, .34 + i * .025, 0);
      wrap.rotation.x = Math.PI / 2;
    }
    const flame = add(new THREE.PlaneGeometry(.22, .43), createFlameMaterial(), 0, .59, 0);
    flame.name = 'Brand flame';
    // A thin, tapered ember afterimage between the grip and its previous position.
    const trailShape = new THREE.BufferGeometry(), vertices = [];
    for (let i = 0; i < 12; i++) {
      const pair = t => {
        const x = Math.sin(t * .95) * .48, y = .49 - (1 - Math.cos(t * .95)) * .29;
        return [[x, y, 0], [x, y + .055 * (1 - t), 0]];
      };
      const [a,b] = pair(i / 12), [c,d] = pair((i + 1) / 12);
      vertices.push(...a, ...b, ...c, ...c, ...b, ...d);
    }
    trailShape.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    const trail = add(trailShape, new THREE.MeshBasicMaterial({color: 0xffa34a, transparent: true,
      opacity: .65, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending}), 0, 0, 0);
    trail.name = 'Brand swing arc';
    trail.visible = false;
    scene.userData.animate = (seconds, heat, model, swing) => {
      const arc = model.getObjectByName('Brand swing arc');
      arc.visible = heat > 0 && swing > .18 && swing < .72;
      if (arc.visible) arc.scale.x = Math.sin((swing - .18) / .54 * Math.PI);
      flame.material.uniforms.uTime.value = seconds;
      model.getObjectByName('Brand flame').visible = heat > 0;
    };
  }
  // The tongs' two arms and rivet, or the brand's wire, share a single draw.
  const ironParts = scene.children.filter(node => node.material === iron);
  if (ironParts.length) {
    const parts = ironParts.map(node => {
      node.updateMatrix(); node.geometry.applyMatrix4(node.matrix); node.removeFromParent(); return node.geometry;
    });
    scene.add(new THREE.Mesh(mergeGeometries(parts), iron));
    parts.forEach(part => part.dispose());
  } else iron.dispose();
  const animate = scene.userData.animate;
  scene.userData.animate = (seconds, heat, model, swing) => { wear.follow(model); animate?.(seconds, heat, model, swing); };
  return {scene, animations: []};
}
