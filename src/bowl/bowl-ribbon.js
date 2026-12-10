// BOWL-SHOW-3-ROUND-2: two drawing pieces for Show Night's missile and fireworks. Drawing only; nothing here reads or
// writes race state.
// - `createSmokeTrail`: one continuous ribbon of smoke laid along a path, that spreads and thins as it ages, instead of
//   a line of separate round puffs;
// - `createStreaks`: short bright streaks (a spark falling, a shell's trail), each a thin card from a tail to a head that
//   always faces the viewer and never gets thinner than a few pixels, so it still reads from across the arena.
import * as THREE from 'three';
import {scrapNoise} from '../world/scrap-look.js';

const clamp01 = value => Math.min(1, Math.max(0, value));

// Both ends of a card carry the other end's place, so the vertex shader can turn the card to face the viewer.
const FACE = `vec3 along=aOther-position; along=length(along)<1e-5?vec3(0.0,1.0,0.0):normalize(along);
  vec3 across=cross(along,cameraPosition-position); across=length(across)<1e-5?vec3(1.0,0.0,0.0):normalize(across);`;

export function createSmokeTrail({max = 220, seconds = 2, width = [.22, 1.5], name = 'Bowl smoke trail'} = {}) {
  const samples = [];
  const position = new Float32Array(max * 2 * 3), other = new Float32Array(max * 2 * 3);
  const side = new Float32Array(max * 2), age = new Float32Array(max * 2), tip = new Float32Array(max * 2);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('aOther', new THREE.BufferAttribute(other, 3));
  geometry.setAttribute('aSide', new THREE.BufferAttribute(side, 1));
  geometry.setAttribute('aAge', new THREE.BufferAttribute(age, 1));
  geometry.setAttribute('aTip', new THREE.BufferAttribute(tip, 1));
  const index = [];
  for (let i = 0; i < max - 1; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  geometry.setIndex(index);
  geometry.setDrawRange(0, 0);
  const material = new THREE.ShaderMaterial({
    uniforms: {uNoise: {value: scrapNoise()}, uWidth: {value: new THREE.Vector2(width[0], width[1])}},
    vertexShader: `attribute vec3 aOther;attribute float aSide;attribute float aAge;attribute float aTip;uniform vec2 uWidth;
      varying float vSide;varying float vAge;varying float vTip;
      void main(){${FACE}
        float w=mix(uWidth.x,uWidth.y,sqrt(aAge));
        vSide=aSide;vAge=aAge;vTip=aTip;
        gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position+across*aSide*w,1.0);}`,
    fragmentShader: `uniform sampler2D uNoise;varying float vSide;varying float vAge;varying float vTip;
      void main(){
        float edge=1.0-smoothstep(.2,1.0,abs(vSide));
        float n=texture2D(uNoise,vec2(vAge*1.7+vSide*.12,vSide*.3+vAge*.6)).r;
        float a=clamp(edge*(.7+.7*n)*pow(1.0-vAge,1.0)*.9*smoothstep(0.0,1.0,vTip),0.0,1.0);
        vec3 colour=mix(vec3(1.0,.8,.5),vec3(.66,.64,.61),smoothstep(0.0,.2,vAge));
        gl_FragColor=vec4(colour,a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name; mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false;

  function write() {
    const count = samples.length;
    for (let i = 0; i < count; i++) {
      const at = samples[i], next = samples[Math.min(count - 1, i + 1)], before = samples[Math.max(0, i - 1)];
      const to = i === count - 1 ? before : next;
      for (let k = 0; k < 2; k++) {
        const v = 2 * i + k;
        position[v * 3] = at.x; position[v * 3 + 1] = at.y; position[v * 3 + 2] = at.z;
        other[v * 3] = to.x; other[v * 3 + 1] = to.y; other[v * 3 + 2] = to.z;
        side[v] = k ? 1 : -1; age[v] = clamp01(at.age / seconds);
        // The newest few pieces thin out to nothing, so the head of the trail never ends in a straight cut.
        tip[v] = Math.min(1, (count - 1 - i) / 7);
      }
    }
    geometry.attributes.aTip.needsUpdate = true;
    geometry.attributes.position.needsUpdate = geometry.attributes.aOther.needsUpdate = true;
    geometry.attributes.aSide.needsUpdate = geometry.attributes.aAge.needsUpdate = true;
    geometry.setDrawRange(0, Math.max(0, count - 1) * 6);
    mesh.visible = count > 1;
  }

  return {mesh, geometry, material, samples,
    // One more piece of the trail, at the head, as new as it gets.
    add(at) {
      samples.push({x: at.x, y: at.y, z: at.z, age: 0});
      if (samples.length > max) samples.shift();
    },
    // Age every piece by `dt` and drop the ones whose time is up. Returns how many are left.
    step(dt) {
      for (const sample of samples) sample.age += dt;
      while (samples.length && samples[0].age >= seconds) samples.shift();
      write();
      return samples.length;
    },
    clear() { samples.length = 0; write(); },
    dispose() { geometry.dispose(); material.dispose(); mesh.removeFromParent(); },
  };
}

// `count` streaks. `set(i, head, tail, colour)` lays one: its head is as bright as `colour`, its tail fades to nothing.
// `used(n)` says how many to draw. Additive, so a crowd of them shines.
export function createStreaks(count = 96, {width = .09, pixels = .0032, name = 'Bowl streaks'} = {}) {
  const position = new Float32Array(count * 4 * 3), other = new Float32Array(count * 4 * 3);
  const side = new Float32Array(count * 4), colour = new Float32Array(count * 4 * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('aOther', new THREE.BufferAttribute(other, 3));
  geometry.setAttribute('aSide', new THREE.BufferAttribute(side, 1));
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  const index = [];
  for (let i = 0; i < count; i++) index.push(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 1, 4 * i + 3, 4 * i + 2);
  geometry.setIndex(index);
  geometry.setDrawRange(0, 0);
  for (let i = 0; i < count; i++) for (let k = 0; k < 4; k++) side[4 * i + k] = k % 2 ? 1 : -1;
  const material = new THREE.ShaderMaterial({
    uniforms: {uWidth: {value: width}, uPixels: {value: pixels}},
    vertexShader: `attribute vec3 aOther;attribute float aSide;attribute vec3 color;uniform float uWidth;uniform float uPixels;
      varying vec3 vColour;
      void main(){${FACE}
        float w=max(uWidth,length(cameraPosition-position)*uPixels);
        vColour=color;
        gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position+across*aSide*w,1.0);}`,
    fragmentShader: `varying vec3 vColour;
      void main(){gl_FragColor=vec4(vColour,1.0);
      #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name; mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.visible = false;
  let drawn = 0;
  return {mesh, geometry, material, count,
    set(i, head, tail, rgb) {
      for (let k = 0; k < 4; k++) {
        const v = 4 * i + k, at = k < 2 ? tail : head, to = k < 2 ? head : tail, glow = k < 2 ? .0 : 1;
        position[v * 3] = at.x; position[v * 3 + 1] = at.y; position[v * 3 + 2] = at.z;
        other[v * 3] = to.x; other[v * 3 + 1] = to.y; other[v * 3 + 2] = to.z;
        colour[v * 3] = rgb[0] * glow; colour[v * 3 + 1] = rgb[1] * glow; colour[v * 3 + 2] = rgb[2] * glow;
      }
    },
    used(n) {
      drawn = Math.min(count, Math.max(0, n));
      geometry.setDrawRange(0, drawn * 6);
      mesh.visible = drawn > 0;
      for (const name of ['position', 'aOther', 'color']) geometry.attributes[name].needsUpdate = true;
    },
    get drawn() { return drawn; },
    dispose() { geometry.dispose(); material.dispose(); mesh.removeFromParent(); },
  };
}
