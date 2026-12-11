// Junk Giant's look (docs/board/cards/ARCADE-GAMES-LOOK.md; docs/board/looks/arcade-games-look/plan.md): the pieces its
// effects are made of. Pictures painted once on a canvas (a soft light, a tongue of fire, a puff of smoke, a ring, a
// scorch, a beam), and pools of flat or camera-facing sprites, one instanced mesh for each pool, so a street full of
// fires and smoke costs one draw call for each kind. It needs Three.js and a document, and knows nothing of the rules.
// Raider Run keeps a copy of its own (a game imports only from its own folder and the kit).
import * as THREE from 'three';

// A small seeded generator, so every picture is painted the same each time.
export function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

export function paint(doc, width, height, draw, {colour = true, repeat = false} = {}) {
  const canvas = doc.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  if (colour) texture.colorSpace = THREE.SRGBColorSpace;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

// ----- the pictures. Each is white or grey, and its pool tints it.

// A soft round light: bright in the middle, gone at the edge.
export const softDot = doc => paint(doc, 128, 128, (ctx, w) => {
  const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.62)'); g.addColorStop(.6, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, w);
});

// A lit window: a pane of light with soft edges, brightest under the lamp near its top.
export const paneGlow = doc => paint(doc, 128, 128, (ctx, w) => {
  const g = ctx.createRadialGradient(w / 2, w * .3, 0, w / 2, w * .42, w * .66);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.72)'); g.addColorStop(1, 'rgba(255,255,255,.4)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, w);
  // The edges fade: across, then up and down.
  ctx.globalCompositeOperation = 'destination-in';
  for (const [x1, y1] of [[w, 0], [0, w]]) {
    const edge = ctx.createLinearGradient(0, 0, x1, y1);
    edge.addColorStop(0, 'rgba(0,0,0,0)'); edge.addColorStop(.14, 'rgba(0,0,0,1)'); edge.addColorStop(.86, 'rgba(0,0,0,1)'); edge.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = edge; ctx.fillRect(0, 0, w, w);
  }
});

// A tongue of flame: wide and hot at its foot, bending to a thin tip at the top of the picture.
export const tongue = doc => paint(doc, 128, 256, (ctx, w, h) => {
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 44; i++) {
    const t = i / 43, y = h * (.88 - .8 * t), x = w / 2 + Math.sin(t * 3.4) * w * .1 * t, r = w * (.3 * Math.pow(1 - t, .8) + .035);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${.4 * (1 - t * .6)})`); g.addColorStop(.5, `rgba(255,255,255,${.16 * (1 - t * .6)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
});

// A puff: a lumpy cloud built of many soft discs, lit from the upper left, for smoke and dust (tinted dark or pale).
export const puff = (doc, seed = 7) => paint(doc, 256, 256, (ctx, w) => {
  const rand = seeded(seed);
  for (let i = 0; i < 46; i++) {
    const a = rand() * Math.PI * 2, d = Math.pow(rand(), .7) * w * .27, r = w * (.1 + rand() * .15);
    const x = w / 2 + Math.cos(a) * d, y = w / 2 + Math.sin(a) * d, tone = 150 + Math.floor(rand() * 105);
    const g = ctx.createRadialGradient(x - r * .25, y - r * .3, 0, x, y, r);
    g.addColorStop(0, `rgba(${tone},${tone},${tone},.5)`); g.addColorStop(.55, `rgba(${tone - 40},${tone - 40},${tone - 40},.22)`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
});

// A ball of fire: a hot middle, torn tongues at the edge.
export const fireBall = (doc, seed = 3) => paint(doc, 256, 256, (ctx, w) => {
  const rand = seeded(seed);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 60; i++) {
    const a = rand() * Math.PI * 2, d = Math.pow(rand(), .8) * w * .3, r = w * (.05 + rand() * .13) * (1 - d / w);
    const x = w / 2 + Math.cos(a) * d, y = w / 2 + Math.sin(a) * d;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.6);
    g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.4, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
  }
});

// A tracer: a long teardrop, white hot along its middle, its head at the top of the picture.
export const tracer = doc => paint(doc, 64, 256, (ctx, w, h) => {
  const along = ctx.createLinearGradient(0, 0, 0, h);
  along.addColorStop(0, 'rgba(255,255,255,0)'); along.addColorStop(.08, 'rgba(255,255,255,1)'); along.addColorStop(.3, 'rgba(255,255,255,.7)'); along.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = along; ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'destination-in';
  const across = ctx.createLinearGradient(0, 0, w, 0);
  across.addColorStop(0, 'rgba(0,0,0,0)'); across.addColorStop(.3, 'rgba(0,0,0,.25)'); across.addColorStop(.5, 'rgba(0,0,0,1)'); across.addColorStop(.7, 'rgba(0,0,0,.25)'); across.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = across; ctx.fillRect(0, 0, w, h);
});

// A ring of light: thin and bright, soft on both sides.
export const ring = doc => paint(doc, 256, 256, (ctx, w) => {
  const g = ctx.createRadialGradient(w / 2, w / 2, w * .3, w / 2, w / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.72, 'rgba(255,255,255,.25)'); g.addColorStop(.88, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, w);
});

// A gun's flash: a bright middle with four uneven spikes.
export const flare = doc => paint(doc, 128, 128, (ctx, w) => {
  ctx.translate(w / 2, w / 2);
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w * .3);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(-w / 2, -w / 2, w, w);
  for (const [angle, long] of [[0, .5], [Math.PI / 2, .34], [Math.PI, .3], [-Math.PI / 2, .34], [.8, .2], [-.8, .2]]) {
    ctx.save(); ctx.rotate(angle - Math.PI / 2);
    const s = ctx.createLinearGradient(0, 0, w * long, 0);
    s.addColorStop(0, 'rgba(255,255,255,.9)'); s.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = s; ctx.beginPath(); ctx.moveTo(0, -w * .05); ctx.lineTo(w * long, 0); ctx.lineTo(0, w * .05); ctx.fill();
    ctx.restore();
  }
});

