// The kerbs use the same boxes as Night 1's collision rules. Drawing never changes the job.
import * as THREE from 'three';
import {scrapNoise} from './scrap-look.js';
export function createNight1Bridge(rails) {
  const group = new THREE.Group();
  group.name = 'Night 1 bridge kerbs';
  const material = new THREE.MeshStandardMaterial({color: 0x766b50, roughness: .9, metalness: .25});
  const geometries = [];
  for (const rail of rails) {
    const geometry = new THREE.BoxGeometry(rail.halfWidth * 2, rail.height, rail.halfDepth * 2);
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(rail.position.x, rail.position.y + rail.height / 2, rail.position.z);
    mesh.rotation.y = rail.heading;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return {group, dispose() {geometries.forEach(geometry => geometry.dispose()); material.dispose();}};
}

// The height of the Girder Bridge's planks at a place, from the drawn bridge itself (`deck` is its mesh: the planks'
// tops are its own level plane, and the whole bridge is tipped to lie between its two ends).
export function drawnDeckHeight(deck) {
  const e = deck.matrixWorld.elements;
  return (x, z) => e[13] - (e[4] * (x - e[12]) + e[6] * (z - e[14])) / e[5];
}

// The first ash on the planks, for the second before a fall: a dark dusting with a ragged, soft border that thickens
// as the ash above comes down. `heightAt` is the height of the drawn deck. Never a painted rectangle.
export function createDeckAshWarning(heightAt) {
  const geometry = new THREE.PlaneGeometry(2, 2, 1, 1);
  const size = new THREE.Vector2(1, 1);
  const material = new THREE.ShaderMaterial({
    uniforms: {uNoise: {value: scrapNoise()}, uSize: {value: size}, uShare: {value: 0}},
    vertexShader: `varying vec2 vUv;
      void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `uniform sampler2D uNoise;uniform vec2 uSize;uniform float uShare;varying vec2 vUv;
      void main(){
        vec2 metres=vUv*uSize;
        float blot=texture2D(uNoise,metres*.045).r, grain=texture2D(uNoise,metres*.19+.37).g;
        // Metres in from the nearest side, pushed in and out by the blots: no straight border.
        float edge=min(min(vUv.x,1.0-vUv.x)*uSize.x,min(vUv.y,1.0-vUv.y)*uSize.y);
        float inside=smoothstep(0.0,2.4,edge+(blot-.5)*3.6-.4);
        // Thin and patchy at first, then whole.
        float cover=smoothstep(.62-uShare*.6,.98-uShare*.6,blot*.55+grain*.6);
        float alpha=inside*mix(.50,.84,uShare)*mix(.5,1.0,cover);
        gl_FragColor=vec4(mix(vec3(.085,.08,.075),vec3(.30,.285,.265),grain*grain),alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Night 1 ash warning on the deck';
  mesh.visible = false; mesh.renderOrder = 1;
  const {position, uv} = geometry.attributes;
  let lastX, lastZ;
  return {mesh, dispose() {geometry.dispose(); material.dispose();}, update(ash, share = 0) {
    mesh.visible = ash?.warning === true;
    if (!mesh.visible) return;
    material.uniforms.uShare.value = share;
    if (ash.x === lastX && ash.z === lastZ) return;
    lastX = ash.x; lastZ = ash.z;
    // A little longer than the stretch, because the ragged border eats into it.
    const halfWidth = ash.halfWidth - .3, halfLength = ash.halfLength + 1.2;
    size.set(halfWidth * 2, halfLength * 2);
    for (let i = 0; i < position.count; i++) {
      const across = (uv.getX(i) * 2 - 1) * halfWidth, along = (uv.getY(i) * 2 - 1) * halfLength;
      const x = ash.x + ash.tx * along + ash.tz * across, z = ash.z + ash.tz * along - ash.tx * across;
      position.setXYZ(i, x, heightAt(x, z) + .05, z);
    }
    position.needsUpdate = true;
    geometry.computeBoundingSphere();
  }};
}

// Night 1's ash banks on the deck: a pale heap as high as a car's roof, darker at its foot, and a rusted drum with a
// bright band where the heap ends on its open side. Each heap fills the box its rule uses (`halfWidth` across the deck,
// `halfDepth` along it, `height`), so that a car meets ash where ash is drawn.
export function createAshBanks() {
  const group = new THREE.Group();
  group.name = 'Night 1 ash banks';
  // One heap in a unit box (x and z from -1 to 1, y from 0 to 1): a mound with a rounded-square foot, lumpy, never the
  // same on two sides. A fixed pattern shapes it, so that it is drawn the same every time.
  const heap = new THREE.PlaneGeometry(2, 2, 56, 30);
  heap.rotateX(-Math.PI / 2);
  const lump = (x, z) => Math.sin(x * 7.3 + z * 3.1) * .5 + Math.sin(x * 2.9 - z * 8.7 + 1.3) * .3 + Math.sin(x * 13.7 + z * 11.9) * .2;
  const grit = (x, z) => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return v - Math.floor(v); };
  const place = heap.attributes.position, shade = new Float32Array(place.count * 3);
  const dark = new THREE.Color(0x3d3a35), pale = new THREE.Color(0xa9a399), clinker = new THREE.Color(0x24211e), colour = new THREE.Color();
  for (let i = 0; i < place.count; i++) {
    const x = place.getX(i), z = place.getZ(i), rough = lump(x, z), speck = grit(x, z);
    // The foot is ragged, the sides slump, and the top is tipped loads lying one against another.
    const inside = Math.max(0, 1 - Math.abs(x) ** 3.4 - Math.abs(z) ** 3.4 + rough * .12 - .06);
    const y = inside ** .62 * (.80 + .20 * rough) + (inside > 0 ? (speck - .5) * .05 : 0);
    place.setY(i, Math.max(0, y));
    colour.copy(dark).lerp(pale, Math.min(1, Math.max(0, y * 1.2 - .14 + rough * .16)) * (.72 + .28 * speck));
    // Clinker among the ash: one lump in nine is nearly black.
    if (grit(z + 3.1, x - 1.7) > .89) colour.lerp(clinker, .7);
    shade[i * 3] = colour.r; shade[i * 3 + 1] = colour.g; shade[i * 3 + 2] = colour.b;
  }
  heap.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  heap.computeVertexNormals();
  const ash = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, metalness: 0, flatShading: true});
  const body = new THREE.CylinderGeometry(.42, .42, 1.15, 14), ring = new THREE.CylinderGeometry(.445, .445, .26, 14);
  const cap = new THREE.SphereGeometry(.47, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  const rust = new THREE.MeshStandardMaterial({color: 0x6e3b22, roughness: .85, metalness: .4});
  const band = new THREE.MeshStandardMaterial({color: 0xf0a23a, emissive: 0xd9731a, emissiveIntensity: .5, roughness: .7});
  const dust = new THREE.MeshStandardMaterial({color: 0xbdb7ab, roughness: 1});
  const made = [];
  const one = () => {
    const mound = new THREE.Mesh(heap, ash);
    mound.name = 'An ash bank'; mound.castShadow = mound.receiveShadow = true;
    const drum = new THREE.Group();
    drum.name = "The drum at an ash bank's open side";
    const parts = [new THREE.Mesh(body, rust), new THREE.Mesh(ring, band), new THREE.Mesh(cap, dust)];
    parts[0].position.y = .575; parts[1].position.y = .82; parts[2].position.y = 1.13; parts[2].scale.y = .35;
    for (const part of parts) { part.castShadow = part.receiveShadow = true; drum.add(part); }
    group.add(mound, drum);
    return {mound, drum};
  };
  // `centre` is a point on the deck's middle line and `direction` the way along it; `heightAt` the drawn deck's height.
  return {group, update(barriers, centre, direction, heightAt) {
    barriers.forEach((barrier, index) => {
      const item = made[index] ??= one(), at = barrier.position;
      item.mound.position.set(at.x, heightAt(at.x, at.z) - .02, at.z);
      item.mound.rotation.y = barrier.heading;
      item.mound.scale.set(barrier.halfWidth + .2, barrier.height, barrier.halfDepth + .2);
      // The open side is toward the deck's middle line: the drum stands just inside the heap's edge there.
      const along = (at.x - centre.x) * direction.x + (at.z - centre.z) * direction.z;
      const inX = centre.x + direction.x * along, inZ = centre.z + direction.z * along;
      const off = Math.hypot(at.x - inX, at.z - inZ) || 1, back = Math.max(0, off - barrier.halfWidth) + .6;
      const x = inX + (at.x - inX) / off * back, z = inZ + (at.z - inZ) / off * back;
      item.drum.position.set(x, heightAt(x, z), z);
    });
    made.forEach((item, index) => { item.mound.visible = item.drum.visible = index < barriers.length; });
  }, dispose() {
    for (const part of [heap, ash, body, ring, cap, rust, band, dust]) part.dispose();
  }};
}
