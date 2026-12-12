// Raider Run's ground (docs/board/cards/ARCADE-GAMES-LOOK.md; docs/board/looks/arcade-games-look/plan.md).
// Each of the four lands is painted once in code on a canvas that repeats down the field: 256 metres across (wider than
// the window shows) and 256 metres of scroll, about 24 seconds before it comes round. A land is first worked out
// square by square from noise that tiles (its heights, and a colour from its height), shaded as if the sun stood to the
// upper left, and then drawn over with its own marks: cobbles and driftwood in the Wash, cracked crust and tyre tracks
// on the salt, glowing cracks in the Everburn's black crust, and the Dead Mall road's old asphalt and paint.
// The game's own photographed ground stays as the fine grain over it. Banks rise at the field's sides as real shapes,
// so they throw shadows and slide past. Nothing here reads the rules.
import * as THREE from 'three';
import {seeded, tiledNoise} from './look-fx.js';

export const SPAN = 256;           // metres the painted land covers, across and along
const BASE = 1024, FULL = 2048;    // the worked-out picture, and the one drawn over it
const mix = (a, b, t) => a + (b - a) * t;
const step = (lo, hi, x) => { const t = Math.min(1, Math.max(0, (x - lo) / (hi - lo))); return t * t * (3 - 2 * t); };
const ramp = (stops, t) => {
  t = Math.min(1, Math.max(0, t)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(t)), f = t - i, a = stops[i], b = stops[i + 1];
  return [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)];
};
const TAU = Math.PI * 2;

