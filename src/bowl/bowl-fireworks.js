// BOWL-FIREWORKS and BOWL-SHOW-3-ROUND-2, insane mode only: fireworks over the Bowl after a won night. They are drawn in
// code from the night's own clock, so a pause stops them and the same night gives the same show. Nothing here writes the
// race state.
//
// The first thing the player sees is one big gold willow in the middle of the open sky. After it come balls, willows and
// rings in pairs of colours to either side of the results card. Every star is a short bright streak: white-hot at the
// burst, fading through its colour to a dim red as it falls. A thin grey smoke stays after each burst and is lit by the next.
// A light of the burst's colour washes over the crowd and the floor for a moment, in an insane night only, so an ordinary
// night keeps the lights it always had.
import * as THREE from 'three';
import {createStreaks} from './bowl-ribbon.js';

// The colour the burst of the moment throws on the crowd, and where it is: the stadium's crowd reads these two (the crowd
// is drawn with its own shader, so a light alone would not tint it). Black when there is no burst.
export const FIREWORK_FLASH = Object.freeze({colour: {value: new THREE.Vector3()}, at: {value: new THREE.Vector3(0, -9999, 0)}});

export const FIREWORKS = Object.freeze({
  // The results card waits this long, so the first shells are seen with a clear screen; they go on behind it.
  before: 4, shells: 24, every: .42, rise: .9, hang: 3, smoke: 4.5,
  // Where a shell bursts, from the camera: how far ahead, how far to either side (never nearer the middle than sideMin,
  // where the results card stands, except for the opener) and how high, as an angle above the camera's level. The angle
  // keeps every burst above the stand roofs, which rise to 24 m.
  ahead: 58, side: 32, sideMin: 18, lowDeg: 26, highDeg: 34,
  // How far the camera lifts its eyes while they go up, in metres at the point it looks at.
  lift: 11,
});
const STARS = 88, OPENER_STARS = 240, SMOKES = 4, DRAG = 1.5;
// The crowd once, then one bang for every shell that bursts.
export const FIREWORK_CUES = Object.freeze({crowd: 'bowl.firework.crowd', burst: 'bowl.firework.burst'});

// Call once a frame; it plays each burst's cue as the burst happens, and nothing while the clock stands still.
export function createFireworksSound(play) {
  let heard = 0;
  return (state, turnView) => {
    const bursts = burstsBy(fireworksSince(state, turnView));
    if (bursts > heard && !state.paused) {
      if (!heard) play(FIREWORK_CUES.crowd);
      play(FIREWORK_CUES.burst);
    }
    heard = bursts;
  };
}
export const burstAt = index => index * FIREWORKS.every + FIREWORKS.rise;
export const fireworksSeconds = () => burstAt(FIREWORKS.shells - 1) + Math.max(FIREWORKS.hang, FIREWORKS.smoke);

// Seconds since the winning result, or null when there is nothing to celebrate: only a night won in insane mode, alone
// or as a driver's winning go that completes a night in a Turn Show.
export function fireworksSince(state, turnView = null) {
  const night = state?.bowlNight;
  if (!night?.insane || state.status !== 'bowl_break' || !Number.isFinite(night.resultAt)) return null;
  const won = night.turn ? turnView?.lastGo?.settled?.wonNight === true : night.phase === 'complete';
  return won ? night.clock - night.resultAt : null;
}

