// The soft sand in the Wash (NIGHT-1-WASH-LOOK), drawn so that a driver sees it before the car is in it. Drawing only: the
// ground that slows a car is riverSoftAt in src/world/scablands-regions.js, and Night 1's rule that bogs a fast car is
// src/world/jobs/night-1-rule.js; nothing here changes either. The ground drives soft wherever the land is driven, so the
// Scablands scene draws the sand wherever the land is drawn, not only in Night 1 (WASH-SAND-SEEN-ALWAYS).
//
// The sand is a sheet laid on the drawn river bed. It covers the ground the rule calls soft (`washSandMargin`): the river
// bed by the driving's own wavy edge (src/world/scablands-regions.js), within the rule's radius of the Wash's middle, and
// never the firm road, which reaches the drawn road's edge. Its border is pushed out by a pattern 0.6 to 3 m past the rule's edge and never falls short of it, so a
// car never bogs before the sand the driver can see. The sand is pale and smooth beside the grey pebbled bed, with ripples
// a hand apart near the car and sand waves a few metres apart; where it thins over the bed's grit at its border it is dark.
// Ruts run in from the road where drivers cut the corner toward the camp and end in churned holes, and one car lies half
// buried nose first at the near edge, with sand drifted against it. No picture files but the ground's sand photograph and
// the Rats' Nest's wreck picture, both already in the game.
import * as THREE from 'three';
import {scrapNoise} from './scrap-look.js';
import {GROUND_PHOTOS} from './scablands-ground-look.js';
import {RIVER, RIVER_LAND, WASH_SOFT_RADIUS, edgeWarp} from './scablands-regions.js';
import {ROAD_NET} from './scablands-road.js';
import wreckShapes from './open/looks/rats-nest-wrecks.json' with {type: 'json'};

// How far the drawn border may lie outside the rule's edge, in metres: never less than `near`, never more than `far`.
export const WASH_SAND_REACH = Object.freeze({near: .6, far: 3});
// The sheet's grid, in metres, and how far it lies above the drawn bed (under the road's ribbon, which lies 6 cm up).
const CELL = 1.25, LIFT = .035;

// The roads that pass within reach of the Wash, as short stretches: a road is firm ground out to its drawn edge, never soft sand.
function roadStretches(sand, reach) {
  const stretches = [];
  for (const road of ROAD_NET.roads) for (let i = 0; i + 1 < road.points.length; i++) {
    const a = road.points[i], b = road.points[i + 1];
    const near = p => Math.hypot(p.x - sand.x, p.z - sand.z) < reach + road.firmHalfWidth + Math.hypot(b.x - a.x, b.z - a.z);
    if (near(a) || near(b)) stretches.push({a, b, halfWidth: road.firmHalfWidth});
  }
  return stretches;
}

// How many metres a place lies inside the rule's soft sand: positive inside, negative outside. It is the same ground
// scablandsDriveAt calls 'river-bed-soft' and the Night 1 rule bogs a car on.
export function washSandMargin(x, z, sand, {radius = WASH_SOFT_RADIUS, river = RIVER_LAND,
  roads = roadStretches(sand, radius)} = {}) {
  const circle = radius - Math.hypot(x - sand.x, z - sand.z);
  const hit = river.nearest(x, z);
  const bed = hit ? RIVER.bedHalfWidth + edgeWarp(x, z, .5) * .25 - hit.distance : -1e3;
  let road = 1e3;
  for (const {a, b, halfWidth} of roads) {
    const dx = b.x - a.x, dz = b.z - a.z, length = dx * dx + dz * dz;
    const t = length > 0 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / length)) : 0;
    road = Math.min(road, Math.hypot(x - a.x - t * dx, z - a.z - t * dz) - halfWidth);
  }
  return Math.min(circle, bed, road);
}

