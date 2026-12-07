// The dog that came back: the burnt cart beside the road and the camp dog where the storyline's frame puts her.
// Drawing never changes a job, clock or record. A model that fails to load draws no dog, and nothing stands in.
import * as THREE from 'three';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {wildlifeModelUrl, WILDLIFE_MODELS} from '../../../wildlife-models.js';
import {distanceBetween} from '../../../story/threads/cast.js';
import {CART_SITE, DOG_ID, cartSpotsFor} from '../content/dog-came-back-places.js';
import {POCKET_ID} from '../content/radio-hill-voice-places.js';
import {sitePosition} from '../site-rule.js';

const CART_SEEN_WITHIN = 450;
const DOG_SEEN_WITHIN = 300;

// One wheel lies flat in the ditch. The other stands on an axle stuck through a blackened cart bed.
function burntCart() {
  const group = new THREE.Group();
  group.name = 'The burnt cart';
  const char = new THREE.MeshStandardMaterial({color: 0x1d1a18, roughness: 1});
  const ash = new THREE.MeshStandardMaterial({color: 0x4a4540, roughness: 1});
  const iron = new THREE.MeshStandardMaterial({color: 0x3a3029, roughness: .9, metalness: .35});
  const add = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  const bed = add(new THREE.BoxGeometry(1.5, .16, 2.6), char, 0, .42, 0);
  bed.rotation.z = -.32;
  for (const z of [-1.1, -.4, .3, 1]) add(new THREE.BoxGeometry(1.6, .05, .1), ash, 0, .52, z).rotation.z = -.32;
  add(new THREE.CylinderGeometry(.045, .045, 1.9, 6).rotateZ(Math.PI / 2), iron, .1, .5, .55);
  const wheel = (x, y, z, lying) => {
    const rim = add(new THREE.TorusGeometry(.52, .05, 6, 16), iron, x, y, z);
    for (let i = 0; i < 6; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(.04, 1, .04), char);
      spoke.rotation.z = i * Math.PI / 6;
      rim.add(spoke);
    }
    if (lying) rim.rotation.x = Math.PI / 2;
    else rim.rotation.y = Math.PI / 2;
    return rim;
  };
  wheel(.95, .55, .55, false);
  wheel(-1.8, .06, -.9, true);
  return group;
}

export function createDogLook(loadAsset, positionAt) {
  const group = new THREE.Group();
  group.name = 'The dog that came back';
  const cart = burntCart();
  cart.visible = false;
  group.add(cart);
  let dog = null, mixer = null, idle = null, walk = null, asked = false, retired = false, lastSeconds = null;
  function load() {
    if (asked || typeof loadAsset !== 'function') return;
    asked = true;
    Promise.resolve(loadAsset(wildlifeModelUrl('camp-dog'))).then(asset => {
      if (retired) return;
      dog = cloneSkeleton(asset.scene);
      dog.name = 'The camp dog (Spoon)';
      dog.scale.setScalar(WILDLIFE_MODELS['camp-dog'].scale ?? 1);
      dog.visible = false;
      group.add(dog);
      mixer = new THREE.AnimationMixer(dog);
      for (const [key, assign] of [['idle', action => idle = action], ['move', action => walk = action]]) {
        const clip = THREE.AnimationClip.findByName(asset.animations ?? [], WILDLIFE_MODELS['camp-dog'][key]);
        if (clip) assign(mixer.clipAction(clip).play());
      }
    }).catch(() => {});
  }
  return {
    group,
    // `open` is null when story choices are off, and then nothing of the storyline is drawn.
    update(open, here, seconds, drawnShift) {
      const dt = lastSeconds === null ? 0 : Math.max(0, Math.min(.25, seconds - lastSeconds));
      lastSeconds = seconds;
      const world = open?.world;
      const record = world?.open.threads[DOG_ID];
      const known = !!record || !!world?.open.found.includes(CART_SITE);
      const spots = known ? cartSpotsFor(sitePosition(POCKET_ID, world.open.landSeed)) : null;
      cart.visible = !!spots && distanceBetween(here, spots.roadside) < CART_SEEN_WITHIN;
      if (cart.visible) {
        positionAt(cart, spots.roadside, drawnShift);
        cart.rotation.y = Math.atan2(spots['wreck-turn'].x - spots.roadside.x, spots['wreck-turn'].z - spots.roadside.z);
      }
      const pose = open?.parts.threads?.finds?.[DOG_ID]?.dog;
      const near = !!pose && distanceBetween(here, pose) < DOG_SEEN_WITHIN;
      if (near) load();
      if (!dog) return;
      dog.visible = near;
      if (!near) return;
      positionAt(dog, pose, drawnShift);
      dog.rotation.y = pose.yaw;
      if (idle) idle.weight = pose.moving ? 0 : 1;
      if (walk) walk.weight = pose.moving ? 1 : 0;
      mixer?.update(dt);
    },
    dispose() {
      retired = true;
      mixer?.stopAllAction();
      if (dog) mixer?.uncacheRoot(dog);
      // The dog shares her geometry with the loaded model, so only the cart's own pieces are freed.
      dog?.removeFromParent();
      group.traverse(node => {
        if (!node.isMesh) return;
        node.geometry.dispose();
        for (const material of [node.material].flat()) material.dispose();
      });
      group.removeFromParent();
    },
  };
}
