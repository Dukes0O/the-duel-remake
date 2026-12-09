// BOWL-FIREWORKS, insane mode only: fireworks over the Bowl after a won night. They are drawn in code from the night's
// own clock, so a pause stops them and the same night gives the same show. Nothing here writes the race state. Shell
// shapes after the Wasteland's raider fireworks (src/combat-scene.js): a ball, a falling gold willow and a ring.
import * as THREE from 'three';

export const FIREWORKS = Object.freeze({
  // The results card waits this long, so the first shells are seen with a clear screen; they go on behind it.
  before: 4, shells: 20, every: .45, rise: .9, hang: 1.6,
  // Where a shell bursts, from the camera: how far ahead, how far to either side (never nearer the middle than sideMin,
  // where the results card stands) and how high above it.
  ahead: 55, side: 42, sideMin: 28, low: 13, high: 25,
  // How far the camera lifts its eyes while they go up, in metres at the point it looks at.
  lift: 5,
});
const STARS = 56, TRAIL = 3;
// Sounds the game already has, until the Show Night sound card records the fireworks' own: the crowd once, then one
// thump for every shell that bursts.
export const FIREWORK_CUES = Object.freeze({crowd: 'bowl.secret.cheer', burst: 'bowl.launcher.fire'});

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
export const fireworksSeconds = () => (FIREWORKS.shells - 1) * FIREWORKS.every + FIREWORKS.rise + FIREWORKS.hang;

// Seconds since the winning result, or null when there is nothing to celebrate: only a night won in insane mode, alone
// or as a driver's winning go that completes a night in a Turn Show.
export function fireworksSince(state, turnView = null) {
  const night = state?.bowlNight;
  if (!night?.insane || state.status !== 'bowl_break' || !Number.isFinite(night.resultAt)) return null;
  const won = night.turn ? turnView?.lastGo?.settled?.wonNight === true : night.phase === 'complete';
  return won ? night.clock - night.resultAt : null;
}

const part = (index, salt) => { const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453; return value - Math.floor(value); };
// How far ahead of the camera and how far to the side shell `index` bursts. Each is the same every time.
export function shellOffset(index) {
  return {far: FIREWORKS.ahead + (part(index, 1) - .5) * 20,
    side: (part(index, 4) < .5 ? -1 : 1) * (FIREWORKS.sideMin + part(index, 2) * (FIREWORKS.side - FIREWORKS.sideMin))};
}
export const burstAt = index => index * FIREWORKS.every + FIREWORKS.rise;
// How many shells have burst by now.
export const burstsBy = since => since == null ? 0
  : Math.max(0, Math.min(FIREWORKS.shells, Math.floor((since - FIREWORKS.rise) / FIREWORKS.every + 1 + 1e-9)));

const COLOURS = [[0x58ff85, 0x8daaff], [0xffbd49, 0xffe09a], [0xff432b, 0xffd778], [0x6fd8ff, 0xffffff], [0xff6ad5, 0xffd1f0]];

export function createBowlFireworksView() {
  const budget = 8 * STARS * TRAIL + 8;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(budget * 3), 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(budget * 3), 3));
  const material = new THREE.ShaderMaterial({
    vertexShader: `attribute vec3 color;varying vec3 vColour;
      void main(){vColour=color;vec4 mv=modelViewMatrix*vec4(position,1.0);
        gl_PointSize=clamp(520.0/max(1.0,-mv.z),3.0,16.0);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec3 vColour;
      void main(){float d=length(gl_PointCoord-.5)*2.0;float a=1.0-smoothstep(.15,1.0,d);
        gl_FragColor=vec4(vColour*a,a);
        #include <colorspace_fragment>
      }`,
    // Drawn over the picture: from the floor of the Bowl the stands would otherwise hide most shells.
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.name = 'Bowl fireworks'; points.frustumCulled = false; points.visible = false;
  const group = new THREE.Group(); group.add(points);
  const colour = new THREE.Color(), ahead = new THREE.Vector3(), place = {x: 0, y: 0, z: 0, from: 0};
  let lift = 0;

  // A shell's place is found again every frame from where the camera is and which way it faces now, so a camera that
  // is still turning or moving when the show starts keeps the shells in front of it.
  function placeOf(index, camera) {
    camera.getWorldDirection(ahead);
    const flat = Math.hypot(ahead.x, ahead.z) || 1, x = ahead.x / flat, z = ahead.z / flat;
    const {far, side} = shellOffset(index);
    place.x = camera.position.x + x * far - z * side;
    place.z = camera.position.z + z * far + x * side;
    place.y = camera.position.y + FIREWORKS.low + part(index, 3) * (FIREWORKS.high - FIREWORKS.low);
    place.from = camera.position.y - 4;
    return place;
  }

  return {group,
    // Returns how far up the camera should look this frame, in metres.
    update(state, turnView, camera, dt) {
      const since = fireworksSince(state, turnView);
      points.visible = since != null && since < fireworksSeconds();
      lift += ((points.visible ? FIREWORKS.lift : 0) - lift) * Math.min(1, (dt || 0) * 2.5);
      if (since == null) { lift = 0; return 0; }
      if (!points.visible) return lift;
      const position = geometry.attributes.position, colours = geometry.attributes.color;
      let count = 0;
      const put = (x, y, z, hex, bright) => {
        if (count >= budget) return;
        position.setXYZ(count, x, y, z);
        colour.setHex(hex).multiplyScalar(bright);
        colours.setXYZ(count++, colour.r, colour.g, colour.b);
      };
      for (let index = 0; index < FIREWORKS.shells; index++) {
        const age = since - index * FIREWORKS.every;
        if (age < 0 || age > FIREWORKS.rise + FIREWORKS.hang) continue;
        const place = placeOf(index, camera), pair = COLOURS[index % COLOURS.length], shape = index % 3;
        if (age < FIREWORKS.rise) {
          const up = 1 - (1 - age / FIREWORKS.rise) ** 2;
          put(place.x, place.from + (place.y - place.from) * up, place.z, 0xffd9a0, 1.4);
          continue;
        }
        const burst = age - FIREWORKS.rise, fade = Math.max(0, 1 - burst / FIREWORKS.hang);
        for (let star = 0; star < STARS; star++) {
          const up = shape === 2 ? Math.sin(star * 2.39996) * .08 : 1 - 2 * (star + .5) / STARS;
          const angle = shape === 2 ? star * Math.PI * 2 / STARS : star * 2.39996;
          const out = Math.sqrt(1 - up * up), speed = 11 + 5 * part(index, star);
          for (let trail = 0; trail < TRAIL; trail++) {
            const t = Math.max(0, burst - trail * (shape === 1 ? .085 : .04));
            const radius = speed * (1 - Math.exp(-t * 1.6)) / 1.6;
            put(place.x + Math.sin(angle) * out * radius, place.y + up * radius - (shape === 1 ? 4.5 : 1.4) * t * t,
              place.z + Math.cos(angle) * out * radius, pair[star % 4 ? 0 : 1], fade * (trail ? .45 / trail : 1.6));
          }
        }
      }
      geometry.setDrawRange(0, count);
      position.needsUpdate = colours.needsUpdate = true;
      return lift;
    },
    dispose() { geometry.dispose(); material.dispose(); group.removeFromParent(); },
  };
}
