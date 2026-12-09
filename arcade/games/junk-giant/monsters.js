// Junk Giant's two monsters in 3D (docs/board/cards/ARCADE-JUNK-GIANT.md, "The look"), built in code from their parts
// and posed each frame from the rules' monster (arcade/games/junk-giant/rules.js):
// - the Junk Giant, Odessa's scrap giant: girder legs, an oil-barrel chest, tyre shoulders, plate arms, engine-block
//   fists and a bucket head with ember eyes and a scoop jaw, in The Duel's own Town materials (rusted steel,
//   galvanised tin, red oxide, iron);
// - Big Henny, a Home Ground hen grown huge: a feathered body, hackles, a tail fan and wings of layered feathers, a red
//   comb and wattles, big comic eyes, and a beak that opens. Her peck plays in full: the wind-up, the dart and the bob
//   back. Her flap beats both wings; off a falling building she flutters down.
//
// A monster is built facing +z with its feet at the origin, 56 points tall (the rules' MONSTER.height), and the scene
// turns it to face along the street.
import * as THREE from 'three';
import {HENNY, MONSTER} from './rules.js';
import {featherTexture, scrapTexture} from './textures.js';

const ease = t => t * t * (3 - 2 * t);
const clamp01 = t => Math.max(0, Math.min(1, t));

