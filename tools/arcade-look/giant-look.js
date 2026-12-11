// ARCADE-GAMES-LOOK, Junk Giant's test pictures (docs/board/looks/arcade-games-look/plan.md). The sky, the light and
// the street are the game's own look (arcade/games/junk-giant/look.js), laid over the game's scene from outside until
// the scene calls it itself. What is still only a plan is here: the Giant's back, which the player sees whenever he
// climbs (Kyle's choice: on a wall he faces the wall): a boiler with a firebox, a valve and two smoking stacks. It is
// built in the game once the Arcade line's work on his body has merged. Lengths are the game's points.
import * as THREE from 'three';
import {createLook} from '/arcade/games/junk-giant/look.js';
import {softDot} from '/arcade/games/junk-giant/look-fx.js';

const TAU = Math.PI * 2;

export function createGiantLook({doc, metal = {}, ...rest}) {
  const look = createLook({doc, ...rest});
  const iron = new THREE.MeshStandardMaterial({color: 0x2a2624, roughness: .7, metalness: .5});
  let pack = null, last = 0;
  const stackTop = new THREE.Vector3();
  // `chest` is the Giant's chest joint: the barrel stands on it from 0 to 18 points up, 10 points round, its front at +z.
  function buildPack(chest) {
    const group = new THREE.Group();
    const boiler = metal.rust ?? new THREE.MeshStandardMaterial({color: 0x7a5236, roughness: .65, metalness: .5});
    const hot = new THREE.MeshBasicMaterial({color: 0xffa030, toneMapped: false});
    const red = new THREE.MeshStandardMaterial({color: 0xb42a1c, roughness: .6, metalness: .3});
    const hose = new THREE.MeshStandardMaterial({color: 0x1c1a18, roughness: .9});
    const part = (geometry, material, x, y, z) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = true; group.add(mesh); return mesh; };
    part(new THREE.CylinderGeometry(6.6, 6.6, 16, 18), boiler, 0, 9, -12.5);
    part(new THREE.SphereGeometry(6.6, 18, 8, 0, TAU, 0, Math.PI / 2), boiler, 0, 17, -12.5);
    for (const y of [2.5, 9, 15.5]) part(new THREE.TorusGeometry(6.7, .55, 6, 24), iron, 0, y, -12.5).rotation.x = Math.PI / 2;
    part(new THREE.BoxGeometry(7.6, 7.4, 1.4), iron, 0, 6.4, -18.9);
    for (const y of [4.2, 6.4, 8.6]) part(new THREE.BoxGeometry(5.6, .85, .5), hot, 0, y, -19.7);
    part(new THREE.TorusGeometry(2.2, .45, 6, 16), red, -3.6, 14.4, -18.9);
    part(new THREE.CylinderGeometry(.4, .4, 2, 6), iron, -3.6, 14.4, -18.2).rotation.x = Math.PI / 2;
    part(new THREE.CylinderGeometry(1.7, 2.1, 17, 12), iron, 4.2, 27, -13.5);
    part(new THREE.CylinderGeometry(2.4, 2.4, 1.2, 12), boiler, 4.2, 35.4, -13.5);
    part(new THREE.CylinderGeometry(1.2, 1.5, 10, 10), iron, -4.4, 24, -13.5);
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(side * 5, 13, -10), new THREE.Vector3(side * 11, 19.5, -7), new THREE.Vector3(side * 13, 17.5, -2)]);
      part(new THREE.TubeGeometry(curve, 10, .9, 6), hose, 0, 0, 0);
    }
    // The firebox's glow, seen when his back is to the player.
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({map: softDot(doc), color: 0xff7a18, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false}));
    glow.position.set(0, 6.4, -21.5);
    glow.scale.set(20, 20, 1);
    group.add(glow);
    chest.add(group);
    pack = {group, glow};
  }
  return {
    ...look,
    frame(go, events, clock, camera, {chest = null, faceWall = false} = {}) {
      const dt = Math.max(0, Math.min(.1, clock - last));
      last = clock;
      if (chest && !pack) buildPack(chest);
      const giant = go.monsters[0];
      if (pack && giant.state === 'walk') {
        pack.group.updateWorldMatrix(true, false);
        stackTop.set(4.2, 36.5, -13.5).applyMatrix4(pack.group.matrixWorld);
        if (Math.random() < 12 * dt) look.pools.smoke.spawn({x: stackTop.x, y: stackTop.y, z: stackTop.z, vx: 3 + Math.random() * 3, vy: 12 + Math.random() * 6, life: 1.2 + Math.random() * .8, size: [3, 11 + Math.random() * 5],
          colour: [0x2a2428, 0x6a6468], alpha: .55, turn: Math.random() * 6, spin: Math.random() - .5, power: 1.2, fadeIn: .1});
        pack.glow.visible = giant.on !== null && giant.h > 0 && faceWall;
        pack.glow.material.opacity = .5 + .12 * Math.sin(clock * 13);
      }
      look.frame(go, events, clock, camera);
    },
    show(on) { look.show(on); if (pack) pack.group.visible = on; },
    reset() { look.reset(); last = 0; },
  };
}