// What each land is: `at(u, v, n)` gives a square's height (0 to 1), colour and glow; `marks(ctx, tools)` draws over it.
// `edge` is how far from the field's middle (metres) the land turns to its bank, and `bank` the bank's shape.
const LANDS = {
  wash: {
    seed: 11, photo: 'pebbles', grain: .5, dust: 0xc8b494, sun: 0xffe6c0, sunPower: 2.9, sky: 0xdfe8ff, floor: 0x8a7458, haze: 0xb8a890, relief: 1.1,
    bank: {high: 7.5, rise: 7, rough: 2.6, earth: [138, 112, 86]},
    at(u, v, n) {
      const warp = (n.cloud(u, v, 3, 3, 2) - .5) * .1;
      const braid = Math.abs(n.cloud(u + warp, v, 5, 2, 3) - .5) * 2, bed = step(.02, .34, braid);
      const big = n.cloud(u, v, 4, 4, 4), bars = step(.5, .72, n.cloud(u + warp * .5, v, 9, 3, 3));
      const t = bed * .55 + big * .25 + bars * .3;
      const colour = ramp([[118, 104, 90], [146, 128, 106], [182, 160, 128], [206, 184, 148], [228, 210, 174]], t);
      return {high: bed * .5 + bars * .35 + big * .3, colour, wet: 1 - bed};
    },
    *marks(ctx, {rand, noise, px, track}) {
      // Cobbles, thick in the channels and thin on the bars: each a small stone with a lit side and its own shadow.
      for (let i = 0; i < 5200; i++) {
        if (!(i & 31)) yield;
        const u = rand(), v = rand(), here = LANDS.wash.at(u, v, noise);
        if (rand() > here.wet * .9 + .08) continue;
        const r = px(.12 + rand() * rand() * .5), x = u * FULL, y = v * FULL, tone = 70 + rand() * 110;
        ctx.fillStyle = 'rgba(20,14,10,.4)'; ctx.beginPath(); ctx.ellipse(x + r * .5, y + r * .5, r * 1.1, r * .8, rand() * 3, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgb(${tone + 14},${tone + 4},${tone - 8})`; ctx.beginPath(); ctx.ellipse(x, y, r, r * (.6 + rand() * .3), rand() * 3, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,244,220,.28)'; ctx.beginPath(); ctx.ellipse(x - r * .3, y - r * .3, r * .5, r * .3, 0, 0, TAU); ctx.fill();
      }
      // Driftwood left by the last flood, lying the way the water ran.
      for (let i = 0; i < 70; i++) {
        if (!(i & 31)) yield;
        const x = rand() * FULL, y = rand() * FULL, long = px(1.5 + rand() * 4), a = Math.PI / 2 + (rand() - .5) * .9;
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(24,16,10,.45)'; ctx.lineWidth = px(.28); ctx.beginPath(); ctx.moveTo(x + 3, y + 3); ctx.lineTo(x + 3 + Math.cos(a) * long, y + 3 + Math.sin(a) * long); ctx.stroke();
        ctx.strokeStyle = `rgb(${170 + rand() * 40},${156 + rand() * 30},${130 + rand() * 20})`; ctx.lineWidth = px(.2); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long); ctx.stroke();
      }
      track(-22, 'rgba(60,46,34,.22)', 2.1); track(31, 'rgba(60,46,34,.18)', 2.1);
    },
  },
  salt: {
    seed: 23, photo: 'salt', grain: .35, dust: 0xf0ece2, sun: 0xfff6e4, sunPower: 2.7, sky: 0xcfe2ff, floor: 0xb0a898, haze: 0xdcd6c8, relief: 1.6,
    bank: {high: 2.2, rise: 14, rough: 1.2},
    at(u, v, n) {
      // The crust's plates: their walls wander (the point is pushed about before its plate is found), thin and pale.
      const pu = u + (n.cloud(u, v, 9, 9, 2) - .5) * .03, pv = v + (n.cloud(u + .5, v, 9, 9, 2) - .5) * .03;
      const cell = n.cells(pu, pv, 34, 34), big = n.cloud(u, v, 3, 3, 4), wet = step(.5, .74, big);
      // No two plates alike: some have a strong raised edge and some hardly any, and about one in three is shattered
      // into small pieces by finer cracks.
      const shattered = step(.62, .7, cell.name), fine = shattered > 0 ? 1 - step(0, .06, n.cells(pu, pv, 96, 96).edge) : 0;
      const ridge = (1 - step(0, .1, cell.edge)) * (1 - wet * .85) * (.45 + cell.name * .9);
      const crack = Math.max(1 - step(0, .02, cell.edge), fine * shattered * .8) * (1 - wet);
      const stain = step(.5, .8, n.cloud(u + .37, v + .11, 6, 6, 3));
      let colour = [230 + cell.name * 6, 224 + cell.name * 6, 210 + cell.name * 7];
      colour = colour.map((c, i) => mix(c, [224, 200, 170][i], stain * .4));
      colour = colour.map((c, i) => mix(c, [186, 198, 204][i], wet * .7));
      colour = colour.map((c, i) => mix(c, [250, 248, 242][i], ridge * .7));
      colour = colour.map((c, i) => mix(c, [196, 186, 172][i], crack * .5));
      return {high: ridge * .3 + (1 - wet) * .2 + n.cloud(u, v, 12, 12, 2) * .25, colour, wet};
    },
    *marks(ctx, {rand, px, track}) {
      // Tyre tracks stay for years on salt: dark pairs wandering down the flat.
      for (const [x, alpha] of [[-40, .3], [-9, .38], [18, .26], [47, .32], [5, .2]]) track(x, `rgba(120,104,88,${alpha})`, 1.9, .5);
      // Lumps of salt broken out of the crust, with hard little shadows.
      for (let i = 0; i < 900; i++) {
        if (!(i & 31)) yield;
        const x = rand() * FULL, y = rand() * FULL, r = px(.1 + rand() * .3);
        ctx.fillStyle = 'rgba(90,96,110,.4)'; ctx.fillRect(x + r * .4, y + r * .4, r * 1.6, r * 1.3);
        ctx.fillStyle = '#fffdf6'; ctx.fillRect(x, y, r * 1.5, r * 1.2);
      }
    },
  },
  ash: {
    seed: 37, photo: 'hardpan', grain: .45, dust: 0x4a4440, sun: 0xffa470, sunPower: 2.2, sky: 0x8a7a8a, floor: 0x3a2a24, haze: 0x3a2c28, relief: 3,
    bank: {high: 6, rise: 9, rough: 3.4, earth: [38, 32, 30]}, glow: 1.25,
    at(u, v, n) {
      // The crust's cracks wander, open only where the ground is hot, and glow a deep red: never as bright as a shot.
      const pu = u + (n.cloud(u, v, 7, 7, 3) - .5) * .09, pv = v + (n.cloud(u + .5, v, 7, 7, 3) - .5) * .09;
      const cell = n.cells(pu, pv, 9, 9), heat = n.cloud(u, v, 5, 5, 3), hot = step(.5, .6, heat) * (.5 + .5 * n.cloud(u, v, 30, 30, 2));
      const core = (1 - step(0, .022, cell.edge)) * hot, rim = (1 - step(0, .12, cell.edge)) * hot;
      const drift = step(.5, .7, n.cloud(u, v, 14, 3, 4) * .6 + n.cloud(u, v, 3, 3, 2) * .4) * (1 - rim);
      const grit = n.cloud(u, v, 40, 40, 2);
      let colour = [44 + grit * 22 + cell.name * 8, 38 + grit * 18 + cell.name * 6, 36 + grit * 16 + cell.name * 6];
      colour = colour.map((c, i) => mix(c, [126, 118, 114][i], drift * .8));
      colour = colour.map((c, i) => mix(c, [84, 22, 10][i], rim * .75));
      colour = colour.map((c, i) => mix(c, [226, 84, 22][i], core));
      return {high: .5 + drift * .35 + grit * .15 - rim * .4, colour, glow: [core * .8 + rim * .16, core * .24 + rim * .02, core * .03]};
    },
    *marks(ctx, {rand, px, glow}) {
      // Burnt stumps: a black stub, soot round it, a fan of pale ash downwind.
      for (let i = 0; i < 80; i++) {
        if (!(i & 31)) yield;
        const x = rand() * FULL, y = rand() * FULL, r = px(.5 + rand() * .9);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
        g.addColorStop(0, 'rgba(6,4,4,.85)'); g.addColorStop(1, 'rgba(6,4,4,0)');
        ctx.fillStyle = g; ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
        ctx.fillStyle = '#0c0a0a'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(90,80,74,.8)'; ctx.beginPath(); ctx.arc(x - r * .25, y - r * .25, r * .45, 0, TAU); ctx.fill();
      }
      // Loose embers on the crust: bright specks, on the picture and in its glow.
      for (let i = 0; i < 320; i++) {
        if (!(i & 31)) yield;
        const x = rand() * FULL, y = rand() * FULL, r = px(.05 + rand() * .07), hot = rand();
        for (const c of [ctx, glow]) { c.fillStyle = hot > .7 ? '#c8601c' : '#8a2a0c'; c.beginPath(); c.arc(c === glow ? x / 2 : x, c === glow ? y / 2 : y, c === glow ? Math.max(1, r / 2) : r, 0, TAU); c.fill(); }
      }
    },
  },
  road: {
    seed: 41, photo: 'hardpan', grain: .45, dust: 0xc89a6a, sun: 0xffe8c8, sunPower: 2.8, sky: 0xdfe8ff, floor: 0x9a7450, haze: 0xc8a888, relief: 2.4,
    bank: {high: 4, rise: 18, rough: 1.6},
    half: 13,
    at(u, v, n) {
      const x = Math.abs(u - .5) * SPAN, big = n.cloud(u, v, 4, 4, 4);
      const ripple = (Math.sin((v * 150 + n.cloud(u, v, 6, 6, 2) * 9) * TAU) * .5 + .5) * step(.5, .72, n.cloud(u + .2, v, 5, 5, 3));
      const sand = ramp([[142, 98, 62], [178, 130, 84], [204, 158, 106], [222, 182, 128]], big * .9 + ripple * .05);
      // The old road: its edge eaten by sand, the sand drifted across it in tongues.
      const eaten = (n.cloud(u < .5 ? .2 : .7, v, 2, 24, 3) - .5) * 7, edge = LANDS.road.half + eaten;
      const on = 1 - step(edge - 1.2, edge + .6, x), tongue = step(.56, .72, n.cloud(u, v, 5, 9, 4)) * .85;
      const patch = n.cells(u, v, 34, 34), slab = n.cells(u, v, 60, 60);
      const grit = n.value(u, v, 512, 512);
      let tar = [78 + grit * 16, 74 + grit * 14, 72 + grit * 12];
      if (patch.name > .78) tar = tar.map(c => c * .74);
      if (slab.edge < .03) tar = tar.map(c => c * .55);
      const cover = on * (1 - tongue);
      const colour = sand.map((c, i) => mix(c, tar[i], cover));
      return {high: mix(big * .9 + ripple * .02, .42, on) + tongue * on * .12, colour, on: cover};
    },
    *marks(ctx, {rand, noise, px, track}) {
      const X = m => (m / SPAN + .5) * FULL, worn = (x, y) => LANDS.road.at(x / FULL, y / FULL, noise).on;
      // The paint: a double yellow line down the middle and white dashes for the lanes, worn through and sanded over.
      const stripe = (m, colour, dash) => {
        for (let y = 0; y < FULL; y += px(.5)) {
          if (dash && Math.floor(y / px(3)) % 3 === 2) continue;
          const keep = worn(X(m), y);
          if (keep < .5 || rand() < .22) continue;
          ctx.fillStyle = colour; ctx.globalAlpha = .35 + rand() * .45;
          ctx.fillRect(X(m) - px(.09), y, px(.18), px(.5) + 1);
        }
        ctx.globalAlpha = 1;
      };
      for (const [m, colour, dash] of [[-.22, '#d8b040', false], [.22, '#d8b040', false], [-6.4, '#e8e2d2', true], [6.4, '#e8e2d2', true],
        [-11.6, '#e8e2d2', false], [11.6, '#e8e2d2', false]]) { stripe(m, colour, dash); yield; }
      // Oil, skid marks and holes.
      for (let i = 0; i < 60; i++) {
        if (!(i & 31)) yield;
        const x = X((rand() - .5) * 22), y = rand() * FULL;
        if (worn(x, y) < .6) continue;
        const r = px(.4 + rand() * 1.2), g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(16,14,14,.6)'); g.addColorStop(1, 'rgba(16,14,14,0)');
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      ctx.lineCap = 'round';
      for (let i = 0; i < 26; i++) {
        if (!(i & 31)) yield;
        const x = X((rand() - .5) * 20), y = rand() * FULL, long = px(4 + rand() * 9), lean = (rand() - .5) * px(3);
        ctx.strokeStyle = 'rgba(18,16,16,.3)'; ctx.lineWidth = px(.26);
        for (const gap of [0, px(1.7)]) { ctx.beginPath(); ctx.moveTo(x + gap, y); ctx.quadraticCurveTo(x + gap + lean, y + long / 2, x + gap + lean * 2.2, y + long); ctx.stroke(); }
      }
      for (let i = 0; i < 22; i++) {
        if (!(i & 31)) yield;
        const x = X((rand() - .5) * 22), y = rand() * FULL, r = px(.4 + rand() * .7);
        ctx.fillStyle = 'rgba(190,150,104,.85)'; ctx.beginPath(); ctx.ellipse(x - 1, y - 1, r * 1.15, r * .85, rand() * 3, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(26,20,16,.9)'; ctx.beginPath(); ctx.ellipse(x + 1, y + 1, r, r * .7, rand() * 3, 0, TAU); ctx.fill();
      }
      // Ruts in the sand beside the road, where the convoys leave it.
      track(-30, 'rgba(84,54,30,.3)', 2.2); track(26, 'rgba(84,54,30,.26)', 2.2); track(-52, 'rgba(84,54,30,.2)', 2.2);
    },
  },
};
export const LAND_NAMES = Object.keys(LANDS);
export const landLook = name => LANDS[name];

// Paints a land: its picture, and its glow where it has one. A land takes about two seconds to paint, so it is painted
// in small pieces: the function stops after every few hundred squares and whoever runs it decides when it goes on.
// The first land is painted through before a go opens; the others a little in each frame after that (createGround's
// `work`), long before their stages come.
function* paintLand(doc, name) {
  const land = LANDS[name], noise = tiledNoise(land.seed), rand = seeded(land.seed * 7919);
  const high = new Float32Array(BASE * BASE), base = doc.createElement('canvas'), glowCanvas = doc.createElement('canvas');
  base.width = base.height = glowCanvas.width = glowCanvas.height = BASE;
  const bctx = base.getContext('2d'), image = bctx.createImageData(BASE, BASE), data = image.data;
  const gctx = glowCanvas.getContext('2d'), glowImage = gctx.createImageData(BASE, BASE), glowData = glowImage.data;
  for (let y = 0; y < BASE; y++) for (let x = 0; x < BASE; x++) {
    const u = x / BASE, v = y / BASE, here = land.at(u, v, noise), i = y * BASE + x;
    // Beyond the field's edge the land turns to its bank: the bank's own earth, in rough layers.
    if (land.bank.earth) {
      const out = step(74, 82, Math.abs(u - .5) * SPAN + (noise.cloud(u, v, 2, 9, 2) - .5) * 8);
      if (out > 0) { const layer = .82 + noise.cloud(u, v, 24, 3, 3) * .36;
        here.colour = here.colour.map((c, k) => mix(c, land.bank.earth[k] * layer, out));
        if (here.glow) here.glow = here.glow.map(g => g * (1 - out)); }
    }
    high[i] = here.high;
    data[i * 4] = here.colour[0]; data[i * 4 + 1] = here.colour[1]; data[i * 4 + 2] = here.colour[2]; data[i * 4 + 3] = 255;
    const g = here.glow;
    glowData[i * 4] = g ? Math.min(255, g[0] * 255) : 0; glowData[i * 4 + 1] = g ? Math.min(255, g[1] * 255) : 0; glowData[i * 4 + 2] = g ? Math.min(255, g[2] * 255) : 0; glowData[i * 4 + 3] = 255;
    if ((i & 255) === 255) yield;
  }
  // The sun stands to the upper left: a slope that faces it is lit and one that faces away is in shade.
  for (let y = 0; y < BASE; y++) for (let x = 0; x < BASE; x++) {
    const i = y * BASE + x, left = high[y * BASE + ((x + BASE - 1) % BASE)], right = high[y * BASE + ((x + 1) % BASE)];
    const up = high[((y + BASE - 1) % BASE) * BASE + x], down = high[((y + 1) % BASE) * BASE + x];
    const shade = Math.min(1.45, Math.max(.62, 1 + ((right - left) * .7 + (down - up) * .7) * land.relief * 6));
    data[i * 4] = Math.min(255, data[i * 4] * shade); data[i * 4 + 1] = Math.min(255, data[i * 4 + 1] * shade); data[i * 4 + 2] = Math.min(255, data[i * 4 + 2] * shade);
    if ((i & 16383) === 16383) yield;
  }
  bctx.putImageData(image, 0, 0);
  yield;
  gctx.putImageData(glowImage, 0, 0);
  yield;
  const canvas = doc.createElement('canvas');
  canvas.width = canvas.height = FULL;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(base, 0, 0, FULL, FULL);
  yield;
  const px = metres => metres / SPAN * FULL;
  // A pair of tyre tracks wandering down the land at `x` metres from its middle; it meets itself at the edges.
  const track = (x, colour, gauge, sway = 1) => {
    const a = (2 + rand() * 4) * sway, b = (1 + rand() * 2) * sway, p1 = rand() * TAU, p2 = rand() * TAU;
    ctx.strokeStyle = colour; ctx.lineWidth = px(.34); ctx.lineCap = 'round';
    for (const side of [-gauge / 2, gauge / 2]) {
      ctx.beginPath();
      for (let y = -8; y <= FULL + 8; y += 8) {
        const v = y / FULL, at = (x + side + a * Math.sin(v * TAU * 2 + p1) + b * Math.sin(v * TAU * 5 + p2)) / SPAN + .5;
        ctx.lineTo(at * FULL, y);
      }
      ctx.stroke();
    }
  };
  yield* land.marks(ctx, {rand, noise, px, track, glow: gctx});
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.wrapS = picture.wrapT = THREE.RepeatWrapping;
  picture.anisotropy = 8;
  const glow = new THREE.CanvasTexture(glowCanvas);
  glow.colorSpace = THREE.SRGBColorSpace;
  glow.wrapS = glow.wrapT = THREE.RepeatWrapping;
  return {picture, glow};
}

// How bright a photographed ground is on the whole, so its grain can be laid over the painted land without changing
// the land's own brightness.
function meanLight(doc, texture) {
  const canvas = doc.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  ctx.drawImage(texture.image, 0, 0, 32, 32);
  const data = ctx.getImageData(0, 0, 32, 32).data;
  let sum = 0;
  const linear = c => Math.pow(c / 255, 2.2);
  for (let i = 0; i < data.length; i += 4) sum += linear(data[i]) * .299 + linear(data[i + 1]) * .587 + linear(data[i + 2]) * .114;
  return sum / (data.length / 4);
}

// The ground and its banks. `photo(name)` gives the game's own photographed ground (a texture that repeats).
export function createGround(scene, doc, photo) {
  const uniforms = {uLookLand: {value: null}, uLookGlow: {value: null}, uLookScroll: {value: 0}, uLookGrain: {value: .2}, uLookGrainAmount: {value: .5},
    uLookGlowPower: {value: 0}};
  const material = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 1, metalness: 0});
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLookWorld;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLookWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLookWorld;\nuniform sampler2D uLookLand;\nuniform sampler2D uLookGlow;\nuniform float uLookScroll;\nuniform float uLookGrain;\nuniform float uLookGrainAmount;\nuniform float uLookGlowPower;')
      .replace('#include <map_fragment>', `
        vec2 lookUv = vec2(vLookWorld.x / ${SPAN}.0 + 0.5, -(vLookWorld.z - uLookScroll) / ${SPAN}.0);
        vec3 lookLand = texture2D(uLookLand, lookUv).rgb;
        #ifdef USE_MAP
          vec3 lookPhoto = texture2D(map, vMapUv).rgb;
          float lookGrain = dot(lookPhoto, vec3(0.299, 0.587, 0.114)) / uLookGrain;
          lookLand *= mix(1.0, clamp(lookGrain, 0.3, 1.9), uLookGrainAmount);
        #endif
        diffuseColor.rgb = lookLand;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += texture2D(uLookGlow, lookUv).rgb * uLookGlowPower;');
  };
  material.customProgramCacheKey = () => 'arcade-look-ground';
  const WIDE = 520, DEEP = 300;
  const flat = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, DEEP).rotateX(-Math.PI / 2), material);
  flat.position.z = -40;
  flat.receiveShadow = true;
  const group = new THREE.Group();
  group.add(flat);
  scene.add(group);

  const painted = new Map(), jobs = new Map(), banks = new Map();
  let current = null, halfWidth = 72;
  // A bank: a strip of ground beside the field that rises to a rough top, two lengths of the painted land long, so it
  // can slide past and come round with no seam. Its shape meets itself every SPAN metres.
  function bankShape(name, side) {
    const {high, rise, rough} = LANDS[name].bank, rows = SPAN * 2 / 2, out = [0, 1.5, rise * .35, rise * .7, rise, rise + 6, rise + 22, rise + 60, rise + 150];
    const positions = [], index = [];
    const wave = (z, k, phase) => Math.sin(z / SPAN * TAU * k + phase);
    for (let r = 0; r <= rows; r++) {
      const z = r * 2 - SPAN;
      const inset = 2.5 * wave(z, 2, 1 + side) + 1.6 * wave(z, 5, 2.4 * side) + .9 * wave(z, 11, .5);
      const top = high * (1 + .32 * wave(z, 3, 2 + side) + .2 * wave(z, 7, 4) + .1 * wave(z, 17, 1));
      out.forEach((d, c) => {
        const share = step(0, rise, d), lump = rough * (wave(z + d * 3, 9, c * 1.7) * .25 + wave(z, 23, c) * .12) * share;
        const x = side * (halfWidth + 7 + inset + d);
        positions.push(x, d === 0 ? -.3 : share * top + lump + (d > rise ? Math.min(3, (d - rise) * .05) : 0), z);
      });
    }
    const cols = out.length;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
      if (side > 0) index.push(a, d, b, b, d, e); else index.push(a, b, d, b, e, d);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(positions.flatMap((value, i) => (i % 3 === 0 ? [value / 16, positions[i + 2] / 16] : [])), 2));
    return geometry;
  }
  return {
    group, material, uniforms,
    // Paints a land through, now: the first land before a go opens, and any land whose stage comes before `work` has
    // finished it (a player who rides straight out to a late stage waits a moment at its banner).
    prepare(name) {
      if (!painted.has(name)) {
        const job = jobs.get(name) ?? paintLand(doc, name);
        let step = job.next();
        while (!step.done) step = job.next();
        jobs.delete(name);
        painted.set(name, step.value);
      }
      return painted.get(name);
    },
    // Paints the lands not yet painted, for `ms` thousandths of a second and no longer, `first` before the others.
    // True once every land is painted.
    work(ms, first = null) {
      const name = first && !painted.has(first) ? first : LAND_NAMES.find(land => !painted.has(land));
      if (!name) return true;
      if (!jobs.has(name)) jobs.set(name, paintLand(doc, name));
      const job = jobs.get(name), until = performance.now() + ms;
      do {
        const step = job.next();
        if (step.done) { jobs.delete(name); painted.set(name, step.value); break; }
      } while (performance.now() < until);
      return false;
    },
    setLand(name, half) {
      if (current === name) return;
      current = name;
      halfWidth = half;
      const land = LANDS[name], made = this.prepare(name), grain = photo(land.photo);
      uniforms.uLookLand.value = made.picture;
      uniforms.uLookGlow.value = made.glow;
      uniforms.uLookGlowPower.value = land.glow ?? 0;
      uniforms.uLookGrainAmount.value = land.grain;
      if (grain) {
        const map = grain.clone();
        map.repeat.set(WIDE / 22, DEEP / 22);
        map.needsUpdate = true;
        material.map?.dispose();
        material.map = map;
        uniforms.uLookGrain.value = meanLight(doc, grain);
        material.needsUpdate = true;
      }
      for (const meshes of banks.values()) for (const mesh of meshes) mesh.visible = false;
      if (!banks.has(name)) {
        const meshes = [-1, 1].map(side => { const mesh = new THREE.Mesh(bankShape(name, side), material); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); return mesh; });
        banks.set(name, meshes);
      }
      for (const mesh of banks.get(name)) mesh.visible = true;
    },
    // `metres` is how far the ground has run since the stage began.
    scroll(metres) {
      uniforms.uLookScroll.value = metres;
      if (material.map) material.map.offset.y = metres / 22;
      const meshes = banks.get(current);
      if (meshes) for (const mesh of meshes) mesh.position.z = (metres % SPAN) - 40;
    },
  };
}