function pivot(parent, x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}
function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(x, y, z);
  item.castShadow = true;
  item.receiveShadow = true;
  parent.add(item);
  return item;
}
// Dents: a cylinder's or a box's skin pushed in and out a little, so a barrel looks beaten.
function dent(geometry, amount, seed) {
  const position = geometry.attributes.position;
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const bumps = Array.from({length: 7}, () => ({x: rand() * 2 - 1, y: rand() * 2 - 1, z: rand() * 2 - 1, r: .3 + rand() * .4}));
  const v = new THREE.Vector3();
  const box = new THREE.Box3().setFromBufferAttribute(position), size = box.getSize(new THREE.Vector3()), centre = box.getCenter(new THREE.Vector3());
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    const n = new THREE.Vector3((v.x - centre.x) / (size.x / 2 || 1), (v.y - centre.y) / (size.y / 2 || 1), (v.z - centre.z) / (size.z / 2 || 1));
    let push = 0;
    for (const bump of bumps) {
      const d = Math.hypot(n.x - bump.x, n.y - bump.y, n.z - bump.z);
      if (d < bump.r) push -= (1 - d / bump.r) * amount;
    }
    const out = new THREE.Vector3(v.x - centre.x, 0, v.z - centre.z).normalize().multiplyScalar(push);
    position.setXYZ(i, v.x + out.x, v.y, v.z + out.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}
// A steel girder, an I-beam, running along y from 0 down to -length.
function girder(parent, length, material, width = 3.4, depth = 3) {
  const group = new THREE.Group();
  mesh(group, new THREE.BoxGeometry(width, length, .7), material, 0, -length / 2, depth / 2 - .35);
  mesh(group, new THREE.BoxGeometry(width, length, .7), material, 0, -length / 2, -depth / 2 + .35);
  mesh(group, new THREE.BoxGeometry(.7, length, depth), material, 0, -length / 2, 0);
  parent.add(group);
  return group;
}

// The Town materials, or plain stand-ins of the same colour when the files did not come.
function townMaterials(assets) {
  const scrap = scrapTexture();
  const pick = (name, colour) => {
    const town = assets?.material(name);
    return town ? town.clone() : new THREE.MeshStandardMaterial({color: colour, map: scrap, roughness: .8, metalness: .3});
  };
  return {rust: pick('rusted-steel', 0x8a5a3a), tin: pick('galvanised-tin', 0x9a9fa0), oxide: pick('red-oxide', 0x8a3a26),
    iron: pick('iron-dark', 0x34302c), plank: pick('weathered-plank', 0x8a7258)};
}

// Flash white when struck and blink while struck-proof, as an arcade monster does.
function flashing(materials) {
  for (const material of materials) material.emissive ??= new THREE.Color(0);
  return amount => { for (const material of materials) material.emissive.setRGB(amount, amount * .55, amount * .4); };
}

export function createGiant(assets) {
  const m = townMaterials(assets);
  // Lighter than the Town's own walls, so the giant stands out against them.
  for (const material of [m.rust, m.tin, m.oxide]) material.color.multiplyScalar(1.35);
  const rubber = new THREE.MeshStandardMaterial({color: 0x26221f, roughness: .92});
  const ember = new THREE.MeshStandardMaterial({color: 0xffb050, emissive: 0xff7010, emissiveIntensity: 2.2});
  const root = new THREE.Group(), body = pivot(root, 0, 0, 0);
  // Hips: a gear on the axle; the legs hang from it.
  const hips = pivot(body, 0, 25, 0);
  mesh(hips, new THREE.CylinderGeometry(7.8, 7.8, 3.8, 20), m.rust, 0, 0, 0);
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2;
    mesh(hips, new THREE.BoxGeometry(1.6, 3.8, 1.4), m.rust, Math.cos(a) * 8.3, 0, Math.sin(a) * 8.3).rotation.y = -a;
  }
  const legs = [-1, 1].map(side => {
    const hip = pivot(hips, side * 4.8, -1, 0);
    girder(hip, 11.5, m.rust, 4.4, 3.8);
    const knee = pivot(hip, 0, -11.5, 0);
    // A hubcap for a knee.
    const cap = mesh(knee, new THREE.CylinderGeometry(3, 3, 1, 16), m.tin, 0, 0, 2.4);
    cap.rotation.x = Math.PI / 2;
    mesh(knee, new THREE.CylinderGeometry(1, 1, .6, 8), m.iron, 0, 0, 3).rotation.x = Math.PI / 2;
    girder(knee, 10.5, m.rust, 4, 3.4);
    const ankle = pivot(knee, 0, -10.5, 0);
    // A boot: half an oil drum, its lid a sole.
    const boot = mesh(ankle, new THREE.CylinderGeometry(3.6, 4, 3.4, 14, 1, false, 0, Math.PI), m.oxide, 0, -1.4, 1.2);
    boot.rotation.y = -Math.PI / 2;
    mesh(ankle, new THREE.BoxGeometry(6, 1.3, 9.4), rubber, 0, -2.7, 1.6);
    return {hip, knee, ankle};
  });
  // The chest: an oil barrel, beaten and banded, a radiator grille on its front, a car door bolted to one side, a
  // plank nailed across, and an exhaust stack up its back.
  const chest = pivot(hips, 0, 2, 0);
  mesh(chest, dent(new THREE.CylinderGeometry(9.6, 8.8, 17.5, 24, 4), 1.1, 11), m.oxide, 0, 9.7, 0);
  for (const y of [1.4, 9.7, 17.6]) mesh(chest, new THREE.TorusGeometry(9.5, .6, 6, 28), m.rust, 0, y, 0).rotation.x = Math.PI / 2;
  mesh(chest, new THREE.BoxGeometry(10, 7.6, 1.2), m.tin, 0, 10.2, 9.3);
  for (let i = 0; i < 6; i++) mesh(chest, new THREE.BoxGeometry(8.6, .4, .6), m.iron, 0, 7.2 + i * 1.2, 10);
  const door = mesh(chest, new THREE.BoxGeometry(.8, 10, 9), assets?.material('paint-blue')?.clone() ?? m.tin, -9.6, 9, 1);
  door.rotation.z = .08;
  const exhaust = mesh(chest, new THREE.CylinderGeometry(1.1, 1.3, 16, 10), m.rust, 4.4, 18, -8.8);
  exhaust.rotation.x = -.12;
  mesh(chest, new THREE.BoxGeometry(2.4, 15, .8), m.plank, 6.2, 9.5, 7).rotation.set(0, .75, -.3);
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    mesh(chest, new THREE.SphereGeometry(.45, 6, 5), m.tin, Math.cos(a) * 9.6, 1.4, Math.sin(a) * 9.6);
  }
  // Shoulders: tyres with their hubcaps; arms: a pipe, a gear for an elbow, plated forearms, engine-block fists.
  const arms = [-1, 1].map(side => {
    const shoulder = pivot(chest, side * 11.6, 15.4, 0);
    const tyre = mesh(shoulder, new THREE.TorusGeometry(3.4, 1.9, 10, 18), rubber);
    tyre.rotation.y = Math.PI / 2;
    mesh(shoulder, new THREE.CylinderGeometry(2.2, 2.2, 1.2, 14), m.tin, side * .4, 0, 0).rotation.z = Math.PI / 2;
    const upper = pivot(shoulder, 0, 0, 0);
    mesh(upper, new THREE.CylinderGeometry(2.3, 2.1, 10, 12), m.tin, 0, -5.4, 0);
    const elbow = pivot(upper, 0, -10.6, 0);
    mesh(elbow, new THREE.CylinderGeometry(2.8, 2.8, 3.8, 12), m.rust).rotation.z = Math.PI / 2;
    for (let i = 0; i < 3; i++) mesh(elbow, new THREE.BoxGeometry(6 - i * .3, 3.4, 5.8 - i * .3), i % 2 ? m.tin : m.oxide, 0, -2.4 - i * 3.3, 0);
    const fist = pivot(elbow, 0, -12.6, 0);
    mesh(fist, new THREE.BoxGeometry(7.6, 7, 7.6), m.rust, 0, -2, .4);
    for (let i = 0; i < 4; i++) mesh(fist, new THREE.CylinderGeometry(.95, .95, 1.6, 8), m.tin, -2.9 + i * 1.95, -5.2, 3.6).rotation.x = Math.PI / 2;
    mesh(fist, new THREE.BoxGeometry(8, 1, 8), m.iron, 0, 1.2, .4);
    return {shoulder, upper, elbow, fist, side};
  });
  // The neck: a coil spring; the head: an upturned bucket with ember eyes, a grille brow and a scoop for a jaw.
  const neck = pivot(chest, 0, 18.5, .5);
  for (let i = 0; i < 3; i++) mesh(neck, new THREE.TorusGeometry(2.6, .6, 6, 14), m.rust, 0, i * 1.1, 0).rotation.x = Math.PI / 2;
  const head = pivot(neck, 0, 3.2, 0);
  mesh(head, dent(new THREE.CylinderGeometry(5, 6.3, 9, 20, 2), .5, 5), m.tin, 0, 4.5, 0);
  mesh(head, new THREE.CylinderGeometry(6.5, 6.5, .8, 20), m.rust, 0, .3, 0);
  const handle = mesh(head, new THREE.TorusGeometry(5.4, .35, 5, 18, Math.PI), m.rust, 0, 8.6, 0);
  handle.rotation.y = Math.PI / 2;
  const eyes = [-2.1, 2.1].map(x => mesh(head, new THREE.BoxGeometry(2.8, 1.3, 1.2), ember, x, 5, 5.7));
  mesh(head, new THREE.BoxGeometry(8, .7, 1), m.iron, 0, 6.3, 5.6).rotation.x = -.15;
  const jaw = pivot(head, 0, .4, 1.5);
  mesh(jaw, new THREE.CylinderGeometry(5.2, 4.8, 2.8, 14, 1, false, -Math.PI / 2, Math.PI), m.rust, 0, -1.3, 0);
  for (let i = 0; i < 5; i++) mesh(jaw, new THREE.ConeGeometry(.6, 1.6, 5), m.tin, -2.6 + i * 1.3, .3, 4.6);
  const flash = flashing(Object.values(m));
  const held = pivot(arms[1].fist, 0, -5, 4);
  return {
    object: root, held, exhaust, legs, arms, head, jaw, eyes, ember,
    // Pose the giant for this frame. `facing` is turned by the scene; this sets the joints only.
    pose(monster, clock, wall) {
      const walkPhase = monster.x * .16, moving = monster.moving ?? 0;
      const swing = Math.sin(walkPhase) * .55 * moving;
      body.position.y = Math.abs(Math.cos(walkPhase)) * 1.1 * moving + Math.sin(clock * 2) * .2;
      hips.rotation.set(0, Math.sin(walkPhase) * .08 * moving, 0);
      legs[0].hip.rotation.x = swing; legs[1].hip.rotation.x = -swing;
      legs[0].knee.rotation.x = Math.max(0, -swing) * 1.1 + .05; legs[1].knee.rotation.x = Math.max(0, swing) * 1.1 + .05;
      arms[0].upper.rotation.set(-swing * .8, 0, -.12); arms[1].upper.rotation.set(swing * .8, 0, .12);
      arms[0].elbow.rotation.x = -.35; arms[1].elbow.rotation.x = -.35;
      chest.rotation.set(.04, 0, 0);
      head.rotation.set(0, Math.sin(clock * .7) * .15, 0);
      if (wall) {
        // On a wall: arms up gripping in turn as it climbs, legs bent, leaning in.
        const climb = monster.h * .22;
        arms[0].upper.rotation.set(-2.5 + Math.sin(climb) * .5, 0, -.2);
        arms[1].upper.rotation.set(-2.5 - Math.sin(climb) * .5, 0, .2);
        arms[0].elbow.rotation.x = -.6 - Math.cos(climb) * .3; arms[1].elbow.rotation.x = -.6 + Math.cos(climb) * .3;
        legs[0].hip.rotation.x = -.7 + Math.sin(climb) * .3; legs[1].hip.rotation.x = -.7 - Math.sin(climb) * .3;
        legs[0].knee.rotation.x = 1.2; legs[1].knee.rotation.x = 1.2;
        chest.rotation.x = .18;
      }
      if (monster.jump > 0 || monster.leaping) {
        legs[0].hip.rotation.x = legs[1].hip.rotation.x = -.9;
        legs[0].knee.rotation.x = legs[1].knee.rotation.x = 1.5;
      }
      // The punch: the near arm drives straight out at the fist's height, the chest turns into it.
      if (monster.punch > 0) {
        const t = 1 - monster.punch / MONSTER.punchSeconds, out = t < .35 ? ease(t / .35) : 1 - ease((t - .35) / .65) * .6;
        arms[1].upper.rotation.set(-1.55 * out + (wall ? -.3 : 0), 0, .1);
        arms[1].elbow.rotation.x = -.6 * (1 - out);
        chest.rotation.y = -.35 * out;
      }
      // Eating: the jaw drops and the free hand comes up.
      const eating = clamp01(monster.eat / .3);
      jaw.rotation.x = .9 * eating;
      if (monster.heldFor > 0) { arms[1].upper.rotation.set(-2.4, 0, -.5); arms[1].elbow.rotation.x = -1.4; jaw.rotation.x = .7; }
      // Hurt: a stagger back and a flash; stunned: the head lolls.
      chest.rotation.x += monster.hurt > 0 ? -.25 : 0;
      if (monster.stun > 0) head.rotation.z = Math.sin(clock * 9) * .3;
      const blink = monster.struckProof > 0 && Math.floor(clock * 14) % 2 === 0;
      // A quick flicker, so the scrap still shows through while the guns keep him hurt.
      const struck = monster.hurt > 0 && Math.floor(clock * 20) % 2 === 0;
      flash(struck ? .2 : blink ? .1 : 0);
      ember.emissiveIntensity = 1.6 + Math.sin(clock * 6) * .5;
    },
  };
}