const part = (index, salt) => { const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453; return value - Math.floor(value); };
// The first shell is the opener: a big gold willow in the middle of the open sky. The next is a big ring to one side.
export const isOpener = index => index === 0;
// Colours go round green, gold, red, blue, white; the opener is gold and so is not one of the greens.
export const isGreen = index => index > 0 && index % 5 === 0;
// How far ahead of the camera, how far to the side and how high (degrees above its level) shell `index` bursts, and how
// big it is. Each is the same every time.
export function shellOffset(index) {
  if (isOpener(index)) return {far: FIREWORKS.ahead + 6, side: 0, deg: FIREWORKS.lowDeg + 3, size: 2.1};
  return {far: FIREWORKS.ahead + (part(index, 1) - .5) * 18 - (isGreen(index) ? 12 : 0),
    side: (index % 2 ? -1 : 1) * (FIREWORKS.sideMin + part(index, 2) * (FIREWORKS.side - FIREWORKS.sideMin)),
    // The green shells are rings, which read smaller than a ball of the same speed, so they are bigger and a little nearer, and they go a little
    // higher so the big screen never stands in front of them.
    deg: FIREWORKS.lowDeg + part(index, 3) * (FIREWORKS.highDeg - FIREWORKS.lowDeg) + (isGreen(index) ? 5 : 0),
    size: (index === 1 ? 1.25 : 1 + part(index, 5) * .2) * (isGreen(index) ? 1.7 : 1)};
}
// 0 ball, 1 willow, 2 ring. The opener is a willow.
export const shapeOf = index => isOpener(index) ? 1 : index % 3;
const lifeOf = index => shapeOf(index) === 1 ? FIREWORKS.hang : shapeOf(index) === 2 ? 1.7 : 2.1;
// How many shells have burst by now.
export const burstsBy = since => since == null ? 0
  : Math.max(0, Math.min(FIREWORKS.shells, Math.floor((since - FIREWORKS.rise) / FIREWORKS.every + 1 + 1e-9)));
// How many shells are in the air, rising or bursting, `since` seconds after the win.
export function shellsAlive(since) {
  let alive = 0;
  for (let index = 0; index < FIREWORKS.shells; index++) {
    const age = since - index * FIREWORKS.every;
    if (age >= 0 && age <= FIREWORKS.rise + lifeOf(index)) alive++;
  }
  return alive;
}

// A star's colour: white-hot at the burst, through its own colour, to a dim red as it dies. `u` is how far through its
// life it is, 0 to 1.
const WHITE = [1, .93, .78], DEEP = .3;
export function starColour(base, u, into = [0, 0, 0]) {
  const mix = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);
  const toBase = Math.min(1, u / .05), toDeep = smooth(Math.min(1, Math.max(0, (u - .6) / .4)));
  // The star keeps its colour for most of its life and ends as a deep shade of it, never as white.
  for (let k = 0; k < 3; k++) into[k] = mix(mix(WHITE[k], base[k], toBase), base[k] * DEEP, toDeep);
  return into;
}

// The colours are written as they look on the screen and turned into the linear values the picture is drawn from, so a
// saturated red stays red and does not wash out to pink.
const hex = value => [(value >> 16 & 255) / 255, (value >> 8 & 255) / 255, (value & 255) / 255].map(v => v ** 2.2);
// Green, gold, red, blue and white, each with a second shade a few stars (one in five) take.
const COLOURS = [[0x18ff58, 0xb8ff4a], [0xffa800, 0xffd873], [0xff1c10, 0xff7a1c], [0x2c6cff, 0x4fd2ff], [0xffffff, 0xffe6a6]].map(pair => pair.map(hex));
const GOLD = hex(0xffa800);