// ---- Ruts and holes: a picture made in code over the sheet's square. Red is how deep a trough is, green how high sand is
// heaped beside it. One texel is 16 cm.
const RUT_TEXELS = 1024;
function rutPicture({sand, half, approach, exit}) {
  const n = RUT_TEXELS, size = half * 2, texel = size / n;
  const trough = new Float32Array(n * n), heap = new Float32Array(n * n);
  const left = {x: approach.z, z: -approach.x};
  const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  // A soft dab of `depth` (trough) or `rise` (heap) of radius `r` metres at (x, z).
  function dab(x, z, r, depth, rise = 0, ring = 0) {
    const cx = (x - sand.x + half) / texel, cz = (z - sand.z + half) / texel, reach = (r + ring * 1.6) / texel + 1;
    for (let j = Math.max(0, Math.floor(cz - reach)); j <= Math.min(n - 1, Math.ceil(cz + reach)); j++)
      for (let i = Math.max(0, Math.floor(cx - reach)); i <= Math.min(n - 1, Math.ceil(cx + reach)); i++) {
        const d = Math.hypot(i + .5 - cx, j + .5 - cz) * texel, k = j * n + i;
        if (depth) trough[k] = Math.max(trough[k], depth * Math.max(0, 1 - (d / r) ** 2));
        if (rise && ring) heap[k] = Math.max(heap[k], rise * Math.exp(-(((d - r - ring * .5) / ring) ** 2)));
      }
  }
  // A car's track along a curve: two wheel ruts 1.6 m apart that slew a little and deepen as the car slows.
  function track(points, {start = .5, end = 1, wide = .2, wobble = .35, phase = 0} = {}) {
    let total = 0;
    const lengths = [0];
    for (let i = 1; i < points.length; i++) lengths.push(total += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z));
    for (let s = 0; s <= total; s += texel * .7) {
      let i = 1;
      while (i < points.length - 1 && lengths[i] < s) i++;
      const a = points[i - 1], b = points[i], t = (s - lengths[i - 1]) / Math.max(1e-6, lengths[i] - lengths[i - 1]);
      const run = Math.hypot(b.x - a.x, b.z - a.z) || 1, tx = (b.x - a.x) / run, tz = (b.z - a.z) / run;
      const share = s / total, depth = start + (end - start) * share * share;
      const slew = Math.sin(s * .21 + phase) * wobble + Math.sin(s * .67 + phase * 2) * wobble * .35;
      const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
      for (const side of [-.8, .8]) {
        const w = wide * (1 + share * .5) * (.85 + .3 * hash(Math.round(s * 3), side));
        dab(x + tz * (side + slew), z - tx * (side + slew), w, depth, .55 * depth, w * .9);
      }
    }
  }
  // A hole a car dug spinning its wheels: a churned pit longer than the car is wide, the sand thrown out behind it.
  function hole(at, along, length = 4.6, width = 2.8) {
    const ax = along.x, az = along.z;
    for (let k = 0; k < 90; k++) {
      const u = (hash(k, 3.1) - .5) * length, v = (hash(k, 7.7) - .5) * width, r = .5 + hash(k, 1.3) * .8;
      dab(at.x + ax * u + az * v, at.z + az * u - ax * v, r, .75 + .25 * hash(k, 9.2));
    }
    // The spoil: lumps of thrown sand in a fan behind the rear wheels.
    for (let k = 0; k < 60; k++) {
      const back = length * .45 + hash(k, 4.4) * 4.5, spread = (hash(k, 5.5) - .5) * (width + back * .8);
      const x = at.x - ax * back + az * spread, z = at.z - az * back - ax * spread, r = .35 + hash(k, 6.6) * .7;
      dab(x, z, r, 0, .8 + .2 * hash(k, 2.2), r * .6);
    }
  }
  const at = (back, out, forward = 0) => ({x: sand.x - approach.x * back + left.x * out + exit.x * forward,
    z: sand.z - approach.z * back + left.z * out + exit.z * forward});
  const curve = (from, via, to, count = 24) => Array.from({length: count + 1}, (_, i) => {
    const t = i / count, u = 1 - t;
    return {x: u * u * from.x + 2 * u * t * via.x + t * t * to.x, z: u * u * from.z + 2 * u * t * via.z + t * t * to.z};
  });
  const heading = (a, b) => { const run = Math.hypot(b.x - a.x, b.z - a.z) || 1; return {x: (b.x - a.x) / run, z: (b.z - a.z) / run}; };
  // Three drivers left the road on its up-river side and cut toward the camp; each sank where its track ends.
  const tracks = [
    {from: at(52, 14.5), via: at(40, 22), to: at(30, 32, 6), phase: .4},
    {from: at(34, 14.5), via: at(22, 21), to: at(4, 26, 14), phase: 2.1},
    {from: at(66, 14.5), via: at(58, 19), to: at(50, 24), phase: 4.2},
  ];
  for (const one of tracks) {
    const line = curve(one.from, one.via, one.to);
    track(line, {phase: one.phase});
    hole(one.to, heading(line.at(-3), one.to));
  }
  // One of them was dragged out backwards to the road: straighter, shallower ruts and the furrow of the tow chain.
  const pulled = tracks[1], out = curve(pulled.to, at(14, 19), at(20, 14.5), 16);
  track(out, {start: .5, end: .3, wide: .17, wobble: .12, phase: 5});
  for (let i = 0; i + 1 < out.length; i++) {
    const a = out[i], b = out[i + 1];
    for (let t = 0; t < 1; t += .1) dab(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, .12, .35);
  }
  const data = new Uint8Array(n * n * 2);
  for (let k = 0; k < n * n; k++) {
    data[k * 2] = Math.round(Math.min(1, trough[k]) * 255);
    data[k * 2 + 1] = Math.round(Math.min(1, heap[k] * (1 - Math.min(1, trough[k]))) * 255);
  }
  const texture = new THREE.DataTexture(data, n, n, THREE.RGFormat, THREE.UnsignedByteType);
  texture.minFilter = THREE.LinearMipmapLinearFilter; texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true; texture.anisotropy = 8; texture.unpackAlignment = 1; texture.needsUpdate = true;
  return {texture, tracks};
}