// A scorch on the ground: black in the middle, soot thrown out in rays.
export const scorch = (doc, seed = 5) => paint(doc, 256, 256, (ctx, w) => {
  const rand = seeded(seed);
  const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w * .42);
  g.addColorStop(0, 'rgba(8,6,5,.95)'); g.addColorStop(.45, 'rgba(14,10,8,.7)'); g.addColorStop(1, 'rgba(20,14,10,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, w);
  ctx.translate(w / 2, w / 2);
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2, long = w * (.26 + rand() * .22), wide = .05 + rand() * .09;
    const s = ctx.createLinearGradient(0, 0, Math.cos(a) * long, Math.sin(a) * long);
    s.addColorStop(0, 'rgba(10,8,6,.6)'); s.addColorStop(1, 'rgba(10,8,6,0)');
    ctx.fillStyle = s; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - wide) * long, Math.sin(a - wide) * long); ctx.lineTo(Math.cos(a + wide) * long, Math.sin(a + wide) * long); ctx.fill();
  }
});

// A headlamp's pool on the ground: a wedge that widens and fades away from the lamp (the lamp at the bottom).
export const beam = doc => paint(doc, 128, 256, (ctx, w, h) => {
  const along = ctx.createLinearGradient(0, h, 0, 0);
  along.addColorStop(0, 'rgba(255,255,255,.9)'); along.addColorStop(.35, 'rgba(255,255,255,.4)'); along.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = along;
  ctx.beginPath(); ctx.moveTo(w * .42, h); ctx.lineTo(w * .58, h); ctx.lineTo(w * .98, 0); ctx.lineTo(w * .02, 0); ctx.fill();
  ctx.globalCompositeOperation = 'destination-in';
  ctx.filter = 'blur(6px)';
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.moveTo(w * .44, h); ctx.lineTo(w * .56, h); ctx.lineTo(w * .9, h * .06); ctx.lineTo(w * .1, h * .06); ctx.fill();
});

