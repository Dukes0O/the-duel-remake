// Junk Giant's flying bits (docs/board/cards/ARCADE-JUNK-GIANT.md, "Damage you can see"): glass that breaks out of a
// window in pieces, chunks of wall and scrap, dust and smoke that billow and fade, sparks and flashes. Each kind is one
// instanced mesh with a fixed number of slots, so a building coming down costs no more draw calls than a quiet street.
// Everything moves by the go's clock, so it all holds still while the cabinet pauses the game.
import * as THREE from 'three';
import {featherTexture, puffTexture, sparkTexture} from './textures.js';

const GRAVITY = 260;

// A billboard that fades: puffs of dust or smoke, and additive sparks.
function billboardMaterial(map, additive) {
  return new THREE.ShaderMaterial({
    uniforms: {map: {value: map}},
    vertexShader: `
      attribute float alpha;
      varying vec2 vUv; varying float vAlpha; varying vec3 vColour;
      void main() {
        vUv = uv; vAlpha = alpha;
        #ifdef USE_INSTANCING_COLOR
          vColour = instanceColor;
        #else
          vColour = vec3(1.0);
        #endif
        vec4 centre = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float size = length(instanceMatrix[0].xyz);
        float turn = atan(instanceMatrix[0].y, instanceMatrix[0].x);
        vec2 corner = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * position.xy * size;
        gl_Position = projectionMatrix * (centre + vec4(corner, 0.0, 0.0));
      }`,
    fragmentShader: `
      uniform sampler2D map;
      varying vec2 vUv; varying float vAlpha; varying vec3 vColour;
      void main() {
        vec4 texel = texture2D(map, vUv);
        gl_FragColor = vec4(vColour * texel.rgb, texel.a * vAlpha);
        if (gl_FragColor.a < 0.004) discard;
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}

function pool(geometry, material, size, billboard = false) {
  const mesh = new THREE.InstancedMesh(geometry, material, size);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(size * 3).fill(1), 3);
  if (billboard) mesh.geometry.setAttribute('alpha', new THREE.InstancedBufferAttribute(new Float32Array(size), 1));
  mesh.castShadow = !billboard;
  const items = [];
  return {mesh, items, size, billboard};
}

export function createEffects(scene, assets) {
  const glass = new THREE.MeshStandardMaterial({color: 0xcfe2ea, roughness: .1, metalness: .4, transparent: true, opacity: .85,
    side: THREE.DoubleSide, emissive: 0x30505a, emissiveIntensity: .4});
  const shardGeometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-.9, -.6, 0), new THREE.Vector3(1, -.4, 0),
    new THREE.Vector3(-.1, 1.1, 0)]);
  shardGeometry.computeVertexNormals();
  shardGeometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, .5, 1], 2));
  const chunkMaterial = (assets.material('rusted-steel') ?? new THREE.MeshStandardMaterial({color: 0x7a4a30})).clone();
  const kinds = {
    shard: pool(shardGeometry, glass, 700),
    chunk: pool(new THREE.BoxGeometry(1, 1, 1), chunkMaterial, 420),
    feather: pool(new THREE.PlaneGeometry(1.6, 3.4), new THREE.MeshStandardMaterial({map: featherTexture(), alphaTest: .45,
      side: THREE.DoubleSide, color: 0x9a5a2c}), 160),
    puff: pool(new THREE.PlaneGeometry(1, 1), billboardMaterial(puffTexture(), false), 520, true),
    spark: pool(new THREE.PlaneGeometry(1, 1), billboardMaterial(sparkTexture(), true), 260, true),
  };
  for (const kind of Object.values(kinds)) scene.add(kind.mesh);
  kinds.puff.mesh.renderOrder = 5;
  kinds.spark.mesh.renderOrder = 6;

  let now = 0;
  const colour = new THREE.Color();
  function add(kind, item) {
    const list = kinds[kind];
    if (list.items.length >= list.size) list.items.shift();
    item.born = now;
    item.spin ??= new THREE.Vector3();
    item.turn ??= new THREE.Euler();
    list.items.push(item);
  }
  const rand = (low, high) => low + Math.random() * (high - low);

  const api = {
    // Glass breaking out of a window: pieces fly out of the face and fall to the street.
    shatter(x, y, z, count = 16, dir = 0) {
      for (let i = 0; i < count; i++) add('shard', {x: x + rand(-3, 3), y: y + rand(-3, 3), z: z + rand(0, 1), vx: rand(-25, 25) + dir * 30,
        vy: rand(-5, 45), vz: rand(20, 70), size: rand(.5, 1.5), life: rand(1.2, 2.2), spin: new THREE.Vector3(rand(-12, 12), rand(-12, 12), rand(-12, 12)), bounce: true});
    },
    // Lumps of wall or scrap, tumbling.
    debris(x, y, z, count, {spread = 6, up = 40, out = 30, size = [1, 3], tint = 0xffffff, life = [1.4, 2.6]} = {}) {
      for (let i = 0; i < count; i++) add('chunk', {x: x + rand(-spread, spread), y: y + rand(-spread / 2, spread / 2), z: z + rand(-1, 2),
        vx: rand(-out, out), vy: rand(up * .2, up), vz: rand(out * .3, out), size: rand(size[0], size[1]), life: rand(life[0], life[1]),
        stretch: [rand(.6, 1.6), rand(.3, 1), rand(.6, 1.4)], tint, spin: new THREE.Vector3(rand(-8, 8), rand(-8, 8), rand(-8, 8)), bounce: true});
    },
    // Dust or smoke: a soft puff that grows, rises and fades.
    puff(x, y, z, {count = 4, size = 10, grow = 1.8, life = 2, rise = 8, spread = 4, tint = 0xc8b8a0, alpha = .7, drift = 0} = {}) {
      for (let i = 0; i < count; i++) add('puff', {x: x + rand(-spread, spread), y: y + rand(-spread / 2, spread / 2), z: z + rand(0, 4),
        vx: rand(-4, 4) + drift, vy: rise * rand(.5, 1.3), vz: rand(-1, 3), size: size * rand(.7, 1.2), grow, life: life * rand(.7, 1.3),
        tint, alpha, roll: rand(0, 6.28)});
    },
    // Sparks and flashes: bright, quick, added light.
    spark(x, y, z, {count = 6, size = 3, speed = 40, life = .35, tint = 0xffc070} = {}) {
      for (let i = 0; i < count; i++) add('spark', {x, y, z, vx: rand(-speed, speed), vy: rand(-speed * .3, speed), vz: rand(0, speed * .5),
        size: size * rand(.6, 1.3), grow: .3, life: life * rand(.6, 1.2), tint, alpha: 1, roll: rand(0, 6.28), fall: true});
    },
    flash(x, y, z, size = 8, tint = 0xffe0a0) { add('spark', {x, y, z, vx: 0, vy: 0, vz: 0, size, grow: .6, life: .12, tint, alpha: 1, roll: rand(0, 6.28)}); },
    feathers(x, y, z, count = 20) {
      for (let i = 0; i < count; i++) add('feather', {x: x + rand(-8, 8), y: y + rand(-6, 10), z: z + rand(-2, 4), vx: rand(-30, 30), vy: rand(10, 50),
        vz: rand(0, 25), size: rand(.8, 1.4), life: rand(2, 3.4), drag: true, spin: new THREE.Vector3(rand(-4, 4), rand(-4, 4), rand(-4, 4))});
    },
    // A fireball: flame, then smoke rising off it.
    blast(x, y, z, size = 12) {
      api.spark(x, y, z, {count: 14, size: size * .6, speed: size * 5, life: .5, tint: 0xffa040});
      api.flash(x, y, z, size * 1.6, 0xfff0c0);
      api.puff(x, y, z, {count: 7, size: size, grow: 2.2, life: 2.6, rise: 14, spread: size * .4, tint: 0x3a3230, alpha: .8});
    },
    // Move everything on to the go's clock, and lay the slots out for the frame. `camera` turns nothing here: the
    // billboards face the camera in their own shader.
    update(clock) {
      // A new go starts its clock again: what was flying in the last one is gone.
      if (clock < now - .001) for (const list of Object.values(kinds)) list.items = [];
      const dt = Math.max(0, Math.min(.1, clock - now));
      now = clock;
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
      for (const list of Object.values(kinds)) {
        list.items = list.items.filter(item => now - item.born < item.life);
        const alpha = list.billboard ? list.mesh.geometry.attributes.alpha : null;
        list.items.forEach((item, i) => {
          const age = (now - item.born) / item.life;
          if (dt > 0) {
            if (list.billboard) {
              item.x += item.vx * dt; item.y += item.vy * dt; item.z += item.vz * dt;
              item.vx *= 1 - dt * 1.2; item.vy *= 1 - dt * (item.fall ? 0 : 1.2);
              if (item.fall) item.vy -= GRAVITY * .4 * dt;
            } else {
              item.vy -= GRAVITY * (item.drag ? .08 : 1) * dt;
              if (item.drag) { item.vx *= 1 - dt * 1.5; item.vz *= 1 - dt * 1.5; item.vy = Math.max(item.vy, -14); }
              item.x += item.vx * dt; item.y += item.vy * dt; item.z += item.vz * dt;
              if (item.bounce && item.y < item.size * .3) { item.y = item.size * .3; item.vy = Math.abs(item.vy) * .25; item.vx *= .5; item.vz *= .5; item.spin.multiplyScalar(.5); }
              item.turn.x += item.spin.x * dt; item.turn.y += item.spin.y * dt; item.turn.z += item.spin.z * dt;
            }
          }
          if (list.billboard) {
            const size = item.size * (1 + item.grow * age);
            q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), item.roll + age * .6);
            list.mesh.setMatrixAt(i, m.compose(p.set(item.x, item.y, item.z), q, s.set(size, size, size)));
            alpha.setX(i, item.alpha * Math.min(1, age * 8) * (1 - age) * (1 - age * .3));
          } else {
            q.setFromEuler(item.turn);
            const shrink = age > .8 ? 1 - (age - .8) / .2 : 1;
            const [a, b, c] = item.stretch ?? [1, 1, 1];
            list.mesh.setMatrixAt(i, m.compose(p.set(item.x, item.y, item.z), q, s.set(item.size * a * shrink, item.size * b * shrink, item.size * c * shrink)));
          }
          list.mesh.setColorAt(i, colour.set(item.tint ?? 0xffffff));
        });
        list.mesh.count = list.items.length;
        list.mesh.instanceMatrix.needsUpdate = true;
        if (list.mesh.instanceColor) list.mesh.instanceColor.needsUpdate = true;
        if (alpha) alpha.needsUpdate = true;
      }
    },
    get busy() { return Object.values(kinds).reduce((sum, list) => sum + list.items.length, 0); },
  };
  return api;
}