// Big soft points: the white-hot centres and the smoke. Sized in metres from where they are, so they grow as they come close.
function softPoints(name, {additive, cap}) {
  const geometry = new THREE.BufferGeometry();
  const make = count => {
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(count), 1));
    geometry.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(count), 1));
  };
  const material = new THREE.ShaderMaterial({
    uniforms: {uScale: {value: 400}},
    vertexShader: `attribute vec3 color;attribute float aSize;attribute float aAlpha;uniform float uScale;
      varying vec3 vColour;varying float vAlpha;
      void main(){vColour=color;vAlpha=aAlpha;vec4 mv=modelViewMatrix*vec4(position,1.0);
        gl_PointSize=clamp(aSize*uScale/max(1.0,-mv.z),2.0,${cap.toFixed(1)});gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec3 vColour;varying float vAlpha;
      void main(){float d=length(gl_PointCoord-.5)*2.0;float a=pow(1.0-smoothstep(.0,1.0,d),${additive ? '2.0' : '1.4'})*vAlpha;
        gl_FragColor=vec4(vColour*${additive ? 'a' : '1.0'},a);
        #include <colorspace_fragment>
      }`,
    // Drawn over the picture: from the floor of the Bowl the stands would otherwise hide most of the show.
    transparent: true, depthWrite: false, depthTest: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.name = name; points.frustumCulled = false; points.visible = false; points.renderOrder = additive ? 9 : 7;
  points.onBeforeRender = renderer => {
    material.uniforms.uScale.value = renderer.getDrawingBufferSize(new THREE.Vector2()).y * .5 * 1.45;
  };
  return {points, geometry, material, make};
}

export function createBowlFireworksView() {
  const budget = 12 * STARS + OPENER_STARS + 8 * 2;
  const streaks = createStreaks(budget, {width: .06, pixels: .0029, name: 'Bowl firework streaks'});
  const CORES = 40, SMOKE_BUDGET = FIREWORKS.shells * SMOKES;
  const cores = softPoints('Bowl firework centres', {additive: true, cap: 110});
  const smoke = softPoints('Bowl firework smoke', {additive: false, cap: 230});
  cores.make(CORES); smoke.make(SMOKE_BUDGET);
  const group = new THREE.Group(); group.name = 'Bowl fireworks';
  group.add(streaks.mesh, smoke.points, cores.points);
  const light = new THREE.PointLight(0xffd28a, 0, 170, 2); light.name = 'Bowl firework light';
  const ahead = new THREE.Vector3(), place = new THREE.Vector3(), other = new THREE.Vector3(), centreOf = new THREE.Vector3();
  const head = new THREE.Vector3(), tail = new THREE.Vector3(), rgb = [0, 0, 0], tint = new THREE.Color();
  let lift = 0;

  // A shell's place is found again every frame from where the camera is and which way it faces now, so a camera that
  // is still turning or moving when the show starts keeps the shells in front of it. `right` is across the picture.
  function placeOf(index, camera, into) {
    camera.getWorldDirection(ahead);
    const flat = Math.hypot(ahead.x, ahead.z) || 1, x = ahead.x / flat, z = ahead.z / flat;
    const {far, side, deg} = shellOffset(index);
    into.x = camera.position.x + x * far - z * side;
    into.z = camera.position.z + z * far + x * side;
    into.y = camera.position.y + Math.hypot(far, side) * Math.tan(deg * Math.PI / 180);
    return {x, z};
  }

  function drawStars(index, age, count, way) {
    const shape = shapeOf(index), size = shellOffset(index).size, base = isOpener(index) ? GOLD : COLOURS[index % COLOURS.length][0];
    const alt = isOpener(index) ? GOLD : COLOURS[index % COLOURS.length][1];
    const life = lifeOf(index), burst = age - FIREWORKS.rise, stars = isOpener(index) ? OPENER_STARS : STARS;
    if (burst > life) return count;
    const gravity = shape === 1 ? 3.6 : 2.3, trailing = shape === 1 ? .5 : shape === 2 ? .14 : .12;
    for (let star = 0; star < stars; star++) {
      let up, across, depth;
      if (shape === 2) {
        // A ring facing the viewer, a little tilted.
        const a = star / stars * Math.PI * 2 + part(index, 7);
        across = Math.cos(a); up = Math.sin(a) * .95; depth = Math.sin(a * 2) * .2;
      } else {
        // A sphere, or for a willow its upper part, so its stars fall back past the middle.
        up = shape === 1 ? .05 + .95 * (1 - (star + .5) / stars) : 1 - 2 * (star + .5) / stars;
        const out = Math.sqrt(Math.max(0, 1 - up * up)), a = star * 2.39996;
        across = Math.sin(a) * out; depth = Math.cos(a) * out;
      }
      const speed = (shape === 1 ? 12 : 15.5) * size * (.7 + .5 * part(index, star + 11));
      const at = (time, into2) => {
        const run = speed * (1 - Math.exp(-DRAG * time)) / DRAG;
        return into2.set(place.x + (way.x * depth - way.z * across) * run, place.y + up * run - .5 * gravity * time * time,
          place.z + (way.z * depth + way.x * across) * run);
      };
      const u = burst / life;
      at(burst, head); at(Math.max(0, burst - trailing * (1 - u * .35)), tail);
      // No brighter than the colour itself: past that the green of a gold star clips and it turns to pale straw.
      const fade = Math.min(1, (1 - u ** 2.5 * .8) * (1 + .1 * Math.sin(burst * 40 + star)));
      starColour(star % 5 ? base : alt, u, rgb);
      if (count < budget) streaks.set(count++, head, tail, [rgb[0] * fade, rgb[1] * fade, rgb[2] * fade]);
    }
    return count;
  }

  function wash(since, camera) {
    // The brightest burst of the last moment lights the crowd and the floor with its colour.
    let best = 0, bestIndex = -1;
    for (let index = 0; index < FIREWORKS.shells; index++) {
      const burst = since - burstAt(index);
      if (burst < 0 || burst > .8) continue;
      const strength = Math.exp(-burst * 6) * shellOffset(index).size;
      if (strength > best) { best = strength; bestIndex = index; }
    }
    if (bestIndex < 0) { light.intensity = 0; FIREWORK_FLASH.colour.value.set(0, 0, 0); return; }
    placeOf(bestIndex, camera, place);
    light.position.copy(place);
    tint.setRGB(...(isOpener(bestIndex) ? GOLD : COLOURS[bestIndex % COLOURS.length][0]));
    light.color.copy(tint);
    light.intensity = 60000 * best;
    FIREWORK_FLASH.colour.value.set(tint.r, tint.g, tint.b).multiplyScalar(1.7 * best);
    FIREWORK_FLASH.at.value.copy(place);
  }

  return {group, light, streaks, cores, smoke,
    // Returns how far up the camera should look this frame, in metres.
    update(state, turnView, camera, dt) {
      const since = fireworksSince(state, turnView), insane = !!state?.bowlNight?.insane;
      // The light is in the scene only while an insane night is, so an ordinary night is lit as it always was.
      if (insane !== (light.parent === group)) { if (insane) group.add(light); else group.remove(light); }
      const visible = since != null && since < fireworksSeconds();
      cores.points.visible = smoke.points.visible = visible;
      if (!visible) streaks.used(0);
      lift += ((visible ? FIREWORKS.lift : 0) - lift) * Math.min(1, (dt || 0) * 2.5);
      if (since == null) { lift = 0; light.intensity = 0; FIREWORK_FLASH.colour.value.set(0, 0, 0); return 0; }
      if (!visible) { light.intensity = 0; FIREWORK_FLASH.colour.value.set(0, 0, 0); return lift; }
      let count = 0, coreCount = 0, smokeCount = 0;
      const putCore = (p, rgbIn, size, alpha) => {
        if (coreCount >= CORES) return;
        const i = coreCount++, g = cores.geometry.attributes;
        g.position.setXYZ(i, p.x, p.y, p.z); g.color.setXYZ(i, rgbIn[0], rgbIn[1], rgbIn[2]); g.aSize.setX(i, size); g.aAlpha.setX(i, alpha);
      };
      for (let index = 0; index < FIREWORKS.shells; index++) {
        const age = since - index * FIREWORKS.every;
        if (age < 0 || age > FIREWORKS.rise + Math.max(lifeOf(index), FIREWORKS.smoke)) continue;
        const way = placeOf(index, camera, place);
        if (age < FIREWORKS.rise) {
          // The shell climbs: a bright warm streak with a spark at its head.
          const climb = h => 1 - (1 - h / FIREWORKS.rise) ** 2, from = camera.position.y - 4;
          head.set(place.x, from + (place.y - from) * climb(age), place.z);
          tail.set(place.x, from + (place.y - from) * climb(Math.max(0, age - .14)), place.z);
          if (count < budget) streaks.set(count++, head, tail, [1.6, 1.2, .7]);
          putCore(head, [1, .85, .55], .9, 1);
          continue;
        }
        const burst = age - FIREWORKS.rise, size = shellOffset(index).size;
        if (burst < lifeOf(index)) count = drawStars(index, age, count, way);
        // The white-hot centre, brightest at the burst and gone in half a second.
        const tinted = isOpener(index) ? GOLD : COLOURS[index % COLOURS.length][0];
        if (burst < .55) putCore(place, [.55 + .45 * Math.min(1, tinted[0] * 2), .5 + .45 * Math.min(1, tinted[1] * 2), .4 + .45 * Math.min(1, tinted[2] * 2)], (4.5 + 3.5 * size) * (1 - burst / .55) ** .6, 1.5 * (1 - burst / .55) ** 2);
        // The smoke that stays: a few thin grey puffs round the burst, drifting and spreading, each lit by the next shell.
        const smokeAge = burst, smokeLife = FIREWORKS.smoke;
        if (smokeAge < smokeLife) {
          for (let puff = 0; puff < SMOKES; puff++) {
            if (smokeCount >= SMOKE_BUDGET) break;
            const spread = (4 + 5 * size) * (.4 + part(index, puff + 20)), turn = part(index, puff + 30) * Math.PI * 2;
            centreOf.set(place.x + Math.cos(turn) * spread + .9 * smokeAge, place.y + Math.sin(turn * 1.7) * spread * .8 - .7 * smokeAge,
              place.z + Math.sin(turn) * spread + .5 * smokeAge);
            // Lit by every shell that has burst since, nearest and newest brightest.
            let lit = [.09, .09, .11];
            for (let next = index + 1; next < FIREWORKS.shells; next++) {
              const nextAge = since - burstAt(next);
              if (nextAge < 0) break;
              if (nextAge > .6) continue;
              placeOf(next, camera, other);
              const near = 1 / (1 + ((other.x - centreOf.x) ** 2 + (other.y - centreOf.y) ** 2 + (other.z - centreOf.z) ** 2) / 1600);
              const colour = COLOURS[next % COLOURS.length][0], flash = Math.exp(-nextAge * 6) * near * 1.6;
              lit = [lit[0] + colour[0] * flash, lit[1] + colour[1] * flash, lit[2] + colour[2] * flash];
            }
            const g = smoke.geometry.attributes, i = smokeCount++, fadeIn = Math.min(1, smokeAge / .5), fadeOut = Math.min(1, (smokeLife - smokeAge) / 1.8);
            g.position.setXYZ(i, centreOf.x, centreOf.y, centreOf.z);
            g.color.setXYZ(i, Math.min(1, lit[0]), Math.min(1, lit[1]), Math.min(1, lit[2]));
            g.aSize.setX(i, (4.5 + 4 * size) * (.8 + .6 * Math.sqrt(smokeAge / smokeLife)));
            g.aAlpha.setX(i, .11 * fadeIn * fadeOut);
          }
        }
      }
      streaks.used(count);
      cores.geometry.setDrawRange(0, coreCount); smoke.geometry.setDrawRange(0, smokeCount);
      for (const set of [cores, smoke]) for (const name of ['position', 'color', 'aSize', 'aAlpha']) set.geometry.attributes[name].needsUpdate = true;
      wash(since, camera);
      return lift;
    },
    dispose() {
      streaks.dispose(); for (const set of [cores, smoke]) { set.geometry.dispose(); set.material.dispose(); }
      light.dispose?.(); group.removeFromParent();
    },
  };
}