// ----- a pool of sprites: one instanced mesh, each sprite with its own place, size, turn, colour and strength.
// `additive` sprites add their light (fire, shots, sparks); the others cover (smoke, dust, soot, shadow).
// A sprite either faces the camera (the default) or lies flat on the ground (`flat: true` when it is put down).
const UP = new THREE.Vector3(0, 1, 0), FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
export function createPool(scene, texture, {most = 256, additive = false, order = 4, depthTest = true} = {}) {
  const material = new THREE.MeshBasicMaterial({map: texture, transparent: true, depthWrite: false, depthTest, toneMapped: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false});
  // Each sprite's own strength: a number beside its colour (an instanced mesh has a colour for each, and no opacity).
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aStrength;\nvarying float vStrength;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStrength = aStrength;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vStrength;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vStrength;');
  };
  material.customProgramCacheKey = () => 'arcade-look-pool';
  const geometry = new THREE.PlaneGeometry(1, 1);
  const strength = new THREE.InstancedBufferAttribute(new Float32Array(most), 1);
  geometry.setAttribute('aStrength', strength);
  const mesh = new THREE.InstancedMesh(geometry, material, most);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(most * 3).fill(1), 3);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.renderOrder = order;
  scene.add(mesh);
  const live = [], matrix = new THREE.Matrix4(), q = new THREE.Quaternion(), turn = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  const Z = new THREE.Vector3(0, 0, 1);
  let count = 0;
  // Writes one sprite into the mesh for this frame.
  function put(x, y, z, sx, sy, angle, colour, alpha, flat, camera) {
    if (count >= most) return;
    if (flat) q.copy(FLAT).premultiply(turn.setFromAxisAngle(UP, angle));
    else q.copy(camera.quaternion).multiply(turn.setFromAxisAngle(Z, angle));
    mesh.setMatrixAt(count, matrix.compose(p.set(x, y, z), q, s.set(sx, sy, 1)));
    mesh.setColorAt(count, c.set(colour));
    strength.array[count] = alpha;
    count++;
  }
  return {
    mesh, live,
    // A sprite that lives for a while: {x, y, z, vx, vy, vz, life, size: [from, to], turn, spin, colour: [from, to],
    // alpha, fadeIn (share of its life), drag, gravity, flat, wide (width over height), delay}.
    spawn(item) {
      if (live.length >= most) live.shift();
      live.push({vx: 0, vy: 0, vz: 0, turn: 0, spin: 0, alpha: 1, fadeIn: .08, drag: 0, gravity: 0, flat: false, wide: 1, delay: 0, power: 1, ...item, age: 0});
    },
    // Each frame: begin, then `now` for sprites drawn only this frame, then `update` for the ones that live on.
    begin() { count = 0; },
    now(x, y, z, sx, sy, angle, colour, alpha, flat, camera) { put(x, y, z, sx, sy, angle, colour, alpha, flat, camera); },
    // `drift` is how far the ground has moved down the field this frame: everything left behind goes with it.
    update(dt, camera, drift = 0) {
      for (let i = live.length - 1; i >= 0; i--) {
        const item = live[i];
        if (item.delay > 0) { item.delay -= dt; item.z += drift; continue; }
        item.age += dt;
        if (item.age >= item.life) { live.splice(i, 1); continue; }
        const slow = Math.exp(-item.drag * dt);
        item.vx *= slow; item.vy = item.vy * slow - item.gravity * dt; item.vz *= slow;
        item.x += item.vx * dt; item.y += item.vy * dt; item.z += item.vz * dt + drift;
        if (item.floor != null && item.y < item.floor) { item.y = item.floor; item.vy = 0; item.vx = 0; item.vz = 0; }
        const t = item.age / item.life, size = item.size[0] + (item.size[1] - item.size[0]) * (1 - Math.pow(1 - t, 2));
        const fade = Math.min(1, t / item.fadeIn) * Math.pow(1 - t, item.power);
        c.set(item.colour[0]).lerp(tmp.set(item.colour[1]), t);
        put(item.x, item.y, item.z, size * item.wide, size, item.turn + item.spin * item.age, c, item.alpha * fade, item.flat, camera);
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      strength.needsUpdate = true;
    },
    clear() { live.length = 0; mesh.count = count = 0; },
  };
}
const tmp = new THREE.Color();