// The sand's own look, laid over a MeshStandardMaterial so that the scene's light, shadow and fog fall on it as on the
// ground. `aSoft` is the rule's margin at each corner of the sheet.
function sandMaterial({sand, half, flow, ruts, photo}) {
  const material = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .97, metalness: 0,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1});
  const uniforms = {uWashNoise: {value: scrapNoise()}, uWashRuts: {value: ruts},
    uWashBox: {value: new THREE.Vector4(sand.x - half, sand.z - half, 1 / (half * 2), 1 / (half * 2))},
    uWashFlow: {value: new THREE.Vector2(flow.x, flow.z)}, uWashTexel: {value: 1 / RUT_TEXELS},
    uWashSand: {value: new THREE.Color(0xa69476)}, uWashGrit: {value: new THREE.Color(0x4a433a)},
    uWashPhoto: {value: photo?.map ?? null}, uWashPhotoN: {value: photo?.normal ?? null},
    uWashPhotoMean: {value: new THREE.Color().setRGB(...GROUND_PHOTOS.sand.mean)}};
  const photoOn = !!photo;
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSoft;\nvarying float vWashSoft;\nvarying vec3 vWashPos;\nvarying vec3 vWashNormal;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vWashSoft=aSoft;vWashPos=(modelMatrix*vec4(transformed,1.0)).xyz;vWashNormal=mat3(modelMatrix)*objectNormal;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uWashNoise;uniform sampler2D uWashRuts;uniform vec4 uWashBox;uniform vec2 uWashFlow;uniform float uWashTexel;
        uniform vec3 uWashSand;uniform vec3 uWashGrit;${photoOn ? 'uniform sampler2D uWashPhoto;uniform sampler2D uWashPhotoN;uniform vec3 uWashPhotoMean;' : ''}
        varying float vWashSoft;varying vec3 vWashPos;varying vec3 vWashNormal;vec2 wTilt;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 wq=vWashPos.xz;
        float wPix=max(fwidth(wq.x),fwidth(wq.y))+1e-5;
        vec3 wBig=texture2D(uWashNoise,wq*.0093).rgb;
        vec3 wMid=texture2D(uWashNoise,wq*.047+.31).rgb;
        vec3 wFine=texture2D(uWashNoise,wq*.29+.77).rgb;
        // The border: the rule's edge pushed out by a pattern, ${WASH_SAND_REACH.near} to ${WASH_SAND_REACH.far} m, never in.
        float wPush=clamp((wMid.r*.62+wFine.g*.38-.3)/.4,0.0,1.0);
        float wIn=vWashSoft+${WASH_SAND_REACH.near.toFixed(2)}+${(WASH_SAND_REACH.far - WASH_SAND_REACH.near).toFixed(2)}*wPush;
        if(wIn<0.0)discard;
        vec2 wAcross=vec2(-uWashFlow.y,uWashFlow.x);
        // Sand waves: crests across the flow about 4.5 m apart, bent by the pattern; ripples a hand apart on them.
        float wWavePhase=dot(wq,uWashFlow)*1.4+wMid.g*6.0+wBig.b*9.0;
        float wWave=sin(wWavePhase)*.5+.5;
        float wRipPhase=dot(wq,uWashFlow)*34.0+sin(dot(wq,wAcross)*2.3+wFine.r*5.0)*2.6+wMid.b*7.0;
        float wRipSee=1.0-smoothstep(.025,.08,wPix);
        // The current laid the sand in long bars down the river: the large shading is drawn out along the flow.
        vec2 wBar=vec2(dot(wq,uWashFlow)*.006,dot(wq,vec2(-uWashFlow.y,uWashFlow.x))*.024);
        vec3 wLong=texture2D(uWashNoise,wBar+.17).rgb;
        vec3 wc=uWashSand*(.8+.3*wLong.r+.12*wBig.r)*(.92+.14*wFine.b);
        // Damp hollows between the bars lie darker; dry crests between the waves are paler.
        wc=mix(wc,wc*vec3(.78,.76,.74),smoothstep(.5,.72,wLong.g*.7+wMid.g*.3)*.55);
        wc*=1.0-.14*wWave;
        // A lag of grit in the troughs between the bars, where the current scoured the sand thin.
        wc=mix(wc,uWashGrit*(.9+.4*wFine.r),smoothstep(.66,.76,texture2D(uWashNoise,wBar*2.3+.53).b*.75+wFine.g*.25)*.24);
        // Dark grains settle in the ripples' troughs.
        wc*=1.0-.13*(sin(wRipPhase)*.5+.5)*wRipSee;
        ${photoOn ? `
        float wFar=smoothstep(.012,.09,wPix);
        vec3 wPh=mix(texture2D(uWashPhoto,wq/${GROUND_PHOTOS.sand.size.toFixed(1)}).rgb,
          texture2D(uWashPhoto,mat2(.8,.6,-.6,.8)*wq/${(GROUND_PHOTOS.sand.size * 4.3).toFixed(2)}+.37).rgb,wFar);
        wc*=clamp(mix(vec3(1.0),wPh/uWashPhotoMean,.85),.3,2.0);` : ''}
        // Where the sand thins over the bed's grit at its border it is dark: the edge reads as a ragged line.
        float wThin=1.0-smoothstep(0.0,1.5,wIn+(wFine.r-.5)*.8);
        wc=mix(wc,uWashGrit*(.75+.5*wFine.g),wThin*.8);
        // Ruts and holes: the troughs are damp and dark, the heaped sand dry and pale.
        vec2 wUv=(wq-uWashBox.xy)*uWashBox.zw;
        vec2 wRut=texture2D(uWashRuts,wUv).rg;
        wc*=1.0-.62*wRut.r;
        wc*=1.0+.1*wRut.g;
        diffuseColor.rgb=wc;
        // How the surface tilts: the waves, the ripples near the car and the sides of the ruts.
        float wh0=texture2D(uWashRuts,wUv+vec2(uWashTexel,0.0)).g*.06-texture2D(uWashRuts,wUv+vec2(uWashTexel,0.0)).r*.1;
        float wh1=texture2D(uWashRuts,wUv-vec2(uWashTexel,0.0)).g*.06-texture2D(uWashRuts,wUv-vec2(uWashTexel,0.0)).r*.1;
        float wh2=texture2D(uWashRuts,wUv+vec2(0.0,uWashTexel)).g*.06-texture2D(uWashRuts,wUv+vec2(0.0,uWashTexel)).r*.1;
        float wh3=texture2D(uWashRuts,wUv-vec2(0.0,uWashTexel)).g*.06-texture2D(uWashRuts,wUv-vec2(0.0,uWashTexel)).r*.1;
        float wMetres=uWashTexel/uWashBox.z*2.0;
        wTilt=vec2(wh0-wh1,wh2-wh3)/wMetres;
        wTilt+=uWashFlow*(cos(wWavePhase)*.09+cos(wRipPhase)*.22*wRipSee);
        ${photoOn ? 'wTilt+=.6*(1.0-wFar)*(texture2D(uWashPhotoN,wq/' + GROUND_PHOTOS.sand.size.toFixed(1) + ').xy*2.0-1.0);' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal=normalize((viewMatrix*vec4(normalize(normalize(vWashNormal)-vec3(wTilt.x,0.0,wTilt.y)),0.0)).xyz);`);
  };
  material.customProgramCacheKey = () => 'night-1-wash-sand-2' + (photoOn ? '-photo' : '');
  return material;
}

// The sheet: a grid over the sand's square, each corner on the drawn bed and carrying the rule's margin there. Only the
// cells near the sand are kept. `marginAt` reads the margin as the drawing does, across the cell's two triangles.
function sandSheet({sand, half, heightAt, margin}) {
  const count = Math.round(half * 2 / CELL), side = count + 1, x0 = sand.x - half, z0 = sand.z - half;
  const softs = new Float32Array(side * side);
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) softs[j * side + i] = margin(x0 + i * CELL, z0 + j * CELL);
  const positions = [], soft = [], indices = [], index = new Int32Array(side * side).fill(-1);
  const corner = (i, j) => {
    const k = j * side + i;
    if (index[k] < 0) {
      const x = x0 + i * CELL, z = z0 + j * CELL;
      index[k] = positions.length / 3;
      positions.push(x, (heightAt(x, z) ?? 0) + LIFT, z);
      soft.push(Math.max(-12, Math.min(12, softs[k])));
    }
    return index[k];
  };
  const kept = new Uint8Array(count * count);
  for (let j = 0; j < count; j++) for (let i = 0; i < count; i++) {
    const most = Math.max(softs[j * side + i], softs[j * side + i + 1], softs[(j + 1) * side + i], softs[(j + 1) * side + i + 1]);
    if (most < -WASH_SAND_REACH.far - 1) continue;
    kept[j * count + i] = 1;
    const a = corner(i, j), b = corner(i + 1, j), c = corner(i, j + 1), d = corner(i + 1, j + 1);
    indices.push(a, c, b, b, c, d);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aSoft', new THREE.Float32BufferAttribute(soft, 1));
  geometry.setIndex(indices); geometry.computeVertexNormals(); geometry.computeBoundingSphere();
  // The margin as the drawing interpolates it across the triangles (a, c, b) and (b, c, d); null where no cell is kept.
  function marginAt(x, z) {
    const fx = (x - x0) / CELL, fz = (z - z0) / CELL, i = Math.floor(fx), j = Math.floor(fz);
    if (i < 0 || j < 0 || i >= count || j >= count || !kept[j * count + i]) return null;
    const u = fx - i, v = fz - j, m = (a, b) => Math.max(-12, Math.min(12, softs[b * side + a]));
    const a = m(i, j), b = m(i + 1, j), c = m(i, j + 1), d = m(i + 1, j + 1);
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  return {geometry, marginAt};
}

// A car half buried nose first, its rear and roof clear of the sand, with sand drifted against it on every side. The shape
// and the rust picture are the Rats' Nest's brown wreck (src/world/open/looks/rats-nest-wrecks.json).
function halfBuriedWreck({at, heading, heightAt, sandLook}) {
  const shape = wreckShapes.brown, geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(shape.positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(shape.uv, 2));
  geometry.setIndex(shape.indices);
  // The stored shape is 1.8 m wide, 0.9 m high and 4.2 m long, its nose toward -z; a car stands 1.45 m high.
  geometry.scale(1, 1.6, 1.02);
  geometry.computeVertexNormals();
  const map = typeof document === 'undefined' ? null : new THREE.TextureLoader().load('/assets/textures/rats-nest-wrecks.jpg');
  if (map) { map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; }
  const material = new THREE.MeshStandardMaterial({map, color: 0xffffff, roughness: .86, metalness: .08});
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Night 1 Wash half-buried wreck';
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.rotation.order = 'YXZ';
  mesh.rotation.set(-.34, heading, .1);
  mesh.position.set(at.x, heightAt(at.x, at.z) - .72, at.z);
  // Sand drifted against it: a mound round the buried nose and lower along the sides, in the sheet's own sand. Its foot
  // lies a little under the sheet, so the two meet without a seam.
  // The plane's own x turns to `side` and its z to `nose` without a mirror, so its faces still look up.
  const nose = {x: -Math.sin(heading), z: -Math.cos(heading)}, side = {x: nose.z, z: -nose.x};
  const drift = new THREE.PlaneGeometry(10, 8, 40, 32);
  drift.rotateX(-Math.PI / 2);
  const place = drift.attributes.position, soft = new Float32Array(place.count).fill(12);
  for (let i = 0; i < place.count; i++) {
    const u = place.getZ(i), v = place.getX(i);
    const x = at.x + nose.x * u + side.x * v, z = at.z + nose.z * u + side.z * v;
    // Banked over the buried nose, lower along the sides, and a tail of blown sand trailing off one side.
    const front = Math.exp(-(((u - 2) / 1.5) ** 2) - ((v / 1.35) ** 2)) * .72;
    const flank = Math.exp(-(((u + .2) / 2.2) ** 2) - (((Math.abs(v) - 1.05) / .45) ** 2)) * .34;
    const tail = Math.exp(-(((u - 1) / 1.1) ** 2) - (((v - 2.6) / 1.6) ** 2)) * .22;
    const lumps = Math.sin(x * 2.3 + z * 1.7) * .5 + Math.sin(x * 5.1 - z * 4.3) * .3 + Math.sin(x * 9.7 + z * 8.3) * .2;
    const rise = Math.max(front, flank, tail);
    place.setXYZ(i, x, heightAt(x, z) + LIFT - .05 + rise * (1 + .22 * lumps), z);
  }
  drift.setAttribute('aSoft', new THREE.BufferAttribute(soft, 1));
  drift.computeVertexNormals(); drift.computeBoundingSphere();
  const mound = new THREE.Mesh(drift, sandLook);
  mound.name = 'Sand drifted against the Night 1 Wash wreck';
  mound.receiveShadow = true;
  return {mesh, mound, map, geometry, drift, material};
}

// `danger` is Night 1's washDanger (src/world/jobs/night-1.js, NIGHT_1_WASH_DANGER): the sand's middle and the way the drive
// leaves it, which the ruts and the flow are laid from in every mode. `heightAt` is the height of the drawn ground (the
// scene's drawnGroundHeightAt), which in the river is the drawn bed itself.
export function createNight1Wash(danger, heightAt, {approach} = {}) {
  const sand = danger.sand, radius = WASH_SOFT_RADIUS, half = radius + WASH_SAND_REACH.far + 3;
  const group = new THREE.Group();
  group.name = 'Night 1 Wash';
  const roads = roadStretches(sand, half);
  const margin = (x, z) => washSandMargin(x, z, sand, {radius, roads});
  // The road through the Wash runs one way; the drive comes down it from the yard. The river's own direction is the flow.
  const road = ROAD_NET.nearest(sand.x, sand.z);
  let along = approach;
  if (!along && road) {
    const a = road.road.points[road.index], b = road.road.points[road.index + 1], run = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    along = {x: (b.x - a.x) / run, z: (b.z - a.z) / run};
  }
  along ??= {x: 0, z: 1};
  const exit = danger.sandExit ?? {x: along.z, z: -along.x};
  // The drive turns off the road toward the camp on the road's left: face the road the way that makes that so.
  if (exit.x * along.z - exit.z * along.x < 0) along = {x: -along.x, z: -along.z};
  const ahead = RIVER_LAND.nearest(sand.x + exit.x * 10, sand.z + exit.z * 10), behind = RIVER_LAND.nearest(sand.x - exit.x * 10, sand.z - exit.z * 10);
  const flowRun = ahead && behind ? Math.sign(ahead.along - behind.along) || 1 : 1;
  const flow = {x: exit.x * flowRun, z: exit.z * flowRun};
  const {texture: ruts} = rutPicture({sand, half, approach: along, exit});
  const photo = typeof document === 'undefined' ? null : (() => {
    const loader = new THREE.TextureLoader(), load = (file, colour) => {
      const texture = loader.load(`/assets/textures/${file}`);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = 8;
      if (colour) texture.colorSpace = THREE.SRGBColorSpace;
      return texture;
    };
    return {map: load(GROUND_PHOTOS.sand.file + '-colour.jpg', true), normal: load(GROUND_PHOTOS.sand.file + '-relief.jpg', false)};
  })();
  const {geometry, marginAt} = sandSheet({sand, half, heightAt, margin});
  const material = sandMaterial({sand, half, flow, ruts, photo});
  const sheet = new THREE.Mesh(geometry, material);
  sheet.name = 'Night 1 Wash soft sand';
  sheet.receiveShadow = true;
  group.add(sheet);
  // At the near edge on the road's down-river side, clear of the line a car takes to the camp.
  const right = {x: -along.z, z: along.x};
  const wreckAt = {x: sand.x - along.x * 58 + right.x * 24, z: sand.z - along.z * 58 + right.z * 24};
  // It left the road heading on down it and veered off to the right: its nose (the shape's -z) points that way.
  const nose = {x: along.x + right.x * .6, z: along.z + right.z * .6};
  const wreck = halfBuriedWreck({at: wreckAt, heading: Math.atan2(-nose.x, -nose.z), heightAt, sandLook: material});
  group.add(wreck.mesh, wreck.mound);
  return {group, sheet, wreck: wreck.mesh, marginAt, margin,
    dispose() {
      geometry.dispose(); material.dispose(); ruts.dispose();
      photo?.map.dispose(); photo?.normal.dispose();
      wreck.geometry.dispose(); wreck.drift.dispose(); wreck.material.dispose(); wreck.map?.dispose();
    }};
}