// Feathers laid over an egg shape: each lies on the skin, its tip pointing back and down.
function featherCoat(material, count, shape, colours, seed, size = [2.8, 6]) {
  const geometry = new THREE.PlaneGeometry(size[0], size[1]);
  geometry.translate(0, -size[1] / 2, 0);
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.castShadow = true;
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const m = new THREE.Matrix4(), colour = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const {position, normal, along, scale} = shape(i / count, rand);
    const z = normal.clone().normalize();
    const y = along.clone().negate().addScaledVector(z, -along.clone().negate().dot(z)).normalize();
    const x = new THREE.Vector3().crossVectors(y, z).normalize();
    m.makeBasis(x, y, z).scale(new THREE.Vector3(scale, scale, scale)).setPosition(position.clone().addScaledVector(z, .25));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, colour.set(colours[Math.floor(rand() * colours.length)]).multiplyScalar(.85 + rand() * .3));
  }
  return mesh;
}

export function createHenny() {
  const feather = new THREE.MeshStandardMaterial({map: featherTexture(), alphaTest: .45, side: THREE.DoubleSide, roughness: .9});
  const skin = new THREE.MeshStandardMaterial({color: 0x7a3a18, roughness: .95});
  const breast = new THREE.MeshStandardMaterial({color: 0x9a5a2c, roughness: .95});
  const red = new THREE.MeshStandardMaterial({color: 0xd02a1a, roughness: .55});
  const yellow = new THREE.MeshStandardMaterial({color: 0xe0b03a, roughness: .6});
  const white = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .3});
  const black = new THREE.MeshStandardMaterial({color: 0x0a0a0a, roughness: .2});
  const root = new THREE.Group(), body = pivot(root, 0, 0, 0);
  const BODY = new THREE.Vector3(11, 12, 15), centre = new THREE.Vector3(0, 27, -1);
  // The body: an egg of skin under a coat of feathers.
  const torso = pivot(body, 0, 0, 0);
  const egg = mesh(torso, new THREE.SphereGeometry(1, 24, 18), skin, centre.x, centre.y, centre.z);
  egg.scale.copy(BODY);
  const chestBall = mesh(torso, new THREE.SphereGeometry(1, 18, 14), breast, 0, 25, 6);
  chestBall.scale.set(9, 10, 8);
  const onEgg = (u, v, r = 1) => {
    const p = new THREE.Vector3(Math.sin(v) * Math.cos(u) * BODY.x * r, Math.cos(v) * BODY.y * r, Math.sin(v) * Math.sin(u) * BODY.z * r);
    const n = new THREE.Vector3(p.x / (BODY.x * BODY.x), p.y / (BODY.y * BODY.y), p.z / (BODY.z * BODY.z)).normalize();
    return {position: p.add(centre), normal: n};
  };
  torso.add(featherCoat(feather, 340, (t, rand) => {
    const v = .25 + rand() * 2.35, u = rand() * Math.PI * 2;
    const {position, normal} = onEgg(u, v);
    return {position, normal, along: new THREE.Vector3(0, -.55, -1), scale: .85 + rand() * .5 + (v > 1.6 ? -.2 : 0)};
  }, ['#8a4422', '#7a3a1a', '#a0582a', '#6a3014', '#b06a30'], 7));
  // The tail: a fan of long dark feathers up and back.
  torso.add(featherCoat(feather, 16, (t, rand) => {
    const a = -.9 + t * 1.8;
    return {position: new THREE.Vector3(Math.sin(a) * 3, 35 + Math.cos(a) * 2, -14), normal: new THREE.Vector3(Math.sin(a), .2, -.3),
      along: new THREE.Vector3(Math.sin(a) * .6, -1, .35).negate(), scale: 1.9 + rand() * .6};
  }, ['#3a1a0c', '#2a1408', '#4a2410', '#1e2a22'], 3, [3.2, 9]));
  // Wings: layered feathers on a pivot at each shoulder, folded along the body until they beat.
  const wings = [-1, 1].map(side => {
    const shoulder = pivot(torso, side * 10, 31, 3);
    shoulder.add(featherCoat(feather, 26, (t, rand) => {
      const row = Math.floor(t * 3), k = (t * 3) % 1;
      return {position: new THREE.Vector3(side * (.6 + row * .3), -1 - row * 2.6 - k * 2, -k * 15 - row),
        normal: new THREE.Vector3(side, .1, 0), along: new THREE.Vector3(0, -.45, -1), scale: 1.2 + row * .25 + rand() * .2};
    }, ['#7a3a1a', '#5a2a10', '#8a4422', '#3a1a0c'], side > 0 ? 11 : 13, [3.4, 8]));
    return shoulder;
  });
  // The neck and head: hackles of golden feathers, a round head, a comb and wattles, big comic eyes, and the beak.
  const neck = pivot(torso, 0, 35, 8);
  const neckBall = mesh(neck, new THREE.SphereGeometry(1, 16, 12), skin, 0, 5, 2);
  neckBall.scale.set(5.5, 8, 5.5);
  neck.add(featherCoat(feather, 70, (t, rand) => {
    const u = rand() * Math.PI * 2, v = .3 + rand() * 2.2;
    const p = new THREE.Vector3(Math.sin(v) * Math.cos(u) * 5.6, 5 + Math.cos(v) * 8, 2 + Math.sin(v) * Math.sin(u) * 5.6);
    return {position: p, normal: new THREE.Vector3(Math.sin(v) * Math.cos(u), Math.cos(v) * .5, Math.sin(v) * Math.sin(u)),
      along: new THREE.Vector3(0, -1, -.4), scale: .75 + rand() * .3};
  }, ['#c08030', '#b8702a', '#d09038', '#a0602a'], 17));
  const head = pivot(neck, 0, 13, 4);
  mesh(head, new THREE.SphereGeometry(5.6, 20, 16), skin, 0, 0, 0);
  for (let i = 0; i < 5; i++) mesh(head, new THREE.SphereGeometry(1.6 - Math.abs(i - 2) * .2, 10, 8), red, 0, 5.6 + Math.sin(i / 4 * Math.PI) * 1.4, -2.4 + i * 1.3);
  for (const side of [-1, 1]) {
    const wattle = mesh(head, new THREE.SphereGeometry(1, 10, 8), red, side * 1, -5, 4.6);
    wattle.scale.set(1.1, 2.1, 1);
    mesh(head, new THREE.SphereGeometry(2.1, 14, 12), white, side * 3.8, 1.3, 2.6);
    mesh(head, new THREE.SphereGeometry(1, 10, 8), black, side * 5.1, 1.6, 3.6);
  }
  const beakTop = pivot(head, 0, -.4, 5);
  const upper = mesh(beakTop, new THREE.ConeGeometry(1.8, 4.6, 10), yellow, 0, 0, 2);
  upper.rotation.x = Math.PI / 2;
  const beakLow = pivot(head, 0, -1.4, 4.6);
  const lower = mesh(beakLow, new THREE.ConeGeometry(1.3, 3.6, 10), yellow, 0, 0, 1.6);
  lower.rotation.x = Math.PI / 2;
  // Legs: yellow shanks and three toes forward, one back.
  const legs = [-1, 1].map(side => {
    const hip = pivot(body, side * 5, 17, 1);
    const thigh = mesh(hip, new THREE.SphereGeometry(1, 12, 10), skin, 0, -1, 0);
    thigh.scale.set(3.4, 5, 3.6);
    const knee = pivot(hip, 0, -5, 1);
    mesh(knee, new THREE.CylinderGeometry(1, .9, 11, 10), yellow, 0, -5.5, 0);
    const foot = pivot(knee, 0, -11, 0);
    for (const a of [-.45, 0, .45]) {
      const toe = mesh(foot, new THREE.CylinderGeometry(.55, .4, 6, 6), yellow, Math.sin(a) * 2.6, -.4, Math.cos(a) * 2.6);
      toe.rotation.set(Math.PI / 2, 0, -a);
    }
    mesh(foot, new THREE.CylinderGeometry(.5, .35, 3.4, 6), yellow, 0, -.4, -1.6).rotation.x = -Math.PI / 2;
    return {hip, knee, foot};
  });
  const flash = flashing([skin, breast, feather]);
  const held = pivot(beakTop, 0, -1, 5);
  return {
    object: root, held, neck, head, wings, legs, beakLow,
    // Pose Big Henny for this frame. `fluttering` is set while she rides a falling building down.
    pose(monster, clock, wall, fluttering = false) {
      const walkPhase = monster.x * .21, moving = monster.moving ?? 0;
      const step = Math.sin(walkPhase) * .6 * moving;
      body.position.y = Math.abs(Math.sin(walkPhase)) * 1.2 * moving + Math.sin(clock * 2.4) * .25;
      legs[0].hip.rotation.x = step; legs[1].hip.rotation.x = -step;
      legs[0].knee.rotation.x = Math.max(0, -step) * .9; legs[1].knee.rotation.x = Math.max(0, step) * .9;
      torso.rotation.set(0, 0, 0);
      // The head bob of a walking hen: forward, then held while the body catches up.
      const bob = moving ? (walkPhase % Math.PI) / Math.PI : 0;
      neck.rotation.set(moving ? .25 - ease(bob) * .35 : Math.sin(clock * 1.3) * .06, 0, 0);
      neck.position.z = 8;
      head.rotation.set(-neck.rotation.x * .8, Math.sin(clock * .9) * .25 * (1 - moving), 0);
      beakLow.rotation.x = 0;
      for (const wing of wings) wing.rotation.set(0, 0, 0);
      if (wall) {
        // Clinging: wings out against the face, legs scrabbling as she climbs.
        const climb = monster.h * .3;
        torso.rotation.x = -.25;
        for (const [i, wing] of wings.entries()) wing.rotation.set(-.4, 0, (i ? -1 : 1) * (.9 + Math.sin(climb + i) * .25));
        legs[0].hip.rotation.x = -.6 + Math.sin(climb) * .5; legs[1].hip.rotation.x = -.6 - Math.sin(climb) * .5;
      }
      // The flap and the flutter: both wings beat, up and out.
      const flapping = monster.flap > 0 || fluttering || monster.jump > 0;
      if (flapping) {
        const beat = Math.sin(clock * (fluttering ? 26 : 18)) * .5 + .5;
        for (const [i, wing] of wings.entries()) wing.rotation.set(-.2, 0, (i ? -1 : 1) * (.4 + beat * 1.5));
      }
      // The peck, in three beats: the wind-up (neck back, head high), the dart (neck down and out to the fist, the
      // beak open), and the bob back.
      if (monster.peck > 0) {
        const t = 1 - monster.peck / HENNY.peckShow;
        let reach;
        if (t < .25) reach = -.55 * ease(t / .25);
        else if (t < .55) reach = -.55 + 2.45 * ease((t - .25) / .3);
        else reach = 1.9 * (1 - ease((t - .55) / .45)) + Math.sin((t - .55) / .45 * Math.PI * 3) * .18 * (1 - (t - .55) / .45);
        neck.rotation.x = reach;
        neck.position.z = 8 + Math.max(0, reach) * 2.2;
        head.rotation.x = -reach * .55 + (t < .25 ? -.25 : 0);
        torso.rotation.x = Math.max(0, reach) * .22;
        beakLow.rotation.x = t > .35 && t < .62 ? .55 : 0;
      }
      if (monster.eat > 0 || monster.heldFor > 0) beakLow.rotation.x = .5;
      if (monster.hurt > 0) torso.rotation.x -= .3;
      if (monster.stun > 0) head.rotation.z = Math.sin(clock * 10) * .35;
      const blink = monster.struckProof > 0 && Math.floor(clock * 14) % 2 === 0;
      const struck = monster.hurt > 0 && Math.floor(clock * 20) % 2 === 0;
      flash(struck ? .2 : blink ? .1 : 0);
    },
  };
}