// ----- thrown pieces: small lit chunks of scrap that fly, land and lie where they fell (one instanced mesh).
export function createChunks(scene, {most = 160} = {}) {
  const material = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .8, metalness: .3, flatShading: true});
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, most);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(most * 3).fill(1), 3);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  const live = [], matrix = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  return {
    mesh,
    spawn(item) { if (live.length >= most) live.shift(); live.push({life: 3.5, floor: .15, rx: Math.random() * 6, ry: Math.random() * 6, ...item, age: 0}); },
    update(dt, drift = 0) {
      let count = 0;
      for (let i = live.length - 1; i >= 0; i--) {
        const item = live[i];
        item.age += dt;
        if (item.age >= item.life) { live.splice(i, 1); continue; }
        item.z += drift;
        if (item.y > item.floor || item.vy > 0) {
          item.vy -= 30 * dt;
          item.x += item.vx * dt; item.y += item.vy * dt; item.z += item.vz * dt;
          item.rx += item.spin * dt; item.ry += item.spin * .7 * dt;
          if (item.y <= item.floor) { item.y = item.floor; if (item.vy < -6) { item.vy *= -.3; item.vx *= .5; item.vz *= .5; item.y += .01; } else item.vy = item.vx = item.vz = 0; }
        }
        const shrink = Math.min(1, (item.life - item.age) / .5);
        mesh.setMatrixAt(count, matrix.compose(p.set(item.x, item.y, item.z), q.setFromEuler(e.set(item.rx, item.ry, 0)), s.set(item.w * shrink, item.h * shrink, item.d * shrink)));
        mesh.setColorAt(count++, c.set(item.colour));
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    },
    clear() { live.length = 0; mesh.count = 0; },
  };
}

// ----- noise that tiles: its left edge meets its right and its top its bottom, for ground painted on a canvas that
// repeats. `cells` is how many lattice squares cross the tile.
export function tiledNoise(seed) {
  const table = new Float32Array(4096), rand = seeded(seed);
  for (let i = 0; i < 4096; i++) table[i] = rand();
  const wrap = (n, cells) => ((n % cells) + cells) % cells;
  const at = (x, y, cx, cy) => table[(wrap(x, cx) * 73 + wrap(y, cy) * 157 + cx * 131 + cy * 17) & 4095];
  const smooth = t => t * t * (3 - 2 * t);
  // u and v from 0 to 1 across the tile; `cx` lattice squares cross it and `cy` go down it (so a pattern can be
  // stretched one way and still meet itself at the edges).
  const value = (u, v, cx, cy = cx) => {
    const x = u * cx, y = v * cy, x0 = Math.floor(x), y0 = Math.floor(y), fx = smooth(x - x0), fy = smooth(y - y0);
    const a = at(x0, y0, cx, cy), b = at(x0 + 1, y0, cx, cy), c = at(x0, y0 + 1, cx, cy), d = at(x0 + 1, y0 + 1, cx, cy);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
  return {
    value,
    // Several sizes of it laid over each other, from 0 to 1.
    cloud(u, v, cx, cy = cx, octaves = 4) {
      let sum = 0, weight = 0, w = 1;
      for (let i = 0; i < octaves; i++) { sum += value(u, v, cx << i, cy << i) * w; weight += w; w *= .5; }
      return sum / weight;
    },
    // Cells with walls between them (dried mud, salt crust, a cracked lava skin): returns how far the point is from the
    // nearest wall, 0 on the wall, and a number that names the cell.
    cells(u, v, cx, cy = cx) {
      const x = u * cx, y = v * cy, x0 = Math.floor(x), y0 = Math.floor(y);
      let first = 9, second = 9, name = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const px = x0 + i, py = y0 + j, qx = px + .15 + at(px, py, cx, cy) * .7, qy = py + .15 + at(px + 17, py + 5, cx, cy) * .7;
        const d = Math.hypot(qx - x, qy - y);
        if (d < first) { second = first; first = d; name = at(px + 3, py + 11, cx, cy); } else if (d < second) second = d;
      }
      return {edge: second - first, name};
    },
  };
}
